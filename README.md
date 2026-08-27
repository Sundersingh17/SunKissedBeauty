# SunKissed Beauty — Website

Full-stack Next.js implementation of the SunKissed Beauty booking site: public marketing
pages, a real booking flow, Razorpay deposit payments, an admin dashboard, and the
production-hardening layer (rate limiting, double-booking protection, legal pages) needed
before taking real customer payments.

## Stack

- Next.js 14 (App Router) + TypeScript
- Tailwind CSS
- PostgreSQL + Prisma ORM
- NextAuth (credentials) for the admin dashboard
- Razorpay Checkout for deposits
- Upstash Redis for rate limiting the public booking/contact endpoints
- n8n webhooks for email automation (confirmation, admin alert, appointment reminders)

## 1. Install dependencies

```bash
npm install
```

## 2. Set up the database

Create a free Postgres instance (Neon or Supabase both work well). **On Supabase specifically,
use the pooled/session connection string** (host looks like `aws-0-<region>.pooler.supabase.com`),
not the direct `db.<project>.supabase.co` host — the direct host is IPv6-only and fails to
connect on most home networks.

```bash
cp .env.example .env
# edit .env and set DATABASE_URL to your connection string
npx prisma generate
npx prisma migrate dev --name init
npm run prisma:seed
```

The seed script creates:
- The five core services (Manicure, Pedicure, Facial, Bridal Makeup, Custom Package)
- The Silver / Gold / Platinum packages
- One admin user (email/password come from `ADMIN_SEED_EMAIL` / `ADMIN_SEED_PASSWORD` in `.env`)

**Also run this once**, directly in the Supabase SQL Editor (or via `psql`) — it's a partial
unique index that Prisma's schema syntax can't express, and it's the database-level backup
for the double-booking guard described below:

```sql
-- from prisma/manual-sql/booking-slot-unique-index.sql
CREATE UNIQUE INDEX IF NOT EXISTS booking_active_slot_unique
ON "Booking" ("bookingDate", "startTime")
WHERE status IN ('PENDING', 'CONFIRMED');
```

## 3. Configure Razorpay (test mode first)

