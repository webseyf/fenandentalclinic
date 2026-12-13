import { NextResponse } from "next/server";
import fs from "node:fs/promises";
import path from "node:path";
import { checkDatabaseHealth } from "@/lib/prisma";

export async function GET() {
  const db = await checkDatabaseHealth();
  let storageWritable = false;
  try {
    const testDir = path.join(process.cwd(), "storage", "logs");
    await fs.mkdir(testDir, { recursive: true });
    storageWritable = true;
  } catch {
    storageWritable = false;
  }

  const mem = process.memoryUsage();
  const status = db.connected ? 200 : 503;

  return NextResponse.json(
    {
      ok: db.connected,
      service: "fenan-dental-clinic",
      timestamp: new Date().toISOString(),
      uptimeSec: Math.round(process.uptime()),
      nodeVersion: process.version,
      database: db,
      storageWritable,
      memoryMb: {
        rss: Math.round(mem.rss / 1024 / 1024),
        heapUsed: Math.round(mem.heapUsed / 1024 / 1024),
        heapTotal: Math.round(mem.heapTotal / 1024 / 1024),
      },
    },
    { status }
  );
}

