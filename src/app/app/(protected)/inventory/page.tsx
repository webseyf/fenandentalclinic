"use client";

import React, { useEffect, useMemo, useState } from "react";
import {
  AlertTriangle,
  ArrowDownUp,
  Download,
  Edit3,
  Package,
  Plus,
  Search,
  Trash2,
} from "lucide-react";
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
import { downloadReportPdf } from "@/lib/pdf-export";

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

interface MovementRow {
  id: string;
  type: string;
  quantity: number;
  reason: string | null;
  recordedAt: string;
  item: { sku: string; name: string; unit: string };
}

const DENTAL_CATEGORIES = [
  "Restorative & Composites",
  "Endodontics",
  "Infection Control & PPE",
  "Anesthetics & Pharmaceuticals",
  "Impression Materials",
  "Surgical & Sutures",
  "Orthodontics",
  "Prosthodontics & Lab Supplies",
  "Disposables & Sterilization",
  "Dental Instruments",
  "Other",
];

const DENTAL_UNITS = ["Box", "Pack", "Syringe", "Bottle", "Tube", "Kit", "Piece", "Cartridge"];

const fmtEtb = (n: number) =>
  `ETB ${n.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;

export default function InventoryPage() {
  const [items, setItems] = useState<InvItem[]>([]);
  const [recentMovements, setRecentMovements] = useState<MovementRow[]>([]);
  const [tab, setTab] = useState<"stock" | "low" | "expiring" | "movements">("stock");
  const [search, setSearch] = useState("");
  const [catFilter, setCatFilter] = useState("");

  // Create / Edit item modal
  const [itemModalOpen, setItemModalOpen] = useState(false);
  const [editingItem, setEditingItem] = useState<InvItem | null>(null);
  const [sku, setSku] = useState("");
  const [name, setName] = useState("");
  const [category, setCategory] = useState(DENTAL_CATEGORIES[0]);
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
  const [moving, setMoving] = useState(false);

  const [todayStr] = useState(() => new Date().toISOString().slice(0, 10));
  const [soonCutoff] = useState(() =>
    new Date(Date.now() + 60 * 86400000).toISOString().slice(0, 10)
  );

  async function loadItems() {
    const res = await fetch("/api/app/inventory");
    if (res.ok) {
      const data = await res.json();
      setItems(data.items || []);
      setRecentMovements(data.recentMovements || []);
    }
  }

  useEffect(() => {
    queueMicrotask(() => {
      void loadItems();
    });
  }, []);

  function openNewItemModal() {
    setEditingItem(null);
    setSku("");
    setName("");
    setCategory(DENTAL_CATEGORIES[0]);
    setSupplier("");
    setUnit("Box");
    setQuantityOnHand(10);
    setReorderLevel(5);
    setUnitCostEtb(1000);
    setExpiryDate("");
    setItemModalOpen(true);
  }

  function openEditModal(it: InvItem) {
    setEditingItem(it);
    setSku(it.sku);
    setName(it.name);
    setCategory(it.category);
    setSupplier(it.supplier || "");
    setUnit(it.unit);
    setQuantityOnHand(it.quantityOnHand);
    setReorderLevel(it.reorderLevel);
    setUnitCostEtb(it.unitCostEtb);
    setExpiryDate(it.expiryDate || "");
    setItemModalOpen(true);
  }

  async function handleSaveItem(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    setAlert(null);
    try {
      const res = await fetch("/api/app/inventory", {
        method: editingItem ? "PATCH" : "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(
          editingItem
            ? {
                action: "edit",
                itemId: editingItem.id,
                sku,
                name,
                category,
                supplier,
                unit,
                reorderLevel,
                unitCostEtb,
                expiryDate,
              }
            : {
                sku,
                name,
                category,
                supplier,
                unit,
                quantityOnHand,
                reorderLevel,
                unitCostEtb,
                expiryDate,
              }
        ),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Failed to save item");
      setItemModalOpen(false);
      setAlert({
        type: "success",
        message: editingItem ? `Updated ${name}.` : `Added ${name} to inventory.`,
      });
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
    setMoving(true);
    setAlert(null);
    try {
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
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Stock adjustment failed");
      setMoveItem(null);
      setMoveReason("");
      setAlert({ type: "success", message: "Stock movement recorded." });
      loadItems();
    } catch (err) {
      setAlert({
        type: "error",
        message: err instanceof Error ? err.message : "Failed to adjust stock",
      });
    } finally {
      setMoving(false);
    }
  }

  async function handleDeleteItem(it: InvItem) {
    if (!window.confirm(`Delete "${it.name}" (${it.sku}) and its movement history?`)) return;
    const res = await fetch(`/api/app/inventory?id=${encodeURIComponent(it.id)}`, {
      method: "DELETE",
    });
    if (res.ok) {
      setAlert({ type: "success", message: `Removed ${it.name}.` });
      loadItems();
    }
  }

  const totalValuation = useMemo(
    () => items.reduce((s, it) => s + it.quantityOnHand * it.unitCostEtb, 0),
    [items]
  );
  const lowStockItems = useMemo(
    () => items.filter((it) => it.quantityOnHand <= it.reorderLevel),
    [items]
  );
  const expiringItems = useMemo(
    () => items.filter((it) => Boolean(it.expiryDate && it.expiryDate <= soonCutoff)),
    [items, soonCutoff]
  );

  const filtered = useMemo(() => {
    const base =
      tab === "low" ? lowStockItems : tab === "expiring" ? expiringItems : items;
    return base.filter((it) => {
      if (catFilter && it.category !== catFilter) return false;
      if (!search.trim()) return true;
      const q = search.toLowerCase();
      return (
        it.sku.toLowerCase().includes(q) ||
        it.name.toLowerCase().includes(q) ||
        it.category.toLowerCase().includes(q) ||
        (it.supplier && it.supplier.toLowerCase().includes(q))
      );
    });
  }, [items, lowStockItems, expiringItems, tab, catFilter, search]);

  function exportReorderPdf() {
    const list = lowStockItems.length > 0 ? lowStockItems : filtered;
    downloadReportPdf({
      clinicName: "Fenan Dental Clinic",
      title: lowStockItems.length > 0 ? "Low-Stock Purchase Reorder Sheet" : "Dental Inventory Valuation Sheet",
      periodLabel: `Generated ${todayStr}`,
      summaryRows: [
        ["Total SKUs", String(items.length)],
        ["Low-Stock Alerts", String(lowStockItems.length)],
        ["Expiring Within 60d", String(expiringItems.length)],
        ["Total Stock Valuation", fmtEtb(totalValuation)],
      ],
      tableHead: ["SKU", "Item Name", "Category", "Supplier", "On Hand", "Reorder Lvl", "Unit Cost"],
      tableRows: list.map((it) => [
        it.sku,
        it.name,
        it.category,
        it.supplier || "—",
        `${it.quantityOnHand} ${it.unit}`,
        String(it.reorderLevel),
        fmtEtb(it.unitCostEtb),
      ]),
      filename: `Inventory-Reorder-${todayStr}.pdf`,
    });
  }

  return (
    <div className="space-y-6">
      <PageHeader
        title="Dental Inventory & Sterile Supplies"
        subtitle="Track dental materials, suppliers, batch expiry dates, reorder thresholds, valuation, and stock movement audit ledger."
        actions={
          <>
            <Button variant="secondary" onClick={exportReorderPdf}>
              <Download className="h-4 w-4" /> Export Stock / Reorder PDF
            </Button>
            <Button onClick={openNewItemModal}>
              <Plus className="h-4 w-4" /> Add Material
            </Button>
          </>
        }
      />

      {alert && (
        <AlertBanner
          type={alert.type}
          message={alert.message}
          onDismiss={() => setAlert(null)}
        />
      )}

      {/* KPI Dashboard Strip */}
      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        <div className="rounded-2xl border border-[#E2E8F0] bg-white p-4">
          <p className="text-xs font-semibold uppercase tracking-wider text-[#64748B]">
            Total Stock SKUs
          </p>
          <p className="mt-1 text-2xl font-bold text-[#0A2540]">{items.length}</p>
        </div>
        <div className="rounded-2xl border border-[#E2E8F0] bg-white p-4">
          <p className="text-xs font-semibold uppercase tracking-wider text-[#64748B]">
            Inventory Valuation
          </p>
          <p className="mt-1 font-mono text-xl font-bold text-[#0B63CE]">
            {fmtEtb(totalValuation)}
          </p>
        </div>
        <div className="rounded-2xl border border-[#E2E8F0] bg-white p-4">
          <p className="text-xs font-semibold uppercase tracking-wider text-[#64748B]">
            Low-Stock Alerts
          </p>
          <p className={`mt-1 text-2xl font-bold ${lowStockItems.length > 0 ? "text-amber-700" : "text-emerald-700"}`}>
            {lowStockItems.length}
          </p>
        </div>
        <div className="rounded-2xl border border-[#E2E8F0] bg-white p-4">
          <p className="text-xs font-semibold uppercase tracking-wider text-[#64748B]">
            Expiring ≤ 60 Days
          </p>
          <p className={`mt-1 text-2xl font-bold ${expiringItems.length > 0 ? "text-[#D9232E]" : "text-emerald-700"}`}>
            {expiringItems.length}
          </p>
        </div>
      </div>

      {/* Tabs */}
      <div className="flex flex-wrap gap-2 border-b border-[#E2E8F0] pb-3">
        {[
          { key: "stock", label: `All Inventory (${items.length})` },
          { key: "low", label: `Low Stock (${lowStockItems.length})` },
          { key: "expiring", label: `Expiring / Expired (${expiringItems.length})` },
          { key: "movements", label: `Movement Ledger (${recentMovements.length})` },
        ].map((t) => (
          <button
            key={t.key}
            type="button"
            onClick={() => setTab(t.key as typeof tab)}
            className={`rounded-xl px-4 py-2 text-sm font-semibold cursor-pointer transition-colors ${
              tab === t.key
                ? "bg-[#0B63CE] text-white shadow-sm"
                : "bg-white border border-[#E2E8F0] text-[#475569] hover:text-[#0A2540]"
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>

      {tab === "movements" ? (
        <div className="rounded-2xl border border-[#E2E8F0] bg-white overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="bg-[#F7F9FC] text-[#475569] border-b border-[#E2E8F0]">
                <tr>
                  <th className="px-4 py-3 font-semibold">Timestamp</th>
                  <th className="px-4 py-3 font-semibold">SKU & Material</th>
                  <th className="px-4 py-3 font-semibold">Movement</th>
                  <th className="px-4 py-3 font-semibold">Quantity</th>
                  <th className="px-4 py-3 font-semibold">Reason / Reference</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#F1F5F9]">
                {recentMovements.map((m) => (
                  <tr key={m.id}>
                    <td className="px-4 py-3 font-mono text-xs text-[#475569]">
                      {new Date(m.recordedAt).toLocaleString()}
                    </td>
                    <td className="px-4 py-3">
                      <span className="font-mono font-bold text-[#0B63CE]">{m.item.sku}</span>{" "}
                      <span className="font-semibold text-[#0A2540]">{m.item.name}</span>
                    </td>
                    <td className="px-4 py-3">
                      <Badge
                        tone={
                          m.type === "RECEIVE"
                            ? "green"
                            : m.type === "ISSUE"
                            ? "amber"
                            : "blue"
                        }
                      >
                        {m.type}
                      </Badge>
                    </td>
                    <td className="px-4 py-3 font-mono font-semibold">
                      {m.quantity} {m.item.unit}
                    </td>
                    <td className="px-4 py-3 text-[#475569]">{m.reason || "—"}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      ) : (
        <>
          <div className="grid grid-cols-1 gap-3 rounded-2xl border border-[#E2E8F0] bg-white p-4 sm:grid-cols-3">
            <div className="sm:col-span-2 flex items-center gap-2 rounded-xl border border-[#CBD5E1] bg-[#F7F9FC] px-3.5 py-2.5">
              <Search className="h-4 w-4 text-[#475569]" />
              <input
                type="search"
                placeholder="Search SKU, material name, supplier, or category..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                className="w-full bg-transparent text-sm focus:outline-none"
              />
            </div>
            <select
              value={catFilter}
              onChange={(e) => setCatFilter(e.target.value)}
              className={inputClass}
            >
              <option value="">All Categories</option>
              {DENTAL_CATEGORIES.map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </select>
          </div>

          {filtered.length === 0 ? (
            <EmptyState
              icon={<Package className="h-6 w-6" />}
              title="No inventory items match"
              description="Add dental supplies and consumables to track stock, valuation, and expiry alerts."
            />
          ) : (
            <div className="rounded-2xl border border-[#E2E8F0] bg-white overflow-hidden">
              <div className="overflow-x-auto">
                <table className="w-full text-left text-sm">
                  <thead className="bg-[#F7F9FC] text-[#475569] border-b border-[#E2E8F0]">
                    <tr>
                      <th className="px-4 py-3 font-semibold">SKU</th>
                      <th className="px-4 py-3 font-semibold">Material & Supplier</th>
                      <th className="px-4 py-3 font-semibold">Category</th>
                      <th className="px-4 py-3 font-semibold">Stock / Reorder</th>
                      <th className="px-4 py-3 font-semibold">Unit Cost / Value</th>
                      <th className="px-4 py-3 font-semibold">Expiry</th>
                      <th className="px-4 py-3 font-semibold text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#F1F5F9]">
                    {filtered.map((it) => {
                      const low = it.quantityOnHand <= it.reorderLevel;
                      const expired = Boolean(it.expiryDate && it.expiryDate < todayStr);
                      const expiringSoon = Boolean(it.expiryDate && it.expiryDate <= soonCutoff);
                      return (
                        <tr key={it.id} className="hover:bg-[#F7F9FC]">
                          <td className="px-4 py-3 font-mono font-bold text-[#0B63CE]">{it.sku}</td>
                          <td className="px-4 py-3">
                            <p className="font-semibold text-[#0A2540]">{it.name}</p>
                            {it.supplier && (
                              <p className="text-xs text-[#475569]">{it.supplier}</p>
                            )}
                          </td>
                          <td className="px-4 py-3 text-xs">{it.category}</td>
                          <td className="px-4 py-3">
                            <Badge tone={low ? "amber" : "green"}>
                              {low && <AlertTriangle className="h-3 w-3" />}
                              {it.quantityOnHand} {it.unit}
                            </Badge>
                            <p className="mt-1 text-xs text-[#64748B]">
                              Min: {it.reorderLevel} {it.unit}
                            </p>
                          </td>
                          <td className="px-4 py-3 font-mono text-xs">
                            <p>{fmtEtb(it.unitCostEtb)}</p>
                            <p className="text-[#64748B]">
                              Val: {fmtEtb(it.quantityOnHand * it.unitCostEtb)}
                            </p>
                          </td>
                          <td className="px-4 py-3 font-mono text-xs">
                            {it.expiryDate || "—"}
                            {expired ? (
                              <Badge tone="red" className="ml-1.5">
                                Expired
                              </Badge>
                            ) : expiringSoon ? (
                              <Badge tone="amber" className="ml-1.5">
                                Expiring
                              </Badge>
                            ) : null}
                          </td>
                          <td className="px-4 py-3 text-right">
                            <div className="flex flex-wrap justify-end gap-1.5">
                              <Button
                                size="sm"
                                variant="secondary"
                                onClick={() => {
                                  setMoveItem(it);
                                  setMoveType("RECEIVE");
                                  setMoveQty("1");
                                }}
                              >
                                <ArrowDownUp className="h-3.5 w-3.5" /> Stock
                              </Button>
                              <Button
                                size="sm"
                                variant="ghost"
                                onClick={() => openEditModal(it)}
                                title="Edit item details"
                              >
                                <Edit3 className="h-3.5 w-3.5" />
                              </Button>
                              <Button
                                size="sm"
                                variant="ghost"
                                onClick={() => handleDeleteItem(it)}
                                title="Delete item"
                              >
                                <Trash2 className="h-3.5 w-3.5 text-[#D9232E]" />
                              </Button>
                            </div>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </>
      )}

      {/* Add / Edit Item Modal */}
      <Modal
        open={itemModalOpen}
        onClose={() => setItemModalOpen(false)}
        title={editingItem ? `Edit Material: ${editingItem.sku}` : "Add Dental Supply / Material"}
        maxWidth="max-w-2xl"
      >
        <form onSubmit={handleSaveItem} className="space-y-4 text-sm">
          <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2">
            <div>
              <label className={labelClass}>SKU Code *</label>
              <input
                type="text"
                required
                placeholder="e.g., FEN-INV-005"
                value={sku}
                onChange={(e) => setSku(e.target.value)}
                className={inputClass}
              />
            </div>
            <div>
              <label className={labelClass}>Material / Product Name *</label>
              <input
                type="text"
                required
                placeholder="e.g., 3M Filtek Composite A2"
                value={name}
                onChange={(e) => setName(e.target.value)}
                className={inputClass}
              />
            </div>
            <div>
              <label className={labelClass}>Category *</label>
              <select
                value={category}
                onChange={(e) => setCategory(e.target.value)}
                className={inputClass}
              >
                {DENTAL_CATEGORIES.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className={labelClass}>Supplier / Vendor</label>
              <input
                type="text"
                placeholder="e.g., Addis Med Dental Supply"
                value={supplier}
                onChange={(e) => setSupplier(e.target.value)}
                className={inputClass}
              />
            </div>
            <div>
              <label className={labelClass}>Unit</label>
              <select
                value={unit}
                onChange={(e) => setUnit(e.target.value)}
                className={inputClass}
              >
                {DENTAL_UNITS.map((u) => (
                  <option key={u} value={u}>
                    {u}
                  </option>
                ))}
              </select>
            </div>
            {!editingItem && (
              <div>
                <label className={labelClass}>Opening Stock Quantity</label>
                <input
                  type="number"
                  min={0}
                  value={quantityOnHand}
                  onChange={(e) => setQuantityOnHand(Number(e.target.value))}
                  className={inputClass}
                />
              </div>
            )}
            <div>
              <label className={labelClass}>Low-Stock Reorder Level</label>
              <input
                type="number"
                min={1}
                value={reorderLevel}
                onChange={(e) => setReorderLevel(Number(e.target.value))}
                className={inputClass}
              />
            </div>
            <div>
              <label className={labelClass}>Unit Cost (ETB)</label>
              <input
                type="number"
                min={0}
                step="0.01"
                value={unitCostEtb}
                onChange={(e) => setUnitCostEtb(Number(e.target.value))}
                className={inputClass}
              />
            </div>
            <div>
              <label className={labelClass}>Expiry Date (Optional)</label>
              <input
                type="date"
                value={expiryDate}
                onChange={(e) => setExpiryDate(e.target.value)}
                className={inputClass}
              />
            </div>
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <Button type="button" variant="secondary" onClick={() => setItemModalOpen(false)}>
              Cancel
            </Button>
            <Button type="submit" loading={saving}>
              {editingItem ? "Save Changes" : "Save Material"}
            </Button>
          </div>
        </form>
      </Modal>

      {/* Stock Movement Modal */}
      <Modal
        open={Boolean(moveItem)}
        onClose={() => setMoveItem(null)}
        title={`Stock Adjustment: ${moveItem?.name || ""}`}
      >
        <form onSubmit={handleStockMove} className="space-y-4 text-sm">
          <div className="rounded-xl bg-[#F7F9FC] border border-[#E2E8F0] p-3 text-xs">
            Current On Hand: <strong>{moveItem?.quantityOnHand} {moveItem?.unit}</strong>
          </div>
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
                <option value="ADJUSTMENT">Set Exact Audit Count</option>
              </select>
            </div>
            <div>
              <label className={labelClass}>
                {moveType === "ADJUSTMENT" ? "New Count" : "Quantity"}
              </label>
              <input
                type="number"
                required
                min={moveType === "ADJUSTMENT" ? 0 : 1}
                value={moveQty}
                onChange={(e) => setMoveQty(e.target.value)}
                className={inputClass}
              />
            </div>
          </div>
          <div>
            <label className={labelClass}>Reason / Invoice / Chair Note</label>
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
            <Button type="submit" loading={moving}>
              Confirm Stock Move
            </Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
