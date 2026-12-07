import React, { Suspense } from "react";
import { redirect } from "next/navigation";
import { getSessionUser } from "@/lib/auth";
import { AppShell } from "@/components/app/AppShell";

async function ProtectedAuthGate({ children }: { children: React.ReactNode }) {
  const user = await getSessionUser();
  if (!user) {
    redirect("/app/login");
  }
  return <AppShell user={user}>{children}</AppShell>;
}

export default function ProtectedAppLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen bg-[#F4F6F5] flex items-center justify-center text-xs text-[#55615B]">
          Loading Fenan Clinical Workspace...
        </div>
      }
    >
      <ProtectedAuthGate>{children}</ProtectedAuthGate>
    </Suspense>
  );
}
