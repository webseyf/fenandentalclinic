import { PrismaClient } from "@prisma/client";

const globalForPrisma = globalThis as unknown as {
  prisma: PrismaClient | undefined;
};

export function resolveDatabaseConfig(): {
  url: string | undefined;
  source: "cpanel-DB_*" | "DATABASE_URL" | "missing";
  target: string | null;
} {
  const dbHost = process.env.DB_HOST?.trim();
  const dbName = process.env.DB_NAME?.trim();
  const dbUser = process.env.DB_USER?.trim();
  const dbPass = process.env.DB_PASSWORD ?? "";
  const dbPort = (process.env.DB_PORT || "3306").trim();

  if (dbHost && dbName && dbUser) {
    const built = `mysql://${encodeURIComponent(dbUser)}:${encodeURIComponent(
      dbPass
    )}@${dbHost}:${dbPort}/${encodeURIComponent(dbName)}`;
    // Note: server.js may have already appended a validated socket param or normalized 127.0.0.1
    const existing = process.env.DATABASE_URL;
    if (
      existing &&
      existing.includes(`/${encodeURIComponent(dbName)}`) &&
      (existing.includes("?socket=") || existing.includes("@127.0.0.1:"))
    ) {
      return { url: existing, source: "cpanel-DB_*", target: `${dbHost}:${dbPort}/${dbName}` };
    }
    process.env.DATABASE_URL = built;
    return { url: built, source: "cpanel-DB_*", target: `${dbHost}:${dbPort}/${dbName}` };
  }

  const envUrl = process.env.DATABASE_URL;
  if (!envUrl) {
    return { url: undefined, source: "missing", target: null };
  }

  try {
    const parsed = new URL(envUrl);
    return {
      url: envUrl,
      source: "DATABASE_URL",
      target: `${parsed.hostname}:${parsed.port || "3306"}${parsed.pathname}`,
    };
  } catch {
    return { url: envUrl, source: "DATABASE_URL", target: "configured" };
  }
}

function createPrismaClient() {
  const resolved = resolveDatabaseConfig();
  return new PrismaClient({
    datasources: resolved.url ? { db: { url: resolved.url } } : undefined,
    log: process.env.NODE_ENV === "development" ? ["error", "warn"] : ["error"],
  });
}

// Always reuse a single PrismaClient across requests/reloads (critical for cPanel max_user_connections)
export const prisma = globalForPrisma.prisma ?? createPrismaClient();
globalForPrisma.prisma = prisma;

export async function checkDatabaseHealth(): Promise<{
  connected: boolean;
  latencyMs: number;
  source?: string;
  target?: string | null;
  error?: string;
}> {
  const start = Date.now();
  const cfg = resolveDatabaseConfig();
  try {
    await prisma.$queryRaw`SELECT 1`;
    return {
      connected: true,
      latencyMs: Date.now() - start,
      source: cfg.source,
      target: cfg.target,
    };
  } catch (err) {
    return {
      connected: false,
      latencyMs: Date.now() - start,
      source: cfg.source,
      target: cfg.target,
      error: err instanceof Error ? err.message : "Database unreachable",
    };
  }
}
