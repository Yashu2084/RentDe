# RENTDE

> **Every property. Every tenant. Every payment. One workspace.**

RENTDE is a complete, production-ready multi-tenant Rental Property Management SaaS platform built for individual landlords and professional property management companies in India (`INR ₹`, `Asia/Kolkata`, `DD/MM/YYYY`).

## Architecture & Tech Stack
- **Frontend**: Next.js 15 App Router, TypeScript, Tailwind CSS, Lucide React, Recharts, React Hook Form + Zod
- **Backend**: Next.js Route Handlers + modular service layer (`src/services/*`) with strict server-side authorization (`requireApiAuth` / `requirePageAuth`) and `Prisma.Decimal` financial arithmetic
- **Database**: PostgreSQL + Prisma ORM (23 relational models, UUID primary keys, composite unique constraints, transaction-wrapped ledgers, audit logs)
- **PDF & Exports**: Server-side PDF receipts & reports (`pdfkit`), Excel (`.xlsx` via `exceljs`), RFC-4180 CSV
- **Authentication**: Secure credential authentication (`bcryptjs` + HTTP-only DB-backed `Session` tokens, email verification & password reset via `VerificationToken`)

## Implemented Modules (Phases 1–10)
1. **Authentication & Multi-Tenant Workspaces** (`/login`, `/register`, `/forgot-password`, `/reset-password`): Automatic workspace creation, organization-level isolation, and future-ready RBAC (`OWNER`, `PROPERTY_MANAGER`, `ACCOUNTANT`, `READ_ONLY`).
2. **Properties & Units** (`/properties`, `/properties/new`, `/properties/[id]`, `/properties/[id]/units`): Multi-property portfolio, unit management, occupancy metrics, shared-occupancy controls, and property-level dashboards.
3. **Tenants & Tenancy Lifecycle** (`/tenants`, `/tenants/new`, `/tenants/[id]`, `/tenancies`, `/tenancies/[id]`): Tenant profiles, historical tenancies, move-in activation, notice tracking, move-out settlement, and security deposit deductions/refunds.
4. **Rent Management Engine & Payments** (`/rent`, `/rent/invoices/[id]`, `/payments`, `/payments/new`, `/payments/[id]`): Idempotent monthly/quarterly/custom invoice generation, proration, partial/multiple/advance payments, FIFO or manual allocations, auditable reversals, and downloadable PDF receipts.
5. **Owner Dashboard & Global Search** (`/dashboard`): 12 real-time database KPIs, Recharts analytics, overdue/due-today/move-in/move-out/agreement-expiry feeds, date/property filters, and global search across properties, units, tenants, receipts, and documents.
6. **Rent Increase & Decrease Module** (`/rent-revisions`): Fixed/percentage revisions, immediate or future-dated effective dates, mid-cycle proration policy, historical invoice preservation, and tenant notification preview.
7. **Notifications & Templates** (`/notifications`): In-app notification centre, editable templates, scheduled dispatch, and strict provider adapters (Resend Email, WhatsApp Business Cloud API, SMS) that never mark unconfigured channels as sent.
8. **Documents, Reports & Daily Jobs** (`/documents`, `/reports`, `/api/jobs/daily`): Private document storage with signed HMAC download links, 12 financial/operational reports with PDF/Excel/CSV export, and idempotent daily automation (`ScheduledJob`) for billing, overdue detection, and 60/30/7-day agreement expiry alerts.
9. **Maintenance, Expenses & Settings** (`/maintenance`, `/expenses`, `/settings`): Maintenance ticketing (`OPEN` → `CLOSED`), property-level expenses & Net Operating Income (NOI), workspace branding, and profile/password management.
10. **QA & Test Suite**: Unit tests, per-module PostgreSQL integration tests, and the full 24-step Definition-of-Done E2E workflow test.

## Local Setup & Commands

1. **Install dependencies**
   ```bash
   npm install
   ```

2. **Environment Configuration**
   Copy `.env.example` to `.env` and configure `DATABASE_URL`, `AUTH_SECRET`, and optional provider keys (`RESEND_API_KEY`, `WHATSAPP_ACCESS_TOKEN`, `WHATSAPP_PHONE_NUMBER_ID`, `CRON_SECRET`).

3. **Database Migrations & Demo Seed**
   - External PostgreSQL:
     ```bash
     npx prisma migrate deploy
     npm run db:seed
     ```
   - Bundled local PostgreSQL (`PGlite`):
     ```bash
     npm run db:local-pg
     ```

4. **Verification Commands**
   ```bash
   npm run typecheck
   npm run lint
   npm test
   npm run build
   npm run dev
   ```
