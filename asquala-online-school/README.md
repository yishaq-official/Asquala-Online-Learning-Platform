# Asquala — Online Learning Platform

Portfolio-grade full-stack **Next.js 16 (App Router)** LMS with Student, Instructor, and Admin Governance portals, backed by **PostgreSQL** (Docker locally, **Supabase** in production), **Drizzle ORM**, **`better-auth`**, and privacy-enhanced **YouTube video embeds** (`youtube-nocookie.com`).

## Local Setup

1. Install dependencies:
   ```bash
   cd asquala-online-school
   npm install
   ```
2. Copy `.env.example` to `.env` and fill in your PostgreSQL connection string and `BETTER_AUTH_SECRET`.
3. Apply versioned migrations:
   ```bash
   npm run db:migrate
   ```
4. Seed demo data (admin, instructor, student, categories, YouTube courses, quizzes, payout request, and SHA-256 hash-chained audit log):
   ```bash
   ADMIN_EMAIL='yishaq@asquala.com' ADMIN_PASSWORD='<your-password>' npm run db:seed
   ```
   Optional: pass `DEMO_PASSWORD='<password>'` to set a separate password for `instructor@asquala.com` and `student@asquala.com`.
5. Run the development server:
   ```bash
   npm run dev
   ```

## Scripts

- `npm run dev` — start Next.js dev server
- `npm run build` — production build
- `npm run lint` — ESLint
- `npm test` — unit tests (`node:test`) covering YouTube URL validation, safe redirects, and server-side quiz grading
- `npm run db:generate` — generate a new Drizzle SQL migration
- `npm run db:migrate` — apply pending migrations
- `npm run db:seed` — idempotent portfolio seed

## Vercel + Supabase Deployment

Vercel hosts the entire full-stack Next.js app (UI, Server Components, Server Actions, and `/api/auth/[...all]`).

Configure these environment variables in Vercel:
- `DATABASE_URL` — Supabase pooled Postgres URL (`?sslmode=require`)
- `DB_PREPARE` — `false` when using Supabase Transaction Pooler (port `6543`)
- `DB_POOL_MAX` — `5` (or lower for serverless)
- `BETTER_AUTH_SECRET` — strong random secret (`openssl rand -base64 32`)
- `BETTER_AUTH_URL` — your Vercel production URL
- `NEXT_PUBLIC_APP_URL` — your Vercel production URL

> **Note**: Payments and payouts are simulated in Postgres (`demo_paid` / settlement reference IDs) for portfolio demonstration, and forgot-password links log to the server console until an email provider is configured.
