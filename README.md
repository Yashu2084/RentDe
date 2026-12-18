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

## Render Deployment

1. Connect the GitHub repository to a **Render Web Service** (or use `render.yaml`).
2. **Build Command**: `npm install && npx prisma generate`
3. **Start Command**: `npm run start:render` (or `npm start` if migrations are run separately)
4. **Health Check Path**: `/api/health`
5. Set environment variables (`DATABASE_URL`, `AUTH_SECRET`, `CRON_SECRET`, `APP_URL`, `NODE_ENV=production`).
