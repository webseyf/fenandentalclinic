# Fenan Dental Clinic — PostgreSQL Migration & Database Readiness Plan

## 1. Why SQLite Is Not Sufficient for Multi-User Clinic Production
While SQLite (`prisma/dev.db`) works well for single-node local development and testing, a live multi-chair dental clinic with concurrent receptionists, dentists, and accountants requires PostgreSQL for:
- **Concurrent Write Transactions:** SQLite uses database-level write locks; PostgreSQL supports MVCC row-level locking for simultaneous check-ins, odontogram updates, and ETB payments.
- **Strict Type & Constraint Enforcement:** PostgreSQL enforces native `DECIMAL(12,2)` for ETB currency (avoiding IEEE-754 float rounding), `CHECK` constraints (`amount_etb > 0`, `balance_etb >= 0`), and `SERIALIZABLE` / `REPEATABLE READ` isolation for financial ledgers.
- **Point-in-Time Recovery (PITR) & WAL Archiving:** Essential for Ethiopia Proclamation No. 1321/2024 health data resilience.

## 2. Migration Steps (SQLite → PostgreSQL)
1. **Provision PostgreSQL 16+:** Managed PostgreSQL (e.g., Neon, Supabase, RDS, or on-premise Ubuntu PostgreSQL with TLS `sslmode=require`).
2. **Update `prisma/schema.prisma`:**
   - Change `datasource db { provider = "postgresql" url = env("DATABASE_URL") }`.
   - Convert `Float` financial fields (`subtotalEtb`, `discountEtb`, `totalEtb`, `paidEtb`, `balanceEtb`, `amountEtb`, `unitPrice`, `lineTotal`, `estimatedCostEtb`, `defaultPriceEtb`, `unitCostEtb`, `costEtb`) to `Decimal @db.Decimal(12, 2)`.
   - Convert `String` enums (`role`, `status`, `category`, `method`) to native PostgreSQL `enum` types.
3. **Generate Initial Production Migration:**
   ```bash
   npx prisma migrate dev --name init_postgresql
   ```
4. **Add SQL-Level Integrity Constraints (via custom migration SQL):**
   - `ALTER TABLE "Invoice" ADD CONSTRAINT chk_invoice_balance CHECK ("balanceEtb" >= 0);`
   - `ALTER TABLE "Payment" ADD CONSTRAINT chk_payment_positive CHECK ("amountEtb" > 0);`
   - `ALTER TABLE "Appointment" ADD CONSTRAINT chk_appt_range CHECK ("scheduledEnd" > "scheduledStart");`
5. **Data Transfer (if migrating existing records):**
   - Export non-demo clinic settings, service catalogue, and verified records using a Prisma migration script (`scripts/export-to-pg.ts`) and verify row counts + foreign key integrity.
6. **Backup & Restoration Drill:**
   - Daily automated `pg_dump -Fc -Z9` encrypted with clinic KMS/GPG key.
   - Monthly restore test into a staging database verifying patient records, odontogram JSON/rows, and ETB invoice balances match `0.00` discrepancy.

