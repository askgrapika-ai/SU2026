# Database Backup & Disaster Recovery Plan — Bharatiya Samskruti Utsav 2026

**Organizer:** Akondi Simhachalam Services Trust (`akonditrust.com` • `98854 50524`)  
**Objective:** Safeguard student registrations, competition marks, attendance records, and schedule integrity against hardware failure, accidental deletion, or network catastrophe.  

---

## 1. Backup Strategy & Cadence

### Tier 1: Supabase Automated Cloud Backups
- **Frequency:** Daily automated snapshots.
- **Retention:** 7 days.
- **Point-in-Time Recovery (PITR):** Enables rolling back database state to any individual minute during the 3-day festival.

### Tier 2: Pre-Event Manual Cold Snapshot
- **Execution Date:** 16 December 2026 (Evening before Day 1).
- **Tool:** Supabase CLI or `pg_dump`.
- **Command:**
  ```bash
  # Dump complete schema and master catalog (institutions, classes, initial competitions)
  pg_dump -h db.<project-ref>.supabase.co -U postgres -d postgres -F c -b -v -f bsu2026_pre_event_freeze.dump
  ```
- **Storage:** Stored on encrypted USB drives held by the Trust President and Chief Coordinator.

### Tier 3: Daily Festival End-of-Day Exports
- **Execution Time:** 07:30 PM IST on 17, 18, and 19 December 2026.
- **Action:**
  1. Open **Reports & Analytics &rarr; Export Center** (`/reports/export`).
  2. Download Master Excel workbooks for:
     - All Student Registrations (`.xlsx`)
     - Complete Attendance Registers (`.xlsx`)
     - Competition Execution Status History (`.csv`)
  3. Save copies locally on the offline backup laptop.

---

## 2. Disaster Recovery Scenarios & Procedures

### Scenario A: Accidental Record Deletion
- **Protection:** Row Level Security (RLS) policies prevent unauthorized deletions. Furthermore, students with existing registrations cannot be hard-deleted due to `ON DELETE RESTRICT` foreign keys.
- **Recovery:** If an administrator mistakenly modifies or marks a student absent, open **Attendance History** (`/attendance/history`) or **Live History** (`/live/history`), inspect the actor log, and use the **Correction Modal** with an authorized reason to restore the record.

### Scenario B: Complete Venue Internet Failure
- **Behavior:** The public display screen (`/display/main`) continues showing the last loaded schedule and live status, accompanied by an amber *"RECONNECTING"* indicator.
- **Recovery:**
  1. Switch registration laptops and display PCs to the secondary 4G/5G mobile hotspot backup.
  2. The display automatically reconnects within 12 seconds with zero data loss or page reload.

### Scenario C: Cloud Region / Database Outage
- **Recovery:**
  1. Initialize standby Supabase project in backup region (e.g. AWS Singapore `ap-southeast-1`).
  2. Apply migrations 1–13 (`supabase db push`).
  3. Restore latest `.dump` file using `pg_restore`:
     ```bash
     pg_restore -h db.<backup-project-ref>.supabase.co -U postgres -d postgres -v bsu2026_latest.dump
     ```
  4. Update Vercel environment variable `NEXT_PUBLIC_SUPABASE_URL` to point to the new project and trigger instant redeployment.

---

## 3. Emergency Administrator Access
- In case of forgotten credentials or SSO lockout, emergency access is provisioned via the root Super Admin credentials stored in the physical Trust safe.
- Emergency support hotline: **98854 50524** (Akondi Simhachalam Services Trust Technical Desk).
