# Technical Architecture — Bharatiya Samskruti Utsav 2026

## 1. System Overview & Technology Stack

The Bharatiya Samskruti Utsav 2026 application is architected as a high-performance, real-time web platform utilizing the Next.js App Router and Supabase / PostgreSQL.

```
+-----------------------------------------------------------------------------------+
|                                 CLIENT BROWSERS                                   |
|   Admin Dashboard (Desktop)   |   Spot Desks (Laptop/Tablet)   |   LED Board      |
+-------------------------------+--------------------------------+------------------+
                                        |                                  |
                                        v HTTP / Server Actions            v WebSockets
+-----------------------------------------------------------------------------------+
|                        APPLICATION LAYER (Next.js 15+ App Router)                 |
|  - React 19 Server & Client Components                                            |
|  - TypeScript (Strict Type Safety, zero unnecessary 'any')                        |
|  - Tailwind CSS + Shadcn UI Component System                                      |
|  - Middleware Route Protection & RBAC Evaluation                                  |
|  - Server-Side Registration Cutoff Validation (IST Timezone)                      |
+-----------------------------------------------------------------------------------+
                                        |
                                        v REST / Supabase Client SDK
+-----------------------------------------------------------------------------------+
|                         BACKEND & DATA LAYER (Supabase)                           |
|  - PostgreSQL Relational Database                                                 |
|  - Row Level Security (RLS) Policies                                              |
|  - Atomic Sequences for Formatted IDs (STU-2026-XXXXX, REG-2026-XXXXX)            |
|  - Supabase Realtime Channels for Live Broadcasts                                 |
|  - Supabase Auth (JWT with Role Claims)                                           |
|  - Supabase Storage (XLSX Templates, Uploads & PDF Reports)                       |
+-----------------------------------------------------------------------------------+
```

### Complete Technology Stack Matrix
- **Framework:** Next.js (App Router, React, TypeScript)
- **Styling:** Tailwind CSS, PostCSS, Autoprefixer, tailwindcss-animate
- **UI Primitives:** Radix UI (`@radix-ui/react-dialog`, `@radix-ui/react-dropdown-menu`, `@radix-ui/react-select`, `@radix-ui/react-tabs`, `@radix-ui/react-tooltip`, `@radix-ui/react-slot`)
- **Iconography:** Lucide React
- **Data Visualizations:** Recharts
- **Database:** PostgreSQL via Supabase
- **Backend SDKs:** `@supabase/supabase-js`, `@supabase/ssr`
- **Timezone Management:** Standardized on `Asia/Kolkata` (IST)
- **Deployment & Hosting:** Vercel / Cloud Container

---

## 2. Frontend Architecture

### Route Structure
```
src/app/
├── (dashboard)/
│   ├── dashboard/page.tsx               # Main executive overview
│   ├── institutions/page.tsx            # Institution directory
│   │   ├── schools/page.tsx             # Schools filter
│   │   ├── colleges/page.tsx            # Colleges filter
│   │   ├── branches/page.tsx            # Branch management
│   │   └── reports/page.tsx             # Institution reports
│   ├── students/page.tsx                # Master student catalog
│   │   ├── add/page.tsx                 # Student enrollment form
│   │   ├── import/page.tsx              # Bulk Excel import
│   │   ├── search/page.tsx              # Advanced search
│   │   └── reports/page.tsx             # Student reports
│   ├── registrations/page.tsx           # Registration operations
│   │   ├── pre/page.tsx                 # Pre-registration
│   │   ├── spot/page.tsx                # High-speed spot registration
│   │   ├── individual/page.tsx          # Single entry
│   │   ├── group/page.tsx               # Group squad entry
│   │   ├── duplicates/page.tsx          # Collision audit
│   │   └── reports/page.tsx             # Registration reports
│   ├── teachers/page.tsx                # Teacher coordinators
│   │   ├── add/page.tsx                 # Add teacher
│   │   └── assignments/page.tsx         # Venue assignments
│   ├── competitions/page.tsx            # 14 Competitions catalog
│   │   ├── day-1/page.tsx               # Day 1 events
│   │   ├── day-2/page.tsx               # Day 2 events
│   │   ├── day-3/page.tsx               # Day 3 events
│   │   ├── categories/page.tsx          # 5 Student categories
│   │   └── eligibility/page.tsx         # Eligibility matrix
│   ├── event/page.tsx                   # Event & venues
│   │   ├── days/page.tsx                # 3 Event days
│   │   ├── venues/page.tsx              # Venues directory
│   │   ├── schedules/page.tsx           # Timeline schedules
│   │   └── participants/page.tsx        # Participant allocation
│   ├── live/page.tsx                    # Live management
│   │   ├── control/page.tsx             # Live stage control
│   │   ├── registration-status/page.tsx # Cutoff automation & overrides
│   │   ├── announcements/page.tsx       # Live ticker broadcast
│   │   └── display-settings/page.tsx    # Display configuration
│   ├── attendance/page.tsx              # Attendance register
│   │   ├── students/page.tsx            # Student roll call
│   │   ├── teams/page.tsx               # Team check-in
│   │   └── teachers/page.tsx            # Teacher presence
│   ├── reports/page.tsx                 # Analytics & exports
│   ├── users/page.tsx                   # User management & RBAC
│   └── settings/page.tsx                # System configuration
├── display/
│   └── main/page.tsx                    # Public LED board (Privacy Shielded)
├── login/page.tsx                       # Internal login portal
├── globals.css                          # Design tokens & styles
└── layout.tsx                           # Root HTML shell
```

