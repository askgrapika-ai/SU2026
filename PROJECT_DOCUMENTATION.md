# Bharatiya Samskruti Utsav 2026 — Master Project Documentation

**Event:** భారతీయ సంస్కృతి ఉత్సవ్ - 2026 (Bharatiya Samskruti Utsav - 2026)  
**Organized by:** Akondi Simhachalam Services Trust  
**Website:** www.akonditrust.com | **Contact:** 98854 50524  
**Event Dates:** 17, 18, 19 December 2026 (Thursday, Friday, Saturday)  
**Timezone:** Indian Standard Time (IST, UTC +5:30 / Asia/Kolkata)  
**System Type:** Web-Based Competition Management & Live LED Event Display System  
**Development Platform:** Google Antigravity  

---

## 1. Executive Summary & Objective

The **Bharatiya Samskruti Utsav 2026** is a grand 3-day cultural and traditional competitions festival for students from LKG through Degree/PG. The management system is a closed, secure, internal web-based operations platform designed to coordinate:
- Institution onboarding (Schools & Colleges with branch support)
- Master student enrollment with unique formatted IDs (`STU-2026-XXXXX`)
- Teacher and coordinator assignments
- 14 initial traditional and cultural competitions across 5 age/class categories
- Pre-registration and event-day spot registrations with duplicate detection
- Multi-venue scheduling across stages, halls, and rooms with collision prevention
- Automated 10-minute registration cutoff with admin overrides
- Real-time live competition status orchestration (Scheduled, Live, Paused, Completed, Cancelled)
- High-contrast, privacy-shielded public LED display synchronized via Supabase Realtime
- Competition attendance tracking and multi-format analytics/export (Excel, CSV, PDF)

> [!IMPORTANT]
> **Internal Application Only:** Participants, parents, and the public do **not** have access to the management application. Only authenticated administrators and authorized organization members have system access. The public LED display operates as a strictly sanitized, read-only interface.

---

## 2. System Architecture & Tech Stack

```
+-----------------------------------------------------------------------------------+
|                                  USER CLIENTS                                     |
|  +---------------------------+  +---------------------------+  +----------------+ |
|  |     Admin Dashboard       |  |   Organization Portal     |  |   Public LED   | |
|  | (Super Admin, Admins)     |  | (Reg Team, Coordinators)  |  |  Live Display  | |
|  +-------------+-------------+  +-------------+-------------+  +-------+--------+ |
+----------------|------------------------------|------------------------|----------+
                 |                              |                        |
                 | REST / Server Actions        | REST / Server Actions  | Realtime
                 v                              v                        v
+-----------------------------------------------------------------------------------+
|                        APPLICATION LAYER (Next.js 15+ App Router)                 |
|  - TypeScript (Strict Type Safety)                                                |
|  - Tailwind CSS + Shadcn UI Component System                                      |
|  - Server-side Deadline Enforcement & Validation                                  |
|  - Role-Based Access Control (RBAC) & Middleware Route Guards                     |
+-----------------------------------------------------------------------------------+
                                         |
                                         v
+-----------------------------------------------------------------------------------+
|                            DATA LAYER (Supabase / PostgreSQL)                     |
|  - PostgreSQL Database with Strict Foreign Key Relational Integrity               |
|  - Row Level Security (RLS) on all master tables                                  |
|  - PostgreSQL Sequences for Atomic ID Generation (STU-2026-XXXXX, REG-2026-XXXXX)|
|  - Realtime Publication Channels for Live Competition & Announcement Sync         |
|  - Supabase Auth (JWT with Role Claims) & Supabase Storage (Excel/Report files)   |
+-----------------------------------------------------------------------------------+
```

### Technology Specification
- **Framework:** Next.js (App Router, React, TypeScript)
- **Styling & UI:** Tailwind CSS, Shadcn UI, Lucide Icons
- **Data Visualizations:** Recharts
- **Database & Backend Services:** PostgreSQL via Supabase
- **Real-Time Data Streaming:** Supabase Realtime channels
- **Authentication:** Supabase Auth (Role-based access control)
- **File Processing & Storage:** Supabase Storage, XLSX parser/generator, PDF generator
- **Target Deployment:** Vercel / Cloud Container

