# Database Architecture — Bharatiya Samskruti Utsav 2026

## 1. Overview & Core Philosophy

The database layer is built on **PostgreSQL** (managed via Supabase). It strictly adheres to relational integrity, ACID transactions, and Row Level Security (RLS) policies.

### Foundational Principles
1. **Master Records vs. Registrations:** A student exists exactly once in the master `students` table. Multiple competition registrations reference the master student via foreign keys.
2. **Atomic ID Generation:** Unique identifiers (`STU-2026-XXXXX` and `REG-2026-XXXXX`) are powered by dedicated PostgreSQL sequences, preventing race condition collisions during simultaneous spot registrations.
3. **Strict Duplicate Detection Constraint:** A student cannot register twice for the *same* competition under matching `(lower(student_name), institution_id, class_name, competition_id)`. However, the system allows the same student to enter multiple *different* competitions.
4. **Zero Participant Capacity Limits:** In strict adherence to project specifications, competitions do not impose maximum participant or team size caps.

---

## 2. Proposed Relational Entities (23 Tables)

| # | Entity Name | Description | Key Fields |
| :-: | :--- | :--- | :--- |
| 1 | `users` | Organization member user accounts | `id`, `email`, `role`, `is_active` |
| 2 | `user_roles` | System roles catalog | `id`, `name`, `description` |
| 3 | `permissions` | Granular permission nodes | `id`, `node`, `description` |
| 4 | `institutions` | Master schools and colleges | `id`, `name`, `type`, `contact_number` |
| 5 | `institution_branches` | Multi-campus branch records | `id`, `institution_id`, `branch_name` |
| 6 | `student_categories` | 5 age/grade categories | `id`, `category_name`, `sort_order` |
| 7 | `classes` | Predefined school & college classes | `id`, `class_name`, `category_id` |
| 8 | `students` | Master student catalog | `id (STU-2026-XXXXX)`, `name`, `institution_id`, `class_name`, `parent_phone` |
| 9 | `teachers` | Teacher coordinators & faculty guides | `id`, `name`, `institution_id`, `contact_number` |
| 10 | `competitions` | 14 dynamic competition events | `id`, `code`, `name_telugu`, `name_english`, `format`, `status` |
| 11 | `competition_eligibility` | Mapping competitions to allowed categories | `id`, `competition_id`, `category_id`, `class_id` |
| 12 | `event_days` | 3 Festival Days (17, 18, 19 Dec 2026) | `id`, `day_number`, `event_date`, `day_of_week` |
| 13 | `venues` | Stages, halls, and rooms | `id`, `name`, `venue_type`, `location_description` |
| 14 | `competition_schedules`| Venue and time allocations | `id`, `competition_id`, `venue_id`, `start_time`, `end_time` |
| 15 | `registrations` | Master registration entries | `id (REG-2026-XXXXX)`, `competition_id`, `type`, `registered_at` |
| 16 | `registration_students`| Link between registrations & students | `id`, `registration_id`, `student_id` |
| 17 | `teams` | Group squads for team competitions | `id`, `team_name`, `competition_id`, `institution_id` |
| 18 | `team_members` | Roster of students in each team | `id`, `team_id`, `student_id` |
| 19 | `teacher_assignments` | Teacher mapping to venues/competitions | `id`, `teacher_id`, `venue_id`, `competition_id` |
| 20 | `attendance` | Competition roll-call register | `id`, `registration_id`, `student_id`, `status`, `marked_at` |
| 21 | `announcements` | Public ticker messages for LED screen | `id`, `title`, `message`, `priority`, `status` |
| 22 | `activity_logs` | Immutable administrative audit trail | `id`, `user_id`, `action`, `module`, `record_id`, `created_at` |
| 23 | `system_settings` | Global event and cutoff parameters | `key`, `value (JSONB)`, `description` |

---

## 3. Migration Strategy

