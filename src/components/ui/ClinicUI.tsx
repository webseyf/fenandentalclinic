"use client";

import React, { useEffect, useMemo, useRef, useState } from "react";
import { Check, ChevronDown, Loader2, Search, X } from "lucide-react";

type ButtonVariant = "primary" | "secondary" | "navy" | "danger" | "ghost";
type ButtonSize = "sm" | "md" | "lg";

export function Button({
  variant = "primary",
  size = "md",
  loading = false,
  disabled,
  className = "",
  children,
  ...props
}: React.ButtonHTMLAttributes<HTMLButtonElement> & {
  variant?: ButtonVariant;
  size?: ButtonSize;
  loading?: boolean;
}) {
  const base =
    "inline-flex items-center justify-center gap-1.5 font-semibold rounded-xl transition-all duration-150 cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-[#0B63CE]/40 active:scale-[0.99] disabled:opacity-50 disabled:cursor-not-allowed disabled:active:scale-100";

  const variants: Record<ButtonVariant, string> = {
    primary: "bg-[#0B63CE] text-white hover:bg-[#094FA6] shadow-sm",
    navy: "bg-[#0A2540] text-white hover:bg-[#13385E] shadow-sm",
    secondary:
      "border border-[#CBD5E1] bg-white text-[#0A2540] hover:border-[#0B63CE] hover:text-[#0B63CE] hover:bg-[#F7F9FC]",
    danger: "bg-[#D9232E] text-white hover:bg-[#B81C25] shadow-sm",
    ghost: "text-[#475569] hover:bg-[#F1F5F9] hover:text-[#0A2540]",
  };

  const sizes: Record<ButtonSize, string> = {
    sm: "px-3 py-1.5 text-xs",
    md: "px-4 py-2.5 text-sm",
    lg: "px-6 py-3 text-base",
  };

  return (
    <button
      disabled={disabled || loading}
      className={`${base} ${variants[variant]} ${sizes[size]} ${className}`}
      {...props}
    >
      {loading && <Loader2 className="h-4 w-4 animate-spin" />}
      {children}
    </button>
  );
}

type BadgeTone = "neutral" | "blue" | "green" | "amber" | "red" | "navy";

