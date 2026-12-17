# START HERE

This folder is the **A10 Fitness and Performance** dashboard — the website your
staff uses for force-plate tests, athlete progress and reports. You don't need
to understand the code. Claude Code can read it, explain it, and make changes
for you. This page gets you from "I just unzipped this" to "Claude is helping me".

## 1. Install three things (one time)

1. **Node.js** — download the "LTS" version from https://nodejs.org and install it.
2. **Git** — download from https://git-scm.com and install it (accept the defaults).
3. **Claude Code** — sign in with your own Claude account and install it. If you
   get stuck, ask Claude (in the Claude app or website) "how do I install Claude
   Code on my computer?" and follow along.

## 2. Open the project in Claude Code

1. Unzip this folder somewhere easy, like your Documents folder.
2. Open a terminal **inside** the folder (on Windows: open the folder, click the
   address bar, type `cmd`, press Enter).
3. Type `claude` and press Enter.

## 3. Paste this message to Claude

> Please read CLAUDE.md, README.md and HANDOFF.md, then walk me through getting
> this project set up to run on my computer. I'm not technical, so explain each
> step in plain language and do as much as you can for me. Ask me for anything
> you need.

From then on, just tell Claude what you want changed in normal words, like
"add a column to the roster showing each athlete's last test date".

## 4. Set up an undo button (one time, do this before any changes)

Paste this to Claude:

> Please set up Git in this folder and save the current state as a starting
> point, so I can undo any change I don't like.

After that you can always say "undo that last change" or "put it back the way it
was this morning".

## What you need from Michael first

Claude will ask for these. They're secret, so ask Michael to send them through a
password manager (not email or text):

- the connection details for a **test copy of the database** (not the live one),
- the **Hawkin API key** (only needed to try the sync),
- the **Vercel login** (the account that hosts the website), so you can publish.

## Publishing your changes to the real website

The website is hosted on Vercel, and this folder is already set up to publish
to it. When you're happy with a change, paste:

> Please run all the project's checks, and if they all pass, publish this to the
> live website with Vercel.

The first time, Claude will ask you to sign in to Vercel — follow its steps.
**Publishing replaces the live site right away**, so check with Michael first.
If something goes wrong after publishing, tell Claude "undo my last change and
publish again".

## Ground rules

- **Always work against the test database, never the live one.** The live one
  holds your real athlete data. If Claude ever says it's about to change or
  delete real data, stop and ask Michael.
- Before anything that **deletes data, changes how people sign in, or changes
  the database structure**, tell Claude to explain what it will do and wait for
  your OK.
- Have Claude run the project's checks before you publish anything (it knows
  how — `CLAUDE.md` tells it). Ask it: "Is this safe to publish?"
- Never paste passwords or keys into a chat or a file in this folder.

Michael decides when a change goes live on the real website.
