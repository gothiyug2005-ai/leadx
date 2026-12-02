# LeadX v1: cold email tool for anyone (design)

Status: proposed, awaiting owner approval · Date: 2026-12-02

## 1. Intent

LeadX stops being a job-seeker tool and becomes a simple **cold email tool anyone can use**:
job seekers, freelancers, founders, agency owners, anyone who needs to reach people they don't
know yet.

The promise: **upload your list, write once, and LeadX sends personal emails from your own
Gmail, with polite follow-ups that stop the moment someone replies.**

Why: the owner wants a broader product than job search, and a simple first version to launch
quickly, try with real users, and learn from.

## 2. Goals, non-goals, anti-goals

**Goals (v1)**

- A new user sends their first email within 15 minutes of signing up.
- Works with **no paid data providers**: contacts come from the user's own spreadsheet.
- Works with **no AI key** (template mode), and better with a cheap one (AI mode).
- Every email is reviewed before it goes out, individually or in a batch.
- A bold, distinct, beautiful brand (section 8) across the landing page and app.

**Non-goals (not in v1)**

- Finding people or email addresses (Apollo, Hunter), company research, resumes.
- Fully automatic sending without review; multiple inboxes; inbox warm-up; teams; billing;
  A/B tests; CRM sync; WhatsApp.

**Anti-goals (would be failure even if it works)**

- LeadX becomes a spam cannon. Daily limits, opt-out handling and review stay non-negotiable.
- Any LinkedIn scraping or automation.
- Emails that invent facts about the sender or recipient.

## 3. Constraints

- Keep the existing stack (Next.js 16, Supabase, Anthropic SDK, Gmail API, Inngest/cron) and
  reuse existing modules wherever possible.
- AI is optional. Default model for cost: **Claude Haiku 5.5** (`claude-haiku-5-5`), switchable
  via `ANTHROPIC_MODEL`. Without a key, AI features are hidden or show template mode only.
  (A Claude.ai/Claude Code subscription cannot power the app: subscriptions are for personal use.)
- Gmail reply reading uses a Google "restricted" scope: fine for up to 100 test users before
  Google verification. Public launch needs that review (or a send-only fallback).
- Owner is non-technical: setup must stay documented in plain language.

## 4. Approaches considered

| Approach                                                                                                 | Trade-off                                      | Decision   |
| -------------------------------------------------------------------------------------------------------- | ---------------------------------------------- | ---------- |
| **A. One tool, user picks a goal** (job / clients / partners / investors / other) that tunes the wording | One product, reuses most code, feels tailored  | **Chosen** |
| B. Separate modes per use case                                                                           | Most tailored, ~3–4× the work                  | Rejected   |
| C. Fully generic blank tool                                                                              | Simplest, but weaker emails and lost new users | Rejected   |

