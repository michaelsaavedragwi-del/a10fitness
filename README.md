# A10 Fitness and Performance

A force-plate and performance dashboard for A10's strength staff. It pulls test
data from Hawkin Dynamics, tracks every athlete's progress over time, and
compares each athlete's measured performance against what their force-plate
output predicts.

> **Taking this over?** Start with [HANDOFF.md](./HANDOFF.md) — it covers
> account ownership, the day-one security checklist, and day-to-day operation.
> This file is the technical reference.

## What it does

- **Roster** — every athlete with sport, sex, age and age group, current-best
  force-plate metrics, predicted value and gap. Filter by sport, sex, age
  group, status; sort by power, performance or gap.
- **Athlete profile** — peak-power trend, current-best metrics, L/R asymmetry,
  movement mechanics (landing, phase/velocity), **Tru Strength** shoulder
  rotation strength (grouped by side and direction, with trends), and the full
  test history.
- **Analysis** — power vs. velocity quadrant chart and leaderboards, filterable
  by sex and age group; biggest movers.
- **Reports** — a per-athlete progress report (on screen, printable, and as a
  server-rendered PDF) with a review-cadence tracker.
- **Sync** — preview, import and dismiss new Hawkin tests (force-plate and Tru
  Strength) with one click; also runs automatically every night.
- **Staff** (owners) — add, edit, reset and remove logins. **Account** (everyone)
  — change your own password.

## Stack

Next.js 16 (App Router, Turbopack) · TypeScript · Prisma 6 + PostgreSQL (Neon)
· NextAuth v5 (credentials, JWT sessions) · Vercel (hosting + cron) ·
Puppeteer for PDFs.

> **Heads-up for contributors and AI assistants:** this Next.js version has
> breaking changes from older releases (for example the error boundary prop is
> `retry`, not `reset`, and `middleware` is now `proxy`). `AGENTS.md` points at
> the version-matched docs in `node_modules/next/dist/docs/` — read the relevant
> page before changing framework-level code.

## Local setup

1. `npm install`
2. Copy `.env.example` to `.env` and fill it in (table below).
3. `npm run db:push` — create the tables.
4. Create the first owner login:
   ```
   SEED_OWNER_EMAIL=you@example.com SEED_OWNER_NAME="Your Name" SEED_OWNER_PASSWORD=pick-a-temp-password npm run db:seed
   ```
   You'll be forced to choose a new password at first sign-in. After that, add
   everyone else from the in-app **Staff** page.
5. `npm run dev` → http://localhost:3000

### Environment variables

| Variable | Required | Purpose |
| --- | --- | --- |
| `DATABASE_URL` | yes | Postgres connection string. Use the **pooled** connection on Vercel. |
| `DIRECT_URL` | yes | Direct (unpooled) connection, used by `prisma db push`. |
| `AUTH_SECRET` | yes | Signs session cookies. Any random 32+ byte string (`npx auth secret`). Changing it signs everyone out. |
| `CRON_SECRET` | yes (prod) | Vercel Cron sends it as `Authorization: Bearer …` to the nightly sync route. Random string. |
| `HAWKIN_API_KEY` | for sync | Hawkin refresh token. Created in Hawkin under Settings → Integrations (org admin only); shown once. |
| `HAWKIN_REGION` | for sync | `Americas` (default), `Europe`, or `Asia/Pacific`. |
| `HAWKIN_API_URL`, `HAWKIN_TOKEN_URL` | optional | Override the Hawkin endpoints if your account uses a custom org slug. |
| `CLUB_TIMEZONE` | optional | IANA timezone (default `America/New_York`). Drives "Today/Yesterday" labels, day grouping and every displayed date. |

## Roles and security

- **owner** — full access: add/edit/archive/delete athletes and tests, run
  syncs, manage staff logins.
- **coach** — read-only everywhere.

Every write path re-checks the role **server-side** (`requireOwner()` in
`src/lib/auth-helpers.ts`); hiding a button is never the only protection. That
helper also checks the database on each request, so removing or demoting
someone, or an owner resetting their password, takes effect immediately rather
than when their 30-day session cookie would have expired.

Passwords are bcrypt-hashed (cost 12). A login created or reset by an owner
carries a temporary password that must be replaced at first sign-in.

## Data model (`prisma/schema.prisma`)

| Model | What it holds |
| --- | --- |
| `Athlete` | Profile (name, sport, sex, birth year), current-best force-plate metrics (PRs), manual performance value, archive flag. Age and age group are **computed on read**, never stored. |
| `TestEntry` | One force-plate or performance test: core metrics plus the movement-mechanics extras. `externalTestId` dedupes Hawkin imports. |
| `TruStrengthTest` | One Tru Strength shoulder test (side, direction, mode, 9 metrics). Deliberately separate from `TestEntry`. |
| `User` | Staff login. `tokenVersion` is bumped to sign someone out everywhere. |
| `SyncState` | Last-run bookkeeping for the nightly sync (`main` = force-plate, `tru-strength`). |
| `DismissedTest` | Hawkin tests staff chose not to import, so they don't keep resurfacing. |

