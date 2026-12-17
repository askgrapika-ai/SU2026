-- Token inventory, assignment audit, operator preferences, and print history.

CREATE TABLE IF NOT EXISTS token_inventory (
  token_number TEXT PRIMARY KEY,
  token_id UUID NOT NULL DEFAULT uuid_generate_v4() UNIQUE,
  competition_code TEXT NOT NULL,
  category_id TEXT,
  category_name TEXT,
  event_day SMALLINT CHECK (event_day BETWEEN 1 AND 3),
  venue_id TEXT,
  venue_name TEXT,
  status TEXT NOT NULL DEFAULT 'AVAILABLE'
    CHECK (status IN ('AVAILABLE', 'ASSIGNED', 'VOID')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  created_by TEXT,
  created_by_name TEXT,
  UNIQUE (token_number, token_id)
);

ALTER TABLE token_inventory ADD COLUMN IF NOT EXISTS token_id UUID DEFAULT uuid_generate_v4();
ALTER TABLE token_inventory ADD COLUMN IF NOT EXISTS category_id TEXT;
ALTER TABLE token_inventory ADD COLUMN IF NOT EXISTS category_name TEXT;
ALTER TABLE token_inventory ADD COLUMN IF NOT EXISTS event_day SMALLINT;
ALTER TABLE token_inventory ADD COLUMN IF NOT EXISTS venue_id TEXT;
ALTER TABLE token_inventory ADD COLUMN IF NOT EXISTS venue_name TEXT;
ALTER TABLE token_inventory ADD COLUMN IF NOT EXISTS created_by_name TEXT;
ALTER TABLE token_inventory DROP CONSTRAINT IF EXISTS token_inventory_created_by_fkey;
ALTER TABLE token_inventory ALTER COLUMN created_by TYPE TEXT USING created_by::TEXT;
UPDATE token_inventory SET token_id = uuid_generate_v4() WHERE token_id IS NULL;
ALTER TABLE token_inventory ALTER COLUMN token_id SET NOT NULL;
CREATE UNIQUE INDEX IF NOT EXISTS uq_token_inventory_id ON token_inventory(token_id);
CREATE UNIQUE INDEX IF NOT EXISTS uq_token_inventory_number_and_id
  ON token_inventory(token_number, token_id);

CREATE UNIQUE INDEX IF NOT EXISTS uq_token_inventory_number_ci
  ON token_inventory (LOWER(token_number));
CREATE INDEX IF NOT EXISTS idx_token_inventory_lookup
  ON token_inventory (competition_code, category_id, event_day, venue_id, venue_name, status);

CREATE TABLE IF NOT EXISTS token_assignment_history (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  token_number TEXT NOT NULL REFERENCES token_inventory(token_number) ON DELETE RESTRICT,
  token_id UUID NOT NULL REFERENCES token_inventory(token_id) ON DELETE RESTRICT,
  registration_id TEXT,
  registration_code TEXT,
  registration_status TEXT,
  participant_snapshot JSONB NOT NULL DEFAULT '{}'::JSONB
    CHECK (jsonb_typeof(participant_snapshot) = 'object'),
  action TEXT NOT NULL CHECK (action IN ('ASSIGNED', 'RELEASED', 'REASSIGNED', 'VOID')),
  related_history_id UUID REFERENCES token_assignment_history(id) ON DELETE RESTRICT,
  reason TEXT,
  source_key TEXT UNIQUE,
  actor_id TEXT,
  actor_name TEXT,
  occurred_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  FOREIGN KEY (token_number, token_id)
    REFERENCES token_inventory(token_number, token_id) ON DELETE RESTRICT
);

CREATE INDEX IF NOT EXISTS idx_token_assignment_history_registration
  ON token_assignment_history (registration_id, occurred_at DESC);
CREATE INDEX IF NOT EXISTS idx_token_assignment_history_token
  ON token_assignment_history (token_number, occurred_at DESC);

-- This table is the authoritative current assignment; history rows remain immutable.
CREATE TABLE IF NOT EXISTS token_active_assignments (
  registration_id TEXT PRIMARY KEY,
  registration_code TEXT,
  registration_status TEXT,
  token_number TEXT NOT NULL UNIQUE
    REFERENCES token_inventory(token_number) ON DELETE RESTRICT,
  token_id UUID NOT NULL UNIQUE REFERENCES token_inventory(token_id) ON DELETE RESTRICT,
  participant_snapshot JSONB NOT NULL DEFAULT '{}'::JSONB
    CHECK (jsonb_typeof(participant_snapshot) = 'object'),
  assignment_history_id UUID NOT NULL
    REFERENCES token_assignment_history(id) ON DELETE RESTRICT,
  assigned_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  FOREIGN KEY (token_number, token_id)
    REFERENCES token_inventory(token_number, token_id) ON DELETE RESTRICT
);

CREATE TABLE IF NOT EXISTS token_print_jobs (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  requested_by TEXT NOT NULL,
  requested_by_name TEXT NOT NULL,
  print_type TEXT NOT NULL CHECK (print_type IN ('ORIGINAL', 'REPRINT')),
  status TEXT NOT NULL DEFAULT 'REQUESTED' CHECK (status = 'REQUESTED'),
  criteria JSONB NOT NULL DEFAULT '{}'::JSONB,
  item_count INTEGER NOT NULL CHECK (item_count >= 0),
  requested_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS token_print_job_items (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  job_id UUID NOT NULL REFERENCES token_print_jobs(id) ON DELETE RESTRICT,
  item_number INTEGER NOT NULL CHECK (item_number > 0),
  registration_id TEXT NOT NULL,
  token_id UUID NOT NULL REFERENCES token_inventory(token_id) ON DELETE RESTRICT,
  token_number TEXT NOT NULL REFERENCES token_inventory(token_number) ON DELETE RESTRICT,
  snapshot JSONB NOT NULL,
  UNIQUE (job_id, item_number),
  FOREIGN KEY (token_number, token_id)
    REFERENCES token_inventory(token_number, token_id) ON DELETE RESTRICT
);

CREATE INDEX IF NOT EXISTS idx_token_print_jobs_requested_at
  ON token_print_jobs (requested_at DESC);
CREATE INDEX IF NOT EXISTS idx_token_print_job_items_job
  ON token_print_job_items (job_id, item_number);

CREATE TABLE IF NOT EXISTS token_settings (
  user_id TEXT PRIMARY KEY,
  user_name TEXT,
  settings JSONB NOT NULL DEFAULT '{}'::JSONB
    CHECK (jsonb_typeof(settings) = 'object'),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

DROP TRIGGER IF EXISTS trg_token_assignment_history_immutable ON token_assignment_history;
DROP TRIGGER IF EXISTS trg_token_print_jobs_immutable ON token_print_jobs;
DROP TRIGGER IF EXISTS trg_token_print_job_items_immutable ON token_print_job_items;

-- Complete columns for databases that may have an earlier draft of this migration.
ALTER TABLE token_assignment_history
  ADD COLUMN IF NOT EXISTS token_id UUID REFERENCES token_inventory(token_id);
ALTER TABLE token_assignment_history ADD COLUMN IF NOT EXISTS registration_status TEXT;
ALTER TABLE token_assignment_history ADD COLUMN IF NOT EXISTS actor_id TEXT;
ALTER TABLE token_assignment_history ADD COLUMN IF NOT EXISTS actor_name TEXT;
ALTER TABLE token_active_assignments
  ADD COLUMN IF NOT EXISTS token_id UUID REFERENCES token_inventory(token_id);
ALTER TABLE token_active_assignments ADD COLUMN IF NOT EXISTS registration_status TEXT;
ALTER TABLE token_print_jobs ADD COLUMN IF NOT EXISTS requested_by_name TEXT;
ALTER TABLE token_print_jobs ADD COLUMN IF NOT EXISTS print_type TEXT;
ALTER TABLE token_print_jobs ADD COLUMN IF NOT EXISTS status TEXT DEFAULT 'REQUESTED';
ALTER TABLE token_print_job_items
  ADD COLUMN IF NOT EXISTS token_id UUID REFERENCES token_inventory(token_id);
ALTER TABLE token_settings ADD COLUMN IF NOT EXISTS user_name TEXT;

ALTER TABLE token_assignment_history DROP CONSTRAINT IF EXISTS token_assignment_history_actor_user_id_fkey;
ALTER TABLE token_assignment_history DROP CONSTRAINT IF EXISTS token_assignment_history_actor_id_fkey;
ALTER TABLE token_assignment_history DROP CONSTRAINT IF EXISTS token_assignment_history_registration_id_fkey;
ALTER TABLE token_active_assignments DROP CONSTRAINT IF EXISTS token_active_assignments_registration_id_fkey;
ALTER TABLE token_print_job_items DROP CONSTRAINT IF EXISTS token_print_job_items_registration_id_fkey;
ALTER TABLE token_print_jobs DROP CONSTRAINT IF EXISTS token_print_jobs_requested_by_fkey;
ALTER TABLE token_settings DROP CONSTRAINT IF EXISTS token_settings_user_id_fkey;
ALTER TABLE token_inventory DROP CONSTRAINT IF EXISTS token_inventory_created_by_fkey;
ALTER TABLE token_assignment_history ALTER COLUMN registration_id TYPE TEXT USING registration_id::TEXT;
ALTER TABLE token_assignment_history ALTER COLUMN actor_id TYPE TEXT USING actor_id::TEXT;
ALTER TABLE token_active_assignments ALTER COLUMN registration_id TYPE TEXT USING registration_id::TEXT;
ALTER TABLE token_print_job_items ALTER COLUMN registration_id TYPE TEXT USING registration_id::TEXT;

DO $$
BEGIN
  IF EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_schema = 'public' AND table_name = 'token_assignment_history'
      AND column_name = 'actor_user_id'
  ) THEN
    EXECUTE 'UPDATE token_assignment_history SET actor_id = COALESCE(actor_id, actor_user_id::TEXT)';
    EXECUTE 'ALTER TABLE token_assignment_history DROP COLUMN actor_user_id';
  END IF;
END;
$$;

ALTER TABLE token_print_jobs ALTER COLUMN requested_by TYPE TEXT USING requested_by::TEXT;
ALTER TABLE token_settings ALTER COLUMN user_id TYPE TEXT USING user_id::TEXT;

UPDATE token_assignment_history h
SET token_id = ti.token_id
FROM token_inventory ti
WHERE h.token_number = ti.token_number AND h.token_id IS NULL;
UPDATE token_active_assignments a
SET token_id = ti.token_id
FROM token_inventory ti
WHERE a.token_number = ti.token_number AND a.token_id IS NULL;
UPDATE token_print_job_items i
SET token_id = ti.token_id
FROM token_inventory ti
WHERE i.token_number = ti.token_number AND i.token_id IS NULL;
DO $$
BEGIN
  IF EXISTS (SELECT 1 FROM token_assignment_history WHERE token_id IS NULL)
     OR EXISTS (SELECT 1 FROM token_active_assignments WHERE token_id IS NULL)
     OR EXISTS (SELECT 1 FROM token_print_job_items WHERE token_id IS NULL) THEN
    RAISE EXCEPTION 'Token history contains references that cannot be matched to token_inventory.';
  END IF;
END;
$$;
ALTER TABLE token_assignment_history DROP CONSTRAINT IF EXISTS token_assignment_history_action_check;
UPDATE token_assignment_history SET action = 'VOID' WHERE action = 'VOIDED';
ALTER TABLE token_assignment_history
  ADD CONSTRAINT token_assignment_history_action_check
  CHECK (action IN ('ASSIGNED', 'RELEASED', 'REASSIGNED', 'VOID'));
ALTER TABLE token_print_jobs DROP CONSTRAINT IF EXISTS token_print_jobs_print_type_check;
ALTER TABLE token_print_jobs DROP CONSTRAINT IF EXISTS token_print_jobs_status_check;
UPDATE token_print_jobs
SET print_type = 'ORIGINAL'
WHERE print_type IS NULL OR print_type NOT IN ('ORIGINAL', 'REPRINT');
UPDATE token_print_jobs
SET status = 'REQUESTED'
WHERE status IS DISTINCT FROM 'REQUESTED';
UPDATE token_print_jobs SET requested_by_name = requested_by WHERE requested_by_name IS NULL;
UPDATE token_active_assignments
SET registration_status = COALESCE(
  registration_status,
  participant_snapshot->>'registration_status',
  'CONFIRMED'
)
WHERE registration_status IS NULL;

ALTER TABLE token_assignment_history ALTER COLUMN token_id SET NOT NULL;
ALTER TABLE token_active_assignments ALTER COLUMN token_id SET NOT NULL;
ALTER TABLE token_print_job_items ALTER COLUMN token_id SET NOT NULL;
ALTER TABLE token_print_jobs ALTER COLUMN requested_by_name SET NOT NULL;
ALTER TABLE token_print_jobs ALTER COLUMN print_type SET DEFAULT 'ORIGINAL';
ALTER TABLE token_print_jobs ALTER COLUMN print_type SET NOT NULL;
ALTER TABLE token_print_jobs ALTER COLUMN status SET DEFAULT 'REQUESTED';
ALTER TABLE token_print_jobs ALTER COLUMN status SET NOT NULL;

CREATE UNIQUE INDEX IF NOT EXISTS uq_token_active_assignment_token_id
  ON token_active_assignments(token_id);

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint
    WHERE conrelid = 'token_print_jobs'::REGCLASS
      AND conname = 'token_print_jobs_print_kind_check'
  ) THEN
    ALTER TABLE token_print_jobs
      ADD CONSTRAINT token_print_jobs_print_kind_check
      CHECK (print_type IN ('ORIGINAL', 'REPRINT'));
  END IF;
  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint
    WHERE conrelid = 'token_print_jobs'::REGCLASS
      AND conname = 'token_print_jobs_requested_only_check'
  ) THEN
    ALTER TABLE token_print_jobs
      ADD CONSTRAINT token_print_jobs_requested_only_check
      CHECK (status = 'REQUESTED');
  END IF;