Within A, contacts come from **spreadsheet upload + manual add** (owner's decision); people
and email finding are switched off for v1 (code kept behind the provider layer for later).

## 5. The product (v1)

### 5.1 User journey

1. **Sign in** with Google.
2. **Set up (3 short answers):** who you are, what you want (goal), tone. Optional: a link and
   2–3 real achievements (used by AI mode; never invented).
3. **New campaign (4-step wizard):**
   1. _Goal & ask:_ goal preset + the one thing you're asking for (e.g. "a 15-minute call").
   2. _People:_ upload CSV/Excel or add by hand. Column mapping, preview, and checks: missing
      or malformed email, duplicates, suppressed ("never email") addresses.
      Checkbox: "I have a legitimate reason to contact these people."
   3. _Write:_ **Template mode** (one email with `{first_name}`, `{company}`, `{role}`, `{note}`
      and any extra column) or **AI mode** (a short personal email per person from the user's
      profile, the ask, and that row's details). Quality check on every draft (length, one ask,
      leftover placeholders, opt-out line, no invented numbers).
   4. _Review & send:_ batch review table (approve / edit / skip), then **Send approved**.
      Sending respects the daily cap (default 20, max 40), spacing between sends, and
      suppressions; anything over today's cap is scheduled for following days.
4. **Follow-ups:** optional day-3 and day-7 follow-ups per campaign (template or AI), stopped
   automatically by any reply, bounce or opt-out.
5. **Replies:** synced from Gmail; labelled Interested / Not now / Pointed elsewhere /
   Not interested / Unsubscribe / Out of office / Bounce; suggested answer when AI is on.
   Unsubscribe adds the address to suppressions permanently.
6. **Today:** replies to answer, follow-ups going out, drafts waiting for approval.
7. **Results:** per campaign: contacts, sent, replied, reply rate; CSV download.

### 5.2 Screens (navigation)

Today · Campaigns · Contacts · Replies · Results · Settings. Mockups: `docs/brand/*.png`.

### 5.3 What happens to existing features

| Keep (reuse)                                                                                                                                                                                                             | Change                                                                                                                                                                                               | Hide / remove from v1                                                                                                               |
| ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------- |
| Auth, RLS, Gmail OAuth + encrypted tokens, `claim_send_slot` send gate, daily cap, suppressions, sequences + stop-on-reply, reply sync + classification, Today, CSV export, cron/Inngest, usage tracking, AI daily limit | Onboarding → 3-question setup; Targets → Campaigns; writer prompts → goal-aware; reply labels → goal-neutral; pipeline stages → To contact / Contacted / Replied / Meeting / Won; Insights → Results | Job posting extraction, resume parsing, people discovery (Apollo), email waterfall (Hunter/Apollo), research briefs, LinkedIn notes |

## 6. Data changes (builder's call, recommended shape)

- **Campaigns:** evolve `targets` into campaigns rather than adding a parallel table, so every
  existing foreign key (people, sequences, messages) keeps working. Add: `kind = 'campaign'`,
  `name`, `goal` (job | clients | partners | investors | other), `ask`, `template_subject`,
  `template_body`, `write_mode` (template | ai), `follow_ups_enabled`. Make `company_id`
  nullable (an uploaded list spans many companies). Old job-only columns stay, unused.
- **Contacts:** stay in `people`, linked to the campaign; add `custom_fields jsonb` for extra
  spreadsheet columns and `source = 'upload' | 'manual'`. Uploaded addresses get
  `email_status = 'unknown'` with `email_risk_accepted_at` set from the upload confirmation,
  so the existing send gate allows them, while `invalid`, bounced and suppressed addresses
  stay blocked.
- **Profile:** add `goal`, `about`, `offer`, `proof_points text[]`, `link`.
- **Imports:** a small `imports` record (file name, row counts, skipped reasons) for the
  upload summary.
- All new columns and tables get RLS, matching current policies; covered by DB tests.

## 7. AI design

- Prompts versioned in `src/lib/ai/prompts/*` as today, Zod-validated output.
- New/updated prompts: `campaign-email` (per goal), `follow-up` (goal-aware),
  `reply-classify` (goal-neutral labels), `rewrite-draft` (unchanged).
- Rules kept: email ≤ 120 words, subject ≤ 7 words, follow-up ≤ 60 words, exactly one ask,
  opt-out line, never invent facts (only profile + row data).
- Model default for v1: `claude-haiku-5-5`; owner can switch to `claude-sonnet-5-5` or
  `claude-opus-5-5` via env.

## 8. Brand and design system

Positioning line: **"Cold emails that sound like you. Replies that land."**
Personality: bold, warm, human, confident. Not neon-techy (Apollo yellow, Instantly blue,
Smartlead purple, lemlist orange are taken); LeadX is ink-on-paper with a signal of green.

| Token      | Hex                   | Use                                                    |
| ---------- | --------------------- | ------------------------------------------------------ |
| Ink        | `#0D0F0E`             | Text, dark surfaces, primary buttons, sidebar          |
| Paper      | `#F6F4EE`             | App and page background                                |
| Card       | `#FFFFFF`             | Cards, tables                                          |
| Line       | `#E2DED3`             | Borders                                                |
| Muted      | `#5E5B53`             | Secondary text (6.2:1 on paper)                        |
| Signal     | `#12C77A`             | Main action buttons (ink text, 8.7:1), success, "sent" |
| Signal ink | `#087A4B`             | Green text/links on paper (4.9:1)                      |
| Mint       | `#D9F8E8` / `#B6F0D2` | Highlights, tinted chips, marker effect                |
| Ember      | `#FF6B3D`             | Replies and celebration moments only (ink text, 6.8:1) |
| Ember ink  | `#C2410C`             | Ember text on paper (4.7:1)                            |

- **Type:** Instrument Sans 700 for headings (tight tracking), Instrument Serif italic for one
  accent phrase per heading, Geist for UI and body, Geist Mono for numbers and labels.
- **Shapes:** pill buttons, 14–22px card radius, 1.5px ink borders on key controls,
  dot-grid texture and soft green/ember glow on dark hero sections.
- **Logo:** lowercase "lead" + a bold "X" in a tilted signal-green rounded square;
  the X alone is the app icon.
- **Dark mode:** ink background, paper text, same signal and ember; validated for contrast.
- Status colours are reserved: Sent (green chip), Replied (ember chip), Draft (neutral),
  Approved (ink chip), Error (existing destructive red).
- Reference implementation: `docs/brand/leadx-brand.html`.

## 9. Transformation roadmap (one branch + pull request per step)

| Step | Delivers                                                                                                                                     |
| ---- | -------------------------------------------------------------------------------------------------------------------------------------------- |
| 13   | **Brand & design system:** tokens in `globals.css` (light + dark), fonts, logo component, buttons/chips, app shell restyle, new landing page |
| 14   | **Setup for any goal:** new 3-question onboarding + Settings; profile fields migration                                                       |
| 15   | **Campaigns:** targets → campaigns migration, campaign list and 4-step wizard shell, nav renamed                                             |
| 16   | **Contacts upload:** CSV/Excel parsing, column mapping, validation, dedupe, suppression check, manual add, imports summary                   |
| 17   | **Write:** template mode with merge fields + preview; AI mode with goal-aware prompt; quality check; Haiku default                           |
| 18   | **Review & send:** batch review table, approve/edit/skip, send approved through the existing send gate with scheduling beyond today's cap    |
| 19   | **Follow-ups & replies:** campaign-level follow-ups (template/AI), goal-neutral reply labels, unsubscribe → suppression                      |
| 20   | **Today & Results:** reworked Today, per-campaign results, CSV export; hide job-seeker features                                              |
| 21   | **Polish & launch prep:** empty states, phone layouts, tests, updated README/SETUP/DEPLOY, private beta checklist                            |

Each step: tests for critical logic, typecheck/lint/build green, screenshots for the owner.

## 10. Launch (owner side)

1. Supabase + Google sign-in: done. Add Gmail scopes to the Google project (free).
2. Optional: Anthropic key with ~$5 credit (Haiku).
3. Deploy to Vercel (`docs/DEPLOY.md`); background jobs via Inngest free tier.
4. Private beta: 10–20 users, Google test-user list.

**Cost to launch:** ₹0 in template mode; about ₹440 ($5) with AI.

## 11. Success measures

- First email sent within 15 minutes of sign-up.
- Reply rate ≥ 10% on first emails.
- Beta users return weekly unprompted.
- 3+ beta users say they would pay.

## 12. Left to the builder

Exact column-mapping UI, CSV/Excel parsing library choice, send spacing interval, wording of
goal presets, and component-level details, following the brand system above.
