# Staging & QA Testing Site Setup

This runbook sets up and verifies the hosted staging / QA deployment of **veris-helpdesk**.

## Architecture Overview

- **Hosting**: Dedicated Vercel project tracking the `dev` branch, serving an unlisted `*.vercel.app` URL with `NOINDEX=true` (`X-Robots-Tag: noindex, nofollow, noarchive` and `robots.txt` disallowing `/`).
- **Database & Storage**: Isolated staging Supabase project with all migrations from `supabase/migrations/` pushed via the Supabase CLI (including the private `attachments` bucket and RLS policies).
- **Rate Limiting**: Separate free-tier Upstash Redis database for staging so login, OTP, and ticket-submission limits are exercised in isolation.
- **CAPTCHA**: Real Cloudflare Turnstile widget scoped to the staging `*.vercel.app` hostname.
- **Email**: Reused team dev Gmail SMTP credentials (`GMAIL_USER` / `GMAIL_APP_PASSWORD`), with `ADMIN_NOTIFICATION_EMAIL` routed to a single QA inbox address and `APP_BASE_URL` pointing to the staging URL.
- **Attachment Cleanup**: Scheduled GitHub Actions workflow (`.github/workflows/cleanup-reply-attachments-staging.yml`) running `npm run cleanup:reply-attachments` every 15 minutes (and manually via `workflow_dispatch`).

---

## Step 1 — Provision Staging Supabase Project

1. In the Supabase Dashboard, create a **new** project dedicated to staging (do not share production or personal dev databases).
2. Link this repo to the staging project and push all migrations from `supabase/migrations/`:

   ```bash
   npx supabase login
   npx supabase link --project-ref <staging-project-ref>
   npx supabase db push --dry-run
   npx supabase db push
   ```

3. Confirm in the Supabase Dashboard that:
   - Tables exist: `admins`, `tickets`, `messages`, `attachments`, `otp_verifications`, `notifications`, and `reply_attachment_cleanup_jobs`.
   - RLS policies and database functions/RPCs from `supabase/migrations/` are applied.
   - Storage contains the private `attachments` bucket (10 MB limit, restricted MIME types).
4. Record:
   - `SUPABASE_URL` (Project Settings → API → Project URL)
   - `SUPABASE_SECRET_KEY` (Project Settings → API → `service_role` / secret key — server-side only)

---

## Step 2 — Provision Staging Upstash Redis

1. In Upstash Console, create a **new** free-tier Redis database for staging.
2. Record:
   - `UPSTASH_REDIS_REST_URL`
   - `UPSTASH_REDIS_REST_TOKEN` (must have write access for rate limiting)
3. Verify the connection and write permissions using the staging credentials:

   **PowerShell:**
   ```powershell
   $env:UPSTASH_REDIS_REST_URL="https://<staging-upstash-url>"
   $env:UPSTASH_REDIS_REST_TOKEN="<staging-upstash-token>"
   node scripts/check-upstash.cjs
   ```

   **Bash:**
   ```bash
   UPSTASH_REDIS_REST_URL="https://<staging-upstash-url>" \
   UPSTASH_REDIS_REST_TOKEN="<staging-upstash-token>" \
   node scripts/check-upstash.cjs
   ```

   Expected output: `Upstash connection and rate-limit writes verified.`

---

## Step 3 — Create Cloudflare Turnstile Widget

