# Fenan Dental Clinic — Engineering Audit, Security & Readiness Report

## 1. Engineering Audit Report
An inspection of all API routes, Prisma schema, auth helpers, clinical workflows, and UI pages identified the following defects, which were remediated during this audit:
- **Billing Transaction & Validation Gaps (`src/app/api/app/billing/route.ts`):** Invoice read/update and receipt/invoice number generation previously occurred outside `prisma.$transaction`, risking lost updates under concurrency and sequence collisions. Overpayments, over-refunds, negative discounts, and void-invoice transactions were not blocked. **Fixed:** Moved invoice lookup + payment creation + balance update inside `prisma.$transaction`, switched to collision-free random hex invoice/receipt numbers, and enforced strict amount/balance/refund bounds.
- **Appointment Reschedule Overlap (`src/app/api/app/appointments/[id]/route.ts`):** `POST` checked dentist/chair overlaps, but `PATCH` did not. **Fixed:** Added dentist/chair overlap conflict checks (`409`) and `scheduledEnd > scheduledStart` validation on `PATCH`.
- **Private Clinical File Storage (`src/app/api/app/documents/`):** `PatientDocument` previously lacked binary upload/private serving. **Fixed:** Added `multipart/form-data` upload (JPEG/PNG/WebP/PDF, max 10 MB) stored outside `public/` in `storage/clinical-files/` and served exclusively via RBAC-checked `/api/app/documents/[id]/file`.
- **Server-Side Page RBAC (`reports/page.tsx`, `odontogram/page.tsx`):** Added `requirePermission(...)` checks directly inside Server Component pages.

---

## 2. Security Findings Ranked by Severity
| Severity | Finding | Status |
| :--- | :--- | :--- |
| **CRITICAL** | Compromised uniform demo password (`Fenan@2026!`) on seeded accounts | **Fixed** — All 7 accounts rotated to unique random passwords with `mustChangePassword: true`; `seed.ts` updated. |
| **CRITICAL** | Hardcoded fallback `SESSION_SECRET` in production | **Fixed** — `getSecret()` now throws in `NODE_ENV=production` if `SESSION_SECRET` is missing or `< 32` chars. |
| **HIGH** | Missing login brute-force rate limiting & password rotation API | **Fixed** — Added 5-attempt / 15-min sliding-window rate limiter (`429`) + `POST /api/auth/password`. |
| **HIGH** | Missing CSRF Origin validation on mutating API routes | **Fixed** — Added `assertSameOrigin(req)` (`403` on cross-origin) across auth, billing, appointments, documents, and staff routes. |
| **HIGH** | Unprotected/static clinical document URLs | **Fixed** — Private `storage/clinical-files/` + authenticated `/api/app/documents/[id]/file` with path-traversal guard. |
| **MEDIUM** | Self-deactivation / weak password creation in Staff API | **Fixed** — Enforced 10+ char mixed complexity and blocked self-demotion/deactivation. |
| **MEDIUM (Remaining)** | In-memory rate limiter resets on process restart / multi-instance scaling | **Open Blocker for Multi-Instance Prod** — Move rate limiter to Redis or PostgreSQL before horizontal scaling. |

---

## 3. Functional & End-to-End Test Results
Executed against the production build (`npm run start -p 3099`):
- **Public & SEO Routes:** 18 routes (`/`, `/about`, `/services`, all 6 `/services/[slug]`, `/smile-gallery`, `/patient-guide`, `/journal`, `/journal/daily-oral-hygiene-guide`, `/contact`, `/book`, `/privacy`, `/sitemap.xml`, `/robots.txt`) returned `200 OK`; `/dentists` returned `404` (removed per prior instruction).
- **Security Controls:** Compromised password rejected (`401`), 6th failed login rate-limited (`429`), cross-origin `POST` blocked (`403`), Receptionist blocked from prescriptions, CSV export, staff management, and refunds (`403`).
- **Clinical & Financial Journey:** Patient registration (`201`) → appointment creation (`201`) → `POST` & `PATCH` overlap conflict (`409`) → check-in/in-chair/completed (`200`) → cancellation (`200`) → clinical exam draft → finalize (`200`) → overwrite blocked (`409`) → formal amendment (`201`) → FDI odontogram (`201`/`200`) → treatment plan consent & invoice generation → partial (`5,000 ETB` Telebirr) & final (`10,000 ETB` Cash) payments → overpayment blocked (`400`) → authorized refund (`2,000 ETB`) → over-refund blocked (`400`).

---

## 4. Database Migration Plan
See [POSTGRESQL_MIGRATION_PLAN.md](file:///c:/dev/fenandentalsystem/docs/POSTGRESQL_MIGRATION_PLAN.md) for full PostgreSQL 16+ migration, `DECIMAL(12,2)` currency conversion, SQL `CHECK` constraints, and encrypted `pg_dump` backup/restore procedures.

---

## 5. Website Completion Report
- **Implemented:** Homepage (`/`), About (`/about`), Services index & all 6 individual treatment pages (`/services/[slug]`), Video Gallery (`/smile-gallery` using 8 local `.mp4` clinic videos), Patient Guide (`/patient-guide`), Journal (`/journal` + 6 detailed articles at `/journal/[slug]`), Contact (`/contact` with exact Google Maps pin `8.9908798,38.8282537`), Appointment Request (`/book`), Privacy Policy (`/privacy`), English/Amharic/Afaan Oromoo localization, responsive mobile drawer, `sitemap.xml`, `robots.txt`, and `Dentist` JSON-LD.
- **Intentionally Removed:** `/dentists` page (removed per prior user instruction; Dr. Natinael Emito is featured on `/` and `/about`).

---

## 6. Remaining Production Blockers
1. Provision managed **PostgreSQL** and run the `DECIMAL(12,2)` + `CHECK` constraint migration (SQLite is for local single-node use only).
2. Set a production `SESSION_SECRET` (>= 32 random chars) and configure **HTTPS/TLS** on `fenandentalclinic.com`.
3. Issue individual initial passwords to real clinic staff via CLI/admin onboarding (`mustChangePassword: true` is enforced).
4. Replace in-memory login rate limiting with Redis/DB-backed rate limiting if deploying multiple server instances.
5. Configure automated off-site encrypted database & `storage/clinical-files/` backups.
6. Confirm remaining clinic business details (exact operating hours, official ETB price list, associate staff roster).