END;
$$;

-- SQL RBAC metadata mirrors the application's custom role/permission names.
INSERT INTO roles (role_name, display_name, role_description, is_system_role)
VALUES
  ('printing_desk', 'Printing Desk', 'Print participant token slips', TRUE),
  ('organization_member', 'Organization Member', 'Manage assigned organization registrations and tokens', TRUE),
  ('live_manager', 'Live Manager', 'Manage live event operations', TRUE)
ON CONFLICT (role_name) DO NOTHING;

INSERT INTO permissions (permission_key, module_name, action_name, description)
VALUES
  ('token_management.view', 'Token Management', 'view', 'View token inventory and assignment history'),
  ('token_management.create', 'Token Management', 'create', 'Generate token inventory'),
  ('token_management.assign', 'Token Management', 'assign', 'Assign tokens to confirmed registrations'),
  ('token_management.print', 'Token Management', 'print', 'Request original or reprint token jobs'),
  ('token_management.reassign', 'Token Management', 'reassign', 'Reassign tokens with a recorded reason'),
  ('token_management.void', 'Token Management', 'void', 'Void tokens with a recorded reason'),
  ('token_management.export', 'Token Management', 'export', 'Export token inventory and reports'),
  ('token_management.configure', 'Token Management', 'configure', 'Configure operator token preferences')
ON CONFLICT (permission_key) DO UPDATE
SET module_name = EXCLUDED.module_name,
    action_name = EXCLUDED.action_name,
    description = EXCLUDED.description;

INSERT INTO role_permissions (role_id, permission_id, granted)
SELECT r.id, p.id, TRUE
FROM roles r
CROSS JOIN permissions p
WHERE p.permission_key LIKE 'token_management.%'
  AND (
    r.role_name IN ('super_admin', 'admin')
    OR (r.role_name IN ('registration_team', 'organization_member')
        AND p.permission_key IN ('token_management.view', 'token_management.assign', 'token_management.print'))
    OR (r.role_name = 'printing_desk'
        AND p.permission_key IN ('token_management.view', 'token_management.print'))
    OR (r.role_name = 'viewer' AND p.permission_key = 'token_management.view')
  )
ON CONFLICT (role_id, permission_id) DO UPDATE SET granted = EXCLUDED.granted;

CREATE OR REPLACE FUNCTION prevent_token_history_tampering()
RETURNS TRIGGER
LANGUAGE plpgsql
AS $$
BEGIN
  RAISE EXCEPTION 'Token assignment and print history are append-only.';
END;
$$;

DROP TRIGGER IF EXISTS trg_token_assignment_history_immutable ON token_assignment_history;
CREATE TRIGGER trg_token_assignment_history_immutable
  BEFORE UPDATE OR DELETE ON token_assignment_history
  FOR EACH ROW EXECUTE FUNCTION prevent_token_history_tampering();

DROP TRIGGER IF EXISTS trg_token_print_jobs_immutable ON token_print_jobs;
CREATE TRIGGER trg_token_print_jobs_immutable
  BEFORE UPDATE OR DELETE ON token_print_jobs
  FOR EACH ROW EXECUTE FUNCTION prevent_token_history_tampering();

DROP TRIGGER IF EXISTS trg_token_print_job_items_immutable ON token_print_job_items;
CREATE TRIGGER trg_token_print_job_items_immutable
  BEFORE UPDATE OR DELETE ON token_print_job_items
  FOR EACH ROW EXECUTE FUNCTION prevent_token_history_tampering();

