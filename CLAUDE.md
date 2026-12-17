@AGENTS.md

# A10 Fitness and Performance — working notes

Read `README.md` (technical reference) and `HANDOFF.md` (operations and known
limits) before making non-trivial changes. This is a live product used by real
coaches with real athlete data, so be careful rather than fast.

## Protect the live data

- A local `.env` often points at the **production** database. Running the dev
  server, `npm run db:seed`, `npm run db:push`, or any script against it changes
  real data. Prefer a separate dev database (e.g. a Neon branch) in `.env`, and
  check which database you're connected to before anything that writes.
- **Ask the owner first** before: schema changes (`prisma db push` has no
  migration history — take a backup before anything that drops or renames
  data), anything that deletes or rewrites athlete/test data, and changes to
  sign-in, roles or sessions.
- Never commit `.env*`, API keys, database URLs or passwords, and don't paste
  them into chat. Test accounts and test athletes you create must be deleted
  afterward.

## Conventions that must keep holding

- **Every write goes through a server action that calls `requireOwner()`** (or
  `requireUser()`) from `src/lib/auth-helpers.ts`. Hiding a button is never the
  only protection. Those helpers check the database on each call, which is what
  makes removing a login or resetting a password take effect immediately.
- **The prediction model** (`src/lib/prediction.ts`) has hand-verified tests. If
  you change it, extend the tests and verify expected values by computing them
  independently — don't just copy whatever the code outputs. Never store its
  outputs; recompute on read.
- **Age and age group are computed on read** from birth year, never stored.
- **Force-plate and Tru Strength sync are deliberately separate pipelines**
  (`src/lib/hawkin/sync.ts`, `truStrengthSync.ts`) with separate tables. Don't
  merge them.
- Show dates through `src/lib/timezone.ts` so they follow `CLUB_TIMEZONE`.
- Movement Profile (ISA), Range of Motion and the Actual/Predicted/Gap profile
  panel are **intentionally switched off**, not deleted. See README → *Features
  that are built but switched off* before touching them.
- This Next.js version has breaking changes from older releases (for example
  `proxy.ts` instead of `middleware`, and the error boundary prop is `retry`).
  Read the version-matched docs in `node_modules/next/dist/docs/` first.

## Definition of done

All of these pass before you call something finished or push it:

```
npx tsc --noEmit
npm run lint
npm test
npm run build
```

For anything visible, also run the app and look at the page in a browser.

## Shipping

The site is hosted on Vercel and is normally published straight from this
folder: `npx vercel login` once, then `npx vercel deploy --prod`. The folder is
linked to the existing Vercel project via `.vercel/project.json` (if it's
missing, run `npx vercel link` and pick the existing project — never create a
new one). A production deploy replaces the live site immediately and there is no
review step, so **get the owner's OK before deploying**, and run the full
definition of done first. If the repo is also connected to GitHub/Vercel, a push
to `main` deploys instead — use a branch and its preview first.

Before making changes in a folder that has no Git history, run `git init` and
commit the starting state so every change can be undone.

After any deploy that touches PDFs, open a progress report and click Download
PDF to confirm it still works.
