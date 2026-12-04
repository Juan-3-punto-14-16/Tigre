-- =============================================================================
-- Tigre — University Academic System (UdeG / CUCEI)
-- PostgreSQL / Supabase Schema, Atomic Enrollment RPC, and Seed Data
-- =============================================================================

CREATE EXTENSION IF NOT EXISTS "pgcrypto";

-- -----------------------------------------------------------------------------
-- 1. Normalized Tables
-- -----------------------------------------------------------------------------

CREATE TABLE IF NOT EXISTS students (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  student_code TEXT NOT NULL UNIQUE,
  password TEXT NOT NULL DEFAULT '123456',
  full_name TEXT NOT NULL,
  email TEXT NOT NULL UNIQUE,
  career TEXT NOT NULL,
  campus TEXT NOT NULL,
  semester INTEGER NOT NULL CHECK (semester >= 1),
  gpa NUMERIC(5, 2) NOT NULL DEFAULT 0 CHECK (gpa >= 0 AND gpa <= 100),
  credits_earned INTEGER NOT NULL DEFAULT 0 CHECK (credits_earned >= 0),
  total_credits INTEGER NOT NULL CHECK (total_credits > 0 AND credits_earned <= total_credits),
  status TEXT NOT NULL DEFAULT 'active' CHECK (status IN ('active', 'inactive', 'graduated', 'leave')),
  avatar_url TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

ALTER TABLE students ADD COLUMN IF NOT EXISTS password TEXT NOT NULL DEFAULT '123456';

CREATE TABLE IF NOT EXISTS professors (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  full_name TEXT NOT NULL,
  department TEXT NOT NULL,
  email TEXT UNIQUE,
  average_rating NUMERIC(3, 2) NOT NULL DEFAULT 0 CHECK (average_rating >= 0 AND average_rating <= 5),
  total_reviews INTEGER NOT NULL DEFAULT 0 CHECK (total_reviews >= 0),
  subjects_taught TEXT[] NOT NULL DEFAULT '{}',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS subjects (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  code TEXT NOT NULL UNIQUE,
  name TEXT NOT NULL,
  credits INTEGER NOT NULL CHECK (credits > 0),
  department TEXT NOT NULL,
  semester_suggested INTEGER CHECK (semester_suggested IS NULL OR semester_suggested >= 1),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS sections (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  nrc TEXT NOT NULL,
  section_code TEXT NOT NULL,
  subject_id UUID NOT NULL REFERENCES subjects(id) ON DELETE RESTRICT,
  professor_id UUID NOT NULL REFERENCES professors(id) ON DELETE RESTRICT,
  cycle TEXT NOT NULL,
  schedule JSONB NOT NULL DEFAULT '[]'::jsonb CHECK (jsonb_typeof(schedule) = 'array'),
  classroom TEXT NOT NULL,
  available_seats INTEGER NOT NULL CHECK (available_seats >= 0),
  total_seats INTEGER NOT NULL CHECK (total_seats > 0 AND available_seats <= total_seats),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (nrc, cycle)
);

CREATE TABLE IF NOT EXISTS enrollments (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  student_id UUID NOT NULL REFERENCES students(id) ON DELETE CASCADE,
  section_id UUID NOT NULL REFERENCES sections(id) ON DELETE RESTRICT,
  status TEXT NOT NULL DEFAULT 'enrolled' CHECK (status IN ('enrolled', 'dropped', 'completed')),
  enrolled_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (student_id, section_id)
);

CREATE TABLE IF NOT EXISTS grade_records (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  student_id UUID NOT NULL REFERENCES students(id) ON DELETE CASCADE,
  enrollment_id UUID NOT NULL UNIQUE REFERENCES enrollments(id) ON DELETE CASCADE,
  score NUMERIC(5, 2) CHECK (score IS NULL OR (score >= 0 AND score <= 100)),
  passed BOOLEAN,
  grade_type TEXT NOT NULL DEFAULT 'ordinary' CHECK (grade_type IN ('ordinary', 'extraordinary', 'accredited')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS reviews (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  professor_id UUID NOT NULL REFERENCES professors(id) ON DELETE CASCADE,
  student_id UUID NOT NULL,
  subject_code TEXT NOT NULL,
  rating INTEGER NOT NULL CHECK (rating BETWEEN 1 AND 5),
  difficulty INTEGER NOT NULL CHECK (difficulty BETWEEN 1 AND 5),
  comment TEXT NOT NULL,
  would_take_again BOOLEAN NOT NULL DEFAULT TRUE,
  created_at DATE NOT NULL DEFAULT CURRENT_DATE
);

CREATE TABLE IF NOT EXISTS debts (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  student_id UUID NOT NULL REFERENCES students(id) ON DELETE CASCADE,
  concept TEXT NOT NULL,
  category TEXT NOT NULL CHECK (category IN ('tuition', 'library', 'laboratory', 'administrative')),
  amount NUMERIC(10, 2) NOT NULL CHECK (amount >= 0),
  currency TEXT NOT NULL DEFAULT 'MXN',
  due_date DATE NOT NULL,
  status TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'paid', 'overdue')),
  reference_code TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS workshops (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  title TEXT NOT NULL,
  category TEXT NOT NULL CHECK (category IN ('sports', 'culture', 'academic', 'technology')),
  instructor TEXT NOT NULL,
  schedule TEXT NOT NULL,
  location TEXT NOT NULL,
  available_seats INTEGER NOT NULL CHECK (available_seats >= 0),
  total_seats INTEGER NOT NULL CHECK (total_seats > 0 AND available_seats <= total_seats),
  credits_value INTEGER CHECK (credits_value IS NULL OR credits_value >= 0),
  description TEXT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS workshop_enrollments (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  student_id UUID NOT NULL REFERENCES students(id) ON DELETE CASCADE,
  workshop_id UUID NOT NULL REFERENCES workshops(id) ON DELETE CASCADE,
  enrolled_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (student_id, workshop_id)
);

CREATE TABLE IF NOT EXISTS campus_locations (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  campus TEXT NOT NULL DEFAULT 'CUCEI',
  name TEXT NOT NULL,
  building_code TEXT NOT NULL,
  category TEXT NOT NULL CHECK (category IN ('building', 'coordination', 'laboratory', 'library', 'auditorium', 'service')),
  description TEXT NOT NULL,
  floor TEXT,
  coordinates JSONB,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS career_coordinations (
  location_id UUID PRIMARY KEY REFERENCES campus_locations(id) ON DELETE CASCADE,
  career TEXT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

ALTER TABLE campus_locations ADD COLUMN IF NOT EXISTS campus TEXT NOT NULL DEFAULT 'CUCEI';
ALTER TABLE campus_locations DROP COLUMN IF EXISTS career;

-- Helpful indexes for common queries
CREATE INDEX IF NOT EXISTS idx_students_student_code ON students(student_code);
CREATE INDEX IF NOT EXISTS idx_sections_cycle ON sections(cycle);
CREATE INDEX IF NOT EXISTS idx_sections_subject_id ON sections(subject_id);
CREATE INDEX IF NOT EXISTS idx_enrollments_student_id ON enrollments(student_id);
CREATE INDEX IF NOT EXISTS idx_grade_records_student_id ON grade_records(student_id);
CREATE INDEX IF NOT EXISTS idx_reviews_professor_id ON reviews(professor_id);
CREATE INDEX IF NOT EXISTS idx_debts_student_status ON debts(student_id, status);
CREATE INDEX IF NOT EXISTS idx_campus_locations_campus ON campus_locations(campus);
CREATE INDEX IF NOT EXISTS idx_workshop_enrollments_student_id ON workshop_enrollments(student_id);
CREATE INDEX IF NOT EXISTS idx_workshop_enrollments_workshop_id ON workshop_enrollments(workshop_id);

-- -----------------------------------------------------------------------------
-- 2. Atomic Enrollment RPC Function
-- -----------------------------------------------------------------------------

CREATE OR REPLACE FUNCTION enroll_student_in_section(
  p_student_id UUID,
  p_section_id UUID
)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_student_status TEXT;
  v_subject_id UUID;
  v_cycle TEXT;
  v_available_seats INTEGER;
  v_enrollment_id UUID;
  v_grade_record_id UUID;
BEGIN
  -- 1. Validate student exists and is active
  SELECT status
  INTO v_student_status
  FROM students
  WHERE id = p_student_id;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'Student not found (%).', p_student_id;
  END IF;

  IF v_student_status <> 'active' THEN
    RAISE EXCEPTION 'Student is not active (status: %).', v_student_status;
  END IF;

  -- 2. Lock target section and validate seat availability
  SELECT subject_id, cycle, available_seats
  INTO v_subject_id, v_cycle, v_available_seats
  FROM sections
  WHERE id = p_section_id
  FOR UPDATE;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'Section not found (%).', p_section_id;
  END IF;

  IF v_available_seats <= 0 THEN
    RAISE EXCEPTION 'No available seats remaining in section (%).', p_section_id;
  END IF;

  -- 3. Validate student is not already enrolled in the same subject during this cycle
  IF EXISTS (
    SELECT 1
    FROM enrollments e
    JOIN sections s ON s.id = e.section_id
    WHERE e.student_id = p_student_id
      AND s.subject_id = v_subject_id
      AND s.cycle = v_cycle
      AND e.status = 'enrolled'
  ) THEN
    RAISE EXCEPTION 'Student is already enrolled in another section of this subject for cycle %.', v_cycle;
  END IF;

  -- 4. Insert enrollment record
  INSERT INTO enrollments (student_id, section_id, status, enrolled_at)
  VALUES (p_student_id, p_section_id, 'enrolled', NOW())
  RETURNING id INTO v_enrollment_id;

  -- 5. Create initial grade_records row with score = NULL
  INSERT INTO grade_records (student_id, enrollment_id, score, passed, grade_type)
  VALUES (p_student_id, v_enrollment_id, NULL, NULL, 'ordinary')
  RETURNING id INTO v_grade_record_id;

  -- 6. Decrement available seats by 1
  UPDATE sections
  SET available_seats = available_seats - 1
  WHERE id = p_section_id;

  RETURN jsonb_build_object(
    'enrollment_id', v_enrollment_id,
    'grade_record_id', v_grade_record_id,
    'student_id', p_student_id,
    'section_id', p_section_id,
    'cycle', v_cycle,
    'status', 'enrolled'
  );
END;
$$;

-- -----------------------------------------------------------------------------
-- 2b. Atomic Workshop Enrollment & Drop RPC Functions
-- -----------------------------------------------------------------------------

CREATE OR REPLACE FUNCTION enroll_student_in_workshop(
  p_student_id UUID,
  p_workshop_id UUID
)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_student_status TEXT;
  v_available_seats INTEGER;
  v_enrollment_id UUID;
  v_enrolled_at TIMESTAMPTZ;
BEGIN
  -- 1. Validate student exists and is active
  SELECT status
  INTO v_student_status
  FROM students
  WHERE id = p_student_id;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'Student not found (%).', p_student_id;
  END IF;

  IF v_student_status <> 'active' THEN
    RAISE EXCEPTION 'Student is not active (status: %).', v_student_status;
  END IF;

  -- 2. Lock target workshop and validate seat availability
  SELECT available_seats
  INTO v_available_seats
  FROM workshops
  WHERE id = p_workshop_id
  FOR UPDATE;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'Workshop not found (%).', p_workshop_id;
  END IF;

  IF v_available_seats <= 0 THEN
    RAISE EXCEPTION 'No available seats remaining in workshop (%).', p_workshop_id;
  END IF;

  -- 3. Validate student is not already enrolled in this workshop
  IF EXISTS (
    SELECT 1
    FROM workshop_enrollments
    WHERE student_id = p_student_id
      AND workshop_id = p_workshop_id
  ) THEN
    RAISE EXCEPTION 'Student is already enrolled in this workshop.';
  END IF;

  -- 4. Insert workshop enrollment record
  INSERT INTO workshop_enrollments (student_id, workshop_id, enrolled_at)
  VALUES (p_student_id, p_workshop_id, NOW())
  RETURNING id, enrolled_at INTO v_enrollment_id, v_enrolled_at;

  -- 5. Decrement available seats by 1
  UPDATE workshops
  SET available_seats = available_seats - 1
  WHERE id = p_workshop_id
  RETURNING available_seats INTO v_available_seats;

  RETURN jsonb_build_object(
    'enrollment_id', v_enrollment_id,
    'student_id', p_student_id,
    'workshop_id', p_workshop_id,
    'enrolled_at', v_enrolled_at,
    'available_seats', v_available_seats
  );
END;
$$;

CREATE OR REPLACE FUNCTION drop_student_workshop(
  p_student_id UUID,
  p_workshop_id UUID
)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_available_seats INTEGER;
  v_total_seats INTEGER;
  v_dropped_id UUID;
BEGIN
  -- 1. Lock target workshop row first to avoid race conditions
  SELECT available_seats, total_seats
  INTO v_available_seats, v_total_seats
  FROM workshops
  WHERE id = p_workshop_id
  FOR UPDATE;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'Workshop not found (%).', p_workshop_id;
  END IF;

  -- 2. Delete enrollment row
  DELETE FROM workshop_enrollments
  WHERE student_id = p_student_id
    AND workshop_id = p_workshop_id
  RETURNING id INTO v_dropped_id;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'Workshop enrollment not found.';
  END IF;

  -- 3. Restore +1 available seat capped at total_seats
  UPDATE workshops
  SET available_seats = LEAST(v_total_seats, v_available_seats + 1)
  WHERE id = p_workshop_id
  RETURNING available_seats INTO v_available_seats;

  RETURN jsonb_build_object(
    'dropped_enrollment_id', v_dropped_id,
    'student_id', p_student_id,
    'workshop_id', p_workshop_id,
    'available_seats', v_available_seats
  );
END;
$$;

-- Ensure RLS does not block client queries while custom student-code auth is used
ALTER TABLE students DISABLE ROW LEVEL SECURITY;
ALTER TABLE professors DISABLE ROW LEVEL SECURITY;
ALTER TABLE subjects DISABLE ROW LEVEL SECURITY;
ALTER TABLE sections DISABLE ROW LEVEL SECURITY;
ALTER TABLE enrollments DISABLE ROW LEVEL SECURITY;
ALTER TABLE grade_records DISABLE ROW LEVEL SECURITY;
ALTER TABLE reviews DISABLE ROW LEVEL SECURITY;
ALTER TABLE debts DISABLE ROW LEVEL SECURITY;
ALTER TABLE workshops DISABLE ROW LEVEL SECURITY;
ALTER TABLE workshop_enrollments DISABLE ROW LEVEL SECURITY;
ALTER TABLE campus_locations DISABLE ROW LEVEL SECURITY;
ALTER TABLE career_coordinations DISABLE ROW LEVEL SECURITY;

GRANT USAGE ON SCHEMA public TO anon, authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON ALL TABLES IN SCHEMA public TO anon, authenticated;
GRANT EXECUTE ON FUNCTION enroll_student_in_section(UUID, UUID) TO anon, authenticated;
GRANT EXECUTE ON FUNCTION enroll_student_in_workshop(UUID, UUID) TO anon, authenticated;
GRANT EXECUTE ON FUNCTION drop_student_workshop(UUID, UUID) TO anon, authenticated;

-- -----------------------------------------------------------------------------
-- 3. Seed Data (exact replica of src/data/mockData.ts)
-- -----------------------------------------------------------------------------

-- Students
INSERT INTO students (
  id, student_code, password, full_name, email, career, campus,
  semester, gpa, credits_earned, total_credits, status
) VALUES (
  '10000000-0000-4000-8000-000002275337',
  '2275337',
  '123456',
  'SAUL EDUARDO QUEVEDO PEREZ',
  'saul.quevedo@alumnos.udg.mx',
  'INFORMATICA',
  'CUCEI',
  7,
  92.30,
  256,
  344,
  'active'
)
ON CONFLICT (id) DO NOTHING;

-- Professors
INSERT INTO professors (
  id, full_name, department, email, average_rating, total_reviews, subjects_taught
) VALUES
  (
    '20000000-0000-4000-8000-000000000001',
    'Mtro. Zeus Cobián',
    'Ciencias Computacionales',
    'zeus.cobian@academicos.udg.mx',
    4.90,
    42,
    ARRAY['I7042', 'CB224']
  ),
  (
    '20000000-0000-4000-8000-000000000002',
    'Dra. Mariana Castellanos Vega',
    'Ciencias Computacionales',
    'mariana.castellanos@academicos.udg.mx',
    4.70,
    35,
    ARRAY['V0724', 'V0738']
  ),
  (
    '20000000-0000-4000-8000-000000000003',
    'Mtro. Alejandro Navarro Ríos',
    'Innovación Tecnológica',
    'alejandro.navarro@academicos.udg.mx',
    4.50,
    29,
    ARRAY['V0734', 'V0727']
  ),
  (
    '20000000-0000-4000-8000-000000000004',
    'Ing. Valeria Mendoza Solís',
    'Ciencias Computacionales',
    'valeria.mendoza@academicos.udg.mx',
    4.80,
    31,
    ARRAY['V0720', 'V0731']
  ),
  (
    '20000000-0000-4000-8000-000000000005',
    'Dr. Héctor Ramírez Lozano',
    'Electrónica y Redes',
    'hector.ramirez@academicos.udg.mx',
    4.30,
    24,
    ARRAY['V0733', 'V0729']
  ),
  (
    '20000000-0000-4000-8000-000000000006',
    'Dra. Laura Patricia Gómez Ibarra',
    'Inteligencia Artificial',
    'laura.gomez@academicos.udg.mx',
    4.60,
    27,
    ARRAY['V0726', 'V0728', 'IL361']
  ),
  (
    '20000000-0000-4000-8000-000000000007',
    'Mtro. Ricardo Morales Delgado',
    'Ciencias Computacionales',
    'ricardo.morales@academicos.udg.mx',
    4.20,
    19,
    ARRAY['V0732', 'V0723', 'I5289']
  ),
  (
    '20000000-0000-4000-8000-000000000008',
    'Dra. Sofía Elena Vázquez Ortiz',
    'Matemáticas Aplicadas',
    'sofia.vazquez@academicos.udg.mx',
    4.40,
    22,
    ARRAY['CU208', 'V0729']
  )
ON CONFLICT (id) DO NOTHING;

-- Subjects
INSERT INTO subjects (
  id, code, name, credits, department, semester_suggested
) VALUES
  ('30000000-0000-4000-8000-000000000001', 'I7042', 'Desarrollo de Aplicaciones Web en la Nube y Móviles', 8, 'Ciencias Computacionales', 7),
  ('30000000-0000-4000-8000-000000000002', 'V0724', 'Administración de Base de Datos', 8, 'Ciencias Computacionales', 7),
  ('30000000-0000-4000-8000-000000000003', 'V0734', 'Seminario de Integración y Desarrollo', 8, 'Innovación Tecnológica', 7),
  ('30000000-0000-4000-8000-000000000004', 'V0720', 'Laboratorio Abierto de Diseño e Implementación', 7, 'Ciencias Computacionales', 7),
  ('30000000-0000-4000-8000-000000000005', 'V0733', 'Seguridad en Redes y Sistemas Distribuidos', 8, 'Electrónica y Redes', 7),
  ('30000000-0000-4000-8000-000000000006', 'V0729', 'Análisis y Visualización de la Información', 8, 'Matemáticas Aplicadas', 8),
  ('30000000-0000-4000-8000-000000000007', 'V0726', 'Sistemas Inteligentes', 8, 'Inteligencia Artificial', 8),
  ('30000000-0000-4000-8000-000000000008', 'V0728', 'Tecnologías de Inteligencia Artificial', 8, 'Inteligencia Artificial', 9),
  ('30000000-0000-4000-8000-000000000009', 'V0727', 'Control de Proyectos de Software', 8, 'Innovación Tecnológica', 9),
  ('30000000-0000-4000-8000-000000000010', 'V0732', 'Calidad en el Desarrollo de Software', 8, 'Ciencias Computacionales', 6),
  ('30000000-0000-4000-8000-000000000011', 'V0738', 'Bases de Datos', 8, 'Ciencias Computacionales', 6),
  ('30000000-0000-4000-8000-000000000012', 'V0723', 'Algoritmos y Estructuras Avanzadas', 8, 'Ciencias Computacionales', 6),
  ('30000000-0000-4000-8000-000000000013', 'CB224', 'Ingeniería de Software', 8, 'Ciencias Computacionales', 5),
  ('30000000-0000-4000-8000-000000000014', 'CU208', 'Minería de Datos', 8, 'Matemáticas Aplicadas', 5),
  ('30000000-0000-4000-8000-000000000015', 'IL361', 'Fundamentos de Inteligencia Artificial', 8, 'Inteligencia Artificial', 5),
  ('30000000-0000-4000-8000-000000000016', 'V0731', 'Estructura de Datos', 10, 'Ciencias Computacionales', 4)
ON CONFLICT (id) DO NOTHING;

-- Sections (Current 2026-B + Past Cycles 2026-A, 2025-B, 2025-A)
INSERT INTO sections (
  id, nrc, section_code, subject_id, professor_id, cycle, schedule, classroom, available_seats, total_seats
) VALUES
  -- Current Cycle 2026-B (Enrolled by student)
  (
    '40000000-0000-4000-8000-000000000001',
    '19482',
    'D01',
    '30000000-0000-4000-8000-000000000001',
    '20000000-0000-4000-8000-000000000001',
    '2026-B',
    '[{"day":"Monday","startTime":"07:00","endTime":"09:00"},{"day":"Wednesday","startTime":"07:00","endTime":"09:00"}]'::jsonb,
    'Módulo X-04',
    4,
    35
  ),
  (
    '40000000-0000-4000-8000-000000000002',
    '18321',
    'D02',
    '30000000-0000-4000-8000-000000000002',
    '20000000-0000-4000-8000-000000000002',
    '2026-B',
    '[{"day":"Monday","startTime":"09:00","endTime":"11:00"},{"day":"Thursday","startTime":"09:00","endTime":"11:00"}]'::jsonb,
    'Módulo O-203',
    7,
    32
  ),
  (
    '40000000-0000-4000-8000-000000000003',
    '18765',
    'D01',
    '30000000-0000-4000-8000-000000000003',
    '20000000-0000-4000-8000-000000000003',
    '2026-B',
    '[{"day":"Monday","startTime":"11:00","endTime":"13:00"},{"day":"Friday","startTime":"11:00","endTime":"13:00"}]'::jsonb,
    'Módulo S-102',
    2,
    28
  ),
  (
    '40000000-0000-4000-8000-000000000004',
    '19110',
    'D03',
    '30000000-0000-4000-8000-000000000004',
    '20000000-0000-4000-8000-000000000004',
    '2026-B',
    '[{"day":"Monday","startTime":"13:00","endTime":"15:00"},{"day":"Tuesday","startTime":"13:00","endTime":"15:00"}]'::jsonb,
    'Lab. Cómputo L-1',
    5,
    25
  ),
  (
    '40000000-0000-4000-8000-000000000005',
    '19504',
    'D01',
    '30000000-0000-4000-8000-000000000005',
    '20000000-0000-4000-8000-000000000005',
    '2026-B',
    '[{"day":"Monday","startTime":"15:00","endTime":"17:00"},{"day":"Wednesday","startTime":"15:00","endTime":"17:00"}]'::jsonb,
    'Módulo V-108',
    9,
    30
  ),
  -- Additional 2026-B Academic Offer
  (
    '40000000-0000-4000-8000-000000000006',
    '19612',
    'D01',
    '30000000-0000-4000-8000-000000000006',
    '20000000-0000-4000-8000-000000000008',
    '2026-B',
    '[{"day":"Tuesday","startTime":"09:00","endTime":"11:00"},{"day":"Thursday","startTime":"09:00","endTime":"11:00"}]'::jsonb,
    'Módulo Z-201',
    11,
    32
  ),
  (
    '40000000-0000-4000-8000-000000000007',
    '19688',
    'D02',
    '30000000-0000-4000-8000-000000000007',
    '20000000-0000-4000-8000-000000000006',
    '2026-B',
    '[{"day":"Tuesday","startTime":"11:00","endTime":"13:00"},{"day":"Thursday","startTime":"11:00","endTime":"13:00"}]'::jsonb,
    'Módulo X-12',
    6,
    30
  ),
  (
    '40000000-0000-4000-8000-000000000008',
    '19705',
    'D01',
    '30000000-0000-4000-8000-000000000008',
    '20000000-0000-4000-8000-000000000006',
    '2026-B',
    '[{"day":"Wednesday","startTime":"11:00","endTime":"13:00"},{"day":"Friday","startTime":"09:00","endTime":"11:00"}]'::jsonb,
    'Módulo X-08',
    0,
    28
  ),
  (
    '40000000-0000-4000-8000-000000000009',
    '19840',
    'D01',
    '30000000-0000-4000-8000-000000000009',
    '20000000-0000-4000-8000-000000000003',
    '2026-B',
    '[{"day":"Tuesday","startTime":"17:00","endTime":"19:00"},{"day":"Thursday","startTime":"17:00","endTime":"19:00"}]'::jsonb,
    'Módulo Q-105',
    14,
    35
  ),
  (
    '40000000-0000-4000-8000-000000000010',
    '19483',
    'D02',
    '30000000-0000-4000-8000-000000000001',
    '20000000-0000-4000-8000-000000000001',
    '2026-B',
    '[{"day":"Tuesday","startTime":"15:00","endTime":"17:00"},{"day":"Thursday","startTime":"15:00","endTime":"17:00"}]'::jsonb,
    'Módulo X-04',
    8,
    35
  ),
  (
    '40000000-0000-4000-8000-000000000011',
    '18329',
    'D04',
    '30000000-0000-4000-8000-000000000002',
    '20000000-0000-4000-8000-000000000007',
    '2026-B',
    '[{"day":"Wednesday","startTime":"17:00","endTime":"19:00"},{"day":"Saturday","startTime":"09:00","endTime":"11:00"}]'::jsonb,
    'Módulo O-104',
    15,
    32
  ),
  -- Past Cycle 2026-A (Completed)
  (
    '40000000-0000-4000-8000-000000000012',
    '15210',
    'D01',
    '30000000-0000-4000-8000-000000000010',
    '20000000-0000-4000-8000-000000000007',
    '2026-A',
    '[{"day":"Monday","startTime":"09:00","endTime":"11:00"},{"day":"Wednesday","startTime":"09:00","endTime":"11:00"}]'::jsonb,
    'Módulo S-204',
    0,
    30
  ),
  (
    '40000000-0000-4000-8000-000000000013',
    '15344',
    'D02',
    '30000000-0000-4000-8000-000000000011',
    '20000000-0000-4000-8000-000000000002',
    '2026-A',
    '[{"day":"Tuesday","startTime":"07:00","endTime":"09:00"},{"day":"Thursday","startTime":"07:00","endTime":"09:00"}]'::jsonb,
    'Módulo O-201',
    0,
    32
  ),
  (
    '40000000-0000-4000-8000-000000000014',
    '15490',
    'D01',
    '30000000-0000-4000-8000-000000000012',
    '20000000-0000-4000-8000-000000000007',
    '2026-A',
    '[{"day":"Monday","startTime":"13:00","endTime":"15:00"},{"day":"Friday","startTime":"13:00","endTime":"15:00"}]'::jsonb,
    'Módulo X-06',
    0,
    30
  ),
  -- Past Cycle 2025-B (Completed)
  (
    '40000000-0000-4000-8000-000000000015',
    '12104',
    'D01',
    '30000000-0000-4000-8000-000000000013',
    '20000000-0000-4000-8000-000000000001',
    '2025-B',
    '[{"day":"Tuesday","startTime":"11:00","endTime":"13:00"},{"day":"Thursday","startTime":"11:00","endTime":"13:00"}]'::jsonb,
    'Módulo X-01',
    0,
    35
  ),
  (
    '40000000-0000-4000-8000-000000000016',
    '12340',
    'D02',
    '30000000-0000-4000-8000-000000000014',
    '20000000-0000-4000-8000-000000000008',
    '2025-B',
    '[{"day":"Monday","startTime":"11:00","endTime":"13:00"},{"day":"Wednesday","startTime":"11:00","endTime":"13:00"}]'::jsonb,
    'Módulo Z-103',
    0,
    30
  ),
  (
    '40000000-0000-4000-8000-000000000017',
    '12508',
    'D01',
    '30000000-0000-4000-8000-000000000015',
    '20000000-0000-4000-8000-000000000006',
    '2025-B',
    '[{"day":"Wednesday","startTime":"15:00","endTime":"17:00"},{"day":"Friday","startTime":"15:00","endTime":"17:00"}]'::jsonb,
    'Módulo X-09',
    0,
    28
  ),
  -- Past Cycle 2025-A (Completed)
  (
    '40000000-0000-4000-8000-000000000018',
    '10442',
    'D01',
    '30000000-0000-4000-8000-000000000016',
    '20000000-0000-4000-8000-000000000004',
    '2025-A',
    '[{"day":"Monday","startTime":"07:00","endTime":"09:00"},{"day":"Wednesday","startTime":"07:00","endTime":"09:00"},{"day":"Friday","startTime":"07:00","endTime":"09:00"}]'::jsonb,
    'Lab. Cómputo L-2',
    0,
    30
  )
ON CONFLICT (id) DO NOTHING;

-- Enrollments
INSERT INTO enrollments (
  id, student_id, section_id, status, enrolled_at
) VALUES
  -- Current 2026-B
  ('50000000-0000-4000-8000-000000000001', '10000000-0000-4000-8000-000002275337', '40000000-0000-4000-8000-000000000001', 'enrolled', '2026-08-05T09:15:00Z'),
  ('50000000-0000-4000-8000-000000000002', '10000000-0000-4000-8000-000002275337', '40000000-0000-4000-8000-000000000002', 'enrolled', '2026-08-05T09:16:00Z'),
  ('50000000-0000-4000-8000-000000000003', '10000000-0000-4000-8000-000002275337', '40000000-0000-4000-8000-000000000003', 'enrolled', '2026-08-05T09:17:00Z'),
  ('50000000-0000-4000-8000-000000000004', '10000000-0000-4000-8000-000002275337', '40000000-0000-4000-8000-000000000004', 'enrolled', '2026-08-05T09:18:00Z'),
  ('50000000-0000-4000-8000-000000000005', '10000000-0000-4000-8000-000002275337', '40000000-0000-4000-8000-000000000005', 'enrolled', '2026-08-05T09:20:00Z'),
  -- Past 2026-A
  ('50000000-0000-4000-8000-000000000006', '10000000-0000-4000-8000-000002275337', '40000000-0000-4000-8000-000000000012', 'completed', '2026-01-12T10:00:00Z'),
  ('50000000-0000-4000-8000-000000000007', '10000000-0000-4000-8000-000002275337', '40000000-0000-4000-8000-000000000013', 'completed', '2026-01-12T10:05:00Z'),
  ('50000000-0000-4000-8000-000000000008', '10000000-0000-4000-8000-000002275337', '40000000-0000-4000-8000-000000000014', 'completed', '2026-01-12T10:08:00Z'),
  -- Past 2025-B & 2025-A
  ('50000000-0000-4000-8000-000000000009', '10000000-0000-4000-8000-000002275337', '40000000-0000-4000-8000-000000000015', 'completed', '2025-08-08T08:30:00Z'),
  ('50000000-0000-4000-8000-000000000010', '10000000-0000-4000-8000-000002275337', '40000000-0000-4000-8000-000000000016', 'completed', '2025-08-08T08:35:00Z'),
  ('50000000-0000-4000-8000-000000000011', '10000000-0000-4000-8000-000002275337', '40000000-0000-4000-8000-000000000017', 'completed', '2025-08-08T08:40:00Z'),
  ('50000000-0000-4000-8000-000000000012', '10000000-0000-4000-8000-000002275337', '40000000-0000-4000-8000-000000000018', 'completed', '2025-01-14T11:00:00Z')
ON CONFLICT (id) DO NOTHING;

-- Grade Records
INSERT INTO grade_records (
  id, student_id, enrollment_id, score, passed, grade_type
) VALUES
  -- In-progress courses (2026-B)
  ('60000000-0000-4000-8000-000000000001', '10000000-0000-4000-8000-000002275337', '50000000-0000-4000-8000-000000000001', NULL, NULL, 'ordinary'),
  ('60000000-0000-4000-8000-000000000002', '10000000-0000-4000-8000-000002275337', '50000000-0000-4000-8000-000000000002', NULL, NULL, 'ordinary'),
  ('60000000-0000-4000-8000-000000000003', '10000000-0000-4000-8000-000002275337', '50000000-0000-4000-8000-000000000003', NULL, NULL, 'ordinary'),
  ('60000000-0000-4000-8000-000000000004', '10000000-0000-4000-8000-000002275337', '50000000-0000-4000-8000-000000000004', NULL, NULL, 'ordinary'),
  ('60000000-0000-4000-8000-000000000005', '10000000-0000-4000-8000-000002275337', '50000000-0000-4000-8000-000000000005', NULL, NULL, 'ordinary'),
  -- Past cycles with grades
  ('60000000-0000-4000-8000-000000000006', '10000000-0000-4000-8000-000002275337', '50000000-0000-4000-8000-000000000006', 89, TRUE, 'ordinary'),
  ('60000000-0000-4000-8000-000000000007', '10000000-0000-4000-8000-000002275337', '50000000-0000-4000-8000-000000000007', 95, TRUE, 'ordinary'),
  ('60000000-0000-4000-8000-000000000008', '10000000-0000-4000-8000-000002275337', '50000000-0000-4000-8000-000000000008', 91, TRUE, 'ordinary'),
  ('60000000-0000-4000-8000-000000000009', '10000000-0000-4000-8000-000002275337', '50000000-0000-4000-8000-000000000009', 97, TRUE, 'ordinary'),
  ('60000000-0000-4000-8000-000000000010', '10000000-0000-4000-8000-000002275337', '50000000-0000-4000-8000-000000000010', 88, TRUE, 'ordinary'),
  ('60000000-0000-4000-8000-000000000011', '10000000-0000-4000-8000-000002275337', '50000000-0000-4000-8000-000000000011', 92, TRUE, 'ordinary'),
  ('60000000-0000-4000-8000-000000000012', '10000000-0000-4000-8000-000002275337', '50000000-0000-4000-8000-000000000012', 94, TRUE, 'ordinary')
ON CONFLICT (id) DO NOTHING;

-- Reviews
INSERT INTO reviews (
  id, professor_id, student_id, subject_code, rating, difficulty, comment, would_take_again, created_at
) VALUES
  (
    '70000000-0000-4000-8000-000000000001',
    '20000000-0000-4000-8000-000000000001',
    '10000000-0000-4000-8000-000002275337',
    'CB224',
    5,
    3,
    'Excelente dominio de arquitectura web y nube. Explica con proyectos reales y da retroalimentación muy clara.',
    TRUE,
    '2026-05-18'
  ),
  (
    '70000000-0000-4000-8000-000000000002',
    '20000000-0000-4000-8000-000000000001',
    '10000000-0000-4000-8000-000002198441',
    'I7042',
    5,
    3,
    'Muy recomendado para aprender despliegue en la nube y buenas prácticas de desarrollo moderno.',
    TRUE,
    '2026-09-10'
  ),
  (
    '70000000-0000-4000-8000-000000000003',
    '20000000-0000-4000-8000-000000000002',
    '10000000-0000-4000-8000-000002275337',
    'V0738',
    5,
    4,
    'Exigente con la normalización y consultas SQL, pero aprendes muchísimo para la industria.',
    TRUE,
    '2026-05-20'
  ),
  (
    '70000000-0000-4000-8000-000000000004',
    '20000000-0000-4000-8000-000000000003',
    '10000000-0000-4000-8000-000002201432',
    'V0734',
    4,
    3,
    'Ayuda mucho a aterrizar el proyecto modular desde cero y mantiene un ritmo ordenado cada semana.',
    TRUE,
    '2026-06-04'
  ),
  (
    '70000000-0000-4000-8000-000000000005',
    '20000000-0000-4000-8000-000000000004',
    '10000000-0000-4000-8000-000002275337',
    'V0731',
    5,
    4,
    'Sus prácticas de laboratorio te preparan súper bien. Siempre responde dudas con paciencia.',
    TRUE,
    '2025-05-28'
  ),
  (
    '70000000-0000-4000-8000-000000000006',
    '20000000-0000-4000-8000-000000000005',
    '10000000-0000-4000-8000-000002239812',
    'V0733',
    4,
    4,
    'Laboratorios interesantes de firewalls y redes. Conviene repasar subredes antes de entrar.',
    TRUE,
    '2026-05-12'
  ),
  (
    '70000000-0000-4000-8000-000000000007',
    '20000000-0000-4000-8000-000000000006',
    '10000000-0000-4000-8000-000002275337',
    'IL361',
    5,
    4,
    'Apasionada por la IA. Los proyectos en Python son retadores y muy bien estructurados.',
    TRUE,
    '2025-12-02'
  ),
  (
    '70000000-0000-4000-8000-000000000008',
    '20000000-0000-4000-8000-000000000007',
    '10000000-0000-4000-8000-000002275337',
    'V0732',
    4,
    3,
    'Buen profesor para pruebas automatizadas y métricas de calidad. Evalúa con entregas continuas.',
    TRUE,
    '2026-05-19'
  ),
  (
    '70000000-0000-4000-8000-000000000009',
    '20000000-0000-4000-8000-000000000008',
    '10000000-0000-4000-8000-000002275337',
    'CU208',
    4,
    4,
    'Explica muy bien la parte estadística detrás de los algoritmos de minería.',
    TRUE,
    '2025-11-29'
  )
ON CONFLICT (id) DO NOTHING;

-- Debts
INSERT INTO debts (
  id, student_id, concept, category, amount, currency, due_date, status, reference_code
) VALUES
  (
    '80000000-0000-4000-8000-000000000001',
    '10000000-0000-4000-8000-000002275337',
    'Orden de pago — Aportación semestral y mantenimiento de laboratorios (2026-B)',
    'tuition',
    450.00,
    'MXN',
    '2026-12-15',
    'pending',
    'CUCEI-2026B-882104'
  ),
  (
    '80000000-0000-4000-8000-000000000002',
    '10000000-0000-4000-8000-000002275337',
    'Reposición de credencial inteligente universitaria',
    'administrative',
    180.00,
    'MXN',
    '2026-12-10',
    'pending',
    'ADM-2026B-331920'
  ),
  (
    '80000000-0000-4000-8000-000000000003',
    '10000000-0000-4000-8000-000002275337',
    'Adeudo acumulado — Multa de biblioteca (Sistemas Distribuidos, 2026-A)',
    'library',
    120.00,
    'MXN',
    '2026-06-30',
    'overdue',
    'BIB-2026A-109442'
  ),
  (
    '80000000-0000-4000-8000-000000000004',
    '10000000-0000-4000-8000-000002275337',
    'Adeudo acumulado — Material de laboratorio de redes (2025-B)',
    'laboratory',
    260.00,
    'MXN',
    '2025-12-12',
    'overdue',
    'LAB-2025B-774120'
  ),
  (
    '80000000-0000-4000-8000-000000000005',
    '10000000-0000-4000-8000-000002275337',
    'Inscripción ciclo 2026-A (Liquidado)',
    'tuition',
    420.00,
    'MXN',
    '2026-02-10',
    'paid',
    'CUCEI-2026A-004912'
  )
ON CONFLICT (id) DO NOTHING;

-- Workshops
INSERT INTO workshops (
  id, title, category, instructor, schedule, location, available_seats, total_seats, credits_value, description
) VALUES
  (
    '90000000-0000-4000-8000-000000000001',
    'Club de Programación Competitiva y Algoritmia',
    'technology',
    'Mtro. Ricardo Morales Delgado',
    'Viernes 15:00 - 17:00',
    'Lab. Cómputo L-3 (Módulo X)',
    8,
    25,
    2,
    'Resolución de problemas tipo ICPC, grafos, programación dinámica y preparación para concursos nacionales.'
  ),
  (
    '90000000-0000-4000-8000-000000000002',
    'Desarrollo de Apps Móviles con React Native y Cloud',
    'technology',
    'Mtro. Zeus Cobián',
    'Sábados 10:00 - 12:30',
    'CTA Sala Multimedia 2',
    5,
    30,
    2,
    'Taller práctico de integración móvil, autenticación moderna y despliegue continuo.'
  ),
  (
    '90000000-0000-4000-8000-000000000003',
    'Selección de Fútbol Tigres CUCEI',
    'sports',
    'Coach Fernando Chávez',
    'Martes y Jueves 17:00 - 19:00',
    'Campo Deportivo CUCEI',
    6,
    22,
    1,
    'Entrenamiento físico, técnica de balón y participación en torneos intercentros UdeG.'
  ),
  (
    '90000000-0000-4000-8000-000000000004',
    'Redacción Técnica y Comunicación para Proyectos Modulares',
    'academic',
    'Dra. Sofía Elena Vázquez Ortiz',
    'Miércoles 13:00 - 14:30',
    'Auditorio Matute Remus — Sala B',
    14,
    30,
    1,
    'Estructura de reportes IEEE, documentación de arquitectura y presentaciones efectivas.'
  ),
  (
    '90000000-0000-4000-8000-000000000005',
    'Fotografía Digital y Diseño Creativo Universitario',
    'culture',
    'Lic. Andrea Campos Ruelas',
    'Viernes 11:00 - 13:00',
    'Módulo B — Taller Cultural',
    10,
    20,
    1,
    'Composición visual, iluminación y edición fotográfica para proyectos y eventos del campus.'
  ),
  (
    '90000000-0000-4000-8000-000000000006',
    'Ajedrez Estratégico y Pensamiento Lógico',
    'sports',
    'Mtro. Carlos Eduardo Torres',
    'Lunes y Miércoles 17:00 - 18:30',
    'Biblioteca Central CUCEI — Planta Alta',
    12,
    24,
    1,
    'Aperturas clásicas, táctica en medio juego y torneos internos semestrales.'
  )
ON CONFLICT (id) DO NOTHING;

-- Campus Locations
INSERT INTO campus_locations (
  id, campus, name, building_code, category, floor, description, coordinates
) VALUES
  (
    'a0000000-0000-4000-8000-000000000001',
    'CUCEI',
    'Coordinación de Carrera — Ingeniería Informática',
    'Módulo X',
    'coordination',
    'Planta Baja',
    'Atención a trayectorias académicas, validación de créditos, proyectos modulares y trámites de licenciatura.',
    '{"x":64,"y":38}'::jsonb
  ),
  (
    'a0000000-0000-4000-8000-000000000002',
    'CUCEI',
    'Control Escolar CUCEI',
    'Módulo A',
    'service',
    'Planta Baja',
    'Expedición de constancias, kárdex oficial, revalidaciones, credencialización y seguimiento de matrícula.',
    '{"x":24,"y":28}'::jsonb
  ),
  (
    'a0000000-0000-4000-8000-000000000003',
    'CUCEI',
    'Rectoría y Secretaría Académica',
    'Módulo A',
    'building',
    'Piso 2',
    'Dirección del Centro Universitario, atención institucional y gestión administrativa general.',
    '{"x":28,"y":22}'::jsonb
  ),
  (
    'a0000000-0000-4000-8000-000000000004',
    'CUCEI',
    'Unidad de Vinculación',
    'Módulo P',
    'service',
    'Planta Baja',
    'Convenios con empresas tecnológicas, bolsa de trabajo universitaria y seguimiento de prácticas profesionales.',
    '{"x":48,"y":66}'::jsonb
  ),
  (
    'a0000000-0000-4000-8000-000000000005',
    'CUCEI',
    'Centro de Tecnología para el Aprendizaje (CTA)',
    'Módulo W',
    'laboratory',
    'Plantas 1 y 2',
    'Salas de cómputo abiertas, soporte de red institucional, aulas multimedia y préstamo de equipo.',
    '{"x":74,"y":58}'::jsonb
  ),
  (
    'a0000000-0000-4000-8000-000000000006',
    'CUCEI',
    'Unidad de Servicio Social',
    'Módulo B',
    'service',
    'Planta Baja',
    'Registro de plazas de servicio social, entrega de reportes bimestrales y cartas de liberación.',
    '{"x":38,"y":44}'::jsonb
  ),
  (
    'a0000000-0000-4000-8000-000000000007',
    'CUCEI',
    'Auditorios (Antonio Alatorre y Matute Remus)',
    'Módulo E / Zona Central',
    'auditorium',
    'Planta Baja',
    'Espacios para congresos de tecnología, hackathones, conferencias magistrales y ceremonias académicas.',
    '{"x":52,"y":28}'::jsonb
  )
ON CONFLICT (id) DO NOTHING;

-- Career Coordinations (1:1 child table of campus_locations)
INSERT INTO career_coordinations (
  location_id, career
) VALUES
  ('a0000000-0000-4000-8000-000000000001', 'INFORMATICA')
ON CONFLICT (location_id) DO NOTHING;