---

## 3. Backend & Supabase Integration

### Browser vs. Server Client Isolation
- **Browser Client (`src/lib/supabase/client.ts`):** Initialized via `createBrowserClient` with `NEXT_PUBLIC_SUPABASE_URL` and `NEXT_PUBLIC_SUPABASE_ANON_KEY`. Safe for client-side queries protected by RLS.
- **Server Client (`src/lib/supabase/server.ts`):** Initialized via `createServerClient` with Next.js cookie handling (`next/headers`). Handles authenticated Server Actions and route handlers.
- **Service-Role Key Security:** As mandated by instructions, the Supabase service-role key is **never** bundled or exposed to frontend code.

---

## 4. Deployment Architecture

- **Static Assets & Serverless Functions:** Hosted on Vercel with automatic edge SSL and CDN caching.
- **Database & Storage:** Hosted on Supabase (PostgreSQL with automated daily point-in-time backups).
- **Environment Management:** Configuration provided via environment variables with `.env.example` reference.

---

## 5. Phase 3 Architecture: Institution & Branch Management Module

### Module Data Flow & Precedence
1. **Master Directory Engine (`src/components/institutions/institution-directory.tsx`):**
   - Centralized, multi-mode directory servicing `/institutions` (All), `/institutions/schools` (Schools), and `/institutions/colleges` (Colleges).
   - Real-time debounced query processing against institution code, name, contact, email, and location.
   - Comprehensive multi-faceted filtering (Type, Status, City, District, Branch structure).
2. **Atomic Entity Code Generation:**
   - Dedicated PostgreSQL sequences `ins_id_seq_2026` and `brn_id_seq_2026` guarantee collision-free, gapless ID allocation (`INS-2026-XXXXX` and `BRN-2026-XXXXX`).
   - Immutability enforced: Institution and branch codes can never be altered or reassigned once issued.
3. **Branch Network Relation:**
   - Independent `institution_branches` entity maintaining strict 1:N foreign-key relationship to parent `institutions(id)` with cascading rules.
   - Automated `sync_institution_has_branches()` trigger dynamically updates the parent institution's branch presence indicator.
4. **Soft Deactivation & Historical Preservation:**
   - Strict business rule: Physical deletions are blocked for active Trust participants.
   - Deactivating an institution or campus branch toggles status to `INACTIVE` while preserving all linked historical records.

---

## 6. Phase 4 Architecture: Student Management Module

### Module Data Flow & Precedence
1. **Central Student Master Catalog (`students` table):**
   - Strictly decoupled from competition registrations. Every student receives exactly one permanent master profile regardless of how many competitions they join in future phases.
   - Primary identifier is the permanent `student_code` (`STU-2026-XXXXX`), driven by sequence `stu_id_seq_2026`.
2. **Automatic Category Determination Engine:**
   - Predefined 16 class grades (`classes` table) mapped to 5 official festival categories:
     - `CAT-01` Sub Juniors: LKG, UKG, 1st Grade, 2nd Grade
     - `CAT-02` Juniors–1: 3rd Grade, 4th Grade, 5th Grade
     - `CAT-03` Juniors–2: 6th Grade, 7th Grade
     - `CAT-04` Seniors: 8th Grade, 9th Grade, 10th Grade
     - `CAT-05` Super Seniors: Intermediate 1st/2nd Year, Degree, Post Graduate (PG)
   - When the user selects a class, the category is automatically identified and dynamically displayed. Manual tampering is prevented.
3. **Institution-Type Class Filtering:**
   - Schools are restricted to classes from `LKG` to `10th Grade`.
   - Colleges are restricted to `Intermediate 1st Year`, `Intermediate 2nd Year`, `Degree`, and `PG`.
   - Changing the institution dynamically refilters the class grade dropdown and resets incompatible selections.