**Sport** is one of Baseball, Softball, Soccer, Volleyball, Football,
Basketball (`src/lib/sports.ts`). **Age groups** (`src/lib/ageGroup.ts`):
14 and under = Youth, 15–18 = High School, 19+ = College/Pro.

## The prediction model — `src/lib/prediction.ts`

Takes raw per-athlete metrics, returns predicted value, gap and status. It
never stores its output; everything is recomputed on read.

1. Fit three simple regressions (peak power, peak power/BM, concentric impulse
   → performance) over athletes who have both power and performance data, and
   average them.
2. Hold genuine statistical outliers out of the fit (modified z-score > 3.5, at
   most ~10%, never shrinking the fit below 8 athletes). They're still scored
   and displayed.
3. Re-center each athlete against their closest peers so a systematic group
   difference doesn't read as one group "underperforming": same sex **and** age
   group, else same sex, else same age group, else everyone (a pool needs ≥ 2
   peers; the athlete is excluded from their own pool).
4. Gap = measured − predicted: ≤ −3 **High Priority**, ≤ −2 **Moderate**, ≥ +3
   **Overperforming**, otherwise **On Track**. Athletes missing data show
   "Awaiting …" instead of a misleading zero.

Performance (`mph`) is **always entered by hand** — Hawkin never supplies it.
The model has hand-verified tests (`npm test`); if you change it, extend them.

## Hawkin sync — `src/lib/hawkin/`

- `client.ts` — auth (refresh token → short-lived access token) and requests.
- `mapping.ts` — Hawkin's raw metric keys (`"Peak Force(N)"` style) → our fields.
  Hawkin test types are matched by stable canonical id.
- `sync.ts` — countermovement-jump (force-plate) pipeline.
- `truStrengthSync.ts` — Tru Strength pipeline (a parallel module, so the two
  can't break each other).

Both follow the same flow: fetch recent tests → match to roster athletes by
normalized name → skip anything already imported or dismissed → import. Names
with no roster match are listed on the Sync page for a one-click **Create &
Import** (new athletes start with sport unassigned) or **Dismiss**.

The nightly job is `GET /api/cron/hawkin-sync` (scheduled in `vercel.json`),
authenticated by `CRON_SECRET`. It looks back 30 days and runs both pipelines
independently. To trigger it by hand:
`curl -H "Authorization: Bearer $CRON_SECRET" https://<your-site>/api/cron/hawkin-sync`.

## PDF progress reports

`GET /athletes/[id]/report/pdf` renders the report page through headless Chrome
sized to the content. Locally it uses full `puppeteer`; on Vercel
(`process.env.VERCEL`) it switches to `puppeteer-core` + `@sparticuz/chromium`.
On Vercel's Hobby plan functions are capped at 10 s — if the PDF route times
out, raise `maxDuration` or upgrade the plan.

## Features that are built but switched off

These were hidden at the owner's request, not removed. Data and code remain.

- **Movement Profile (ISA)** and **Range of Motion** — components
  `IsaProfile.tsx` / `AnatomyPanel.tsx`, helpers in `src/lib/rom.ts`, columns
  `Athlete.isa` / `Athlete.rom`. To bring them back: render the components on
  the profile/report pages, restore the two fields in the athlete edit form, and
  have `updateAthlete()` (`src/lib/actions/athletes.ts`) read and write them
  again. (Until then it deliberately leaves the stored values untouched.)
- **Actual / Predicted / Gap panel** on the profile — `PredictionPanel.tsx`
  exists and is unused; add it back to `src/app/athletes/[id]/page.tsx`. The
  same numbers still appear on the Roster page.

## Scripts

| Command | What it does |
| --- | --- |
| `npm run dev` | Dev server |
| `npm run build` / `npm start` | Production build / run |
| `npm test` | Unit tests (prediction model, staff rules) |
| `npm run lint` | ESLint |
| `npm run db:push` | Apply `schema.prisma` to the database |
| `npm run db:seed` | Create the first owner login |

## Where things live

```
src/app/            pages and API routes (roster, athletes, analysis, reports, sync, staff, account, cron)
src/components/     UI pieces (dashboard/, athlete/, sync/)
src/lib/prediction.ts        the model                 src/lib/roster.ts   data access + computed roster
src/lib/hawkin/              Hawkin sync               src/lib/actions/    server actions (all writes)
src/lib/auth-helpers.ts      requireUser / requireOwner   src/proxy.ts      route gating
```
