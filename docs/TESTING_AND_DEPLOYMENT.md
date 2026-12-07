# Fenan Dental Clinic — Testing & Deployment Guide

## 1. Local Development Setup
```bash
npm install
npx prisma db push
node prisma/seed.ts
npm run dev
```
- Public Website: `http://localhost:3000`
- Staff Management Portal: `http://localhost:3000/app/login`

## 2. Production Deployment (PostgreSQL + HTTPS)
1. Provision a managed PostgreSQL database (e.g. Neon, Supabase, or self-hosted PostgreSQL) and set `DATABASE_URL`.
2. Update `prisma/schema.prisma` datasource `provider = "postgresql"` and run `npx prisma migrate deploy`.
3. Set a strong `SESSION_SECRET` (minimum 32 random bytes) in environment variables.
4. Deploy to Vercel, Railway, Render, or a Docker container behind HTTPS (TLS).
5. Point `fenandentalclinic.com` DNS A/CNAME records to the production host.
6. Configure automated daily encrypted database backups (`pg_dump` with retention) and verify restore drills monthly.
7. Change all seeded demo staff passwords immediately before clinical go-live.