CREATE OR REPLACE FUNCTION token_generate_batch(
  p_competition_code TEXT,
  p_category_id TEXT,
  p_category_name TEXT,
  p_event_day SMALLINT,
  p_venue_id TEXT,
  p_venue_name TEXT,
  p_quantity INTEGER,
  p_created_by TEXT DEFAULT NULL,
  p_created_by_name TEXT DEFAULT NULL
)
RETURNS TABLE(generated_token TEXT)
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = pg_catalog, public, pg_temp
AS $$
DECLARE
  v_code TEXT := UPPER(BTRIM(p_competition_code));
  v_prefix TEXT;
  v_max BIGINT;
  v_number BIGINT;
  v_index INTEGER;
  v_token TEXT;
BEGIN
  IF p_quantity IS NULL OR p_quantity < 1 OR p_quantity > 10000 THEN
    RAISE EXCEPTION 'Quantity must be between 1 and 10000.';
  END IF;
  IF NULLIF(BTRIM(p_category_id), '') IS NULL
     OR NULLIF(BTRIM(p_category_name), '') IS NULL
     OR p_event_day IS NULL OR p_event_day NOT BETWEEN 1 AND 3 THEN
    RAISE EXCEPTION 'Category ID/name and event day (1-3) are required.';
  END IF;

  v_prefix := CASE v_code
    WHEN 'COMP-01' THEN 'BG'
    WHEN 'COMP-02' THEN 'BP'
    WHEN 'COMP-03' THEN 'BK'
    WHEN 'COMP-04' THEN 'RM'
    WHEN 'COMP-05' THEN 'BV'
    WHEN 'COMP-06' THEN 'HP'
    WHEN 'COMP-07' THEN 'RS'
    WHEN 'COMP-08' THEN 'QZ'
    WHEN 'COMP-09' THEN 'FD'
    WHEN 'COMP-10' THEN 'ST'
    WHEN 'COMP-11' THEN 'CW'
    WHEN 'COMP-12' THEN 'RD'
    WHEN 'COMP-13' THEN 'EL'
    WHEN 'COMP-14' THEN 'PR'
    ELSE NULL
  END;

  IF v_prefix IS NULL THEN
    RAISE EXCEPTION 'Unsupported competition code: %', p_competition_code;
  END IF;

  PERFORM pg_advisory_xact_lock(hashtext('token-prefix:' || v_prefix));

  SELECT COALESCE(MAX(SUBSTRING(ti.token_number FROM LENGTH(v_prefix) + 2)::BIGINT), 0)
    INTO v_max
  FROM token_inventory ti
  WHERE ti.token_number ~ ('^' || v_prefix || '-[0-9]+$');

  FOR v_index IN 1..p_quantity LOOP
    v_number := v_max + v_index;
    v_token := v_prefix || '-' || LPAD(v_number::TEXT, 2, '0');
    INSERT INTO token_inventory (
      token_number, competition_code, category_id, category_name, event_day,
      venue_id, venue_name, status, created_by, created_by_name
    )
    VALUES (
      v_token, v_code, BTRIM(p_category_id), BTRIM(p_category_name), p_event_day,
      NULLIF(BTRIM(p_venue_id), ''), NULLIF(BTRIM(p_venue_name), ''),
      'AVAILABLE', NULLIF(BTRIM(p_created_by), ''), NULLIF(BTRIM(p_created_by_name), '')
    );
    generated_token := v_token;
    RETURN NEXT;
  END LOOP;
END;
$$;

CREATE OR REPLACE FUNCTION token_assign(
  p_registration_details JSONB,
  p_token_number TEXT,
  p_actor_id TEXT,
  p_actor_name TEXT
)
RETURNS UUID
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = pg_catalog, public, pg_temp
AS $$
DECLARE
  v_inventory token_inventory%ROWTYPE;
  v_active token_active_assignments%ROWTYPE;
  v_history_id UUID;
  v_registration_id TEXT;
  v_registration_code TEXT;
  v_registration_status TEXT;
  v_competition_code TEXT;
  v_category_id TEXT;
  v_category_name TEXT;
  v_event_day SMALLINT;
  v_venue_id TEXT;
  v_venue_name TEXT;
BEGIN
  IF jsonb_typeof(p_registration_details) <> 'object' THEN
    RAISE EXCEPTION 'Registration details must be a JSON object.';
  END IF;

  v_registration_id := NULLIF(BTRIM(p_registration_details->>'id'), '');
  v_registration_code := NULLIF(BTRIM(p_registration_details->>'registration_code'), '');
  v_registration_status := UPPER(BTRIM(p_registration_details->>'registration_status'));
  v_competition_code := UPPER(BTRIM(p_registration_details->>'competition_code'));
  v_category_id := NULLIF(BTRIM(p_registration_details->>'category_id'), '');
  v_category_name := NULLIF(BTRIM(p_registration_details->>'category_name'), '');
  v_event_day := CASE
    WHEN (p_registration_details->>'event_day') ~ '^[1-3]$'
      THEN (p_registration_details->>'event_day')::SMALLINT
    ELSE NULL
  END;
  v_venue_id := COALESCE(
    NULLIF(BTRIM(p_registration_details->>'venue_id'), ''),
    NULLIF(BTRIM(p_registration_details->>'venueId'), '')
  );
  v_venue_name := COALESCE(
    NULLIF(BTRIM(p_registration_details->>'venue_name'), ''),
    NULLIF(BTRIM(p_registration_details->>'place_name'), '')
  );

  IF v_registration_id IS NULL OR v_registration_code IS NULL
     OR v_registration_status IS DISTINCT FROM 'CONFIRMED'
     OR v_competition_code IS NULL OR v_category_id IS NULL
     OR v_category_name IS NULL OR v_event_day IS NULL
     OR jsonb_typeof(p_registration_details->'students') <> 'array'
     OR jsonb_array_length(COALESCE(p_registration_details->'students', '[]'::JSONB)) = 0
     OR NULLIF(BTRIM(p_token_number), '') IS NULL
     OR NULLIF(BTRIM(p_actor_id), '') IS NULL
     OR NULLIF(BTRIM(p_actor_name), '') IS NULL THEN
    RAISE EXCEPTION 'A confirmed registration with category, event day, participants, and token is required.';
  END IF;

  PERFORM pg_advisory_xact_lock(hashtext('token-registration:' || v_registration_id));
  SELECT * INTO v_active
  FROM token_active_assignments
  WHERE registration_id = v_registration_id
  FOR UPDATE;

  IF FOUND THEN
    IF v_active.token_number = BTRIM(p_token_number) THEN
      RETURN v_active.assignment_history_id;
    END IF;
    RAISE EXCEPTION 'Registration % already has an active token; use token_reassign.', v_registration_id;
  END IF;

  SELECT * INTO v_inventory
  FROM token_inventory
  WHERE token_number = BTRIM(p_token_number)
  FOR UPDATE;
  IF NOT FOUND THEN
    RAISE EXCEPTION 'Unknown token: %', p_token_number;
  END IF;
  IF v_inventory.competition_code <> v_competition_code
     OR v_inventory.category_id IS DISTINCT FROM v_category_id
     OR LOWER(BTRIM(v_inventory.category_name)) IS DISTINCT FROM LOWER(v_category_name)
     OR v_inventory.event_day IS DISTINCT FROM v_event_day
     OR (v_venue_id IS NOT NULL AND v_inventory.venue_id IS NOT NULL
         AND v_inventory.venue_id IS DISTINCT FROM v_venue_id)
     OR (v_venue_name IS NOT NULL AND v_inventory.venue_name IS DISTINCT FROM v_venue_name)
     OR (v_venue_id IS NULL AND v_venue_name IS NULL
         AND (v_inventory.venue_id IS NOT NULL OR v_inventory.venue_name IS NOT NULL)) THEN
    RAISE EXCEPTION 'Token % does not match the registration competition, category, event day, or venue.',
      p_token_number;
  END IF;
  IF v_inventory.status <> 'AVAILABLE' THEN
    RAISE EXCEPTION 'Token % is not available.', p_token_number;
  END IF;

  INSERT INTO token_assignment_history (
    token_number, token_id, registration_id, registration_code,
    registration_status, participant_snapshot, action, actor_id, actor_name
  )
  VALUES (
    v_inventory.token_number, v_inventory.token_id, v_registration_id,
    v_registration_code, v_registration_status, p_registration_details,
    'ASSIGNED', NULLIF(BTRIM(p_actor_id), ''), NULLIF(BTRIM(p_actor_name), '')
  )
  RETURNING id INTO v_history_id;

  UPDATE token_inventory SET status = 'ASSIGNED'
  WHERE token_number = v_inventory.token_number;

  INSERT INTO token_active_assignments (
    registration_id, registration_code, registration_status,
    token_number, token_id, participant_snapshot, assignment_history_id
  )
  VALUES (
    v_registration_id, v_registration_code, v_registration_status,
    v_inventory.token_number, v_inventory.token_id, p_registration_details, v_history_id
  );

  RETURN v_history_id;
END;
$$;

