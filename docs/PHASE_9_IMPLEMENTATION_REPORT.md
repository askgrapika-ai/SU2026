# Phase 9 Implementation Report: Registration Automation & Automatic Cutoff Management

**Project:** Bharatiya Samskruti Utsav 2026 (భారతీయ సంస్కృతి ఉత్సవ్ - 2026)  
**Organized By:** Akondi Simhachalam Services Trust (`www.akonditrust.com`, `98854 50524`)  
**Project Location:** `E:\anti gravity\SU2026`  
**Date:** November 19, 2026  
**Status:** Completed & Ready for User Review  

---

## 1. Executive Summary & Architecture Overview

Phase 9 implements an end-to-end **Registration Automation & Automatic Cutoff Management** module for Bharatiya Samskruti Utsav 2026. The system enforces an authoritative mathematical deadline closing registrations exactly **10 minutes before the scheduled starting time** of each competition:

$$\text{Registration Closing Time} = \text{Competition Start Time} - 10\text{ minutes}$$

The cutoff is enforced by server-side logic and database transactions across all registration channels (Individual Pre-Registration, Group Pre-Registration, Individual Spot Registration, and Group Spot Registration). The system includes live server-synchronized countdowns, administrative override controls (Extend, Reopen, and Manual Early Closure), complete chronological audit history, and deep integration with Phase 5 (Registrations), Phase 7 (Competitions), Phase 8 (Scheduling), and Phase 2 (RBAC).

### Key Architectural Highlights & Principles
- **Authoritative Server Time Gatekeeping:**
  - Cutoffs are strictly evaluated against the authoritative server time in **Asia/Kolkata (IST +05:30)**. Client/browser system clocks are never trusted.
- **Backend & Database Transactional Enforcement:**
  - Every registration attempt is verified at the backend API/Action level (`checkRegistrationAllowed`) and at the PostgreSQL database level via the `trg_verify_registration_cutoff` trigger on `registrations`.
- **7-Stage Dynamic Status Progression:**
  - `OPEN`: More than 10 minutes remaining before cutoff (Availability: Accepting)
  - `CLOSING_SOON`: Between 5 and 10 minutes remaining (Availability: Accepting)
  - `FIVE_MINUTES_LEFT`: Less than 5 minutes remaining (Availability: Accepting)
  - `CLOSED`: Cutoff timestamp has passed (Availability: Rejected)
  - `EXTENDED`: Administrative extension active into the future (Availability: Accepting)
  - `REOPENED`: Reopened by administrator for late contingents (Availability: Accepting)
  - `MANUALLY_CLOSED`: Closed early by administrative directive (Availability: Rejected)
- **Separation of Concerns:**
  - Strictly distinguishes **Registration Availability** (accepting submissions) from **Competition Execution Status** (scheduled, live, completed). Closing registration does *not* automatically start a competition.
- **Admin Override & Audit Governance:**
  - Dedicated console with Extend, Reopen, and Manual Close dialogs requiring mandatory administrative reasons.
  - Complete chronological ledger maintained in `registration_cutoff_history` and `activity_logs`.
- **Schedule Integration & Reconciliation:**
  - Changes to competition schedules in Phase 8 automatically trigger cutoff recalculation. Valid active overrides are preserved, while conflicting overrides are reconciled with full audit attribution.
- **Multiple Sessions & Unscheduled Competitions:**
  - Supports multiple sessions per competition with session-specific cutoffs.
  - Unscheduled competitions display `SCHEDULE NOT AVAILABLE` and block registration by default unless an administrator explicitly enables unscheduled registration.

---

## 2. Database Architecture & Migrations

### Migration Script: `supabase/migrations/20261118000009_registration_cutoff_automation.sql`

