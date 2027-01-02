# RENTDE — Rental Property Management SaaS

RENTDE is a multi-tenant rental property management SaaS platform built with **HTML5, CSS3, Vanilla ES6+ JavaScript**, **Node.js + Express.js**, and **PostgreSQL via Prisma ORM**.

## Architecture

- **Frontend (`public/`)**: Semantic HTML5 pages, modular CSS3 design tokens (`public/css/`), ES6+ Vanilla JavaScript modules (`public/js/`), Fetch API integration, custom SVG analytics charts (`public/js/charts.js`), and bundled Lucide icons (`public/assets/js/lucide.min.js`).
- **Backend (`server/src/`)**: Express.js REST API, Helmet CSP security headers, HTTP-only signed session cookie authentication, rate limiting, CSRF Origin/Host/Content-Type checks, Prisma transactions, PDFKit receipt/report exports, ExcelJS exports, and daily automation jobs.
- **Database (`prisma/schema.prisma`)**: PostgreSQL schema with 23 models and existing migrations preserved intact.

## Local Development

1. Configure `.env` from `.env.example`.
2. Install dependencies and generate Prisma Client:
   ```bash
   npm install
   npx prisma generate
   ```
3. Run database migrations:
   ```bash
   npm run db:deploy
   ```
4. Optionally seed demo data (`demo@rentde.in` / `Demo@12345`):
   ```bash
   npm run db:seed
   ```
5. Start the Express server:
   ```bash
   npm start
   ```
   Or run with local embedded PGlite PostgreSQL:
   ```bash
   npm run db:local-pg
   ```

## Scripts

- `npm start` — Run production Express server (`node server/src/server.js`)
- `npm run dev` — Run Express server in watch mode (`node --watch server/src/server.js`)
- `npm run start:render` — Deploy Prisma migrations safely (`npx prisma migrate deploy`) and start Express server
- `npm run db:generate` — Generate Prisma Client
- `npm run db:deploy` — Apply pending Prisma migrations safely
- `npm run db:seed` — Idempotent demo data seed (`node prisma/seed.js`)
- `npm run jobs:daily` — Run daily rent invoice, overdue, reminder, and revision jobs
- `npm test` — Run Express + PostgreSQL test suite (`vitest run`)
- `npm run lint` — Run ESLint across server, scripts, and browser JS modules
- `npm run build` — Generate Prisma Client (same as `db:generate`, used by build pipelines)
- `npm run test:watch` — Run the Vitest suite in watch mode while developing
- `npm run db:migrate` — Create and apply a new Prisma migration during development (`prisma migrate dev`)

## Render Deployment

1. Connect the GitHub repository to a **Render Web Service** (or use `render.yaml`).
2. **Build Command**: `npm install && npx prisma generate`
3. **Start Command**: `npm run start:render` (or `npm start` if migrations are run separately)
4. **Health Check Path**: `/api/health`
5. Set environment variables (`DATABASE_URL`, `AUTH_SECRET`, `CRON_SECRET`, `APP_URL`, `NODE_ENV=production`).

## Project Structure

- `public/` — Static frontend: one HTML page per screen (dashboard, properties, tenants, tenancies, rent, payments, expenses, maintenance, reports, settings, and auth pages), with styles in `public/css/` and browser modules in `public/js/`.
- `server/src/` — Express.js API server, authentication, and the daily automation jobs.
- `server/tests/` — Vitest + Supertest test suite for the API.
- `prisma/` — Prisma schema (`schema.prisma`), migrations, and the idempotent demo seed (`seed.js`).
- `api/` — Serverless entry point used by the Vercel deployment (`vercel.json`).
- `scripts/` — Local development helpers, including the embedded PGlite PostgreSQL runner.
- `render.yaml` — Render web-service deployment configuration.

## Verifying a Local Setup

After starting the server, confirm it is healthy before signing in:

1. Open `/api/health` — it should respond successfully once the database connection is up.
2. Open the login page and sign in with the seeded demo account (see Local Development above) if you ran `npm run db:seed`.
3. Run `npm test` and `npm run lint` before pushing changes, so API regressions and style issues are caught locally.
