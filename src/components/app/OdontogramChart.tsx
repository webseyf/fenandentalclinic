"use client";

import React, { useState } from "react";
import { CheckCircle2, Plus } from "lucide-react";

export interface ToothRecordItem {
  id: string;
  fdiNumber: number;
  dentitionType: string;
  surfaces: string | null;
  category: string; // EXISTING | PROPOSED | COMPLETED
  condition: string;
  procedureName: string | null;
  notes: string | null;
  recordedAt: string;
}

const PERMANENT_UPPER_RIGHT = [18, 17, 16, 15, 14, 13, 12, 11];
const PERMANENT_UPPER_LEFT = [21, 22, 23, 24, 25, 26, 27, 28];
const PERMANENT_LOWER_RIGHT = [48, 47, 46, 45, 44, 43, 42, 41];
const PERMANENT_LOWER_LEFT = [31, 32, 33, 34, 35, 36, 37, 38];

const PRIMARY_UPPER_RIGHT = [55, 54, 53, 52, 51];
const PRIMARY_UPPER_LEFT = [61, 62, 63, 64, 65];
const PRIMARY_LOWER_RIGHT = [85, 84, 83, 82, 81];
const PRIMARY_LOWER_LEFT = [71, 72, 73, 74, 75];

const SURFACES = ["M", "O", "D", "B", "L"];
const CONDITIONS = [
  "Caries",
  "Composite Filling",
  "Crown",
  "Zirconia Crown",
  "Implant",
  "Root Canal (RCT)",
  "Missing",
  "Extraction Indicated",
  "Fracture",
  "Bridge Pontic",
];

