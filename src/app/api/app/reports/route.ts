import { NextResponse } from "next/server";
import { Prisma } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { requirePermission } from "@/lib/auth";
import { ZERO_ETB, toEtbNumber } from "@/lib/decimal";

function getAgeGroup(dob: string | null): string {
  if (!dob) return "Unspecified";
  const birth = new Date(dob);
  if (Number.isNaN(birth.getTime())) return "Unspecified";
  const age = Math.floor((Date.now() - birth.getTime()) / (365.25 * 86400000));
  if (age < 13) return "Pediatric (0–12)";
  if (age < 20) return "Adolescent (13–19)";
  if (age < 40) return "Adult (20–39)";
  if (age < 60) return "Middle Adult (40–59)";
  return "Senior (60+)";
}

export async function GET(req: Request) {
  try {
    const user = await requirePermission("reports:view");
    const { searchParams } = new URL(req.url);

    const now = new Date();
    const defaultFrom = new Date(now.getFullYear(), now.getMonth(), 1).toISOString().slice(0, 10);
    const defaultTo = now.toISOString().slice(0, 10);

    const fromStr = searchParams.get("from") || defaultFrom;
    const toStr = searchParams.get("to") || defaultTo;
    const dentistFilter = searchParams.get("dentistId") || "";

    const rangeStart = new Date(`${fromStr}T00:00:00.000`);
    const rangeEnd = new Date(`${toStr}T23:59:59.999`);

    const [
      invoices,
      payments,
      expenses,
      closings,
      patients,
      appointments,
      visits,
      plans,
      toothRecords,
      labCases,
      dentists,
      clinicSetting,
    ] = await Promise.all([
      prisma.invoice.findMany({
        where: {
          issuedAt: { gte: rangeStart, lte: rangeEnd },
          ...(dentistFilter ? { dentistId: dentistFilter } : {}),
        },
        include: {
          patient: { select: { patientCode: true, fullName: true } },
          dentist: { select: { id: true, fullName: true } },
          items: true,
        },
        orderBy: { issuedAt: "desc" },
      }),
      prisma.payment.findMany({
        where: { paidAt: { gte: rangeStart, lte: rangeEnd } },
        include: {
          invoice: {
            select: {
              invoiceNumber: true,
              dentistId: true,
              dentist: { select: { fullName: true } },
              patient: { select: { patientCode: true, fullName: true } },
            },
          },
          receivedBy: { select: { fullName: true } },
        },
        orderBy: { paidAt: "desc" },
      }),
      prisma.expense.findMany({
        where: { expenseDate: { gte: rangeStart, lte: rangeEnd } },
        include: { category: { select: { name: true } }, recordedBy: { select: { fullName: true } } },
        orderBy: { expenseDate: "desc" },
      }),
      prisma.dailyCashClosing.findMany({
        where: { closingDate: { gte: fromStr, lte: toStr } },
        include: { closedBy: { select: { fullName: true } } },
        orderBy: { closingDate: "desc" },
      }),
      prisma.patient.findMany({
        include: {
          appointments: { select: { scheduledStart: true, status: true } },
          visits: { select: { visitDate: true } },
          treatmentPlans: { select: { id: true } },
        },
        orderBy: { createdAt: "desc" },
      }),
      prisma.appointment.findMany({
        where: {
          scheduledStart: { gte: rangeStart, lte: rangeEnd },
          ...(dentistFilter ? { dentistId: dentistFilter } : {}),
        },
        include: {
          dentist: { select: { id: true, fullName: true } },
          patient: { select: { patientCode: true, fullName: true } },
        },
        orderBy: { scheduledStart: "asc" },
      }),
      prisma.clinicalVisit.findMany({
        where: {
          visitDate: { gte: rangeStart, lte: rangeEnd },
          ...(dentistFilter ? { dentistId: dentistFilter } : {}),
        },
        include: { dentist: { select: { id: true, fullName: true } } },
      }),
      prisma.treatmentPlan.findMany({
        where: {
          createdAt: { gte: rangeStart, lte: rangeEnd },
          ...(dentistFilter ? { dentistId: dentistFilter } : {}),
        },
        include: { dentist: { select: { id: true, fullName: true } } },
      }),
      prisma.toothRecord.findMany({
        where: { recordedAt: { gte: rangeStart, lte: rangeEnd } },
      }),
      prisma.labCase.findMany({
        where: {
          createdAt: { gte: rangeStart, lte: rangeEnd },
          ...(dentistFilter ? { dentistId: dentistFilter } : {}),
        },
        include: {
          patient: { select: { patientCode: true, fullName: true } },
          dentist: { select: { id: true, fullName: true } },
          laboratory: { select: { name: true } },
        },
        orderBy: { createdAt: "desc" },
      }),
      prisma.user.findMany({
        where: { isActive: true, OR: [{ isDentist: true }, { role: "DENTIST" }] },
        select: { id: true, fullName: true, specialty: true, workingHoursJson: true },
        orderBy: { fullName: "asc" },
      }),
      prisma.clinicSetting.findUnique({ where: { id: "default" } }),
    ]);

    // 1. FINANCIAL METRICS
    let totalInvoiced = ZERO_ETB;
    let totalOutstanding = ZERO_ETB;
    const revByService: Record<string, Prisma.Decimal> = {};
    const revByDentist: Record<string, Prisma.Decimal> = {};
    const outstandingInvoices = [];

    for (const inv of invoices) {
      if (inv.status === "VOID" || inv.status === "DRAFT") continue;
      totalInvoiced = totalInvoiced.plus(inv.totalEtb);
      totalOutstanding = totalOutstanding.plus(inv.balanceEtb);
      if (inv.balanceEtb.gt(ZERO_ETB)) {
        outstandingInvoices.push({
          invoiceNumber: inv.invoiceNumber,
          patientName: inv.patient.fullName,
          patientCode: inv.patient.patientCode,
          totalEtb: toEtbNumber(inv.totalEtb),
          paidEtb: toEtbNumber(inv.paidEtb),
          balanceEtb: toEtbNumber(inv.balanceEtb),
          status: inv.status,
          issuedAt: inv.issuedAt,
        });
      }
      const dName = inv.dentist?.fullName || "Unassigned";
      revByDentist[dName] = (revByDentist[dName] ?? ZERO_ETB).plus(inv.totalEtb);
      for (const it of inv.items) {
        revByService[it.description] = (revByService[it.description] ?? ZERO_ETB).plus(it.lineTotal);
      }
    }

    let grossCollected = ZERO_ETB;
    let totalRefunds = ZERO_ETB;
    const paymentByMethod: Record<string, Prisma.Decimal> = {};
    const dailyRevenueMap: Record<string, Prisma.Decimal> = {};
    const monthlyRevenueMap: Record<string, Prisma.Decimal> = {};

    const filteredPayments = dentistFilter
      ? payments.filter((p) => p.invoice.dentistId === dentistFilter)
      : payments;

    for (const p of filteredPayments) {
      const signed = p.isRefund || p.isReversal ? p.amountEtb.negated() : p.amountEtb;
      if (p.isRefund || p.isReversal) {
        totalRefunds = totalRefunds.plus(p.amountEtb);
      } else {
        grossCollected = grossCollected.plus(p.amountEtb);
      }
      paymentByMethod[p.method] = (paymentByMethod[p.method] ?? ZERO_ETB).plus(signed);
      const dayKey = p.paidAt.toISOString().slice(0, 10);
      const monthKey = p.paidAt.toISOString().slice(0, 7);
      dailyRevenueMap[dayKey] = (dailyRevenueMap[dayKey] ?? ZERO_ETB).plus(signed);
      monthlyRevenueMap[monthKey] = (monthlyRevenueMap[monthKey] ?? ZERO_ETB).plus(signed);
    }

    const netCollected = grossCollected.minus(totalRefunds);

    let approvedExpensesTotal = ZERO_ETB;
    const expensesByCategory: Record<string, Prisma.Decimal> = {};
    for (const e of expenses) {
      if (e.status === "APPROVED") {
        approvedExpensesTotal = approvedExpensesTotal.plus(e.amountEtb);
        expensesByCategory[e.category.name] = (
          expensesByCategory[e.category.name] ?? ZERO_ETB
        ).plus(e.amountEtb);
      }
    }

    const netCashPosition = netCollected.minus(approvedExpensesTotal);

    const toSortedList = (rec: Record<string, Prisma.Decimal>) =>
      Object.entries(rec)
        .map(([label, val]) => ({ label, amountEtb: toEtbNumber(val) }))
        .sort((a, b) => b.amountEtb - a.amountEtb);

    // 2. PATIENT METRICS
    const sixMonthsAgo = new Date(Date.now() - 180 * 86400000);
    const newPatientsInRange = patients.filter(
      (p) => p.createdAt >= rangeStart && p.createdAt <= rangeEnd
    );
    let returningPatientsCount = 0;
    let inactivePatientsCount = 0;
    const byGender: Record<string, number> = {};
    const byAgeGroup: Record<string, number> = {};
    const regTrend: Record<string, number> = {};

    for (const p of patients) {
      const g = p.gender || "Unspecified";
      byGender[g] = (byGender[g] || 0) + 1;
      const ag = getAgeGroup(p.dateOfBirth);
      byAgeGroup[ag] = (byAgeGroup[ag] || 0) + 1;
      const mKey = p.createdAt.toISOString().slice(0, 7);
      regTrend[mKey] = (regTrend[mKey] || 0) + 1;

      const visitedInRange =
        p.appointments.some(
          (a) => a.scheduledStart >= rangeStart && a.scheduledStart <= rangeEnd
        ) || p.visits.some((v) => v.visitDate >= rangeStart && v.visitDate <= rangeEnd);
      if (visitedInRange && p.createdAt < rangeStart) {
        returningPatientsCount += 1;
      }

      const lastAppt = p.appointments[0]?.scheduledStart;
      const lastVisit = p.visits[0]?.visitDate;
      const latestActivity =
        lastAppt && lastVisit
          ? lastAppt > lastVisit
            ? lastAppt
            : lastVisit
          : lastAppt || lastVisit || p.createdAt;
      if (latestActivity < sixMonthsAgo) {
        inactivePatientsCount += 1;
      }
    }

    // 3. APPOINTMENT METRICS
    const apptByStatus: Record<string, number> = {};
    const apptByDentist: Record<string, number> = {};
    const apptByService: Record<string, number> = {};
    const apptTrend: Record<string, number> = {};
    let upcomingCount = 0;

    for (const a of appointments) {
      apptByStatus[a.status] = (apptByStatus[a.status] || 0) + 1;
      const dName = a.dentist?.fullName || "Unassigned";
      apptByDentist[dName] = (apptByDentist[dName] || 0) + 1;
      apptByService[a.serviceName] = (apptByService[a.serviceName] || 0) + 1;
      const dayKey = a.scheduledStart.toISOString().slice(0, 10);
      apptTrend[dayKey] = (apptTrend[dayKey] || 0) + 1;
      if (
        a.scheduledStart >= now &&
        ["PENDING_REQUEST", "CONFIRMED", "CHECKED_IN"].includes(a.status)
      ) {
        upcomingCount += 1;
      }
    }

    const completedAppts = apptByStatus["COMPLETED"] || 0;
    const cancelledAppts = apptByStatus["CANCELLED"] || 0;
    const noShowAppts = apptByStatus["NO_SHOW"] || 0;
    const closedDenominator = completedAppts + cancelledAppts + noShowAppts;
    const completionRatePct =
      closedDenominator > 0 ? Math.round((completedAppts / closedDenominator) * 100) : 0;

    // 4. TREATMENT METRICS
    const procedureCounts: Record<string, { count: number; revenueEtb: number }> = {};
    for (const p of plans) {
      const key = p.procedureName;
      if (!procedureCounts[key]) procedureCounts[key] = { count: 0, revenueEtb: 0 };
      procedureCounts[key].count += 1;
      procedureCounts[key].revenueEtb += toEtbNumber(p.estimatedCostEtb);
    }
    for (const tr of toothRecords) {
      if (tr.category === "COMPLETED" && tr.procedureName) {
        const key = tr.procedureName;
        if (!procedureCounts[key]) procedureCounts[key] = { count: 0, revenueEtb: 0 };
        procedureCounts[key].count += 1;
      }
    }
    const plansByStatus: Record<string, number> = {};
    for (const p of plans) {
      plansByStatus[p.status] = (plansByStatus[p.status] || 0) + 1;
    }

    // 5. DOCTOR & STAFF ACTIVITY (Factual metrics only)
    const staffMetrics = dentists.map((d) => {
      const docAppts = appointments.filter((a) => a.dentistId === d.id);
      const docVisits = visits.filter((v) => v.dentistId === d.id);
      const docPlans = plans.filter((p) => p.dentistId === d.id);
      const docInvoices = invoices.filter(
        (i) => i.dentistId === d.id && i.status !== "VOID" && i.status !== "DRAFT"
      );
      const billed = docInvoices.reduce((s, i) => s.plus(i.totalEtb), ZERO_ETB);
      const collected = docInvoices.reduce((s, i) => s.plus(i.paidEtb), ZERO_ETB);
      return {
        id: d.id,
        fullName: d.fullName,
        specialty: d.specialty,
        totalAppointments: docAppts.length,
        completedAppointments: docAppts.filter((a) => a.status === "COMPLETED").length,
        visitsFinalized: docVisits.filter((v) => v.status === "FINALIZED").length,
        treatmentPlansCreated: docPlans.length,
        billedEtb: toEtbNumber(billed),
        collectedEtb: toEtbNumber(collected),
      };
    });

    // 6. LABORATORY METRICS
    const todayStr = now.toISOString().slice(0, 10);
    let labEstimated = ZERO_ETB;
    let labActual = ZERO_ETB;
    let labPaid = ZERO_ETB;
    let turnaroundSum = 0;
    let turnaroundCount = 0;
    const labByType: Record<string, number> = {};
    const labByPartner: Record<string, { count: number; costEtb: number }> = {};
    let delayedLabCount = 0;

    for (const c of labCases) {
      labEstimated = labEstimated.plus(c.estimatedCostEtb);
      labActual = labActual.plus(c.actualCostEtb);
      labPaid = labPaid.plus(c.paidEtb);
      labByType[c.caseType] = (labByType[c.caseType] || 0) + 1;
      const partner = c.laboratory?.name || c.laboratoryName;
      if (!labByPartner[partner]) labByPartner[partner] = { count: 0, costEtb: 0 };
      labByPartner[partner].count += 1;
      labByPartner[partner].costEtb += toEtbNumber(
        c.actualCostEtb.gt(ZERO_ETB) ? c.actualCostEtb : c.estimatedCostEtb
      );
      if (
        c.expectedDelivery &&
        c.expectedDelivery < todayStr &&
        !["RECEIVED_BY_CLINIC", "READY_FOR_FITTING", "FITTED_COMPLETED", "CANCELLED"].includes(
          c.status
        )
      ) {
        delayedLabCount += 1;
      }
      if (c.completedAt) {
        const sub = new Date(c.submissionDate);
        if (!Number.isNaN(sub.getTime())) {
          turnaroundSum += Math.max(
            0,
            Math.round((c.completedAt.getTime() - sub.getTime()) / 86400000)
          );
          turnaroundCount += 1;
        }
      }
    }

    const canSeePatients = user.permissions.includes("patients:view");

    return NextResponse.json({
      period: { from: fromStr, to: toStr },
      clinicName: clinicSetting?.clinicName || "Fenan Dental Clinic",
      dentists: dentists.map((d) => ({ id: d.id, fullName: d.fullName })),
      financial: {
        totalInvoicedEtb: toEtbNumber(totalInvoiced),
        grossCollectedEtb: toEtbNumber(grossCollected),
        totalRefundsEtb: toEtbNumber(totalRefunds),
        netCollectedEtb: toEtbNumber(netCollected),
        totalOutstandingEtb: toEtbNumber(totalOutstanding),
        totalApprovedExpensesEtb: toEtbNumber(approvedExpensesTotal),
        netCashOperatingBalanceEtb: toEtbNumber(netCashPosition),
        paymentMethodBreakdown: toSortedList(paymentByMethod),
        revenueByService: toSortedList(revByService),
        revenueByDentist: toSortedList(revByDentist),
        expensesByCategory: toSortedList(expensesByCategory),
        dailyRevenueTrend: Object.entries(dailyRevenueMap)
          .sort(([a], [b]) => a.localeCompare(b))
          .map(([date, v]) => ({ date, amountEtb: toEtbNumber(v) })),
        monthlyRevenueTrend: Object.entries(monthlyRevenueMap)
          .sort(([a], [b]) => a.localeCompare(b))
          .map(([month, v]) => ({ month, amountEtb: toEtbNumber(v) })),
        outstandingInvoices,
        recentPayments: filteredPayments.slice(0, 50).map((p) => ({
          receiptNumber: p.receiptNumber,
          invoiceNumber: p.invoice.invoiceNumber,
          patientName: canSeePatients ? p.invoice.patient.fullName : p.invoice.patient.patientCode,
          method: p.method,
          amountEtb: toEtbNumber(p.amountEtb),
          isRefund: p.isRefund,
          isReversal: p.isReversal,
          receivedBy: p.receivedBy.fullName,
          paidAt: p.paidAt,
        })),
        expenses: expenses.slice(0, 50).map((e) => ({
          expenseNumber: e.expenseNumber,
          category: e.category.name,
          description: e.description,
          amountEtb: toEtbNumber(e.amountEtb),
          method: e.method,
          status: e.status,
          supplierOrRecipient: e.supplierOrRecipient,
          expenseDate: e.expenseDate,
        })),
        closings: closings.map((c) => ({
          closingNumber: c.closingNumber,
          closingDate: c.closingDate,
          expectedClosingEtb: toEtbNumber(c.expectedClosingEtb),
          actualCountedEtb: toEtbNumber(c.actualCountedEtb),
          varianceEtb: toEtbNumber(c.varianceEtb),
          closedBy: c.closedBy.fullName,
        })),
      },
      patients: {
        totalRegistered: patients.length,
        newInPeriod: newPatientsInRange.length,
        returningInPeriod: returningPatientsCount,
        inactiveOver180Days: inactivePatientsCount,
        byGender: Object.entries(byGender).map(([label, count]) => ({ label, count })),
        byAgeGroup: Object.entries(byAgeGroup).map(([label, count]) => ({ label, count })),
        registrationTrend: Object.entries(regTrend)
          .sort(([a], [b]) => a.localeCompare(b))
          .map(([month, count]) => ({ month, count })),
        recentList: canSeePatients
          ? patients.slice(0, 50).map((p) => ({
              patientCode: p.patientCode,
              fullName: p.fullName,
              gender: p.gender || "—",
              phone: p.phone,
              appointmentsCount: p.appointments.length,
              visitsCount: p.visits.length,
              plansCount: p.treatmentPlans.length,
              createdAt: p.createdAt,
            }))
          : [],
      },
      appointments: {
        total: appointments.length,
        completed: completedAppts,
        cancelled: cancelledAppts,
        noShow: noShowAppts,
        upcoming: upcomingCount,
        completionRatePct,
        byStatus: Object.entries(apptByStatus).map(([label, count]) => ({ label, count })),
        byDentist: Object.entries(apptByDentist).map(([label, count]) => ({ label, count })),
        byService: Object.entries(apptByService).map(([label, count]) => ({ label, count })),
        trend: Object.entries(apptTrend)
          .sort(([a], [b]) => a.localeCompare(b))
          .map(([date, count]) => ({ date, count })),
      },
      treatments: {
        totalPlans: plans.length,
        pendingPlans: (plansByStatus["PROPOSED"] || 0) + (plansByStatus["AWAITING_APPROVAL"] || 0),
        completedPlans: plansByStatus["COMPLETED"] || 0,
        plansByStatus: Object.entries(plansByStatus).map(([label, count]) => ({ label, count })),
        topProcedures: Object.entries(procedureCounts)
          .map(([procedure, stats]) => ({ procedure, ...stats }))
          .sort((a, b) => b.count - a.count),
      },
      staff: staffMetrics,
      laboratory: {
        totalCases: labCases.length,
        pendingCases: labCases.filter(
          (c) => !["FITTED_COMPLETED", "CANCELLED"].includes(c.status)
        ).length,
        completedCases: labCases.filter((c) => c.status === "FITTED_COMPLETED").length,
        delayedCases: delayedLabCount,
        totalEstimatedCostEtb: toEtbNumber(labEstimated),
        totalActualCostEtb: toEtbNumber(labActual),
        totalPaidEtb: toEtbNumber(labPaid),
        outstandingCostEtb: toEtbNumber(
          (labActual.gt(ZERO_ETB) ? labActual : labEstimated).minus(labPaid)
        ),
        avgTurnaroundDays: turnaroundCount > 0 ? Math.round(turnaroundSum / turnaroundCount) : 0,
        byType: Object.entries(labByType).map(([label, count]) => ({ label, count })),
        byLaboratory: Object.entries(labByPartner).map(([label, stats]) => ({
          label,
          ...stats,
        })),
      },
    });
  } catch (err) {
    const msg = err instanceof Error ? err.message : "ERROR";
    if (msg === "UNAUTHORIZED") return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    if (msg === "FORBIDDEN") return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    console.error("Reports API error:", err);
    return NextResponse.json({ error: "Failed to compute reports" }, { status: 500 });
  }
}