4. **Soft Duplicate Detection Algorithm:**
   - Normalization check on `First Name + Last Name + Institution + Class + Parent Phone`.
   - Detects potential duplicates in real-time on the enrollment form, rendering a warning banner with direct links to existing records.
   - Genuine siblings (sharing parent contact) and distinct students with matching names can proceed without artificial constraint blocks.
5. **Strict ID Immutability:**
   - The permanent Student ID (`STU-2026-XXXXX`) is locked in both frontend interfaces and server actions.
   - Editing student demographic details, grade, or institution automatically recalculates the category while preserving the permanent Student ID and registration timestamp.
6. **Strict Phase Boundary Enforcement:**
   - In Phase 4, competition registrations were decoupled from the master database. In Phase 5, registrations reference master students seamlessly.

---

## 7. Phase 5 Architecture: Registration Management Module

### Module Data Flow & Precedence
1. **Dual Registration Tracks:**
   - **Pre-Registration:** Advance enrollment prior to event dates by institutions via individual forms, group squad builders, or bulk Excel spreadsheets.
   - **Spot Registration Desk:** High-speed workflow optimized for festival event days with instantaneous 3-step enrollment (Event Day -> Competition -> Student Lookup -> Issue ID).
2. **Atomic Entity Code Generation:**
   - Registrations: Dedicated sequence `reg_id_seq_2026` generating immutable `REG-2026-XXXXX`.
   - Teams / Squads: Dedicated sequence `team_id_seq_2026` generating immutable `TEAM-2026-XXXXX`.
   - Individual registrations receive their own unique Registration ID.
   - Team registrations receive one shared Registration ID for the entire team; each team member retains their permanent Student ID (`STU-2026-XXXXX`).
3. **Multi-Competition Participation:**
   - A student can participate in multiple different competitions across festival event days without profile duplication.
   - Every competition entry generates a distinct Registration ID linking back to the single master student record.
4. **Deterministic 4-Point Duplicate Detection Engine:**
   - A duplicate registration collision is flagged ONLY when all 4 conditions match:
     1. Student Name (`lower(trim(student_name))`)
     2. Institution ID (`institution_id`)
     3. Class / Grade (`lower(trim(class_name))`)
     4. Competition ID (`competition_id`)
   - If the student participates in a different competition, the registration is accepted without warning.
   - If the student attends a different institution or different grade, the registration is accepted.
5. **Zero Capacity / Team-Size Constraints:**
   - In strict compliance with festival requirements, competitions do not impose maximum participant or team size caps.
6. **Bulk Excel Import Engine:**
   - 11-column template parser using the native `xlsx` engine.
   - Multi-stage validation classifies rows into: Valid New, Existing Reused Students, Potential Duplicate Students, Duplicate Registrations, and Invalid Records.
   - Transaction-safe batch execution and Excel error report generation.
7. **Soft Cancellation & Audit Trail:**
   - Deletions are strictly prohibited. Registrations can be cancelled with mandatory reason, actor attribution, and timestamp while preserving historical data.

---

## 8. Phase 6 Architecture: Teacher Management Module

### Module Architecture & Principles
1. **Master Teacher Database:**
   - Teachers are maintained as independent master records in `teachers`.
   - Each teacher receives an immutable, permanent Teacher ID formatted as `TCH-2026-XXXXX` powered by the sequence `teacher_id_seq_2026`.
   - The Teacher ID is generated on the server side and remains completely unchanged across profile edits.
   - Deactivated or archived teachers never have their IDs reused.
2. **Institution & Branch Affiliation:**
   - Every teacher is linked via foreign key to an existing participating institution (`institution_id`).
   - Branch affiliation (`branch_id`) is optional; when supplied, the system strictly verifies branch ownership (`branch.institution_id === teacher.institution_id`).
   - Free-text institution names cannot replace relational integrity.
3. **Many-to-Many Student Mentorship Allocations:**
   - Supported via `teacher_student_assignments`.
   - A single teacher can mentor multiple students; a single student can have multiple assigned faculty guides.
   - Assignment types include: `CLASS_COORDINATOR`, `STUDENT_COORDINATOR`, `GENERAL_COORDINATOR`.
   - Integrity Rules: Assigned students must belong to the same institution. If the teacher is assigned to a branch, branch matching is enforced by default with an administrative cross-branch override option.
   - Duplicate Active Prevention: Unique partial index `(teacher_id, student_id) WHERE status = 'ACTIVE'`.
   - Soft Removal: Assignments are never physically deleted; they transition to `status = 'REMOVED'` with `removed_at` and `removed_by` for full audit preservation.
