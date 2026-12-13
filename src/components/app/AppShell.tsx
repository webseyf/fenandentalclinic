"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  LayoutDashboard,
  Users,
  Calendar,
  ClipboardCheck,
  Activity,
  FileText,
  Pill,
  Image as ImageIcon,
  Receipt,
  Package,
  FlaskConical,
  UserCog,
  BarChart3,
  Settings,
  LogOut,
  Menu,
  X,
  ExternalLink,
  Layers,
  MessageSquareHeart,
  HardDriveDownload,
  Bell,
  KeyRound,
  AlertTriangle,
} from "lucide-react";
import { FenanLogo } from "@/components/brand/FenanLogo";
import { hasPermission, type Permission } from "@/lib/auth-client";

export interface AppUser {
  id: string;
  email: string;
  fullName: string;
  role: string;
  specialty?: string | null;
  mustChangePassword?: boolean;
  permissions?: Permission[];
}

interface NavItem {
  href: string;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
  permission: Permission;
}

interface AlertItem {
  id: string;
  severity: "warning" | "info" | "danger";
  title: string;
  detail: string;
  href: string;
}

const NAV_ITEMS: NavItem[] = [
  { href: "/app", label: "Dashboard", icon: LayoutDashboard, permission: "dashboard:view" },
  { href: "/app/reception", label: "Reception Desk", icon: ClipboardCheck, permission: "reception:manage" },
  { href: "/app/appointments", label: "Appointments", icon: Calendar, permission: "appointments:view" },
  { href: "/app/patients", label: "Patients", icon: Users, permission: "patients:view" },
  { href: "/app/odontogram", label: "Odontogram", icon: Activity, permission: "clinical:view" },
  { href: "/app/treatment-plans", label: "Treatment Plans", icon: FileText, permission: "clinical:view" },
  { href: "/app/prescriptions", label: "Prescriptions", icon: Pill, permission: "clinical:view" },
  { href: "/app/imaging", label: "Imaging & Docs", icon: ImageIcon, permission: "imaging:view" },
  { href: "/app/billing", label: "Billing & Finance", icon: Receipt, permission: "billing:view" },
  { href: "/app/inventory", label: "Inventory", icon: Package, permission: "inventory:view" },
  { href: "/app/laboratory", label: "Lab Cases", icon: FlaskConical, permission: "lab:manage" },
  { href: "/app/services", label: "Services", icon: Layers, permission: "services:manage" },
  { href: "/app/feedback", label: "Feedback & QR", icon: MessageSquareHeart, permission: "feedback:manage" },
  { href: "/app/staff", label: "Staff & Roles", icon: UserCog, permission: "staff:manage" },
  { href: "/app/reports", label: "Reports", icon: BarChart3, permission: "reports:view" },
  { href: "/app/backups", label: "Backup & Restore", icon: HardDriveDownload, permission: "backups:manage" },
  { href: "/app/settings", label: "Settings Center", icon: Settings, permission: "settings:manage" },
];

