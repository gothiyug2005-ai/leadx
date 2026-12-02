# LeadX v1 (cold email for anyone) Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Turn LeadX from a job-seeker copilot into a simple cold email tool for anyone, with a bold new brand.

**Architecture:** Reuse the existing Next.js 16 + Supabase app. Targets evolve into campaigns, contacts come from spreadsheet upload, emails come from templates or a goal-aware AI prompt, and sending/follow-ups/replies reuse the existing send gate, sequences and reply sync. Work ships as Steps 13–21, one branch and pull request per step. Step 13 is detailed below; Steps 14–21 list their tasks and interfaces and get their detailed test steps written at the start of each step, against the code as it stands then.

**Tech Stack:** Next.js 16.4 (App Router, Cache Components), TypeScript strict, Tailwind v4 + shadcn/ui, Supabase (Postgres + RLS), Anthropic SDK (Haiku 5.5 default), Gmail API, Inngest/cron, Vitest, Playwright (screenshots).

**Spec:** `docs/superpowers/specs/2026-12-02-leadx-cold-email-v1-design.md`

## Global Constraints

- Brand tokens (exact): Ink `#0D0F0E`, Paper `#F6F4EE`, Card `#FFFFFF`, Line `#E2DED3`, Muted `#5E5B53`, Signal `#12C77A`, Signal ink `#087A4B`, Mint `#D9F8E8` / `#B6F0D2`, Ember `#FF6B3D`, Ember ink `#C2410C`.
- Fonts: Instrument Sans 700 (headings), Instrument Serif italic (one accent phrase per heading), Geist (UI/body), Geist Mono (numbers/labels).
- Text contrast ≥ 4.5:1 for body text in light and dark mode.
- Email rules: email ≤ 120 words, subject ≤ 7 words, follow-up ≤ 60 words, exactly one ask, opt-out line, never invent facts.
- Daily send cap default 20, max 40, enforced by `claim_send_slot`; every email approved before sending.
- AI optional: without `ANTHROPIC_API_KEY` the app works in template mode. Default model `claude-haiku-5-5`.
- No people/email-finding providers in the v1 UI; no LinkedIn automation.
- Every new table/column has RLS matching existing owner-only policies, covered by `tests/db`.
- Plain-language copy for a non-technical audience.

## Review Focus

1. **Messy spreadsheets** (Excel `.xlsx`, CSV with BOM, `;` delimiters, blank rows, header case/spaces like "First Name"/"email "): should import cleanly with a clear per-row reason for anything skipped. Tests in Step 16.
2. **Template placeholders with missing data** (`{company}` blank for a row, or `{city}` not a column): must never send a literal `{company}` or "Hi ,"; the row is flagged in review. Tests in Step 17.
3. **Approving more emails than today's cap**: extra emails are scheduled for following days, never sent over the cap and never silently dropped. Tests in Step 18.
4. **Duplicates and suppressed addresses** inside one upload and across campaigns: skipped with a visible reason; an unsubscribed address can never be re-imported into sending. Tests in Step 16 (import) and Step 18 (send gate).
5. **New theme on phone width and in dark mode**: no horizontal scroll, readable contrast, status chips distinguishable. Contrast test in Step 13 Task 1; screenshot sweep in Step 13 Task 5 and Step 21.

---

## Step 13: Brand and design system (branch `step-13-brand`)

### Task 1: Brand tokens, fonts and contrast test

**Files:**

- Create: `src/lib/brand.ts`
- Modify: `src/app/globals.css`, `src/app/layout.tsx`
- Test: `tests/brand.test.ts`

**Interfaces:**

- Produces: `BRAND` (readonly hex map: `ink, paper, card, line, muted, signal, signalInk, mint, mint2, ember, emberInk`), `contrastRatio(a: string, b: string): number`. CSS variables `--signal`, `--signal-foreground`, `--signal-ink`, `--mint`, `--ember`, `--ember-foreground`, `--ember-ink`; Tailwind colours `signal`, `signal-foreground`, `signal-ink`, `mint`, `ember`, `ember-foreground`, `ember-ink`; fonts `font-display` (Instrument Sans), `font-serif` (Instrument Serif italic), `font-sans` (Geist), `font-mono` (Geist Mono).