4. **Competition Coordinator Duty Assignments:**
   - Supported via `teacher_competition_assignments`.
   - Directly integrated with the 14 festival competitions established in Phase 5.
   - Assignment roles: `COMPETITION_COORDINATOR`, `INSTITUTION_COORDINATOR`, `TEAM_COORDINATOR`, `GENERAL_COORDINATOR`.
   - Duplicate Active Prevention: Unique partial index `(teacher_id, competition_id) WHERE status = 'ACTIVE'`.
5. **Venue Assignment Architecture (Prepared for Phase 8):**
   - Architectural table `teacher_venue_assignments` established in PostgreSQL schema.
   - Ready for foreign key link to `venues(id)` when Phase 8 Venue Management is formally introduced.
   - In accordance with strict phase boundaries, no fake venue records are created prior to Phase 8.
6. **Search, Advanced Filters & Multi-Format Reporting:**
   - Debounced search-while-typing across Teacher ID, Name, Institution, Branch, Contact, Designation.
   - Server-side filtering by institution type (Schools vs Colleges), institution, branch, designation, and status.
   - 10 core relational reports with instant XLSX, CSV, and printable document exports.
7. **Permission Enforcement & Activity Audit:**
   - Reuses Phase 2 RBAC (`teachers.view`, `teachers.create`, `teachers.edit`, `teachers.delete`, `teachers.export`, `teachers.manage_student_assignments`, `teachers.manage_competition_assignments`, `teachers.manage_venue_assignments`).
   - All profile creations, edits, status transitions, and assignment additions/removals are logged in `activity_logs`.

---

## 9. Phase 7 Architecture: Competition & Custom Venue Management

### Module Architecture & Principles
1. **Critical Venue Rule (Zero Preloaded Venues):**
   - The venue master begins completely empty (`TRUNCATE TABLE venues CASCADE`).
   - If no venues have been added, the UI presents the mandatory prompt: `"No venues created yet. Add a venue to continue."`
   - Custom venues are created dynamically by authorized staff with automatic IDs formatted as `VEN-2026-XXXXX`.
   - Soft duplicate detection alerts administrators if a newly entered venue shares a name with an existing venue, while permitting intentional multi-hall naming.
2. **Official 14 Cultural Competitions:**
   - Bilingual Telugu and English metadata (`COMP-01` to `COMP-14`) preloaded across 3 festival days.
   - Formats supported: `INDIVIDUAL`, `GROUP`, and `BOTH`.
   - Competition IDs are immutable and sequence-generated.
3. **Interactive 14×5 Eligibility Matrix:**
   - Real-time mapping between 14 competitions and 5 student age categories (Sub Juniors, Juniors - 1, Juniors - 2, Seniors, Super Seniors).
   - Dynamic class level mapping reference legend (LKG to PG).
4. **Data Cross-Referencing:**
   - Competition profiles and reports dynamically aggregate participant counts, teams, and faculty coordinators using Phase 5 and Phase 6 data.

---

## 10. Phase 8 Architecture: Event Days & Multi-Venue Scheduling

### Module Architecture & Principles
1. **3 Official Festival Days (Asia/Kolkata IST):**
   - **Day 1:** Thursday, 17 December 2026 (08:30 – 18:30 IST) — Vocal, Recitation & Literature.
   - **Day 2:** Friday, 18 December 2026 (08:30 – 18:30 IST) — Classical Solo, Folk Solo, Patriotic Singing & Group Dance.
   - **Day 3:** Saturday, 19 December 2026 (08:30 – 18:30 IST) — Sanskrit Chanting, Telugu Oratory, Quiz, Essay Writing & Prerana.
   - Maintained in `event_days_config` with configurable operational hours, status, and reporting buffers.
2. **Atomic Schedule Identifiers:**
   - Formatted as `SCH-2026-XXXXX` powered by sequence `schedule_seq_2026`.
   - Administrative slot statuses: `DRAFT`, `SCHEDULED`, `RESCHEDULED`, `CANCELLED`.
   - Supports multiple sessions per competition (e.g., Preliminary & Finals, Morning & Afternoon heats).
