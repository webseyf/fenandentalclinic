"use client";

import React, { useEffect, useState } from "react";
import { AlertTriangle, Package, Plus, Search } from "lucide-react";
import {
  AlertBanner,
  Badge,
  Button,
  EmptyState,
  Modal,
  PageHeader,
  inputClass,
  labelClass,
} from "@/components/ui/ClinicUI";

interface InvItem {
  id: string;
  sku: string;
  name: string;
  category: string;
  supplier: string | null;
  unit: string;
  quantityOnHand: number;
  reorderLevel: number;
  unitCostEtb: number;
  expiryDate: string | null;
  movements?: { id: string; type: string; quantity: number; reason: string | null; recordedAt: string }[];
}

export default function InventoryPage() {
  const [items, setItems] = useState<InvItem[]>([]);
  const [search, setSearch] = useState("");
  const [showForm, setShowForm] = useState(false);
  const [sku, setSku] = useState("");
  const [name, setName] = useState("");
  const [category, setCategory] = useState("Restorative Materials");
  const [supplier, setSupplier] = useState("");
  const [unit, setUnit] = useState("Box");
  const [quantityOnHand, setQuantityOnHand] = useState(10);
  const [reorderLevel, setReorderLevel] = useState(5);
  const [unitCostEtb, setUnitCostEtb] = useState(1000);
  const [expiryDate, setExpiryDate] = useState("");
  const [saving, setSaving] = useState(false);
  const [alert, setAlert] = useState<{ type: "success" | "error"; message: string } | null>(null);

  // Stock move modal
  const [moveItem, setMoveItem] = useState<InvItem | null>(null);
  const [moveType, setMoveType] = useState<"RECEIVE" | "ISSUE" | "ADJUSTMENT">("RECEIVE");
  const [moveQty, setMoveQty] = useState("1");
  const [moveReason, setMoveReason] = useState("");

  const [soonCutoff] = useState(() =>
    new Date(Date.now() + 60 * 86400000).toISOString().slice(0, 10)
  );

  async function loadItems() {
    const res = await fetch("/api/app/inventory");
    if (res.ok) {
      const data = await res.json();
      setItems(data.items || []);
    }
  }

  useEffect(() => {
    queueMicrotask(() => {
      void loadItems();
    });
  }, []);

  async function handleCreate(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    setAlert(null);
    try {
      const res = await fetch("/api/app/inventory", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          sku,
          name,
          category,
          supplier,
          unit,
          quantityOnHand,
          reorderLevel,
          unitCostEtb,
          expiryDate,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Failed to add item");
      setShowForm(false);
      setSku("");
      setName("");
      setSupplier("");
      setAlert({ type: "success", message: `Added ${name} to inventory.` });
      loadItems();
    } catch (err) {
      setAlert({
        type: "error",
        message: err instanceof Error ? err.message : "Failed to save item",
      });
    } finally {
      setSaving(false);
    }
  }

  async function handleStockMove(e: React.FormEvent) {
    e.preventDefault();
    if (!moveItem) return;
    const res = await fetch("/api/app/inventory", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        itemId: moveItem.id,
        type: moveType,
        quantity: Number(moveQty),
        reason: moveReason,
      }),
    });
    if (res.ok) {
      setMoveItem(null);
      setMoveReason("");
      setAlert({ type: "success", message: "Stock movement recorded." });
      loadItems();
    }
  }

  const filtered = items.filter((it) => {
    if (!search.trim()) return true;
    const q = search.toLowerCase();
    return (
      it.sku.toLowerCase().includes(q) ||
      it.name.toLowerCase().includes(q) ||
      it.category.toLowerCase().includes(q)
    );
  });

  return (
    <div className="space-y-6">
      <PageHeader
        title="Dental Inventory & Supplies"
        subtitle="Track dental materials, suppliers, unit costs, expiry dates, low-stock alerts, and stock movements."
        actions={
          <Button onClick={() => setShowForm((s) => !s)}>
            <Plus className="h-3.5 w-3.5" /> Add Item
          </Button>
        }
      />

      {alert && (
        <AlertBanner
          type={alert.type}
          message={alert.message}
          onDismiss={() => setAlert(null)}
        />
      )}

      {showForm && (
        <form
          onSubmit={handleCreate}
          className="rounded-2xl border border-[#CBD5E1] bg-white p-5 space-y-4 text-xs"
        >
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-4">
            <input
              type="text"
              required
              placeholder="SKU (e.g., FEN-INV-005)"
              value={sku}
              onChange={(e) => setSku(e.target.value)}
              className={inputClass}
            />
            <input
              type="text"
              required
              placeholder="Item Name *"
              value={name}
              onChange={(e) => setName(e.target.value)}
              className={inputClass}
            />
            <input
              type="text"
              placeholder="Category"
              value={category}
              onChange={(e) => setCategory(e.target.value)}
              className={inputClass}
            />
            <input
              type="text"
              placeholder="Supplier"
              value={supplier}
              onChange={(e) => setSupplier(e.target.value)}
              className={inputClass}
            />
            <input
              type="text"
              placeholder="Unit (Box, Syringe, Kit)"
              value={unit}
              onChange={(e) => setUnit(e.target.value)}
              className={inputClass}
            />
            <input
              type="number"
              min={0}
              placeholder="Initial Qty"
              value={quantityOnHand}
              onChange={(e) => setQuantityOnHand(Number(e.target.value))}
              className={inputClass}
            />
            <input
              type="number"
              min={1}
              placeholder="Reorder Level"
              value={reorderLevel}
              onChange={(e) => setReorderLevel(Number(e.target.value))}
              className={inputClass}
            />
            <input
              type="number"
              min={0}
              step="0.01"
              placeholder="Unit Cost (ETB)"
              value={unitCostEtb}
              onChange={(e) => setUnitCostEtb(Number(e.target.value))}
              className={inputClass}
            />
            <div>
              <label className="block text-[10px] text-[#475569] mb-0.5">Expiry Date</label>
              <input
                type="date"
                value={expiryDate}
                onChange={(e) => setExpiryDate(e.target.value)}
                className={inputClass}
              />
            </div>
          </div>
          <Button type="submit" loading={saving}>
            Save Inventory Item
          </Button>
        </form>
      )}

      <div className="flex items-center gap-2 rounded-2xl border border-[#E2E8F0] bg-white px-4 py-2.5">
        <Search className="h-4 w-4 text-[#475569]" />
        <input
          type="search"
          placeholder="Search SKU, material name, or category..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          className="w-full bg-transparent text-xs focus:outline-none"
        />
      </div>

      {filtered.length === 0 ? (
        <EmptyState
          icon={<Package className="h-5 w-5" />}
          title="No inventory items found"
          description="Add clinic supplies and consumables to track stock and expiry dates."
        />
      ) : (
        <div className="rounded-2xl border border-[#E2E8F0] bg-white overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-[#F7F9FC] text-[#475569] border-b border-[#E2E8F0]">
                <tr>
                  <th className="px-4 py-3 font-semibold">SKU</th>
                  <th className="px-4 py-3 font-semibold">Material & Supplier</th>
                  <th className="px-4 py-3 font-semibold">Category</th>
                  <th className="px-4 py-3 font-semibold">On Hand</th>
                  <th className="px-4 py-3 font-semibold">Unit Cost</th>
                  <th className="px-4 py-3 font-semibold">Expiry</th>
                  <th className="px-4 py-3 font-semibold text-right">Stock Move</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#F1F5F9]">
                {filtered.map((it) => {
                  const low = it.quantityOnHand <= it.reorderLevel;
                  const expiringSoon = Boolean(it.expiryDate && it.expiryDate <= soonCutoff);
                  return (
                    <tr key={it.id} className="hover:bg-[#F7F9FC]">
                      <td className="px-4 py-3 font-mono font-bold text-[#0B63CE]">{it.sku}</td>
                      <td className="px-4 py-3">
                        <p className="font-semibold text-[#0A2540]">{it.name}</p>
                        {it.supplier && (
                          <p className="text-[11px] text-[#475569]">{it.supplier}</p>
                        )}
                      </td>
                      <td className="px-4 py-3">{it.category}</td>
                      <td className="px-4 py-3">
                        <Badge tone={low ? "amber" : "green"}>
                          {low && <AlertTriangle className="h-3 w-3" />}
                          {it.quantityOnHand} {it.unit}
                        </Badge>
                      </td>
                      <td className="px-4 py-3 font-mono">
                        ETB {it.unitCostEtb.toLocaleString()}
                      </td>
                      <td className="px-4 py-3 font-mono">
                        {it.expiryDate || "—"}
                        {expiringSoon && (
                          <Badge tone="red" className="ml-1.5">
                            Expiring
                          </Badge>
                        )}
                      </td>
                      <td className="px-4 py-3 text-right">
                        <Button
                          size="sm"
                          variant="secondary"
                          onClick={() => {
                            setMoveItem(it);
                            setMoveType("RECEIVE");
                            setMoveQty("1");
                          }}
                        >
                          Adjust Stock
                        </Button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      <Modal
        open={Boolean(moveItem)}
        onClose={() => setMoveItem(null)}
        title={`Stock Movement: ${moveItem?.name || ""}`}
      >
        <form onSubmit={handleStockMove} className="space-y-3 text-xs">
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className={labelClass}>Movement Type</label>
              <select
                value={moveType}
                onChange={(e) => setMoveType(e.target.value as typeof moveType)}
                className={inputClass}
              >
                <option value="RECEIVE">Receive Stock (+)</option>
                <option value="ISSUE">Issue to Clinic (-)</option>
                <option value="ADJUSTMENT">Set Exact Count</option>
              </select>
            </div>
            <div>
              <label className={labelClass}>Quantity</label>
              <input
                type="number"
                required
                min={1}
                value={moveQty}
                onChange={(e) => setMoveQty(e.target.value)}
                className={inputClass}
              />
            </div>
          </div>
          <div>
            <label className={labelClass}>Reason / Supplier Note</label>
            <input
              type="text"
              value={moveReason}
              onChange={(e) => setMoveReason(e.target.value)}
              placeholder="e.g., Restock invoice #442 or Chair 1 usage"
              className={inputClass}
            />
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <Button type="button" variant="secondary" onClick={() => setMoveItem(null)}>
              Cancel
            </Button>
            <Button type="submit">Confirm Stock Move</Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