1. Sign up at [dashboard.razorpay.com](https://dashboard.razorpay.com) — no business KYC
   needed to get test keys and build against them.
2. Confirm the dashboard is in **Test Mode** (toggle, usually top-right).
3. Settings → API Keys → Generate Test Key. Copy both the **Key Id** and **Key Secret**
   immediately — the secret is only shown once.
4. Put them in `.env`:
   ```
   RAZORPAY_KEY_ID="rzp_test_xxxxxxxxxxxx"
   RAZORPAY_KEY_SECRET="your_test_secret"
   ```
5. **Webhook (server-side backup confirmation):** Settings → Webhooks → Add New Webhook.
   - URL: `https://yourdomain.com/api/razorpay/webhook` (needs a public URL — use a tool like
     `ngrok` to test this locally, or just verify it once deployed)
   - Active events: `payment.captured`
   - Copy the webhook secret shown there into `.env` as `RAZORPAY_WEBHOOK_SECRET`
     (this is a *different* secret from `RAZORPAY_KEY_SECRET` above)

Test payments use Razorpay's [published test card/UPI numbers](https://razorpay.com/docs/payments/payments/test-card-upi-details/)
— no real money moves in test mode.

## 4. Configure rate limiting (Upstash)

The booking and contact endpoints are rate-limited (5 requests/minute per IP) to blunt basic
spam/bot abuse. This needs Upstash Redis because serverless/edge deployments (Vercel, and
some configurations of Render, Netlify, etc.) don't share memory between invocations, so an
in-memory counter wouldn't work reliably in production — Upstash works the same way
regardless of which platform you deploy to.

1. Sign up at [upstash.com](https://upstash.com) (free tier is enough), create a Redis database.
2. Copy the **REST URL** and **REST Token** into `.env`:
   ```
   UPSTASH_REDIS_REST_URL="https://xxx.upstash.io"
   UPSTASH_REDIS_REST_TOKEN="xxx"
   ```

If you skip this step, rate limiting is simply disabled (requests are never blocked) — fine
for local development, but set it up before taking real traffic.

## 5. Configure NextAuth

```bash
node -e "console.log(require('crypto').randomBytes(32).toString('base64'))"
```
Put the output in `NEXTAUTH_SECRET`.

## 6. Run locally

```bash
npm run dev
```

- Public site: http://localhost:3000
- Admin login: http://localhost:3000/admin/login (seeded credentials — **change this password
  before going live**, see the checklist below)

## 7. n8n automation

Import the three workflow files (if you were given `n8n-workflow-*.json` files separately) or
build them manually. The app calls these webhooks:

| Env var | Fired when | What it should do |
|---|---|---|
| `N8N_BOOKING_CREATED_WEBHOOK` | A booking is created | Email the customer a confirmation, email the studio a new-booking alert |
| `N8N_CONTACT_LEAD_WEBHOOK` | The contact form is submitted | Email the studio about the new inquiry |
| *(polled, not pushed)* `N8N_AUTOMATION_SECRET` | n8n's Schedule Trigger polls `/api/automation/reminders` every 15 min | Emails customers whose appointment starts in the next 30–60 minutes |
| *(polled, not pushed)* `N8N_AUTOMATION_SECRET` | n8n's Schedule Trigger polls `/api/automation/review-requests` (same schedule works fine) | Emails customers a "leave a review" link, ~1 day after their appointment |

Booking/contact webhook calls are fire-and-forget — if n8n is unreachable, the booking or
contact submission still succeeds; only the automation step is skipped (and logged).

Booking confirmation itself (marking a booking `CONFIRMED` + `DEPOSIT_PAID`) happens via
**both** `/api/razorpay/callback` (Razorpay POSTs here server-to-server right after payment,
regardless of whether the customer's browser stayed on the page or bounced through a UPI
app/bank page) and `/api/razorpay/webhook` (an independent server-side confirmation from
Razorpay's own webhook system) — n8n is purely for the messaging layer on top, not for
confirming payments.

**Timezone note:** the reminders logic compares appointment times against the server's clock.
Set `TZ="Asia/Kolkata"` (or your studio's timezone) as an environment variable in production —
most hosts default the server clock to UTC otherwise, which would silently shift every
reminder by several hours. Where you set this varies by host: Vercel and Render both expose
it as a project/service environment variable in their dashboard, same as any other `.env` key.

**Reviews:** customers can leave a review at `/review/[bookingId]` — either via the link
n8n emails them (see the table above) or a "Leave a review" link that appears on their own
past bookings under `/account`. Submitted reviews land in the same `Testimonial` table your
admin panel already manages, with `approved: false` — nothing goes live on the site until
you approve it from the admin testimonials panel, exactly like a testimonial you'd enter
yourself. This required two new nullable columns on `Booking` (`reviewRequestedAt`,
`reviewSubmittedAt`) and one new nullable, unique column on `Testimonial` (`bookingId`) —
run `npx prisma db push` (with `DIRECT_URL` set, per the deploy section below) after
pulling this change.

## 8. Legal pages

Three pages exist at `/privacy-policy`, `/terms`, and `/refund-policy`, linked from the
footer. **They're templates with `[REPLACE ...]` placeholders — fill in your real business
details, contact info, and actual cancellation windows before publishing.** These pages
matter beyond just covering yourself legally: Razorpay's activation review (see below)
specifically checks for a working refund/cancellation policy before approving live payments.

## 9. Deploy

This is a standard Next.js app (`next build` / `next start`, no platform-specific config) —
it runs the same way on Vercel, Render, Railway, Fly.io, a plain VPS, or anywhere else that
runs Node. Pick whichever you're already comfortable with; nothing in this codebase assumes
a specific host.

- **Frontend/backend**: any Node host that runs `npm run build && npm run start`. Vercel
  deploys a Next.js App Router project with zero config; other hosts (Render, Railway, etc.)
  just need those two commands as the build/start commands and a Node 18+ runtime.
- **Database**: there's no `prisma/migrations` folder in this project — schema changes are
  applied with `npx prisma db push` against the production `DATABASE_URL` rather than
  `prisma migrate deploy`. Also re-run the manual SQL index from step 2 against production
  after the first push — `db push` won't apply it for you, since it's a partial index Prisma's
  schema syntax can't express (see the comment in that SQL file for why).
- **Environment variables**: set every key from `.env.example` in your host's project/service
  settings — never commit `.env` itself. Don't forget `TZ`.
- **Cron/scheduled jobs**: this app doesn't rely on any platform's built-in cron — appointment
  reminders are driven entirely by n8n's Schedule Trigger polling `/api/automation/reminders`
  (see step 7), so there's nothing extra to configure on the host side for that to work.

## 10. If the site feels slow or laggy locally

`npm run dev` is inherently much slower than production — it recompiles routes on first
visit, skips minification, and includes React's dev-mode overhead. **Before assuming
something's wrong, compare against a real production build:**
```bash
npm run build
npm run start
```
If it feels noticeably snappier, the slowness you saw was mostly `next dev` overhead —
your actual deployed site won't have it.

Beyond that, this codebase includes real fixes, not just "it's dev mode":
- Home/Services/Packages pages use ISR (`export const revalidate = 60`) instead of
  querying the database on every single request — they're cached and served instantly,
  regenerating quietly in the background at most once a minute.
- The hero and About images use `next/image`, which lazy-loads and serves properly
  sized/compressed images instead of full-resolution files.

**On Windows specifically:** if you've moved this project between folders, re-add a
Windows Defender exclusion for whatever the *current* project path is — Defender
re-scanning every file on every save is one of the more common causes of Next.js dev
mode feeling unusually sluggish on Windows:
```powershell
Add-MpPreference -ExclusionPath "C:\path\to\your\current\project\folder"
```
(Run PowerShell as Administrator for this to take effect.)

## 11. Going live — checklist

**Before requesting Razorpay activation (to accept real payments):**
- [ ] Complete Razorpay's KYC (PAN, bank account, business proof if registered, or personal
      ID if operating as an individual) under their Activation flow
- [ ] Site is deployed to a real, public domain (not `localhost`)
- [ ] Privacy Policy, Terms, and Refund Policy pages are filled in with real details, not
      placeholders, and reachable from the footer
- [ ] Pricing is clearly visible on the Services/Packages pages (already done)
- [ ] Contact information (email/phone) is real and checked regularly
- [ ] Swap `RAZORPAY_KEY_ID`/`RAZORPAY_KEY_SECRET` for your **Live** mode keys once
      Razorpay approves activation — test keys never charge real money, live keys do

**Before opening the site to real traffic, regardless of Razorpay:**
- [ ] Change the admin password away from the `ADMIN_SEED_EMAIL`/`ADMIN_SEED_PASSWORD`
      default (either reseed with new values, or add a "change password" flow)
- [ ] Confirm the Upstash rate limiter is configured (step 4) — not just left disabled
- [ ] Confirm the manual SQL unique index (step 2) has been applied to production
- [ ] Confirm the Razorpay webhook (step 3.5) is registered against your production URL
- [ ] Test the full flow end-to-end against production: book → pay a real small amount →
      confirm the booking shows CONFIRMED in the admin dashboard → confirm both emails arrive

## What's built vs. what's next

Built:
- Public services/packages pages backed by the database
- Full booking flow → real `Booking`/`Customer` records → Razorpay deposit checkout
- Double-booking protection: an application-level check plus a database-level unique index
- Razorpay payment confirmation via both a server-to-server callback (works even if the
  customer's browser closes mid-flow, e.g. bouncing through a UPI app) and an independent
  webhook as a second confirmation path
- Customer accounts (OTP-based sign-in/sign-up, no passwords) with self-service booking
  cancel/reschedule, saved favorites, loyalty points, and referral rewards
- Gallery and testimonials admin CRUD (Cloudinary-backed image uploads for gallery)
- Post-appointment review flow: automated request ~1 day after the appointment, or
  self-serve from `/account` — submissions feed the existing testimonials approval queue
- Rate limiting on the public booking and contact endpoints (Upstash-backed)
- Admin dashboard (protected by NextAuth) with live stats and status updates
- Contact form → `ContactLead` record + n8n notification hook
- Appointment-reminder automation endpoint (`/api/automation/reminders`), polled by n8n
- Privacy Policy / Terms / Refund Policy pages (template content — needs real details filled in)
- Full visual design system ported from the original prototype: shared `Header`/`Footer`,
  the vanity-mirror hero motif with animated bulbs, About/Gallery/Testimonials/FAQ sections

Not yet built:
- Blog admin CRUD (`BlogPost` model exists in `schema.prisma`, no admin UI to manage it yet
  — gallery and testimonials both got their own admin CRUD, this is the one content type
  still missing it)
- WhatsApp/SMS *outbound* automation nodes inside n8n (the reminder/confirmation workflows
  only send email today) — separately, `/api/whatsapp/incoming` is a real, live Twilio
  webhook handling *inbound* messages (a menu bot for booking status, FAQs, etc.), so
  WhatsApp isn't entirely unbuilt, just one-directional so far
- SEO metadata per page (currently only set at the root layout level, not per-route)
- Real studio photography (hero/about/gallery currently use placeholder Unsplash images)

Already built, just needs turning on:
- Error monitoring (Sentry) — the code is wired up (`src/lib/reportError.ts`, plus
  `global-error.tsx` for client-side crashes), but does nothing until you set `SENTRY_DSN`
  and `NEXT_PUBLIC_SENTRY_DSN` (see `.env.example`) — until then it just logs to the
  console exactly as it always has, so there's no downside to leaving it unconfigured for
  now if you're not ready to set up a Sentry account yet.
