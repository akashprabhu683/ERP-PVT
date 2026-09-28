-- =============================================================================
-- CAMPUS ERP: ATTENDANCE MANAGEMENT SYSTEM — INITIAL MIGRATION
-- Migration Name: 0_init
-- Database: PostgreSQL 16
-- Generated from approved Phase 8 specification
-- =============================================================================

-- Enable UUID extension
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";
CREATE EXTENSION IF NOT EXISTS "pgcrypto";

-- Enums
CREATE TYPE "SystemRole" AS ENUM ('PRINCIPAL', 'HOD', 'FACULTY');
CREATE TYPE "MembershipStatus" AS ENUM ('PENDING', 'APPROVED', 'REJECTED');
CREATE TYPE "MembershipChangeReason" AS ENUM ('INITIAL_ENROLL', 'TRANSFER_IN', 'TRANSFER_OUT', 'CC_ADDED', 'CC_DEACTIVATED');
CREATE TYPE "TimetableVersionStatus" AS ENUM ('DRAFT', 'APPROVED', 'ACTIVE', 'ARCHIVED');
CREATE TYPE "AcademicStatus" AS ENUM ('DRAFT', 'SUBMITTED', 'REJECTED', 'RESUBMITTED', 'ACCEPTED', 'FINAL');
CREATE TYPE "RollCallStatus" AS ENUM ('P', 'A', 'OD');
CREATE TYPE "AvailabilityType" AS ENUM ('AVAILABLE', 'FULL_DAY_UNAVAILABLE', 'PERIODS_UNAVAILABLE');
CREATE TYPE "CoverageStatus" AS ENUM ('UNASSIGNED', 'ASSIGNED', 'CANCELLED');
CREATE TYPE "TransferStatus" AS ENUM ('PENDING', 'APPROVED', 'REJECTED');
CREATE TYPE "SyncOperationStatus" AS ENUM ('SUCCESS', 'CONFLICT', 'FAILED');

