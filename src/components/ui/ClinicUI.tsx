"use client";

import React from "react";
import { Loader2, X } from "lucide-react";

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
    md: "px-4 py-2 text-xs",
    lg: "px-5 py-2.5 text-sm",
  };

  return (
    <button
      disabled={disabled || loading}
      className={`${base} ${variants[variant]} ${sizes[size]} ${className}`}
      {...props}
    >
      {loading && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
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
      className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-[11px] font-semibold ${tones[tone]} ${className}`}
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
        {subtitle && <p className="mt-1 text-xs text-[#475569]">{subtitle}</p>}
      </div>
      {actions && <div className="flex flex-wrap items-center gap-2">{actions}</div>}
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
      className={`no-print flex items-center justify-between gap-3 rounded-xl border px-4 py-3 text-xs font-medium ${styles}`}
    >
      <span>{message}</span>
      {onDismiss && (
        <button
          type="button"
          onClick={onDismiss}
          className="rounded-lg p-1 hover:bg-black/5 cursor-pointer"
          aria-label="Dismiss alert"
        >
          <X className="h-3.5 w-3.5" />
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
          <h2 className="text-base font-bold text-[#0A2540]">{title}</h2>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1 text-[#475569] hover:bg-[#F1F5F9] hover:text-[#0A2540] cursor-pointer"
            aria-label="Close dialog"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
        <div className="p-6 max-h-[82vh] overflow-y-auto">{children}</div>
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
    <div className="rounded-2xl border border-dashed border-[#CBD5E1] bg-white p-10 text-center space-y-2">
      {icon && (
        <div className="mx-auto flex h-10 w-10 items-center justify-center rounded-full bg-[#EAF2FD] text-[#0B63CE]">
          {icon}
        </div>
      )}
      <p className="text-sm font-semibold text-[#0A2540]">{title}</p>
      {description && <p className="text-xs text-[#475569] max-w-md mx-auto">{description}</p>}
      {action && <div className="pt-2">{action}</div>}
    </div>
  );
}

export const inputClass =
  "w-full rounded-xl border border-[#CBD5E1] bg-[#F7F9FC] px-3 py-2 text-xs text-[#0F172A] placeholder:text-slate-400 transition-colors focus:border-[#0B63CE] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#0B63CE]/15";

export const labelClass = "block text-xs font-semibold text-[#0A2540] mb-1";

