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
  code TEXT NOT NULL UNIQUE,          -- Abbreviation: e.g. 'CSE', 'IT'
  dept_code TEXT NOT NULL UNIQUE,     -- 3-digit numeric code from 12-digit Reg No: e.g. '104'
  icon TEXT DEFAULT 'school-outline',
  color TEXT DEFAULT '#3B82F6',
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Seed initial departments with their 3-digit registration codes
INSERT INTO departments (id, name, code, dept_code, icon, color) VALUES
('a0000000-0000-0000-0000-000000000001', 'Computer Science & Engineering', 'CSE', '104', 'laptop-outline', '#3B82F6'),
('a0000000-0000-0000-0000-000000000002', 'Information Technology', 'IT', '205', 'globe-outline', '#8B5CF6'),
('a0000000-0000-0000-0000-000000000003', 'Electronics & Communication', 'ECE', '106', 'hardware-chip-outline', '#EC4899'),
('a0000000-0000-0000-0000-000000000004', 'Electrical & Electronics', 'EEE', '105', 'flash-outline', '#EAB308'),
('a0000000-0000-0000-0000-000000000005', 'Artificial Intelligence & ML', 'AIML', '243', 'bulb-outline', '#06B6D4'),
('a0000000-0000-0000-0000-000000000006', 'Artificial Intelligence & DS', 'AIDS', '244', 'analytics-outline', '#14B8A6'),
('a0000000-0000-0000-0000-000000000007', 'Electronics & Instrumentation', 'E&I', '107', 'speedometer-outline', '#6366F1'),
('a0000000-0000-0000-0000-000000000008', 'Mechanical Engineering', 'MECH', '114', 'cog-outline', '#F59E0B'),
('a0000000-0000-0000-0000-000000000009', 'Civil Engineering', 'CIVIL', '103', 'construct-outline', '#10B981'),
('a0000000-0000-0000-0000-000000000010', 'Aeronautical Engineering', 'AERONAUTICAL', '101', 'airplane-outline', '#64748B')
ON CONFLICT (code) DO NOTHING;

