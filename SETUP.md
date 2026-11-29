# Setup guide

Follow in order. Total time: about 1 hour.

## 1. Deploy on Vercel (demo mode)

1. Sign up at vercel.com with GitHub.
2. **Add New → Project → Import** the `preipostakes.com` repository → **Deploy**.
3. You get a link like `preipostakes.vercel.app`, already working in demo mode.

## 2. Supabase (database + login)

1. supabase.com → **New project** (region: Mumbai `ap-south-1`). Save the database password.
2. **SQL Editor → New query**: paste all of `supabase/schema.sql` → **Run**. Then paste `supabase/seed.sql` → **Run**.
3. **Project Settings → API**: copy `Project URL`, `anon public` key and `service_role` key.
4. In Vercel → **Settings → Environment Variables** add `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY`, `SUPABASE_SERVICE_ROLE_KEY`, `NEXT_PUBLIC_SITE_URL` → **Redeploy**.
5. **Authentication → URL Configuration**: Site URL = your site; add `https://<your-site>/auth/callback` to Redirect URLs.

## 3. Google sign-in

1. console.cloud.google.com → new project → **APIs & Services → OAuth consent screen** (External, app name PreIPOStakes, add logo and privacy-policy link `/legal/privacy`).
2. **Credentials → Create credentials → OAuth client ID → Web application**.
   Authorised redirect URI: `https://<your-supabase-ref>.supabase.co/auth/v1/callback` (shown in Supabase → Authentication → Providers → Google).
3. Paste the Client ID and Secret into Supabase → **Authentication → Providers → Google** → Enable.

## 4. Make yourself admin

Log in once on the site, then in Supabase **SQL Editor** run:

```sql
update public.profiles set role = 'admin' where email = 'you@example.com';
```

Roles: `admin`, `editor` (content), `sales` (enquiries). The **Admin panel** button appears in the dashboard.

## 5. Razorpay

1. Create the account in the client's business name; complete KYC. Business type: subscriptions for research and education content.
2. Stay in **Test Mode** first. **Subscriptions → Plans → Create** four plans:
   Pro monthly ₹499 · Pro yearly ₹4,999 · Elite monthly ₹1,499 · Elite yearly ₹14,999. Copy each Plan ID.
3. **Account & Settings → API Keys** → generate keys.
4. **Webhooks → Add**: URL `https://<your-site>/api/razorpay/webhook`, a secret of your choice, events: `subscription.activated`, `subscription.charged`, `subscription.cancelled`, `subscription.halted`, `subscription.completed`, `payment.failed`.
5. Add to Vercel: `RAZORPAY_KEY_ID`, `RAZORPAY_KEY_SECRET`, `RAZORPAY_WEBHOOK_SECRET`, the four `RAZORPAY_PLAN_…` IDs → Redeploy.
6. Test a purchase with Razorpay's test card/UPI; your dashboard should show Pro/Elite. Then switch to Live keys.

## 6. Domain

Vercel → **Settings → Domains → Add** `preipostakes.com` and `www.preipostakes.com`. In Cloudflare DNS add the records Vercel shows (set the proxy to **DNS only** / grey cloud). Update `NEXT_PUBLIC_SITE_URL` and the Supabase/Google redirect URLs to the real domain.

## 7. Adding content (until the content editor ships)

Supabase → **Table Editor**:

- **companies**: edit `about`, `business_model`, `valuation_text`, `ipo_status`, `min_lot`, `logo_url`. Changing `indicative_price` automatically records price history.
- **company_people**: board and key people (members only).
- **posts**: `type` = `news` | `insight` | `story` | `case_study`. Fill `slug` (e.g. `zepto-files-drhp`), `title`, `summary`, `body` (blank line between paragraphs), `source_url`, `company_id`, `is_premium`. For stories, tick `consent_on_file` only after you hold the investor's written consent and proof of trade.
