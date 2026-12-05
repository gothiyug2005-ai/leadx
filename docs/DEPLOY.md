# Putting LeadX online

This guide takes LeadX from GitHub to a live address on Vercel. It takes about
an hour the first time. Account and key details for each service are in
[SETUP.md](./SETUP.md); this page covers the order to do things in and how to
check it worked.

## Before you start

You need accounts at GitHub (you have this), Vercel, Supabase and Google Cloud.
Inngest (background sending) is free and set up in step 4. Anthropic (AI) is
optional: without it LeadX works in template mode.

## 1. Create the database

Follow **SETUP.md §1**: create a Supabase project and run the files in
`supabase/migrations/` in order (or just the newest one if your database
already has the older ones). Leave the URL settings (step 5) for now; you
need the Vercel address first.

## 2. Import the project into Vercel

1. Sign in at https://vercel.com with your GitHub account.
2. Click **Add New → Project**, pick `leadx`, and click **Import**.
3. Vercel detects Next.js and pnpm on its own. Do not change the build settings.
4. Before clicking **Deploy**, open **Environment Variables** and add at least:

| Variable                               | Value                                            |
| -------------------------------------- | ------------------------------------------------ |
| `NEXT_PUBLIC_APP_URL`                  | `https://<your-project>.vercel.app`              |
| `NEXT_PUBLIC_SUPABASE_URL`             | from Supabase                                    |
| `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` | from Supabase                                    |
| `SUPABASE_SECRET_KEY`                  | from Supabase (secret)                           |
| `TOKEN_ENCRYPTION_KEY`                 | output of `openssl rand -base64 32`              |
| `USE_MOCK_PROVIDERS`                   | `false` once Gmail keys are in, otherwise `true` |

Leave `ENABLE_DEV_LOGIN` unset in production. It is ignored there anyway.

5. Click **Deploy**. When it finishes, note your address, e.g.
   `https://leadx.vercel.app`. If it differs from what you put in
   `NEXT_PUBLIC_APP_URL`, fix that variable and redeploy.

## 3. Point sign-in at the live address

1. In Supabase, **Authentication → URL Configuration**: set the Site URL to
   your Vercel address and add `https://<your-address>/**` to Redirect URLs.
2. Set up Google sign-in (**SETUP.md §2**).
3. Open your address, click **Get started**, and sign in with Google. You
   should land on the Today page.

## 4. Turn on sending

Add each key in Vercel (**Settings → Environment Variables**) and redeploy
(**Deployments → … → Redeploy**):

1. **Gmail** (SETUP.md §4): `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET`, and the
   Gmail redirect URI `https://<your-address>/api/gmail/callback`. Then each
   user connects in **Settings → Gmail**.
2. **Background jobs** (SETUP.md §5): install the **Inngest** integration from
   the Vercel marketplace. It sends the rest of each batch a few minutes apart,
   sends follow-ups, and checks for replies. Vercel's own cron on the free plan
   only runs once a day, which is too slow.
3. **AI, optional** (SETUP.md §3): `ANTHROPIC_API_KEY`. Uses Claude Haiku 5.5
   by default, which costs a few paise per email.

Settings → Connected services shows which ones LeadX can see.

## 5. Check it works

Do this once after each change above:

- [ ] Sign in with Google and answer the three setup questions.
- [ ] Create a campaign and upload a small CSV with **your own second email
      address** in it (and one row with a broken address, to see it skipped).
- [ ] Write the email, press **Save and write emails**, and review the draft.
- [ ] Approve it and press **Send**. It arrives in your second inbox from your
      Gmail.
- [ ] Reply from the second address. Within 10 minutes it shows under
      **Replies** with a suggested answer, and the follow-ups are cancelled.
- [ ] Reply "please remove me" to a second test email: the address appears on
      the never-email list in Settings.
- [ ] **Results** shows the send and the reply; **Download as spreadsheet**
      works.

## Good to know

- **Server location.** `vercel.json` runs LeadX in Vercel's Sydney region
  (`syd1`), next to the Supabase database, so each page's database lookups
  don't cross the world. If your Supabase project is in another region, change
  `regions` to the nearest Vercel region.
- **Scheduled emails need a background job.** Without Inngest (or a cron
  calling `/api/cron/run`), only the first email of a batch goes out; the rest
  and all follow-ups wait. The Review page shows a warning when this is
  missing. See "Background jobs" in `docs/SETUP.md`.

- **Database changes later.** When a future update adds a file to
  `supabase/migrations/`, run it in the Supabase SQL Editor (or
  `pnpm exec supabase db push`) before or right after deploying.
- **Gmail and Google review.** LeadX reads replies, which Google calls a
  "restricted" scope. Until Google verifies the app, only people you add as
  test users (up to 100) can connect Gmail, and they see an "unverified app"
  warning. Public launch needs Google verification and a yearly security
  assessment.
- **Costs.** Vercel, Supabase and Inngest have free tiers that fit early use
  (Vercel Pro, $20/month, is needed once you charge users). AI is
  pay-as-you-go and optional; every call is logged per user in the
  `api_usage` table.
- **Security.** Keys live only in Vercel's settings. Gmail tokens are
  encrypted in the database, every table is locked to its owner, and the
  daily send limit is enforced by the database itself.