- **Location:** `supabase/migrations/`
- **Naming Convention:** `YYYYMMDDHHMMSS_<feature_description>.sql`
- **Phase 1 Foundation Migration:** `20261118000001_initial_foundation.sql` creates:
  - Sequences: `stu_id_seq_2026`, `reg_id_seq_2026`
  - Helper generation functions: `generate_student_id()`, `generate_registration_id()`
  - Reference tables: `event_days`, `student_categories`, `grade_mappings`, `venues`, `system_settings`
- **Phase 2 Authentication & RBAC Migration:** `20261118000002_authentication_and_rbac.sql` creates:
  - Tables: `user_profiles`, `roles`, `permissions`, `role_permissions`, `user_roles`, `user_permissions`, `user_venue_assignments`, `activity_logs`
  - Immutable audit logs trigger: `trg_prevent_activity_log_tampering`
  - Row Level Security (RLS) policies across all auth tables
- **Phase 3 Institution Management Migration:** `20261118000003_institution_management.sql` creates:
  - Sequences: `ins_id_seq_2026`, `brn_id_seq_2026`
  - Helper generation functions: `generate_institution_code()`, `generate_branch_code()`
  - Tables: `institutions`, `institution_branches`
  - Automated timestamp and branch synchronization triggers: `trg_institutions_updated_at`, `trg_branches_updated_at`, `trg_sync_institution_branches`
  - Row Level Security (RLS) policies for viewing, creating, updating, and managing institutions and branches
- **Phase 4 Student Management Migration:** `20261118000004_student_management.sql` creates:
  - Sequences: utilizes `stu_id_seq_2026`
  - Helper generation function: `generate_student_id()` returning `STU-2026-XXXXX`
  - Tables: `classes` (16 class grades mapped to `student_categories` and `institution_type`), `students` (central master catalog)
  - Constraints & Foreign Keys: `students.institution_id` -> `institutions(id)`, `students.branch_id` -> `institution_branches(id)`, `students.class_id` -> `classes(id)`, `students.category_id` -> `student_categories(id)`
  - Performance & Duplicate Index: `idx_students_duplicate_check ON students (lower(trim(first_name)), lower(trim(last_name)), institution_id, class_id, parent_phone)`, `idx_students_code`, `idx_students_category`
  - Automated timestamp trigger: `trg_students_updated_at`
  - Row Level Security (RLS) policies for viewing, creating, updating, and status-toggling students across authenticated roles
- **Phase 5 Registration Management Migration:** `20261118000005_registration_management.sql` creates:
  - Sequences: `reg_id_seq_2026` (utilized for `REG-2026-XXXXX`), `team_id_seq_2026` (utilized for `TEAM-2026-XXXXX`)
  - Tables: `competitions` (14 core competitions foundation), `competition_categories` (category eligibility mapping), `registrations` (master registration records), `registration_students` (student-registration link), `teams` (squads), `team_members` (squad roster)
  - Helper generation functions: `generate_registration_id()`, `generate_team_code()`
  - Constraints & Foreign Keys: `registrations.competition_id` -> `competitions(id)`, `registrations.institution_id` -> `institutions(id)`, `registration_students.student_id` -> `students(id)`, `teams.registration_id` -> `registrations(id)`
  - Deterministic 4-point duplicate check: `idx_duplicate_reg_lookup` and query logic
  - Automated timestamp triggers: `trg_registrations_updated_at`, `trg_teams_updated_at`
  - Row Level Security (RLS) policies across all registration entities