1. In the Cloudflare Dashboard → **Turnstile** → **Add widget**.
2. Add your staging Vercel hostname: `<your-staging-project>.vercel.app`.
   - (If you have not created the Vercel project yet, finish Step 4's project import first or add the hostname once Vercel assigns the URL.)
3. Choose the widget mode (e.g., Managed).
4. Record:
   - `NEXT_PUBLIC_TURNSTILE_SITE_KEY`
   - `TURNSTILE_SECRET_KEY`

---

## Step 4 — Create Dedicated Vercel Staging Project

1. In Vercel, import `Atlas-VSU/veris-helpdesk` as a **new** project (e.g., `veris-helpdesk-staging`).
2. Go to **Project Settings → Git → Production Branch** and set it to `dev`.
3. Generate a fresh `JWT_SECRET` for staging (do not reuse production secrets):

   ```bash
   node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"
   ```

4. Add the following environment variables under **Project Settings → Environment Variables** (for Production, since `dev` is this project's Production Branch):

   | Variable | Value / Source | Notes |
   | --- | --- | --- |
   | `SUPABASE_URL` | Staging Supabase Project URL | From Step 1 |
   | `SUPABASE_SECRET_KEY` | Staging Supabase secret / `service_role` key | Server-side only |
   | `JWT_SECRET` | Fresh 32-byte hex string | Signs `client_session` and `admin_session` cookies |
   | `UPSTASH_REDIS_REST_URL` | Staging Upstash REST URL | Required in production builds for login/OTP rate limiting |
   | `UPSTASH_REDIS_REST_TOKEN` | Staging Upstash REST token | Write-capable token |
   | `GMAIL_USER` | Team dev Gmail address | Reused from team dev setup |
   | `GMAIL_APP_PASSWORD` | Team dev Gmail App Password | Not the regular Google account password |
   | `ADMIN_NOTIFICATION_EMAIL` | Single QA/team inbox email | Must be **one** valid email address (`lib/ticket-email.ts` validates with `z.email()`; comma-separated lists fail) |
   | `APP_BASE_URL` | `https://<your-staging-project>.vercel.app` | Used to build links in confirmation, reply, and alert emails |
   | `NEXT_PUBLIC_TURNSTILE_SITE_KEY` | Staging Turnstile site key | From Step 3 |
   | `TURNSTILE_SECRET_KEY` | Staging Turnstile secret key | From Step 3 |
   | `NOINDEX` | `true` | Enables `X-Robots-Tag: noindex, nofollow, noarchive` and `robots.txt` `Disallow: /` |

5. Trigger a deployment from `dev` and confirm the build succeeds.

---

## Step 5 — Seed QA Admin Account (and Optional Sample Tickets)

Run `scripts/seed-staging-admin.cjs` against the staging Supabase project. The script upserts the admin by email (safe to re-run) and never prints passwords or keys.

**PowerShell:**
```powershell
$env:SUPABASE_URL="https://<staging-project-ref>.supabase.co"
$env:SUPABASE_SECRET_KEY="<staging-supabase-secret-key>"
$env:SEED_ADMIN_EMAIL="qa-admin@example.com"
$env:SEED_ADMIN_PASSWORD="<strong-qa-password>"
$env:SEED_ADMIN_NAME="QA Admin"
npm run seed:admin
```

To also insert 3 sample tickets (`new`/`high`, `in_progress`/`medium`, `resolved`/`low`) for `qa-client@example.com`:
```powershell
npm run seed:admin -- --with-sample-tickets
```

**Bash:**
```bash
SUPABASE_URL="https://<staging-project-ref>.supabase.co" \
SUPABASE_SECRET_KEY="<staging-supabase-secret-key>" \
SEED_ADMIN_EMAIL="qa-admin@example.com" \
SEED_ADMIN_PASSWORD="<strong-qa-password>" \
SEED_ADMIN_NAME="QA Admin" \
npm run seed:admin -- --with-sample-tickets
```

Optional flags: `--email`, `--password`, `--name`, `--sample-email <email>`, `--force-samples`, `--help`.

---

## Step 6 — Enable Reply-Attachment Cleanup in GitHub Actions

1. Open the GitHub repository → **Settings → Secrets and variables → Actions**.
2. Add two repository secrets:
   - `STAGING_SUPABASE_URL` — staging `SUPABASE_URL`
   - `STAGING_SUPABASE_SECRET_KEY` — staging `SUPABASE_SECRET_KEY`
3. Go to **Actions → Staging Reply Attachment Cleanup → Run workflow** to verify a manual run passes.
   - Until both secrets are configured, the scheduled workflow skips cleanly without failing.

---

## Step 7 — End-to-End QA Smoke-Test Checklist

Run these checks against `https://<your-staging-project>.vercel.app`:

- [ ] **Indexing protection**:
  - `GET /robots.txt` returns `User-Agent: *` and `Disallow: /`.
  - Response headers on `/` include `X-Robots-Tag: noindex, nofollow, noarchive`.
- [ ] **Landing & navigation**:
  - `/` loads cleanly with no console errors; links to Submit Ticket, Track Tickets / Verify, FAQ, and Privacy Policy work.
- [ ] **Submit Ticket + Turnstile + Attachment**:
  - Complete the real Cloudflare Turnstile widget.
  - Submit a ticket with a valid attachment (JPG, PNG, or PDF, ≤ 10 MB).
  - Confirmation page displays a generated ticket number (`TCK-YYYY-NNNNN`).
  - Client inbox receives the confirmation email with links pointing to `APP_BASE_URL` (staging URL).
  - `ADMIN_NOTIFICATION_EMAIL` inbox receives the new-ticket admin alert with submitter, subject, priority, and ticket number.
- [ ] **Client OTP verification & reply**:
  - Visit `/verify`, request an OTP for the email used above, and confirm the 6-digit code arrives.
  - Verify the code → redirected to `/tickets`; open `/tickets/<ticketNumber>`.
  - Download the submission attachment and post a client reply (optionally with an attachment).
- [ ] **Admin login, dashboard & reply**:
  - Visit `/admin/login` and sign in with the seeded QA admin account.
  - `/admin/dashboard` displays accurate counts and the Notifications Inbox shows the new ticket and client reply.
  - Open `/admin/tickets/<ticketNumber>`, change status/priority, and send an admin reply with an attachment.
  - Client inbox receives the reply email with the staging URL.
- [ ] **Rate limiting sanity check**:
  - Confirm login/OTP endpoints respond normally (no `500` Upstash configuration errors).
  - Optionally exceed the login quota (5/min per IP) and verify a `429` response is returned.
- [ ] **Cleanup workflow**:
  - Confirm the manual run of **Staging Reply Attachment Cleanup** in GitHub Actions succeeded with `failed: 0`.
