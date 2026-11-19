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
