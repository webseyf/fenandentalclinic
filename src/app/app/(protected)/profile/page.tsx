"use client";

import React, { useEffect, useState } from "react";
import { KeyRound, Save, ShieldCheck, User } from "lucide-react";
import {
  AlertBanner,
  Badge,
  Button,
  PageHeader,
  inputClass,
  labelClass,
} from "@/components/ui/ClinicUI";

interface MyProfile {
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
  mustChangePassword: boolean;
  passwordChangedAt: string | null;
  lastLoginAt: string | null;
}

export default function ProfilePage() {
  const [profile, setProfile] = useState<MyProfile | null>(null);
  const [fullName, setFullName] = useState("");
  const [phone, setPhone] = useState("");
  const [qualifications, setQualifications] = useState("");
  const [bio, setBio] = useState("");
  const [savingProfile, setSavingProfile] = useState(false);

  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [savingPw, setSavingPw] = useState(false);

  const [alert, setAlert] = useState<{ type: "success" | "error"; message: string } | null>(null);

  async function loadProfile() {
    const res = await fetch("/api/auth/me");
    if (res.ok) {
      const data = await res.json();
      setProfile(data.user);
      setFullName(data.user.fullName || "");
      setPhone(data.user.phone || "");
      setQualifications(data.user.qualifications || "");
      setBio(data.user.bio || "");
    }
  }

  useEffect(() => {
    queueMicrotask(() => {
      void loadProfile();
    });
  }, []);

  async function handleSaveProfile(e: React.FormEvent) {
    e.preventDefault();
    setSavingProfile(true);
    setAlert(null);
    try {
      const res = await fetch("/api/auth/me", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ fullName, phone, qualifications, bio }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Failed to update profile");
      setAlert({ type: "success", message: "Profile updated successfully." });
      loadProfile();
    } catch (err) {
      setAlert({
        type: "error",
        message: err instanceof Error ? err.message : "Failed to update profile",
      });
    } finally {
      setSavingProfile(false);
    }
  }

  async function handleChangePassword(e: React.FormEvent) {
    e.preventDefault();
    setAlert(null);
    if (newPassword !== confirmPassword) {
      setAlert({ type: "error", message: "New password and confirmation do not match." });
      return;
    }
    setSavingPw(true);
    try {
      const res = await fetch("/api/auth/password", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ currentPassword, newPassword, confirmPassword }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Failed to change password");
      setCurrentPassword("");
      setNewPassword("");
      setConfirmPassword("");
      setAlert({ type: "success", message: data.message || "Password updated." });
      loadProfile();
    } catch (err) {
      setAlert({
        type: "error",
        message: err instanceof Error ? err.message : "Password change failed",
      });
    } finally {
      setSavingPw(false);
    }
  }

  const pwChecks = [
    { ok: newPassword.length >= 10, label: "At least 10 characters" },
    { ok: /[A-Z]/.test(newPassword), label: "Uppercase letter (A–Z)" },
    { ok: /[a-z]/.test(newPassword), label: "Lowercase letter (a–z)" },
    { ok: /[0-9]/.test(newPassword), label: "Number (0–9)" },
    { ok: newPassword.length > 0 && newPassword === confirmPassword, label: "Confirmation matches" },
  ];

  if (!profile) {
    return <div className="p-8 text-xs text-[#475569]">Loading user profile...</div>;
  }

  return (
    <div className="space-y-6 max-w-4xl">
      <PageHeader
        title="My Account & Security"
        subtitle="Manage your staff profile details and rotate your personal workspace password."
      />

      {alert && (
        <AlertBanner
          type={alert.type}
          message={alert.message}
          onDismiss={() => setAlert(null)}
        />
      )}

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        {/* Profile Form */}
        <form
          onSubmit={handleSaveProfile}
          className="lg:col-span-6 rounded-2xl border border-[#E2E8F0] bg-white p-6 space-y-4"
        >
          <div className="flex items-center justify-between border-b border-[#E2E8F0] pb-3">
            <div className="flex items-center gap-2">
              <User className="h-4 w-4 text-[#0B63CE]" />
              <h2 className="text-base font-bold text-[#0A2540]">Staff Profile</h2>
            </div>
            <Badge tone="blue">{profile.role.replace(/_/g, " ")}</Badge>
          </div>

          <div className="space-y-3 text-xs">
            <div>
              <label className={labelClass}>Email Address</label>
              <input type="text" disabled value={profile.email} className={`${inputClass} opacity-70`} />
            </div>
            <div>
              <label className={labelClass}>Full Name *</label>
              <input
                type="text"
                required
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                className={inputClass}
              />
            </div>
            <div>
              <label className={labelClass}>Phone Number</label>
              <input
                type="tel"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                className={inputClass}
              />
            </div>
            <div>
              <label className={labelClass}>Qualifications</label>
              <input
                type="text"
                value={qualifications}
                onChange={(e) => setQualifications(e.target.value)}
                placeholder="e.g., DDS, Dental Surgeon"
                className={inputClass}
              />
            </div>
            <div>
              <label className={labelClass}>Professional Bio</label>
              <textarea
                rows={3}
                value={bio}
                onChange={(e) => setBio(e.target.value)}
                className={inputClass}
              />
            </div>
          </div>

          <Button type="submit" loading={savingProfile}>
            <Save className="h-3.5 w-3.5" /> Save Profile
          </Button>
        </form>

        {/* Password Change Form */}
        <form
          onSubmit={handleChangePassword}
          className="lg:col-span-6 rounded-2xl border border-[#E2E8F0] bg-white p-6 space-y-4"
        >
          <div className="flex items-center justify-between border-b border-[#E2E8F0] pb-3">
            <div className="flex items-center gap-2">
              <KeyRound className="h-4 w-4 text-[#0B63CE]" />
              <h2 className="text-base font-bold text-[#0A2540]">Change Password</h2>
            </div>
            {profile.mustChangePassword ? (
              <Badge tone="amber">Action Required</Badge>
            ) : (
              <Badge tone="green">
                <ShieldCheck className="h-3 w-3" /> Verified
              </Badge>
            )}
          </div>

          <div className="space-y-3 text-xs">
            <div>
              <label className={labelClass}>Current Password *</label>
              <input
                type="password"
                required
                autoComplete="current-password"
                value={currentPassword}
                onChange={(e) => setCurrentPassword(e.target.value)}
                className={inputClass}
              />
            </div>
            <div>
              <label className={labelClass}>New Password *</label>
              <input
                type="password"
                required
                autoComplete="new-password"
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
                className={inputClass}
              />
            </div>
            <div>
              <label className={labelClass}>Confirm New Password *</label>
              <input
                type="password"
                required
                autoComplete="new-password"
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                className={inputClass}
              />
            </div>

            <div className="rounded-xl border border-[#E2E8F0] bg-[#F7F9FC] p-3 space-y-1">
              <p className="font-semibold text-[#0A2540]">Password Policy</p>
              {pwChecks.map((c) => (
                <p
                  key={c.label}
                  className={`text-[11px] ${c.ok ? "text-emerald-700 font-medium" : "text-[#64748B]"}`}
                >
                  {c.ok ? "✓" : "○"} {c.label}
                </p>
              ))}
            </div>
          </div>

          <Button type="submit" variant="navy" loading={savingPw}>
            <KeyRound className="h-3.5 w-3.5" /> Update Password & Revoke Old Sessions
          </Button>
          {profile.passwordChangedAt && (
            <p className="text-[11px] text-[#64748B]">
              Last password rotation: {new Date(profile.passwordChangedAt).toLocaleString()}
            </p>
          )}
        </form>
      </div>
    </div>
  );
}