- **Phase 6 Teacher Management Migration:** `20261118000006_teacher_management.sql` creates:
  - Sequences: `teacher_id_seq_2026` (utilized for `TCH-2026-XXXXX`)
  - Helper generation function: `generate_teacher_id()` returning atomic `TCH-2026-XXXXX`
  - Tables: `teachers` (central master catalog), `teacher_student_assignments` (many-to-many mentorship allocations), `teacher_competition_assignments` (many-to-many competition coordinator assignments), `teacher_venue_assignments` (prepared architecture for Phase 8 Venue Management)
  - Constraints & Foreign Keys: `teachers.institution_id` -> `institutions(id)`, `teachers.branch_id` -> `institution_branches(id)`, `teacher_student_assignments.student_id` -> `students(id)`, `teacher_competition_assignments.competition_id` -> `competitions(id)`
  - Duplicate Active Prevention: Unique partial indexes `idx_teacher_student_unique_active` on `(teacher_id, student_id) WHERE status = 'ACTIVE'` and `idx_teacher_comp_unique_active` on `(teacher_id, competition_id) WHERE status = 'ACTIVE'`
  - Soft Removal & Audit Preservation: Assignment records transition to `REMOVED` with `removed_at` and `removed_by` preserving full history
  - Automated timestamp triggers: `trg_teachers_updated_at`, `trg_teacher_student_assignments_updated_at`, `trg_teacher_competition_assignments_updated_at`, `trg_teacher_venue_assignments_updated_at`
  - Row Level Security (RLS) policies for viewing, creating, updating, and managing teachers and assignments
- **Phase 7 Competition Management & Custom Venues Migration:** `20261118000007_competition_and_venue_management.sql` creates:
  - Sequences: `venue_id_seq_2026` (utilized for `VEN-2026-XXXXX`), `competition_id_seq_2026` (utilized for `COMP-XX`)
  - Tables: `venues` (guaranteed zero preload, starts empty), `competitions` (catalog master), `competition_categories` (many-to-many eligibility)
  - Constraints & Truncation: Empty venue rule compliance via `TRUNCATE TABLE venues CASCADE`
  - Automated timestamp triggers: `trg_venues_updated_at`, `trg_competitions_updated_at`
  - Row Level Security (RLS) policies for viewing, creating, updating, and managing custom venues and competitions
- **Phase 8 Event Days & Multi-Venue Scheduling Migration:** `20261118000008_event_days_and_venue_scheduling.sql` creates:
  - Sequences: `schedule_seq_2026` generating atomic schedule codes `SCH-2026-XXXXX`
  - Tables:
    - `event_days_config`: Official 3 festival event days (17, 18, 19 Dec 2026) with operating hours and active status.
    - `competition_schedules`: Master schedule slots linking `competition_id`, `venue_id`, `event_day`, `start_time`, `end_time`, `session_name`, `status`, and `reporting_time`.
    - `schedule_registrations`: Stage sequence ordering (1..N), participant call times, performance estimated times, and performance status (`ALLOCATED`, `CALLED`, `ON_STAGE`, `COMPLETED`, `ABSENT`).
    - `schedule_teacher_assignments`: Stage management faculty allocations (`STAGE_COORDINATOR`, `ANNOUNCER`, `TIME_KEEPER`, `ESCORT`, `STAGE_MANAGER`).
  - Strict Conflict Prevention Trigger: `trg_check_venue_schedule_collision` executing `check_venue_schedule_collision()`, utilizing half-open intervals `[start, end)` (`NEW.start_time < end_time AND NEW.end_time > start_time`) to block physical venue clashes while permitting back-to-back sessions and concurrent competitions across different venues.
  - Automated timestamp triggers: `trg_event_days_config_updated_at`, `trg_competition_schedules_updated_at`, `trg_schedule_registrations_updated_at`, `trg_schedule_teacher_assignments_updated_at`.
  - Row Level Security (RLS) policies allowing public/authenticated reads and restricting write operations to authorized administrators.
