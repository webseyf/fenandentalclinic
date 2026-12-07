"use client";

import React, { useState } from "react";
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
} from "lucide-react";
import { FenanLogo } from "@/components/brand/FenanLogo";
import { hasPermission, type Permission } from "@/lib/auth-client";

export interface AppUser {
  id: string;
  email: string;
  fullName: string;
  role: string;
  specialty?: string | null;
}

interface NavItem {
  href: string;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
  permission: Permission;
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
  { href: "/app/billing", label: "Billing & ETB", icon: Receipt, permission: "billing:view" },
  { href: "/app/inventory", label: "Inventory", icon: Package, permission: "inventory:view" },
  { href: "/app/laboratory", label: "Lab Cases", icon: FlaskConical, permission: "lab:manage" },
  { href: "/app/staff", label: "Staff & Roles", icon: UserCog, permission: "staff:manage" },
  { href: "/app/reports", label: "Reports", icon: BarChart3, permission: "reports:view" },
  { href: "/app/settings", label: "Settings & Audit", icon: Settings, permission: "settings:manage" },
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

  const visibleNav = NAV_ITEMS.filter((item) =>
    hasPermission(user.role, item.permission)
  );

  async function handleLogout() {
    await fetch("/api/auth/logout", { method: "POST" });
    router.push("/app/login");
    router.refresh();
  }

  return (
    <div className="min-h-screen bg-[#F4F6F5] text-[#1E2421] flex">
      {/* Desktop Sidebar */}
      <aside className="no-print hidden lg:flex lg:w-64 lg:flex-col lg:fixed lg:inset-y-0 bg-[#0A2540] text-white border-r border-slate-800">
        <div className="flex h-16 items-center px-5 border-b border-slate-800">
          <Link href="/app">
            <FenanLogo variant="light" />
          </Link>
        </div>

        <nav className="flex-1 overflow-y-auto px-3 py-4 space-y-1">
          {visibleNav.map((item) => {
            const Icon = item.icon;
            const active =
              item.href === "/app"
                ? pathname === "/app"
                : pathname.startsWith(item.href);
            return (
              <Link
                key={item.href}
                href={item.href}
                className={`flex items-center gap-3 rounded-xl px-3.5 py-2.5 text-sm font-medium transition-colors ${
                  active
                    ? "bg-[#0B63CE] text-white shadow-sm"
                    : "text-slate-300 hover:bg-slate-800 hover:text-white"
                }`}
              >
                <Icon className={`h-4 w-4 ${active ? "text-white" : "text-blue-300"}`} />
                <span>{item.label}</span>
              </Link>
            );
          })}
        </nav>

        <div className="border-t border-[#1E4432] p-4 space-y-3">
          <div className="text-xs">
            <p className="font-semibold text-[#FAF7F2] truncate">{user.fullName}</p>
            <p className="text-[11px] text-[#B88E3D] uppercase tracking-wider">
              {user.role.replace(/_/g, " ")}
            </p>
          </div>
          <div className="flex items-center justify-between gap-2">
            <Link
              href="/"
              className="inline-flex items-center gap-1 text-xs text-[#C6D3CC] hover:text-white"
            >
              Public Site <ExternalLink className="h-3 w-3" />
            </Link>
            <button
              type="button"
              onClick={handleLogout}
              className="inline-flex items-center gap-1 rounded-lg bg-[#163B29] px-2.5 py-1.5 text-xs text-[#FAF7F2] hover:bg-[#1E4E37]"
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
            className="fixed inset-0 bg-black/50"
            onClick={() => setSidebarOpen(false)}
          />
          <aside className="relative z-10 flex w-72 flex-col bg-[#0F291D] text-[#FAF7F2]">
            <div className="flex h-16 items-center justify-between px-5 border-b border-[#1E4432]">
              <FenanLogo variant="light" />
              <button
                type="button"
                onClick={() => setSidebarOpen(false)}
                aria-label="Close navigation"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            <nav className="flex-1 overflow-y-auto px-3 py-4 space-y-1">
              {visibleNav.map((item) => {
                const Icon = item.icon;
                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    onClick={() => setSidebarOpen(false)}
                    className="flex items-center gap-3 rounded-xl px-3.5 py-2.5 text-sm text-[#C6D3CC] hover:bg-[#163B29] hover:text-white"
                  >
                    <Icon className="h-4 w-4 text-[#B88E3D]" />
                    <span>{item.label}</span>
                  </Link>
                );
              })}
            </nav>
            <div className="border-t border-[#1E4432] p-4 flex items-center justify-between">
              <span className="text-xs font-medium">{user.fullName}</span>
              <button
                type="button"
                onClick={handleLogout}
                className="inline-flex items-center gap-1 rounded-lg bg-[#163B29] px-2.5 py-1.5 text-xs"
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
              className="lg:hidden rounded-lg border border-[#DDD5C7] p-1.5 text-[#123524]"
              aria-label="Open navigation"
            >
              <Menu className="h-5 w-5" />
            </button>
            <span className="text-xs font-medium text-[#55615B]">
              Fenan Dental Clinic · Addis Ababa (Africa/Addis_Ababa · ETB)
            </span>
          </div>
          <div className="flex items-center gap-3 text-xs">
            <span className="hidden sm:inline rounded-full bg-[#EFE9DD] px-3 py-1 font-medium text-[#123524]">
              {user.role.replace(/_/g, " ")}
            </span>
          </div>
        </header>

        <main className="flex-1 p-4 sm:p-6 lg:p-8">{children}</main>
      </div>
    </div>
  );
}

