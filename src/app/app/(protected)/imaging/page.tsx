"use client";

import React, { useEffect, useMemo, useState } from "react";
import {
  Download,
  Edit3,
  ExternalLink,
  Eye,
  FileImage,
  FileText,
  Plus,
  Search,
  Trash2,
  UploadCloud,
} from "lucide-react";
import {
  AlertBanner,
  Badge,
  Button,
  EmptyState,
  Modal,
  PageHeader,
  SearchableSelect,
  inputClass,
  labelClass,
} from "@/components/ui/ClinicUI";

interface DocRow {
  id: string;
  title: string;
  category: string;
  fileUrl: string;
  mimeType: string | null;
  notes: string | null;
  uploadedAt: string;
  patient: { id: string; patientCode: string; fullName: string; phone?: string };
}

interface PatientOpt {
  id: string;
  patientCode: string;
  fullName: string;
  phone?: string;
}

const DOC_CATEGORIES = [
  { value: "", label: "All Categories" },
  { value: "XRAY", label: "Dental X-Ray" },
  { value: "INTRAORAL_PHOTO", label: "Intraoral Photo" },
  { value: "CONSENT", label: "Signed Consent" },
  { value: "LAB_RESULT", label: "Lab Result" },
  { value: "EXTERNAL_DOC", label: "External Document" },
];