3. **Half-Open Interval Collision Prevention Engine:**
   - Enforces temporal overlap rules using half-open intervals $[t_{\text{start}}, t_{\text{end}})$:
     $$\text{Collision} \iff t_{\text{start}} < \text{slot.end\_time} \land t_{\text{end}} > \text{slot.start\_time}$$
   - **Same Venue Collision:** Strictly blocked at database level via trigger `trg_check_venue_schedule_collision` and at UI form level with reactive warnings.
   - **Boundary Adjacency Permitted:** If Slot A ends at 11:00 and Slot B starts at 11:00 at the same venue, no conflict is raised ($11:00 < 11:00$ is false).
   - **Simultaneous Contests Permitted:** Different competitions running concurrently across different physical venues (e.g., Auditorium vs Seminar Hall) are fully valid and permitted.
   - **Student & Coordinator Overlap Warnings:** Non-blocking advisory warnings notify administrators when participants or faculty are scheduled across concurrent venue slots.
4. **Participant Stage Allocation & Sequence Routing (`schedule_registrations`):**
   - Ordered stage sequence (1..N) with automatic calculation of estimated stage times based on average performance duration.
   - Backstage call times computed using configurable buffer (e.g., 15 minutes prior to stage entry).
   - Reordering support (Move Up / Move Down) preserving immutable `registration_id`, `student_id`, and `team_id`.
   - Call sheet generation and printable backstage passes.
5. **Faculty Teacher Assignments (`schedule_teacher_assignments`):**
   - Stage management roles: `STAGE_COORDINATOR`, `STAGE_MANAGER`, `ANNOUNCER`, `TIME_KEEPER`, `ESCORT`.
   - Linked directly to Phase 6 `teachers` master records.
6. **Rescheduling Engine:**
   - Permits changing day, venue, and start/end times.
   - Guaranteed preservation: Registration links, participant allocations, and student identities are never dropped or mutated during rescheduling.
   - Automatically recalculates participant estimated stage times.
   - Full historical audit trail logged in `activity_logs` with previous and new scheduling coordinates.
7. **Comprehensive Timetables & Matrix:**
   - **Day-wise Chronological Timetable:** Filterable by day with status pills and session details.
   - **Venue-wise Timetable:** Grouped by physical venue showing occupancy and free slots.
   - **2D Timeline Matrix:** Interactive grid displaying time buckets (08:00 to 18:00) along the X-axis and physical venues along the Y-axis.
8. **10 Core Schedule Reports:**
   - Total Scheduled Sessions, Day 1/2/3 Breakdowns, Venue-wise Allocation, Venue Utilization %, Unscheduled Competitions, Rescheduled Sessions, Cancelled Sessions, Individual vs Group Sessions, and Total Participant Allocation Headcount.

---

## 11. Phase 9 Architecture: Registration Automation & Cutoff Management

### Module Architecture & Principles
1. **Automatic Registration Cutoff Rule:**
   - Enforces the mathematical deadline:
     $$\text{Registration Cutoff} = \text{Competition Start Time} - 10\text{ minutes}$$
   - Applied consistently across all entry types: Individual Pre-Registration, Group Pre-Registration, Individual Spot Registration, and Group Spot Registration.
2. **Registration Status Progression & Separation of Concerns:**
   - Strictly separates *Registration Availability* (accepting submissions) from *Competition Execution Status* (scheduled, live, paused, completed). Closing registration does NOT start the competition.
   - 7 Standard Registration Statuses:
     - `OPEN`: More than 10 minutes remaining before cutoff (Availability: Accepting)
     - `CLOSING_SOON`: 5 to 10 minutes remaining before cutoff (Availability: Accepting)
     - `FIVE_MINUTES_LEFT`: 0 to 5 minutes remaining before cutoff (Availability: Accepting)
     - `CLOSED`: Cutoff timestamp has passed (Availability: Rejected)
     - `EXTENDED`: Admin override pushing deadline into the future (Availability: Accepting)
     - `REOPENED`: Admin override reopening a previously closed contest (Availability: Accepting)
     - `MANUALLY_CLOSED`: Admin directive closing registration early (Availability: Rejected)
3. **Backend Enforcement & Database Security:**
   - Client countdowns are for user convenience only; all incoming submissions pass through the backend gatekeeper (`checkRegistrationAllowed`) and database trigger `trg_verify_registration_cutoff`.
   - Authoritative server time in `Asia/Kolkata` (IST +05:30) is evaluated; client system clocks are never trusted.
   - Any registration attempted after the effective cutoff is transactionally rolled back and rejected with an explicit deadline error.
4. **Administrative Override Console:**
   - Dedicated dashboard at `/registrations/control` and `/live/registration-status`.
   - **Extend Registration:** Allows extending deadline with mandatory justification and confirmation.
   - **Reopen Registration:** Allows reopening closed competitions for late-arriving contingents with audit logging.
   - **Manually Close Registration:** Allows closing registration early with mandatory reason.
   - **Audit History:** Full chronological ledger (`registration_cutoff_history`) tracking all modifications, previous/new cutoffs, actors, and timestamps.
