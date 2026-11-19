-- ====================================================================
-- Bharatiya Samskruti Utsav 2026 (భారతీయ సంస్కృతి ఉత్సవ్ - 2026)
-- Migration: 20261118000011_reports_and_analytics.sql
-- Module: Phase 11 — Reports & Analytics Management
-- Description: Aggregation views, analytics reporting functions, and
--              indexes for high-performance event analytics.
-- ====================================================================

-- 1. Analytics Overview Aggregation View
CREATE OR REPLACE VIEW v_analytics_overview AS
SELECT
    (SELECT COUNT(*) FROM institutions) AS total_institutions,
    (SELECT COUNT(*) FROM institutions WHERE institution_type = 'SCHOOL') AS total_schools,
    (SELECT COUNT(*) FROM institutions WHERE institution_type = 'COLLEGE') AS total_colleges,
    (SELECT COUNT(*) FROM students WHERE status = 'ACTIVE') AS total_students,
    (SELECT COUNT(*) FROM teachers WHERE status = 'ACTIVE') AS total_teachers,
    (SELECT COUNT(*) FROM competitions) AS total_competitions,
    (SELECT COUNT(*) FROM registrations WHERE status = 'CONFIRMED') AS total_registrations,
    (SELECT COUNT(*) FROM registrations WHERE status = 'CONFIRMED' AND participation_type = 'INDIVIDUAL') AS individual_registrations,
    (SELECT COUNT(*) FROM registrations WHERE status = 'CONFIRMED' AND participation_type = 'GROUP') AS group_registrations,
    (SELECT COUNT(*) FROM registrations WHERE status = 'CONFIRMED' AND registration_type = 'PRE_REGISTRATION') AS pre_registrations,
    (SELECT COUNT(*) FROM registrations WHERE status = 'CONFIRMED' AND registration_type = 'SPOT_REGISTRATION') AS spot_registrations,
    (SELECT COUNT(*) FROM student_attendance WHERE status = 'PRESENT') AS students_present,
    (SELECT COUNT(*) FROM student_attendance WHERE status = 'ABSENT') AS students_absent,
    (SELECT COUNT(*) FROM student_attendance WHERE status = 'NOT_MARKED') AS students_not_marked;

-- 2. Institution Analytics Summary View
CREATE OR REPLACE VIEW v_institution_analytics AS
SELECT
    i.id AS institution_id,
    i.institution_code,
    i.institution_name,
    i.institution_type,
    i.city,
    i.district,
    COUNT(DISTINCT b.id) AS total_branches,
    COUNT(DISTINCT s.id) AS total_enrolled_students,
    COUNT(DISTINCT r.id) AS total_registrations,
    COUNT(DISTINCT CASE WHEN r.participation_type = 'INDIVIDUAL' THEN r.id END) AS individual_registrations_count,
    COUNT(DISTINCT CASE WHEN r.participation_type = 'GROUP' THEN r.id END) AS group_registrations_count,
    COUNT(DISTINCT r.competition_id) AS competitions_entered_count
FROM institutions i
LEFT JOIN institution_branches b ON b.institution_id = i.id
LEFT JOIN students s ON s.institution_id = i.id AND s.status = 'ACTIVE'
LEFT JOIN registrations r ON r.institution_id = i.id AND r.status = 'CONFIRMED'
GROUP BY i.id, i.institution_code, i.institution_name, i.institution_type, i.city, i.district;

-- 3. Competition Analytics Summary View
CREATE OR REPLACE VIEW v_competition_analytics AS
SELECT
    c.id AS competition_id,
    c.competition_code,
    c.name_english,
    c.name_telugu,
    c.event_day,
    c.participation_format,
    c.status AS competition_status,
    COUNT(DISTINCT r.id) AS total_registrations,
    COUNT(DISTINCT CASE WHEN r.participation_type = 'INDIVIDUAL' THEN r.id END) AS individual_registrations,
    COUNT(DISTINCT CASE WHEN r.participation_type = 'GROUP' THEN r.id END) AS team_registrations,
    COUNT(DISTINCT r.institution_id) AS participating_institutions,
    COUNT(DISTINCT cs.id) AS total_schedules
FROM competitions c
LEFT JOIN registrations r ON r.competition_id = c.id AND r.status = 'CONFIRMED'
LEFT JOIN competition_schedules cs ON cs.competition_id = c.id
GROUP BY c.id, c.competition_code, c.name_english, c.name_telugu, c.event_day, c.participation_format, c.status;

-- 4. Day-Wise Analytics Summary View
CREATE OR REPLACE VIEW v_day_wise_analytics AS
SELECT
    edc.day_number AS event_day,
    edc.formatted_date,
    edc.day_of_week,
    edc.theme_english,
    COUNT(DISTINCT c.id) AS total_competitions,
    COUNT(DISTINCT cs.id) AS total_scheduled_sessions,
    COUNT(DISTINCT r.id) AS total_registrations,
    COUNT(DISTINCT CASE WHEN r.participation_type = 'INDIVIDUAL' THEN r.id END) AS individual_registrations,
    COUNT(DISTINCT CASE WHEN r.participation_type = 'GROUP' THEN r.id END) AS group_registrations,
    COUNT(DISTINCT r.institution_id) AS participating_institutions
FROM event_days_config edc
LEFT JOIN competitions c ON c.event_day = edc.day_number
LEFT JOIN competition_schedules cs ON cs.event_day = edc.day_number
LEFT JOIN registrations r ON r.competition_id = c.id AND r.status = 'CONFIRMED'
GROUP BY edc.day_number, edc.formatted_date, edc.day_of_week, edc.theme_english;

-- 5. Additional Performance Indexes for Analytics Queries
CREATE INDEX IF NOT EXISTS idx_reg_comp_day ON registrations(competition_id, registration_type, participation_type);
CREATE INDEX IF NOT EXISTS idx_reg_inst_part ON registrations(institution_id, participation_type);
CREATE INDEX IF NOT EXISTS idx_stu_class_cat ON students(class_id, category_id, institution_id);
CREATE INDEX IF NOT EXISTS idx_sched_comp_venue ON competition_schedules(competition_id, venue_id, event_day);