CREATE OR REPLACE FUNCTION token_assign_next(
  p_registration_details JSONB,
  p_actor_id TEXT,
  p_actor_name TEXT
)
RETURNS UUID
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = pg_catalog, public, pg_temp
AS $$
DECLARE
  v_registration_id TEXT;
  v_competition_code TEXT;
  v_category_id TEXT;
  v_category_name TEXT;
  v_event_day SMALLINT;
  v_venue_id TEXT;
  v_venue_name TEXT;
  v_token_number TEXT;
BEGIN
  IF jsonb_typeof(p_registration_details) <> 'object' THEN
    RAISE EXCEPTION 'Registration details must be a JSON object.';
  END IF;

  v_registration_id := NULLIF(BTRIM(p_registration_details->>'id'), '');
  v_competition_code := UPPER(BTRIM(p_registration_details->>'competition_code'));
  v_category_id := NULLIF(BTRIM(p_registration_details->>'category_id'), '');
  v_category_name := NULLIF(BTRIM(p_registration_details->>'category_name'), '');
  v_event_day := CASE
    WHEN (p_registration_details->>'event_day') ~ '^[1-3]$'
      THEN (p_registration_details->>'event_day')::SMALLINT
    ELSE NULL
  END;
  v_venue_id := COALESCE(
    NULLIF(BTRIM(p_registration_details->>'venue_id'), ''),
    NULLIF(BTRIM(p_registration_details->>'venueId'), '')
  );
  v_venue_name := COALESCE(
    NULLIF(BTRIM(p_registration_details->>'venue_name'), ''),
    NULLIF(BTRIM(p_registration_details->>'place_name'), '')
  );

  IF v_registration_id IS NULL
     OR NULLIF(BTRIM(p_registration_details->>'registration_code'), '') IS NULL
     OR UPPER(BTRIM(p_registration_details->>'registration_status')) IS DISTINCT FROM 'CONFIRMED'
     OR v_competition_code IS NULL OR v_category_id IS NULL
     OR v_category_name IS NULL OR v_event_day IS NULL
     OR jsonb_typeof(p_registration_details->'students') <> 'array'
     OR jsonb_array_length(COALESCE(p_registration_details->'students', '[]'::JSONB)) = 0
     OR NULLIF(BTRIM(p_actor_id), '') IS NULL
     OR NULLIF(BTRIM(p_actor_name), '') IS NULL THEN
    RAISE EXCEPTION 'A confirmed registration with category, event day, and participants is required.';
  END IF;

  PERFORM pg_advisory_xact_lock(hashtext('token-registration:' || v_registration_id));
  IF EXISTS (
    SELECT 1 FROM token_active_assignments taa
    WHERE taa.registration_id = v_registration_id
  ) THEN
    RAISE EXCEPTION 'Registration % already has an active token.', v_registration_id;
  END IF;

  SELECT ti.token_number INTO v_token_number
  FROM token_inventory ti
  WHERE ti.status = 'AVAILABLE'
    AND ti.competition_code = v_competition_code
    AND ti.category_id = v_category_id
    AND LOWER(BTRIM(ti.category_name)) = LOWER(v_category_name)
    AND ti.event_day = v_event_day
    AND (v_venue_id IS NULL OR ti.venue_id IS NULL OR ti.venue_id = v_venue_id)
    AND (v_venue_name IS NULL OR ti.venue_name IS NOT DISTINCT FROM v_venue_name)
    AND (v_venue_id IS NOT NULL OR v_venue_name IS NOT NULL
         OR (ti.venue_id IS NULL AND ti.venue_name IS NULL))
  ORDER BY ti.token_number
  LIMIT 1
  FOR UPDATE SKIP LOCKED;

  IF v_token_number IS NULL THEN
    RAISE EXCEPTION 'No available token matches the registration competition, category, event day, and venue.';
  END IF;

  RETURN token_assign(p_registration_details, v_token_number, p_actor_id, p_actor_name);
END;
$$;

CREATE OR REPLACE FUNCTION token_release(
  p_registration_id TEXT,
  p_reason TEXT,
  p_actor_id TEXT,
  p_actor_name TEXT
)
RETURNS UUID
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = pg_catalog, public, pg_temp
AS $$
DECLARE
  v_active token_active_assignments%ROWTYPE;
  v_history_id UUID;
BEGIN
  IF NULLIF(BTRIM(p_registration_id), '') IS NULL THEN
    RAISE EXCEPTION 'Registration ID is required.';
  END IF;
  IF NULLIF(BTRIM(p_reason), '') IS NULL THEN
    RAISE EXCEPTION 'A correction reason is required to release a token.';
  END IF;
  IF NULLIF(BTRIM(p_actor_id), '') IS NULL
     OR NULLIF(BTRIM(p_actor_name), '') IS NULL THEN
    RAISE EXCEPTION 'Actor ID and name are required.';
  END IF;
  PERFORM pg_advisory_xact_lock(hashtext('token-registration:' || p_registration_id));

  SELECT * INTO v_active
  FROM token_active_assignments
  WHERE registration_id = p_registration_id
  FOR UPDATE;
  IF NOT FOUND THEN
    RAISE EXCEPTION 'Registration % has no active token.', p_registration_id;
  END IF;

  PERFORM 1 FROM token_inventory WHERE token_number = v_active.token_number FOR UPDATE;
  INSERT INTO token_assignment_history (
    token_number, token_id, registration_id, registration_code,
    registration_status, participant_snapshot, action, related_history_id,
    reason, actor_id, actor_name
  )
  VALUES (
    v_active.token_number, v_active.token_id, v_active.registration_id,
    v_active.registration_code, v_active.registration_status, v_active.participant_snapshot,
    'RELEASED', v_active.assignment_history_id, BTRIM(p_reason),
    NULLIF(BTRIM(p_actor_id), ''), NULLIF(BTRIM(p_actor_name), '')
  )
  RETURNING id INTO v_history_id;

  DELETE FROM token_active_assignments WHERE registration_id = v_active.registration_id;
  UPDATE token_inventory SET status = 'AVAILABLE'
  WHERE token_number = v_active.token_number;
  RETURN v_history_id;
END;
$$;

CREATE OR REPLACE FUNCTION token_reassign(
  p_registration_id TEXT,
  p_new_token_number TEXT,
  p_reason TEXT,
  p_actor_id TEXT,
  p_actor_name TEXT
)
RETURNS UUID
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = pg_catalog, public, pg_temp
AS $$
DECLARE
  v_active token_active_assignments%ROWTYPE;
  v_current token_inventory%ROWTYPE;
  v_target token_inventory%ROWTYPE;
  v_release_history_id UUID;
  v_new_history_id UUID;
BEGIN
  IF NULLIF(BTRIM(p_registration_id), '') IS NULL
     OR NULLIF(BTRIM(p_new_token_number), '') IS NULL THEN
    RAISE EXCEPTION 'Registration ID and new token number are required.';
  END IF;
  IF NULLIF(BTRIM(p_reason), '') IS NULL THEN
    RAISE EXCEPTION 'A correction reason is required to reassign a token.';
  END IF;
  IF NULLIF(BTRIM(p_actor_id), '') IS NULL
     OR NULLIF(BTRIM(p_actor_name), '') IS NULL THEN
    RAISE EXCEPTION 'Actor ID and name are required.';
  END IF;
  PERFORM pg_advisory_xact_lock(hashtext('token-registration:' || p_registration_id));

  SELECT * INTO v_active
  FROM token_active_assignments
  WHERE registration_id = p_registration_id
  FOR UPDATE;
  IF NOT FOUND THEN
    RAISE EXCEPTION 'Registration % has no active token to reassign.', p_registration_id;
  END IF;
  IF v_active.token_number = BTRIM(p_new_token_number) THEN
    RAISE EXCEPTION 'A registration cannot be reassigned to its current token.';
  END IF;

  PERFORM 1
  FROM token_inventory
  WHERE token_number IN (v_active.token_number, BTRIM(p_new_token_number))
  ORDER BY token_number
  FOR UPDATE;

  SELECT * INTO v_current
  FROM token_inventory
  WHERE token_number = v_active.token_number;
  SELECT * INTO v_target
  FROM token_inventory
  WHERE token_number = BTRIM(p_new_token_number);
  IF NOT FOUND THEN
    RAISE EXCEPTION 'Unknown token: %', p_new_token_number;
  END IF;
  IF v_target.status <> 'AVAILABLE' THEN
    RAISE EXCEPTION 'Token % is not available.', p_new_token_number;
  END IF;
  IF v_target.competition_code <> v_current.competition_code
     OR v_target.category_id IS DISTINCT FROM v_current.category_id
     OR v_target.category_name IS DISTINCT FROM v_current.category_name
     OR v_target.event_day IS DISTINCT FROM v_current.event_day
     OR (v_target.venue_id IS NOT NULL AND v_current.venue_id IS NOT NULL
         AND v_target.venue_id IS DISTINCT FROM v_current.venue_id)
     OR v_target.venue_name IS DISTINCT FROM v_current.venue_name THEN
    RAISE EXCEPTION 'Replacement token must match the registration competition, category, event day, and venue.';
  END IF;

  INSERT INTO token_assignment_history (
    token_number, token_id, registration_id, registration_code,
    registration_status, participant_snapshot, action, related_history_id,
    reason, actor_id, actor_name
  )
  VALUES (
    v_active.token_number, v_active.token_id, v_active.registration_id,
    v_active.registration_code, v_active.registration_status, v_active.participant_snapshot,
    'RELEASED', v_active.assignment_history_id, BTRIM(p_reason),
    NULLIF(BTRIM(p_actor_id), ''), NULLIF(BTRIM(p_actor_name), '')
  )
  RETURNING id INTO v_release_history_id;
  UPDATE token_inventory SET status = 'AVAILABLE'
  WHERE token_number = v_active.token_number;

  INSERT INTO token_assignment_history (
    token_number, token_id, registration_id, registration_code,
    registration_status, participant_snapshot, action, related_history_id,
    reason, actor_id, actor_name
  )
  VALUES (
    v_target.token_number, v_target.token_id, v_active.registration_id,
    v_active.registration_code, v_active.registration_status, v_active.participant_snapshot,
    'REASSIGNED', v_release_history_id, BTRIM(p_reason),
    NULLIF(BTRIM(p_actor_id), ''), NULLIF(BTRIM(p_actor_name), '')
  )
  RETURNING id INTO v_new_history_id;
  UPDATE token_inventory SET status = 'ASSIGNED'
  WHERE token_number = v_target.token_number;
  UPDATE token_active_assignments
  SET token_number = v_target.token_number,
      token_id = v_target.token_id,
      assignment_history_id = v_new_history_id,
      assigned_at = NOW()
  WHERE registration_id = v_active.registration_id;

  RETURN v_new_history_id;
