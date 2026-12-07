# Fenan Dental Clinic — Security, RBAC & Data Protection Architecture

## 1. Alignment with Ethiopia Personal Data Protection Proclamation No. 1321/2024
Health and clinical dental records are treated as sensitive personal data:
- **Purpose Limitation**: Public website forms (`/book`, `/contact`) collect only minimum contact/request fields needed to coordinate appointments.
- **Logical Separation**: The public website (`/`, `/services`, `/book`, etc.) never queries or exposes clinical records, patient lists, or financial data. `robots.ts` explicitly disallows `/app/` and `/api/`.
- **No Sensitive Browser Storage**: Clinical records, patient identifiers, and tokens are never stored in `localStorage` or `sessionStorage`.

## 2. Authentication & Session Security
- **Password Hashing**: `crypto.scryptSync` with per-user 16-byte random salt and `crypto.timingSafeEqual` verification.
- **Session Cookies**: `fenan_session` HTTP-only, `SameSite=Lax`, HMAC-SHA256 signed payload with 12-hour expiration (`secure: true` in production).

## 3. Role-Based Access Control (RBAC)
Enforced server-side via `requirePermission(...)` on every `/api/app/*` route and `getSessionUser()` in `/app/(protected)/layout.tsx`:
- `SUPER_ADMIN` / `CLINIC_MANAGER`: Full operational oversight, settings, audit logs, staff management.
- `DENTIST`: Patients, appointments, odontogram, periodontal charting, clinical visits (draft & finalize), prescriptions, treatment plans, lab cases.
- `DENTAL_ASSISTANT`: View patients/appointments/clinical charts, attach imaging/documents, manage lab cases.
- `RECEPTIONIST`: Reception desk, patient registration, appointments, billing/payments (restricted from clinical visit authoring, prescriptions, and clinical record finalization).
- `ACCOUNTANT`: Billing, ETB payments, discounts/refunds, financial reports (restricted from clinical record editing).
- `INVENTORY_MANAGER`: Inventory, stock movements, and reports.

## 4. Audit Trail & Clinical Record Immutability
- All logins, patient creations/updates, appointment changes, odontogram entries, clinical finalizations, prescriptions, invoices, payments, inventory movements, and settings changes are recorded in `AuditEvent`.
- Finalized `ClinicalVisit` records (`status = FINALIZED`) reject `PATCH` overwrites (`409 Conflict`); corrections must create an amendment record (`amendmentOfId`) to preserve clinical history.

