import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getSessionUser } from "@/lib/auth";

export async function GET() {
  try {
    const user = await getSessionUser();
    if (!user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const alerts: {
      id: string;
      severity: "warning" | "info" | "danger";
      title: string;
      detail: string;
      href: string;
    }[] = [];

    if (user.mustChangePassword) {
      alerts.push({
        id: "pw-rotate",
        severity: "danger",
        title: "Password Update Required",
        detail: "Please replace your initial temporary password from your profile menu.",
        href: "/app/profile",
      });
    }

    const todayStr = new Date().toISOString().slice(0, 10);

    if (
      user.permissions.includes("reception:manage") ||
      user.permissions.includes("appointments:view")
    ) {
      const pendingWeb = await prisma.appointment.count({
        where: { status: "PENDING_REQUEST" },
      });
      if (pendingWeb > 0) {
        alerts.push({
          id: "pending-bookings",
          severity: "info",
          title: `${pendingWeb} Online Booking Request(s)`,
          detail: "Awaiting reception review and confirmation.",
          href: "/app/reception",
        });
      }
    }

    if (user.permissions.includes("feedback:manage")) {
      const newFb = await prisma.patientFeedback.count({ where: { status: "NEW" } });
      if (newFb > 0) {
        alerts.push({
          id: "new-feedback",
          severity: "info",
          title: `${newFb} New Patient Feedback Submission(s)`,
          detail: "Review patient ratings and testimonials.",
          href: "/app/feedback",
        });
      }
    }

    if (user.permissions.includes("lab:manage")) {
      const delayedLab = await prisma.labCase.count({
        where: {
          expectedDelivery: { lt: todayStr },
          status: {
            notIn: [
              "RECEIVED_BY_CLINIC",
              "READY_FOR_FITTING",
              "FITTED_COMPLETED",
              "CANCELLED",
            ],
          },
        },
      });
      if (delayedLab > 0) {
        alerts.push({
          id: "delayed-lab",
          severity: "warning",
          title: `${delayedLab} Delayed Laboratory Case(s)`,
          detail: "Expected delivery date has passed.",
          href: "/app/laboratory",
        });
      }
    }

    if (user.permissions.includes("inventory:view")) {
      const items = await prisma.inventoryItem.findMany({
        select: { quantityOnHand: true, reorderLevel: true, expiryDate: true },
      });
      const lowCount = items.filter((i) => i.quantityOnHand <= i.reorderLevel).length;
      const soonCutoff = new Date(Date.now() + 60 * 86400000).toISOString().slice(0, 10);
      const expiringCount = items.filter(
        (i) => i.expiryDate && i.expiryDate <= soonCutoff
      ).length;
      if (lowCount > 0) {
        alerts.push({
          id: "low-stock",
          severity: "warning",
          title: `${lowCount} Low-Stock Supply Item(s)`,
          detail: "At or below reorder threshold.",
          href: "/app/inventory",
        });
      }
      if (expiringCount > 0) {
        alerts.push({
          id: "expiring-stock",
          severity: "warning",
          title: `${expiringCount} Expiring Inventory Item(s)`,
          detail: "Expiring within 60 days.",
          href: "/app/inventory",
        });
      }
    }

    if (user.permissions.includes("closing:manage")) {
      const todayClosing = await prisma.dailyCashClosing.findFirst({
        where: { closingDate: todayStr },
      });
      if (!todayClosing) {
        alerts.push({
          id: "daily-closing",
          severity: "info",
          title: "Daily Cash Closing Open",
          detail: `No closing recorded yet for ${todayStr}.`,
          href: "/app/billing",
        });
      }
    }

    return NextResponse.json({ alerts });
  } catch {
    return NextResponse.json({ alerts: [] });
  }
}