END;
$$;

CREATE OR REPLACE FUNCTION token_void(
  p_token_number TEXT,
  p_reason TEXT,
  p_actor_id TEXT,
  p_actor_name TEXT
)
RETURNS UUID
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = pg_catalog, public, pg_temp
AS $$
DECLARE
  v_inventory token_inventory%ROWTYPE;
  v_active token_active_assignments%ROWTYPE;
  v_history_id UUID;
BEGIN
  IF NULLIF(BTRIM(p_token_number), '') IS NULL THEN
    RAISE EXCEPTION 'Token number is required.';
  END IF;
  IF NULLIF(BTRIM(p_reason), '') IS NULL THEN
    RAISE EXCEPTION 'A correction reason is required to void a token.';
  END IF;
  IF NULLIF(BTRIM(p_actor_id), '') IS NULL
     OR NULLIF(BTRIM(p_actor_name), '') IS NULL THEN
    RAISE EXCEPTION 'Actor ID and name are required.';
  END IF;
  SELECT * INTO v_active
  FROM token_active_assignments
  WHERE token_number = BTRIM(p_token_number)
  FOR UPDATE;

  SELECT * INTO v_inventory
  FROM token_inventory
  WHERE token_number = BTRIM(p_token_number)
  FOR UPDATE;
  IF NOT FOUND THEN
    RAISE EXCEPTION 'Unknown token: %', p_token_number;
  END IF;
  IF v_inventory.status = 'VOID' THEN
    RAISE EXCEPTION 'Token % is already void.', p_token_number;
  END IF;

  IF v_active.registration_id IS NOT NULL THEN
    DELETE FROM token_active_assignments WHERE registration_id = v_active.registration_id;
  ELSIF v_inventory.status = 'ASSIGNED' THEN
    RAISE EXCEPTION 'Token % is marked assigned but has no active assignment.', p_token_number;
  END IF;

  INSERT INTO token_assignment_history (
    token_number, token_id, registration_id, registration_code,
    registration_status, participant_snapshot, action, related_history_id,
    reason, actor_id, actor_name
  )
  VALUES (
    v_inventory.token_number, v_inventory.token_id, v_active.registration_id,
    v_active.registration_code, v_active.registration_status,
    COALESCE(v_active.participant_snapshot, '{}'::JSONB),
    'VOID', v_active.assignment_history_id, BTRIM(p_reason),
    NULLIF(BTRIM(p_actor_id), ''), NULLIF(BTRIM(p_actor_name), '')
  )
  RETURNING id INTO v_history_id;
  UPDATE token_inventory SET status = 'VOID'
  WHERE token_number = v_inventory.token_number;
  RETURN v_history_id;
END;
$$;

CREATE OR REPLACE FUNCTION token_request_print(
  p_print_type TEXT,
  p_requested_by TEXT,
  p_requested_by_name TEXT,
  p_criteria JSONB,
  p_items JSONB
)
RETURNS UUID
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = pg_catalog, public, pg_temp
AS $$
DECLARE
  v_job_id UUID;
  v_item_count INTEGER;
  v_invalid_count INTEGER;
  v_inserted_count INTEGER;
BEGIN
  IF NULLIF(UPPER(BTRIM(p_print_type)), '') IS NULL
     OR UPPER(BTRIM(p_print_type)) NOT IN ('ORIGINAL', 'REPRINT') THEN
    RAISE EXCEPTION 'Print type must be ORIGINAL or REPRINT.';
  END IF;
  IF NULLIF(BTRIM(p_requested_by), '') IS NULL
     OR NULLIF(BTRIM(p_requested_by_name), '') IS NULL THEN
    RAISE EXCEPTION 'Requester ID and name are required for print history.';
  END IF;
  IF jsonb_typeof(p_items) <> 'array' THEN
    RAISE EXCEPTION 'Print items must be a JSON array.';
  END IF;

  SELECT COUNT(*) INTO v_item_count FROM jsonb_array_elements(p_items);
  IF v_item_count < 1 OR v_item_count > 10000 THEN
    RAISE EXCEPTION 'A print request must contain between 1 and 10000 items.';
  END IF;

  PERFORM 1
  FROM token_active_assignments taa
  JOIN jsonb_array_elements(p_items) AS requested(item)
    ON taa.registration_id = BTRIM(requested.item->>'registrationId')
   AND CASE
     WHEN requested.item->>'tokenId' IS NULL
       THEN taa.token_number = NULLIF(BTRIM(requested.item->>'tokenNumber'), '')
     WHEN requested.item->>'tokenId' ~*
       '^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$'
       THEN taa.token_id = (requested.item->>'tokenId')::UUID
         AND (
           NULLIF(BTRIM(requested.item->>'tokenNumber'), '') IS NULL
           OR taa.token_number = BTRIM(requested.item->>'tokenNumber')
         )
     ELSE FALSE
   END
  ORDER BY taa.registration_id
  FOR KEY SHARE OF taa;

  SELECT COUNT(*) INTO v_invalid_count
  FROM jsonb_array_elements(p_items) AS requested(item)
  WHERE jsonb_typeof(requested.item) <> 'object'
     OR NULLIF(BTRIM(requested.item->>'registrationId'), '') IS NULL
     OR (
       NULLIF(BTRIM(requested.item->>'tokenNumber'), '') IS NULL
       AND NULLIF(BTRIM(requested.item->>'tokenId'), '') IS NULL
     )
     OR NOT EXISTS (
       SELECT 1
       FROM token_active_assignments taa
       WHERE taa.registration_id = BTRIM(requested.item->>'registrationId')
         AND taa.registration_status = 'CONFIRMED'
         AND CASE
           WHEN requested.item->>'tokenId' IS NULL
             THEN taa.token_number = NULLIF(BTRIM(requested.item->>'tokenNumber'), '')
           WHEN requested.item->>'tokenId' ~*
             '^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$'
             THEN taa.token_id = (requested.item->>'tokenId')::UUID
               AND (
                 NULLIF(BTRIM(requested.item->>'tokenNumber'), '') IS NULL
                 OR taa.token_number = BTRIM(requested.item->>'tokenNumber')
               )
           ELSE FALSE
         END
     );
  IF v_invalid_count > 0 THEN
    RAISE EXCEPTION 'Each print item must reference a currently assigned token and registration.';
  END IF;

  INSERT INTO token_print_jobs (
    requested_by, requested_by_name, print_type, status, criteria, item_count
  )
  VALUES (
    BTRIM(p_requested_by), BTRIM(p_requested_by_name), UPPER(BTRIM(p_print_type)),
    'REQUESTED', COALESCE(p_criteria, '{}'::JSONB), v_item_count
  )
  RETURNING id INTO v_job_id;

  INSERT INTO token_print_job_items (
    job_id, item_number, registration_id, token_id, token_number, snapshot
  )
  SELECT
    v_job_id,
    requested.ordinality::INTEGER,
    BTRIM(requested.item->>'registrationId'),
    taa.token_id,
    taa.token_number,
    requested.item
  FROM jsonb_array_elements(p_items) WITH ORDINALITY AS requested(item, ordinality)
  JOIN token_active_assignments taa
    ON taa.registration_id = BTRIM(requested.item->>'registrationId')
   AND taa.registration_status = 'CONFIRMED'
   AND CASE
     WHEN requested.item->>'tokenId' IS NULL
       THEN taa.token_number = NULLIF(BTRIM(requested.item->>'tokenNumber'), '')
     WHEN requested.item->>'tokenId' ~*
       '^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$'
       THEN taa.token_id = (requested.item->>'tokenId')::UUID
         AND (
           NULLIF(BTRIM(requested.item->>'tokenNumber'), '') IS NULL
           OR taa.token_number = BTRIM(requested.item->>'tokenNumber')
         )
     ELSE FALSE
   END;
  GET DIAGNOSTICS v_inserted_count = ROW_COUNT;
  IF v_inserted_count <> v_item_count THEN
    RAISE EXCEPTION 'A token assignment changed while the print request was being recorded.';
  END IF;
  -- Keep every participant slip in request order; token IDs intentionally repeat.

  RETURN v_job_id;
