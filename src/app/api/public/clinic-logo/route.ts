import fs from "node:fs/promises";
import path from "node:path";
import { NextResponse } from "next/server";

const ASSETS_DIR = path.join(process.cwd(), "storage", "clinic-assets");

export async function GET(req: Request) {
  try {
    const { searchParams } = new URL(req.url);
    const f = searchParams.get("f") || "";
    const safeName = path.basename(f);
    if (!safeName || safeName.includes("..")) {
      return NextResponse.json({ error: "Not found" }, { status: 404 });
    }
    const fullPath = path.join(ASSETS_DIR, safeName);
    const buf = await fs.readFile(fullPath);
    const ext = path.extname(safeName).toLowerCase();
    const mime =
      ext === ".png"
        ? "image/png"
        : ext === ".webp"
        ? "image/webp"
        : "image/jpeg";
    return new NextResponse(buf, {
      status: 200,
      headers: {
        "Content-Type": mime,
        "Cache-Control": "public, max-age=86400",
      },
    });
  } catch {
    return NextResponse.json({ error: "Asset not found" }, { status: 404 });
  }
}