export function OdontogramChart({
  patientId,
  records,
  onRecordAdded,
  canEdit = true,
}: {
  patientId: string;
  records: ToothRecordItem[];
  onRecordAdded: () => void;
  canEdit?: boolean;
}) {
  const [dentition, setDentition] = useState<"PERMANENT" | "PRIMARY">("PERMANENT");
  const [selectedTooth, setSelectedTooth] = useState<number>(16);
  const [selectedSurfaces, setSelectedSurfaces] = useState<string[]>([]);
  const [category, setCategory] = useState<"EXISTING" | "PROPOSED" | "COMPLETED">("PROPOSED");
  const [condition, setCondition] = useState<string>("Caries");
  const [procedureName, setProcedureName] = useState<string>("");
  const [notes, setNotes] = useState<string>("");
  const [saving, setSaving] = useState(false);

  const toothRecords = records.filter((r) => r.fdiNumber === selectedTooth);

  function getToothStatusColor(fdi: number) {
    const recs = records.filter((r) => r.fdiNumber === fdi);
    if (recs.some((r) => r.category === "PROPOSED")) {
      return "border-amber-500 bg-amber-50 text-amber-900";
    }
    if (recs.some((r) => r.category === "COMPLETED")) {
      return "border-emerald-600 bg-emerald-50 text-emerald-900";
    }
    if (recs.some((r) => r.category === "EXISTING")) {
      return "border-slate-500 bg-slate-100 text-slate-800";
    }
    return "border-[#DDD5C7] bg-white text-[#1E2421]";
  }

  function toggleSurface(s: string) {
    setSelectedSurfaces((prev) =>
      prev.includes(s) ? prev.filter((x) => x !== s) : [...prev, s]
    );
  }

  async function handleSaveTooth(e: React.FormEvent) {
    e.preventDefault();
    if (!canEdit) return;
    setSaving(true);
    try {
      const res = await fetch("/api/app/odontogram", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          patientId,
          fdiNumber: selectedTooth,
          dentitionType: dentition,
          surfaces: selectedSurfaces.join(",") || null,
          category,
          condition,
          procedureName: procedureName.trim() || null,
          notes: notes.trim() || null,
        }),
      });
      if (res.ok) {
        setProcedureName("");
        setNotes("");
        setSelectedSurfaces([]);
        onRecordAdded();
      }
    } finally {
      setSaving(false);
    }
  }

  async function markCompleted(recordId: string) {
    await fetch("/api/app/odontogram", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id: recordId, category: "COMPLETED" }),
    });
    onRecordAdded();
  }

  const renderArchRow = (right: number[], left: number[], label: string) => (
    <div className="space-y-1.5">
      <p className="text-[11px] font-semibold uppercase tracking-wider text-[#55615B]">
        {label}
      </p>
      <div className="overflow-x-auto pb-1">
        <div className="inline-flex min-w-max items-center gap-1.5">
          <div className="flex gap-1 pr-2 border-r-2 border-[#B88E3D]">
            {right.map((fdi) => (
              <button
                key={fdi}
                type="button"
                onClick={() => setSelectedTooth(fdi)}
                className={`flex h-12 w-10 flex-col items-center justify-center rounded-lg border text-xs font-semibold transition-all ${getToothStatusColor(
                  fdi
                )} ${selectedTooth === fdi ? "ring-2 ring-[#123524] scale-105" : ""}`}
              >
                <span className="text-[10px] opacity-70">FDI</span>
                <span>{fdi}</span>
              </button>
            ))}
          </div>
          <div className="flex gap-1 pl-2">
            {left.map((fdi) => (
              <button
                key={fdi}
                type="button"
                onClick={() => setSelectedTooth(fdi)}
                className={`flex h-12 w-10 flex-col items-center justify-center rounded-lg border text-xs font-semibold transition-all ${getToothStatusColor(
                  fdi
                )} ${selectedTooth === fdi ? "ring-2 ring-[#123524] scale-105" : ""}`}
              >
                <span className="text-[10px] opacity-70">FDI</span>
                <span>{fdi}</span>
              </button>
            ))}
          </div>
        </div>
      </div>
    </div>
  );

  return (
    <div className="space-y-6">
      {/* Header & Dentition Switcher */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-2 rounded-full border border-[#DDD5C7] bg-[#FAF7F2] p-1">
          <button
            type="button"
            onClick={() => {
              setDentition("PERMANENT");
              setSelectedTooth(16);
            }}
            className={`rounded-full px-3.5 py-1 text-xs font-medium ${
              dentition === "PERMANENT"
                ? "bg-[#123524] text-white"
                : "text-[#55615B]"
            }`}
          >
            Permanent (11–48)
          </button>
          <button
            type="button"
            onClick={() => {
              setDentition("PRIMARY");
              setSelectedTooth(55);
            }}
            className={`rounded-full px-3.5 py-1 text-xs font-medium ${
              dentition === "PRIMARY" ? "bg-[#123524] text-white" : "text-[#55615B]"
            }`}
          >
            Primary (51–85)
          </button>
        </div>

        {/* Legend */}
        <div className="flex flex-wrap items-center gap-4 text-[11px]">
          <span className="inline-flex items-center gap-1.5">
            <span className="h-3 w-3 rounded border border-slate-500 bg-slate-100" />
            Existing
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="h-3 w-3 rounded border border-amber-500 bg-amber-50" />
            Proposed
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="h-3 w-3 rounded border border-emerald-600 bg-emerald-50" />
            Completed
          </span>
        </div>
      </div>

      {/* Arches */}
      <div className="rounded-2xl border border-[#E2E6E4] bg-[#FAF7F2] p-4 space-y-4">
        {dentition === "PERMANENT" ? (
          <>
            {renderArchRow(
              PERMANENT_UPPER_RIGHT,
              PERMANENT_UPPER_LEFT,
              "Upper Arch (Quadrant 1 | Quadrant 2)"
            )}
            {renderArchRow(
              PERMANENT_LOWER_RIGHT,
              PERMANENT_LOWER_LEFT,
              "Lower Arch (Quadrant 4 | Quadrant 3)"
            )}
          </>
        ) : (
          <>
            {renderArchRow(
              PRIMARY_UPPER_RIGHT,
              PRIMARY_UPPER_LEFT,
              "Primary Upper Arch (Q5 | Q6)"
            )}
            {renderArchRow(
              PRIMARY_LOWER_RIGHT,
              PRIMARY_LOWER_LEFT,
              "Primary Lower Arch (Q8 | Q7)"
            )}
          </>
        )}
      </div>

      {/* Selected Tooth Detail Panel */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <div className="lg:col-span-6 rounded-2xl border border-[#E2E6E4] bg-white p-5">
          <h3 className="font-serif text-xl font-semibold text-[#123524]">
            Tooth #{selectedTooth} History
          </h3>
          {toothRecords.length === 0 ? (
            <p className="mt-3 text-xs text-[#55615B]">
              No findings or procedures recorded for Tooth #{selectedTooth} yet.
            </p>
          ) : (
            <div className="mt-3 space-y-2.5">
              {toothRecords.map((rec) => (
                <div
                  key={rec.id}
                  className="flex items-start justify-between gap-3 rounded-xl border border-[#EFE9DD] bg-[#FAF7F2] p-3 text-xs"
                >
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="font-semibold text-[#123524]">{rec.condition}</span>
                      <span className="rounded-full bg-white px-2 py-0.5 text-[10px] font-semibold border border-[#DDD5C7]">
                        {rec.category}
                      </span>
                      {rec.surfaces && (
                        <span className="font-mono text-[10px] text-[#55615B]">
                          [{rec.surfaces}]
                        </span>
                      )}
                    </div>
                    {rec.procedureName && (
                      <p className="mt-1 text-[#1E2421]">Procedure: {rec.procedureName}</p>
                    )}
                    {rec.notes && <p className="mt-0.5 text-[#55615B]">{rec.notes}</p>}
                  </div>
                  {canEdit && rec.category === "PROPOSED" && (
                    <button
                      type="button"
                      onClick={() => markCompleted(rec.id)}
                      className="inline-flex shrink-0 items-center gap-1 rounded-lg bg-emerald-700 px-2.5 py-1 text-[11px] font-medium text-white hover:bg-emerald-800"
                    >
                      <CheckCircle2 className="h-3 w-3" />
                      Complete
                    </button>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>

        {canEdit && (
          <form
            onSubmit={handleSaveTooth}
            className="lg:col-span-6 rounded-2xl border border-[#E2E6E4] bg-white p-5 space-y-4"
          >
            <h3 className="font-serif text-xl font-semibold text-[#123524]">
              Record Finding / Procedure — Tooth #{selectedTooth}
            </h3>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div>
                <label className="block text-xs font-semibold text-[#123524]">Category</label>
                <select
                  value={category}
                  onChange={(e) =>
                    setCategory(e.target.value as "EXISTING" | "PROPOSED" | "COMPLETED")
                  }
                  className="mt-1 w-full rounded-xl border border-[#DDD5C7] bg-[#FAF7F2] px-3 py-2 text-xs"
                >
                  <option value="EXISTING">Existing Condition</option>
                  <option value="PROPOSED">Proposed Treatment</option>
                  <option value="COMPLETED">Completed Treatment</option>
                </select>
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#123524]">Condition</label>
                <select
                  value={condition}
                  onChange={(e) => setCondition(e.target.value)}
                  className="mt-1 w-full rounded-xl border border-[#DDD5C7] bg-[#FAF7F2] px-3 py-2 text-xs"
                >
                  {CONDITIONS.map((c) => (
                    <option key={c} value={c}>
                      {c}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-[#123524]">
                Surfaces (Optional)
              </label>
              <div className="mt-1.5 flex gap-2">
                {SURFACES.map((s) => (
                  <button
                    key={s}
                    type="button"
                    onClick={() => toggleSurface(s)}
                    className={`h-8 w-8 rounded-lg border text-xs font-semibold ${
                      selectedSurfaces.includes(s)
                        ? "border-[#123524] bg-[#123524] text-white"
                        : "border-[#DDD5C7] bg-[#FAF7F2] text-[#55615B]"
                    }`}
                  >
                    {s}
                  </button>
                ))}
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-[#123524]">
                Procedure (Optional)
              </label>
              <input
                type="text"
                value={procedureName}
                onChange={(e) => setProcedureName(e.target.value)}
                placeholder="e.g., Zirconia Crown, Composite Restoration"
                className="mt-1 w-full rounded-xl border border-[#DDD5C7] bg-[#FAF7F2] px-3 py-2 text-xs"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-[#123524]">Notes</label>
              <input
                type="text"
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                className="mt-1 w-full rounded-xl border border-[#DDD5C7] bg-[#FAF7F2] px-3 py-2 text-xs"
              />
            </div>

            <button
              type="submit"
              disabled={saving}
              className="inline-flex items-center gap-1.5 rounded-full bg-[#123524] px-5 py-2 text-xs font-medium text-[#FAF7F2] hover:bg-[#0B2217]"
            >
              <Plus className="h-3.5 w-3.5 text-[#B88E3D]" />
              {saving ? "Saving..." : "Save to Odontogram"}
            </button>
          </form>
        )}
      </div>
    </div>
  );
}

