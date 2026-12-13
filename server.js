/* eslint-disable @typescript-eslint/no-require-imports */
const fs = require("fs");
const path = require("path");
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

const dev = process.env.NODE_ENV !== "production";
const hostname = process.env.HOSTNAME || "0.0.0.0";
const port = parseInt(process.env.PORT || "3000", 10);

const app = next({ dev, hostname, port });
const handle = app.getRequestHandler();

let serverInstance = null;

app
  .prepare()
  .then(() => {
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
      console.log(`> Fenan Dental Platform ready on http://${hostname}:${port} (${process.env.NODE_ENV || "development"})`);
    });
  })
  .catch((err) => {
    console.error("Next.js prepare failed:", err);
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