export default function ImagingPage() {
  const [documents, setDocuments] = useState<DocRow[]>([]);
  const [patients, setPatients] = useState<PatientOpt[]>([]);
  const [alert, setAlert] = useState<{ type: "success" | "error"; message: string } | null>(null);

  // Filters
  const [search, setSearch] = useState("");
  const [catFilter, setCatFilter] = useState("");
  const [patientFilter, setPatientFilter] = useState("");

  // Upload modal
  const [uploadOpen, setUploadOpen] = useState(false);
  const [patientId, setPatientId] = useState("");
  const [title, setTitle] = useState("");
  const [category, setCategory] = useState("XRAY");
  const [notes, setNotes] = useState("");
  const [file, setFile] = useState<File | null>(null);
  const [uploading, setUploading] = useState(false);

  // Edit modal
  const [editDoc, setEditDoc] = useState<DocRow | null>(null);
  const [editPatientId, setEditPatientId] = useState("");
  const [editTitle, setEditTitle] = useState("");
  const [editCategory, setEditCategory] = useState("XRAY");
  const [editNotes, setEditNotes] = useState("");
  const [savingEdit, setSavingEdit] = useState(false);

  // Preview modal
  const [previewDoc, setPreviewDoc] = useState<DocRow | null>(null);

  async function loadDocs() {
    const res = await fetch("/api/app/documents");
    if (res.ok) {
      const data = await res.json();
      setDocuments(data.documents || []);
      setPatients(data.patients || []);
    }
  }

  useEffect(() => {
    queueMicrotask(() => {
      void loadDocs();
    });
  }, []);

  const patientOptions = useMemo(
    () =>
      patients.map((p) => ({
        value: p.id,
        label: p.fullName,
        sublabel: `${p.patientCode}${p.phone ? ` · ${p.phone}` : ""}`,
      })),
    [patients]
  );

  async function handleAttach(e: React.FormEvent) {
    e.preventDefault();
    if (!patientId) {
      setAlert({ type: "error", message: "Please select a patient first." });
      return;
    }
    setAlert(null);
    setUploading(true);
    try {
      let res: Response;
      if (file) {
        const fd = new FormData();
        fd.append("patientId", patientId);
        fd.append("title", title);
        fd.append("category", category);
        if (notes) fd.append("notes", notes);
        fd.append("file", file);
        res = await fetch("/api/app/documents", { method: "POST", body: fd });
      } else {
        res = await fetch("/api/app/documents", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ patientId, title, category, notes }),
        });
      }
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || "Upload failed");
      }
      setUploadOpen(false);
      setTitle("");
      setNotes("");
      setFile(null);
      setAlert({ type: "success", message: "Clinical document saved securely." });
      loadDocs();
    } catch (err) {
      setAlert({
        type: "error",
        message: err instanceof Error ? err.message : "Upload failed",
      });
    } finally {
      setUploading(false);
    }
  }

  function openEditModal(d: DocRow) {
    setEditDoc(d);
    setEditPatientId(d.patient.id);
    setEditTitle(d.title);
    setEditCategory(d.category);
    setEditNotes(d.notes || "");
  }

  async function handleEditSave(e: React.FormEvent) {
    e.preventDefault();
    if (!editDoc) return;
    setSavingEdit(true);
    try {
      const res = await fetch("/api/app/documents", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          id: editDoc.id,
          patientId: editPatientId,
          title: editTitle,
          category: editCategory,
          notes: editNotes,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Failed to update document");
      setEditDoc(null);
      setAlert({ type: "success", message: "Document details updated." });
      loadDocs();
    } catch (err) {
      setAlert({
        type: "error",
        message: err instanceof Error ? err.message : "Update failed",
      });
    } finally {
      setSavingEdit(false);
    }
  }

  async function handleDeleteDoc(d: DocRow) {
    if (!window.confirm(`Permanently delete "${d.title}" for ${d.patient.fullName}?`)) return;
    const res = await fetch(`/api/app/documents?id=${encodeURIComponent(d.id)}`, {
      method: "DELETE",
    });
    if (res.ok) {
      setAlert({ type: "success", message: `Deleted "${d.title}".` });
      if (previewDoc?.id === d.id) setPreviewDoc(null);
      loadDocs();
    } else {
      const data = await res.json().catch(() => ({}));
      setAlert({ type: "error", message: data.error || "Unable to delete document." });
    }
  }

  const filtered = useMemo(() => {
    return documents.filter((d) => {
      if (catFilter && d.category !== catFilter) return false;
      if (patientFilter && d.patient.id !== patientFilter) return false;
      if (search.trim()) {
        const q = search.toLowerCase();
        return (
          d.title.toLowerCase().includes(q) ||
          d.patient.fullName.toLowerCase().includes(q) ||
          d.patient.patientCode.toLowerCase().includes(q) ||
          (d.notes && d.notes.toLowerCase().includes(q))
        );
      }
      return true;
    });
  }, [documents, catFilter, patientFilter, search]);

  const isImageDoc = (d: DocRow) => Boolean(d.mimeType && d.mimeType.startsWith("image/"));
  const isPdfDoc = (d: DocRow) => d.mimeType === "application/pdf";

  return (
    <div className="space-y-6">
      <PageHeader
        title="Imaging & Clinical Documents"
        subtitle="Manage dental X-rays, intraoral photographs, consent forms, and lab results with search, previews, and role-based access."
        actions={
          <Button
            onClick={() => {
              if (!patientId && patients[0]) setPatientId(patients[0].id);
              setUploadOpen(true);
            }}
          >
            <UploadCloud className="h-4 w-4" /> Upload Document / X-Ray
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

      {/* Search, Patient Filter & Category Chips */}
      <div className="rounded-2xl border border-[#E2E8F0] bg-white p-4 space-y-3">
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-12">
          <div className="sm:col-span-7 flex items-center gap-2 rounded-xl border border-[#CBD5E1] bg-[#F7F9FC] px-3.5 py-2.5">
            <Search className="h-4 w-4 text-[#475569]" />
            <input
              type="search"
              placeholder="Search document title, patient name/code, or clinical notes..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="w-full bg-transparent text-sm focus:outline-none"
            />
          </div>
          <div className="sm:col-span-5">
            <SearchableSelect
              value={patientFilter}
              onChange={setPatientFilter}
              options={patientOptions}
              emptyOptionLabel="All Patients"
              searchPlaceholder="Filter by patient name or ID..."
            />
          </div>
        </div>

        <div className="flex flex-wrap gap-2">
          {DOC_CATEGORIES.map((c) => {
            const count =
              c.value === ""
                ? documents.length
                : documents.filter((d) => d.category === c.value).length;
            return (
              <button
                key={c.value || "all"}
                type="button"
                onClick={() => setCatFilter(c.value)}
                className={`rounded-full px-3.5 py-1.5 text-xs font-semibold cursor-pointer transition-colors ${
                  catFilter === c.value
                    ? "bg-[#0B63CE] text-white"
                    : "bg-[#F7F9FC] border border-[#E2E8F0] text-[#475569] hover:text-[#0A2540]"
                }`}
              >
                {c.label} ({count})
              </button>
            );
          })}
        </div>
      </div>

      {filtered.length === 0 ? (
        <EmptyState
          icon={<FileImage className="h-6 w-6" />}
          title="No clinical documents match"
          description="Upload patient radiographs, intraoral photos, or signed consent PDFs to manage them here."
          action={
            <Button onClick={() => setUploadOpen(true)}>
              <Plus className="h-4 w-4" /> Upload First Document
            </Button>
          }
        />
      ) : (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
          {filtered.map((d) => {
            const hasBinary = d.fileUrl && d.fileUrl !== "metadata-only";
            const fileEndpoint = `/api/app/documents/${d.id}/file`;
            return (
              <div
                key={d.id}
                className="flex flex-col justify-between rounded-2xl border border-[#E2E8F0] bg-white overflow-hidden shadow-sm hover:border-[#0B63CE] transition-colors"
              >
                <div>
                  {/* Thumbnail Preview */}
                  {hasBinary && isImageDoc(d) ? (
                    <button
                      type="button"
                      onClick={() => setPreviewDoc(d)}
                      className="block w-full h-44 bg-slate-900 overflow-hidden cursor-pointer group relative"
                    >
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img
                        src={fileEndpoint}
                        alt={d.title}
                        className="h-full w-full object-cover group-hover:scale-105 transition-transform duration-200"
                      />
                      <span className="absolute bottom-2 right-2 rounded-lg bg-slate-900/75 px-2.5 py-1 text-xs font-semibold text-white">
                        Click to Zoom
                      </span>
                    </button>
                  ) : (
                    <div className="h-24 bg-[#F7F9FC] border-b border-[#E2E8F0] flex items-center justify-center text-[#0B63CE]">
                      {isPdfDoc(d) ? (
                        <FileText className="h-9 w-9" />
                      ) : (
                        <FileImage className="h-9 w-9" />
                      )}
                    </div>
                  )}

                  <div className="p-4 space-y-2 text-sm">
                    <div className="flex items-center justify-between gap-2">
                      <Badge tone="blue">{d.category.replace(/_/g, " ")}</Badge>
                      <span className="font-mono text-xs text-[#64748B]">
                        {new Date(d.uploadedAt).toLocaleDateString()}
                      </span>
                    </div>
                    <h3 className="font-bold text-base text-[#0A2540]">{d.title}</h3>
                    <p className="text-xs font-medium text-[#475569]">
                      <span className="font-mono text-[#0B63CE]">{d.patient.patientCode}</span> ·{" "}
                      {d.patient.fullName}
                    </p>
                    {d.notes && <p className="text-xs text-[#475569]">{d.notes}</p>}
                  </div>
                </div>

                <div className="border-t border-[#F1F5F9] px-4 py-3 flex flex-wrap items-center justify-between gap-2 bg-[#F7F9FC]/60">
                  <div className="flex flex-wrap gap-1.5">
                    {hasBinary && (
                      <>
                        <Button size="sm" variant="secondary" onClick={() => setPreviewDoc(d)}>
                          <Eye className="h-3.5 w-3.5" /> View
                        </Button>
                        <a
                          href={fileEndpoint}
                          download
                          className="inline-flex items-center gap-1 rounded-xl border border-[#CBD5E1] bg-white px-3 py-1.5 text-xs font-semibold text-[#0A2540] hover:border-[#0B63CE] hover:text-[#0B63CE]"
                        >
                          <Download className="h-3.5 w-3.5" /> Download
                        </a>
                      </>
                    )}
                  </div>
                  <div className="flex items-center gap-1">
                    <Button
                      size="sm"
                      variant="ghost"
                      onClick={() => openEditModal(d)}
                      title="Edit details"
                    >
                      <Edit3 className="h-3.5 w-3.5" />
                    </Button>
                    <Button
                      size="sm"
                      variant="ghost"
                      onClick={() => handleDeleteDoc(d)}
                      title="Delete document"
                    >
                      <Trash2 className="h-3.5 w-3.5 text-[#D9232E]" />
                    </Button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Upload Document Modal */}
      <Modal
        open={uploadOpen}
        onClose={() => setUploadOpen(false)}
        title="Upload Clinical Document / Radiograph"
        maxWidth="max-w-xl"
      >
        <form onSubmit={handleAttach} className="space-y-4 text-sm">
          <div>
            <label className={labelClass}>Patient *</label>
            <SearchableSelect
              value={patientId}
              onChange={setPatientId}
              options={patientOptions}
              placeholder="Select patient..."
              searchPlaceholder="Search patient name, code, or phone..."
            />
          </div>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div>
              <label className={labelClass}>Document Title *</label>
              <input
                type="text"
                required
                placeholder="e.g., Periapical X-ray #36"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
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
                <option value="XRAY">Dental X-Ray</option>
                <option value="INTRAORAL_PHOTO">Intraoral Photograph</option>
                <option value="CONSENT">Signed Consent Form</option>
                <option value="LAB_RESULT">Lab Result</option>
                <option value="EXTERNAL_DOC">External Clinical Document</option>
              </select>
            </div>
          </div>
          <div>
            <label className={labelClass}>Image or PDF File (Max 10 MB)</label>
            <input
              type="file"
              accept="image/jpeg,image/png,image/webp,application/pdf"
              onChange={(e) => setFile(e.target.files?.[0] || null)}
              className={inputClass}
            />
          </div>
          <div>
            <label className={labelClass}>Clinical Notes (Optional)</label>
            <textarea
              rows={2}
              placeholder="Radiographic findings or document context"
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              className={inputClass}
            />
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <Button type="button" variant="secondary" onClick={() => setUploadOpen(false)}>
              Cancel
            </Button>
            <Button type="submit" loading={uploading}>
              <UploadCloud className="h-4 w-4" /> Attach Document
            </Button>
          </div>
        </form>
      </Modal>

      {/* Edit Metadata Modal */}
      <Modal
        open={Boolean(editDoc)}
        onClose={() => setEditDoc(null)}
        title={`Edit Document: ${editDoc?.title || ""}`}
      >
        <form onSubmit={handleEditSave} className="space-y-4 text-sm">
          <div>
            <label className={labelClass}>Patient *</label>
            <SearchableSelect
              value={editPatientId}
              onChange={setEditPatientId}
              options={patientOptions}
              searchPlaceholder="Search patient..."
            />
          </div>
          <div>
            <label className={labelClass}>Document Title *</label>
            <input
              type="text"
              required
              value={editTitle}
              onChange={(e) => setEditTitle(e.target.value)}
              className={inputClass}
            />
          </div>
          <div>
            <label className={labelClass}>Category</label>
            <select
              value={editCategory}
              onChange={(e) => setEditCategory(e.target.value)}
              className={inputClass}
            >
              <option value="XRAY">Dental X-Ray</option>
              <option value="INTRAORAL_PHOTO">Intraoral Photograph</option>
              <option value="CONSENT">Signed Consent Form</option>
              <option value="LAB_RESULT">Lab Result</option>
              <option value="EXTERNAL_DOC">External Clinical Document</option>
            </select>
          </div>
          <div>
            <label className={labelClass}>Notes</label>
            <textarea
              rows={2}
              value={editNotes}
              onChange={(e) => setEditNotes(e.target.value)}
              className={inputClass}
            />
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <Button type="button" variant="secondary" onClick={() => setEditDoc(null)}>
              Cancel
            </Button>
            <Button type="submit" loading={savingEdit}>
              Save Changes
            </Button>
          </div>
        </form>
      </Modal>

      {/* Inline Image / PDF Preview Modal */}
      <Modal
        open={Boolean(previewDoc)}
        onClose={() => setPreviewDoc(null)}
        title={previewDoc ? `${previewDoc.title} — ${previewDoc.patient.fullName}` : "Preview"}
        maxWidth="max-w-4xl"
      >
        {previewDoc && (
          <div className="space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-[#475569]">
              <span>
                {previewDoc.patient.patientCode} · {previewDoc.category.replace(/_/g, " ")} ·{" "}
                {new Date(previewDoc.uploadedAt).toLocaleString()}
              </span>
              <div className="flex gap-2">
                <a
                  href={`/api/app/documents/${previewDoc.id}/file`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1 font-semibold text-[#0B63CE] hover:underline"
                >
                  Open in New Tab <ExternalLink className="h-3.5 w-3.5" />
                </a>
                <a
                  href={`/api/app/documents/${previewDoc.id}/file`}
                  download
                  className="inline-flex items-center gap-1 font-semibold text-[#0A2540] hover:underline"
                >
                  <Download className="h-3.5 w-3.5" /> Download
                </a>
              </div>
            </div>
            {isImageDoc(previewDoc) ? (
              <div className="rounded-xl bg-slate-950 p-2 flex justify-center">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={`/api/app/documents/${previewDoc.id}/file`}
                  alt={previewDoc.title}
                  className="max-h-[70vh] object-contain rounded-lg"
                />
              </div>
            ) : isPdfDoc(previewDoc) ? (
              <iframe
                src={`/api/app/documents/${previewDoc.id}/file`}
                title={previewDoc.title}
                className="w-full h-[70vh] rounded-xl border border-[#E2E8F0]"
              />
            ) : (
              <p className="text-sm text-[#475569]">
                Preview not available for this file format. Use Download above.
              </p>
            )}
          </div>
        )}
      </Modal>
    </div>
  );
}