---

## 3. User Roles & Permission Matrix

| Role | Permissions & Scope | Accessible Modules |
| :--- | :--- | :--- |
| **Super Admin** | Complete unrestricted operational & administrative control | All system modules, User Management, Activity Logs, Settings |
| **Admin** | Operational management of registrations, competitions, schedules, and live status | Institutions, Students, Registrations, Competitions, Venues, Attendance |
| **Registration Team** | Onboarding institutions, enrolling students, processing pre-registrations & spot registrations | Institutions (Read/Add), Students, Registrations, Quick Desk |
| **Venue Coordinator** | Venue monitoring, verifying scheduled sessions, updating live status if granted | Assigned Venues, Competition Schedules, Live Monitor, Attendance |
| **Data Entry Operator** | High-volume student entry, bulk template uploads, profile corrections | Student entry, Excel Import, Registration entry |
| **Viewer** | Read-only visibility for reporting and status monitoring | Read-only dashboards and reports; no create/edit/delete |

---

## 4. Student Categories & Initial 14 Competitions

### 5 Predefined Student Categories
1. **Sub Juniors:** LKG to 2nd Grade
2. **Juniors - 1:** 3rd to 5th Grade
3. **Juniors - 2:** 6th to 8th Grade
4. **Seniors:** 9th Grade to Intermediate (11th & 12th / +2)
5. **Super Seniors:** Degree & Post Graduation (UG / PG)

### Initial 14 Competitions Catalog

| ID | Day | Telugu Name | English / Transliterated Name | Eligible Categories | Format |
| :---: | :---: | :--- | :--- | :--- | :---: |
| **C01** | Day 1 | భగవద్గీత | Bhagavad Gita | All 5 Categories | Individual / Group |
| **C02** | Day 1 | భాగవత పద్య పారాయణం | Bhagavata Padya Parayanam | Sub Juniors, Juniors - 1 | Individual / Group |
| **C03** | Day 1 | బుర్రకథ | Burrakatha | Juniors - 1, Juniors - 2 | Individual / Group |
| **C04** | Day 1 | రామాయణం | Ramayanam | Seniors | Individual / Group |
| **C05** | Day 1 | భారతీయ విజ్ఞాన వైభవం | Bharatiya Vignana Vaibhavam | Juniors - 2 | Individual / Group |
| **C06** | Day 2 | హరికథ పాటలు | Harikatha Paatalu | All 5 Categories | Individual / Group |
| **C07** | Day 2 | రామకథా సుధ | Rama Katha Sudha | Juniors - 2 | Individual / Group |
| **C08** | Day 2 | జ్ఞాన సంగమం | Quiz (Jnana Sangamam) | Seniors | Individual / Group |
| **C09** | Day 2 | జానపద నృత్యాలు | Janapada Nrutyalu | Juniors - 1, Juniors - 2 | Individual / Group |
| **C10** | Day 3 | కథా వాచనం | Story Telling | Sub Juniors, Juniors - 1 | Individual / Group |
| **C11** | Day 3 | క్రాఫ్ట్ వర్క్ | Craft Work | Juniors - 2, Seniors | Individual / Group |
| **C12** | Day 3 | రెట్రో ఇండియన్ డ్రెస్సింగ్ (80's) | Retro Indian Dressing (80's) | All 5 Categories | Individual / Group |
| **C13** | Day 3 | వక్తృత్వం | Elocution | Super Seniors | Individual / Group |
| **C14** | Day 3 | ప్రేరణ | Inspirational Song Dances | Seniors, Super Seniors | Individual / Group |

> [!NOTE]
> **No Hardcoding & No Participant Limits:** Competitions must be completely dynamic in the database. As specified, there is strictly **no competition participant capacity limit** and **no maximum team size**.

---

## 5. Comprehensive Relational Database Architecture

