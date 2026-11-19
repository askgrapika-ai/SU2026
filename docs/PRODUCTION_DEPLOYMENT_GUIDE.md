# Production Deployment Guide — Bharatiya Samskruti Utsav 2026

**Target Infrastructure:** Vercel (Edge Web Hosting) + Supabase (PostgreSQL Database & Auth)  
**Repository Branch:** `master`  
**Timezone Standard:** `Asia/Kolkata` (Indian Standard Time)  

---

## 1. Prerequisites Checklist
- GitHub repository with committed master branch.
- Supabase production project created in India (Mumbai / `ap-south-1`) region.
- Vercel production team / account connected to GitHub.
- Custom domain DNS records (`utsav2026.akonditrust.com` or `akonditrust.com`).

---

## 2. Supabase Production Setup

### Step 1: Create Supabase Project
1. Log in to [supabase.com](https://supabase.com).
2. Click **New Project** &rarr; select Organization **Akondi Simhachalam Services Trust**.
3. Name: `bsu-2026-production`.
4. Region: **AWS Mumbai (`ap-south-1`)** for lowest latency in Visakhapatnam / Andhra Pradesh.
5. Generate a secure database password and record it in Trust password vault.

### Step 2: Apply Migrations (1 to 13)
In the Supabase SQL Editor, execute the migration scripts sequentially from `supabase/migrations/`:
1. `20261118000001_initial_foundation.sql`
2. `20261118000002_authentication_and_rbac.sql`
3. `20261118000003_institution_management.sql`
4. `20261118000004_student_management.sql`
5. `20261118000005_registration_management.sql`
6. `20261118000006_teacher_management.sql`
7. `20261118000007_competition_and_venue_management.sql`
8. `20261118000008_event_days_and_venue_scheduling.sql`
9. `20261118000009_registration_cutoff_automation.sql`
10. `20261118000010_attendance_management.sql`
11. `20261118000011_reports_and_analytics.sql`
12. `20261118000012_live_competition_management.sql`
13. `20261118000013_live_information_display.sql`

*Or run automated migration deployment via Supabase CLI:*
```bash
supabase link --project-ref <your-project-ref>
supabase db push
```

### Step 3: Obtain API Credentials
Navigate to **Project Settings &rarr; API**:
- **Project URL:** `https://<project-ref>.supabase.co`
- **anon / public key:** Copy JWT token (safe for browser exposure).
- **service_role key:** Secure in Trust vault (NEVER commit or expose to frontend).

---

## 3. Vercel Production Deployment

### Step 1: Import Project from GitHub
1. Log in to [vercel.com](https://vercel.com).
2. Click **Add New &rarr; Project** &rarr; Select `SU2026` / `bharatiya-samskruti-utsav-2026`.
3. Framework Preset: **Next.js**.
4. Root Directory: `./`.

### Step 2: Configure Environment Variables
Under **Settings &rarr; Environment Variables**, add:

| Key | Value | Environment |
| :--- | :--- | :---: |
| `NEXT_PUBLIC_SUPABASE_URL` | `https://<your-project-ref>.supabase.co` | Production, Preview |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | `<your-production-anon-key>` | Production, Preview |
| `NEXT_PUBLIC_APP_TIMEZONE` | `Asia/Kolkata` | Production, Preview, Dev |

### Step 3: Deploy & Verify Build
1. Click **Deploy**.
2. Vercel executes `npm run build`:
   - Validates TypeScript types (`tsc --noEmit`).
   - Compiles 90 App Router routes.
   - Attaches security headers from `next.config.ts`.
3. Deployment completes in ~45 seconds.

---

## 4. Custom Domain & SSL Configuration
1. In Vercel Project Settings, navigate to **Domains**.
2. Add your custom domain: `utsav2026.akonditrust.com` (or `akonditrust.com`).
3. Add CNAME record at your DNS provider:
   - Type: `CNAME`
   - Name: `utsav2026`
   - Value: `cname.vercel-dns.com`
4. Vercel automatically provisions a free, auto-renewing Let's Encrypt SSL/TLS certificate.

---

## 5. Post-Deployment Verification Checklist
- [ ] Open `https://<production-domain>/login` &rarr; verify SSL pad lock and admin login.
- [ ] Open `https://<production-domain>/display/main` on a separate device without logging in.
- [ ] Verify IST digital clock accurately matches wall clock.
- [ ] Test spot registration submission and sequence token generation.
- [ ] Verify automatic registration cutoff countdown on `/registrations/control`.
- [ ] Confirm HTTP security headers using `curl -I https://<production-domain>/display/main`.
