-- ================================================================
-- CAMPUS ERP: FACULTY ATTENDANCE MODULE SCHEMA (PostgreSQL / Supabase)
-- ================================================================

-- 1. Dynamic Server Configuration & Release Manifest
CREATE TABLE IF NOT EXISTS erp_app_config (
  key TEXT PRIMARY KEY,
  value JSONB NOT NULL,
  description TEXT,
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Seed configuration
INSERT INTO erp_app_config (key, value, description) VALUES
('attendance_rules', '{
  "lockout_hours": 24
}', 'Lockout edit window in hours'),
('app_release_info', '{
  "latest_version": "1.0.0",
  "min_required_version": "1.0.0",
  "is_critical": false
}', 'OTA update management manifest')
ON CONFLICT (key) DO NOTHING;

-- 2. Academic Departments
CREATE TABLE IF NOT EXISTS departments (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name TEXT NOT NULL,
  code TEXT NOT NULL UNIQUE,
  icon TEXT DEFAULT 'school-outline',
  color TEXT DEFAULT '#3B82F6',
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Seed initial departments
INSERT INTO departments (name, code, icon, color) VALUES
('Computer Science & Engineering', 'CSE', 'laptop-outline', '#3B82F6'),
('Information Technology', 'IT', 'globe-outline', '#8B5CF6'),
('Electronics & Communication', 'ECE', 'hardware-chip-outline', '#EC4899'),
('Mechanical Engineering', 'MECH', 'cog-outline', '#F59E0B')
ON CONFLICT (code) DO NOTHING;

-- 3. Classes (Class A, Class B across 1st to 4th year)
CREATE TABLE IF NOT EXISTS classes (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  department_id UUID REFERENCES departments(id) ON DELETE CASCADE,
  name TEXT NOT NULL,          -- e.g. 'Class A', 'Class B'
  year INT NOT NULL CHECK (year BETWEEN 1 AND 4), -- 1st to 4th Year
  academic_year TEXT NOT NULL DEFAULT '2026-2027',
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- 4. Students
CREATE TABLE IF NOT EXISTS students (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  class_id UUID REFERENCES classes(id) ON DELETE SET NULL,
  roll_no TEXT NOT NULL,
  prn_no TEXT,
  full_name TEXT NOT NULL,
  email TEXT,
  phone TEXT,
  parent_phone TEXT,
  avatar_url TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- 5. Attendance Sessions (One roll-call conducted for a class)
CREATE TABLE IF NOT EXISTS attendance_sessions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  faculty_id TEXT NOT NULL,
  class_id UUID REFERENCES classes(id) ON DELETE CASCADE,
  session_date DATE NOT NULL DEFAULT CURRENT_DATE,
  time_slot TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'completed',
  total_students INT NOT NULL DEFAULT 0,
  present_count INT NOT NULL DEFAULT 0,
  absent_count INT NOT NULL DEFAULT 0,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- 6. Individual Student Attendance Records (Pure Binary: 'P' or 'A')
CREATE TABLE IF NOT EXISTS attendance_records (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  session_id UUID REFERENCES attendance_sessions(id) ON DELETE CASCADE,
  student_id UUID REFERENCES students(id) ON DELETE CASCADE,
  status CHAR(1) NOT NULL CHECK (status IN ('P', 'A')),
  remarks TEXT,
  marked_at TIMESTAMPTZ DEFAULT NOW(),
  UNIQUE (session_id, student_id)
);

-- 7. Audit Trail Log (Tracks any change to marked attendance)
CREATE TABLE IF NOT EXISTS attendance_audit_logs (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  session_id UUID REFERENCES attendance_sessions(id) ON DELETE CASCADE,
  student_id UUID REFERENCES students(id) ON DELETE CASCADE,
  old_status CHAR(1),
  new_status CHAR(1),
  changed_by TEXT,
  reason TEXT,
  changed_at TIMESTAMPTZ DEFAULT NOW()
);

-- Indexes for fast queries
CREATE INDEX IF NOT EXISTS idx_records_session ON attendance_records(session_id);
CREATE INDEX IF NOT EXISTS idx_records_student ON attendance_records(student_id);
CREATE INDEX IF NOT EXISTS idx_sessions_class_date ON attendance_sessions(class_id, session_date);
CREATE INDEX IF NOT EXISTS idx_students_class ON students(class_id);

-- Enable Row Level Security (RLS)
ALTER TABLE erp_app_config ENABLE ROW LEVEL SECURITY;
ALTER TABLE departments ENABLE ROW LEVEL SECURITY;
ALTER TABLE classes ENABLE ROW LEVEL SECURITY;
ALTER TABLE students ENABLE ROW LEVEL SECURITY;
ALTER TABLE attendance_sessions ENABLE ROW LEVEL SECURITY;
ALTER TABLE attendance_records ENABLE ROW LEVEL SECURITY;
ALTER TABLE attendance_audit_logs ENABLE ROW LEVEL SECURITY;

-- Allow read access to authenticated/anon clients for academic tables
CREATE POLICY "Public read config" ON erp_app_config FOR SELECT USING (true);
CREATE POLICY "Public read departments" ON departments FOR SELECT USING (true);
CREATE POLICY "Public read classes" ON classes FOR SELECT USING (true);
CREATE POLICY "Public read students" ON students FOR SELECT USING (true);
CREATE POLICY "Public read sessions" ON attendance_sessions FOR SELECT USING (true);
CREATE POLICY "Public insert sessions" ON attendance_sessions FOR INSERT WITH CHECK (true);
CREATE POLICY "Public update sessions" ON attendance_sessions FOR UPDATE USING (true);
CREATE POLICY "Public read records" ON attendance_records FOR SELECT USING (true);
CREATE POLICY "Public insert records" ON attendance_records FOR INSERT WITH CHECK (true);
CREATE POLICY "Public update records" ON attendance_records FOR UPDATE USING (true);
