-- =====================================================================
-- BHARATIYA SAMSKRUTI UTSAV 2026 — SUPABASE POSTGRESQL MIGRATION
-- PHASE 8: EVENT DAYS, MULTI-VENUE SCHEDULING & CONFLICT PREVENTION
-- =====================================================================

-- 1. Sequence for Unique Schedule IDs (SCH-2026-XXXXX)
CREATE SEQUENCE IF NOT EXISTS schedule_seq_2026 START WITH 1 INCREMENT BY 1;

CREATE OR REPLACE FUNCTION generate_schedule_code()
RETURNS TEXT AS $$
BEGIN
  RETURN 'SCH-2026-' || LPAD(nextval('schedule_seq_2026')::TEXT, 5, '0');
END;
$$ LANGUAGE plpgsql;

-- 2. Enhanced Event Days Table (extends existing foundation table if present)
CREATE TABLE IF NOT EXISTS event_days_config (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  day_number SMALLINT NOT NULL UNIQUE CHECK (day_number IN (1, 2, 3)),
  day_label TEXT NOT NULL UNIQUE,
  event_date DATE NOT NULL UNIQUE,
  day_of_week TEXT NOT NULL,
  theme_telugu TEXT,
  theme_english TEXT,
  gates_open_time TIME NOT NULL DEFAULT '07:30:00',
  start_time TIME NOT NULL DEFAULT '08:30:00',
  end_time TIME NOT NULL DEFAULT '19:00:00',
  is_active BOOLEAN NOT NULL DEFAULT true,
  notes TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Seed initial 3 Event Days if not present
INSERT INTO event_days_config (day_number, day_label, event_date, day_of_week, theme_telugu, theme_english)
VALUES
  (1, 'Day 1', '2026-12-17', 'Thursday', 'భక్తి సంగీతం మరియు ప్రాచీన సాహిత్యం', 'Spiritual Vocal & Classical Literature'),
  (2, 'Day 2', '2026-12-18', 'Friday', 'శాస్త్రీయ నృత్యం మరియు జానపద కళలు', 'Classical Dance & Regional Folk Arts'),
  (3, 'Day 3', '2026-12-19', 'Saturday', 'సంస్కృత వైభవం, మేధస్సు మరియు యువజన ప్రేరణ', 'Sanskrit Heritage, Intellectual Discourse & Youth Inspiration')
ON CONFLICT (day_number) DO NOTHING;

-- 3. Competition Schedules Table
CREATE TABLE IF NOT EXISTS competition_schedules (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  schedule_code TEXT NOT NULL UNIQUE DEFAULT generate_schedule_code(),
  slot_code TEXT, -- Alias for backward compatibility
  competition_id UUID NOT NULL REFERENCES competitions(id) ON DELETE CASCADE,
  venue_id UUID NOT NULL REFERENCES venues(id) ON DELETE RESTRICT,
  event_day SMALLINT NOT NULL CHECK (event_day IN (1, 2, 3)),
  event_date DATE NOT NULL,
  session TEXT NOT NULL CHECK (session IN ('MORNING', 'AFTERNOON', 'EVENING')),
  start_time TIME NOT NULL,
  end_time TIME NOT NULL,
  expected_duration_minutes INT NOT NULL DEFAULT 60,
  buffer_minutes INT NOT NULL DEFAULT 15,
  reporting_time TIME,
  registration_cutoff_time TIME,
  status TEXT NOT NULL DEFAULT 'SCHEDULED' CHECK (
    status IN ('DRAFT', 'SCHEDULED', 'RESCHEDULED', 'CANCELLED', 'STARTING_SOON', 'IN_PROGRESS', 'COMPLETED', 'DELAYED')
  ),
  schedule_notes TEXT,
  stage_manager_notes TEXT,
  reschedule_reason TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  created_by UUID REFERENCES user_profiles(id) ON DELETE SET NULL,
  updated_by UUID REFERENCES user_profiles(id) ON DELETE SET NULL,
  CONSTRAINT chk_schedule_time_order CHECK (end_time > start_time)
);

-- Indexes for rapid timetable, venue and day filtering
CREATE INDEX IF NOT EXISTS idx_comp_sched_day ON competition_schedules(event_day);
CREATE INDEX IF NOT EXISTS idx_comp_sched_venue ON competition_schedules(venue_id);
CREATE INDEX IF NOT EXISTS idx_comp_sched_comp ON competition_schedules(competition_id);
CREATE INDEX IF NOT EXISTS idx_comp_sched_time ON competition_schedules(event_date, start_time, end_time);

-- 4. Participant & Team Stage Allocations Table (schedule_registrations)
CREATE TABLE IF NOT EXISTS schedule_registrations (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  schedule_id UUID NOT NULL REFERENCES competition_schedules(id) ON DELETE CASCADE,
  registration_id UUID NOT NULL REFERENCES registrations(id) ON DELETE CASCADE,
  participant_type TEXT NOT NULL CHECK (participant_type IN ('INDIVIDUAL', 'TEAM')),
  student_id UUID REFERENCES students(id) ON DELETE CASCADE,
  team_id TEXT,
  slot_number INT NOT NULL, -- Performance sequence: 1, 2, 3...
  allocated_start_time TIME,
  allocation_status TEXT NOT NULL DEFAULT 'ALLOCATED' CHECK (
    allocation_status IN ('ALLOCATED', 'CALLED', 'PERFORMING', 'COMPLETED', 'ABSENT', 'DISQUALIFIED')
  ),
  allocated_by UUID REFERENCES user_profiles(id) ON DELETE SET NULL,
  allocated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  notes TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (schedule_id, registration_id)
);

CREATE INDEX IF NOT EXISTS idx_sched_reg_sched ON schedule_registrations(schedule_id);
CREATE INDEX IF NOT EXISTS idx_sched_reg_reg ON schedule_registrations(registration_id);

-- 5. Teacher Integration Table (schedule_teacher_assignments)
CREATE TABLE IF NOT EXISTS schedule_teacher_assignments (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  schedule_id UUID NOT NULL REFERENCES competition_schedules(id) ON DELETE CASCADE,
  teacher_id UUID NOT NULL REFERENCES teachers(id) ON DELETE CASCADE,
  assignment_type TEXT NOT NULL DEFAULT 'STAGE_COORDINATOR' CHECK (
    assignment_type IN ('STAGE_COORDINATOR', 'TIMEKEEPER', 'JUDGE_ASSISTANT', 'BACKSTAGE_MANAGER')
  ),
  assigned_by UUID REFERENCES user_profiles(id) ON DELETE SET NULL,
  assigned_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (schedule_id, teacher_id)
);

CREATE INDEX IF NOT EXISTS idx_sched_teacher_sched ON schedule_teacher_assignments(schedule_id);
CREATE INDEX IF NOT EXISTS idx_sched_teacher_teach ON schedule_teacher_assignments(teacher_id);

-- 6. Rigorous Venue Collision Prevention Function (Half-open intervals [start, end))
CREATE OR REPLACE FUNCTION check_venue_schedule_collision()
RETURNS TRIGGER AS $$
DECLARE
  conflict_count INT;
  conflicting_code TEXT;
BEGIN
  -- Check for existing active schedule in the same venue on the same day with overlapping half-open time [start, end)
  SELECT count(*), string_agg(schedule_code, ', ') INTO conflict_count, conflicting_code
  FROM competition_schedules
  WHERE venue_id = NEW.venue_id
    AND event_day = NEW.event_day
    AND id <> COALESCE(NEW.id, '00000000-0000-0000-0000-000000000000'::UUID)
    AND status NOT IN ('CANCELLED')
    AND (
      -- Half-open interval intersection: proposedStart < existingEnd AND proposedEnd > existingStart
      NEW.start_time < end_time AND NEW.end_time > start_time
    );

  IF conflict_count > 0 THEN
    RAISE EXCEPTION 'VENUE_COLLISION: Custom venue is already booked during this time interval by schedule(s): %', conflicting_code;
  END IF;

  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Trigger to prevent venue collisions on insert/update
DROP TRIGGER IF EXISTS trg_prevent_venue_collision ON competition_schedules;
CREATE TRIGGER trg_prevent_venue_collision
BEFORE INSERT OR UPDATE OF venue_id, event_day, start_time, end_time
ON competition_schedules
FOR EACH ROW
EXECUTE FUNCTION check_venue_schedule_collision();

-- 7. Trigger for automated updated_at
CREATE OR REPLACE FUNCTION update_sched_timestamp()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS trg_update_schedules_timestamp ON competition_schedules;
CREATE TRIGGER trg_update_schedules_timestamp
BEFORE UPDATE ON competition_schedules
FOR EACH ROW
EXECUTE FUNCTION update_sched_timestamp();

-- 8. Row Level Security (RLS)
ALTER TABLE event_days_config ENABLE ROW LEVEL SECURITY;
ALTER TABLE competition_schedules ENABLE ROW LEVEL SECURITY;
ALTER TABLE schedule_registrations ENABLE ROW LEVEL SECURITY;
ALTER TABLE schedule_teacher_assignments ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Allow public read on event_days_config"
  ON event_days_config FOR SELECT USING (true);

CREATE POLICY "Allow public read on competition_schedules"
  ON competition_schedules FOR SELECT USING (true);

CREATE POLICY "Allow public read on schedule_registrations"
  ON schedule_registrations FOR SELECT USING (true);

CREATE POLICY "Allow public read on schedule_teacher_assignments"
  ON schedule_teacher_assignments FOR SELECT USING (true);

CREATE POLICY "Allow authenticated staff to manage competition_schedules"
  ON competition_schedules FOR ALL USING (auth.role() = 'authenticated');

CREATE POLICY "Allow authenticated staff to manage schedule_registrations"
  ON schedule_registrations FOR ALL USING (auth.role() = 'authenticated');

CREATE POLICY "Allow authenticated staff to manage schedule_teacher_assignments"
  ON schedule_teacher_assignments FOR ALL USING (auth.role() = 'authenticated');