5. **Schedule Integration & Cutoff Recalculation:**
   - When a competition schedule is modified or rescheduled (Phase 8), the automatic cutoff is recalculated immediately.
   - Override reconciliation policy: Valid existing extensions or reopenings are preserved; if an override deadline conflicts with a revised start time, the system reconciles it to the new automatic cutoff and logs the adjustment.
   - Existing Registration IDs, Student IDs, and Team rosters remain 100% immutable and preserved.
6. **Multiple Sessions Support:**
   - Each scheduled session maintains its own discrete cutoff time. Unallocated registrations prompt administrators to assign a session slot.
7. **Unscheduled Competitions Protection:**
   - Unscheduled contests display `SCHEDULE NOT AVAILABLE` and block registration by default. Administrators can explicitly enable unscheduled registrations with the label `NO AUTOMATIC CUTOFF`.

---

## 12. Phase 10 Architecture: Attendance Management System

### Module Architecture & Principles
1. **Zero Public Exposure Policy:**
   - Roll call, participant presence, and absence marks are strictly reserved for administrative, stage operations, and certificate verification purposes.
   - Attendance data is excluded from public displays, spectator screens, and the central LED wall.
2. **Tri-Category Attendance Engine:**
   - **Individual Students (`/attendance/students`):** Tracks presence with statuses `NOT_MARKED`, `PRESENT`, and `ABSENT`. One-click actions with automatic check-in timestamping and sticky bulk selection bar.
   - **Group Troupes (`/attendance/teams`):** Two-tier architecture: high-level summary status (`FULLY PRESENT`, `PARTIALLY PRESENT`, `FULLY ABSENT`, `NOT MARKED`) and individual squad member roll call. Dynamic status recalculation ensures summary accuracy in real time.
   - **Faculty Duties (`/attendance/teachers`):** Maps to Phase 6 Faculty Master and Phase 8 Schedule Assignments, tracking active presence across 8 defined festival duty roles.
3. **Correction Reason Modal & Audit Trail:**
   - Any modification to an already-recorded attendance status prompts the coordinator to provide a justification reason (`Late arrival`, `Biometric verification`, `Withdrawal`, or custom notes).
   - Modifications are immutably appended to `attendance_audit_history` and logged to `INITIAL_ACTIVITY_LOGS`.
4. **8 Analytical Reporting Dimensions (`/attendance/reports`):**
   - Student-wise, Team-wise, Faculty-wise, Competition-wise, Institution-wise, Day-wise, Venue-wise, and Age Category-wise summaries.
   - Real-time calculations with visual turnout rate progress bars, instant CSV download, and print-ready stylesheets (`@media print`).
5. **Interactive Dashboard & Guided Roll Call (`/attendance`):**
   - 8 dynamic KPI metrics calculated without dummy figures.
   - 4-step wizard: Day &rarr; Competition &rarr; Session/Venue &rarr; Launch Roll Call.
   - Live roll-call activity stream displaying recent status transitions.

---

## 13. Phase 11: Reports & Analytics Management Architecture

### 13.1 Overview & Design Principles
Phase 11 provides a unified reporting and intelligence center synthesizing data across all event subsystems:
- **Zero Hardcoded Figures:** Every count, percentage, and ratio is computed directly from actual database views and runtime state.
- **Master Deduplication:** Students participating in multiple competitions are counted as exactly **ONE** unique student in master totals, while registration tallies are tracked distinctly.
- **Accurate Mathematical Ratios:** 
  $$\text{Turnout Percentage} = \frac{\text{Present}}{\text{Present} + \text{Absent}} \times 100$$
  `NOT_MARKED` (pending roll call) is excluded from the denominator to prevent turnout distortion.
- **Centralized Data Export:** Native Excel (`.xlsx`) generation via SheetJS and standard CSV formatting across 11 key data views.

### 13.2 Analytical Sub-Modules
1. **Analytics Dashboard (`/reports` & `/reports/analytics`):** 14 dynamic KPI cards, 5 Recharts visualizations.
2. **Institution Analytics (`/reports/institutions`):** School vs college breakdowns, branch counts, participation ranks.
3. **Student Analytics (`/reports/students`):** Deduplicated student roster, category distributions, multi-contest metrics.
4. **Registration Analytics (`/reports/registrations`):** Pre vs Spot, Individual vs Team format breakdowns.
5. **Competition Analytics (`/reports/competitions`):** Day-wise groupings, capacity tracking, cutoff status.
6. **Day-wise Analytics (`/reports/day-wise`):** Day 1, Day 2, Day 3 comparative turnout and venue load.
7. **Category-wise Analytics (`/reports/categories`):** Shishu, Bala, Kishore, and Taruna divisional distributions.
8. **Teacher Analytics (`/reports/teachers`):** Faculty duty allocations, venue assignments, and standby faculty.
9. **Team / Group Analytics (`/reports/teams`):** Troupe codes, leader details, member rosters, and attendance status.
10. **Attendance Analytics (`/reports/attendance`):** Cross-dimensional attendance analysis with strict turnout calculations.
11. **Venue & Schedule Analytics (`/reports/venues`):** Room capacities, session scheduling density, cutoff automation.
12. **Export Center (`/reports/export`):** Central command station for downloading filtered datasets in Excel and CSV formats.