```mermaid
erDiagram
    INSTITUTIONS ||--o{ INSTITUTION_BRANCHES : has
    INSTITUTIONS ||--o{ STUDENTS : enrolls
    INSTITUTION_BRANCHES ||--o{ STUDENTS : assigns
    STUDENT_CATEGORIES ||--o{ CLASSES : maps
    CLASSES ||--o{ STUDENTS : grades
    STUDENT_CATEGORIES ||--o{ STUDENTS : categorizes
    INSTITUTIONS ||--o{ TEACHERS : employs
    TEACHERS ||--o{ TEACHER_ASSIGNMENTS : assigned
    COMPETITIONS ||--o{ COMPETITION_ELIGIBILITY : defines
    STUDENT_CATEGORIES ||--o{ COMPETITION_ELIGIBILITY : qualifies
    EVENT_DAYS ||--o{ COMPETITIONS : hosts
    VENUES ||--o{ COMPETITIONS : allocates
    COMPETITIONS ||--o{ COMPETITION_SCHEDULES : runs
    VENUES ||--o{ COMPETITION_SCHEDULES : places
    COMPETITIONS ||--o{ REGISTRATIONS : receives
    TEAMS ||--o{ REGISTRATIONS : enters
    REGISTRATIONS ||--o{ REGISTRATION_STUDENTS : links
    STUDENTS ||--o{ REGISTRATION_STUDENTS : registered_as
    TEAMS ||--o{ TEAM_MEMBERS : contains
    STUDENTS ||--o{ TEAM_MEMBERS : joins
    REGISTRATIONS ||--o{ ATTENDANCE : records
    STUDENTS ||--o{ ATTENDANCE : marks
```

### Database Schema Specification (23 Core Entities)

1. **`users`**: System user profiles linked to `auth.users(id)` (email, full_name, phone, role, is_active, last_login).
2. **`user_roles`**: Role catalog (`super_admin`, `admin`, `registration_team`, `venue_coordinator`, `data_entry`, `viewer`).
3. **`permissions`**: Granular permission nodes mapped to roles.
4. **`institutions`**: Master school/college records (`id`, `name`, `type` [School/College], `address`, `contact_number`, `email`, `principal_name`, `coordinator_name`, `created_at`).
5. **`institution_branches`**: Multi-branch support (`id`, `institution_id` FK, `branch_name`, `address`, `contact_number`).
6. **`student_categories`**: Age/grade classifications (`id`, `category_name`, `sort_order`).
7. **`classes`**: Grade mappings (`id`, `class_name`, `category_id` FK).
8. **`students`**: Central master student catalog:
   - `id`: Unique formatted string `STU-2026-XXXXX`
   - `student_name`: text (required)
   - `institution_id`: UUID FK (required)
   - `branch_id`: UUID FK (optional)
   - `class_id` / `class_name`: text (required)
   - `category_id`: UUID FK (auto-derived)
   - `parent_phone`: text (required)
   - `institution_contact`: text (required)
   - `created_at`: timestamptz
9. **`teachers`**: Teacher coordinators (`id`, `name`, `institution_id` FK, `branch_id` FK, `designation`, `contact_number`).
10. **`competitions`**:
    - `id`: UUID PK
    - `competition_code`: text (e.g. `COMP-D1-01`)
    - `name_telugu`: text
    - `name_english`: text
    - `description`: text
    - `format`: text (`individual`, `group`, `both`)
    - `event_day_id`: UUID FK
    - `venue_id`: UUID FK
    - `start_time`: time / timestamptz
    - `end_time`: time / timestamptz
    - `registration_closing_time`: timestamptz
    - `status`: text (`NOT_SCHEDULED`, `SCHEDULED`, `REGISTRATION_OPEN`, `CLOSING_SOON`, `REGISTRATION_CLOSED`, `STARTING_SOON`, `LIVE`, `PAUSED`, `COMPLETED`, `CANCELLED`)
