/* eslint-disable @typescript-eslint/no-require-imports */
const fs = require("fs");
const net = require("net");
const path = require("path");
const { execFileSync } = require("child_process");
const { createServer } = require("http");
const { parse } = require("url");
const next = require("next");

// Load .env manually as a safeguard when Passenger / shared hosting does not auto-source .env
function loadEnvFile() {
  const envPath = path.join(__dirname, ".env");
  if (!fs.existsSync(envPath)) return;
  try {
    const raw = fs.readFileSync(envPath, "utf8");
    for (const line of raw.split(/\r?\n/)) {
      const trimmed = line.trim();
      if (!trimmed || trimmed.startsWith("#")) continue;
      const eqIdx = trimmed.indexOf("=");
      if (eqIdx === -1) continue;
      const key = trimmed.slice(0, eqIdx).trim();
      let val = trimmed.slice(eqIdx + 1).trim();
      if (
        (val.startsWith('"') && val.endsWith('"')) ||
        (val.startsWith("'") && val.endsWith("'"))
      ) {
        val = val.slice(1, -1);
      }
      if (!process.env[key]) {
        process.env[key] = val;
      }
    }
  } catch (err) {
    console.error("[server.js] Failed to read .env:", err.message);
  }
}

loadEnvFile();

// Ensure writable storage directories exist on startup
for (const sub of [
  "storage/clinical-files",
  "storage/expenses",
  "storage/lab-files",
  "storage/clinic-assets",
  "storage/backups",
  "storage/logs",
]) {
  try {
    fs.mkdirSync(path.join(__dirname, sub), { recursive: true });
  } catch {
    // Non-fatal; logged later if writes fail
  }
}

function appendErrorLog(kind, err) {
  try {
    const logDir = path.join(__dirname, "storage", "logs");
    fs.mkdirSync(logDir, { recursive: true });
    const msg = err instanceof Error ? `${err.name}: ${err.message}` : String(err);
    const entry = `[${new Date().toISOString()}] [${kind}] ${msg}\n`;
    fs.appendFileSync(path.join(logDir, "server-errors.log"), entry, "utf8");
  } catch {
    // ignore log write failure
  }
}

process.on("uncaughtException", (err) => {
  console.error("[uncaughtException]", err);
  appendErrorLog("uncaughtException", err);
});

process.on("unhandledRejection", (reason) => {
  console.error("[unhandledRejection]", reason);
  appendErrorLog("unhandledRejection", reason);
});

function testTcp(host, port, timeoutMs = 1000) {
  return new Promise((resolve) => {
    const socket = net.createConnection({ host, port: Number(port) || 3306 });
    const done = (ok) => {
      socket.removeAllListeners();
      socket.destroy();
      resolve(ok);
    };
    socket.setTimeout(timeoutMs);
    socket.once("connect", () => done(true));
    socket.once("timeout", () => done(false));
    socket.once("error", () => done(false));
  });
}

async function resolveAndProbeDatabaseUrl() {
  // Always honor reserved cPanel DB_* runtime variables if provided by the host
  const dbHost = process.env.DB_HOST ? process.env.DB_HOST.trim() : "";
  const dbName = process.env.DB_NAME ? process.env.DB_NAME.trim() : "";
  const dbUser = process.env.DB_USER ? process.env.DB_USER.trim() : "";
  const dbPass = process.env.DB_PASSWORD || "";
  const dbPort = (process.env.DB_PORT || "3306").trim();

  if (dbHost && dbName && dbUser) {
    process.env.DATABASE_URL = `mysql://${encodeURIComponent(dbUser)}:${encodeURIComponent(
      dbPass
    )}@${dbHost}:${dbPort}/${encodeURIComponent(dbName)}`;
  }

  const rawUrl = process.env.DATABASE_URL;
  if (!rawUrl) return;

  try {
    const parsed = new URL(rawUrl);
    const host = parsed.hostname;
    const port = parsed.port || "3306";
    if (host === "localhost") {
      const localhostOk = await testTcp("localhost", port);
      if (!localhostOk) {
        const ipv4Ok = await testTcp("127.0.0.1", port);
        if (ipv4Ok) {
          parsed.hostname = "127.0.0.1";
          process.env.DATABASE_URL = parsed.toString();
          console.log(`[server.js] Normalized MySQL localhost -> 127.0.0.1:${port}`);
        } else {
          const sockets = [
            "/var/lib/mysql/mysql.sock",
            "/var/run/mysqld/mysqld.sock",
            "/tmp/mysql.sock",
          ];
          const foundSocket = sockets.find((s) => fs.existsSync(s));
          if (foundSocket && !parsed.searchParams.get("socket")) {
            parsed.searchParams.set("socket", foundSocket);
            process.env.DATABASE_URL = parsed.toString();
            console.log(`[server.js] Configured MySQL Unix socket: ${foundSocket}`);
          }
        }
      }
    }
  } catch {
    // Ignore non-URL formats
  }
}

