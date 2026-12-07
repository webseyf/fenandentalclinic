# Fenan Dental Clinic — Fast cPanel Deployment Guide

This guide deploys both the public website and the `/app` clinic management platform on cPanel using **Setup Node.js App** (Phusion Passenger).

---

## Prerequisites on Your cPanel Hosting

1. **Setup Node.js App** (CloudLinux Node.js Selector) available in cPanel.
2. **Node.js 20.x or 22.x** selectable in **Node.js version**.
3. **SSL Certificate (HTTPS)** enabled via **AutoSSL / Let's Encrypt** for `fenandentalclinic.com`.
   - *Important:* Session cookies use the `Secure` flag over HTTPS; always access the live site over `https://`.

---

## Step 1: Prepare the Files Locally

On your local machine (`c:\dev\fenandentalsystem`), run a fresh production build:

```powershell
npm run build
```

Create a clean `.zip` archive of your project **excluding**:
- `node_modules/` (must be installed on cPanel Linux, never uploaded from Windows)
- `.git/`
- `.env` (set environment variables directly inside cPanel UI instead)

> **Tip:** Include `.next/` in the `.zip` if your cPanel shared plan has limited RAM (so cPanel doesn't run out of memory during `next build`). Include `prisma/dev.db` if launching immediately with SQLite, or omit it if connecting to PostgreSQL.

---

## Step 2: Upload & Extract on cPanel

1. Open **cPanel → File Manager**.
2. Create an application folder **outside** `public_html`, e.g. `/home/<cpanel-user>/fenandentalsystem`.
   - *Security note:* Keeping the app outside `public_html` ensures `prisma/dev.db` and `storage/clinical-files/` are never publicly downloadable.
3. Upload your `.zip` into `/home/<cpanel-user>/fenandentalsystem` and click **Extract**.

---

## Step 3: Create the Node.js App in cPanel

1. Open **cPanel → Setup Node.js App → Create Application**.
2. Fill in:
   - **Node.js version:** `20.x` (or `22.x`)
   - **Application mode:** `Production`
   - **Application root:** `fenandentalsystem`
   - **Application URL:** `fenandentalclinic.com` (leave URI blank for root `/`)
   - **Application startup file:** `server.js`
3. Under **Environment variables**, add:
   - `NODE_ENV` = `production`
   - `SESSION_SECRET` = *(a fresh 64-character random hex string — generate with `node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"`, do not reuse your local secret)*
   - `DATABASE_URL` = `file:./dev.db` *(for quick SQLite launch)* **or** your PostgreSQL URL *(recommended; see [POSTGRESQL_MIGRATION_PLAN.md](./POSTGRESQL_MIGRATION_PLAN.md))*
   - `NEXT_IMAGE_UNOPTIMIZED` = `true` *(prevents sharp/memory issues on shared cPanel)*
4. Click **Create**.

---

## Step 4: Install Dependencies & Generate Prisma Client

1. On the same **Setup Node.js App** page, click **Run NPM Install**.
2. Open **cPanel → Terminal** (or SSH), activate the Node.js virtual environment shown at the top of the cPanel Node.js App page (e.g. `source /home/<user>/nodevenv/fenandentalsystem/20/bin/activate && cd /home/<user>/fenandentalsystem`), and run:

```bash
npx prisma generate
```

- If you did **not** upload `.next/` from local, also run:
```bash
npm run build
```
- If using a fresh database, push schema and seed:
```bash
npx prisma db push
```

---

## Step 5: Start & Verify

1. Go back to **Setup Node.js App** and click **Restart**.
2. Visit:
   - `https://fenandentalclinic.com/` (Public website)
   - `https://fenandentalclinic.com/app/login` (Staff portal)
3. Verify `storage/clinical-files/` exists and is writable by the Node.js user (`mkdir -p storage/clinical-files`).

---

## Troubleshooting cPanel Issues

- **503 / Passenger error:** Check `/home/<user>/fenandentalsystem/stderr.log` or cPanel **Errors** log. Most common cause is forgetting `npx prisma generate` on Linux or missing `SESSION_SECRET` (must be ≥ 32 chars in production).
- **Out of memory during `npm run build` on cPanel:** Run `npm run build` on your local PC and upload the `.next/` folder to cPanel, then restart the app.
- **SQLite `readonly` error:** Ensure `prisma/` and `prisma/dev.db` have write permissions (`chmod 755 prisma && chmod 644 prisma/dev.db`) and are owned by your cPanel user.