11. **`competition_eligibility`**: Link table mapping competition to allowed categories and classes.
12. **`event_days`**: 3 event days (`id`, `day_number` [1, 2, 3], `event_date` [2026-12-17, 2026-12-18, 2026-12-19], `is_active`).
13. **`venues`**: Multi-stage locations (`id`, `name`, `venue_type` [Stage/Hall/Room], `location_details`, `is_active`).
14. **`competition_schedules`**: Detailed operational timeline for each competition session.
15. **`registrations`**: Master registration table:
    - `id`: Formatted string `REG-2026-XXXXX`
    - `registration_type`: text (`PRE_REGISTRATION`, `SPOT_REGISTRATION`)
    - `entry_format`: text (`INDIVIDUAL`, `GROUP`)
    - `competition_id`: UUID FK
    - `team_id`: UUID FK (optional, for group entries)
    - `status`: text (`REGISTERED`, `CANCELLED`, `DISQUALIFIED`)
    - `registered_at`: timestamptz (default now())
    - `registered_by`: UUID FK (user_id)
16. **`registration_students`**: Link table linking `registrations` to `students` (handles individual student registrations and maps team student lists).
17. **`teams`**: Team master entity for group events (`id`, `team_name`, `institution_id` FK, `branch_id` FK, `leader_student_id` FK, `teacher_id` FK).
18. **`team_members`**: Link table between `teams` and individual `students`.
19. **`teacher_assignments`**: Assigning teachers to competitions, students, or venues.
20. **`attendance`**: Registration attendance logs (`id`, `registration_id` FK, `student_id` FK, `status` [`PRESENT`, `ABSENT`, `NOT_MARKED`], `marked_by` FK, `marked_at`).
21. **`announcements`**: Live display public alerts (`id`, `title`, `message`, `priority` [`NORMAL`, `HIGH`, `URGENT`], `display_start`, `display_end`, `status` [`ACTIVE`, `ARCHIVED`]).
22. **`activity_logs`**: Immutable audit logs (`id`, `user_id` FK, `user_name`, `action`, `module`, `record_id`, `description`, `created_at`).
23. **`system_settings`**: Global config keys (event dates, registration grace periods, broadcast messages, LED banner speed).

---

## 6. Review of the 14 Development Phases

To ensure rigorous execution and adhere strictly to instructions, the project is structured into **14 discrete, sequential development phases**:

```mermaid
flowchart TD
    P01[Phase 1: Project Foundation & Architecture] --> P02[Phase 2: Authentication & RBAC]
    P02 --> P03[Phase 3: Institution & Branch Management]
    P03 --> P04[Phase 4: Student & Teacher Master Databases]
    P04 --> P05[Phase 5: Registration Engine & Duplicate Detection]
    P05 --> P06[Phase 6: Competition Database & Eligibility Rules]
    P06 --> P07[Phase 7: Event Days & Multi-Venue Scheduling]
    P07 --> P08[Phase 8: Registration Cutoff Automation T-10m]
    P08 --> P09[Phase 9: Live Competition Control & State Machine]
    P09 --> P10[Phase 10: Central LED Display & Privacy Shield]
    P10 --> P11[Phase 11: Competition Attendance Management]
    P11 --> P12[Phase 12: Analytics, Reports & Multi-Format Exporter]
    P12 --> P13[Phase 13: Excel Bulk Import & Validation Engine]
    P13 --> P14[Phase 14: System Audit, End-to-End Verification & Deployment]
```

### Detailed Phase Breakdown

#### Phase 1: Project Foundation & Tech Setup
- Next.js setup with App Router, TypeScript, and strict linting
- Tailwind CSS configuration and Shadcn UI core component installation
- Supabase client and server SDK integration with environment configuration
- Baseline database migrations and core table schemas
- Centralized project layout and reusable design token system

#### Phase 2: Authentication & Role-Based Access Control (RBAC)
- Supabase Auth integration with secure session handling
- Role hierarchy setup (`Super Admin`, `Admin`, `Registration Team`, `Venue Coordinator`, `Data Entry Operator`, `Viewer`)
- Protected route middleware restricting admin sections
- PostgreSQL Row Level Security (RLS) policies isolating user roles