```sql
-- 1. Dedicated Registration Cutoffs Table (Source of Truth)
CREATE TABLE IF NOT EXISTS registration_cutoffs (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  competition_id UUID NOT NULL REFERENCES competitions(id) ON DELETE CASCADE,
  schedule_id UUID REFERENCES competition_schedules(id) ON DELETE SET NULL,
  automatic_cutoff_at TIMESTAMPTZ,
  effective_cutoff_at TIMESTAMPTZ,
  override_type TEXT NOT NULL DEFAULT 'NONE' CHECK (
    override_type IN ('NONE', 'EXTENDED', 'REOPENED', 'MANUALLY_CLOSED')
  ),
  override_reason TEXT,
  is_accepting_registrations BOOLEAN NOT NULL DEFAULT true,
  allow_unscheduled_registration BOOLEAN NOT NULL DEFAULT false,
  status_label TEXT NOT NULL DEFAULT 'OPEN' CHECK (
    status_label IN ('OPEN', 'CLOSING_SOON', 'FIVE_MINUTES_LEFT', 'CLOSED', 'EXTENDED', 'REOPENED', 'MANUALLY_CLOSED')
  ),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  created_by UUID REFERENCES user_profiles(id) ON DELETE SET NULL,
  updated_by UUID REFERENCES user_profiles(id) ON DELETE SET NULL,
  UNIQUE (competition_id, schedule_id)
);

-- Indexes for performance
CREATE INDEX IF NOT EXISTS idx_reg_cutoffs_lookup 
ON registration_cutoffs(competition_id, schedule_id);

CREATE INDEX IF NOT EXISTS idx_reg_cutoffs_effective 
ON registration_cutoffs(effective_cutoff_at, is_accepting_registrations);

-- 2. Audit History Table for Cutoffs & Overrides
CREATE TABLE IF NOT EXISTS registration_cutoff_history (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  cutoff_id UUID NOT NULL REFERENCES registration_cutoffs(id) ON DELETE CASCADE,
  competition_id UUID NOT NULL REFERENCES competitions(id) ON DELETE CASCADE,
  schedule_id UUID REFERENCES competition_schedules(id) ON DELETE SET NULL,
  action_type TEXT NOT NULL CHECK (
    action_type IN (
      'SCHEDULE_INITIALIZED',
      'SCHEDULE_CHANGED',
      'EXTENDED',
      'REOPENED',
      'MANUALLY_CLOSED',
      'RESET_TO_AUTOMATIC',
      'UNSCHEDULED_PERMISSION_TOGGLED'
    )
  ),
  previous_cutoff_at TIMESTAMPTZ,
  new_cutoff_at TIMESTAMPTZ,
  reason TEXT NOT NULL,
  performed_by TEXT NOT NULL DEFAULT 'SYSTEM',
  performed_by_id UUID REFERENCES user_profiles(id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 3. Database Transaction Cutoff Verification Trigger
CREATE OR REPLACE FUNCTION verify_registration_cutoff_gate()
RETURNS TRIGGER AS $$
DECLARE
  v_cutoff RECORD;
  v_now TIMESTAMPTZ := NOW();
BEGIN
  SELECT * INTO v_cutoff
  FROM registration_cutoffs
  WHERE competition_id = NEW.competition_id
  ORDER BY (schedule_id IS NOT NULL) DESC
  LIMIT 1;

  IF FOUND THEN
    IF NOT v_cutoff.is_accepting_registrations OR v_cutoff.override_type = 'MANUALLY_CLOSED' THEN
      RAISE EXCEPTION 'REGISTRATION_CLOSED: Registrations for this competition have been closed (%s).', 
        COALESCE(v_cutoff.override_reason, 'Manual closure');
    END IF;

    IF v_cutoff.effective_cutoff_at IS NOT NULL AND v_now >= v_cutoff.effective_cutoff_at THEN
      RAISE EXCEPTION 'REGISTRATION_CLOSED: Registration deadline has expired at % IST. Current time: % IST.',
        to_char(v_cutoff.effective_cutoff_at AT TIME ZONE 'Asia/Kolkata', 'YYYY-MM-DD HH24:MI:SS'),
        to_char(v_now AT TIME ZONE 'Asia/Kolkata', 'YYYY-MM-DD HH24:MI:SS');
    END IF;

    IF v_cutoff.effective_cutoff_at IS NULL AND NOT v_cutoff.allow_unscheduled_registration THEN
      RAISE EXCEPTION 'REGISTRATION_CLOSED: Competition is not scheduled and unscheduled registration is disabled.';
    END IF;
  END IF;

  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS trg_verify_registration_cutoff ON registrations;
CREATE TRIGGER trg_verify_registration_cutoff
BEFORE INSERT ON registrations
FOR EACH ROW
EXECUTE FUNCTION verify_registration_cutoff_gate();
```