export function AppShell({
  user,
  children,
}: {
  user: AppUser;
  children: React.ReactNode;
}) {
  const pathname = usePathname();
  const router = useRouter();
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [alerts, setAlerts] = useState<AlertItem[]>([]);
  const [notifOpen, setNotifOpen] = useState(false);

  const visibleNav = NAV_ITEMS.filter((item) =>
    hasPermission(user.role, item.permission, user.permissions)
  );

  useEffect(() => {
    let active = true;
    fetch("/api/app/notifications")
      .then((r) => (r.ok ? r.json() : { alerts: [] }))
      .then((d) => {
        if (active) setAlerts(d.alerts || []);
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, [pathname]);

  async function handleLogout() {
    await fetch("/api/auth/logout", { method: "POST" });
    router.push("/app/login");
    router.refresh();
  }

  const renderNavLinks = (closeOnClick = false) =>
    visibleNav.map((item) => {
      const Icon = item.icon;
      const active =
        item.href === "/app" ? pathname === "/app" : pathname.startsWith(item.href);
      return (
        <Link
          key={item.href}
          href={item.href}
          onClick={closeOnClick ? () => setSidebarOpen(false) : undefined}
          className={`flex items-center gap-3 rounded-xl px-3.5 py-2 text-xs font-medium transition-colors cursor-pointer ${
            active
              ? "bg-[#0B63CE] text-white shadow-sm"
              : "text-slate-300 hover:bg-slate-800/80 hover:text-white"
          }`}
        >
          <Icon className={`h-4 w-4 shrink-0 ${active ? "text-white" : "text-blue-300"}`} />
          <span className="truncate">{item.label}</span>
        </Link>
      );
    });

  return (
    <div className="min-h-screen bg-[#F7F9FC] text-[#0F172A] flex">
      {/* Desktop Sidebar */}
      <aside className="no-print hidden lg:flex lg:w-64 lg:flex-col lg:fixed lg:inset-y-0 bg-[#0A2540] text-white border-r border-slate-800">
        <div className="flex h-16 items-center px-5 border-b border-slate-800">
          <Link href="/app">
            <FenanLogo variant="light" />
          </Link>
        </div>

        <nav className="flex-1 overflow-y-auto px-3 py-4 space-y-1">
          {renderNavLinks(false)}
        </nav>

        <div className="border-t border-slate-800 p-4 space-y-3 bg-[#061729]/60">
          <Link
            href="/app/profile"
            className="block rounded-xl p-2 -m-2 hover:bg-slate-800/70 transition-colors"
          >
            <p className="text-xs font-semibold text-white truncate">{user.fullName}</p>
            <p className="text-[11px] text-blue-300 uppercase tracking-wider mt-0.5">
              {user.role.replace(/_/g, " ")} · My Profile
            </p>
          </Link>
          <div className="flex items-center justify-between gap-2 pt-1">
            <Link
              href="/"
              className="inline-flex items-center gap-1 text-xs text-slate-300 hover:text-white transition-colors"
            >
              Public Site <ExternalLink className="h-3 w-3" />
            </Link>
            <button
              type="button"
              onClick={handleLogout}
              className="inline-flex items-center gap-1 rounded-lg bg-slate-800 px-2.5 py-1.5 text-xs text-white hover:bg-slate-700 cursor-pointer transition-colors"
            >
              <LogOut className="h-3.5 w-3.5" />
              Sign Out
            </button>
          </div>
        </div>
      </aside>

      {/* Mobile Sidebar Drawer */}
      {sidebarOpen && (
        <div className="no-print fixed inset-0 z-50 lg:hidden flex">
          <div
            className="fixed inset-0 bg-slate-950/60 backdrop-blur-[1px]"
            onClick={() => setSidebarOpen(false)}
          />
          <aside className="relative z-10 flex w-72 flex-col bg-[#0A2540] text-white shadow-2xl">
            <div className="flex h-16 items-center justify-between px-5 border-b border-slate-800">
              <FenanLogo variant="light" />
              <button
                type="button"
                onClick={() => setSidebarOpen(false)}
                className="rounded-lg p-1.5 hover:bg-slate-800 cursor-pointer"
                aria-label="Close navigation"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            <nav className="flex-1 overflow-y-auto px-3 py-4 space-y-1">
              {renderNavLinks(true)}
            </nav>
            <div className="border-t border-slate-800 p-4 flex items-center justify-between">
              <Link
                href="/app/profile"
                onClick={() => setSidebarOpen(false)}
                className="text-xs font-medium text-white hover:text-blue-200"
              >
                {user.fullName}
              </Link>
              <button
                type="button"
                onClick={handleLogout}
                className="inline-flex items-center gap-1 rounded-lg bg-slate-800 px-2.5 py-1.5 text-xs hover:bg-slate-700 cursor-pointer"
              >
                <LogOut className="h-3.5 w-3.5" />
                Sign Out
              </button>
            </div>
          </aside>
        </div>
      )}

      {/* Main Content Area */}
      <div className="flex-1 lg:pl-64 flex flex-col min-w-0">
        <header className="no-print sticky top-0 z-30 flex h-14 items-center justify-between border-b border-[#E2E8F0] bg-white px-4 sm:px-6">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setSidebarOpen(true)}
              className="lg:hidden rounded-lg border border-[#CBD5E1] p-1.5 text-[#0A2540] hover:bg-[#F7F9FC] cursor-pointer"
              aria-label="Open navigation"
            >
              <Menu className="h-5 w-5" />
            </button>
            <span className="text-xs font-medium text-[#475569] truncate">
              Fenan Dental Clinic · Addis Ababa (ETB)
            </span>
          </div>

          <div className="flex items-center gap-3 text-xs relative">
            <button
              type="button"
              onClick={() => setNotifOpen((v) => !v)}
              className="relative rounded-lg border border-[#E2E8F0] p-2 text-[#0A2540] hover:bg-[#F7F9FC] cursor-pointer transition-colors"
              aria-label="Clinic notifications"
            >
              <Bell className="h-4 w-4" />
              {alerts.length > 0 && (
                <span className="absolute -top-1 -right-1 flex h-4 min-w-4 items-center justify-center rounded-full bg-[#D9232E] px-1 text-[10px] font-bold text-white">
                  {alerts.length}
                </span>
              )}
            </button>

            {notifOpen && (
              <div className="absolute right-0 top-11 w-80 rounded-2xl border border-[#E2E8F0] bg-white p-4 shadow-xl z-40 space-y-2.5">
                <div className="flex items-center justify-between border-b border-[#E2E8F0] pb-2">
                  <span className="font-bold text-[#0A2540]">Workspace Alerts</span>
                  <button
                    type="button"
                    onClick={() => setNotifOpen(false)}
                    className="text-xs text-[#475569] hover:text-[#0A2540] cursor-pointer"
                  >
                    Close
                  </button>
                </div>
                {alerts.length === 0 ? (
                  <p className="py-3 text-center text-xs text-[#475569]">
                    No pending operational alerts.
                  </p>
                ) : (
                  <div className="space-y-2 max-h-72 overflow-y-auto">
                    {alerts.map((a) => (
                      <Link
                        key={a.id}
                        href={a.href}
                        onClick={() => setNotifOpen(false)}
                        className="block rounded-xl border border-[#E2E8F0] p-2.5 hover:border-[#0B63CE] hover:bg-[#F7F9FC] transition-colors"
                      >
                        <p className="font-semibold text-[#0A2540]">{a.title}</p>
                        <p className="text-[11px] text-[#475569] mt-0.5">{a.detail}</p>
                      </Link>
                    ))}
                  </div>
                )}
              </div>
            )}

            <Link
              href="/app/profile"
              className="hidden sm:inline-flex items-center gap-1.5 rounded-full bg-[#EAF2FD] px-3 py-1 font-semibold text-[#0B63CE] hover:bg-blue-100 transition-colors"
            >
              <KeyRound className="h-3 w-3" />
              {user.role.replace(/_/g, " ")}
            </Link>
          </div>
        </header>

        {user.mustChangePassword && pathname !== "/app/profile" && (
          <div className="no-print border-b border-amber-300 bg-amber-50 px-4 py-2.5 text-xs text-amber-950 flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <AlertTriangle className="h-4 w-4 text-amber-700 shrink-0" />
              <span>
                <strong>Security Notice:</strong> You are still using an initial or admin-reset password. Please change your password immediately.
              </span>
            </div>
            <Link
              href="/app/profile"
              className="rounded-lg bg-amber-900 px-3 py-1 text-[11px] font-semibold text-white hover:bg-amber-800"
            >
              Change Password Now
            </Link>
          </div>
        )}

        <main className="flex-1 p-4 sm:p-6 lg:p-8">{children}</main>
      </div>
    </div>
  );
}