-- 1. Colleges
CREATE TABLE "colleges" (
    "id" UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    "name" VARCHAR(255) NOT NULL,
    "code" VARCHAR(50) NOT NULL UNIQUE,
    "timezone" VARCHAR(50) NOT NULL DEFAULT 'Asia/Kolkata',
    "academic_year_start" DATE NOT NULL,
    "academic_year_end" DATE NOT NULL,
    "created_at" TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 2. Departments
CREATE TABLE "departments" (
    "id" VARCHAR(50) PRIMARY KEY,
    "name" VARCHAR(255) NOT NULL,
    "code" VARCHAR(20) NOT NULL UNIQUE,
    "dept_code" VARCHAR(10) NOT NULL UNIQUE,
    "icon" VARCHAR(50) NOT NULL DEFAULT 'school-outline',
    "color" VARCHAR(20) NOT NULL DEFAULT '#3B82F6',
    "created_at" TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 3. Staff Accounts
CREATE TABLE "staff_accounts" (
    "id" UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    "staff_id" VARCHAR(50) NOT NULL UNIQUE,
    "full_name" VARCHAR(255) NOT NULL,
    "email" VARCHAR(255) NOT NULL UNIQUE,
    "phone" VARCHAR(25) NOT NULL,
    "password_hash" VARCHAR(255) NOT NULL,
    "system_role" "SystemRole" NOT NULL,
    "home_department_id" VARCHAR(50) REFERENCES "departments"("id") ON DELETE RESTRICT,
    "designation" VARCHAR(100) NOT NULL,
    "qualification" VARCHAR(100) NOT NULL,
    "age" INT CHECK ("age" >= 21 AND "age" <= 75),
    "avatar_url" TEXT,
    "is_active" BOOLEAN NOT NULL DEFAULT TRUE,
    "created_at" TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    "updated_at" TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 4. Department Memberships
CREATE TABLE "department_memberships" (
    "id" UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    "staff_id" UUID NOT NULL REFERENCES "staff_accounts"("id") ON DELETE CASCADE,
    "department_id" VARCHAR(50) NOT NULL REFERENCES "departments"("id") ON DELETE RESTRICT,
    "status" "MembershipStatus" NOT NULL DEFAULT 'PENDING',
    "rejection_reason" TEXT,
    "reviewed_by" UUID REFERENCES "staff_accounts"("id") ON DELETE SET NULL,
    "reviewed_at" TIMESTAMPTZ,
    "created_at" TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 5. Academic Classes
CREATE TABLE "academic_classes" (
    "id" VARCHAR(100) PRIMARY KEY,
    "department_id" VARCHAR(50) NOT NULL REFERENCES "departments"("id") ON DELETE RESTRICT,
    "year" INT NOT NULL CHECK ("year" BETWEEN 1 AND 4),
    "section" VARCHAR(5) NOT NULL,
    "label" VARCHAR(100) NOT NULL,
    "room" VARCHAR(100) NOT NULL,
    "capacity" INT NOT NULL DEFAULT 50,
    "is_active" BOOLEAN NOT NULL DEFAULT TRUE,
    "created_at" TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 6. Class Coordinator Assignments
CREATE TABLE "class_coordinator_assignments" (
    "id" UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    "staff_id" UUID NOT NULL REFERENCES "staff_accounts"("id") ON DELETE CASCADE,
    "class_id" VARCHAR(100) NOT NULL REFERENCES "academic_classes"("id") ON DELETE CASCADE,
    "is_active" BOOLEAN NOT NULL DEFAULT TRUE,
    "assigned_by" UUID NOT NULL REFERENCES "staff_accounts"("id") ON DELETE RESTRICT,
    "assigned_at" TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    "deactivated_at" TIMESTAMPTZ
);

-- 7. Students
CREATE TABLE "students" (
    "id" UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    "reg_no" VARCHAR(50) NOT NULL UNIQUE,
    "full_name" VARCHAR(255) NOT NULL,
    "email" VARCHAR(255) NOT NULL UNIQUE,
    "phone" VARCHAR(25),
    "parent_phone" VARCHAR(25) NOT NULL,
    "address" TEXT,
    "avatar_url" TEXT,
    "is_active" BOOLEAN NOT NULL DEFAULT TRUE,
    "created_at" TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 8. Student Class Memberships (Effective-dated historical ledger)
CREATE TABLE "student_class_memberships" (
    "id" UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    "student_id" UUID NOT NULL REFERENCES "students"("id") ON DELETE CASCADE,
    "class_id" VARCHAR(100) NOT NULL REFERENCES "academic_classes"("id") ON DELETE RESTRICT,
    "is_active" BOOLEAN NOT NULL DEFAULT TRUE,
    "joined_at" DATE NOT NULL,
    "left_at" DATE,
    "change_reason" "MembershipChangeReason" NOT NULL,
    "changed_by" UUID REFERENCES "staff_accounts"("id") ON DELETE SET NULL,
    "notes" TEXT
);

-- 9. Subjects
CREATE TABLE "subjects" (
    "id" VARCHAR(50) PRIMARY KEY,
    "department_id" VARCHAR(50) NOT NULL REFERENCES "departments"("id") ON DELETE RESTRICT,
    "code" VARCHAR(20) NOT NULL UNIQUE,
    "name" VARCHAR(255) NOT NULL,
    "is_lab" BOOLEAN NOT NULL DEFAULT FALSE,
    "semester" INT NOT NULL CHECK ("semester" BETWEEN 1 AND 8)
);

-- 10. Faculty Teaching Assignments
CREATE TABLE "faculty_teaching_assignments" (
    "id" VARCHAR(100) PRIMARY KEY,
    "staff_id" UUID NOT NULL REFERENCES "staff_accounts"("id") ON DELETE CASCADE,
    "class_id" VARCHAR(100) NOT NULL REFERENCES "academic_classes"("id") ON DELETE RESTRICT,
    "subject_id" VARCHAR(50) NOT NULL REFERENCES "subjects"("id") ON DELETE RESTRICT,
    "period_id" VARCHAR(10) NOT NULL CHECK ("period_id" IN ('P1','P2','P3','P4','P5','P6','P7','P8')),
    "day_of_week" VARCHAR(15) NOT NULL CHECK ("day_of_week" IN ('Monday','Tuesday','Wednesday','Thursday','Friday','Saturday')),
    "room" VARCHAR(100) NOT NULL,
    "is_active" BOOLEAN NOT NULL DEFAULT TRUE
);

-- 11. Timetable Versions
CREATE TABLE "timetable_versions" (
    "id" UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    "department_id" VARCHAR(50) NOT NULL REFERENCES "departments"("id") ON DELETE RESTRICT,
    "academic_year" INT NOT NULL CHECK ("academic_year" BETWEEN 1 AND 4),
    "semester" INT NOT NULL CHECK ("semester" BETWEEN 1 AND 8),
    "version_number" VARCHAR(20) NOT NULL,
    "status" "TimetableVersionStatus" NOT NULL DEFAULT 'DRAFT',
    "effective_from" DATE NOT NULL,
    "created_by" UUID NOT NULL REFERENCES "staff_accounts"("id") ON DELETE RESTRICT,
    "approved_by" UUID REFERENCES "staff_accounts"("id") ON DELETE SET NULL,
    "approved_at" TIMESTAMPTZ,
    "notes" TEXT
);

-- 12. Saturday Schedule Config
CREATE TABLE "saturday_schedules" (
    "id" UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    "date" DATE NOT NULL UNIQUE,
    "is_working_day" BOOLEAN NOT NULL,
    "follows_weekday" VARCHAR(15) CHECK ("follows_weekday" IN ('Monday','Tuesday','Wednesday','Thursday','Friday','Saturday')),
    "reason" TEXT,
    "decided_by" UUID NOT NULL REFERENCES "staff_accounts"("id") ON DELETE RESTRICT,
    "decided_at" TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 13. Attendance Sessions
CREATE TABLE "attendance_sessions" (
    "id" VARCHAR(100) PRIMARY KEY,
    "class_id" VARCHAR(100) NOT NULL REFERENCES "academic_classes"("id") ON DELETE RESTRICT,
    "subject_id" VARCHAR(50) NOT NULL REFERENCES "subjects"("id") ON DELETE RESTRICT,
    "faculty_id" UUID NOT NULL REFERENCES "staff_accounts"("id") ON DELETE RESTRICT,
    "regular_faculty_id" UUID NOT NULL REFERENCES "staff_accounts"("id") ON DELETE RESTRICT,
    "is_substitute" BOOLEAN NOT NULL DEFAULT FALSE,
    "substitution_id" UUID,
    "period_id" VARCHAR(10) NOT NULL CHECK ("period_id" IN ('P1','P2','P3','P4','P5','P6','P7','P8')),
    "session_date" DATE NOT NULL,
    "academic_status" "AcademicStatus" NOT NULL DEFAULT 'SUBMITTED',
    "total_students" INT NOT NULL CHECK ("total_students" >= 0),
    "present_count" INT NOT NULL CHECK ("present_count" >= 0),
    "absent_count" INT NOT NULL CHECK ("absent_count" >= 0),
    "od_count" INT NOT NULL CHECK ("od_count" >= 0),
    "rejection_reason" TEXT,
    "hod_reviewed_by" UUID REFERENCES "staff_accounts"("id") ON DELETE SET NULL,
    "hod_reviewed_at" TIMESTAMPTZ,
    "created_at" TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    "updated_at" TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 14. Attendance Records
CREATE TABLE "attendance_records" (
    "id" UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    "session_id" VARCHAR(100) NOT NULL REFERENCES "attendance_sessions"("id") ON DELETE CASCADE,
    "student_id" UUID NOT NULL REFERENCES "students"("id") ON DELETE RESTRICT,
    "membership_id" UUID NOT NULL REFERENCES "student_class_memberships"("id") ON DELETE RESTRICT,
    "status" "RollCallStatus" NOT NULL,
    "remarks" VARCHAR(255),
    "marked_at" TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 15. CC Edit Allowances (Max 2 Rounds)
CREATE TABLE "cc_edit_allowances" (
    "session_id" VARCHAR(100) PRIMARY KEY REFERENCES "attendance_sessions"("id") ON DELETE CASCADE,
    "max_edits" INT NOT NULL DEFAULT 2,
    "used_edits" INT NOT NULL DEFAULT 0 CHECK ("used_edits" <= 2),
    "created_at" TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    "updated_at" TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 16. CC Attendance Edits Log
CREATE TABLE "cc_attendance_edits" (
    "id" UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    "session_id" VARCHAR(100) NOT NULL REFERENCES "attendance_sessions"("id") ON DELETE CASCADE,
    "edit_round" INT NOT NULL CHECK ("edit_round" IN (1, 2)),
    "student_id" UUID NOT NULL REFERENCES "students"("id") ON DELETE RESTRICT,
    "edited_by" UUID NOT NULL REFERENCES "staff_accounts"("id") ON DELETE RESTRICT,
    "edited_at" TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    "from_status" "RollCallStatus" NOT NULL,
    "to_status" "RollCallStatus" NOT NULL,
    "is_same_value" BOOLEAN NOT NULL DEFAULT FALSE
);

-- 17. Faculty Availabilities
CREATE TABLE "faculty_availabilities" (
    "id" UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    "staff_id" UUID NOT NULL REFERENCES "staff_accounts"("id") ON DELETE CASCADE,
    "date" DATE NOT NULL,
    "type" "AvailabilityType" NOT NULL,
    "unavailable_periods" VARCHAR(10)[] NOT NULL DEFAULT '{}',
    "notes" TEXT,
    "updated_at" TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    UNIQUE ("staff_id", "date")
);

-- 18. Faculty Substitutions
CREATE TABLE "faculty_substitutions" (
    "id" UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    "session_date" DATE NOT NULL,
    "period_id" VARCHAR(10) NOT NULL CHECK ("period_id" IN ('P1','P2','P3','P4','P5','P6','P7','P8')),
    "class_id" VARCHAR(100) NOT NULL REFERENCES "academic_classes"("id") ON DELETE RESTRICT,
    "subject_id" VARCHAR(50) NOT NULL REFERENCES "subjects"("id") ON DELETE RESTRICT,
    "regular_faculty_id" UUID NOT NULL REFERENCES "staff_accounts"("id") ON DELETE RESTRICT,
    "substitute_faculty_id" UUID REFERENCES "staff_accounts"("id") ON DELETE RESTRICT,
    "coverage_status" "CoverageStatus" NOT NULL DEFAULT 'UNASSIGNED',
    "assigned_by" UUID REFERENCES "staff_accounts"("id") ON DELETE SET NULL,
    "assigned_at" TIMESTAMPTZ,
    "notes" TEXT,
    "has_conflict_warning" BOOLEAN NOT NULL DEFAULT FALSE,
    "conflict_reason" TEXT
);

-- Foreign key link back to substitution from session
ALTER TABLE "attendance_sessions"
    ADD CONSTRAINT "fk_session_substitution"
    FOREIGN KEY ("substitution_id") REFERENCES "faculty_substitutions"("id") ON DELETE SET NULL;

-- 19. Section Transfer Requests
CREATE TABLE "section_transfer_requests" (
    "id" UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    "student_id" UUID NOT NULL REFERENCES "students"("id") ON DELETE CASCADE,
    "from_class_id" VARCHAR(100) NOT NULL REFERENCES "academic_classes"("id") ON DELETE RESTRICT,
    "to_class_id" VARCHAR(100) NOT NULL REFERENCES "academic_classes"("id") ON DELETE RESTRICT,
    "reason" TEXT NOT NULL,
    "status" "TransferStatus" NOT NULL DEFAULT 'PENDING',
    "requested_by" UUID NOT NULL REFERENCES "staff_accounts"("id") ON DELETE RESTRICT,
    "requested_at" TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    "reviewed_by" UUID REFERENCES "staff_accounts"("id") ON DELETE SET NULL,
    "reviewed_at" TIMESTAMPTZ,
    "effective_date" DATE,
    "rejection_reason" TEXT
);

-- 20. Audit Events (Append-only)
CREATE TABLE "audit_events" (
    "id" UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    "action" VARCHAR(100) NOT NULL,
    "target_type" VARCHAR(50) NOT NULL,
    "target_id" VARCHAR(100) NOT NULL,
    "actor_id" UUID NOT NULL REFERENCES "staff_accounts"("id") ON DELETE RESTRICT,
    "actor_name" VARCHAR(255) NOT NULL,
    "actor_role" VARCHAR(20) NOT NULL,
    "timestamp" TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    "details" JSONB NOT NULL DEFAULT '{}'::jsonb,
    "reason" TEXT,
    "ip_address" VARCHAR(45)
);

-- Prevent update/delete on audit_events
CREATE OR REPLACE FUNCTION prevent_audit_tampering()
RETURNS TRIGGER AS $$
BEGIN
    RAISE EXCEPTION 'Audit log entries are strictly immutable.';
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER trg_protect_audit_events
BEFORE UPDATE OR DELETE ON "audit_events"
FOR EACH ROW EXECUTE FUNCTION prevent_audit_tampering();

-- 21. Sync Operations (Idempotency deduplication)
CREATE TABLE "sync_operations" (
    "id" UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    "client_operation_id" UUID NOT NULL UNIQUE,
    "staff_id" UUID NOT NULL REFERENCES "staff_accounts"("id") ON DELETE CASCADE,
    "entity_type" VARCHAR(50) NOT NULL,
    "entity_id" VARCHAR(100) NOT NULL,
    "status" "SyncOperationStatus" NOT NULL,
    "error_message" TEXT,
    "processed_at" TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Performance Indexes
CREATE INDEX "idx_sessions_date_period" ON "attendance_sessions" ("session_date", "period_id");
CREATE INDEX "idx_sessions_class" ON "attendance_sessions" ("class_id");
CREATE INDEX "idx_sessions_faculty" ON "attendance_sessions" ("faculty_id");
CREATE INDEX "idx_records_session" ON "attendance_records" ("session_id");
CREATE INDEX "idx_records_student" ON "attendance_records" ("student_id");
CREATE INDEX "idx_memberships_student_class" ON "student_class_memberships" ("student_id", "class_id", "is_active");
CREATE INDEX "idx_teaching_asgs_staff" ON "faculty_teaching_assignments" ("staff_id", "day_of_week");
CREATE INDEX "idx_audit_actor" ON "audit_events" ("actor_id", "timestamp");