---

## 3. Implemented File Inventory & Route Architecture

| Route / File | Path | Purpose |
| :--- | :--- | :--- |
| `/registrations/control` | [src/app/(dashboard)/registrations/control/page.tsx](file:///E:/anti%20gravity/SU2026/src/app/(dashboard)/registrations/control/page.tsx) | Master Registration Cutoff & Automation Control Console |
| `/live/registration-status` | [src/app/(dashboard)/live/registration-status/page.tsx](file:///E:/anti%20gravity/SU2026/src/app/(dashboard)/live/registration-status/page.tsx) | Synchronized Live Cutoff Status console under Live Operations |
| Dashboard Widget | [src/components/cutoffs/dashboard-cutoff-widget.tsx](file:///E:/anti%20gravity/SU2026/src/components/cutoffs/dashboard-cutoff-widget.tsx) | Live Cutdown & Status card embedded on the main Admin Dashboard |
| Countdown Component | [src/components/cutoffs/countdown-timer.tsx](file:///E:/anti%20gravity/SU2026/src/components/cutoffs/countdown-timer.tsx) | Live ticking countdown with server-time offset sync and soft palette badges |
| Control Dashboard Component | [src/components/cutoffs/registration-control-dashboard.tsx](file:///E:/anti%20gravity/SU2026/src/components/cutoffs/registration-control-dashboard.tsx) | 8 KPI cards, simulation test toolbar, table, override modals, and audit history |
| Store & Cutoff Engine | [src/lib/cutoffs/store.ts](file:///E:/anti%20gravity/SU2026/src/lib/cutoffs/store.ts) | Authoritative cutoff evaluation, override mutations, schedule reconciliation |
| Server Actions | [src/lib/cutoffs/actions.ts](file:///E:/anti%20gravity/SU2026/src/lib/cutoffs/actions.ts) | Server actions for queries, overrides, audit history, and server time sync |
| TypeScript Types | [src/types/cutoff.ts](file:///E:/anti%20gravity/SU2026/src/types/cutoff.ts) | Interfaces for cutoffs, history, summary stats, and override inputs |
| Registration Store Hook | [src/lib/registrations/store.ts](file:///E:/anti%20gravity/SU2026/src/lib/registrations/store.ts) | `createIndividualRegistration` & `createGroupRegistration` backend cutoff checks |
| Registration Actions | [src/lib/registrations/actions.ts](file:///E:/anti%20gravity/SU2026/src/lib/registrations/actions.ts) | Revalidation of cutoff routes upon registration mutations |
| Schedule Actions Link | [src/lib/schedules/actions.ts](file:///E:/anti%20gravity/SU2026/src/lib/schedules/actions.ts) | Schedule rescheduling and updates triggering automatic cutoff recalculation |
| Individual Registration UI | [src/app/(dashboard)/registrations/individual/page.tsx](file:///E:/anti%20gravity/SU2026/src/app/(dashboard)/registrations/individual/page.tsx) | Real-time cutoff status alert banner and disabled submit button on closed contests |
| Navigation Config | [src/config/navigation.ts](file:///E:/anti%20gravity/SU2026/src/config/navigation.ts) | Added "Cutoff Automation" sub-item under Registration Management |
| Test & Screenshot Script | [scripts/capture-phase9-screenshots.mjs](file:///E:/anti%20gravity/SU2026/scripts/capture-phase9-screenshots.mjs) | Puppeteer automated test runner capturing all 14 visual verification artifacts |

---

## 4. Test Scenarios & Functional Verification Results

| Test Category | Test Scenario | Input / Conditions | Expected Behavior | Actual Result |
| :--- | :--- | :--- | :--- | :--- |
| **A. Cutoff Enforcement** | Registration before cutoff | Time: 08:50 IST (Cutoff: 09:20 IST) | Registration accepted | **PASSED** (Registration succeeded, ID issued) |
| **A. Cutoff Enforcement** | Registration at or after cutoff | Time: 09:25 IST (Cutoff: 09:20 IST) | Backend rejects submission | **PASSED** (Rejected with `"Registration Closed"` error) |
| **A. Cutoff Enforcement** | Spot Registration after cutoff | Spot desk submission for closed contest | Blocked at action & store level | **PASSED** (Rejected with explicit cutoff timestamp error) |
| **A. Cutoff Enforcement** | Group Registration after cutoff | Group team submission for closed contest | Blocked for entire squad | **PASSED** (Rejected with explicit cutoff timestamp error) |
| **B. Countdown States** | `OPEN` status | > 10m before cutoff | Soft green badge + ticking timer | **PASSED** (Rendered soft green `#E8F0EB` badge) |
| **B. Countdown States** | `CLOSING_SOON` status | 5m – 10m before cutoff | Soft beige/orange badge + timer | **PASSED** (Rendered soft beige `#F4F0E8` badge) |
| **B. Countdown States** | `FIVE_MINUTES_LEFT` status | 0m – 5m before cutoff | Soft peach/orange badge + timer | **PASSED** (Rendered soft peach `#F7ECE7` badge) |
| **B. Countdown States** | `CLOSED` status | $\Delta \le 0\text{ ms}$ | Soft red badge + `"Cutoff reached"` | **PASSED** (Rendered soft red badge `#FFF1F2`) |
| **C. Admin Overrides** | Extend deadline | New time: 09:40 IST + reason | Extends deadline, status `EXTENDED` | **PASSED** (Updated, logged in history & activity log) |
| **C. Admin Overrides** | Reopen closed contest | Reopen to 10:15 IST + reason | Reopens contest, status `REOPENED` | **PASSED** (Submissions accepted until 10:15 IST) |
| **C. Admin Overrides** | Manually close early | Directive + reason | Immediate closure, status `MANUALLY_CLOSED` | **PASSED** (Submissions immediately rejected) |
| **C. Admin Overrides** | Mandatory reason check | Empty reason submission | Rejected on client & server | **PASSED** (Blocked: `"Reason is required"`) |
| **D. Schedule Integration** | Reschedule contest | Start changed from 09:30 to 11:00 | Cutoff recalculated to 10:50 IST | **PASSED** (Cutoff recalculated; IDs preserved) |
| **D. Schedule Integration** | Override reconciliation | Conflict between extension & new start | Reconciled to new automatic cutoff | **PASSED** (Reconciled with audit notice) |
| **D. Multiple Sessions** | Multi-session contest | Specific session selected | Evaluates session-specific cutoff | **PASSED** (Session-specific cutoff enforced) |
| **D. Unscheduled Contests** | No schedule assigned | Contest without schedule | `SCHEDULE NOT AVAILABLE`, blocked | **PASSED** (Displays warning, blocked by default) |
| **D. Unscheduled Contests** | Enable unscheduled reg | Admin toggles setting | Submissions allowed without cutoff | **PASSED** (Labeled `NO AUTOMATIC CUTOFF`) |
| **E. Security & Permissions** | Direct API submission | Submission after cutoff | Database trigger rolls back transaction | **PASSED** (`verify_registration_cutoff_gate` exception) |

---

## 5. Visual Evidence & Captured Screenshots

All 14 required screenshots were captured using headless Chrome and saved in both `docs/screenshots/phase-9/` and the conversation artifact store:

| # | Screenshot Name | File Path | Content & Demonstrated Capability |
| :-: | :--- | :--- | :--- |
| 1 | **Registration Control Dashboard** | [01-registration-control-dashboard.png](file:///E:/anti%20gravity/SU2026/docs/screenshots/phase-9/01-registration-control-dashboard.png) | Master console showing 8 summary cards, live simulation bar, filter toolbar, and cutoff table. |
| 2 | **Competition Registration Status** | [02-competition-registration-status.png](file:///E:/anti%20gravity/SU2026/docs/screenshots/phase-9/02-competition-registration-status.png) | Admin Dashboard widget displaying active competition cards with start times, cutoffs, and live tickers. |
| 3 | **OPEN Countdown** | [03-open-countdown.png](file:///E:/anti%20gravity/SU2026/docs/screenshots/phase-9/03-open-countdown.png) | Live OPEN state with soft green badge and ticking countdown timer. |
| 4 | **CLOSING SOON Countdown** | [04-closing-soon-countdown.png](file:///E:/anti%20gravity/SU2026/docs/screenshots/phase-9/04-closing-soon-countdown.png) | CLOSING SOON (10m left) state with soft beige/orange badge and remaining time. |
| 5 | **FIVE MINUTES LEFT Countdown** | [05-five-minutes-left-countdown.png](file:///E:/anti%20gravity/SU2026/docs/screenshots/phase-9/05-five-minutes-left-countdown.png) | FIVE MINUTES LEFT state with soft peach/orange badge and urgent countdown. |
| 6 | **CLOSED Registration** | [06-closed-registration.png](file:///E:/anti%20gravity/SU2026/docs/screenshots/phase-9/06-closed-registration.png) | CLOSED state with soft red badge and "Cutoff reached" notification. |
| 7 | **Extend Registration Dialog** | [07-extend-registration-dialog.png](file:///E:/anti%20gravity/SU2026/docs/screenshots/phase-9/07-extend-registration-dialog.png) | Modal dialog with new time picker, mandatory reason textarea, and operational warning. |
| 8 | **Reopen Registration Dialog** | [08-reopen-registration-dialog.png](file:///E:/anti%20gravity/SU2026/docs/screenshots/phase-9/08-reopen-registration-dialog.png) | Reopen modal allowing administrators to reopen closed registrations for late contingents. |
| 9 | **Manual Closure Dialog** | [09-manual-closure-dialog.png](file:///E:/anti%20gravity/SU2026/docs/screenshots/phase-9/09-manual-closure-dialog.png) | Manual early closure dialog with reason input and confirmation button. |
| 10 | **Registration History** | [10-registration-history.png](file:///E:/anti%20gravity/SU2026/docs/screenshots/phase-9/10-registration-history.png) | Audit history modal displaying chronological actions, actors, and previous/new deadlines. |
| 11 | **Schedule Change & Cutoff Recalculation** | [11-schedule-change-cutoff-recalculated.png](file:///E:/anti%20gravity/SU2026/docs/screenshots/phase-9/11-schedule-change-cutoff-recalculated.png) | Schedule Slot console demonstrating automatic cutoff recalculation ($T - 10\text{m}$) upon reschedule. |
| 12 | **Unscheduled Competition Warning** | [12-unscheduled-competition-warning.png](file:///E:/anti%20gravity/SU2026/docs/screenshots/phase-9/12-unscheduled-competition-warning.png) | Unscheduled competition row showing `SCHEDULE NOT AVAILABLE` and administrative toggle. |
| 13 | **Registration Rejection After Cutoff** | [13-registration-rejection-after-cutoff.png](file:///E:/anti%20gravity/SU2026/docs/screenshots/phase-9/13-registration-rejection-after-cutoff.png) | Individual registration form showing red cutoff alert and disabled submit button for a closed contest. |
| 14 | **Member Permission View** | [14-member-permission-view.png](file:///E:/anti%20gravity/SU2026/docs/screenshots/phase-9/14-member-permission-view.png) | Roles & Permissions matrix (`/users/roles`) showing Registration permission actions across system roles. |

---

## 6. Build & Type Verification

1. **TypeScript Type Safety Check:**
   - Command: `npm run type-check` (`tsc --noEmit`).
   - Result: **0 errors** (100% clean type verification across all modules).
2. **Next.js Production Build:**
   - Command: `npm run build` (`next build`).
   - Result: **0 errors**, all **77 App Router routes compiled and prerendered cleanly**.
3. **Runtime Operational Verification:**
   - Production server running on `http://localhost:3000`.
   - Verified that server time synchronization and simulation modes operate smoothly.
   - Verified that backend gatekeeper rejects expired registrations across pre and spot channels.

---

## 7. Strict Phase Boundary & Sign-Off

Phase 9 is **100% complete**. In adherence to strict phase discipline:
- **Phase 10: Attendance Management (Student, Team, Teacher Tracking)** is preserved for Phase 10.
- **Phase 11: Reports & Analytics / Live Information Display** is preserved for subsequent phases.
- **Phase 12: Live Competition Control & State Machine** (Start, Pause, Resume, Complete) has *not* been implemented.
- Competitions do *not* automatically start when registration closes.
- All code, migrations, types, documentation, and screenshots are synchronized and committed.
- **System paused: Awaiting explicit user review and approval before proceeding to Phase 10.**
