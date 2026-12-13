"use client";

import React, { useEffect, useState } from "react";
import {
  CheckCircle2,
  Edit3,
  KeyRound,
  Plus,
  Search,
  Shield,
  Stethoscope,
  UserCheck,
  Users,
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
import { ALL_ROLES, type Permission } from "@/lib/permissions";

interface StaffRow {
  id: string;
  email: string;
  fullName: string;
  phone: string | null;
  role: string;
  staffCategory: string | null;
  title: string | null;
  specialty: string | null;
  qualifications: string | null;
  licenseNo: string | null;
  bio: string | null;
  isDentist: boolean;
  isAvailableOnline: boolean;
  isActive: boolean;
  mustChangePassword: boolean;
  lastLoginAt: string | null;
  serviceAssignments: { serviceId: string }[];
}

interface ServiceOpt {
  id: string;
  nameEn: string;
  category: string;
}

interface LoginRow {
  id: string;
  email: string;
  success: boolean;
  ipAddress: string | null;
  reason: string | null;
  createdAt: string;
  user: { fullName: string; role: string } | null;
}

interface PermItem {
  key: Permission;
  group: string;
  label: string;
}

export default function StaffManagementPage() {
  const [tab, setTab] = useState<"staff" | "roles" | "logins">("staff");
  const [staff, setStaff] = useState<StaffRow[]>([]);
  const [services, setServices] = useState<ServiceOpt[]>([]);
  const [loginHistories, setLoginHistories] = useState<LoginRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [alert, setAlert] = useState<{ type: "success" | "error"; message: string } | null>(null);

  const [search, setSearch] = useState("");
  const [roleFilter, setRoleFilter] = useState("");

  // Create / Edit Staff Modal
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<StaffRow | null>(null);
  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [role, setRole] = useState("DENTIST");
  const [staffCategory, setStaffCategory] = useState("");
  const [title, setTitle] = useState("");
  const [specialty, setSpecialty] = useState("");
  const [qualifications, setQualifications] = useState("");
  const [licenseNo, setLicenseNo] = useState("");
  const [bio, setBio] = useState("");
  const [isDentist, setIsDentist] = useState(true);
  const [isAvailableOnline, setIsAvailableOnline] = useState(true);
  const [assignedServiceIds, setAssignedServiceIds] = useState<string[]>([]);
  const [password, setPassword] = useState("");
  const [saving, setSaving] = useState(false);

  // Admin password reset modal
  const [resetUser, setResetUser] = useState<StaffRow | null>(null);
  const [resetPasswordVal, setResetPasswordVal] = useState("");
  const [resettingPw, setResettingPw] = useState(false);

  // Roles matrix
  const [allPerms, setAllPerms] = useState<PermItem[]>([]);
  const [rolePerms, setRolePerms] = useState<Record<string, Permission[]>>({});
  const [selectedRole, setSelectedRole] = useState("DENTIST");
  const [savingRole, setSavingRole] = useState(false);

  async function loadAll() {
    setLoading(true);
    try {
      const [sRes, rRes] = await Promise.all([
        fetch("/api/app/staff"),
        fetch("/api/app/roles"),
      ]);
      if (sRes.ok) {
        const d = await sRes.json();
        setStaff(d.staff || []);
        setServices(d.services || []);
        setLoginHistories(d.loginHistories || []);
      }
      if (rRes.ok) {
        const rd = await rRes.json();
        setAllPerms(rd.allPermissions || []);
        setRolePerms(rd.rolePermissions || {});
      }
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    queueMicrotask(() => {
      void loadAll();
    });
  }, []);

  function openAddModal(presetRole = "DENTIST") {
    setEditing(null);
    setFullName("");
    setEmail("");
    setPhone("");
    setRole(presetRole);
    setStaffCategory(presetRole === "DENTIST" ? "Dentist" : "");
    setTitle(presetRole === "DENTIST" ? "DDS" : "");
    setSpecialty("");
    setQualifications("");
    setLicenseNo("");
    setBio("");
    setIsDentist(presetRole === "DENTIST");
    setIsAvailableOnline(presetRole === "DENTIST");
    setAssignedServiceIds([]);
    setPassword("");
    setModalOpen(true);
  }

  function openEditModal(u: StaffRow) {
    setEditing(u);
    setFullName(u.fullName);
    setEmail(u.email);
    setPhone(u.phone || "");
    setRole(u.role);
    setStaffCategory(u.staffCategory || "");
    setTitle(u.title || "");
    setSpecialty(u.specialty || "");
    setQualifications(u.qualifications || "");
    setLicenseNo(u.licenseNo || "");
    setBio(u.bio || "");
    setIsDentist(u.isDentist);
    setIsAvailableOnline(u.isAvailableOnline);
    setAssignedServiceIds(u.serviceAssignments.map((sa) => sa.serviceId));
    setPassword("");
    setModalOpen(true);
  }

  async function handleSubmitStaff(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    setAlert(null);
    try {
      const payload = editing
        ? {
            id: editing.id,
            fullName,
            phone,
            role,
            staffCategory,
            title,
            specialty,
            qualifications,
            licenseNo,
            bio,
            isDentist,
            isAvailableOnline,
            assignedServiceIds,
          }
        : {
            fullName,
            email,
            phone,
            role,
            staffCategory,
            title,
            specialty,
            qualifications,
            licenseNo,
            bio,
            isDentist,
            isAvailableOnline,
            assignedServiceIds,
            password,
          };

      const res = await fetch("/api/app/staff", {
        method: editing ? "PATCH" : "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || "Unable to save staff account.");
      }
      setModalOpen(false);
      setAlert({
        type: "success",
        message: editing
          ? `Updated profile for ${fullName}.`
          : `Created account for ${fullName}. They will be prompted to rotate their password on first login.`,
      });
      loadAll();
    } catch (err) {
      setAlert({
        type: "error",
        message: err instanceof Error ? err.message : "Failed to save staff member.",
      });
    } finally {
      setSaving(false);
    }
  }

  async function toggleActive(u: StaffRow) {
    setAlert(null);
    const res = await fetch("/api/app/staff", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id: u.id, isActive: !u.isActive }),
    });
    const data = await res.json();
    if (!res.ok) {
      setAlert({ type: "error", message: data.error || "Unable to update account status." });
      return;
    }
    setAlert({
      type: "success",
      message: `${u.fullName} is now ${!u.isActive ? "Active" : "Deactivated"}.`,
    });
    loadAll();
  }

  async function handleResetPassword(e: React.FormEvent) {
    e.preventDefault();
    if (!resetUser) return;
    setResettingPw(true);
    setAlert(null);
    try {
      const res = await fetch("/api/app/staff", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id: resetUser.id, resetPassword: resetPasswordVal }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Failed to reset password.");
      setAlert({
        type: "success",
        message: `Password reset for ${resetUser.fullName}. All existing sessions were invalidated.`,
      });
      setResetUser(null);
      setResetPasswordVal("");
      loadAll();
    } catch (err) {
      setAlert({
        type: "error",
        message: err instanceof Error ? err.message : "Failed to reset password.",
      });
    } finally {
      setResettingPw(false);
    }
  }

  async function saveRolePermissions() {
    setSavingRole(true);
    setAlert(null);
    try {
      const res = await fetch("/api/app/roles", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          role: selectedRole,
          permissions: rolePerms[selectedRole] || [],
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Failed to save permissions");
      setAlert({
        type: "success",
        message: `Updated backend & UI permissions for ${selectedRole.replace(/_/g, " ")}.`,
      });
    } catch (err) {
      setAlert({
        type: "error",
        message: err instanceof Error ? err.message : "Failed to update permissions",
      });
    } finally {
      setSavingRole(false);
    }
  }

  const filteredStaff = staff.filter((s) => {
    if (roleFilter && s.role !== roleFilter) return false;
    if (search.trim()) {
      const q = search.toLowerCase();
      return (
        s.fullName.toLowerCase().includes(q) ||
        s.email.toLowerCase().includes(q) ||
        (s.specialty || "").toLowerCase().includes(q)
      );
    }
    return true;
  });

  const permGroups = Array.from(new Set(allPerms.map((p) => p.group)));

  return (
    <div className="space-y-6">
      <PageHeader
        title="Staff, Dentists & Access Control"
        subtitle="Manage user accounts, practicing dentist profiles, assigned services, role permissions, and login history."
        actions={
          <>
            <Button variant="secondary" onClick={() => openAddModal("RECEPTIONIST")}>
              <Plus className="h-3.5 w-3.5" /> Add Staff User
            </Button>
            <Button onClick={() => openAddModal("DENTIST")}>
              <Stethoscope className="h-3.5 w-3.5" /> Add Dentist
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
      <div className="flex flex-wrap gap-2 border-b border-[#E2E8F0] pb-3">
        {[
          { key: "staff", label: `Staff & Dentists (${staff.length})` },
          { key: "roles", label: "Role Permissions Matrix" },
          { key: "logins", label: `Login History (${loginHistories.length})` },
        ].map((t) => (
          <button
            key={t.key}
            type="button"
            onClick={() => setTab(t.key as typeof tab)}
            className={`rounded-xl px-4 py-2 text-xs font-semibold cursor-pointer transition-colors ${
              tab === t.key
                ? "bg-[#0B63CE] text-white"
                : "bg-white border border-[#E2E8F0] text-[#475569] hover:text-[#0A2540]"
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>

      {tab === "staff" && (
        <div className="space-y-4">
          <div className="grid grid-cols-1 gap-3 rounded-2xl border border-[#E2E8F0] bg-white p-4 sm:grid-cols-3">
            <div className="sm:col-span-2 flex items-center gap-2 rounded-xl border border-[#CBD5E1] bg-[#F7F9FC] px-3 py-2">
              <Search className="h-4 w-4 text-[#475569]" />
              <input
                type="search"
                placeholder="Search by name, email, or specialty..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                className="w-full bg-transparent text-xs focus:outline-none"
              />
            </div>
            <select
              value={roleFilter}
              onChange={(e) => setRoleFilter(e.target.value)}
              className={inputClass}
            >
              <option value="">All Roles</option>
              {ALL_ROLES.map((r) => (
                <option key={r.value} value={r.value}>
                  {r.label}
                </option>
              ))}
            </select>
          </div>

          {loading ? (
            <p className="py-10 text-center text-xs text-[#475569]">Loading staff directory...</p>
          ) : filteredStaff.length === 0 ? (
            <EmptyState
              icon={<Users className="h-5 w-5" />}
              title="No matching staff members"
              description="Adjust your search or add a new dentist or staff user."
            />
          ) : (
            <div className="rounded-2xl border border-[#E2E8F0] bg-white overflow-hidden">
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead className="bg-[#F7F9FC] text-[#475569] border-b border-[#E2E8F0]">
                    <tr>
                      <th className="px-4 py-3 font-semibold">Staff / Dentist</th>
                      <th className="px-4 py-3 font-semibold">Role & Category</th>
                      <th className="px-4 py-3 font-semibold">Specialty / License</th>
                      <th className="px-4 py-3 font-semibold">Last Login</th>
                      <th className="px-4 py-3 font-semibold">Status</th>
                      <th className="px-4 py-3 font-semibold text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#F1F5F9]">
                    {filteredStaff.map((s) => (
                      <tr key={s.id} className="hover:bg-[#F7F9FC]">
                        <td className="px-4 py-3">
                          <p className="font-semibold text-[#0A2540]">
                            {s.fullName}
                            {s.isDentist && (
                              <span className="ml-2 inline-flex items-center gap-0.5 rounded bg-[#EAF2FD] px-1.5 py-0.5 text-[10px] text-[#0B63CE]">
                                <Stethoscope className="h-2.5 w-2.5" /> Clinician
                              </span>
                            )}
                          </p>
                          <p className="font-mono text-[11px] text-[#475569]">
                            {s.email} {s.phone ? `· ${s.phone}` : ""}
                          </p>
                        </td>
                        <td className="px-4 py-3">
                          <Badge tone="navy">
                            <Shield className="h-3 w-3" /> {s.role.replace(/_/g, " ")}
                          </Badge>
                          {s.staffCategory && (
                            <p className="mt-1 text-[11px] text-[#475569]">{s.staffCategory}</p>
                          )}
                        </td>
                        <td className="px-4 py-3">
                          <p className="text-[#0A2540]">{s.specialty || "—"}</p>
                          {s.licenseNo && (
                            <p className="font-mono text-[11px] text-[#64748B]">
                              Lic: {s.licenseNo}
                            </p>
                          )}
                        </td>
                        <td className="px-4 py-3 font-mono text-[11px] text-[#475569]">
                          {s.lastLoginAt ? new Date(s.lastLoginAt).toLocaleString() : "Never"}
                        </td>
                        <td className="px-4 py-3 space-y-1">
                          <div>
                            <Badge tone={s.isActive ? "green" : "red"}>
                              {s.isActive ? "Active" : "Inactive"}
                            </Badge>
                          </div>
                          {s.mustChangePassword && (
                            <Badge tone="amber">Must Rotate PW</Badge>
                          )}
                        </td>
                        <td className="px-4 py-3 text-right space-x-1.5 whitespace-nowrap">
                          <Button size="sm" variant="secondary" onClick={() => openEditModal(s)}>
                            <Edit3 className="h-3 w-3" /> Edit
                          </Button>
                          <Button
                            size="sm"
                            variant="ghost"
                            onClick={() => {
                              setResetUser(s);
                              setResetPasswordVal("");
                            }}
                            title="Reset User Password"
                          >
                            <KeyRound className="h-3.5 w-3.5 text-[#0B63CE]" />
                          </Button>
                          <Button
                            size="sm"
                            variant={s.isActive ? "ghost" : "primary"}
                            onClick={() => toggleActive(s)}
                          >
                            {s.isActive ? "Deactivate" : "Activate"}
                          </Button>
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

      {tab === "roles" && (
        <div className="rounded-2xl border border-[#E2E8F0] bg-white p-6 space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-4 border-b border-[#E2E8F0] pb-4">
            <div className="flex items-center gap-3">
              <label className="text-xs font-bold text-[#0A2540]">Configure Role:</label>
              <select
                value={selectedRole}
                onChange={(e) => setSelectedRole(e.target.value)}
                className="rounded-xl border border-[#CBD5E1] bg-[#F7F9FC] px-3 py-2 text-xs font-semibold"
              >
                {ALL_ROLES.map((r) => (
                  <option key={r.value} value={r.value}>
                    {r.label}
                  </option>
                ))}
              </select>
            </div>
            {selectedRole !== "SUPER_ADMIN" && (
              <Button onClick={saveRolePermissions} loading={savingRole}>
                <CheckCircle2 className="h-3.5 w-3.5" /> Save Role Permissions
              </Button>
            )}
          </div>

          {selectedRole === "SUPER_ADMIN" && (
            <AlertBanner
              type="info"
              message="Super Admin always retains full permissions to prevent administrative lockout."
            />
          )}

          <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
            {permGroups.map((grp) => (
              <div key={grp} className="rounded-xl border border-[#E2E8F0] bg-[#F7F9FC] p-4 space-y-2">
                <h3 className="text-xs font-bold uppercase tracking-wider text-[#0B63CE]">
                  {grp}
                </h3>
                {allPerms
                  .filter((p) => p.group === grp)
                  .map((p) => {
                    const current = rolePerms[selectedRole] || [];
                    const checked = current.includes(p.key);
                    return (
                      <label
                        key={p.key}
                        className="flex items-center gap-2 text-xs text-[#0F172A] cursor-pointer"
                      >
                        <input
                          type="checkbox"
                          disabled={selectedRole === "SUPER_ADMIN"}
                          checked={checked}
                          onChange={() => {
                            setRolePerms((prev) => ({
                              ...prev,
                              [selectedRole]: checked
                                ? current.filter((k) => k !== p.key)
                                : [...current, p.key],
                            }));
                          }}
                        />
                        <span>{p.label}</span>
                      </label>
                    );
                  })}
              </div>
            ))}
          </div>
        </div>
      )}

      {tab === "logins" && (
        <div className="rounded-2xl border border-[#E2E8F0] bg-white overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-[#F7F9FC] text-[#475569] border-b border-[#E2E8F0]">
                <tr>
                  <th className="px-4 py-3 font-semibold">Timestamp</th>
                  <th className="px-4 py-3 font-semibold">User / Email</th>
                  <th className="px-4 py-3 font-semibold">Result</th>
                  <th className="px-4 py-3 font-semibold">IP Address</th>
                  <th className="px-4 py-3 font-semibold">Details</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#F1F5F9]">
                {loginHistories.map((lh) => (
                  <tr key={lh.id}>
                    <td className="px-4 py-2.5 font-mono text-[11px] text-[#475569]">
                      {new Date(lh.createdAt).toLocaleString()}
                    </td>
                    <td className="px-4 py-2.5">
                      <span className="font-semibold text-[#0A2540]">
                        {lh.user?.fullName || lh.email}
                      </span>
                      {lh.user && (
                        <span className="ml-2 text-[11px] text-[#475569]">{lh.email}</span>
                      )}
                    </td>
                    <td className="px-4 py-2.5">
                      <Badge tone={lh.success ? "green" : "red"}>
                        {lh.success ? "Success" : "Failed"}
                      </Badge>
                    </td>
                    <td className="px-4 py-2.5 font-mono text-[11px]">{lh.ipAddress || "—"}</td>
                    <td className="px-4 py-2.5 text-[#475569]">{lh.reason || "—"}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Create / Edit Staff & Dentist Modal */}
      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editing ? `Edit Staff Profile: ${editing.fullName}` : "Create Staff / Dentist Account"}
        maxWidth="max-w-2xl"
      >
        <form onSubmit={handleSubmitStaff} className="space-y-4 text-xs">
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div>
              <label className={labelClass}>Full Name *</label>
              <input
                type="text"
                required
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                placeholder="e.g., Dr. Selam Bekele"
                className={inputClass}
              />
            </div>
            <div>
              <label className={labelClass}>Email Address *</label>
              <input
                type="email"
                required
                disabled={Boolean(editing)}
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="name@fenandentalclinic.com"
                className={`${inputClass} ${editing ? "opacity-60" : ""}`}
              />
            </div>
            <div>
              <label className={labelClass}>Phone Number</label>
              <input
                type="tel"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                placeholder="+251 9XX XXX XXX"
                className={inputClass}
              />
            </div>
            <div>
              <label className={labelClass}>System Role *</label>
              <select
                value={role}
                onChange={(e) => {
                  setRole(e.target.value);
                  if (e.target.value === "DENTIST") setIsDentist(true);
                }}
                className={inputClass}
              >
                {ALL_ROLES.map((r) => (
                  <option key={r.value} value={r.value}>
                    {r.label}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className={labelClass}>Staff Category</label>
              <input
                type="text"
                value={staffCategory}
                onChange={(e) => setStaffCategory(e.target.value)}
                placeholder="e.g., Dentist, Front Desk, Lab Coordinator"
                className={inputClass}
              />
            </div>
            <div>
              <label className={labelClass}>Professional Title</label>
              <input
                type="text"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="e.g., DDS, Dental Surgeon"
                className={inputClass}
              />
            </div>
            <div>
              <label className={labelClass}>Specialty</label>
              <input
                type="text"
                value={specialty}
                onChange={(e) => setSpecialty(e.target.value)}
                placeholder="e.g., Orthodontics, Prosthodontics"
                className={inputClass}
              />
            </div>
            <div>
              <label className={labelClass}>License Number</label>
              <input
                type="text"
                value={licenseNo}
                onChange={(e) => setLicenseNo(e.target.value)}
                placeholder="Medical/Dental License #"
                className={inputClass}
              />
            </div>
          </div>

          <div>
            <label className={labelClass}>Qualifications</label>
            <input
              type="text"
              value={qualifications}
              onChange={(e) => setQualifications(e.target.value)}
              placeholder="e.g., DDS, Addis Ababa University"
              className={inputClass}
            />
          </div>

          <div>
            <label className={labelClass}>Professional Bio</label>
            <textarea
              rows={2}
              value={bio}
              onChange={(e) => setBio(e.target.value)}
              className={inputClass}
            />
          </div>

          <div className="flex flex-wrap gap-5 rounded-xl border border-[#E2E8F0] bg-[#F7F9FC] p-3">
            <label className="flex items-center gap-2 cursor-pointer font-semibold text-[#0A2540]">
              <input
                type="checkbox"
                checked={isDentist}
                onChange={(e) => setIsDentist(e.target.checked)}
              />
              Practicing Dentist (appears in appointment & clinical dropdowns)
            </label>
            {isDentist && (
              <label className="flex items-center gap-2 cursor-pointer font-semibold text-[#0B63CE]">
                <input
                  type="checkbox"
                  checked={isAvailableOnline}
                  onChange={(e) => setIsAvailableOnline(e.target.checked)}
                />
                Available for public online booking
              </label>
            )}
          </div>

          {isDentist && services.length > 0 && (
            <div>
              <label className={labelClass}>Assigned Dental Services</label>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5 max-h-36 overflow-y-auto rounded-xl border border-[#E2E8F0] bg-[#F7F9FC] p-3">
                {services.map((svc) => {
                  const checked = assignedServiceIds.includes(svc.id);
                  return (
                    <label key={svc.id} className="flex items-center gap-2 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={checked}
                        onChange={() =>
                          setAssignedServiceIds((prev) =>
                            checked ? prev.filter((id) => id !== svc.id) : [...prev, svc.id]
                          )
                        }
                      />
                      <span>{svc.nameEn}</span>
                    </label>
                  );
                })}
              </div>
            </div>
          )}

          {!editing && (
            <div>
              <label className={labelClass}>
                Initial Password * (min 10 chars, uppercase, lowercase, number)
              </label>
              <input
                type="password"
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="e.g., ClinicPass2026!"
                className={inputClass}
              />
            </div>
          )}

          <div className="flex justify-end gap-2 pt-2">
            <Button type="button" variant="secondary" onClick={() => setModalOpen(false)}>
              Cancel
            </Button>
            <Button type="submit" loading={saving}>
              <UserCheck className="h-3.5 w-3.5" />
              {editing ? "Save Changes" : "Create Account"}
            </Button>
          </div>
        </form>
      </Modal>

      {/* Admin Password Reset Modal */}
      <Modal
        open={Boolean(resetUser)}
        onClose={() => setResetUser(null)}
        title={`Reset Password: ${resetUser?.fullName || ""}`}
      >
        <form onSubmit={handleResetPassword} className="space-y-4 text-xs">
          <p className="text-[#475569]">
            Set a new temporary password for <strong>{resetUser?.email}</strong>. They will be
            required to change it on their next login, and all active sessions will be signed out.
          </p>
          <div>
            <label className={labelClass}>New Temporary Password *</label>
            <input
              type="password"
              required
              value={resetPasswordVal}
              onChange={(e) => setResetPasswordVal(e.target.value)}
              placeholder="Min 10 chars, upper, lower, number"
              className={inputClass}
            />
          </div>
          <div className="flex justify-end gap-2">
            <Button type="button" variant="secondary" onClick={() => setResetUser(null)}>
              Cancel
            </Button>
            <Button type="submit" variant="navy" loading={resettingPw}>
              <KeyRound className="h-3.5 w-3.5" /> Reset Password
            </Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
