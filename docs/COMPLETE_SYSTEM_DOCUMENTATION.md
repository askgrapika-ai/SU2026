# Complete System Documentation — Bharatiya Samskruti Utsav 2026

**Event:** భారతీయ సంస్కృతి ఉత్సవ్ - 2026 (Bharatiya Samskruti Utsav - 2026)  
**Organizer:** Akondi Simhachalam Services Trust (`akonditrust.com` • `98854 50524`)  
**Workspace:** `E:\anti gravity\SU2026`  
**System Version:** Production Release 1.0.0 (Phase 14 Final)  
**Date:** 19 November 2026  

---

## Table of Contents
- [Section A: Project Overview](#section-a-project-overview)
- [Section B: Technology Stack](#section-b-technology-stack)
- [Section C: Application Architecture](#section-c-application-architecture)
- [Section D: Module Descriptions (Phases 1–14)](#section-d-module-descriptions)
- [Section E: Database Schema & Relational Model](#section-e-database-schema)
- [Section F: User Roles, Permissions & RBAC](#section-f-user-roles-and-permissions)
- [Section G: Registration Management Workflow](#section-g-registration-workflow)
- [Section H: Competition Scheduling & Venue Conflict Workflow](#section-h-competition-scheduling-workflow)
- [Section I: Automatic Registration Cutoff Workflow](#section-i-registration-cutoff-workflow)
- [Section J: Attendance Management Workflow](#section-j-attendance-workflow)
- [Section K: Live Competition Stage Operations Workflow](#section-k-live-competition-workflow)
- [Section L: Public Live Information Display Workflow](#section-l-public-display-workflow)
- [Section M: Database Backup & Disaster Recovery](#section-m-backup-and-recovery)
- [Section N: Production Deployment Architecture](#section-n-deployment-guide)
- [Section O: Security, Privacy & Data Protection](#section-o-security-overview)
- [Section P: Troubleshooting & Maintenance Guide](#section-p-troubleshooting-guide)
- [Section Q: Event-Day Operational Protocol](#section-q-event-day-operational-guide)

---

## Section A: Project Overview

The **Bharatiya Samskruti Utsav 2026** application is an enterprise-grade cultural festival management platform developed for the **Akondi Simhachalam Services Trust**. Over three festival days (17, 18, and 19 December 2026), the system orchestrates 14 cultural competitions spanning classical music, devotional literature, traditional dance, drama, and visual arts in Visakhapatnam, Andhra Pradesh.

### Foundational Tenets
1. **Zero Participant Capacity Limits:** Competitions do not impose artificial participation caps. Every eligible child and youth can participate.
2. **Master Student Uniqueness:** Each student exists exactly once in the master student catalog (`STU-2026-XXXXX`), but can enter multiple competitions.
3. **Atomic Collision-Free Identifiers:** All primary keys and tracking codes (`STU-`, `REG-`, `INS-`, `BRN-`, `TCH-`, `VEN-`, `SCH-`, `ANN-`) are generated from dedicated PostgreSQL sequences.
4. **Authoritative Automatic Cutoff:** Registrations strictly close 10 minutes prior to scheduled competition start ($T - 10\text{m}$) in Indian Standard Time (IST).
5. **Separation of Cutoff vs Execution:** Closing registrations never automatically triggers a contest to start; stage commencement strictly requires authorized physical confirmation.
6. **Privacy Shield:** Personal contact details, parent phone numbers, and attendance marks are strictly isolated from public screens and external APIs.

---

## Section B: Technology Stack

| Layer | Component | Technology | Version | Purpose |
| :--- | :--- | :--- | :---: | :--- |
| **Frontend** | Framework | Next.js (App Router) | 15.1.7 | Server & Client Components, SSG/SSR |
| | Core Library | React | 19.0.0 | Declarative UI, Concurrent Rendering |
| | Language | TypeScript | 5.7.3 | Strict static type safety (0 `any`) |
| | Styling | Tailwind CSS | 3.4.17 | Utility-first responsive design tokens |
| | Animation | Tailwindcss-Animate | 1.0.7 | Subtle smooth transitions & alerts |
| | Primitives | Radix UI | 1.1.x / 2.1.x | Accessible dialogs, tabs, dropdowns |
| | Iconography | Lucide React | 1.75.0 | Minimalist iconography |
| | Visualizations | Recharts | 2.15.1 | Event analytics, demographic charts |
| **Backend** | Runtime | Node.js | 24.18.0 | High-performance asynchronous execution |
| | Database | PostgreSQL (Supabase) | 15+ | Relational schema, ACID, sequences |
| | SDKs | `@supabase/ssr`, `@supabase/supabase-js` | Latest | Cookie-based session & data access |
| | Spreadsheets | SheetJS (`xlsx`) | 0.18.5 | Native Excel workbook import & export |
| **Operations**| Hosting Target | Vercel (Edge Network) | — | Production web distribution |
| | Timezone | Asia/Kolkata (IST) | — | Event schedules, cutoffs, timestamps |

---

## Section C: Application Architecture

```mermaid
graph TD
    Client[Browser Clients: Admin Desks · Stage Managers · Spot Kiosks · LED Displays] -->|HTTPS / WSS| CDN[Vercel Global Edge Network]
    CDN -->|Server Actions / Dynamic Pages| NextApp[Next.js 15 App Router Server]
    
    subgraph CoreApplication[Next.js Application Core]
        Middleware[Route Protection & RBAC Middleware]
        AuthEngine[Supabase SSR Session Engine]
        CutoffGate[Phase 9 Cutoff Gatekeeper]
        ScheduleEngine[Phase 8 Conflict Detection Engine]
        LiveStateMachine[Phase 12 Stage State Machine Engine]
        DisplayAggregator[Phase 13 Public Display Aggregator]
    end
    
    NextApp --> CoreApplication
    CoreApplication -->|PostgreSQL Wire Protocol| SupabaseDB[(Supabase PostgreSQL 15 Database)]
    
    subgraph DatabaseLayer[Supabase Database Layer]
        Tables[22 Relational Master Tables]
        Sequences[9 Dedicated Atomic Sequences]
        Triggers[Collision & Cutoff Verification Triggers]
        RLSPolicies[Row Level Security Policies]
        Views[Analytical Views & Public Display Projection]
    end
    
    SupabaseDB --> DatabaseLayer
```

---

## Section D: Module Descriptions

1. **Phase 1: Project Foundation & Design System:** Establishes Next.js 15 App Router, TypeScript strict typing, Tailwind theme tokens, Radix UI primitives, Lucide icons, and responsive layouts.
2. **Phase 2: Authentication & User Management:** Implements Supabase SSR authentication, 6 system roles (`super_admin`, `admin`, `registration_team`, `venue_coordinator`, `data_entry`, `viewer`), 13 module permission matrices, and immutable audit logs.
3. **Phase 3: Institution Management:** Central catalog for schools, junior colleges, and degree colleges with multi-branch campus hierarchies and sequential `INS-2026-XXXXX` codes.
4. **Phase 4: Student Management:** Central student master repository with atomic `STU-2026-XXXXX` generation, automatic age category derivation (`CAT-01` to `CAT-05`), and permanent ID locking.
5. **Phase 5: Registration Management:** Pre-registration and spot registration desks, individual and group formats, duplicate detection rule enforcement, and SheetJS Excel bulk import.
6. **Phase 6: Teacher Management:** Faculty master catalog issuing `TCH-2026-XXXXX` codes, student contingent mentorship mappings, and stage coordinator duty allocations.
7. **Phase 7: Competition & Custom Venues:** Initial 14 competitions catalog with bilingual Telugu and English names, category eligibility matrix, and custom venue management with zero preload.
8. **Phase 8: Event Days & Multi-Venue Scheduling:** 3 official event days (17–19 Dec 2026), half-open interval `[start, end)` conflict prevention engine, timetable views, and participant token allocation.
9. **Phase 9: Registration Cutoff Automation:** Dynamic deadline engine ($\text{Start} - 10\text{m}$), countdown component, database transaction gatekeeper, and administrative overrides.
10. **Phase 10: Attendance Management:** Tri-category attendance desks (Students, Teams, Teachers) with two-tier team status recalculation, justification reason modals, and print dossiers.
11. **Phase 11: Reports & Analytics:** 11 distinct analytical report dashboards, 14 real-time KPI metrics, Recharts charts, and universal Excel/CSV export center.
12. **Phase 12: Live Competition Management:** Authoritative 10-status execution state machine, net active duration engine (freezing timers during pauses), overrun alerts, and immutable status audit history.
13. **Phase 13: Live Information Display:** Public-facing single unified display webpage (`/display/main`) with Section A (Happening Now), Section B (Venue Status), Section C (20s rotating schedule), live announcements ticker, and admin control desk.
14. **Phase 14: Final Testing, Security & Deployment:** Comprehensive test suite, database integrity verification, security hardening headers, concurrency simulation, operational handbook, and production deployment preparation.

---

## Section E: Database Schema

The database consists of **13 migrations** applying **22 relational tables**, **9 atomic sequences**, and **Row Level Security (RLS)** across all entities:

1. `user_profiles` & `user_roles`: Account credentials, lifecycle status (`ACTIVE`, `INACTIVE`, `SUSPENDED`), assigned roles.
2. `permissions` & `role_permissions`: Granular module-action matrix with custom user overrides.
3. `institutions` & `institution_branches`: Master educational bodies and multi-campus branches.
4. `classes`: Pre-seeded school and college classes mapping to categories.
5. `students`: Master student catalog with composite duplicate index `(lower(first_name), lower(last_name), institution_id, class_id, parent_phone)`.
6. `competitions` & `competition_categories`: 14 master events and eligibility matrices.
7. `venues`: Physical stages, halls, and auditoriums (starts empty, zero preload).
8. `competition_schedules` & `schedule_registrations`: Session allocations and participant token sequence ordering.
9. `registrations` & `registration_students`: Master entries with duplicate lookup index `(registration_id, student_id)`.
10. `teams` & `team_members`: Group troupes and roster allocations.
11. `teachers`: Faculty coordinators with mentorship and venue assignment links.
12. `registration_cutoffs` & `registration_cutoff_history`: Source of truth for registration availability and audit ledger.
13. `student_attendance`, `team_attendance`, `teacher_attendance`: Roll call status tracking.
14. `session_executions` & `competition_pause_intervals`: 10-state stage execution tracking and pause intervals.
15. `competition_status_history`: Immutable stage intervention log.
16. `display_settings` & `announcements`: Public screen broadcast configuration and alert marquee ticker.

---

## Section F: User Roles, Permissions & RBAC

| System Role | Primary Responsibilities & Permitted Modules |
| :--- | :--- |
| **Super Admin** | Full access across all 13 modules, user account issuance, security logs, database settings, and admin corrections. |
| **Admin** | Full operational management across institutions, students, registrations, schedules, attendance, and live display. |
| **Registration Team** | Add/edit students, handle individual & spot registrations, Excel bulk import, duplicate reviews, cutoff overrides. |
| **Venue Coordinator** | Restricted strictly to assigned venue stages: launch roll calls, start/pause/complete live competitions. |
| **Data Entry** | Add new students and create registrations; cannot delete records or execute live competition state changes. |
| **Viewer** | Read-only access across directories, schedules, reports, and public display controls. |

---

## Section G: Registration Workflow

```mermaid
flowchart TD
    Start([Participant Arrives / Enters Portal]) --> SelectType{Pre or Spot?}
    SelectType -->|Pre-Registration| SelectComp[Select Competition & Format]
    SelectType -->|Spot Registration| CheckCutoff{Is Registration Open?}
    
    CheckCutoff -->|Elapsed T-10m| BlockCutoff[Blocked by Phase 9 Gatekeeper]
    CheckCutoff -->|Before Deadline| SelectComp
    
    SelectComp --> InputDetails[Enter Student Details, Institution, Class]
    InputDetails --> DupCheck{Duplicate Check Match?}
    
    DupCheck -->|Same Name, Inst, Class, Comp| AlertDup[Soft Duplicate Warning Alert]
    DupCheck -->|Different Comp or Student| ValidEntry[Allowed Entry]
    
    AlertDup --> VerifyOperator[Operator Confirms Identity]
    VerifyOperator --> GenerateID[Atomic ID Generation: REG-2026-XXXXX]
    ValidEntry --> GenerateID
    
    GenerateID --> IssueToken[Print Registration Slip & Sequence Token]
    IssueToken --> End([Registration Complete])
```

---

## Section H: Competition Scheduling Workflow

1. **Venue Setup:** Create custom venue (e.g. *Sri Krishna Auditorium*, capacity 500) via Admin Desk. Starts with zero pre-loaded names.
2. **Session Slotting:** Select competition, venue, event day (1, 2, or 3), and start/end times (e.g., `09:00` to `11:00`).
3. **Collision Check:** The automated conflict detection engine evaluates half-open intervals `[start, end)`:
   - Same venue + overlapping times: **STRICTLY BLOCKED**.
   - Different venues + overlapping times: **PERMITTED**.
   - Same venue + contiguous times (`09:00–11:00` and `11:00–13:00`): **PERMITTED**.
4. **Participant Sequence Allocation:** Registered students/teams are assigned sequential call numbers (1..N) and reporting call times.

---

## Section I: Automatic Registration Cutoff Workflow

$$\text{Automatic Cutoff Deadline} = \text{Scheduled Start Time} - 10\text{ minutes (Asia/Kolkata IST)}$$

- **Status Progression:**
  - $> 10\text{m}$ to cutoff: `OPEN` (Green badge).
  - $\le 10\text{m}$ to cutoff: `CLOSING_SOON` (Amber pulse).
  - $\le 5\text{m}$ to cutoff: `FIVE_MINUTES_LEFT` (High urgency alert).
  - At cutoff timestamp: `CLOSED` (Red locked badge).
- **Backend Gatekeeper:** Database trigger `trg_verify_registration_cutoff` on `registrations` blocks any late submission at the transactional level.
- **Administrative Override:** Authorized staff can extend the deadline or reopen with mandatory justification reasons.

---

## Section J: Attendance Workflow

- **Student Attendance:** Single-click toggles between `NOT_MARKED`, `PRESENT`, and `ABSENT` with check-in timestamps.
- **Team Troupe Attendance:** Two-tier roll call. Marking individual squad members automatically recalculates troupe summary status (`FULLY PRESENT`, `PARTIALLY PRESENT`, `FULLY ABSENT`).
- **Correction Audit Reason:** Any alteration to a previously recorded status prompts coordinator for a mandatory reason (`Late arrival`, `Biometric verification`, `Withdrawal`, custom notes) appended to `attendance_audit_history`.

---

## Section K: Live Competition Stage Operations Workflow

```mermaid
stateDiagram-v2
    [*] --> SCHEDULED: Scheduled into Venue Slot
    SCHEDULED --> STARTING_SOON: Participants Checked In
    STARTING_SOON --> LIVE: Manual Start Action (Timer Starts)
    LIVE --> PAUSED: Pause Action (Reason Mandatory - Timer Freezes)
    PAUSED --> LIVE: Resume Action (Net Active Time Continues)
    LIVE --> COMPLETED: Complete Action (Finalize Duration)
    PAUSED --> COMPLETED: Complete Action
    SCHEDULED --> CANCELLED: Cancel Action (Reason Mandatory)
    STARTING_SOON --> CANCELLED: Cancel Action
    LIVE --> CANCELLED: Cancel Action
    PAUSED --> CANCELLED: Cancel Action
    COMPLETED --> [*]
    CANCELLED --> [*]
```

$$\text{Net Active Performance Duration} = (\text{Current Time} - \text{Actual Start}) - \text{Total Paused Seconds}$$

---

## Section L: Public Live Information Display Workflow

- **URL:** [`/display/main`](http://localhost:3000/display/main) (and `/display` redirect).
- **Layout:** ONE unified responsive webpage containing:
  - **Header:** Real-time IST clock, connection status pill (`LIVE SYNC` / `RECONNECTING`), active day switcher, and fullscreen button (`F11` or `F`).
  - **Live Announcements Ticker:** Priority-badged alert banner (`NORMAL`, `IMPORTANT`, `URGENT`) with automatic expiration.
  - **Section A (Main Live Dashboard):** Happening Now on stage with live net duration timer + Upcoming queue with cutoff alerts.
  - **Section B (Venue-Wise Live Status):** Real-time stage occupancy table across database-created venues.
  - **Section C (Full Competition Schedule):** Chronological master timetable with automatic 20-second page rotation.
- **Privacy Shield:** Strictly zero participant names, phone numbers, or private records are transmitted or displayed.

---

## Section M: Database Backup & Recovery

1. **Automated Cloud Backups:** Daily automated backups managed by Supabase with Point-in-Time Recovery (PITR) available for 7 days.
2. **Manual Pre-Event Snapshot:**
   ```bash
   # Export complete schema and data via Supabase CLI
   supabase db dump -f backup_bsu2026_pre_event.sql
   ```
3. **Restoration Protocol:**
   ```bash
   # Restore clean snapshot in disaster recovery scenario
   psql -h <supabase-host> -U postgres -d postgres -f backup_bsu2026_pre_event.sql
   ```
4. **Environment Recovery:** `.env.example` documents all required keys (`NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY`, `NEXT_PUBLIC_APP_TIMEZONE`).

---

## Section N: Production Deployment Guide

Preferred production stack: **Vercel** + **Supabase** + **GitHub**.
1. Push repository master branch to GitHub.
2. Connect repository to Vercel.
3. Configure Environment Variables in Vercel Dashboard:
   - `NEXT_PUBLIC_SUPABASE_URL`
   - `NEXT_PUBLIC_SUPABASE_ANON_KEY`
   - `NEXT_PUBLIC_APP_TIMEZONE = Asia/Kolkata`
4. Apply migrations to production Supabase database via Supabase Dashboard SQL Editor or CLI (`supabase db push`).
5. Verify production build output: `90/90 static/dynamic routes`.

---

## Section O: Security Overview

- **HTTP Security Headers:** Configured in `next.config.ts`: `X-Content-Type-Options: nosniff`, `X-Frame-Options: SAMEORIGIN`, `Referrer-Policy: origin-when-cross-origin`, `Strict-Transport-Security`, `Permissions-Policy`.
- **Zero Server Leakage:** `poweredByHeader: false` suppresses the `X-Powered-By: Next.js` header.
- **Input Sanitization:** Announcements and notes sanitize HTML tags to eliminate XSS.
- **Row Level Security (RLS):** 41 active RLS policies protect private tables against direct client reads.
- **PII Isolation:** Public endpoints return sanitized DTOs without personal contact data.

---

## Section P: Troubleshooting Guide

| Symptom | Probable Cause | Corrective Action |
| :--- | :--- | :--- |
| Public display shows "STANDBY" | Display disabled in settings | Open `/settings/display`, toggle "Enable Public Broadcast" |
| Display shows "RECONNECTING" | Network interruption | Check internet; display will auto-reconnect every 12s |
| Schedule conflict blocked | Overlapping time in same venue | Select different venue or adjust start/end times |
| Registration blocked at T-10m | Cutoff deadline elapsed | If authorized, grant an administrative extension in `/registrations/control` |
| Venue table shows empty state | No custom venues created yet | Create physical stages in `/competitions/venues` |

---

## Section Q: Event-Day Operational Protocol

1. **T-2 Hours (06:30 AM IST):** Power on admin laptops and public display screens; verify IST clock synchronization.
2. **T-1 Hour (07:30 AM IST):** Launch spot registration desks (`/registrations/spot`) and verify paper slip printers.
3. **T-30 Mins (08:00 AM IST):** Stage coordinators launch roll-call desks (`/attendance/students`); verify participant reporting.
4. **T-10 Mins (08:20 AM IST):** Verify automatic registration cutoff closes morning session entries.
5. **Session Start (08:30 AM IST):** Stage manager verifies judges and contestant presence, then clicks **Start** on `/live/control`.
6. **Intermission (01:00 PM – 02:00 PM IST):** Pause active competitions; display lunch announcement on `/display/main`.
7. **End of Day (07:00 PM IST):** Mark final competition status as `COMPLETED`; download attendance and registration backup archives from `/reports/export`.