END;
$$;

-- Backfill exactly the assigned token values in the legacy JSON state. Do not
-- rewrite that state or infer/resequence token numbers.
DO $$
DECLARE
  v_registration JSONB;
  v_registration_id TEXT;
  v_registration_code TEXT;
  v_registration_status TEXT;
  v_competition_code TEXT;
  v_token_number TEXT;
  v_token_id UUID;
  v_category_id TEXT;
  v_category_name TEXT;
  v_event_day SMALLINT;
  v_venue_id TEXT;
  v_venue_name TEXT;
  v_registered_by TEXT;
  v_registered_by_name TEXT;
  v_prefix TEXT;
  v_history_id UUID;
  v_key TEXT;
BEGIN
  IF to_regclass('public.bsu_app_state') IS NULL THEN
    RAISE EXCEPTION 'Expected public.bsu_app_state for token backfill.';
  END IF;

  IF EXISTS (
    SELECT 1
    FROM public.bsu_app_state s
    CROSS JOIN LATERAL jsonb_array_elements(
      CASE
        WHEN jsonb_typeof(s.payload->'registrations') = 'array'
          THEN s.payload->'registrations'
        ELSE '[]'::JSONB
      END
    ) AS r(registration)
    WHERE s.state_key = 'registrations'
      AND NULLIF(BTRIM(r.registration->>'token_number'), '') IS NOT NULL
      AND (
        NULLIF(BTRIM(r.registration->>'id'), '') IS NULL
        OR NULLIF(BTRIM(r.registration->>'competition_code'), '') IS NULL
          AND COALESCE(UPPER(SPLIT_PART(BTRIM(r.registration->>'token_number'), '-', 1)), '') NOT IN
            ('BG', 'BP', 'BK', 'RM', 'BV', 'HP', 'RS', 'QZ', 'FD', 'ST', 'CW', 'RD', 'EL', 'PR')
      )
  ) THEN
    RAISE EXCEPTION 'A legacy assigned token lacks a registration ID or recognizable competition code.';
  END IF;

  IF EXISTS (
    SELECT 1
    FROM public.bsu_app_state s
    CROSS JOIN LATERAL jsonb_array_elements(
      CASE
        WHEN jsonb_typeof(s.payload->'registrations') = 'array'
          THEN s.payload->'registrations'
        ELSE '[]'::JSONB
      END
    ) AS r(registration)
    WHERE s.state_key = 'registrations'
      AND NULLIF(BTRIM(r.registration->>'token_number'), '') IS NOT NULL
    GROUP BY LOWER(BTRIM(r.registration->>'token_number'))
    HAVING COUNT(DISTINCT (
      BTRIM(r.registration->>'id') || ':' || BTRIM(r.registration->>'token_number')
    )) > 1
  ) OR EXISTS (
    SELECT 1
    FROM public.bsu_app_state s
    CROSS JOIN LATERAL jsonb_array_elements(
      CASE
        WHEN jsonb_typeof(s.payload->'registrations') = 'array'
          THEN s.payload->'registrations'
        ELSE '[]'::JSONB
      END
    ) AS r(registration)
    WHERE s.state_key = 'registrations'
      AND NULLIF(BTRIM(r.registration->>'token_number'), '') IS NOT NULL
    GROUP BY BTRIM(r.registration->>'id')
    HAVING COUNT(DISTINCT BTRIM(r.registration->>'token_number')) > 1
  ) THEN
    RAISE EXCEPTION 'Legacy registrations contain duplicate tokens or multiple tokens per registration; resolve before migration.';
  END IF;

  FOR v_registration IN
    SELECT r.registration
    FROM public.bsu_app_state s
    CROSS JOIN LATERAL jsonb_array_elements(
      CASE
        WHEN jsonb_typeof(s.payload->'registrations') = 'array'
          THEN s.payload->'registrations'
        ELSE '[]'::JSONB
      END
    ) AS r(registration)
    WHERE s.state_key = 'registrations'
      AND NULLIF(BTRIM(r.registration->>'token_number'), '') IS NOT NULL
  LOOP
    v_registration_id := BTRIM(v_registration->>'id');
    v_registration_code := NULLIF(BTRIM(v_registration->>'registration_code'), '');
    v_registration_status := UPPER(COALESCE(
      NULLIF(BTRIM(v_registration->>'registration_status'), ''),
      'CONFIRMED'
    ));
    v_token_number := v_registration->>'token_number';
    v_competition_code := NULLIF(UPPER(BTRIM(v_registration->>'competition_code')), '');
    v_category_id := NULLIF(BTRIM(v_registration->>'category_id'), '');
    v_category_name := NULLIF(BTRIM(v_registration->>'category_name'), '');
    v_event_day := CASE
      WHEN (v_registration->>'event_day') ~ '^[1-3]$'
        THEN (v_registration->>'event_day')::SMALLINT
      ELSE NULL
    END;
    v_venue_id := COALESCE(
      NULLIF(BTRIM(v_registration->>'venue_id'), ''),
      NULLIF(BTRIM(v_registration->>'venueId'), '')
    );
    v_venue_name := COALESCE(
      NULLIF(BTRIM(v_registration->>'venue_name'), ''),
      NULLIF(BTRIM(v_registration->>'place_name'), '')
    );
    v_registered_by := NULLIF(BTRIM(v_registration->>'registered_by'), '');
    v_registered_by_name := NULLIF(BTRIM(v_registration->>'registered_by_name'), '');
    v_prefix := UPPER(SPLIT_PART(BTRIM(v_token_number), '-', 1));

    IF v_competition_code IS NULL THEN
      v_competition_code := CASE v_prefix
        WHEN 'BG' THEN 'COMP-01'
        WHEN 'BP' THEN 'COMP-02'
        WHEN 'BK' THEN 'COMP-03'
        WHEN 'RM' THEN 'COMP-04'
        WHEN 'BV' THEN 'COMP-05'
        WHEN 'HP' THEN 'COMP-06'
        WHEN 'RS' THEN 'COMP-07'
        WHEN 'QZ' THEN 'COMP-08'
        WHEN 'FD' THEN 'COMP-09'
        WHEN 'ST' THEN 'COMP-10'
        WHEN 'CW' THEN 'COMP-11'
        WHEN 'RD' THEN 'COMP-12'
        WHEN 'EL' THEN 'COMP-13'
        WHEN 'PR' THEN 'COMP-14'
        ELSE NULL
      END;
    END IF;
    IF v_competition_code IS NULL THEN
      RAISE EXCEPTION 'Cannot infer competition for legacy token %.', v_token_number;
    END IF;

    INSERT INTO token_inventory (
      token_number, competition_code, category_id, category_name, event_day,
      venue_id, venue_name, status, created_by, created_by_name
    )
    VALUES (
      v_token_number, v_competition_code, v_category_id, v_category_name,
      v_event_day, v_venue_id, v_venue_name, 'ASSIGNED',
      v_registered_by, v_registered_by_name
    )
    ON CONFLICT (token_number) DO NOTHING;
    UPDATE token_inventory
    SET category_id = COALESCE(category_id, v_category_id),
        category_name = COALESCE(category_name, v_category_name),
        event_day = COALESCE(event_day, v_event_day),
        venue_id = COALESCE(venue_id, v_venue_id),
        venue_name = COALESCE(venue_name, v_venue_name),
        created_by = COALESCE(created_by, v_registered_by),
        created_by_name = COALESCE(created_by_name, v_registered_by_name)
    WHERE token_number = v_token_number;
    SELECT ti.token_id INTO v_token_id
    FROM token_inventory ti
    WHERE ti.token_number = v_token_number;

    v_key := 'legacy:' || v_registration_id || ':' || v_token_number;
    INSERT INTO token_assignment_history (
      token_number, token_id, registration_id, registration_code,
      registration_status, participant_snapshot, action, source_key,
      actor_id, actor_name
    )
    VALUES (
      v_token_number, v_token_id, v_registration_id, v_registration_code,
      v_registration_status,
      jsonb_build_object(
        'registration_id', v_registration_id,
        'registration_code', v_registration_code,
        'registration_status', v_registration_status,
        'competition_code', v_competition_code,
        'category_id', v_category_id,
        'category_name', v_category_name,
        'event_day', v_event_day,
        'venue_id', v_venue_id,
        'venue_name', v_venue_name,
        'students', COALESCE(v_registration->'students', '[]'::JSONB),
        'team_member_names', COALESCE(v_registration->'team_member_names', '[]'::JSONB)
      ),
      'ASSIGNED', v_key, v_registered_by, v_registered_by_name
    )
    ON CONFLICT (source_key) DO NOTHING
    RETURNING id INTO v_history_id;

    IF v_history_id IS NOT NULL THEN
      UPDATE token_inventory SET status = 'ASSIGNED'
      WHERE token_number = v_token_number;
      INSERT INTO token_active_assignments (
        registration_id, registration_code, registration_status,
        token_number, token_id,
        participant_snapshot, assignment_history_id
      )
      VALUES (
        v_registration_id, v_registration_code, v_registration_status,
        v_token_number, v_token_id,
        jsonb_build_object(
          'registration_id', v_registration_id,
          'registration_code', v_registration_code,
          'registration_status', v_registration_status,
          'competition_code', v_competition_code,
          'category_id', v_category_id,
          'category_name', v_category_name,
          'event_day', v_event_day,
          'venue_id', v_venue_id,
          'venue_name', v_venue_name,
          'students', COALESCE(v_registration->'students', '[]'::JSONB),
          'team_member_names', COALESCE(v_registration->'team_member_names', '[]'::JSONB)
        ),
        v_history_id
      );
    ELSE
      UPDATE token_active_assignments
      SET registration_code = COALESCE(registration_code, v_registration_code),
          registration_status = COALESCE(registration_status, v_registration_status),
          participant_snapshot = CASE
            WHEN participant_snapshot = '{}'::JSONB THEN jsonb_build_object(
              'registration_id', v_registration_id,
              'registration_code', v_registration_code,
              'registration_status', v_registration_status,
              'competition_code', v_competition_code,
              'category_id', v_category_id,
              'category_name', v_category_name,
              'event_day', v_event_day,
              'venue_id', v_venue_id,
              'venue_name', v_venue_name,
              'students', COALESCE(v_registration->'students', '[]'::JSONB),
              'team_member_names', COALESCE(v_registration->'team_member_names', '[]'::JSONB)
            )
            ELSE participant_snapshot
          END
      WHERE registration_id = v_registration_id
        AND token_number = v_token_number;
    END IF;
    v_history_id := NULL;
  END LOOP;
