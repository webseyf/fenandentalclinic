"use client";

import React, { useEffect, useState } from "react";
import QRCode from "qrcode";
import {
  CheckCircle2,
  Download,
  ExternalLink,
  Eye,
  MessageSquareHeart,
  Printer,
  QrCode,
  Star,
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

interface FeedbackRow {
  id: string;
  rating: number;
  message: string;
  patientName: string | null;
  contactPhone: string | null;
  contactEmail: string | null;
  serviceSlug: string | null;
  visitReference: string | null;
  category: string | null;
  status: string;
  internalNotes: string | null;
  resolutionNotes: string | null;
  displayName: string | null;
  isAnonymous: boolean;
  createdAt: string;
  publishedAt: string | null;
  reviewedBy: { fullName: string } | null;
  history: {
    id: string;
    fromStatus: string | null;
    toStatus: string;
    note: string | null;
    createdAt: string;
    actor: { fullName: string } | null;
  }[];
}

const FEEDBACK_STATUSES = [
  "NEW",
  "UNDER_REVIEW",
  "RESOLVED",
  "APPROVED_FOR_PUBLICATION",
  "PUBLISHED",
  "REJECTED",
];

export default function FeedbackManagementPage() {
  const [submissions, setSubmissions] = useState<FeedbackRow[]>([]);
  const [statusFilter, setStatusFilter] = useState("");
  const [qrDataUrl, setQrDataUrl] = useState("");
  const [feedbackUrl, setFeedbackUrl] = useState("");
  const [alert, setAlert] = useState<{ type: "success" | "error"; message: string } | null>(null);

  const [active, setActive] = useState<FeedbackRow | null>(null);
  const [editStatus, setEditStatus] = useState("");
  const [editCategory, setEditCategory] = useState("");
  const [editDisplayName, setEditDisplayName] = useState("");
  const [editAnonymous, setEditAnonymous] = useState(false);
  const [editInternalNotes, setEditInternalNotes] = useState("");
  const [editResolutionNotes, setEditResolutionNotes] = useState("");
  const [saving, setSaving] = useState(false);

  async function loadFeedback() {
    const res = await fetch("/api/app/feedback");
    if (res.ok) {
      const data = await res.json();
      setSubmissions(data.submissions || []);
    }
  }

  useEffect(() => {
    queueMicrotask(() => {
      void loadFeedback();
      if (typeof window !== "undefined") {
        const url = `${window.location.origin}/feedback`;
        setFeedbackUrl(url);
        QRCode.toDataURL(url, {
          width: 320,
          margin: 2,
          color: { dark: "#0A2540", light: "#FFFFFF" },
        })
          .then(setQrDataUrl)
          .catch(() => {});
      }
    });
  }, []);

  function openReview(fb: FeedbackRow) {
    setActive(fb);
    setEditStatus(fb.status);
    setEditCategory(fb.category || "Clinical Care");
    setEditDisplayName(fb.displayName || fb.patientName || "");
    setEditAnonymous(fb.isAnonymous);
    setEditInternalNotes(fb.internalNotes || "");
    setEditResolutionNotes(fb.resolutionNotes || "");
  }

  async function handleSaveReview(overrideStatus?: string) {
    if (!active) return;
    setSaving(true);
    setAlert(null);
    const targetStatus = overrideStatus || editStatus;
    try {
      const res = await fetch("/api/app/feedback", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          id: active.id,
          status: targetStatus,
          category: editCategory,
          displayName: editDisplayName,
          isAnonymous: editAnonymous,
          internalNotes: editInternalNotes,
          resolutionNotes: editResolutionNotes,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Failed to update feedback");
      setActive(null);
      setAlert({
        type: "success",
        message: `Feedback updated to ${targetStatus.replace(/_/g, " ")}.`,
      });
      loadFeedback();
    } catch (err) {
      setAlert({
        type: "error",
        message: err instanceof Error ? err.message : "Update failed",
      });
    } finally {
      setSaving(false);
    }
  }

  const visible = submissions.filter((s) => !statusFilter || s.status === statusFilter);
  const avgRating =
    submissions.length > 0
      ? (submissions.reduce((s, f) => s + f.rating, 0) / submissions.length).toFixed(1)
      : "—";

  return (
    <div className="space-y-6">
      <PageHeader
        title="Patient Feedback & Testimonials"
        subtitle="Generate reception QR codes, review private feedback, resolve complaints, and approve testimonials for the public homepage."
        actions={
          <a
            href="/feedback"
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1.5 rounded-xl border border-[#CBD5E1] bg-white px-4 py-2 text-xs font-semibold text-[#0A2540] hover:border-[#0B63CE]"
          >
            Open Public Feedback Form <ExternalLink className="h-3.5 w-3.5" />
          </a>
        }
      />

      {alert && (
        <AlertBanner
          type={alert.type}
          message={alert.message}
          onDismiss={() => setAlert(null)}
        />
      )}

      {/* QR Code Card + Summary */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <div className="lg:col-span-5 rounded-2xl border border-[#E2E8F0] bg-white p-6 flex flex-col sm:flex-row items-center gap-5">
          {qrDataUrl ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={qrDataUrl}
              alt="Patient feedback QR code"
              className="h-36 w-36 rounded-xl border border-[#E2E8F0] p-1.5 shrink-0"
            />
          ) : (
            <div className="h-36 w-36 flex items-center justify-center rounded-xl bg-[#F7F9FC]">
              <QrCode className="h-10 w-10 text-[#0B63CE]" />
            </div>
          )}
          <div className="space-y-2 text-xs">
            <h2 className="text-base font-bold text-[#0A2540]">Reception Feedback QR Code</h2>
            <p className="text-[#475569]">
              Print and display at reception. Patients scan to rate their visit without logging in.
            </p>
            <p className="font-mono text-[11px] text-[#0B63CE] break-all">{feedbackUrl}</p>
            <div className="no-print flex flex-wrap gap-2 pt-1">
              {qrDataUrl && (
                <a
                  href={qrDataUrl}
                  download="fenan-dental-feedback-qr.png"
                  className="inline-flex items-center gap-1.5 rounded-xl bg-[#0B63CE] px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-[#094FA6]"
                >
                  <Download className="h-3.5 w-3.5" /> Download PNG
                </a>
              )}
              <Button size="sm" variant="secondary" onClick={() => window.print()}>
                <Printer className="h-3.5 w-3.5" /> Print QR Card
              </Button>
            </div>
          </div>
        </div>

        <div className="no-print lg:col-span-7 grid grid-cols-2 sm:grid-cols-4 gap-4">
          <div className="rounded-2xl border border-[#E2E8F0] bg-white p-5">
            <p className="text-xs text-[#475569]">Total Submissions</p>
            <p className="mt-1 text-2xl font-bold text-[#0A2540]">{submissions.length}</p>
          </div>
          <div className="rounded-2xl border border-[#E2E8F0] bg-white p-5">
            <p className="text-xs text-[#475569]">Average Rating</p>
            <p className="mt-1 text-2xl font-bold text-amber-600">{avgRating} ★</p>
          </div>
          <div className="rounded-2xl border border-[#E2E8F0] bg-white p-5">
            <p className="text-xs text-[#475569]">New / Unreviewed</p>
            <p className="mt-1 text-2xl font-bold text-[#0B63CE]">
              {submissions.filter((s) => s.status === "NEW").length}
            </p>
          </div>
          <div className="rounded-2xl border border-[#E2E8F0] bg-white p-5">
            <p className="text-xs text-[#475569]">Published Live</p>
            <p className="mt-1 text-2xl font-bold text-emerald-700">
              {submissions.filter((s) => s.status === "PUBLISHED").length}
            </p>
          </div>
        </div>
      </div>

      {/* Filter */}
      <div className="no-print flex flex-wrap gap-2">
        <button
          type="button"
          onClick={() => setStatusFilter("")}
          className={`rounded-xl px-3.5 py-1.5 text-xs font-semibold cursor-pointer ${
            !statusFilter
              ? "bg-[#0A2540] text-white"
              : "bg-white border border-[#E2E8F0] text-[#475569]"
          }`}
        >
          All ({submissions.length})
        </button>
        {FEEDBACK_STATUSES.map((st) => (
          <button
            key={st}
            type="button"
            onClick={() => setStatusFilter(st)}
            className={`rounded-xl px-3.5 py-1.5 text-xs font-semibold cursor-pointer ${
              statusFilter === st
                ? "bg-[#0B63CE] text-white"
                : "bg-white border border-[#E2E8F0] text-[#475569]"
            }`}
          >
            {st.replace(/_/g, " ")} ({submissions.filter((s) => s.status === st).length})
          </button>
        ))}
      </div>

      {/* List */}
      {visible.length === 0 ? (
        <EmptyState
          icon={<MessageSquareHeart className="h-5 w-5" />}
          title="No feedback submissions in this view"
          description="Share the reception QR code with patients after their visit to collect feedback."
        />
      ) : (
        <div className="no-print space-y-3">
          {visible.map((fb) => (
            <div
              key={fb.id}
              className="rounded-2xl border border-[#E2E8F0] bg-white p-5 text-xs flex flex-col md:flex-row md:items-center justify-between gap-4"
            >
              <div className="space-y-1.5">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="inline-flex items-center gap-0.5 text-amber-500 font-bold">
                    {Array.from({ length: fb.rating }).map((_, i) => (
                      <Star key={i} className="h-3.5 w-3.5 fill-amber-400" />
                    ))}
                  </span>
                  <Badge
                    tone={
                      fb.status === "PUBLISHED"
                        ? "green"
                        : fb.status === "REJECTED"
                        ? "red"
                        : fb.status === "NEW"
                        ? "blue"
                        : "amber"
                    }
                  >
                    {fb.status.replace(/_/g, " ")}
                  </Badge>
                  {fb.category && <Badge tone="neutral">{fb.category}</Badge>}
                  <span className="font-mono text-[11px] text-[#64748B]">
                    {new Date(fb.createdAt).toLocaleString()}
                  </span>
                </div>
                <p className="text-sm text-[#0A2540]">&ldquo;{fb.message}&rdquo;</p>
                <p className="text-[#475569]">
                  Submitted by:{" "}
                  <strong>{fb.patientName || "Anonymous"}</strong>
                  {fb.contactPhone ? ` · ${fb.contactPhone}` : ""}
                  {fb.serviceSlug ? ` · Service: ${fb.serviceSlug}` : ""}
                  {fb.status === "PUBLISHED" &&
                    ` · Public Display: "${
                      fb.isAnonymous ? "Verified Patient" : fb.displayName || "Clinic Patient"
                    }"`}
                </p>
              </div>
              <Button size="sm" variant="secondary" onClick={() => openReview(fb)}>
                <Eye className="h-3.5 w-3.5" /> Review & Moderate
              </Button>
            </div>
          ))}
        </div>
      )}

      {/* Review & Publication Modal */}
      <Modal
        open={Boolean(active)}
        onClose={() => setActive(null)}
        title="Moderate Patient Feedback"
        maxWidth="max-w-2xl"
      >
        {active && (
          <div className="space-y-4 text-xs">
            <div className="rounded-xl border border-[#E2E8F0] bg-[#F7F9FC] p-4 space-y-1.5">
              <div className="flex items-center justify-between">
                <span className="font-bold text-amber-600">{active.rating} / 5 Stars</span>
                <Badge tone="blue">{active.status.replace(/_/g, " ")}</Badge>
              </div>
              <p className="text-sm text-[#0A2540]">{active.message}</p>
              <p className="text-[11px] text-[#475569]">
                Private Contact: {active.patientName || "Anonymous"} ·{" "}
                {active.contactPhone || "No phone"} · {active.contactEmail || "No email"}
              </p>
            </div>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div>
                <label className={labelClass}>Moderation Status</label>
                <select
                  value={editStatus}
                  onChange={(e) => setEditStatus(e.target.value)}
                  className={inputClass}
                >
                  {FEEDBACK_STATUSES.map((st) => (
                    <option key={st} value={st}>
                      {st.replace(/_/g, " ")}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className={labelClass}>Feedback Category</label>
                <select
                  value={editCategory}
                  onChange={(e) => setEditCategory(e.target.value)}
                  className={inputClass}
                >
                  <option value="Clinical Care">Clinical Care</option>
                  <option value="Reception & Scheduling">Reception & Scheduling</option>
                  <option value="Hygiene & Comfort">Hygiene & Comfort</option>
                  <option value="Pricing & Transparency">Pricing & Transparency</option>
                  <option value="Complaint">Complaint</option>
                </select>
              </div>
              <div>
                <label className={labelClass}>Public Display Name (if published)</label>
                <input
                  type="text"
                  disabled={editAnonymous}
                  value={editDisplayName}
                  onChange={(e) => setEditDisplayName(e.target.value)}
                  placeholder="e.g., Selam T."
                  className={inputClass}
                />
              </div>
              <div className="flex items-end pb-2">
                <label className="flex items-center gap-2 cursor-pointer font-semibold text-[#0A2540]">
                  <input
                    type="checkbox"
                    checked={editAnonymous}
                    onChange={(e) => setEditAnonymous(e.target.checked)}
                  />
                  Display as Anonymous (&ldquo;Verified Patient&rdquo;)
                </label>
              </div>
            </div>

            <div>
              <label className={labelClass}>Internal Staff Notes (Never shown publicly)</label>
              <textarea
                rows={2}
                value={editInternalNotes}
                onChange={(e) => setEditInternalNotes(e.target.value)}
                className={inputClass}
              />
            </div>

            <div>
              <label className={labelClass}>Complaint Resolution Notes</label>
              <textarea
                rows={2}
                value={editResolutionNotes}
                onChange={(e) => setEditResolutionNotes(e.target.value)}
                className={inputClass}
              />
            </div>

            {active.history.length > 0 && (
              <div className="border-t border-[#E2E8F0] pt-3">
                <p className="font-bold text-[#0A2540] mb-1">Moderation History</p>
                <div className="max-h-28 overflow-y-auto space-y-1 text-[11px] text-[#475569]">
                  {active.history.map((h) => (
                    <p key={h.id}>
                      {new Date(h.createdAt).toLocaleString()} ·{" "}
                      <strong>{h.toStatus.replace(/_/g, " ")}</strong> ·{" "}
                      {h.actor?.fullName || "Public"}
                    </p>
                  ))}
                </div>
              </div>
            )}

            <div className="flex flex-wrap justify-end gap-2 pt-2">
              <Button type="button" variant="secondary" onClick={() => setActive(null)}>
                Cancel
              </Button>
              <Button
                type="button"
                variant="danger"
                loading={saving}
                onClick={() => handleSaveReview("REJECTED")}
              >
                Reject
              </Button>
              <Button
                type="button"
                variant="navy"
                loading={saving}
                onClick={() => handleSaveReview()}
              >
                Save Review
              </Button>
              <Button
                type="button"
                loading={saving}
                onClick={() => handleSaveReview("PUBLISHED")}
              >
                <CheckCircle2 className="h-3.5 w-3.5" /> Approve & Publish
              </Button>
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
}

