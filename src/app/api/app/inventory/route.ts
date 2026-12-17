import { NextResponse } from "next/server";
import { Prisma } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { assertSameOrigin, getClientIp, recordAuditEvent, requirePermission } from "@/lib/auth";
import { ZERO_ETB, toDecimal, toEtbNumber } from "@/lib/decimal";

export async function GET() {
  try {
    await requirePermission("inventory:view");
    const [items, recentMovements] = await Promise.all([
      prisma.inventoryItem.findMany({
        include: { movements: { orderBy: { recordedAt: "desc" }, take: 8 } },
        orderBy: { name: "asc" },
      }),
      prisma.inventoryMovement.findMany({
        include: { item: { select: { sku: true, name: true, unit: true } } },
        orderBy: { recordedAt: "desc" },
        take: 60,
      }),
    ]);
    return NextResponse.json({
      items: items.map((item) => ({
        ...item,
        unitCostEtb: toEtbNumber(item.unitCostEtb),
      })),
      recentMovements,
    });
  } catch (err) {
    const msg = err instanceof Error ? err.message : "ERROR";
    if (msg === "UNAUTHORIZED") return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    if (msg === "FORBIDDEN") return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    return NextResponse.json({ error: "Failed to load inventory" }, { status: 500 });
  }
}

export async function POST(req: Request) {
  try {
    if (!assertSameOrigin(req)) {
      return NextResponse.json({ error: "Invalid request origin." }, { status: 403 });
    }
    const user = await requirePermission("inventory:write");
    const body = await req.json();

    if (!body.sku?.trim() || !body.name?.trim() || !body.category?.trim()) {
      return NextResponse.json(
        { error: "SKU, item name, and category are required." },
        { status: 400 }
      );
    }

    const unitCost = toDecimal(body.unitCostEtb ?? 0);
    if (unitCost.lt(ZERO_ETB)) {
      return NextResponse.json({ error: "Unit cost cannot be negative." }, { status: 400 });
    }

    const qtyOnHand = Math.max(0, Math.trunc(Number(body.quantityOnHand) || 0));
    const reorderLvl = Math.max(1, Math.trunc(Number(body.reorderLevel) || 5));

    const item = await prisma.$transaction(async (tx) => {
      const created = await tx.inventoryItem.create({
        data: {
          sku: body.sku.trim().toUpperCase(),
          name: body.name.trim(),
          category: body.category.trim(),
          supplier: body.supplier?.trim() || null,
          unit: body.unit?.trim() || "Box",
          quantityOnHand: qtyOnHand,
          reorderLevel: reorderLvl,
          unitCostEtb: unitCost,
          expiryDate: body.expiryDate || null,
        },
      });
      if (qtyOnHand > 0) {
        await tx.inventoryMovement.create({
          data: {
            itemId: created.id,
            type: "RECEIVE",
            quantity: qtyOnHand,
            reason: "Initial opening stock",
          },
        });
      }
      return created;
    });

    await recordAuditEvent({
      actorId: user.id,
      actorRole: user.role,
      action: "INVENTORY_ITEM_CREATE",
      entityType: "InventoryItem",
      entityId: item.id,
      ipAddress: getClientIp(req),
      details: { sku: item.sku, name: item.name },
    });

    return NextResponse.json(
      { item: { ...item, unitCostEtb: toEtbNumber(item.unitCostEtb) } },
      { status: 201 }
    );
  } catch (err) {
    if (err instanceof Prisma.PrismaClientKnownRequestError && err.code === "P2002") {
      return NextResponse.json(
        { error: "An inventory item with that SKU already exists." },
        { status: 409 }
      );
    }
    const msg = err instanceof Error ? err.message : "ERROR";
    if (msg === "UNAUTHORIZED") return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    if (msg === "FORBIDDEN") return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    if (msg === "INVALID_DECIMAL") return NextResponse.json({ error: "Invalid cost." }, { status: 400 });
    return NextResponse.json({ error: "Failed to create inventory item" }, { status: 500 });
  }
}

