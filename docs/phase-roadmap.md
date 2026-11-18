# Master Development Roadmap — Bharatiya Samskruti Utsav 2026

The project lifecycle is organized into 14 distinct, sequential development phases. Each phase requires rigorous implementation, testing, verification, and explicit user sign-off before proceeding to the subsequent phase.

---

## The 14 Development Phases

```
[Phase 1] Foundation & Design System (CURRENT)
    │
[Phase 2] Authentication & Role-Based Access Control (RBAC)
    │
[Phase 3] Institution & Branch Management
    │
[Phase 4] Student & Teacher Master Databases
    │
[Phase 5] Registration Engine & Duplicate Detection (Pre & Spot)
    │
[Phase 6] Competition Catalog & Eligibility Rules (14 Competitions)
    │
[Phase 7] Event Days & Multi-Venue Scheduling (Collision Prevention)
    │
[Phase 8] Registration Closing Automation (T-10m Backend Enforcement)
    │
[Phase 9] Live Competition Control & State Machine (10 States)
    │
[Phase 10] Central LED Live Display & Privacy Shield (Realtime Sync)
    │
[Phase 11] Competition Attendance Management (Students, Teams, Teachers)
    │
[Phase 12] Analytics Dashboard & Multi-Format Reporting (XLSX, CSV, PDF)
    │
[Phase 13] Bulk Excel Import & Multi-Stage Validation Engine
    │
[Phase 14] End-to-End System Audit, Performance Testing & Deployment
```

---

## Detailed Phase Breakdown

### Phase 1: Project Foundation & Design System (ACTIVE)
- **Scope:** Next.js App Router setup, TypeScript configuration, Tailwind CSS, Shadcn UI primitives, Supabase browser/server client structure, base migrations, navigation structure, initial dashboard, responsive layouts, and project documentation.
- **Dependencies:** None.

### Phase 2: Authentication & Role-Based Access Control (RBAC)
- **Scope:** Supabase Auth integration, session persistence via cookies, 6-role hierarchy (Super Admin, Admin, Registration Team, Venue Coordinator, Data Entry, Viewer), route middleware, and database Row Level Security (RLS).
- **Dependencies:** Phase 1.

### Phase 3: Institution & Branch Management
- **Scope:** Schools and colleges database, multi-branch relationships, contact directory, institution search and filtering, and institution profile views.
- **Dependencies:** Phase 2.

### Phase 4: Student & Teacher Master Databases
- **Scope:** Master student database, sequence-generated `STU-2026-XXXXX` IDs, automatic class-to-category derivation, teacher coordinator directory, and multi-competition assignments.
- **Dependencies:** Phase 3.

### Phase 5: Registration Engine & Duplicate Detection
- **Scope:** Pre-registration and spot registration desks, sequence-generated `REG-2026-XXXXX` IDs, individual and group team workflows, and strict duplicate detection (`Name + Institution + Class + Competition`).
- **Dependencies:** Phase 4.

### Phase 6: Competition Management & Eligibility Rules
- **Scope:** Database-driven competition catalog (14 cultural competitions), category and grade eligibility rules, registration formats (Individual, Group, Both), with zero participant capacity limits.
- **Dependencies:** Phase 5.

### Phase 7: Event Days & Multi-Venue Scheduling
- **Scope:** 3 Festival Days management (17–19 Dec 2026), venues directory (Main Stage, Secondary Stage, Halls, Rooms), timeline matrix, and automatic venue schedule collision prevention.
- **Dependencies:** Phase 6.

### Phase 8: Registration Closing Automation
- **Scope:** Automated formula engine (`Cutoff = Start Time - 10 Minutes`), status progression (`OPEN` -> `CLOSING SOON` -> `5 MIN LEFT` -> `CLOSED`), server-side timestamp validation, and Super Admin manual override.
- **Dependencies:** Phase 7.

### Phase 9: Live Competition Control & State Machine
- **Scope:** Live stage control panel, 10-state life-cycle transitions (Scheduled, Registration Open, Starting Soon, Live, Paused, Completed, Cancelled), and millisecond-accurate timestamp logging.
- **Dependencies:** Phase 8.

### Phase 10: Central LED Live Display & Privacy Shield
- **Scope:** Dedicated full-screen landscape route (`/display/main`), Supabase Realtime synchronization, live clock, Happening Now / Up Next / Venue boards, and strict privacy isolation (zero PII exposure).
- **Dependencies:** Phase 9.

### Phase 11: Attendance Management
- **Scope:** Roll-call register for individual students, group teams, and teacher coordinators with status markers (`PRESENT`, `ABSENT`, `NOT MARKED`), filtered by competition and venue.
- **Dependencies:** Phase 10.

### Phase 12: Analytics Dashboard & Multi-Format Reporting
- **Scope:** Executive KPI summary cards, Recharts visual analytics, and multi-format data export engine (XLSX, CSV, printable PDF).
- **Dependencies:** Phase 11.

### Phase 13: Bulk Excel Import & Validation Engine
- **Scope:** Downloadable official XLSX template, multi-stage upload parser (column checks, mandatory fields, institution matching, eligibility validation, and duplicate pre-check), and row-level error reporting.
- **Dependencies:** Phase 12.

### Phase 14: End-to-End System Audit & Deployment Readiness
- **Scope:** Comprehensive integration testing, concurrency stress testing on spot registrations, realtime failover tests, database backup verification, production Vercel deployment, and final handover.
- **Dependencies:** Phase 13.