-- 3. Faculties Table
CREATE TABLE IF NOT EXISTS faculties (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  employee_id TEXT NOT NULL UNIQUE,              -- e.g. 'EMP-20491'
  full_name TEXT NOT NULL,                      -- e.g. 'Dr. Rajesh Sharma'
  title TEXT NOT NULL DEFAULT 'Associate Professor', -- Designation
  department_id UUID REFERENCES departments(id) ON DELETE SET NULL,
  email TEXT NOT NULL UNIQUE,
  phone TEXT,
  avatar_url TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Seed initial demo faculty
INSERT INTO faculties (id, employee_id, full_name, title, department_id, email, phone, avatar_url) VALUES
(
  'f0000000-0000-0000-0000-000000000001',
  'EMP-20491',
  'Dr. Rajesh Sharma',
  'Associate Professor',
  'a0000000-0000-0000-0000-000000000001',
  'rajesh.sharma@university.edu',
  '+91 98765 43210',
  'https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&q=80&w=400'
)
ON CONFLICT (employee_id) DO NOTHING;

-- 4. Students (Organized by Department, Academic Year, and Section)
CREATE TABLE IF NOT EXISTS students (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  reg_no TEXT NOT NULL UNIQUE,                    -- Registration number (e.g. '22CS001')
  full_name TEXT NOT NULL,
  department_id UUID REFERENCES departments(id) ON DELETE CASCADE,
  year INT NOT NULL CHECK (year BETWEEN 1 AND 4), -- 1st, 2nd, 3rd, 4th Year
  section TEXT NOT NULL DEFAULT 'A',              -- 'A', 'B', 'C', etc.
  email TEXT,
  phone TEXT,
  parent_phone TEXT,
  address TEXT,
  avatar_url TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Seed initial demo students for Year 3 CSE Section A (2024 Batch)
INSERT INTO students (reg_no, full_name, department_id, year, section, phone, parent_phone, address, email) VALUES
('110824104001', 'Aarav Sharma', 'a0000000-0000-0000-0000-000000000001', 3, 'A', '+91 9812345671', '+91 9412345671', 'Plot 12, Anna Nagar West, Chennai - 600040', 'aarav.sharma@university.edu'),
('110824104010', 'DEEPAK S', 'a0000000-0000-0000-0000-000000000001', 3, 'A', '9342238936', '9360650541', '2, Samiyar Street, Gandhinagar, Avadi, Chennai -600054', 'deepak.s@university.edu'),
('110824104031', 'KARTHICK J', 'a0000000-0000-0000-0000-000000000001', 3, 'A', '+91 9812345672', '8610795811', 'No 24', 'karthick.j@university.edu')
ON CONFLICT (reg_no) DO NOTHING;

-- 5. Attendance Sessions (One roll-call conducted for a specific Department, Year, and Section)
CREATE TABLE IF NOT EXISTS attendance_sessions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  faculty_id UUID REFERENCES faculties(id) ON DELETE SET NULL,
  department_id UUID REFERENCES departments(id) ON DELETE CASCADE,
  year INT NOT NULL CHECK (year BETWEEN 1 AND 4),
  section TEXT NOT NULL,                          -- e.g. 'A', 'B'
  session_date DATE NOT NULL DEFAULT CURRENT_DATE,
  time_slot TEXT NOT NULL,                        -- e.g. '10:05 AM'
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
  changed_by UUID REFERENCES faculties(id) ON DELETE SET NULL,
  reason TEXT,
  changed_at TIMESTAMPTZ DEFAULT NOW()
);

-- Indexes for lightning fast queries
CREATE INDEX IF NOT EXISTS idx_records_session ON attendance_records(session_id);
CREATE INDEX IF NOT EXISTS idx_records_student ON attendance_records(student_id);
CREATE INDEX IF NOT EXISTS idx_sessions_dept_year_sec ON attendance_sessions(department_id, year, section, session_date);
CREATE INDEX IF NOT EXISTS idx_sessions_faculty ON attendance_sessions(faculty_id);
CREATE INDEX IF NOT EXISTS idx_students_dept_year_sec ON students(department_id, year, section);
CREATE INDEX IF NOT EXISTS idx_students_reg_no ON students(reg_no);
CREATE INDEX IF NOT EXISTS idx_faculties_dept ON faculties(department_id);

-- Enable Row Level Security (RLS)
ALTER TABLE erp_app_config ENABLE ROW LEVEL SECURITY;
ALTER TABLE departments ENABLE ROW LEVEL SECURITY;
ALTER TABLE faculties ENABLE ROW LEVEL SECURITY;
ALTER TABLE students ENABLE ROW LEVEL SECURITY;
ALTER TABLE attendance_sessions ENABLE ROW LEVEL SECURITY;
ALTER TABLE attendance_records ENABLE ROW LEVEL SECURITY;
ALTER TABLE attendance_audit_logs ENABLE ROW LEVEL SECURITY;

-- Allow read/write access policies
CREATE POLICY "Public read config" ON erp_app_config FOR SELECT USING (true);
CREATE POLICY "Public read departments" ON departments FOR SELECT USING (true);
CREATE POLICY "Public read faculties" ON faculties FOR SELECT USING (true);
CREATE POLICY "Public insert faculties" ON faculties FOR INSERT WITH CHECK (true);
CREATE POLICY "Public update faculties" ON faculties FOR UPDATE USING (true);
CREATE POLICY "Public read students" ON students FOR SELECT USING (true);
CREATE POLICY "Public read sessions" ON attendance_sessions FOR SELECT USING (true);
CREATE POLICY "Public insert sessions" ON attendance_sessions FOR INSERT WITH CHECK (true);
CREATE POLICY "Public update sessions" ON attendance_sessions FOR UPDATE USING (true);
CREATE POLICY "Public read records" ON attendance_records FOR SELECT USING (true);
CREATE POLICY "Public insert records" ON attendance_records FOR INSERT WITH CHECK (true);
CREATE POLICY "Public update records" ON attendance_records FOR UPDATE USING (true);