#### Phase 3: Institution & Branch Management
- Schools and Colleges master catalog
- Multi-branch relationship management
- Institution search, type filtering (School vs College), and address/contact tracking
- Institution profile view detailing all enrolled students and competition participation

#### Phase 4: Student & Teacher Master Databases
- Master student repository with atomic `STU-2026-XXXXX` ID generation
- Automatic category derivation based on class selection
- Central student profile, history view, and edit tracking
- Teacher & coordinator catalog with school affiliations and multi-competition assignments

#### Phase 5: Registration Engine & Duplicate Detection (Critical Module)
- Dual registration pathways: Pre-Registration and Spot/Quick Registration desks
- Individual registration workflow linking one student to one competition
- Group registration workflow linking one team and multiple students to one registration ID (`REG-2026-XXXXX`)
- **Strict Duplicate Detection Engine:** Compares `Student Name + Institution + Class + Competition Name`
  - Blocks and alerts if student registers twice for the *same* competition
  - Seamlessly permits registration if the student enters a *different* competition

#### Phase 6: Competition Management & Eligibility Rules
- Dynamic database-driven competition catalog
- Seeding the initial 14 competitions across Day 1, Day 2, and Day 3
- Category eligibility rules mapping (Sub Juniors, Juniors-1, Juniors-2, Seniors, Super Seniors)
- Registration format configuration (Individual, Group, Both)
- Full admin CRUD capabilities (add, edit, toggle active status) with **zero hardcoding**

#### Phase 7: Event Day & Multi-Venue Scheduling
- Day-wise operational workspace (Day 1: 17 Dec, Day 2: 18 Dec, Day 3: 19 Dec 2026)
- Multi-venue directory (Main Stage, Secondary Stage, Hall 01, Hall 02, Room 01, Room 02, etc.)
- Timeline and schedule matrix supporting simultaneous competitions across different venues
- **Collision Prevention System:** Automatically flags accidental overlapping schedules at the same venue

#### Phase 8: Registration Closing Automation (Critical Cutoff Engine)
- Automatic formula execution: `Registration Closing Time = Competition Start Time - 10 Minutes`
- Dynamic countdown timers and status progression (`OPEN` -> `CLOSING SOON` [T-20m] -> `5 MINUTES LEFT` [T-15m] -> `CLOSED` [T-10m])
- Backend server-side timestamp validation preventing race conditions or client clock tampering
- Super Admin manual override panel (Extend, Reopen, Close) with mandatory audit logging

#### Phase 9: Live Competition Control & State Machine
- Operational control console for live stage managers
- 10-state life-cycle transitions (`NOT SCHEDULED`, `SCHEDULED`, `REGISTRATION OPEN`, `CLOSING SOON`, `REGISTRATION CLOSED`, `STARTING SOON`, `LIVE`, `PAUSED`, `COMPLETED`, `CANCELLED`)
- Admin controls to Start, Pause, Resume, Complete, Cancel, or Reschedule
- Millisecond-accurate recording of actual start, pause, resume, and completion times

#### Phase 10: Central LED Live Display & Privacy Shield
- Public-facing full-screen landscape display optimized for large LED boards/televisions
- Real-time instant updates via Supabase Realtime WebSocket events
- Sections for "Happening Now", "Up Next", "Venue Status", and "Live Announcements"
- **Strict Privacy Shield:** Database-enforced isolation ensuring participant names, parent phone numbers, and institution records are never transmitted or rendered on the public screen

#### Phase 11: Attendance Management
- Real-time roll-call register for individual student entries, group teams, and teacher coordinators
- Status markers (`PRESENT`, `ABSENT`, `NOT MARKED`)
- Day-wise and venue-wise filtering for on-ground coordinators
- Immediate synchronization with participant reporting

#### Phase 12: Analytics, Dashboard & Multi-Format Reporting
- Real-time KPI summary cards (Total Institutions, Students, Registrations, Pre vs. Spot breakdown)
- Visual analytics charts using Recharts (Category distribution, Day-wise volume, Venue utilization)
- Comprehensive export engine generating clean XLSX, CSV, and printable PDF reports

