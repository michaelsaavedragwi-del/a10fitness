# Handoff Guide

Everything the new owner needs to take full control of A10 Fitness and
Performance: what lives where, what to secure on day one, how to run it, and
what to know about its limits. Technical reference is in [README.md](./README.md).

---

## 1. What you're taking over

| Piece | Where it lives today | What you need to do |
| --- | --- | --- |
| **Source code** | GitHub repo `michaelsaavedragwi-del/a10fitness` (the developer's personal account) | Transfer the repo to your own GitHub account/organization: repo → Settings → *Danger Zone* → *Transfer*. Or push a clone to a repo you own. |
| **Website** | Vercel project `a10` (team *a10-athlete-database-and-metrics*), live at `a10-orpin.vercel.app` | Transfer the project to your Vercel team (Project → Settings → *Transfer*), or create a new project from your repo. Attach your own domain if you want one. |
| **Database** | A Neon Postgres project (AWS us-east-2) holding all athletes, tests and logins | Have Neon transfer the project to your account/organization, **or** dump and restore into one you own (§3). |
| **Force-plate data** | Hawkin Dynamics account | Generate your **own** API key (§2) so the app isn't running on someone else's credential. |

The code does not depend on any of the developer's accounts to run — only on the
environment variables in README.md → *Environment variables*.

## 2. Day-one security checklist

Do these in order. None takes long; together they make sure nobody from the
development period retains access.

1. **Create your own owner login first.** If you have the database but no login,
   run the seed command in README.md → *Local setup*. Sign in, choose a real
   password, then go to **Staff** → *Add a login* for your team.
2. **Reset every login that existed during development.** On **Staff**, use
   *Reset password…* on each existing account and give the person the new
   temporary password directly. Resetting also signs them out everywhere.
   Passwords for early accounts were shared in plain text during development —
   treat any that were never changed as known.
3. **Remove the developer's login** from **Staff** once you've confirmed your own
   owner account works. (Remove is immediate. The app won't let you remove the
   last owner or yourself.)
4. **Revoke developer access tokens.** Any Vercel access tokens and GitHub tokens
   created during development should be deleted (Vercel → Account → Tokens;
   GitHub → Settings → Developer settings). If you transferred the Vercel
   project and repo, also remove the developer from both teams.
5. **Rotate the secrets** in Vercel → Project → Settings → Environment Variables,
   then redeploy:
   - `AUTH_SECRET` — new random 32+ byte string (everyone is signed out; fine).
   - `CRON_SECRET` — new random string.
   - `HAWKIN_API_KEY` — in Hawkin: Settings → Integrations → create a new API key
     (org admin only; shown once — save it), then delete the old one.
   - Database password — Neon → your project → *Roles* → reset the password, then
     update **both** `DATABASE_URL` and `DIRECT_URL`.
6. **Turn on two-factor authentication** for GitHub, Vercel, Neon and Hawkin.

## 3. Standing it up on your own accounts (if not transferring)

1. **Database.** Create a Postgres database (Neon works well). To keep the
   existing data, copy it over:
   ```
   pg_dump "<OLD DIRECT_URL>" --no-owner --format=custom -f a10.dump
   pg_restore --no-owner -d "<NEW DIRECT_URL>" a10.dump
   ```
   For a fresh start instead: `npm run db:push`, then `npm run db:seed`.
2. **Hosting.** Import the repo into Vercel and set every variable from
   README.md → *Environment variables*. Use the pooled connection string for
   `DATABASE_URL` and the direct one for `DIRECT_URL`.
3. **Automatic deploys.** Connect the Git repo in Vercel → Project → Settings →
   Git, so every push to `main` deploys. (Until now deploys were run by hand
   from the developer's machine.)
4. **Nightly sync.** `vercel.json` already schedules it (09:00 UTC daily). It
   needs `CRON_SECRET` and `HAWKIN_API_KEY` set in Vercel.
5. **Smoke test** after the first deploy: sign in → Roster loads → Sync page
   shows a preview → open an athlete → *Progress Report* → *Download PDF* works
   → `curl https://<site>/api/cron/hawkin-sync` returns 401 without the secret
   and `{"ok":true,…}` with `-H "Authorization: Bearer <CRON_SECRET>"`.

## 4. Running it day to day

- **Staff logins** — *Staff* page (owners only). Owners can change data; coaches
  are read-only. Everyone changes their own password under *Account* (click your
  name at the bottom of the sidebar).
- **New athletes** — normally they appear on the **Sync** page the first time
  they're tested in Hawkin: *Create & Import*. Then open their profile → *Edit*
  and set **sport**, **sex** and **birth year**. Sex and age group drive the
  prediction model's peer comparison, so unset athletes are compared against
  everyone instead of their true peers.
- **Performance value** — the "Actual" number the model predicts is **typed in
  by staff** (Add Test → performance). Hawkin never provides it. Use one
  consistent measure for it (higher = better) across the whole roster.
- **Sync** — runs every night. Check the **Sync** page occasionally for
  *Unmatched profiles*: a Hawkin profile whose name doesn't match anyone on the
  roster. Either *Create & Import* it, fix the name spelling in Hawkin or the
  app so they match, or *Dismiss* it (e.g. placeholder profiles such as "Client
  Assessment"). Matching is by name, ignoring case and punctuation.
- **Re-tests and reviews** — athletes are flagged when 60 days pass without a
  force-plate test; progress reports have a 60-day review cadence (*Reports* →
  *Mark Reviewed*). Both numbers are constants in `src/lib/roster.ts`.
- **Mistakes** — an owner can delete a bad Tru Strength test under *Full test
  history* on the athlete's profile, and edit/delete force-plate tests from the
  history table. Prefer **Archive** to **Delete** for athletes who leave; deleting
  an athlete removes all their test history permanently.

## 5. State at handoff (17 Dec 2026)

- The nightly sync was healthy: both pipelines ran that morning with no errors.
- 25 athletes on the roster. One still has no sport, sex or birth year (filter
  the Roster by sport to find anyone showing "—"); the other 24 are complete.
- The Hawkin placeholder profile "Client Assessment" has been dismissed.
- Dependency audit: Next.js was upgraded to 16.5.3 to close a critical advisory,
  and the other fixable advisories were applied (see §6 for what remains).

## 6. Known limitations and accepted risks

Being straightforward about these so they're decisions, not surprises.

- **4 `npm audit` advisories remain**, all inside Prisma 6's command-line config
  tooling (`@prisma/config` → `deepmerge-ts`, `effect`). They run at build time
  and are not reachable from the website. The fix is a major upgrade to Prisma 7,
  which changes how the database client is configured — plan it as its own small
  project, not an emergency.
- **Schema changes use `prisma db push`** (there's no migration history). That's
  fine for additive changes. Before any change that drops or renames data, take
  a backup first, and consider adopting `prisma migrate`.
- **Automated tests cover the prediction model and the staff-login rules only.**
  Pages, sign-in and sync are verified by hand. If the app keeps growing,
  browser-level tests (e.g. Playwright) are the next investment.
- **Backups** rely on Neon's point-in-time restore (its window depends on your
  plan). Take an occasional `pg_dump` (§3) as well.
- **If the project is on Vercel's free Hobby plan:** the nightly job may fire up
  to about an hour after its scheduled time, and functions are capped at 10 s —
  the PDF export is the only route near that. A paid plan removes both.
- **No audit trail** of who changed what, and no way to see who is currently
  signed in.
- Hawkin matching is **by name**. Two athletes with identical names would
  collide.

## 7. Troubleshooting

| Symptom | Likely cause and fix |
| --- | --- |
| Sync page says *Hawkin auth failed (401)* | The API key was revoked or replaced. Create a new one in Hawkin and update `HAWKIN_API_KEY`. |
| "Last run" on the Sync page is old / red error | Check Vercel → Project → Logs for `/api/cron/hawkin-sync`. Confirm `CRON_SECRET` is set and the cron is enabled. |
| A new test doesn't appear | It's either still processing in Hawkin (metrics not ready), was dismissed earlier, or is under *Unmatched profiles* on the Sync page. |
| "Something went wrong" after a role or password change | The person's old session was ended on purpose. Sign out (sidebar) and back in. |
| PDF download fails or times out | See the Vercel function logs; raise `maxDuration` on the PDF route or move to a paid plan. |
| Everyone suddenly signed out | `AUTH_SECRET` changed. Expected after rotating it. |
