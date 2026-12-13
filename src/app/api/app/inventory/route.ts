import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { recordAuditEvent, requirePermission } from "@/lib/auth";
import { ZERO_ETB, toDecimal, toEtbNumber } from "@/lib/decimal";

export async function GET() {
  try {
    await requirePermission("inventory:view");
    const items = await prisma.inventoryItem.findMany({
      include: { movements: { orderBy: { recordedAt: "desc" }, take: 5 } },
      orderBy: { name: "asc" },
    });
    return NextResponse.json({
      items: items.map((item) => ({
        ...item,
        unitCostEtb: toEtbNumber(item.unitCostEtb),
      })),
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
    const user = await requirePermission("inventory:write");
    const body = await req.json();

    const unitCost = toDecimal(body.unitCostEtb ?? 0);
    if (unitCost.lt(ZERO_ETB)) {
      return NextResponse.json({ error: "Unit cost cannot be negative." }, { status: 400 });
    }

    const item = await prisma.inventoryItem.create({
      data: {
        sku: body.sku,
        name: body.name,
        category: body.category,
        supplier: body.supplier || null,
        unit: body.unit || "Box",
        quantityOnHand: Number(body.quantityOnHand) || 0,
        reorderLevel: Number(body.reorderLevel) || 5,
        unitCostEtb: unitCost,
        expiryDate: body.expiryDate || null,
      },
    });

    await recordAuditEvent({
      actorId: user.id,
      actorRole: user.role,
      action: "INVENTORY_ITEM_CREATE",
      entityType: "InventoryItem",
      entityId: item.id,
    });

    return NextResponse.json(
      { item: { ...item, unitCostEtb: toEtbNumber(item.unitCostEtb) } },
      { status: 201 }
    );
  } catch (err) {
    const msg = err instanceof Error ? err.message : "ERROR";
    if (msg === "UNAUTHORIZED") return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    if (msg === "FORBIDDEN") return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    return NextResponse.json({ error: "Failed to create inventory item" }, { status: 500 });
  }
}

export async function PATCH(req: Request) {
  try {
    const user = await requirePermission("inventory:write");
    const body = await req.json();
    const { itemId, type, quantity, reason } = body as {
      itemId: string;
      type: "RECEIVE" | "ISSUE" | "ADJUSTMENT";
      quantity: number;
      reason?: string;
    };

    const qty = Number(quantity);
    if (!itemId || !qty || qty <= 0) {
      return NextResponse.json({ error: "Valid item and positive quantity required." }, { status: 400 });
    }

    const item = await prisma.inventoryItem.findUniqueOrThrow({ where: { id: itemId } });
    const nextQty =
      type === "RECEIVE"
        ? item.quantityOnHand + qty
        : type === "ISSUE"
        ? Math.max(0, item.quantityOnHand - qty)
        : qty;

    const updated = await prisma.$transaction(async (tx) => {
      await tx.inventoryMovement.create({
        data: { itemId, type, quantity: qty, reason: reason || null },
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
      details: { quantity: qty, nextQty },
    });

    return NextResponse.json({ item: updated });
  } catch (err) {
    const msg = err instanceof Error ? err.message : "ERROR";
    if (msg === "UNAUTHORIZED") return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    if (msg === "FORBIDDEN") return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    return NextResponse.json({ error: "Failed to adjust stock" }, { status: 500 });
  }
}