export function Badge({
  tone = "neutral",
  className = "",
  children,
}: {
  tone?: BadgeTone;
  className?: string;
  children: React.ReactNode;
}) {
  const tones: Record<BadgeTone, string> = {
    neutral: "bg-slate-100 text-slate-700 border-slate-200",
    blue: "bg-[#EAF2FD] text-[#0B63CE] border-blue-200",
    green: "bg-emerald-50 text-emerald-800 border-emerald-200",
    amber: "bg-amber-50 text-amber-800 border-amber-200",
    red: "bg-red-50 text-red-700 border-red-200",
    navy: "bg-[#0A2540] text-white border-[#0A2540]",
  };
  return (
    <span
      className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-xs font-semibold ${tones[tone]} ${className}`}
    >
      {children}
    </span>
  );
}

export function PageHeader({
  title,
  subtitle,
  actions,
}: {
  title: string;
  subtitle?: string;
  actions?: React.ReactNode;
}) {
  return (
    <div className="no-print flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
      <div>
        <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-[#0A2540]">
          {title}
        </h1>
        {subtitle && <p className="mt-1 text-sm text-[#475569]">{subtitle}</p>}
      </div>
      {actions && <div className="flex flex-wrap items-center gap-2.5">{actions}</div>}
    </div>
  );
}

export function AlertBanner({
  type = "info",
  message,
  onDismiss,
}: {
  type?: "success" | "error" | "warning" | "info";
  message: string;
  onDismiss?: () => void;
}) {
  if (!message) return null;
  const styles = {
    success: "border-emerald-300 bg-emerald-50 text-emerald-900",
    error: "border-red-300 bg-red-50 text-red-800",
    warning: "border-amber-300 bg-amber-50 text-amber-900",
    info: "border-blue-200 bg-[#EAF2FD] text-[#0A2540]",
  }[type];

  return (
    <div
      role="status"
      className={`no-print flex items-center justify-between gap-3 rounded-xl border px-4 py-3 text-sm font-medium ${styles}`}
    >
      <span>{message}</span>
      {onDismiss && (
        <button
          type="button"
          onClick={onDismiss}
          className="rounded-lg p-1 hover:bg-black/5 cursor-pointer"
          aria-label="Dismiss alert"
        >
          <X className="h-4 w-4" />
        </button>
      )}
    </div>
  );
}

export function Modal({
  open,
  onClose,
  title,
  maxWidth = "max-w-lg",
  children,
}: {
  open: boolean;
  onClose: () => void;
  title: string;
  maxWidth?: string;
  children: React.ReactNode;
}) {
  if (!open) return null;
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 backdrop-blur-[1px] p-4 overflow-y-auto">
      <div
        className={`w-full ${maxWidth} rounded-2xl border border-[#E2E8F0] bg-white shadow-2xl my-auto`}
      >
        <div className="no-print flex items-center justify-between border-b border-[#E2E8F0] px-6 py-4">
          <h2 className="text-lg font-bold text-[#0A2540]">{title}</h2>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1.5 text-[#475569] hover:bg-[#F1F5F9] hover:text-[#0A2540] cursor-pointer"
            aria-label="Close dialog"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
        <div className="p-6 max-h-[84vh] overflow-y-auto">{children}</div>
      </div>
    </div>
  );
}

export function EmptyState({
  icon,
  title,
  description,
  action,
}: {
  icon?: React.ReactNode;
  title: string;
  description?: string;
  action?: React.ReactNode;
}) {
  return (
    <div className="rounded-2xl border border-dashed border-[#CBD5E1] bg-white p-10 text-center space-y-2.5">
      {icon && (
        <div className="mx-auto flex h-11 w-11 items-center justify-center rounded-full bg-[#EAF2FD] text-[#0B63CE]">
          {icon}
        </div>
      )}
      <p className="text-base font-semibold text-[#0A2540]">{title}</p>
      {description && <p className="text-sm text-[#475569] max-w-md mx-auto">{description}</p>}
      {action && <div className="pt-2">{action}</div>}
    </div>
  );
}

export interface SearchableOption {
  value: string;
  label: string;
  sublabel?: string;
}

export function SearchableSelect({
  value,
  onChange,
  options,
  placeholder = "Select...",
  searchPlaceholder = "Type to search...",
  emptyOptionLabel,
  disabled = false,
  className = "",
}: {
  value: string;
  onChange: (value: string) => void;
  options: SearchableOption[];
  placeholder?: string;
  searchPlaceholder?: string;
  emptyOptionLabel?: string;
  disabled?: boolean;
  className?: string;
}) {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const containerRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    function handleOutside(e: MouseEvent) {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    }
    if (open) {
      document.addEventListener("mousedown", handleOutside);
      setTimeout(() => inputRef.current?.focus(), 20);
    }
    return () => document.removeEventListener("mousedown", handleOutside);
  }, [open]);

  const selected = useMemo(
    () => options.find((opt) => opt.value === value) || null,
    [options, value]
  );

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return options;
    return options.filter(
      (o) =>
        o.label.toLowerCase().includes(q) ||
        (o.sublabel && o.sublabel.toLowerCase().includes(q))
    );
  }, [options, query]);

  return (
    <div ref={containerRef} className={`relative ${className}`}>
      <button
        type="button"
        disabled={disabled}
        onClick={() => {
          setQuery("");
          setOpen((v) => !v);
        }}
        className="flex w-full items-center justify-between gap-2 rounded-xl border border-[#CBD5E1] bg-[#F7F9FC] px-3.5 py-2.5 text-left text-sm text-[#0F172A] transition-colors hover:border-[#0B63CE]/60 focus:border-[#0B63CE] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#0B63CE]/15 disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer"
      >
        <span className={`truncate ${selected ? "text-[#0F172A]" : "text-slate-500"}`}>
          {selected
            ? selected.sublabel
              ? `${selected.label} — ${selected.sublabel}`
              : selected.label
            : emptyOptionLabel || placeholder}
        </span>
        <ChevronDown className="h-4 w-4 shrink-0 text-[#475569]" />
      </button>

      {open && (
        <div className="absolute left-0 right-0 z-50 mt-1.5 rounded-xl border border-[#CBD5E1] bg-white shadow-xl overflow-hidden">
          <div className="flex items-center gap-2 border-b border-[#E2E8F0] bg-[#F7F9FC] px-3 py-2">
            <Search className="h-4 w-4 shrink-0 text-[#475569]" />
            <input
              ref={inputRef}
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Escape") setOpen(false);
              }}
              placeholder={searchPlaceholder}
              className="w-full bg-transparent text-sm text-[#0F172A] placeholder:text-slate-400 focus:outline-none"
            />
            {query && (
              <button
                type="button"
                onClick={() => setQuery("")}
                className="text-slate-400 hover:text-[#0A2540] cursor-pointer"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            )}
          </div>
          <div className="max-h-60 overflow-y-auto py-1">
            {emptyOptionLabel && (
              <button
                type="button"
                onClick={() => {
                  onChange("");
                  setOpen(false);
                }}
                className={`flex w-full items-center justify-between px-3.5 py-2 text-left text-sm hover:bg-[#F7F9FC] cursor-pointer ${
                  value === "" ? "bg-[#EAF2FD] font-semibold text-[#0B63CE]" : "text-[#475569]"
                }`}
              >
                <span>{emptyOptionLabel}</span>
                {value === "" && <Check className="h-4 w-4 text-[#0B63CE]" />}
              </button>
            )}
            {filtered.length === 0 ? (
              <p className="px-3.5 py-3 text-sm text-[#64748B]">No matches found.</p>
            ) : (
              filtered.map((opt) => {
                const active = opt.value === value;
                return (
                  <button
                    key={opt.value}
                    type="button"
                    onClick={() => {
                      onChange(opt.value);
                      setOpen(false);
                    }}
                    className={`flex w-full items-center justify-between gap-2 px-3.5 py-2 text-left text-sm hover:bg-[#F7F9FC] cursor-pointer ${
                      active ? "bg-[#EAF2FD] font-semibold text-[#0B63CE]" : "text-[#0F172A]"
                    }`}
                  >
                    <div className="min-w-0">
                      <p className="truncate">{opt.label}</p>
                      {opt.sublabel && (
                        <p className="truncate text-xs text-[#64748B]">{opt.sublabel}</p>
                      )}
                    </div>
                    {active && <Check className="h-4 w-4 shrink-0 text-[#0B63CE]" />}
                  </button>
                );
              })
            )}
          </div>
        </div>
      )}
    </div>
  );
}

export const inputClass =
  "w-full rounded-xl border border-[#CBD5E1] bg-[#F7F9FC] px-3.5 py-2.5 text-sm text-[#0F172A] placeholder:text-slate-400 transition-colors focus:border-[#0B63CE] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#0B63CE]/15";

export const labelClass = "block text-[13px] font-semibold text-[#0A2540] mb-1.5";
