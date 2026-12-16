/* eslint-disable @typescript-eslint/no-require-imports */
const fs = require("fs");
const net = require("net");
const os = require("os");
const path = require("path");
const { execFile } = require("child_process");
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

function formatMemStats() {
  const mem = process.memoryUsage();
  return `rss=${Math.round(mem.rss / 1048576)}MB heap=${Math.round(
    mem.heapUsed / 1048576
  )}/${Math.round(mem.heapTotal / 1048576)}MB uptime=${Math.round(process.uptime())}s`;
}

function appendLifecycleLog(kind, detail) {
  try {
    const logDir = path.join(__dirname, "storage", "logs");
    fs.mkdirSync(logDir, { recursive: true });
    let msg;
    if (detail instanceof Error) {
      msg = `${detail.name}: ${detail.message}${detail.stack ? `\n${detail.stack}` : ""}`;
    } else {
      msg = String(detail);
    }
    const entry = `[${new Date().toISOString()}] [pid=${process.pid}] [host=${os.hostname()}] [${kind}] [${formatMemStats()}] ${msg}\n`;
    fs.appendFileSync(path.join(logDir, "server-errors.log"), entry, "utf8");
  } catch {
    // ignore log write failure
  }
}

function logEvent(kind, detail, isError = false) {
  const summary =
    detail instanceof Error ? `${detail.name}: ${detail.message}` : String(detail);
  const line = `[${new Date().toISOString()}] [${kind}] [pid=${process.pid}] [${formatMemStats()}] ${summary}`;
  if (isError) {
    console.error(line);
    if (detail instanceof Error && detail.stack) console.error(detail.stack);
  } else {
    console.log(line);
  }
  appendLifecycleLog(kind, detail);
}

process.on("uncaughtException", (err) => {
  logEvent("uncaughtException", err, true);
});

process.on("unhandledRejection", (reason) => {
  logEvent("unhandledRejection", reason instanceof Error ? reason : String(reason), true);
});

process.on("warning", (warning) => {
  logEvent("processWarning", `${warning.name}: ${warning.message}`, false);
});

process.on("beforeExit", (code) => {
  logEvent("beforeExit", `event loop empty with code=${code}`, false);
});

process.on("exit", (code) => {
  appendLifecycleLog("processExit", `Node process exited with code=${code}`);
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

function applySafePoolParams(urlStr) {
  try {
    const parsed = new URL(urlStr);
    if (process.env.NODE_ENV === "production") {
      if (!parsed.searchParams.has("connection_limit")) {
        parsed.searchParams.set("connection_limit", process.env.DB_CONNECTION_LIMIT || "5");
      }
      if (!parsed.searchParams.has("pool_timeout")) {
        parsed.searchParams.set("pool_timeout", "10");
      }
      if (!parsed.searchParams.has("connect_timeout")) {
        parsed.searchParams.set("connect_timeout", "10");
      }
    }
    return parsed.toString();
  } catch {
    return urlStr;
  }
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
          logEvent("dbProbe", `Normalized MySQL localhost -> 127.0.0.1:${port}`);
        } else {
          const sockets = [
            "/var/lib/mysql/mysql.sock",
            "/var/run/mysqld/mysqld.sock",
            "/tmp/mysql.sock",
          ];
          const foundSocket = sockets.find((s) => fs.existsSync(s));
          if (foundSocket && !parsed.searchParams.get("socket")) {
            parsed.searchParams.set("socket", foundSocket);
            logEvent("dbProbe", `Configured MySQL Unix socket: ${foundSocket}`);
          }
        }
      }
    }
    process.env.DATABASE_URL = applySafePoolParams(parsed.toString());
  } catch {
    // Ignore non-URL formats
  }
}

function runExecFileAsync(file, args, timeoutMs = 45000) {
  return new Promise((resolve, reject) => {
    const child = execFile(
      file,
      args,
      { env: process.env, timeout: timeoutMs, maxBuffer: 2 * 1024 * 1024 },
      (err, stdout, stderr) => {
        if (stdout && stdout.trim()) console.log(stdout.trim());
        if (stderr && stderr.trim()) console.error(stderr.trim());
        if (err) return reject(err);
        resolve();
      }
    );
    child.on("error", reject);
  });
}

let dbBootstrapState = "pending";
let dbBootstrapStarted = false;