- [ ] **Step 1: Write the failing test** `tests/brand.test.ts`:
  - `contrastRatio("#0D0F0E", "#F6F4EE")` > 17; `contrastRatio("#087A4B", "#F6F4EE")` ≥ 4.5; `contrastRatio("#0D0F0E", "#12C77A")` ≥ 4.5; `contrastRatio("#0D0F0E", "#FF6B3D")` ≥ 4.5; `contrastRatio("#5E5B53", "#F6F4EE")` ≥ 4.5; `contrastRatio("#C2410C", "#F6F4EE")` ≥ 4.5.
  - Every value in `BRAND` appears (case-insensitive) in `src/app/globals.css` (read with `fs`).
- [ ] **Step 2: Run** `pnpm vitest run tests/brand.test.ts`. Expected: FAIL (module not found).
- [ ] **Step 3: Implement** `src/lib/brand.ts` (WCAG relative-luminance formula) and rewrite the `:root` / `.dark` blocks in `globals.css`: light `--background` Paper, `--foreground` Ink, `--card` Card, `--primary` Ink / `--primary-foreground` Paper, `--muted-foreground` Muted, `--border`/`--input` Line, `--ring` Signal, `--accent` Mint / `--accent-foreground` Ink, `--radius: 0.875rem`; dark `--background` Ink, `--card` `#161917`, `--foreground` Paper, `--primary` Paper / `--primary-foreground` Ink, `--muted-foreground` `#A8A49A`, `--border` `rgb(246 244 238 / 12%)`, `--accent` `#1E2A24`. Signal and Ember identical in both modes. Add the new variables to `@theme inline` plus `--font-display` and `--font-serif`; base layer: `h1,h2,h3 { font-family: var(--font-display); letter-spacing: -0.03em }`. In `layout.tsx` load `Instrument_Sans` (weights 500/600/700), `Instrument_Serif` (400, styles normal+italic) as CSS variables next to Geist; update metadata description to "Cold emails that sound like you. Upload your list, write once, and follow up until someone replies."
- [ ] **Step 4: Run** `pnpm vitest run tests/brand.test.ts`. Expected: PASS.
- [ ] **Step 5: Commit** `git commit -m "Step 13: brand tokens, fonts, contrast test"`.

### Task 2: Buttons and status chips

**Files:**

- Modify: `src/components/ui/button.tsx`, `src/components/ui/badge.tsx`
- Test: `tests/brand.test.ts` (extend)

**Interfaces:**

- Produces: `buttonVariants` variant `signal` (`bg-signal text-signal-foreground hover:bg-signal/90`); all button sizes use `rounded-full`. `badgeVariants` variants `sent` (mint bg, signal-ink text), `replied` (ember tint bg, ember-ink text), `draft` (card bg, border), `approved` (primary bg, primary-foreground text).

- [ ] **Step 1: Failing test:** `buttonVariants({ variant: "signal" })` contains `bg-signal`; `buttonVariants({})` contains `rounded-full`; `badgeVariants({ variant: "replied" })` contains `text-ember-ink`; `badgeVariants({ variant: "sent" })` contains `text-signal-ink`.
- [ ] **Step 2: Run** it. Expected: FAIL.
- [ ] **Step 3: Implement** the variants; replace `rounded-md` with `rounded-full` in button base and sizes; `outline` variant gets `border-foreground/80` (1.5px look via `border-[1.5px]`).
- [ ] **Step 4: Run** `pnpm vitest run tests/brand.test.ts` and `pnpm typecheck`. Expected: PASS, no type errors.
- [ ] **Step 5: Commit.**

### Task 3: Logo and app icon

**Files:**

- Modify: `src/components/brand.tsx`
- Create: `src/app/icon.svg`
- Test: `tests/brand.test.ts` (extend; render with `react-dom/server` `renderToStaticMarkup`)

**Interfaces:**

- Produces: `Brand({ className?, size?: "sm" | "md" | "lg", iconOnly?: boolean })`. Renders `<span aria-label="LeadX" role="img">` containing the text `lead` and an X tile (`bg-signal text-signal-foreground`, `rotate-[-6deg]`, `font-display font-bold`). Default `size="md"`. Colour of "lead" follows `currentColor` so it works on ink and paper.

- [ ] **Step 1: Failing test:** markup of `<Brand />` contains `aria-label="LeadX"`, `lead` and `bg-signal`; `<Brand iconOnly />` does not contain `>lead<`.
- [ ] **Step 2: Run.** Expected: FAIL.
- [ ] **Step 3: Implement** `Brand` and `icon.svg` (64×64 signal-green rounded square, ink "X" in a bold sans path, tilted −6°).
- [ ] **Step 4: Run** tests. Expected: PASS.
- [ ] **Step 5: Commit.**

### Task 4: App shell and sign-in restyle