---

## 14. Phase 12: Live Competition Management System Architecture

### 14.1 Design Principles & State Machine Philosophy
1. **Strict Separation of Concerns:**
   - Registration status (Phase 9: `OPEN`, `CLOSING_SOON`, `CLOSED`, etc.) and physical competition execution status (Phase 12: `SCHEDULED`, `LIVE`, `PAUSED`, `COMPLETED`, `CANCELLED`) operate as independent lifecycle machines.
   - A competition can be `LIVE` while registration is `CLOSED` (standard case), or `STARTING_SOON` while registration is `CLOSED`.
2. **Explicit Administrative Control (No Auto-Start):**
   - Even when scheduled start time arrives or registration closes, a competition never automatically transitions to `LIVE`. Transition to `LIVE` strictly requires explicit manual confirmation by an authorized Stage Manager or Administrator.
3. **Formal State Machine & Transition Rules:**
   - Supported statuses: `NOT_SCHEDULED`, `SCHEDULED`, `REGISTRATION_OPEN`, `CLOSING_SOON`, `REGISTRATION_CLOSED`, `STARTING_SOON`, `LIVE`, `PAUSED`, `COMPLETED`, `CANCELLED`.
   - Valid transitions:
     - `SCHEDULED` / `REGISTRATION_CLOSED` / `STARTING_SOON` &rarr; `LIVE` (via Start)
     - `LIVE` &rarr; `PAUSED` (via Pause, mandatory reason)
     - `PAUSED` &rarr; `LIVE` (via Resume)
     - `LIVE` / `PAUSED` &rarr; `COMPLETED` (via Complete)
     - `SCHEDULED` / `STARTING_SOON` / `LIVE` / `PAUSED` &rarr; `CANCELLED` (via Cancel, mandatory reason)
     - `SCHEDULED` / `STARTING_SOON` &rarr; Rescheduled (via Reschedule)
     - Any non-terminal status &rarr; Corrected (Super Admin only)
4. **Net Active Performance Duration Calculation:**
   $$\text{Net Active Duration} = (\text{Now} - \text{Actual Start}) - \text{Total Paused Seconds}$$
   When a competition is paused, the timer freezes and a `PauseInterval` is opened. When resumed, elapsed pause time is added to `total_paused_seconds` and the interval is closed.
5. **Multi-Session Isolation:**
   - Multi-slot competitions (e.g., Heat 1 Morning, Heat 2 Afternoon) maintain completely independent execution records per `schedule_id`.

### 14.2 Live Sub-Modules & Routes
1. **Live Competition Command Center (`/live`):** 10 KPI metric cards, auto-ticking timer, tabbed sub-panels (Live, Paused, Upcoming, Completed, Cancelled, All), and stage action confirmation dialogues.
2. **Stage Manager Control Desk (`/live/control`):** Operational control panel for launching, pausing, resuming, completing, and cancelling sessions with validation and confirmation dialogs.
3. **Venue-wise Live Status (`/live/venues`):** Stage occupancy monitor showing currently running performance, upcoming session, and stage manager assignment per custom venue.
4. **Upcoming Competitions Timetable (`/live/upcoming`):** Chronological queue of upcoming sessions with countdown to start and registration cutoff status badges.
5. **Completed Competitions Archive (`/live/completed`):** Post-event stage ledger displaying actual start, actual end, net active performance time, and paused duration.
6. **Cancelled Competitions Archive (`/live/cancelled`):** Registry of cancelled competitions with mandatory cancellation reason and stage manager attribution.
7. **Multi-Session Overview (`/live/sessions`):** Dedicated view grouping competitions with multiple heats/sessions to verify independent execution tracking.
8. **Competition Status History Ledger (`/live/history`):** Immutable audit ledger capturing every action type, actor, status transition, timestamp, and notes, with CSV export.
9. **Registration Cutoffs Integration (`/live/registration-status`):** Seamless link to Phase 9 automatic cutoff control desk without duplication.