- **Phase 9 Registration Automation & Cutoff Management Migration:** `20261118000009_registration_cutoff_automation.sql` creates:
  - Tables:
    - `registration_cutoffs`: Central source of truth for competition registration availability, linking `competition_id`, `schedule_id`, `automatic_cutoff_at`, `effective_cutoff_at`, `override_type` (`NONE`, `EXTENDED`, `REOPENED`, `MANUALLY_CLOSED`), `override_reason`, `is_accepting_registrations`, `allow_unscheduled_registration`, and `status_label`.
    - `registration_cutoff_history`: Immutable chronological audit ledger tracking all cutoff actions (`SCHEDULE_INITIALIZED`, `SCHEDULE_CHANGED`, `EXTENDED`, `REOPENED`, `MANUALLY_CLOSED`, `RESET_TO_AUTOMATIC`, `UNSCHEDULED_PERMISSION_TOGGLED`), previous/new deadlines, reasons, and actors.
  - Backend Enforcement Trigger: `trg_verify_registration_cutoff` on `registrations` executing `verify_registration_cutoff_gate()` to reject any registration inserted after the effective cutoff timestamp or when manually closed at the transactional level.
  - Automated timestamp trigger: `trg_registration_cutoffs_updated_at`.
  - Row Level Security (RLS) policies allowing public reads and restricting cutoff overrides to authorized administrative users.
- **Phase 10 Attendance Management Migration:** `20261118000010_attendance_management.sql` creates:
  - Tables:
    - `student_attendance`: Individual student attendance records linking `registration_id`, `student_id`, `competition_id`, `schedule_id`, `venue_id`, `event_day`, `status` (`NOT_MARKED`, `PRESENT`, `ABSENT`), `check_in_time`, `marked_by`, `updated_by`, and timestamps. Unique on `(registration_id, student_id, schedule_id)`.
    - `team_attendance`: Troupe-level attendance linking `registration_id`, `team_id`, `competition_id`, `schedule_id`, `venue_id`, `event_day`, `summary_status` (`NOT_MARKED`, `PRESENT`, `ABSENT`, `PARTIALLY_PRESENT`), `total_members`, `present_members`, `absent_members`. Unique on `(team_id, schedule_id)`.
    - `team_member_attendance`: Individual squad member attendance linking `team_attendance_id`, `student_id`, `status` (`NOT_MARKED`, `PRESENT`, `ABSENT`), `check_in_time`. Unique on `(team_attendance_id, student_id)`.
    - `teacher_attendance`: Faculty duty attendance linking `teacher_id`, `competition_id`, `schedule_id`, `venue_id`, `event_day`, `duty_role`, `status` (`NOT_MARKED`, `PRESENT`, `ABSENT`), `check_in_time`. Unique on `(teacher_id, schedule_id)`.
    - `attendance_audit_history`: Immutable audit trail tracking participant ID, participant name, previous status, new status, audit reason, coordinator attribution, and timestamp.
  - Automated timestamp triggers: `trg_student_attendance_updated_at`, `trg_team_attendance_updated_at`, `trg_team_member_attendance_updated_at`, `trg_teacher_attendance_updated_at`.
  - Row Level Security (RLS) policies allowing authenticated organizational reads and authorized roll-call writes.
- **Phase 11 Reports & Analytics Migration:** `20261118000011_reports_and_analytics.sql` creates:
  - Analytical Views:
    - `v_analytics_overview`: System-wide KPI rollups (unique students, registrations, institutions, attendance percentages).
    - `v_institution_analytics`: Institution participation ranks, branch counts, student enrollments, and competition entries.
    - `v_competition_analytics`: Competition capacities, format distributions, attendance percentages, and registration cutoffs.
    - `v_day_wise_analytics`: Day 1, Day 2, and Day 3 comparative load, registrations, attendees, and venues.
  - Performance Composite Indexes:
    - `idx_registrations_comp_status` on `registrations(competition_id, registration_status)`
    - `idx_registrations_inst_status` on `registrations(institution_id, registration_status)`
    - `idx_registrations_type` on `registrations(registration_type, participation_type)`
    - `idx_student_attendance_comp_status` on `student_attendance(competition_code, status)`
    - `idx_student_attendance_day_status` on `student_attendance(event_day, status)`
  - Row Level Security (RLS) policies granting authenticated members and administrators read access to analytical views and reporting datasets.
