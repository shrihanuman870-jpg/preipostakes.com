# PreIPOStakes.com

**Learn & Earn**: the discovery platform for India's unlisted and pre-IPO companies.

Built with Next.js 16 (App Router) · Tailwind CSS 4 · Supabase (Google login, database, storage) · Razorpay Subscriptions · hosted on Vercel.

## What's in it

| Page | Path | Notes |
| --- | --- | --- |
| Home | `/` | Company of the day, upvote feed, daily news, plans |
| Companies | `/companies`, `/companies/[slug]` | Upvotes, watchlist, members-only price history and board, buy/sell enquiry form |
| Daily news | `/news` | Unlisted & pre-IPO news only |
| Insights | `/insights` | Research notes (facts, no buy/sell calls) |
| Success stories | `/stories` | Verified investor stories + company case studies |
| Learn | `/learn` | Academy course list |
| Plans | `/plans` | Explorer (free), Pro, Elite via Razorpay |
| Login | `/login` | Google + email link |
| Dashboard | `/dashboard` | Plan, profile, enquiries with status, watchlist |
| Expert calls | `/calls` | Book 30-min slots; Elite gets 1/month included, others pay via Razorpay |
| Leaderboard | `/leaderboard` | Most upvoted companies this week / month |
| Learn lessons | `/learn/[course]/[lesson]` | YouTube video + notes, progress tracking, first lesson free |
| Admin | `/admin/*` | Enquiries CRM, companies & prices, news & content, courses, calls, members & KYC |
| Legal | `/legal/terms`, `privacy`, `refund`, `risk` | Drafts for counsel review |

The site runs in **demo mode** until Supabase keys are added: it shows the 21 starter companies and turns login/payments off.

Setup steps: see [SETUP.md](./SETUP.md).

## Run locally

```bash
npm install
cp .env.example .env.local   # fill in keys
npm run dev                  # http://localhost:3000
```