export async function PATCH(req: Request) {
  try {
    if (!assertSameOrigin(req)) {
      return NextResponse.json({ error: "Invalid request origin." }, { status: 403 });
    }
    const user = await requirePermission("inventory:write");
    const body = await req.json();

    if (body.action === "edit") {
      const { itemId, sku, name, category, supplier, unit, reorderLevel, unitCostEtb, expiryDate } =
        body;
      if (!itemId || !name?.trim()) {
        return NextResponse.json({ error: "Item id and name are required." }, { status: 400 });
      }
      const unitCost =
        unitCostEtb !== undefined && unitCostEtb !== "" ? toDecimal(unitCostEtb) : undefined;
      if (unitCost && unitCost.lt(ZERO_ETB)) {
        return NextResponse.json({ error: "Unit cost cannot be negative." }, { status: 400 });
      }
      const updated = await prisma.inventoryItem.update({
        where: { id: itemId },
        data: {
          sku: sku?.trim() ? sku.trim().toUpperCase() : undefined,
          name: name.trim(),
          category: category?.trim() || undefined,
          supplier: supplier !== undefined ? supplier?.trim() || null : undefined,
          unit: unit?.trim() || undefined,
          reorderLevel:
            reorderLevel !== undefined ? Math.max(1, Math.trunc(Number(reorderLevel))) : undefined,
          unitCostEtb: unitCost,
          expiryDate: expiryDate !== undefined ? expiryDate || null : undefined,
        },
      });
      await recordAuditEvent({
        actorId: user.id,
        actorRole: user.role,
        action: "INVENTORY_ITEM_EDIT",
        entityType: "InventoryItem",
        entityId: itemId,
        ipAddress: getClientIp(req),
      });
      return NextResponse.json({
        item: { ...updated, unitCostEtb: toEtbNumber(updated.unitCostEtb) },
      });
    }

    const { itemId, type, quantity, reason } = body as {
      itemId: string;
      type: "RECEIVE" | "ISSUE" | "ADJUSTMENT";
      quantity: number;
      reason?: string;
    };

    const qty = Math.trunc(Number(quantity));
    if (!itemId || !Number.isFinite(qty) || (type === "ADJUSTMENT" ? qty < 0 : qty <= 0)) {
      return NextResponse.json(
        { error: "Valid item and quantity required." },
        { status: 400 }
      );
    }

    const item = await prisma.inventoryItem.findUnique({ where: { id: itemId } });
    if (!item) {
      return NextResponse.json({ error: "Inventory item not found." }, { status: 404 });
    }
    if (type === "ISSUE" && item.quantityOnHand < qty) {
      return NextResponse.json(
        { error: `Insufficient stock: only ${item.quantityOnHand} ${item.unit} available.` },
        { status: 400 }
      );
    }

    const nextQty =
      type === "RECEIVE"
        ? item.quantityOnHand + qty
        : type === "ISSUE"
        ? Math.max(0, item.quantityOnHand - qty)
        : qty;

    const updated = await prisma.$transaction(async (tx) => {
      await tx.inventoryMovement.create({
        data: { itemId, type, quantity: qty, reason: reason?.trim() || null },
      });
      return tx.inventoryItem.update({
        where: { id: itemId },
        data: { quantityOnHand: nextQty },
      });
    });

    await recordAuditEvent({
      actorId: user.id,
      actorRole: user.role,
      action: `INVENTORY_${type}`,
      entityType: "InventoryItem",
      entityId: itemId,
      ipAddress: getClientIp(req),
      details: { quantity: qty, nextQty },
    });

    return NextResponse.json({
      item: { ...updated, unitCostEtb: toEtbNumber(updated.unitCostEtb) },
    });
  } catch (err) {
    if (err instanceof Prisma.PrismaClientKnownRequestError && err.code === "P2002") {
      return NextResponse.json(
        { error: "An inventory item with that SKU already exists." },
        { status: 409 }
      );
    }
    const msg = err instanceof Error ? err.message : "ERROR";
    if (msg === "UNAUTHORIZED") return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    if (msg === "FORBIDDEN") return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    return NextResponse.json({ error: "Failed to adjust stock" }, { status: 500 });
  }
}

export async function DELETE(req: Request) {
  try {
    if (!assertSameOrigin(req)) {
      return NextResponse.json({ error: "Invalid request origin." }, { status: 403 });
    }
    const user = await requirePermission("inventory:write");
    const { searchParams } = new URL(req.url);
    const id = searchParams.get("id");
    if (!id) {
      return NextResponse.json({ error: "Item id is required." }, { status: 400 });
    }
    const existing = await prisma.inventoryItem.findUnique({ where: { id } });
    if (!existing) {
      return NextResponse.json({ error: "Inventory item not found." }, { status: 404 });
    }
    await prisma.inventoryItem.delete({ where: { id } });
    await recordAuditEvent({
      actorId: user.id,
      actorRole: user.role,
      action: "INVENTORY_ITEM_DELETE",
      entityType: "InventoryItem",
      entityId: id,
      ipAddress: getClientIp(req),
      details: { sku: existing.sku, name: existing.name },
    });
    return NextResponse.json({ ok: true });
  } catch (err) {
    const msg = err instanceof Error ? err.message : "ERROR";
    if (msg === "UNAUTHORIZED") return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    if (msg === "FORBIDDEN") return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    return NextResponse.json({ error: "Failed to delete inventory item" }, { status: 500 });
  }
}