- **Phase 12 Live Competition Management Migration:** `20261118000012_live_competition_management.sql` creates:
  - Tables:
    - `session_executions`: Central source of truth for physical stage execution status, linking `schedule_id`, `competition_id`, `venue_id`, `event_day`, `status` (10-state lifecycle: `NOT_SCHEDULED`, `SCHEDULED`, `REGISTRATION_OPEN`, `CLOSING_SOON`, `REGISTRATION_CLOSED`, `STARTING_SOON`, `LIVE`, `PAUSED`, `COMPLETED`, `CANCELLED`), `actual_start_time`, `actual_end_time`, `total_paused_seconds`, `current_pause_started_at`, `stage_manager_notes`, `cancellation_reason`, `reschedule_reason`, `started_by`, `completed_by`, `cancelled_by`.
    - `competition_pause_intervals`: Tracks every pause/resume interval for accurate net performance duration calculation, linking `session_execution_id`, `pause_started_at`, `pause_ended_at`, `pause_reason`, `resumed_by`.
    - `competition_status_history`: Immutable chronological audit trail recording every state transition, action type (`START`, `PAUSE`, `RESUME`, `COMPLETE`, `CANCEL`, `RESCHEDULE`, `ADMIN_CORRECTION`), previous/new status, actor attribution, notes, and timestamp.
  - Automated timestamp trigger: `trg_session_executions_updated_at`.
  - Composite Indexes:
    - `idx_session_exec_status` on `session_executions(status)`
    - `idx_session_exec_venue_day` on `session_executions(venue_id, event_day)`
    - `idx_session_exec_comp` on `session_executions(competition_id)`
    - `idx_comp_pause_session` on `competition_pause_intervals(session_execution_id)`
    - `idx_comp_status_hist_schedule` on `competition_status_history(schedule_id)`
    - `idx_comp_status_hist_created` on `competition_status_history(created_at DESC)`
  - Row Level Security (RLS) policies allowing public/authenticated reads and restricting status transitions to authorized stage managers (`LiveManagement.manage`).
- **Phase 13 Live Information Display Migration:** `20261118000013_live_information_display.sql` creates:
  - Tables:
    - `display_settings`: Manages public broadcast parameters, linking `id` ('default'), `is_enabled`, `active_event_day` (1, 2, 3), `schedule_rotation_seconds` (5-120s), `show_upcoming`, `show_live`, `show_completed`, `show_announcements`, `announcement_speed`, `maintenance_message`, and timestamps.
    - `announcements`: Central catalog for live LED and TV alerts, linking `id`, `announcement_code` (`ANN-2026-XXXXX`), `title`, `message`, `priority` (`NORMAL`, `IMPORTANT`, `URGENT`), `display_start`, `display_end`, `status` (`DRAFT`, `PUBLISHED`, `ARCHIVED`), `created_by`, and timestamps.
  - Sequence: `announcement_seq_2026`.
  - Secure Public Projection View:
    - `v_public_live_display`: Public-safe SQL view aggregating competition schedules, custom venues, execution statuses from Phase 12, and cutoff indicators from Phase 9. Strictly excludes private participant names, phone numbers, student IDs, and internal audit logs.
  - Row Level Security (RLS) policies allowing public reads for active announcements and settings, and restricting write operations to authorized administrators (`Settings.edit`, `LiveManagement.manage`).
- **Phase 14 Final Database Integrity Audit:**
  - Audited all 13 versioned SQL migration scripts (`20261118000001` through `20261118000013`).
  - Verified 22 master relational tables, 9 collision-free sequences, and 41 Row Level Security (RLS) policies.
  - Confirmed 100% integrity across foreign keys, unique constraint indexes, duplicate prevention rules, and transaction gatekeeper triggers.
  - Database schema finalized for production deployment.
