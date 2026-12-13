"use client";

import React, { useEffect, useState } from "react";
import {
  Archive,
  CheckCircle2,
  Edit3,
  History,
  Layers,
  Plus,
  Search,
  Tag,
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

interface CategoryRow {
  id: string;
  slug: string;
  nameEn: string;
  nameAm: string | null;
  nameOm: string | null;
  description: string | null;
  parentId: string | null;
  parent: { id: string; nameEn: string } | null;
  sortOrder: number;
  isActive: boolean;
}

interface DentistOpt {
  id: string;
  fullName: string;
  title: string | null;
  specialty: string | null;
}

interface PriceHistRow {
  id: string;
  previousPriceEtb: number;
  newPriceEtb: number;
  previousDurationMin: number | null;
  newDurationMin: number | null;
  reason: string | null;
  changedAt: string;
  changedBy: { fullName: string } | null;
}

interface ServiceRow {
  id: string;
  slug: string;
  nameEn: string;
  nameAm: string;
  nameOm: string;
  category: string;
  categoryId: string | null;
  categoryRel: { id: string; nameEn: string } | null;
  descriptionEn: string | null;
  defaultPriceEtb: number;
  defaultDurationMin: number;
  isAvailableOnline: boolean;
  isActive: boolean;
  isArchived: boolean;
  eligibleDentists: { dentist: DentistOpt }[];
  priceHistory: PriceHistRow[];
}

export default function ServicesManagementPage() {
  const [tab, setTab] = useState<"services" | "categories">("services");
  const [services, setServices] = useState<ServiceRow[]>([]);
  const [categories, setCategories] = useState<CategoryRow[]>([]);
  const [dentists, setDentists] = useState<DentistOpt[]>([]);
  const [loading, setLoading] = useState(true);
  const [alert, setAlert] = useState<{ type: "success" | "error"; message: string } | null>(null);

  // Filters
  const [search, setSearch] = useState("");
  const [catFilter, setCatFilter] = useState("");
  const [statusFilter, setStatusFilter] = useState<"active" | "inactive" | "archived" | "all">("active");

  // Service modal
  const [svcModalOpen, setSvcModalOpen] = useState(false);
  const [editingSvc, setEditingSvc] = useState<ServiceRow | null>(null);
  const [nameEn, setNameEn] = useState("");
  const [nameAm, setNameAm] = useState("");
  const [nameOm, setNameOm] = useState("");
  const [categoryId, setCategoryId] = useState("");
  const [descriptionEn, setDescriptionEn] = useState("");
  const [defaultPriceEtb, setDefaultPriceEtb] = useState("1500");
  const [defaultDurationMin, setDefaultDurationMin] = useState("30");
  const [priceChangeReason, setPriceChangeReason] = useState("");
  const [isAvailableOnline, setIsAvailableOnline] = useState(true);
  const [selectedDentists, setSelectedDentists] = useState<string[]>([]);
  const [savingSvc, setSavingSvc] = useState(false);

  // Price history modal
  const [historySvc, setHistorySvc] = useState<ServiceRow | null>(null);

  // Category modal
  const [catModalOpen, setCatModalOpen] = useState(false);
  const [editingCat, setEditingCat] = useState<CategoryRow | null>(null);
  const [catNameEn, setCatNameEn] = useState("");
  const [catNameAm, setCatNameAm] = useState("");
  const [catNameOm, setCatNameOm] = useState("");
  const [catParentId, setCatParentId] = useState("");
  const [catDesc, setCatDesc] = useState("");
  const [savingCat, setSavingCat] = useState(false);

  async function loadData() {
    setLoading(true);
    try {
      const res = await fetch("/api/app/services");
      if (res.ok) {
        const data = await res.json();
        setServices(data.services || []);
        setCategories(data.categories || []);
        setDentists(data.dentists || []);
      }
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    queueMicrotask(() => {
      void loadData();
    });
  }, []);

  function openNewService() {
    setEditingSvc(null);
    setNameEn("");
    setNameAm("");
    setNameOm("");
    setCategoryId(categories[0]?.id || "");
    setDescriptionEn("");
    setDefaultPriceEtb("1500");
    setDefaultDurationMin("30");
    setPriceChangeReason("");
    setIsAvailableOnline(true);
    setSelectedDentists(dentists.map((d) => d.id));
    setSvcModalOpen(true);
  }

  function openEditService(s: ServiceRow) {
    setEditingSvc(s);
    setNameEn(s.nameEn);
    setNameAm(s.nameAm);
    setNameOm(s.nameOm);
    setCategoryId(s.categoryId || "");
    setDescriptionEn(s.descriptionEn || "");
    setDefaultPriceEtb(String(s.defaultPriceEtb));
    setDefaultDurationMin(String(s.defaultDurationMin));
    setPriceChangeReason("");
    setIsAvailableOnline(s.isAvailableOnline);
    setSelectedDentists(s.eligibleDentists.map((ed) => ed.dentist.id));
    setSvcModalOpen(true);
  }

  async function handleSaveService(e: React.FormEvent) {
    e.preventDefault();
    setSavingSvc(true);
    setAlert(null);
    try {
      const payload = {
        ...(editingSvc ? { id: editingSvc.id } : {}),
        nameEn,
        nameAm: nameAm || nameEn,
        nameOm: nameOm || nameEn,
        categoryId: categoryId || null,
        descriptionEn,
        defaultPriceEtb: Number(defaultPriceEtb),
        defaultDurationMin: Number(defaultDurationMin),
        priceChangeReason: priceChangeReason || undefined,
        isAvailableOnline,
        dentistIds: selectedDentists,
      };
      const res = await fetch("/api/app/services", {
        method: editingSvc ? "PATCH" : "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Failed to save service");
      setSvcModalOpen(false);
      setAlert({
        type: "success",
        message: editingSvc
          ? "Service updated. Historical invoices retain their original prices."
          : "Service created and integrated across appointments, billing, and public booking.",
      });
      loadData();
    } catch (err) {
      setAlert({
        type: "error",
        message: err instanceof Error ? err.message : "Failed to save service",
      });
    } finally {
      setSavingSvc(false);
    }
  }

  async function toggleServiceFlag(
    s: ServiceRow,
    patch: { isActive?: boolean; isArchived?: boolean }
  ) {
    setAlert(null);
    const res = await fetch("/api/app/services", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id: s.id, ...patch }),
    });
    if (res.ok) {
      setAlert({ type: "success", message: `Updated status for ${s.nameEn}.` });
      loadData();
    }
  }

  function openNewCategory() {
    setEditingCat(null);
    setCatNameEn("");
    setCatNameAm("");
    setCatNameOm("");
    setCatParentId("");
    setCatDesc("");
    setCatModalOpen(true);
  }

  function openEditCategory(c: CategoryRow) {
    setEditingCat(c);
    setCatNameEn(c.nameEn);
    setCatNameAm(c.nameAm || "");
    setCatNameOm(c.nameOm || "");
    setCatParentId(c.parentId || "");
    setCatDesc(c.description || "");
    setCatModalOpen(true);
  }

  async function handleSaveCategory(e: React.FormEvent) {
    e.preventDefault();
    setSavingCat(true);
    setAlert(null);
    try {
      const res = await fetch("/api/app/services", {
        method: editingCat ? "PATCH" : "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          kind: "category",
          ...(editingCat ? { id: editingCat.id } : {}),
          nameEn: catNameEn,
          nameAm: catNameAm,
          nameOm: catNameOm,
          parentId: catParentId || null,
          description: catDesc,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Failed to save category");
      setCatModalOpen(false);
      setAlert({ type: "success", message: "Service category saved." });
      loadData();
    } catch (err) {
      setAlert({
        type: "error",
        message: err instanceof Error ? err.message : "Failed to save category",
      });
    } finally {
      setSavingCat(false);
    }
  }

  const filteredServices = services.filter((s) => {
    if (statusFilter === "active" && (!s.isActive || s.isArchived)) return false;
    if (statusFilter === "inactive" && (s.isActive || s.isArchived)) return false;
    if (statusFilter === "archived" && !s.isArchived) return false;
    if (catFilter && s.categoryId !== catFilter && s.category !== catFilter) return false;
    if (search.trim()) {
      const q = search.toLowerCase();
      return (
        s.nameEn.toLowerCase().includes(q) ||
        s.nameAm.toLowerCase().includes(q) ||
        s.category.toLowerCase().includes(q) ||
        (s.descriptionEn || "").toLowerCase().includes(q)
      );
    }
    return true;
  });

  return (
    <div className="space-y-6">
      <PageHeader
        title="Clinic Service Management"
        subtitle="Manage dental categories, subcategories, ETB pricing, durations, eligible dentists, and price audit history."
        actions={
          <>
            <Button variant="secondary" onClick={openNewCategory}>
              <Tag className="h-3.5 w-3.5" /> Add Category
            </Button>
            <Button onClick={openNewService}>
              <Plus className="h-3.5 w-3.5" /> New Dental Service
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

      {/* Tabs */}
      <div className="flex gap-2 border-b border-[#E2E8F0] pb-3">
        <button
          type="button"
          onClick={() => setTab("services")}
          className={`rounded-xl px-4 py-2 text-xs font-semibold cursor-pointer transition-colors ${
            tab === "services"
              ? "bg-[#0B63CE] text-white"
              : "bg-white border border-[#E2E8F0] text-[#475569] hover:text-[#0A2540]"
          }`}
        >
          Services ({services.filter((s) => !s.isArchived).length})
        </button>
        <button
          type="button"
          onClick={() => setTab("categories")}
          className={`rounded-xl px-4 py-2 text-xs font-semibold cursor-pointer transition-colors ${
            tab === "categories"
              ? "bg-[#0B63CE] text-white"
              : "bg-white border border-[#E2E8F0] text-[#475569] hover:text-[#0A2540]"
          }`}
        >
          Categories & Subcategories ({categories.length})
        </button>
      </div>

      {tab === "services" && (
        <div className="space-y-4">
          {/* Search & Filters */}
          <div className="grid grid-cols-1 gap-3 rounded-2xl border border-[#E2E8F0] bg-white p-4 sm:grid-cols-4">
            <div className="sm:col-span-2 flex items-center gap-2 rounded-xl border border-[#CBD5E1] bg-[#F7F9FC] px-3 py-2">
              <Search className="h-4 w-4 text-[#475569]" />
              <input
                type="search"
                placeholder="Search service name, category, or description..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                className="w-full bg-transparent text-xs focus:outline-none"
              />
            </div>
            <select
              value={catFilter}
              onChange={(e) => setCatFilter(e.target.value)}
              className={inputClass}
            >
              <option value="">All Categories</option>
              {categories.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.parent ? `${c.parent.nameEn} → ${c.nameEn}` : c.nameEn}
                </option>
              ))}
            </select>
            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value as typeof statusFilter)}
              className={inputClass}
            >
              <option value="active">Active Services</option>
              <option value="inactive">Inactive Services</option>
              <option value="archived">Archived Services</option>
              <option value="all">All Services</option>
            </select>
          </div>

          {loading ? (
            <p className="py-10 text-center text-xs text-[#475569]">Loading service catalog...</p>
          ) : filteredServices.length === 0 ? (
            <EmptyState
              icon={<Layers className="h-5 w-5" />}
              title="No matching dental services"
              description="Adjust your filters or add a new dental service to the clinic catalog."
            />
          ) : (
            <div className="rounded-2xl border border-[#E2E8F0] bg-white overflow-hidden">
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead className="bg-[#F7F9FC] text-[#475569] border-b border-[#E2E8F0]">
                    <tr>
                      <th className="px-4 py-3 font-semibold">Service</th>
                      <th className="px-4 py-3 font-semibold">Category</th>
                      <th className="px-4 py-3 font-semibold">Price (ETB)</th>
                      <th className="px-4 py-3 font-semibold">Duration</th>
                      <th className="px-4 py-3 font-semibold">Eligible Dentists</th>
                      <th className="px-4 py-3 font-semibold">Status</th>
                      <th className="px-4 py-3 font-semibold text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#F1F5F9]">
                    {filteredServices.map((s) => (
                      <tr key={s.id} className="hover:bg-[#F7F9FC]">
                        <td className="px-4 py-3">
                          <p className="font-semibold text-[#0A2540]">{s.nameEn}</p>
                          <p className="text-[11px] text-[#475569]">{s.nameAm}</p>
                        </td>
                        <td className="px-4 py-3">
                          <Badge tone="blue">{s.categoryRel?.nameEn || s.category}</Badge>
                        </td>
                        <td className="px-4 py-3 font-mono font-bold text-[#0A2540]">
                          ETB {s.defaultPriceEtb.toLocaleString("en-US", { minimumFractionDigits: 2 })}
                        </td>
                        <td className="px-4 py-3 font-mono">{s.defaultDurationMin} min</td>
                        <td className="px-4 py-3">
                          {s.eligibleDentists.length === 0 ? (
                            <span className="text-[#64748B]">All Dentists</span>
                          ) : (
                            <div className="flex flex-wrap gap-1">
                              {s.eligibleDentists.map((ed) => (
                                <span
                                  key={ed.dentist.id}
                                  className="rounded-md bg-slate-100 px-2 py-0.5 text-[10px] font-medium text-[#0A2540]"
                                >
                                  {ed.dentist.fullName}
                                </span>
                              ))}
                            </div>
                          )}
                        </td>
                        <td className="px-4 py-3 space-x-1">
                          {s.isArchived ? (
                            <Badge tone="neutral">Archived</Badge>
                          ) : s.isActive ? (
                            <Badge tone="green">Active</Badge>
                          ) : (
                            <Badge tone="amber">Inactive</Badge>
                          )}
                          {s.isAvailableOnline && !s.isArchived && (
                            <Badge tone="blue">Online</Badge>
                          )}
                        </td>
                        <td className="px-4 py-3 text-right space-x-1.5 whitespace-nowrap">
                          <Button
                            size="sm"
                            variant="secondary"
                            onClick={() => openEditService(s)}
                          >
                            <Edit3 className="h-3 w-3" /> Edit
                          </Button>
                          <Button
                            size="sm"
                            variant="ghost"
                            onClick={() => setHistorySvc(s)}
                            title="Price Change History"
                          >
                            <History className="h-3.5 w-3.5" />
                          </Button>
                          {!s.isArchived ? (
                            <>
                              <Button
                                size="sm"
                                variant="ghost"
                                onClick={() =>
                                  toggleServiceFlag(s, { isActive: !s.isActive })
                                }
                              >
                                {s.isActive ? "Deactivate" : "Activate"}
                              </Button>
                              <Button
                                size="sm"
                                variant="ghost"
                                onClick={() =>
                                  toggleServiceFlag(s, { isArchived: true, isActive: false })
                                }
                                title="Archive service"
                              >
                                <Archive className="h-3.5 w-3.5 text-amber-700" />
                              </Button>
                            </>
                          ) : (
                            <Button
                              size="sm"
                              variant="secondary"
                              onClick={() =>
                                toggleServiceFlag(s, { isArchived: false, isActive: true })
                              }
                            >
                              Restore
                            </Button>
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </div>
      )}

      {tab === "categories" && (
        <div className="rounded-2xl border border-[#E2E8F0] bg-white overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-[#F7F9FC] text-[#475569] border-b border-[#E2E8F0]">
                <tr>
                  <th className="px-4 py-3 font-semibold">Category Name</th>
                  <th className="px-4 py-3 font-semibold">Amharic / Oromo</th>
                  <th className="px-4 py-3 font-semibold">Parent Category</th>
                  <th className="px-4 py-3 font-semibold">Status</th>
                  <th className="px-4 py-3 font-semibold text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#F1F5F9]">
                {categories.map((c) => (
                  <tr key={c.id} className="hover:bg-[#F7F9FC]">
                    <td className="px-4 py-3 font-semibold text-[#0A2540]">
                      {c.parent ? "↳ " : ""}
                      {c.nameEn}
                    </td>
                    <td className="px-4 py-3 text-[#475569]">
                      {[c.nameAm, c.nameOm].filter(Boolean).join(" · ") || "—"}
                    </td>
                    <td className="px-4 py-3">{c.parent?.nameEn || "Top-level"}</td>
                    <td className="px-4 py-3">
                      <Badge tone={c.isActive ? "green" : "neutral"}>
                        {c.isActive ? "Active" : "Inactive"}
                      </Badge>
                    </td>
                    <td className="px-4 py-3 text-right">
                      <Button size="sm" variant="secondary" onClick={() => openEditCategory(c)}>
                        Edit
                      </Button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Create/Edit Service Modal */}
      <Modal
        open={svcModalOpen}
        onClose={() => setSvcModalOpen(false)}
        title={editingSvc ? `Edit Service: ${editingSvc.nameEn}` : "Create New Dental Service"}
        maxWidth="max-w-2xl"
      >
        <form onSubmit={handleSaveService} className="space-y-4 text-xs">
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
            <div>
              <label className={labelClass}>Service Name (English) *</label>
              <input
                type="text"
                required
                value={nameEn}
                onChange={(e) => setNameEn(e.target.value)}
                className={inputClass}
              />
            </div>
            <div>
              <label className={labelClass}>Name (Amharic)</label>
              <input
                type="text"
                value={nameAm}
                onChange={(e) => setNameAm(e.target.value)}
                className={inputClass}
              />
            </div>
            <div>
              <label className={labelClass}>Name (Afaan Oromoo)</label>
              <input
                type="text"
                value={nameOm}
                onChange={(e) => setNameOm(e.target.value)}
                className={inputClass}
              />
            </div>
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
            <div>
              <label className={labelClass}>Category</label>
              <select
                value={categoryId}
                onChange={(e) => setCategoryId(e.target.value)}
                className={inputClass}
              >
                <option value="">General</option>
                {categories.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.parent ? `${c.parent.nameEn} → ${c.nameEn}` : c.nameEn}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className={labelClass}>Default Price (ETB) *</label>
              <input
                type="number"
                required
                min={0}
                step="0.01"
                value={defaultPriceEtb}
                onChange={(e) => setDefaultPriceEtb(e.target.value)}
                className={inputClass}
              />
            </div>
            <div>
              <label className={labelClass}>Duration (Minutes) *</label>
              <input
                type="number"
                required
                min={5}
                step={5}
                value={defaultDurationMin}
                onChange={(e) => setDefaultDurationMin(e.target.value)}
                className={inputClass}
              />
            </div>
          </div>

          {editingSvc && Number(defaultPriceEtb) !== editingSvc.defaultPriceEtb && (
            <div>
              <label className={labelClass}>Price Change Reason (Recorded in Audit History)</label>
              <input
                type="text"
                placeholder="e.g., Annual material cost adjustment"
                value={priceChangeReason}
                onChange={(e) => setPriceChangeReason(e.target.value)}
                className={inputClass}
              />
            </div>
          )}

          <div>
            <label className={labelClass}>Clinical / Public Description</label>
            <textarea
              rows={2}
              value={descriptionEn}
              onChange={(e) => setDescriptionEn(e.target.value)}
              className={inputClass}
            />
          </div>

          <div>
            <label className={labelClass}>Eligible Dentists</label>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 rounded-xl border border-[#E2E8F0] bg-[#F7F9FC] p-3">
              {dentists.map((d) => {
                const checked = selectedDentists.includes(d.id);
                return (
                  <label key={d.id} className="flex items-center gap-2 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={checked}
                      onChange={() =>
                        setSelectedDentists((prev) =>
                          checked ? prev.filter((id) => id !== d.id) : [...prev, d.id]
                        )
                      }
                    />
                    <span className="font-medium text-[#0A2540]">{d.fullName}</span>
                  </label>
                );
              })}
            </div>
          </div>

          <label className="flex items-center gap-2 cursor-pointer">
            <input
              type="checkbox"
              checked={isAvailableOnline}
              onChange={(e) => setIsAvailableOnline(e.target.checked)}
            />
            <span className="font-semibold text-[#0A2540]">
              Available for public website & online appointment booking
            </span>
          </label>

          <div className="flex justify-end gap-2 pt-2">
            <Button type="button" variant="secondary" onClick={() => setSvcModalOpen(false)}>
              Cancel
            </Button>
            <Button type="submit" loading={savingSvc}>
              <CheckCircle2 className="h-3.5 w-3.5" />
              {editingSvc ? "Save Service Changes" : "Create Service"}
            </Button>
          </div>
        </form>
      </Modal>

      {/* Price History Modal */}
      <Modal
        open={Boolean(historySvc)}
        onClose={() => setHistorySvc(null)}
        title={`Price History: ${historySvc?.nameEn || ""}`}
      >
        {historySvc && historySvc.priceHistory.length === 0 ? (
          <p className="text-xs text-[#475569]">No price changes recorded since creation.</p>
        ) : (
          <div className="divide-y divide-[#F1F5F9] text-xs">
            {historySvc?.priceHistory.map((h) => (
              <div key={h.id} className="py-2.5 flex items-start justify-between gap-3">
                <div>
                  <p className="font-mono font-semibold text-[#0A2540]">
                    ETB {h.previousPriceEtb.toLocaleString()} → ETB{" "}
                    {h.newPriceEtb.toLocaleString()}
                  </p>
                  <p className="text-[11px] text-[#475569]">
                    By {h.changedBy?.fullName || "Admin"}
                    {h.reason ? ` · ${h.reason}` : ""}
                  </p>
                </div>
                <span className="font-mono text-[11px] text-[#64748B]">
                  {new Date(h.changedAt).toLocaleString()}
                </span>
              </div>
            ))}
          </div>
        )}
      </Modal>

      {/* Category Modal */}
      <Modal
        open={catModalOpen}
        onClose={() => setCatModalOpen(false)}
        title={editingCat ? "Edit Service Category" : "New Service Category / Subcategory"}
      >
        <form onSubmit={handleSaveCategory} className="space-y-3 text-xs">
          <div>
            <label className={labelClass}>Category Name (English) *</label>
            <input
              type="text"
              required
              value={catNameEn}
              onChange={(e) => setCatNameEn(e.target.value)}
              className={inputClass}
            />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className={labelClass}>Amharic Name</label>
              <input
                type="text"
                value={catNameAm}
                onChange={(e) => setCatNameAm(e.target.value)}
                className={inputClass}
              />
            </div>
            <div>
              <label className={labelClass}>Afaan Oromoo Name</label>
              <input
                type="text"
                value={catNameOm}
                onChange={(e) => setCatNameOm(e.target.value)}
                className={inputClass}
              />
            </div>
          </div>
          <div>
            <label className={labelClass}>Parent Category (Optional — makes this a Subcategory)</label>
            <select
              value={catParentId}
              onChange={(e) => setCatParentId(e.target.value)}
              className={inputClass}
            >
              <option value="">None (Top-Level Category)</option>
              {categories
                .filter((c) => !c.parentId && c.id !== editingCat?.id)
                .map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.nameEn}
                  </option>
                ))}
            </select>
          </div>
          <div>
            <label className={labelClass}>Description</label>
            <textarea
              rows={2}
              value={catDesc}
              onChange={(e) => setCatDesc(e.target.value)}
              className={inputClass}
            />
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <Button type="button" variant="secondary" onClick={() => setCatModalOpen(false)}>
              Cancel
            </Button>
            <Button type="submit" loading={savingCat}>
              Save Category
            </Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}

