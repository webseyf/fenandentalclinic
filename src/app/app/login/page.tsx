"use client";

import React, { useState } from "react";
import Link from "next/link";
import { Lock, ArrowLeft } from "lucide-react";
import { FenanLogo } from "@/components/brand/FenanLogo";

export default function AppLoginPage() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    setError("");
    try {
      const res = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, password }),
      });
      const rawText = await res.text();
      let data: { error?: string } = {};
      try {
        data = rawText ? (JSON.parse(rawText) as { error?: string }) : {};
      } catch {
        data = { error: `Server returned HTTP ${res.status}. Check /api/health.` };
      }
      if (!res.ok) {
        throw new Error(data.error || `Sign in failed (HTTP ${res.status})`);
      }
      window.location.assign("/app");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Sign in failed");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="min-h-screen bg-[#0A2540] flex flex-col justify-center px-4 py-12">
      <div className="mx-auto w-full max-w-md">
        <div className="mb-8 flex items-center justify-between">
          <FenanLogo variant="light" />
          <Link
            href="/"
            className="inline-flex items-center gap-1.5 text-xs text-slate-300 hover:text-white"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            Public Website
          </Link>
        </div>

        <div className="rounded-2xl border border-slate-700 bg-white p-7 shadow-xl">
          <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-[#0B63CE]">
            <Lock className="h-3.5 w-3.5" />
            Fenan Clinical Management System
          </div>
          <h1 className="mt-2 text-2xl font-bold text-[#0A2540]">
            Staff Sign In
          </h1>
          <p className="mt-1 text-xs text-[#475569]">
            Authorized clinic personnel only. All access is audited.
          </p>

          {error && (
            <div className="mt-4 rounded-xl bg-red-50 px-4 py-3 text-xs text-red-700">
              {error}
            </div>
          )}

          <form onSubmit={handleSubmit} className="mt-6 space-y-4">
            <div>
              <label className="block text-xs font-semibold text-[#0A2540]">
                Staff Email
              </label>
              <input
                type="email"
                required
                autoComplete="email"
                placeholder="name@fenandentalclinic.com"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="mt-1 w-full rounded-xl border border-[#E2E8F0] bg-[#F7F9FC] px-3.5 py-2.5 text-sm focus:border-[#0B63CE] focus:outline-none"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-[#0A2540]">
                Password
              </label>
              <input
                type="password"
                required
                autoComplete="current-password"
                placeholder="••••••••"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="mt-1 w-full rounded-xl border border-[#E2E8F0] bg-[#F7F9FC] px-3.5 py-2.5 text-sm focus:border-[#0B63CE] focus:outline-none"
              />
            </div>

            <button
              type="submit"
              disabled={loading}
              className="w-full rounded-full bg-[#0B63CE] px-6 py-3 text-sm font-semibold text-white hover:bg-[#094FA6] disabled:opacity-60"
            >
              {loading ? "Signing In..." : "Sign In to Workspace"}
            </button>
          </form>
        </div>
      </div>
    </div>
  );
}