// Runs asynchronously AFTER HTTP listen() so container health probes never time out
// and DB/migration issues never crash or block an otherwise healthy web server.
async function bootstrapDatabaseNonFatal() {
  if (dbBootstrapStarted) return;
  dbBootstrapStarted = true;

  if (process.env.NODE_ENV !== "production" || process.env.SKIP_AUTO_MIGRATE === "true") {
    dbBootstrapState = "skipped";
    return;
  }
  if (!process.env.DATABASE_URL) {
    dbBootstrapState = "skipped-no-url";
    return;
  }

  dbBootstrapState = "running";
  let dbReachable = false;
  let needsMigrate = false;
  let userCount = -1;
  let checkClient = null;

  try {
    const { PrismaClient } = require("@prisma/client");
    checkClient = new PrismaClient({
      datasources: { db: { url: process.env.DATABASE_URL } },
    });
    await checkClient.$queryRawUnsafe("SELECT 1");
    dbReachable = true;
    try {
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
    } catch {
      // Database is reachable, but _prisma_migrations or User table does not exist yet
      needsMigrate = true;
    }
  } catch (err) {
    dbReachable = false;
    dbBootstrapState = "unreachable-nonfatal";
    logEvent(
      "dbBootstrapUnreachable",
      `Database unreachable during boot (${err instanceof Error ? err.message : String(err)}); continuing without crashing HTTP server`,
      true
    );
  } finally {
    if (checkClient) {
      await checkClient.$disconnect().catch(() => {});
      checkClient = null;
    }
  }

  if (!dbReachable) return;

  if (needsMigrate) {
    const prismaCli = path.join(__dirname, "node_modules", "prisma", "build", "index.js");
    if (fs.existsSync(prismaCli)) {
      try {
        await runExecFileAsync(process.execPath, [prismaCli, "migrate", "deploy"], 45000);
        logEvent("autoMigrate", "Prisma migrate deploy verified cleanly");
      } catch (err) {
        logEvent("autoMigrateNonFatal", err, true);
        dbBootstrapState = "error-nonfatal";
      }
    }
  }

  if (userCount <= 0) {
    let seedCheckClient = null;
    try {
      const { PrismaClient } = require("@prisma/client");
      seedCheckClient = new PrismaClient({
        datasources: { db: { url: process.env.DATABASE_URL } },
      });
      userCount = await seedCheckClient.user.count();
    } catch (err) {
      logEvent("autoSeedPrecheckNonFatal", err, true);
      dbBootstrapState = "error-nonfatal";
      userCount = -1;
    } finally {
      if (seedCheckClient) {
        await seedCheckClient.$disconnect().catch(() => {});
        seedCheckClient = null;
      }
    }

    if (userCount === 0) {
      const seedFile = path.join(__dirname, "prisma", "seed.ts");
      if (fs.existsSync(seedFile)) {
        try {
          await runExecFileAsync(process.execPath, [seedFile], 45000);
          logEvent("autoSeed", "Initial clinic seed completed cleanly");
        } catch (err) {
          logEvent("autoSeedNonFatal", err, true);
          dbBootstrapState = "error-nonfatal";
        }
      }
    }
  }

  if (dbBootstrapState === "running") {
    dbBootstrapState = "ready";
  }
}

const dev = process.env.NODE_ENV !== "production";
// Never bind/configure Next.js with container IDs from process.env.HOSTNAME
const bindHost = process.env.BIND_HOST || "0.0.0.0";
const port = parseInt(process.env.PORT || "3000", 10);

const app = next({ dev, hostname: bindHost, port });
const handle = app.getRequestHandler();

let serverInstance = null;
let shuttingDown = false;

(async () => {
  logEvent(
    "startup",
    `Booting Fenan Dental Platform (env=${process.env.NODE_ENV || "development"}, container=${os.hostname()}, bind=${bindHost}:${port})`
  );

  await resolveAndProbeDatabaseUrl();
  await app.prepare();

  serverInstance = createServer(async (req, res) => {
    try {
      const parsedUrl = parse(req.url || "/", true);
      if (parsedUrl.pathname === "/healthz" || parsedUrl.pathname === "/livez") {
        const mem = process.memoryUsage();
        res.statusCode = 200;
        res.setHeader("Content-Type", "application/json");
        res.end(
          JSON.stringify({
            ok: true,
            pid: process.pid,
            container: os.hostname(),
            uptimeSec: Math.round(process.uptime()),
            env: process.env.NODE_ENV || "development",
            dbBootstrap: dbBootstrapState,
            memoryMb: {
              rss: Math.round(mem.rss / 1048576),
              heapUsed: Math.round(mem.heapUsed / 1048576),
            },
          })
        );
        return;
      }
      await handle(req, res, parsedUrl);
    } catch (err) {
      logEvent("requestError", err, true);
      if (!res.headersSent) {
        res.statusCode = 500;
        res.setHeader("Content-Type", "text/plain");
        res.end("Internal Server Error");
      }
    }
  });

  serverInstance.once("error", (err) => {
    logEvent("startupError", err, true);
    process.exit(1);
  });

  serverInstance.listen(port, bindHost, () => {
    logEvent(
      "ready",
      `Fenan Dental Platform listening on http://${bindHost}:${port} (container=${os.hostname()})`
    );
    // Non-blocking background schema/seed check after HTTP server is ready
    void bootstrapDatabaseNonFatal();
  });
})().catch((err) => {
  logEvent("prepareError", err, true);
  process.exit(1);
});

async function gracefulShutdown(signal) {
  if (shuttingDown) return;
  shuttingDown = true;
  logEvent("shutdownSignal", `Received ${signal}, shutting down cleanly...`);

  const forceTimer = setTimeout(() => {
    logEvent("shutdownTimeout", `Forced exit after 5s waiting for ${signal}`, true);
    process.exit(0);
  }, 5000);
  forceTimer.unref();

  try {
    if (globalThis.__fenanPrisma && typeof globalThis.__fenanPrisma.$disconnect === "function") {
      await globalThis.__fenanPrisma.$disconnect().catch(() => {});
    }
  } catch {
    // ignore disconnect errors during shutdown
  }

  if (serverInstance) {
    serverInstance.close(() => {
      logEvent("shutdownComplete", `HTTP server closed cleanly after ${signal}`);
      process.exit(0);
    });
  } else {
    process.exit(0);
  }
}

process.on("SIGTERM", () => void gracefulShutdown("SIGTERM"));
process.on("SIGINT", () => void gracefulShutdown("SIGINT"));
process.on("SIGHUP", () => void gracefulShutdown("SIGHUP"));
process.on("SIGQUIT", () => void gracefulShutdown("SIGQUIT"));