END;
$$;

CREATE OR REPLACE FUNCTION sync_token_assignments_from_app_state()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = pg_catalog, public, pg_temp
AS $$
DECLARE
  v_registration JSONB;
  v_registration_id TEXT;
  v_registration_code TEXT;
  v_registration_status TEXT;
  v_competition_code TEXT;
  v_category_id TEXT;
  v_category_name TEXT;
  v_event_day SMALLINT;
  v_venue_id TEXT;
  v_venue_name TEXT;
  v_token_number TEXT;
  v_prefix TEXT;
  v_inventory token_inventory%ROWTYPE;
  v_active token_active_assignments%ROWTYPE;
  v_history_id UUID;
  v_source_key TEXT;
BEGIN
  IF NEW.state_key <> 'registrations' THEN
    RETURN NEW;
  END IF;

  FOR v_registration IN
    SELECT item.registration
    FROM jsonb_array_elements(
      CASE
        WHEN jsonb_typeof(NEW.payload->'registrations') = 'array'
          THEN NEW.payload->'registrations'
        ELSE '[]'::JSONB
      END
    ) AS item(registration)
    WHERE NULLIF(BTRIM(item.registration->>'token_number'), '') IS NOT NULL
  LOOP
    v_registration_id := NULLIF(BTRIM(v_registration->>'id'), '');
    v_registration_code := NULLIF(BTRIM(v_registration->>'registration_code'), '');
    v_registration_status := UPPER(COALESCE(
      NULLIF(BTRIM(v_registration->>'registration_status'), ''),
      'CONFIRMED'
    ));
    v_competition_code := NULLIF(UPPER(BTRIM(v_registration->>'competition_code')), '');
    v_category_id := NULLIF(BTRIM(v_registration->>'category_id'), '');
    v_category_name := NULLIF(BTRIM(v_registration->>'category_name'), '');
    v_event_day := CASE
      WHEN (v_registration->>'event_day') ~ '^[1-3]$'
        THEN (v_registration->>'event_day')::SMALLINT
      ELSE NULL
    END;
    v_venue_id := COALESCE(
      NULLIF(BTRIM(v_registration->>'venue_id'), ''),
      NULLIF(BTRIM(v_registration->>'venueId'), '')
    );
    v_venue_name := COALESCE(
      NULLIF(BTRIM(v_registration->>'venue_name'), ''),
      NULLIF(BTRIM(v_registration->>'place_name'), '')
    );
    v_token_number := BTRIM(v_registration->>'token_number');
    v_prefix := UPPER(SPLIT_PART(v_token_number, '-', 1));

    IF v_competition_code IS NULL THEN
      v_competition_code := CASE v_prefix
        WHEN 'BG' THEN 'COMP-01'
        WHEN 'BP' THEN 'COMP-02'
        WHEN 'BK' THEN 'COMP-03'
        WHEN 'RM' THEN 'COMP-04'
        WHEN 'BV' THEN 'COMP-05'
        WHEN 'HP' THEN 'COMP-06'
        WHEN 'RS' THEN 'COMP-07'
        WHEN 'QZ' THEN 'COMP-08'
        WHEN 'FD' THEN 'COMP-09'
        WHEN 'ST' THEN 'COMP-10'
        WHEN 'CW' THEN 'COMP-11'
        WHEN 'RD' THEN 'COMP-12'
        WHEN 'EL' THEN 'COMP-13'
        WHEN 'PR' THEN 'COMP-14'
        ELSE NULL
      END;
    END IF;
    IF v_registration_id IS NULL OR v_registration_code IS NULL
       OR v_registration_status NOT IN ('CONFIRMED', 'CANCELLED')
       OR v_competition_code IS NULL OR v_category_id IS NULL
       OR v_category_name IS NULL OR v_event_day IS NULL THEN
      RAISE EXCEPTION 'A legacy token assignment has incomplete registration metadata.';
    END IF;

    INSERT INTO token_inventory (
      token_number, competition_code, category_id, category_name, event_day,
      venue_id, venue_name, status, created_by, created_by_name
    )
    VALUES (
      v_token_number, v_competition_code, v_category_id, v_category_name,
      v_event_day, v_venue_id, v_venue_name, 'ASSIGNED',
      NULLIF(BTRIM(v_registration->>'registered_by'), ''),
      NULLIF(BTRIM(v_registration->>'registered_by_name'), '')
    )
    ON CONFLICT (token_number) DO NOTHING;

    SELECT * INTO v_inventory
    FROM token_inventory
    WHERE token_number = v_token_number
    FOR UPDATE;
    IF v_inventory.competition_code <> v_competition_code
       OR v_inventory.category_id IS DISTINCT FROM v_category_id
       OR LOWER(BTRIM(v_inventory.category_name)) IS DISTINCT FROM LOWER(v_category_name)
       OR v_inventory.event_day IS DISTINCT FROM v_event_day
       OR (v_venue_id IS NOT NULL AND v_inventory.venue_id IS NOT NULL
           AND v_inventory.venue_id IS DISTINCT FROM v_venue_id)
       OR (v_venue_name IS NOT NULL AND v_inventory.venue_name IS DISTINCT FROM v_venue_name) THEN
      RAISE EXCEPTION 'Token % conflicts with its existing inventory metadata.', v_token_number;
    END IF;
    IF v_inventory.status = 'VOID' THEN
      RAISE EXCEPTION 'Token % is void and cannot be assigned by registration persistence.', v_token_number;
    END IF;

    SELECT * INTO v_active
    FROM token_active_assignments
    WHERE registration_id = v_registration_id
    FOR UPDATE;
    IF FOUND THEN
      IF v_active.token_number <> v_token_number THEN
        RAISE EXCEPTION 'Registration % token changes must use token-management correction actions.',
          v_registration_id;
      END IF;
      UPDATE token_active_assignments
      SET registration_code = v_registration_code,
          registration_status = v_registration_status,
          participant_snapshot = v_registration
      WHERE registration_id = v_registration_id;
      UPDATE token_inventory SET status = 'ASSIGNED'
      WHERE token_number = v_token_number;
      CONTINUE;
    END IF;
    IF v_inventory.status = 'ASSIGNED' THEN
      RAISE EXCEPTION 'Token % is already assigned and cannot be attached to a second registration.',
        v_token_number;
    END IF;

    v_source_key := 'runtime:' || v_registration_id || ':' || v_token_number;
    INSERT INTO token_assignment_history (
      token_number, token_id, registration_id, registration_code,
      registration_status, participant_snapshot, action, source_key,
      actor_id, actor_name
    )
    VALUES (
      v_token_number, v_inventory.token_id, v_registration_id, v_registration_code,
      v_registration_status, v_registration, 'ASSIGNED', v_source_key,
      NULLIF(BTRIM(v_registration->>'registered_by'), ''),
      NULLIF(BTRIM(v_registration->>'registered_by_name'), '')
    )
    ON CONFLICT (source_key) DO NOTHING
    RETURNING id INTO v_history_id;
    IF v_history_id IS NULL THEN
      SELECT id INTO v_history_id
      FROM token_assignment_history
      WHERE source_key = v_source_key;
    END IF;

    UPDATE token_inventory SET status = 'ASSIGNED'
    WHERE token_number = v_token_number;
    INSERT INTO token_active_assignments (
      registration_id, registration_code, registration_status,
      token_number, token_id, participant_snapshot, assignment_history_id
    )
    VALUES (
      v_registration_id, v_registration_code, v_registration_status,
      v_token_number, v_inventory.token_id, v_registration, v_history_id
    );
  END LOOP;

  IF EXISTS (
    SELECT 1
    FROM token_active_assignments active
    WHERE NOT EXISTS (
      SELECT 1
      FROM jsonb_array_elements(
        CASE
          WHEN jsonb_typeof(NEW.payload->'registrations') = 'array'
            THEN NEW.payload->'registrations'
          ELSE '[]'::JSONB
        END
      ) AS item(registration)
      WHERE BTRIM(item.registration->>'id') = active.registration_id
        AND BTRIM(item.registration->>'token_number') = active.token_number
    )
  ) THEN
    RAISE EXCEPTION 'Registration token changes must use token-management correction actions.';
  END IF;

  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_sync_token_assignments_from_app_state ON public.bsu_app_state;