async function bootstrapDatabaseInProduction() {
  if (process.env.NODE_ENV !== "production" || process.env.SKIP_AUTO_MIGRATE === "true") {
    return;
  }
  if (!process.env.DATABASE_URL) return;

  // Fast pre-check: avoid spawning Prisma CLI on every restart if schema & users already exist
  let needsMigrate = true;
  let userCount = -1;
  try {
    const { PrismaClient } = require("@prisma/client");
    const checkClient = new PrismaClient({
      datasources: { db: { url: process.env.DATABASE_URL } },
    });
    const migrations = await checkClient.$queryRawUnsafe(
      "SELECT migration_name FROM _prisma_migrations WHERE finished_at IS NOT NULL"
    );
    const applied = new Set(migrations.map((m) => m.migration_name));
    const migDir = path.join(__dirname, "prisma", "migrations");
    const diskMigs = fs
      .readdirSync(migDir, { withFileTypes: true })
      .filter((d) => d.isDirectory())
      .map((d) => d.name);
    needsMigrate = diskMigs.some((m) => !applied.has(m));
    userCount = await checkClient.user.count();
    await checkClient.$disconnect();
  } catch {
    needsMigrate = true;
  }

  if (needsMigrate) {
    const prismaCli = path.join(__dirname, "node_modules", "prisma", "build", "index.js");
    if (fs.existsSync(prismaCli)) {
      try {
        execFileSync(process.execPath, [prismaCli, "migrate", "deploy"], {
          stdio: "inherit",
          env: process.env,
          timeout: 30000,
        });
      } catch (err) {
        const msg = err instanceof Error ? err.message : String(err);
        console.error("[server.js] Auto migrate deploy skipped/failed:", msg);
        appendErrorLog("autoMigrate", err);
      }
    }
  }

  // If the User table is empty (or wasn't checked yet), seed initial data
  if (userCount <= 0) {
    try {
      const { PrismaClient } = require("@prisma/client");
      const checkClient = new PrismaClient({
        datasources: { db: { url: process.env.DATABASE_URL } },
      });
      userCount = await checkClient.user.count();
      await checkClient.$disconnect();
      if (userCount === 0) {
        const seedFile = path.join(__dirname, "prisma", "seed.ts");
        if (fs.existsSync(seedFile)) {
          execFileSync(process.execPath, [seedFile], {
            stdio: "inherit",
            env: process.env,
            timeout: 30000,
          });
        }
      }
    } catch (err) {
      const msg = err instanceof Error ? err.message : String(err);
      console.error("[server.js] Auto seed check skipped:", msg);
      appendErrorLog("autoSeed", err);
    }
  }
}

const dev = process.env.NODE_ENV !== "production";
const hostname = process.env.HOSTNAME || "0.0.0.0";
const port = parseInt(process.env.PORT || "3000", 10);

const app = next({ dev, hostname, port });
const handle = app.getRequestHandler();

let serverInstance = null;

(async () => {
  await resolveAndProbeDatabaseUrl();
  await bootstrapDatabaseInProduction();
  await app.prepare();

  serverInstance = createServer(async (req, res) => {
    try {
      if (req.url === "/healthz") {
        res.statusCode = 200;
        res.setHeader("Content-Type", "application/json");
        res.end(
          JSON.stringify({
            ok: true,
            uptimeSec: Math.round(process.uptime()),
            env: process.env.NODE_ENV || "development",
          })
        );
        return;
      }
      const parsedUrl = parse(req.url, true);
      await handle(req, res, parsedUrl);
    } catch (err) {
      console.error("Error handling request:", req.url, err);
      appendErrorLog("requestError", err);
      if (!res.headersSent) {
        res.statusCode = 500;
        res.setHeader("Content-Type", "text/plain");
        res.end("Internal Server Error");
      }
    }
  });

  serverInstance.once("error", (err) => {
    console.error("Server startup error:", err);
    appendErrorLog("startupError", err);
    process.exit(1);
  });

  // Under Phusion Passenger on cPanel, Passenger intercepts listen(); passing port works in both standalone and Passenger.
  serverInstance.listen(port, () => {
    console.log(
      `> Fenan Dental Platform ready on http://${hostname}:${port} (${process.env.NODE_ENV || "development"})`
    );
  });
})().catch((err) => {
  console.error("Server startup failed:", err);
  appendErrorLog("prepareError", err);
  process.exit(1);
});

function gracefulShutdown(signal) {
  console.log(`Received ${signal}, shutting down cleanly...`);
  if (serverInstance) {
    serverInstance.close(() => {
      process.exit(0);
    });
    setTimeout(() => process.exit(0), 5000).unref();
  } else {
    process.exit(0);
  }
}

process.on("SIGTERM", () => gracefulShutdown("SIGTERM"));
process.on("SIGINT", () => gracefulShutdown("SIGINT"));
