# SofaOff v2 — FMP Leave Management

Leave management for the FMP team. Built on React, Supabase, Resend, and Vercel.

---

## What you'll need (all free)

| Service | What for | Link |
|---------|----------|------|
| Supabase | Database + Auth | supabase.com |
| Resend | Email notifications | resend.com |
| Vercel | Hosting | vercel.com |
| GitHub | Code repo | github.com |

---

## Step 1 — Supabase setup (15 min)

1. Go to **supabase.com** → New project → name it `sofaoff`
2. Wait for it to provision (~2 min)
3. Go to **SQL Editor** → paste the full contents of `supabase/migrations/001_schema.sql` → Run
4. Go to **Authentication → Email Templates** → edit the "Magic Link" template subject to: `Sign in to SofaOff`
5. Go to **Authentication → URL Configuration** → add your Vercel URL to "Redirect URLs" (do this after Step 4)
6. Go to **Project Settings → API** → copy:
   - `Project URL` → this is your `VITE_SUPABASE_URL`
   - `anon public` key → this is your `VITE_SUPABASE_ANON_KEY`

---

## Step 2 — Resend setup (10 min)

1. Go to **resend.com** → sign up → Dashboard
2. Go to **Domains** → Add domain → enter `furnituremarketingpros.com`
3. Add the DNS records they show you (usually 3 records — takes ~10 min to verify)
4. Go to **API Keys** → Create API key → copy it (this is your `RESEND_API_KEY`)

> **While DNS is verifying:** You can test with `onboarding@resend.dev` as the FROM address — just change `FROM_EMAIL` in the edge function temporarily.

---

## Step 3 — Deploy the edge function (5 min)

Install Supabase CLI if you haven't:
```bash
npm install -g supabase
supabase login
supabase link --project-ref YOUR_PROJECT_REF
```

Set the Resend secret:
```bash
supabase secrets set RESEND_API_KEY=your_resend_api_key_here
```

Deploy the function:
```bash
supabase functions deploy notify-leave
```

---

## Step 4 — Push to GitHub & deploy on Vercel (10 min)

1. Create a new private repo on GitHub (e.g. `fmp-sofaoff`)
2. Push this code:
   ```bash
   git init
   git add .
   git commit -m "SofaOff v2"
   git remote add origin https://github.com/YOUR_USERNAME/fmp-sofaoff.git
   git push -u origin main
   ```
3. Go to **vercel.com** → New Project → Import from GitHub → select `fmp-sofaoff`
4. Add environment variables:
   - `VITE_SUPABASE_URL` = your Supabase project URL
   - `VITE_SUPABASE_ANON_KEY` = your Supabase anon key
5. Deploy → Vercel gives you a URL like `sofaoff.vercel.app`
6. Go back to Supabase → Authentication → URL Configuration → add that Vercel URL to Redirect URLs

---

## Step 5 — Add your team (5 min)

Each team member signs in by entering their work email on the app. They'll get a magic link — click it, they're in. Their profile is auto-created.

**Set manager roles:** After Ola and Ahmet sign in for the first time, run this in Supabase SQL Editor:
```sql
UPDATE public.profiles
SET role = 'manager'
WHERE email IN (
  'ola@furnituremarketingpros.com',
  'ahmet@furnituremarketingpros.com'
);
```

---

## Leave allowances (per year)

| Type | Days |
|------|------|
| Annual leave | 12 |
| Public holidays | 8 |
| Sick leave | 14 |
| Birthday leave | 1 |

To change allowances, edit the `init_leave_balances` function in Supabase SQL Editor.

---

## How it works

- **Team member** signs in → sees their balance → submits a request
- **Ola gets an email** instantly with the request details and a link to review
- **Ola approves or rejects** in the app → team member gets an email confirmation
- **Team calendar** shows all approved leave in a monthly view
- **Balances update automatically** when leave is approved

---

## Local development

```bash
npm install
cp .env.example .env
# Fill in .env with your Supabase values
npm run dev
```

---

## Updating leave balances manually

If you need to manually adjust someone's balance, run in Supabase SQL Editor:
```sql
UPDATE public.leave_balances
SET used_days = X
WHERE user_id = (SELECT id FROM profiles WHERE email = 'person@furnituremarketingpros.com')
  AND leave_type = 'annual'
  AND year = 2026;
```
