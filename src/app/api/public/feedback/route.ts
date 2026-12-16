import crypto from "node:crypto";
import { NextResponse } from "next/server";
import { Prisma } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { getClientIp } from "@/lib/auth";

// In-memory sliding window rate limit: max 5 feedback submissions / hour per IP
const feedbackRateMap = new Map<string, { count: number; resetAt: number }>();

function checkFeedbackRate(ip: string): boolean {
  const now = Date.now();
  if (feedbackRateMap.size > 500) {
    for (const [k, v] of feedbackRateMap.entries()) {
      if (now > v.resetAt) feedbackRateMap.delete(k);
    }
  }
  const entry = feedbackRateMap.get(ip);
  if (!entry || now > entry.resetAt) {
    feedbackRateMap.set(ip, { count: 1, resetAt: now + 60 * 60 * 1000 });
    return true;
  }
  if (entry.count >= 5) return false;
  entry.count += 1;
  return true;
}

export async function GET() {
  try {
    const [settings, testimonials, services] = await Promise.all([
      prisma.clinicSetting.findUnique({
        where: { id: "default" },
        select: { feedbackEnabled: true, showTestimonialsOnHome: true, clinicName: true },
      }),
      prisma.patientFeedback.findMany({
        where: { status: "PUBLISHED" },
        select: {
          id: true,
          rating: true,
          message: true,
          displayName: true,
          isAnonymous: true,
          serviceSlug: true,
          publishedAt: true,
          createdAt: true,
        },
        orderBy: [{ publishedAt: "desc" }, { createdAt: "desc" }],
        take: 24,
      }),
      prisma.serviceCatalog.findMany({
        where: { isActive: true, isArchived: false },
        select: { slug: true, nameEn: true, nameAm: true, nameOm: true },
        orderBy: { nameEn: "asc" },
      }),
    ]);

    return NextResponse.json({
      feedbackEnabled: settings?.feedbackEnabled ?? true,
      showTestimonialsOnHome: settings?.showTestimonialsOnHome ?? true,
      testimonials: testimonials.map((t) => ({
        id: t.id,
        rating: t.rating,
        message: t.message,
        authorLabel: t.isAnonymous ? "Verified Patient" : t.displayName || "Clinic Patient",
        serviceSlug: t.serviceSlug,
        publishedAt: t.publishedAt || t.createdAt,
      })),
      services,
    });
  } catch (err) {
    console.error("Public feedback GET error:", err);
    return NextResponse.json({ testimonials: [], services: [], feedbackEnabled: true });
  }
}

export async function POST(req: Request) {
  try {
    const settings = await prisma.clinicSetting
      .findUnique({ where: { id: "default" }, select: { feedbackEnabled: true } })
      .catch(() => null);
    if (settings && !settings.feedbackEnabled) {
      return NextResponse.json(
        { error: "Patient feedback submissions are currently disabled." },
        { status: 403 }
      );
    }

    const ip = getClientIp(req);
    if (!checkFeedbackRate(ip)) {
      return NextResponse.json(
        { error: "Too many submissions from your network. Please try again later." },
        { status: 429 }
      );
    }

    const body = await req.json();
    const {
      rating,
      message,
      patientName,
      contactPhone,
      contactEmail,
      serviceSlug,
      visitReference,
      honeypot,
    } = body as {
      rating?: number;
      message?: string;
      patientName?: string;
      contactPhone?: string;
      contactEmail?: string;
      serviceSlug?: string;
      visitReference?: string;
      honeypot?: string;
    };

    // Silent honeypot trap for spam bots
    if (honeypot && honeypot.trim().length > 0) {
      return NextResponse.json({ ok: true, id: "received" }, { status: 201 });
    }

    const parsedRating = Math.trunc(Number(rating));
    if (!Number.isInteger(parsedRating) || parsedRating < 1 || parsedRating > 5) {
      return NextResponse.json(
        { error: "Please select a star rating between 1 and 5." },
        { status: 400 }
      );
    }

    const cleanMessage = message?.trim() || "";
    if (cleanMessage.length < 8 || cleanMessage.length > 2000) {
      return NextResponse.json(
        { error: "Please enter feedback between 8 and 2,000 characters." },
        { status: 400 }
      );
    }

    const todayKey = new Date().toISOString().slice(0, 10);
    const submissionHash = crypto
      .createHash("sha256")
      .update(
        `${todayKey}|${cleanMessage.toLowerCase()}|${(contactPhone || patientName || ip).trim().toLowerCase()}`
      )
      .digest("hex");

    const created = await prisma.patientFeedback.create({
      data: {
        rating: parsedRating,
        message: cleanMessage,
        patientName: patientName?.trim() || null,
        contactPhone: contactPhone?.trim() || null,
        contactEmail: contactEmail?.trim() || null,
        serviceSlug: serviceSlug || null,
        visitReference: visitReference?.trim() || null,
        displayName: patientName?.trim() || null,
        isAnonymous: !patientName?.trim(),
        status: "NEW",
        submissionHash,
        history: {
          create: {
            toStatus: "NEW",
            note: "Submitted via public feedback form",
          },
        },
      },
    });

    return NextResponse.json(
      {
        id: created.id,
        message: "Thank you for sharing your feedback with Fenan Dental Clinic.",
      },
      { status: 201 }
    );
  } catch (err) {
    if (err instanceof Prisma.PrismaClientKnownRequestError && err.code === "P2002") {
      return NextResponse.json(
        { error: "It looks like you already submitted this feedback today." },
        { status: 409 }
      );
    }
    console.error("Public feedback POST error:", err);
    return NextResponse.json(
      { error: "Unable to submit feedback right now." },
      { status: 500 }
    );
  }
}

