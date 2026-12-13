"use client";

import React, { useEffect, useState } from "react";
import { Plus, FileImage, ExternalLink } from "lucide-react";

interface DocRow {
  id: string;
  title: string;
  category: string;
  fileUrl: string;
  mimeType: string | null;
  notes: string | null;
  uploadedAt: string;
  patient: { patientCode: string; fullName: string };
}

interface PatientOpt {
  id: string;
  patientCode: string;
  fullName: string;
}

export default function ImagingPage() {
  const [documents, setDocuments] = useState<DocRow[]>([]);
  const [patients, setPatients] = useState<PatientOpt[]>([]);
  const [patientId, setPatientId] = useState("");
  const [title, setTitle] = useState("");
  const [category, setCategory] = useState("XRAY");
  const [notes, setNotes] = useState("");
  const [file, setFile] = useState<File | null>(null);
  const [error, setError] = useState("");
  const [uploading, setUploading] = useState(false);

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

  async function handleAttach(e: React.FormEvent) {
    e.preventDefault();
    setError("");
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
        setError(data.error || "Upload failed");
        return;
      }
      setTitle("");
      setNotes("");
      setFile(null);
      loadDocs();
    } finally {
      setUploading(false);
    }
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-bold text-[#0A2540]">
          Imaging & Clinical Documents
        </h1>
        <p className="text-xs text-[#475569]">
          Private, role-restricted storage for dental X-rays, intraoral photographs, lab results, and signed consents (max 10 MB).
        </p>
      </div>

      <form
        onSubmit={handleAttach}
        className="rounded-2xl border border-[#CBD5E1] bg-white p-5 space-y-4"
      >
        <h2 className="text-base font-bold text-[#0A2540]">
          Upload Clinical Document / Image
        </h2>
        {error && <p className="rounded-xl bg-red-50 px-4 py-2 text-xs text-red-700">{error}</p>}
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-5">
          <select
            required
            value={patientId}
            onChange={(e) => setPatientId(e.target.value)}
            className="rounded-xl border border-[#E2E8F0] bg-[#F7F9FC] px-3 py-2 text-xs"
          >
            <option value="">Select Patient...</option>
            {patients.map((p) => (
              <option key={p.id} value={p.id}>
                {p.patientCode} — {p.fullName}
              </option>
            ))}
          </select>
          <input
            type="text"
            required
            placeholder="Document Title (e.g., Periapical X-ray #36)"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            className="rounded-xl border border-[#E2E8F0] bg-[#F7F9FC] px-3 py-2 text-xs"
          />
          <select
            value={category}
            onChange={(e) => setCategory(e.target.value)}
            className="rounded-xl border border-[#E2E8F0] bg-[#F7F9FC] px-3 py-2 text-xs"
          >
            <option value="XRAY">Dental X-Ray</option>
            <option value="INTRAORAL_PHOTO">Intraoral Photograph</option>
            <option value="CONSENT">Signed Consent Form</option>
            <option value="LAB_RESULT">Lab Result</option>
            <option value="EXTERNAL_DOC">External Clinical Document</option>
          </select>
          <input
            type="file"
            accept="image/jpeg,image/png,image/webp,application/pdf"
            onChange={(e) => setFile(e.target.files?.[0] || null)}
            className="rounded-xl border border-[#E2E8F0] bg-[#F7F9FC] px-3 py-1.5 text-xs"
          />
          <input
            type="text"
            placeholder="Notes"
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            className="rounded-xl border border-[#E2E8F0] bg-[#F7F9FC] px-3 py-2 text-xs"
          />
        </div>
        <button
          type="submit"
          disabled={uploading}
          className="inline-flex items-center gap-1.5 rounded-full bg-[#0B63CE] px-5 py-2 text-xs font-semibold text-white disabled:opacity-60"
        >
          <Plus className="h-3.5 w-3.5" /> {uploading ? "Uploading..." : "Attach Document"}
        </button>
      </form>

      <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
        {documents.length === 0 ? (
          <p className="col-span-3 rounded-2xl border border-[#E2E8F0] bg-white p-6 text-center text-xs text-[#475569]">
            No clinical documents attached yet.
          </p>
        ) : (
          documents.map((d) => (
            <div
              key={d.id}
              className="rounded-2xl border border-[#E2E8F0] bg-white p-4 text-xs space-y-2"
            >
              <div className="flex items-center justify-between">
                <span className="rounded-full bg-[#EAF2FD] px-2.5 py-0.5 text-[10px] font-semibold text-[#0B63CE]">
                  {d.category}
                </span>
                <FileImage className="h-4 w-4 text-[#0B63CE]" />
              </div>
              <p className="font-semibold text-[#0A2540]">{d.title}</p>
              <p className="text-[#475569]">
                {d.patient.patientCode} · {d.patient.fullName}
              </p>
              {d.notes && <p className="text-[#475569]">{d.notes}</p>}
              {d.fileUrl !== "metadata-only" && (
                <a
                  href={`/api/app/documents/${d.id}/file`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1 text-[11px] font-semibold text-[#0B63CE] hover:underline"
                >
                  View Secure File <ExternalLink className="h-3 w-3" />
                </a>
              )}
            </div>
          ))
        )}
      </div>
    </div>
  );
}
