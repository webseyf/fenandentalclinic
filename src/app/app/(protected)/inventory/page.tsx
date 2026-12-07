"use client";

import React, { useEffect, useState } from "react";
import { AlertTriangle, Plus } from "lucide-react";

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
}

export default function InventoryPage() {
  const [items, setItems] = useState<InvItem[]>([]);
  const [showForm, setShowForm] = useState(false);
  const [sku, setSku] = useState("");
  const [name, setName] = useState("");
  const [category, setCategory] = useState("Restorative Materials");
  const [unit, setUnit] = useState("Box");
  const [quantityOnHand, setQuantityOnHand] = useState(10);
  const [reorderLevel, setReorderLevel] = useState(5);
  const [unitCostEtb, setUnitCostEtb] = useState(1000);
  const [expiryDate, setExpiryDate] = useState("");

  async function loadItems() {
    const res = await fetch("/api/app/inventory");
    if (res.ok) {
      const data = await res.json();
      setItems(data.items || []);
    }
  }

  useEffect(() => {
    loadItems();
  }, []);

  async function handleCreate(e: React.FormEvent) {
    e.preventDefault();
    const res = await fetch("/api/app/inventory", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        sku,
        name,
        category,
        unit,
        quantityOnHand,
        reorderLevel,
        unitCostEtb,
        expiryDate,
      }),
    });
    if (res.ok) {
      setShowForm(false);
      setSku("");
      setName("");
      loadItems();
    }
  }

  async function adjustStock(itemId: string, type: "RECEIVE" | "ISSUE") {
    await fetch("/api/app/inventory", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ itemId, type, quantity: 1 }),
    });
    loadItems();
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="font-serif text-3xl font-semibold text-[#123524]">
            Dental Inventory & Supplies
          </h1>
          <p className="text-xs text-[#55615B]">
            Track materials, expiry dates, low-stock alerts, and stock movements.
          </p>
        </div>
        <button
          type="button"
          onClick={() => setShowForm((s) => !s)}
          className="inline-flex items-center gap-1.5 rounded-full bg-[#123524] px-5 py-2 text-xs font-medium text-white"
        >
          <Plus className="h-3.5 w-3.5 text-[#B88E3D]" /> Add Item
        </button>
      </div>

      {showForm && (
        <form
          onSubmit={handleCreate}
          className="rounded-2xl border border-[#E2E8F0] bg-white p-5 space-y-3"
        >
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-4">
            <input
              type="text"
              required
              placeholder="SKU (e.g., FEN-INV-005)"
              value={sku}
              onChange={(e) => setSku(e.target.value)}
              className="rounded-xl border border-[#E2E8F0] bg-[#F7F9FC] px-3 py-2 text-xs"
            />
            <input
              type="text"
              required
              placeholder="Item Name"
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="rounded-xl border border-[#E2E8F0] bg-[#F7F9FC] px-3 py-2 text-xs"
            />
            <input
              type="text"
              placeholder="Category"
              value={category}
              onChange={(e) => setCategory(e.target.value)}
              className="rounded-xl border border-[#E2E8F0] bg-[#F7F9FC] px-3 py-2 text-xs"
            />
            <input
              type="text"
              placeholder="Unit (Box, Syringe, Kit)"
              value={unit}
              onChange={(e) => setUnit(e.target.value)}
              className="rounded-xl border border-[#E2E8F0] bg-[#F7F9FC] px-3 py-2 text-xs"
            />
            <input
              type="number"
              min={0}
              placeholder="Initial Qty"
              value={quantityOnHand}
              onChange={(e) => setQuantityOnHand(Number(e.target.value))}
              className="rounded-xl border border-[#E2E8F0] bg-[#F7F9FC] px-3 py-2 text-xs"
            />
            <input
              type="number"
              min={1}
              placeholder="Reorder Alert Level"
              value={reorderLevel}
              onChange={(e) => setReorderLevel(Number(e.target.value))}
              className="rounded-xl border border-[#E2E8F0] bg-[#F7F9FC] px-3 py-2 text-xs"
            />
            <input
              type="number"
              min={0}
              placeholder="Unit Cost (ETB)"
              value={unitCostEtb}
              onChange={(e) => setUnitCostEtb(Number(e.target.value))}
              className="rounded-xl border border-[#E2E8F0] bg-[#F7F9FC] px-3 py-2 text-xs"
            />
            <input
              type="date"
              value={expiryDate}
              onChange={(e) => setExpiryDate(e.target.value)}
              className="rounded-xl border border-[#E2E8F0] bg-[#F7F9FC] px-3 py-2 text-xs"
            />
          </div>
          <button
            type="submit"
            className="rounded-full bg-[#0B63CE] px-5 py-2 text-xs font-semibold text-white"
          >
            Save Inventory Item
          </button>
        </form>
      )}

      <div className="rounded-2xl border border-[#E2E6E4] bg-white overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-[#FAF7F2] text-[#55615B] border-b border-[#EFE9DD]">
              <tr>
                <th className="px-4 py-3 font-semibold">SKU</th>
                <th className="px-4 py-3 font-semibold">Material</th>
                <th className="px-4 py-3 font-semibold">Category</th>
                <th className="px-4 py-3 font-semibold">On Hand</th>
                <th className="px-4 py-3 font-semibold">Expiry</th>
                <th className="px-4 py-3 font-semibold text-right">Stock Move</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#F0ECE3]">
              {items.map((it) => {
                const low = it.quantityOnHand <= it.reorderLevel;
                return (
                  <tr key={it.id} className="hover:bg-[#FAF7F2]">
                    <td className="px-4 py-3 font-mono">{it.sku}</td>
                    <td className="px-4 py-3 font-semibold text-[#123524]">{it.name}</td>
                    <td className="px-4 py-3">{it.category}</td>
                    <td className="px-4 py-3">
                      <span
                        className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 font-semibold ${
                          low
                            ? "bg-amber-100 text-amber-900"
                            : "bg-emerald-50 text-emerald-800"
                        }`}
                      >
                        {low && <AlertTriangle className="h-3 w-3" />}
                        {it.quantityOnHand} {it.unit}
                      </span>
                    </td>
                    <td className="px-4 py-3 font-mono">{it.expiryDate || "—"}</td>
                    <td className="px-4 py-3 text-right space-x-1.5">
                      <button
                        type="button"
                        onClick={() => adjustStock(it.id, "RECEIVE")}
                        className="rounded-lg bg-[#123524] px-2.5 py-1 text-[11px] text-white"
                      >
                        +1 Receive
                      </button>
                      <button
                        type="button"
                        onClick={() => adjustStock(it.id, "ISSUE")}
                        className="rounded-lg border border-[#DDD5C7] px-2.5 py-1 text-[11px]"
                      >
                        -1 Issue
                      </button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}