### 14.3 RBAC & Stage Security
- Only `super_admin`, `admin`, and `venue_coordinator` (for their assigned venue) possess permission to execute live stage actions.
- Read access is available to all authenticated organization members.
- Public display interfaces are strictly excluded from Phase 12 (scheduled for Phase 13).

---

## 15. Phase 13: Live Information Display & Screen Broadcasting Architecture

### 15.1 Core Architecture & Principles
1. **ONE Unified Live Display Webpage (`/display/main`):**
   - Eliminates fragmented multi-mode switching by integrating all three mission-critical live views into one responsive viewport:
     - **Section A:** Main Live Dashboard (Currently Live on stage + Upcoming queue with Phase 9 cutoff alerts).
     - **Section B:** Venue-Wise Live Status (Continuous stage occupancy matrix across custom venues).
     - **Section C:** Full Competition Schedule (Chronological master timetable with automatic pagination).
2. **Strict Section-Only Schedule Rotation:**
   - Automatic page rotation operates exclusively on Section C (Full Competition Schedule).
   - Main Live Dashboard (Section A) and Venue-Wise Status (Section B) remain permanently visible at all times, preventing loss of on-stage performance awareness.
   - Rotation interval is configurable by administrators (default: 20 seconds, adjustable between 5s and 120s).
3. **Database-Driven Zero Preload Compliance:**
   - Venue names and stage records derive strictly from the database. Zero invented or hardcoded venues are inserted.
   - If no venues exist, the screen renders an explanatory empty state ("No venues have been created yet.").
4. **Data Isolation & Privacy Shield:**
   - Dedicated public projection view `v_public_live_display` and public API `/api/display/live-data`.
   - Strictly zero exposure of private student records, student IDs, parent phone numbers, teacher personal numbers, registration records, or attendance registers.

### 15.2 Live Display Sub-Modules & Routes
1. **Public Live Screen (`/display/main` & `/display` redirect):** High-contrast, responsive presentation dashboard designed for LED walls, TVs, projectors, and monitors with full-screen browser presentation (`F11` or `F` key).
2. **Public Live Data API (`/api/display/live-data`):** Secure, non-cached JSON API delivering sanitized public display DTOs with cache-busting headers.
3. **Admin Display Control Center (`/settings/display` & `/live/display-settings`):** Operational control panel for toggling master broadcast power, selecting active event day, adjusting rotation intervals, and managing live announcements.
4. **Live Announcements Subsystem:** Admin-managed announcement alerts with `NORMAL`, `IMPORTANT`, and `URGENT` priority badges and automatic expiry handling.

---

## 16. Phase 14: Quality Assurance, Security Hardening & Production Deployment

### 16.1 Production Security Hardening & HTTP Headers
The application enforces comprehensive enterprise security headers configured in `next.config.ts`:
- **`Strict-Transport-Security`:** `max-age=63072000; includeSubDomains; preload` (enforces HSTS encryption).
- **`X-Content-Type-Options`:** `nosniff` (blocks MIME-type sniffing).
- **`X-Frame-Options`:** `SAMEORIGIN` (prevents clickjacking attacks while allowing trusted iframe previews).
- **`Referrer-Policy`:** `origin-when-cross-origin` (restricts referrer leakage).
- **`Permissions-Policy`:** `camera=(), microphone=(), geolocation=()` (restricts device APIs).
- **`poweredByHeader: false`:** Suppresses server header signature to prevent fingerprinting.

### 16.2 Concurrency & Real-Time Data Integrity
- **Atomic PostgreSQL Sequences:** Primary keys and tracking codes (`STU-`, `REG-`, `INS-`, `TCH-`, `SCH-`, `ANN-`) are generated by atomic sequence counters, eliminating race-condition collisions during concurrent spot registrations.
- **Database Transaction Cutoff Trigger:** Verification trigger `trg_verify_registration_cutoff` operates at the database transaction layer, guaranteeing that late submissions are rejected even under concurrent load.
- **Half-Open Interval Collision Engine:** Venue schedules enforce strict half-open interval `[start, end)` mathematical checks preventing physical stage overlap.

### 16.3 Production Deployment Topology
- **Edge CDN Layer:** Vercel Global Edge Network with automatic HTTP/2, Brotli compression, and SSL/TLS auto-renewal.
- **Application Server:** Next.js 15 App Router running Node.js 24 runtime with hybrid Static Generation (SSG) and Server-Side Rendering (SSR).
- **Database & Storage Layer:** Supabase PostgreSQL 15 deployed in AWS Mumbai (`ap-south-1`) region with Point-in-Time Recovery (PITR) and Row Level Security.