CREATE TRIGGER trg_sync_token_assignments_from_app_state
  AFTER INSERT OR UPDATE ON public.bsu_app_state
  FOR EACH ROW EXECUTE FUNCTION sync_token_assignments_from_app_state();

-- Server actions perform application RBAC; only service_role can access these
-- tables or RPCs. An explicit restrictive deny also protects against later
-- permissive policy additions for anon/authenticated.
ALTER TABLE token_inventory ENABLE ROW LEVEL SECURITY;
ALTER TABLE token_assignment_history ENABLE ROW LEVEL SECURITY;
ALTER TABLE token_active_assignments ENABLE ROW LEVEL SECURITY;
ALTER TABLE token_print_jobs ENABLE ROW LEVEL SECURITY;
ALTER TABLE token_print_job_items ENABLE ROW LEVEL SECURITY;
ALTER TABLE token_settings ENABLE ROW LEVEL SECURITY;

REVOKE ALL ON token_inventory, token_assignment_history, token_active_assignments,
  token_print_jobs, token_print_job_items, token_settings FROM PUBLIC, anon, authenticated;

DROP POLICY IF EXISTS token_inventory_read ON token_inventory;
DROP POLICY IF EXISTS token_inventory_read_gate ON token_inventory;
DROP POLICY IF EXISTS token_assignment_history_read ON token_assignment_history;
DROP POLICY IF EXISTS token_assignment_history_read_gate ON token_assignment_history;
DROP POLICY IF EXISTS token_active_assignments_read ON token_active_assignments;
DROP POLICY IF EXISTS token_active_assignments_read_gate ON token_active_assignments;
DROP POLICY IF EXISTS token_print_jobs_read ON token_print_jobs;
DROP POLICY IF EXISTS token_print_jobs_read_gate ON token_print_jobs;
DROP POLICY IF EXISTS token_print_job_items_read ON token_print_job_items;
DROP POLICY IF EXISTS token_print_job_items_read_gate ON token_print_job_items;
DROP POLICY IF EXISTS token_settings_read ON token_settings;
DROP POLICY IF EXISTS token_settings_read_gate ON token_settings;
DROP POLICY IF EXISTS token_settings_insert ON token_settings;
DROP POLICY IF EXISTS token_settings_insert_gate ON token_settings;
DROP POLICY IF EXISTS token_settings_update ON token_settings;
DROP POLICY IF EXISTS token_settings_update_gate ON token_settings;
DROP POLICY IF EXISTS token_inventory_deny_direct ON token_inventory;
DROP POLICY IF EXISTS token_assignment_history_deny_direct ON token_assignment_history;
DROP POLICY IF EXISTS token_active_assignments_deny_direct ON token_active_assignments;
DROP POLICY IF EXISTS token_print_jobs_deny_direct ON token_print_jobs;
DROP POLICY IF EXISTS token_print_job_items_deny_direct ON token_print_job_items;
DROP POLICY IF EXISTS token_settings_deny_direct ON token_settings;

CREATE POLICY token_inventory_deny_direct ON token_inventory AS RESTRICTIVE
  FOR ALL TO anon, authenticated USING (FALSE) WITH CHECK (FALSE);
CREATE POLICY token_assignment_history_deny_direct ON token_assignment_history AS RESTRICTIVE
  FOR ALL TO anon, authenticated USING (FALSE) WITH CHECK (FALSE);
CREATE POLICY token_active_assignments_deny_direct ON token_active_assignments AS RESTRICTIVE
  FOR ALL TO anon, authenticated USING (FALSE) WITH CHECK (FALSE);
CREATE POLICY token_print_jobs_deny_direct ON token_print_jobs AS RESTRICTIVE
  FOR ALL TO anon, authenticated USING (FALSE) WITH CHECK (FALSE);
CREATE POLICY token_print_job_items_deny_direct ON token_print_job_items AS RESTRICTIVE
  FOR ALL TO anon, authenticated USING (FALSE) WITH CHECK (FALSE);
CREATE POLICY token_settings_deny_direct ON token_settings AS RESTRICTIVE
  FOR ALL TO anon, authenticated USING (FALSE) WITH CHECK (FALSE);

DROP FUNCTION IF EXISTS token_has_permission(TEXT);
DROP FUNCTION IF EXISTS token_require_permission(TEXT);
DROP FUNCTION IF EXISTS token_generate_batch(TEXT, INTEGER);
DROP FUNCTION IF EXISTS token_assign(TEXT, TEXT, TEXT);
DROP FUNCTION IF EXISTS token_assign(TEXT, TEXT, TEXT, JSONB);
DROP FUNCTION IF EXISTS token_release(TEXT, TEXT);
DROP FUNCTION IF EXISTS token_reassign(TEXT, TEXT, TEXT);
DROP FUNCTION IF EXISTS token_void(TEXT, TEXT);
DROP FUNCTION IF EXISTS token_request_print(JSONB, JSONB);

REVOKE ALL ON FUNCTION prevent_token_history_tampering() FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION sync_token_assignments_from_app_state() FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION token_generate_batch(TEXT, TEXT, TEXT, SMALLINT, TEXT, TEXT, INTEGER, TEXT, TEXT)
  FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION token_assign(JSONB, TEXT, TEXT, TEXT) FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION token_assign_next(JSONB, TEXT, TEXT) FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION token_release(TEXT, TEXT, TEXT, TEXT) FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION token_reassign(TEXT, TEXT, TEXT, TEXT, TEXT) FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION token_void(TEXT, TEXT, TEXT, TEXT) FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION token_request_print(TEXT, TEXT, TEXT, JSONB, JSONB) FROM PUBLIC, anon, authenticated;

GRANT SELECT ON token_inventory, token_assignment_history, token_active_assignments,
  token_print_jobs, token_print_job_items, token_settings TO service_role;
GRANT INSERT, UPDATE, DELETE ON token_settings TO service_role;
GRANT EXECUTE ON FUNCTION token_generate_batch(TEXT, TEXT, TEXT, SMALLINT, TEXT, TEXT, INTEGER, TEXT, TEXT)
  TO service_role;
GRANT EXECUTE ON FUNCTION token_assign(JSONB, TEXT, TEXT, TEXT) TO service_role;
GRANT EXECUTE ON FUNCTION token_assign_next(JSONB, TEXT, TEXT) TO service_role;
GRANT EXECUTE ON FUNCTION token_release(TEXT, TEXT, TEXT, TEXT) TO service_role;
GRANT EXECUTE ON FUNCTION token_reassign(TEXT, TEXT, TEXT, TEXT, TEXT) TO service_role;
GRANT EXECUTE ON FUNCTION token_void(TEXT, TEXT, TEXT, TEXT) TO service_role;
GRANT EXECUTE ON FUNCTION token_request_print(TEXT, TEXT, TEXT, JSONB, JSONB) TO service_role;
