# Fenan Dental Clinic — cPanel MySQL Production Deployment Guide

This guide deploys both the public website and the `/app` clinic management platform on cPanel using **Setup Node.js App** (Phusion Passenger) and **cPanel MySQL** (MySQL 8.0+ or MariaDB 10.4+).

---

## 1. Create the MySQL Database in cPanel

1. Open **cPanel → Databases → MySQL® Databases** (or **Manage My Databases**).
2. Under **Create New Database**, create a database (e.g. `cpaneluser_fenan_dental`).
3. Under **MySQL Users → Add New User**, create a dedicated database user with a strong random password (never `root`).
4. Under **Add User to Database**, assign the user to the new database with **ALL PRIVILEGES**.
5. Construct your connection string:
   ```text
   mysql://cpaneluser_dbuser:STRONG_DB_PASSWORD@localhost:3306/cpaneluser_fenan_dental
   ```
   *(If the password contains special characters like `@`, `#`, `/`, `%`, URL-encode them first.)*

> **Linux Case Sensitivity Note:** All Prisma migrations (`0001_init_mysql`, `0002_comprehensive_upgrade`) use PascalCase table names matching `prisma/schema.prisma` (`User`, `Patient`, `Invoice`, `LabCase`, etc.), ensuring full compatibility on Linux cPanel servers (`lower_case_table_names=0`).

---

## 2. Configure the Node.js App in cPanel

1. Deploy the project files (via Git or `.zip`) **outside** `public_html`, e.g. `/home/<cpanel-user>/fenandentalsystem`.
   - Do **not** upload `node_modules/` or a local `.env` containing dev credentials.
2. Open **cPanel → Setup Node.js App → Create Application**:
   - **Node.js version:** `20.x`, `22.x`, or `24.x` (`22.x`+ runs `prisma/seed.ts` directly with `node`).
   - **Application mode:** `Production`
   - **Application root:** `fenandentalsystem`
   - **Application URL:** `fenandentalclinic.com` (enable **AutoSSL / Let's Encrypt** HTTPS)
   - **Application startup file:** `server.js`
3. Under **Environment variables**, add:
   - `NODE_ENV` = `production`
   - `DATABASE_URL` = `mysql://cpaneluser_dbuser:STRONG_DB_PASSWORD@localhost:3306/cpaneluser_fenan_dental`
   - `SESSION_SECRET` = *(a fresh 64-character hex secret from `node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"`) *
   - `NEXT_IMAGE_UNOPTIMIZED` = `true`
   - `NEXT_PUBLIC_APP_URL` = `https://fenandentalclinic.com`
   - Optional Google Drive Backup OAuth2 variables:
     - `GOOGLE_CLIENT_ID` = *(from Google Cloud Console → OAuth 2.0 Client)*
     - `GOOGLE_CLIENT_SECRET` = *(from Google Cloud Console)*
     - `GOOGLE_REDIRECT_URI` = `https://fenandentalclinic.com/api/app/backups/gdrive/callback`
4. Click **Create** (or **Save**), then click **Run NPM Install** (runs `prisma generate` automatically via `postinstall`).

---

## 3. Run Production Migrations, Seed & Build

Open **cPanel → Terminal**, activate the Node.js virtual environment printed at the top of **Setup Node.js App**, and run:

```bash
cd /home/<cpanel-user>/fenandentalsystem
npx prisma generate
npx prisma migrate deploy
npm run build
```

Ensure persistent storage directories exist and are writable by your cPanel user (`server.js` also guarantees them on startup):
```bash
mkdir -p storage/clinical-files storage/expenses storage/lab-files storage/clinic-assets storage/backups storage/logs
chmod 750 storage storage/*
```

> **Important:** Always use `npx prisma migrate deploy` in production. Never run `prisma migrate dev` against a live clinic database.

### Seeding a Fresh Database
- Run:
  ```bash
  node prisma/seed.ts
  ```
  (On Node 20.x where native TS stripping is unavailable, run `npx prisma db seed` or compile/run with `npx tsx prisma/seed.ts`.)
- Record the seeded credentials printed or reset initial staff passwords immediately from `/app/staff` or `/app/profile`.

Then return to **Setup Node.js App** and click **Restart**.

---

## 4. Storage Directories & File Uploads

All clinic-managed files are stored outside `public/` to prevent unauthenticated direct URL access:
- `storage/clinical-files/` — Patient clinical documents, radiographs, and PDFs (served via `/api/app/documents/[id]/file`)
- `storage/expenses/` — Expense receipt attachments (served via `/api/app/expenses/[id]/file`)
- `storage/lab-files/` — Dental lab case scans & before/after images (served via `/api/app/laboratory/attachments/[id]`)
- `storage/clinic-assets/` — Uploaded clinic logo (served via `/api/public/clinic-logo`)
- `storage/backups/` — Full system `.zip` archives (database JSON snapshot + all storage directories)
- `storage/logs/` — Application error & crash logs (`server-errors.log`)

---

## 5. Google Drive Backup Integration (Optional)

1. In [Google Cloud Console](https://console.cloud.google.com/), enable **Google Drive API**.
2. Configure OAuth Consent Screen and create a **Web Application** OAuth 2.0 Client ID.
3. Add the Authorized Redirect URI: `https://<your-domain>/api/app/backups/gdrive/callback`.
4. Add `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET`, and `GOOGLE_REDIRECT_URI` to cPanel Node.js Environment Variables and restart the app.
5. Sign in to `/app/backups` as an Administrator and click **Connect Google Drive**. Refresh and access tokens are stored encrypted (AES-256-GCM using a key derived from `SESSION_SECRET`) in the `GoogleDriveConfig` table.

---

## 6. Full System Backup & Restoration

- **Built-in Full System Backup (`/app/backups`):** Generates a `.zip` archive containing a complete transactional JSON database dump (all tables) plus all uploaded files in `storage/`, with optional automated Google Drive upload. Restoration creates an automatic pre-restore safety backup before restoring both database records and files.
- **External cPanel Cron Backup (Recommended Defense-in-Depth):**
  ```bash
  mysqldump --single-transaction --routines --triggers -u cpaneluser_dbuser -p'STRONG_DB_PASSWORD' cpaneluser_fenan_dental | gzip > /home/<cpanel-user>/backups/fenan_dental_$(date +\%F).sql.gz
  ```

---

## 7. Health Checks & Troubleshooting ("Temporarily Unavailable")

If cPanel Passenger returns **"This application is temporarily unavailable"**:

1. **Check health endpoints:**
   - Process liveness: `GET /healthz` (handled directly in `server.js` before Next.js; returns `200 OK`)
   - Full application & DB readiness: `GET /api/health` (returns Next.js + Prisma MySQL latency & version)
2. **Inspect error logs:**
   - Application uncaught exceptions / startup errors: `storage/logs/server-errors.log`
   - cPanel Passenger stderr log: `stderr.log` inside the application root or cPanel **Metrics → Errors**
3. **Common causes & built-in safeguards:**
   - **Connection pool exhaustion (`max_user_connections`):** `src/lib/prisma.ts` caches the single `PrismaClient` instance across all requests in production (`globalForPrisma`) to avoid exhausting shared cPanel MySQL connection limits.
   - **Image optimization OOM crash:** Keep `NEXT_IMAGE_UNOPTIMIZED="true"` on shared cPanel plans with strict CloudLinux LVE memory limits.
   - **Missing `.next` build:** Ensure `npm run build` completed cleanly before restarting in Setup Node.js App.
   - **Graceful shutdown:** `server.js` handles `SIGTERM` and `SIGINT` so Passenger restarts cleanly close HTTP and Prisma connections.