#### Phase 13: Excel Bulk Import & Verification Engine
- Downloadable official XLSX student registration template
- Multi-stage upload processing: column verification, mandatory field validation, institution matching, class eligibility verification, and duplicate check
- Detailed error reporting modal showing exact row-level failures before database commitment

#### Phase 14: System Audit, End-to-End Verification & Production Readiness
- Comprehensive end-to-end integration testing across all 13 prior phases
- Concurrency and stress testing on spot registration duplicate checks
- Real-time broadcast latency testing under weak network conditions
- Automated database backup procedures and production environment hardening

---

## 7. Critical Technical Conflicts & Prevention Strategies

| Conflict / Technical Risk | Root Cause | Architectural Mitigation Strategy |
| :--- | :--- | :--- |
| **1. Client Clock Desynchronization** | Client machine clocks drifting or set incorrectly during spot registration desks. | **Server-Side Enforcement:** Deadline calculations and cutoff rejections are executed strictly via PostgreSQL server timestamps (`NOW() AT TIME ZONE 'Asia/Kolkata'`) and server actions, never client JavaScript `Date()`. |
| **2. Concurrent Duplicate Submissions** | Two operators entering the same student for the same competition simultaneously. | **Database Constraint & Transaction:** Composite unique index on `(lower(student_name), institution_id, class_name, competition_id)` inside a serialized database transaction prevents race-condition duplicates. |
| **3. ID Sequence Collisions** | Incrementing IDs using client-side table row counts. | **PostgreSQL Native Sequences:** Atomic sequence generation (`CREATE SEQUENCE stu_seq_2026`) formatted with `lpad` ensures zero duplicate IDs across concurrent writes. |
| **4. Accidental Venue Double-Booking** | Multiple administrators scheduling different competitions in the same hall at the same time. | **Interval Overlap Validation:** Backend check ensuring no existing active schedule has overlapping `[start_time, end_time)` on the same `venue_id` and `event_day_id`. |
| **5. Privacy Leak on Public LED Board** | Public display endpoint accidentally querying the master `students` table. | **Sanitized Public Database View:** The LED display queries an isolated public view (`vw_public_live_schedule`) that omits all personally identifiable information (PII). |
| **6. Stale Display during Network Drops** | LED display lost socket connection to realtime server. | **Resilient Fallback Polling:** Supabase Realtime channel paired with a 30-second heart-beat fallback polling mechanism ensures the LED display self-heals immediately after network recovery. |

---

## 8. UI Design System Guidelines

- **Style:** Clean, modern, high-contrast, professional event operations dashboard.
- **Color Palette:**
  - Primary Accent: Deep Forest Green (`#426c5b` / `#315b49`) representing traditional auspicious Indian aesthetics without cluttered festival poster motifs.
  - Neutral Base: Minimal warm grey / ivory tones (`#f7f8f6`, `#ffffff`, `#e6eae5`).
  - Status Indicators:
    - `LIVE` / `PRESENT` / `OPEN`: Emerald Green (`#e9f2eb` bg, `#4d7b5d` text)
    - `CLOSING SOON` / `UPCOMING`: Warm Amber (`#fbf1df` bg, `#a47a36` text)
    - `CLOSED` / `ABSENT` / `CANCELLED`: Crimson Red (`#f8e9e7` bg, `#b65e57` text)
    - `PAUSED` / `NOT MARKED`: Slate Gray (`#f0f2f1` bg, `#69746e` text)
- **Typography:** Inter / system font with high legibility; clear numerical hierarchy for timers and IDs.
- **LED Display Design:** Large high-contrast typography, high-visibility status badges, dark/contrast border styling readable from 20+ meters away.

---

## 9. Development Rules & Governance

1. Review and adhere strictly to all 15 project instructions.
2. Complete each phase sequentially; do not skip phases.
3. Every completed module must be verified before proceeding.
4. No dummy data in production modules.
5. All schema changes must be documented in versioned SQL migration scripts.
6. Await explicit user authorization before commencing Phase 1.
