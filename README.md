# LeadX

**Cold emails that sound like you.** Upload your list, write once, and LeadX sends personal emails
from your own Gmail, with polite follow-ups that stop the moment someone replies. For anyone who
reaches out to people they don't know yet: finding clients, a job, partners, investors, guests.

Build progress is tracked in [TASKS.md](./TASKS.md); the current design is in
[docs/superpowers/specs](./docs/superpowers/specs/) and the brand in [docs/brand](./docs/brand/).

## What it does

1. **Set up:** three questions: what you want, who you are, how you sound.
2. **Campaign:** a goal, one ask (e.g. "a 15-minute call"), and a starter email for that goal.
3. **People:** upload a CSV or Excel sheet (columns matched automatically; bad addresses,
   duplicates and never-email addresses skipped with a reason), add people by hand, add people
   from your other campaigns, or try it with sample people. Tick people to write emails for just
   them.
4. **Write:** one formatted email (bold, links, lists, tables; paste from Word or Google Docs)
   with blanks like `{first_name}` or `{company|your team}` (free, instant), or AI-personalised
   per person. Unknown blanks such as `{Name}` get a one-click fix. Start from a saved email or
   another campaign's, save emails as templates, and attach up to 3 files (PDF, Word, images,
   10 MB) to first emails. Live preview and quality checks (length, one ask, opt-out line, no
   invented numbers, no empty blanks).
5. **Review and send:** tick who to send to (or "select all ready"), then send from your Gmail
   as a formatted email with a plain-text version. Today's allowance (default
   20, max 40) goes out a few minutes apart; the rest on the next weekday mornings.
6. **Follow up:** day 3 and day 7, from editable templates; any reply, bounce or unsubscribe stops
   them.
7. **Replies:** sorted (interested, pointed elsewhere, not now, not interested, unsubscribe) with a
   suggested answer; unsubscribes go on a permanent never-email list.
8. **Results:** sent, replies, reply rate and meetings per campaign, plus spreadsheet export.
9. **Contacts:** everyone from every campaign, once each, to search and add to another campaign.
   Campaigns can be deleted from their ⋯ menu.

Works without AI (template mode) and without Gmail (sample people, simulated sends).

## Going live

[docs/DEPLOY.md](./docs/DEPLOY.md) walks through Vercel, Supabase and Google step by step, with a
checklist to confirm everything works. [docs/SETUP.md](./docs/SETUP.md) covers each service's
keys.

## Getting started

Requirements: Node 22+ and pnpm 10+.

```bash
pnpm install
cp .env.example .env.local
pnpm dev
```

Open http://localhost:3000. LeadX needs a Supabase project to sign in (see
[docs/SETUP.md](./docs/SETUP.md)). Gmail is needed for real sends and AI is optional.

## Scripts

| Command          | What it does                            |
| ---------------- | --------------------------------------- |
| `pnpm dev`       | Start the dev server                    |
| `pnpm build`     | Production build                        |
| `pnpm typecheck` | Generate route types and run TypeScript |
| `pnpm lint`      | ESLint                                  |
| `pnpm test`      | Unit and database tests (Vitest)        |
| `pnpm format`    | Format with Prettier                    |

## Stack

Next.js 16 (App Router, Cache Components) · TypeScript strict · Tailwind v4 · shadcn/ui ·
Supabase (Postgres, Auth, RLS) · Anthropic Claude API (optional, Haiku 5.5 by default) · Gmail API ·
Inngest · Zod · Papa Parse and read-excel-file · Vitest.

## Project structure

```
src/
  app/
    (marketing)/        Landing page
    (auth)/login/       Sign in
    (app)/              Signed-in screens: today, campaigns (people, write, review, results),
                        replies, results, settings, onboarding
    api/                Gmail OAuth, background jobs (Inngest + cron), spreadsheet export
  components/           campaigns/, replies/, setup/, today/, marketing/, app-shell/, ui/
  lib/
    campaigns/goals.ts  Goal presets and starter emails
    contacts/sheet.ts   Spreadsheet reading, column matching, contact checks
    templates/          {placeholder} filling
    ai/prompts/         Versioned prompts (campaign email, reply sorting) + Zod schemas
    sending/            Send gate client, batch send planner
    sequences/          Follow-up scheduling and the due-email sender
    replies/            Gmail reply sync and handling
    writer/             Writing rules and quality checks
    actions/ data/      Server actions and data loaders per screen
    supabase/ gmail/ inngest/ crypto/ usage/ validation/ env.ts
supabase/migrations/    SQL migrations
tests/                  Unit and database tests
```

## Architecture rules

- Every email is approved by the user before it can be queued; the database refuses anything else.
- One database function (`claim_send_slot`) checks every send: approval, the daily cap (default 20,
  hard maximum 40, per day in the user's timezone), the never-email list, bounced or unsubscribed
  contacts, and sample data. It is covered by database tests.
- AI is optional. Prompts live in `src/lib/ai/prompts/*` as versioned definitions, and every call
  goes through `runPrompt` (`src/lib/ai/run.ts`): schema-constrained output validated with Zod,
  friendly errors, usage recorded per user and capped per day (`AI_DAILY_CALL_LIMIT`). Without a
  key each prompt returns its own labelled sample output.
- Templates never send an empty blank: a `{field}` with no value and no fallback blocks that
  email until the user fixes it.
- OAuth tokens are encrypted at rest. Row Level Security on every table.
- No LinkedIn scraping or automation, ever.

## Adding shadcn/ui components

`components.json` is configured, so on your machine:

```bash
pnpm dlx shadcn@latest add dialog
```

## Next.js version note

This project uses Next.js 16, which differs from older versions (for example, middleware is now
`proxy.ts`). The bundled docs in `node_modules/next/dist/docs/` are the reference; see
[AGENTS.md](./AGENTS.md).