**Files:**

- Modify: `src/app/(app)/layout.tsx`, `src/components/app-shell/sidebar-nav.tsx`, `src/components/app-shell/tab-bar.tsx`, `src/components/app-shell/send-meter.tsx`, `src/components/user-menu.tsx`, `src/app/(auth)/login/page.tsx`

**Interfaces:**

- Consumes: `Brand`, Tailwind colours from Task 1.
- Produces: no new exports.

- [ ] **Step 1: Restyle.** Desktop sidebar: `bg-[#0D0F0E] text-[#CFCBC0]` always dark (both modes), `Brand` in paper colour, active link `bg-white/10 text-white rounded-xl`, count badge `bg-signal text-signal-foreground` (Today's badge `bg-ember text-ember-foreground`). Send meter: dark card (`bg-white/5 border-white/10`), mono numbers, signal progress bar. Phone header and tab bar: paper background, ink active state with signal underline dot. Main area keeps paper background. Login page: split layout on `md+` (left ink panel with headline "Cold emails that _sound like you._" in display + serif accent, right sign-in card); single column on phone.
- [ ] **Step 2: Verify** `pnpm typecheck && pnpm lint && pnpm vitest run` all pass.
- [ ] **Step 3: Visual check** with the Playwright sweep script (signed in via dev login): `/today`, `/settings`, `/login` at 1280 and 390 px, light and dark (`colorScheme: "dark"` with the `.dark` class applied). Expected: no horizontal overflow, sidebar dark, badges readable.
- [ ] **Step 4: Commit.**

### Task 5: New landing page

**Files:**

- Modify: `src/app/(marketing)/page.tsx`
- Create: `src/components/marketing/hero.tsx`, `src/components/marketing/sections.tsx`

**Interfaces:**

- Consumes: `Brand`, `Button` (`signal`), brand colours.
- Produces: `Hero()`, `HowItWorks()`, `UseCases()`, `TrustSection()`, `FinalCta()` server components.

- [ ] **Step 1: Build** sections following `docs/brand/leadx-brand.html` and `docs/brand/leadx-hero.png`:
  - Hero on ink with dot grid and green/ember glow; chip "Cold email for humans, not spam cannons"; H1 "Cold emails that _sound like you._ Replies that land."; lead "Upload your list, write once, and LeadX turns it into personal emails from your own Gmail, with polite follow-ups that stop the moment someone replies."; CTAs "Start free" → `/login` (signal) and "See how it works" → `#how`; trust line "Free to start · Sends from your Gmail · You approve every email"; stacked email-card illustration (static markup, `aria-hidden`).
  - How it works (4 numbered cards): Upload your list · Write once · Review and send · Follow up automatically.
  - Use cases chips: Find clients · Get a job · Find partners · Raise money · Anything else.
  - Trust: daily limit, review before sending, unsubscribe respected, your Gmail.
  - Final CTA band + footer with `Brand`.
- [ ] **Step 2: Verify** typecheck, lint, tests, `pnpm build` pass.
- [ ] **Step 3: Visual check** `/` at 1280 and 390 px: no overflow, hero headline wraps cleanly on phone.
- [ ] **Step 4: Commit,** push `step-13-brand`, open PR "Step 13: New LeadX brand and design system" with screenshots described.

---

## Steps 14–21 (task outline; detailed test steps written when each step starts)

### Step 14: Setup for any goal (`step-14-setup`)

- **Task 1 — migration** `supabase/migrations/2026120x_profile_goal.sql`: `profiles` add `goal text check (goal in ('job','clients','partners','investors','other'))`, `about text` (≤ 500), `offer text` (≤ 300), `proof_points text[] default '{}'` (≤ 5 items), `link text`. DB test: owner can update, other user cannot read.
- **Task 2 — validation** `src/lib/validation/setup.ts`: `setupSchema` (Zod) for the 3 answers + optional fields. Unit tests: empty `about` rejected; 6 proof points rejected; link must be http(s).
- **Task 3 — UI**: replace `onboarding-wizard` with a 3-question setup (Goal → About you → Tone); Settings "Profile" section edits the same fields. Resume upload hidden.
- Produces: `Goal` type, `GOAL_LABELS`, `saveSetup(input): ActionResult<void>`.

### Step 15: Campaigns (`step-15-campaigns`)

- **Task 1 — migration**: `targets` add `kind` value `'campaign'`, `name`, `goal`, `ask`, `write_mode text check in ('template','ai') default 'template'`, `template_subject`, `template_body`, `follow_ups_enabled boolean default true`; `company_id` nullable; `people` add `custom_fields jsonb default '{}'`, `source text check in ('upload','manual','discovery')`. DB tests for RLS and constraints.
- **Task 2 — data layer** `src/lib/campaigns/*`: `createCampaign`, `getCampaign`, `listCampaigns` with tests for validation (`ask` required, ≤ 120 chars).
- **Task 3 — UI**: nav becomes Today · Campaigns · Contacts · Replies · Results · Settings; `/campaigns` list, `/campaigns/new` 4-step wizard shell (Goal & ask → People → Write → Send), `/campaigns/[id]` overview with KPI tiles.
- Produces: `Campaign` type; routes above; `NAV_ITEMS` updated.

### Step 16: Contacts upload (`step-16-upload`)

- **Task 1 — parser** `src/lib/contacts/parse.ts`: `parseContactsFile(file: { name: string; bytes: ArrayBuffer }): ParsedSheet` (CSV via `papaparse`, `.xlsx` via `read-excel-file`); `mapColumns(headers): ColumnMap` auto-maps first name/name/email/company/role/title/note case- and space-insensitively. Tests: BOM, `;` delimiter, blank rows, "First Name", "email ", xlsx fixture.
- **Task 2 — validation** `validateContacts(rows, { existingEmails, suppressed }): { ready: ContactRow[]; skipped: { row: number; reason: "missing_email" | "invalid_email" | "duplicate" | "suppressed" }[] }`. Tests for each reason, case-insensitive duplicate detection.
- **Task 3 — import action + UI**: upload step with mapping preview, "I have a legitimate reason to contact these people" checkbox, summary chips; rows saved to `people` with `email_status 'unknown'`, `email_risk_accepted_at` = now, `custom_fields` for extra columns; `imports` record. Manual "Add person" form.

### Step 17: Write (`step-17-write`)

- **Task 1 — templates** `src/lib/templates/render.ts`: `renderTemplate(template: string, contact: ContactRow): { text: string; missing: string[] }`; supports `{first_name}`, `{company}`, `{role}`, `{note}`, any custom column, and `{company|your team}` fallback syntax. Tests: missing value with no fallback → listed in `missing` and placeholder kept out of text; unknown column → `missing`.
- **Task 2 — AI prompt** `src/lib/ai/prompts/campaign-email.ts` (v1, Zod schema `{ subject, body }`), goal-aware system text, Haiku default via env; mock output for no-key mode. Tests with fake client.
- **Task 3 — UI**: Write step with mode switch, merge-field chips, live preview for 3 sample contacts, quality check (existing `src/lib/writer/quality.ts` rules), generate drafts for all contacts into `messages` (status `draft`).

### Step 18: Review and send (`step-18-send`)

- **Task 1 — scheduler** `planSends(approvedIds: string[], remainingToday: number, now: Date, tz: string): { sendNow: string[]; scheduled: { id: string; at: Date }[] }` spreading overflow across following weekdays with spacing. Tests: 30 approved with 20 left → 20 now, 10 tomorrow; 0 left → all future.
- **Task 2 — batch actions**: `approveDrafts(ids)`, `sendApproved(campaignId)` going through existing `deliverMessage` / `claim_send_slot`. DB test: suppressed address in a batch is refused by the gate and reported.
- **Task 3 — UI**: review table (checkbox, person, company, preview, status chip), edit drawer, "Send N approved" with confirmation showing today/scheduled split.

### Step 19: Follow-ups and replies (`step-19-followups`)

- Campaign-level follow-up templates (day 3, day 7) or AI follow-up prompt; reuse `src/lib/sequences/*`. Reply labels become `interested | not_now | referral | not_interested | unsubscribe | out_of_office | bounce`; `unsubscribe` → suppression + cancel pending. Tests: label mapping, stop-on-reply, unsubscribe suppression.

### Step 20: Today and Results (`step-20-results`)

- Today: replies to answer, follow-ups going out, drafts waiting. Results per campaign (contacts, sent, replied, reply rate) + CSV export reuse. Hide job-seeker routes (`/targets`, `/people/[id]` discovery and research cards, LinkedIn notes) from navigation. Tests: results computation.

### Step 21: Polish and launch prep (`step-21-launch`)

- Empty states, phone layouts, full screenshot sweep (light/dark, 1280/390), README/SETUP/DEPLOY rewritten for the new product (Gmail scopes, optional Anthropic key with Haiku, no data providers), TASKS.md updated, private-beta checklist.
