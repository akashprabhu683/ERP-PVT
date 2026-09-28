# Campus ERP: Attendance Management System
## Phase 8 — Backend Architecture & Database Design Specification

**Document Version:** 1.0.0  
**Status:** Approved Architecture Blueprint (Design Only)  
**System Scope:** Single-College Academic Operations & Attendance Management  
**Target Client:** React Native / Expo Mobile Client & Administrative Web Shell  
**Timezone Baseline:** Asia/Kolkata (IST, UTC+05:30)

---

## Table of Contents
1. [Executive Summary & Verified Existing Foundation](#1-executive-summary--verified-existing-foundation)
2. [Technology Stack & System Architecture](#2-technology-stack--system-architecture)
3. [Relational Database Schema & Data Dictionary](#3-relational-database-schema--data-dictionary)
4. [Entity-Relationship (ER) Diagram](#4-entity-relationship-er-diagram)
5. [Authentication, Role Scope & Authorization Matrix](#5-authentication-role-scope--authorization-matrix)
6. [Attendance Domain Model & Academic Lifecycle](#6-attendance-domain-model--academic-lifecycle)
7. [Centralized Period Schedule & Temporal Window Rules](#7-centralized-period-schedule--temporal-window-rules)
8. [CC Edit Allowance & Immutable Audit System](#8-cc-edit-allowance--immutable-audit-system)
9. [Student Roster Management & Section Transfers](#9-student-roster-management--section-transfers)
10. [Faculty Unavailability & Substitution Engine](#10-faculty-unavailability--substitution-engine)
11. [Timetable Management & Day Schedule Mapping](#11-timetable-management--day-schedule-mapping)
12. [RESTful API Contracts & OpenAPI Specifications](#12-restful-api-contracts--openapi-specifications)
13. [Offline Synchronization & Idempotency Architecture](#13-offline-synchronization--idempotency-architecture)
14. [Event-Driven Notifications & Reporting Aggregates](#14-event-driven-notifications--reporting-aggregates)
15. [Security, Threat Mitigation & Row-Level Protection](#15-security-threat-mitigation--row-level-protection)
16. [Database Migrations, Mock Mapping & Comprehensive Test Strategy](#16-database-migrations-mock-mapping--comprehensive-test-strategy)
17. [Unresolved Business Assumptions & Future Roadmap](#17-unresolved-business-assumptions--future-roadmap)

---

## 1. Executive Summary & Verified Existing Foundation

### 1.1 Scope Definition
This document provides an implementation-ready backend architecture and relational database design for a **single-college Attendance Management System**. The system models the daily operational workflows of an engineering institution with 10 academic departments, 4 academic years, multi-section classes, faculty teaching assignments, class coordinator oversight, HOD verification, and read-only Principal governance.

Group-level multi-campus ERP features, cross-college transfers, and automated AI substitute selection are explicitly out of scope.

### 1.2 Preservation of Existing Frontend Work
The existing frontend is completely preserved without breaking any of the completed phases (Phases 1–7):
- **Authentication & App Shell**: Universal multi-role shell supporting dynamic navigation bars and drawers based on approved institutional roles.
- **Faculty Module**: Visual roll call, attendance submission, history inspection, and rejection correction workflow.
- **Class Coordinator (CC) Module**: Class roster view, Excel student import, section-transfer requests, and the strict 2-round attendance edit oversight.
- **Head of Department (HOD) Module**: 8 operational destinations covering attendance review/sign-off, department class management, weekly timetable versions, faculty substitution workbench, membership approvals, section transfer approvals, and departmental analytics.
- **Principal/Admin Module**: Strictly read-only institution-wide executive oversight, 10-department health directory, college-wide roll-call inspection, and accreditation audit reports.

---

## 2. Technology Stack & System Architecture

### 2.1 Backend Technology Selection & Comparative Evaluation

| Evaluated Stack | Maintainability & Type Safety | Security & Access Control | Deployment & Operational Simplicity | Learning Curve & Team Fit | Recommendation Status |
| :--- | :--- | :--- | :--- | :--- | :--- |
| **Node.js (TypeScript) + Fastify + PostgreSQL (Prisma/Kysely)** | **Highest**: 100% end-to-end type sharing with React Native client via shared Zod schemas and DTOs. | **High**: Centralized middleware, cryptographically signed tokens, fine-grained scope validators. | **High**: Single Docker container, runs on AWS ECS, Render, Railway, or on-premise college Linux server. | **Optimal**: Same language (TypeScript) as existing React Native codebase. | **RECOMMENDED PROPOSAL** |
| **Python + FastAPI + PostgreSQL (SQLAlchemy)** | **Medium**: Requires duplicate data models in Pydantic and TypeScript. | **High**: Robust security libraries and OAuth2/JWT tooling. | **High**: Dockerized Uvicorn/Gunicorn. | **Medium**: Requires polyglot context switching between TS and Python. | Viable Alternative (Secondary) |
| **Go (Golang) + PostgreSQL (pgx/sqlc)** | **Medium**: Strong typing but requires manual JSON DTO maintenance. | **Very High**: Minimal attack surface, static binaries. | **Highest**: Single static binary with zero external runtime dependencies. | **Steep**: Requires Go expertise; slower iteration speed for complex business rules. | Overkill for Single College |
| **Supabase BaaS (PostgREST + PostgreSQL RLS Only)** | **Low**: Difficult to express complex multi-period window rules and CC 2-edit rounds purely in SQL triggers. | **Medium**: RLS policies become extremely complex and difficult to audit for dynamic multi-entity scopes. | **Highest**: Managed database platform. | **Medium**: Heavy reliance on PL/pgSQL stored procedures. | Rejected as Standalone (Viable only as raw managed Postgres DB) |

### 2.2 Stack Justification: Node.js (TypeScript) + Fastify + PostgreSQL
1. **Shared Domain Model**: All TypeScript interfaces in `src/types/` (`attendance.ts`, `auth.ts`, `cc.ts`, `hod.ts`, `principal.ts`) map 1:1 to backend DTOs and Zod validation schemas, eliminating schema drift.
2. **Deterministic Performance**: Fastify provides low overhead (up to 30,000 req/sec) and native JSON schema compilation, suitable for peak morning roll-call submissions (08:30–09:20 IST) when hundreds of faculty submit rosters simultaneously.
3. **Transactional Integrity**: Critical domain workflows (e.g., student section transfer, batch CC attendance edit allowance consumption, atomic submission review) require multi-table ACID transactions provided by PostgreSQL.
4. **Clean Service Boundaries**: A **Modular Monolith** architecture avoids microservice overhead while establishing strict domain boundaries.

### 2.3 Layered Application Architecture

```mermaid
flowchart TD
    subgraph Client ["Client Presentation Layer"]
        MobileApp["React Native / Expo Mobile Client\n(Faculty, CC, HOD, Principal)"]
        WebShell["Administrative Web Client\n(AppShell Desktop View)"]
    end

    subgraph Gateway ["API Gateway & Transport Layer"]
        CORS["CORS & Rate Limiter\n(Fastify Rate-Limit: 120 req/min)"]
        AuthMiddleware["JWT Authentication Middleware\n(Extracts Staff ID, Role, Status)"]
        ScopeGuard["Scope Authorization Interceptor\n(Validates Department & Class Ownership)"]
    end

    subgraph ServiceLayer ["Domain Service Layer (Modular Monolith)"]
        AuthService["Auth & Membership Service"]
        AttendanceService["Attendance Domain Service\n(P/A/OD, Roster Completion, Lifecycle)"]
        ScheduleService["Period Schedule & Timing Engine\n(8 Periods, 15m Grace, HOD Window)"]
        EditControlService["CC Edit Allowance Manager\n(Max 2 Edits, No-op Detection)"]
        RosterService["Roster & Transfer Service\n(Effective-dated Memberships)"]
        SubService["Substitution Engine\n(Conflict Warnings, Manual Assignment)"]
        TimetableService["Timetable Management Service\n(Versions, Slots, Saturday Mapping)"]
        ReportService["Reporting & Analytics Engine\n(Shortage Detection, College Completion)"]
        NotificationService["Notification Delivery Worker\n(WebSockets / Push Notifications)"]
        AuditService["Audit Trail Logger\n(Append-Only Event Ledger)"]
    end

    subgraph DataAccessLayer ["Data Access & Persistence Layer"]
        ORM["Prisma / Kysely Query Builder\n(Strictly Typed Queries & Migrations)"]
        TxManager["ACID Transaction Coordinator\n(SERIALIZABLE / REPEATABLE READ)"]
    end

    subgraph StorageLayer ["Storage & Database Infrastructure"]
        Postgres[("PostgreSQL 16 Relational Database\n(25 Normalized Tables, RLS, Indexes)")]
        RedisCache[("Redis 7.2 Cache & Queue\n(Token Revocations, Rate Limiting, Pub/Sub)")]
        FileStorage[("Object Storage (S3 / MinIO / Supabase Storage)\n(Student Avatars, Timetable CSV/XLSX)")]
    end

    MobileApp --> CORS
    WebShell --> CORS
    CORS --> AuthMiddleware
    AuthMiddleware --> ScopeGuard
    ScopeGuard --> ServiceLayer

    AuthService --> DataAccessLayer
    AttendanceService --> DataAccessLayer
    ScheduleService --> DataAccessLayer
    EditControlService --> DataAccessLayer
    RosterService --> DataAccessLayer
    SubService --> DataAccessLayer
    TimetableService --> DataAccessLayer
    ReportService --> DataAccessLayer
    AuditService --> DataAccessLayer
    NotificationService --> RedisCache

    DataAccessLayer --> Postgres
    AuthMiddleware --> RedisCache
    RosterService --> FileStorage
```

---

## 3. Relational Database Schema & Data Dictionary

All primary keys use UUIDv4 (`gen_random_uuid()`) or deterministic natural codes where business keys exist. Timestamps use `TIMESTAMPTZ` stored in UTC.

### 3.1 Core College, Department & Staff Tables

#### Table: `colleges`
Stores institution-wide global configuration.
| Column | Type | Constraints | Description |
| :--- | :--- | :--- | :--- |
| `id` | `UUID` | `PRIMARY KEY, DEFAULT gen_random_uuid()` | Unique institutional ID |
| `name` | `VARCHAR(255)` | `NOT NULL` | Full college name |
| `code` | `VARCHAR(50)` | `NOT NULL, UNIQUE` | Unique college abbreviation |
| `timezone` | `VARCHAR(50)` | `NOT NULL, DEFAULT 'Asia/Kolkata'` | Operating timezone |
| `academic_year_start` | `DATE` | `NOT NULL` | Academic year start date |
| `academic_year_end` | `DATE` | `NOT NULL` | Academic year end date |
| `created_at` | `TIMESTAMPTZ` | `NOT NULL, DEFAULT NOW()` | Record creation timestamp |

#### Table: `departments`
Stores the 10 academic departments.
| Column | Type | Constraints | Description |
| :--- | :--- | :--- | :--- |
| `id` | `VARCHAR(50)` | `PRIMARY KEY` | Natural ID (e.g. `'dept-cse'`, `'dept-it'`) |
| `name` | `VARCHAR(255)` | `NOT NULL` | e.g. `'Computer Science & Engineering'` |
| `code` | `VARCHAR(20)` | `NOT NULL, UNIQUE` | Abbreviation: `'CSE'`, `'IT'`, `'ECE'` |
| `dept_code` | `VARCHAR(10)` | `NOT NULL, UNIQUE` | 3-digit numeric code from 12-digit Reg No: `'104'`, `'205'` |
| `icon` | `VARCHAR(50)` | `NOT NULL, DEFAULT 'school-outline'` | Ionicons name |
| `color` | `VARCHAR(20)` | `NOT NULL, DEFAULT '#3B82F6'` | Hex color code |
| `created_at` | `TIMESTAMPTZ` | `NOT NULL, DEFAULT NOW()` | Record creation timestamp |

#### Table: `staff_accounts`
Stores faculty, HOD, and Principal user credentials.
| Column | Type | Constraints | Description |
| :--- | :--- | :--- | :--- |
| `id` | `UUID` | `PRIMARY KEY, DEFAULT gen_random_uuid()` | System internal user ID |
| `staff_id` | `VARCHAR(50)` | `NOT NULL, UNIQUE` | Institutional ID (e.g. `'FAC001'`, `'HOD001'`, `'ADM001'`) |
| `full_name` | `VARCHAR(255)` | `NOT NULL` | Full legal name |
| `email` | `VARCHAR(255)` | `NOT NULL, UNIQUE` | Institutional email |
| `phone` | `VARCHAR(25)` | `NOT NULL` | Contact telephone number |
| `password_hash` | `VARCHAR(255)` | `NOT NULL` | Argon2id hash |
| `system_role` | `VARCHAR(20)` | `NOT NULL, CHECK (system_role IN ('PRINCIPAL', 'HOD', 'FACULTY'))` | Institutional role tier |
| `home_department_id` | `VARCHAR(50)` | `REFERENCES departments(id) ON DELETE RESTRICT` | Home department (NULL for Principal) |
| `designation` | `VARCHAR(100)` | `NOT NULL` | e.g. `'Associate Professor'`, `'Head of Department'` |
| `qualification` | `VARCHAR(100)` | `NOT NULL` | e.g. `'Ph.D in Computer Science'` |
| `age` | `INT` | `CHECK (age >= 21 AND age <= 75)` | Staff age |
| `avatar_url` | `TEXT` | `NULL` | Public CDN URL for profile photo |
| `is_active` | `BOOLEAN` | `NOT NULL, DEFAULT TRUE` | Active account status flag |
| `created_at` | `TIMESTAMPTZ` | `NOT NULL, DEFAULT NOW()` | Account creation date |
| `updated_at` | `TIMESTAMPTZ` | `NOT NULL, DEFAULT NOW()` | Account modification date |

#### Table: `department_memberships`
Tracks faculty membership approvals within departments.
| Column | Type | Constraints | Description |
| :--- | :--- | :--- | :--- |
| `id` | `UUID` | `PRIMARY KEY, DEFAULT gen_random_uuid()` | Membership request ID |
| `staff_id` | `UUID` | `NOT NULL, REFERENCES staff_accounts(id) ON DELETE CASCADE` | Associated staff user |
| `department_id` | `VARCHAR(50)` | `NOT NULL, REFERENCES departments(id) ON DELETE RESTRICT` | Applied department |
| `status` | `VARCHAR(20)` | `NOT NULL, DEFAULT 'PENDING', CHECK (status IN ('PENDING', 'APPROVED', 'REJECTED'))` | Approval status |
| `rejection_reason` | `TEXT` | `NULL` | Required if status is REJECTED |
| `reviewed_by` | `UUID` | `NULL, REFERENCES staff_accounts(id) ON DELETE SET NULL` | HOD staff ID who approved/rejected |
| `reviewed_at` | `TIMESTAMPTZ` | `NULL` | Decision timestamp |
| `created_at` | `TIMESTAMPTZ` | `NOT NULL, DEFAULT NOW()` | Registration timestamp |

### 3.2 Academic Structure & Student Roster Tables

#### Table: `academic_classes`
Stores classes/sections (e.g., Year 3 CSE Section A).
| Column | Type | Constraints | Description |
| :--- | :--- | :--- | :--- |
| `id` | `VARCHAR(100)` | `PRIMARY KEY` | Natural ID (e.g. `'class-cse-3-a'` or `'sec-3-cse-a'`) |
| `department_id` | `VARCHAR(50)` | `NOT NULL, REFERENCES departments(id) ON DELETE RESTRICT` | Owning department |
| `year` | `INT` | `NOT NULL, CHECK (year BETWEEN 1 AND 4)` | Academic year (1, 2, 3, 4) |
| `section` | `VARCHAR(5)` | `NOT NULL` | Section identifier (`'A'`, `'B'`, `'C'`) |
| `label` | `VARCHAR(100)` | `NOT NULL` | Standard label (e.g. `'CSE III-A'`) |
| `room` | `VARCHAR(100)` | `NOT NULL` | Assigned lecture hall (e.g. `'Hall 301'`) |
| `capacity` | `INT` | `NOT NULL, DEFAULT 50` | Physical seating capacity |
| `is_active` | `BOOLEAN` | `NOT NULL, DEFAULT TRUE` | Class active status |
| `created_at` | `TIMESTAMPTZ` | `NOT NULL, DEFAULT NOW()` | Creation timestamp |

#### Table: `class_coordinator_assignments`
Assigns a faculty member as Class Coordinator (CC).
| Column | Type | Constraints | Description |
| :--- | :--- | :--- | :--- |
| `id` | `UUID` | `PRIMARY KEY, DEFAULT gen_random_uuid()` | Assignment ID |
| `staff_id` | `UUID` | `NOT NULL, REFERENCES staff_accounts(id) ON DELETE CASCADE` | Appointed faculty |
| `class_id` | `VARCHAR(100)` | `NOT NULL, REFERENCES academic_classes(id) ON DELETE CASCADE` | Assigned class |
| `is_active` | `BOOLEAN` | `NOT NULL, DEFAULT TRUE` | Active coordinator flag |
| `assigned_by` | `UUID` | `NOT NULL, REFERENCES staff_accounts(id) ON DELETE RESTRICT` | HOD who assigned |
| `assigned_at` | `TIMESTAMPTZ` | `NOT NULL, DEFAULT NOW()` | Appointment date |
| `deactivated_at` | `TIMESTAMPTZ` | `NULL` | Revocation date |

#### Table: `students`
Individual student master record.
| Column | Type | Constraints | Description |
| :--- | :--- | :--- | :--- |
| `id` | `UUID` | `PRIMARY KEY, DEFAULT gen_random_uuid()` | System internal student ID |
| `reg_no` | `VARCHAR(50)` | `NOT NULL, UNIQUE` | 12-digit university registration number |
| `full_name` | `VARCHAR(255)` | `NOT NULL` | Student full legal name |
| `email` | `VARCHAR(255)` | `NOT NULL, UNIQUE` | Student university email |
| `phone` | `VARCHAR(25)` | `NULL` | Student telephone |
| `parent_phone` | `VARCHAR(25)` | `NOT NULL` | Emergency parent telephone |
| `address` | `TEXT` | `NULL` | Residential address |
| `avatar_url` | `TEXT` | `NULL` | Student photo URL |
| `is_active` | `BOOLEAN` | `NOT NULL, DEFAULT TRUE` | Enrolled status flag |
| `created_at` | `TIMESTAMPTZ` | `NOT NULL, DEFAULT NOW()` | Student enrollment date |

#### Table: `student_class_memberships`
Effective-dated, historical class enrollment ledger.
| Column | Type | Constraints | Description |
| :--- | :--- | :--- | :--- |
| `id` | `UUID` | `PRIMARY KEY, DEFAULT gen_random_uuid()` | Membership instance ID |
| `student_id` | `UUID` | `NOT NULL, REFERENCES students(id) ON DELETE CASCADE` | Student ID |
| `class_id` | `VARCHAR(100)` | `NOT NULL, REFERENCES academic_classes(id) ON DELETE RESTRICT` | Enrolled class/section |
| `is_active` | `BOOLEAN` | `NOT NULL, DEFAULT TRUE` | Current active roster flag |
| `joined_at` | `DATE` | `NOT NULL` | Enrollment start date |
| `left_at` | `DATE` | `NULL` | Deactivation / transfer departure date |
| `change_reason` | `VARCHAR(50)` | `NOT NULL, CHECK (change_reason IN ('INITIAL_ENROLL', 'TRANSFER_IN', 'TRANSFER_OUT', 'CC_ADDED', 'CC_DEACTIVATED'))` | Reason for membership transition |
| `changed_by` | `UUID` | `NULL, REFERENCES staff_accounts(id) ON DELETE SET NULL` | CC or HOD staff ID who executed change |
| `notes` | `TEXT` | `NULL` | Administrative audit notes |

### 3.3 Timetable & Teaching Assignment Tables

#### Table: `subjects`
Academic courses taught across departments.
| Column | Type | Constraints | Description |
| :--- | :--- | :--- | :--- |
| `id` | `VARCHAR(50)` | `PRIMARY KEY` | Subject code or ID (e.g. `'CS8492'`) |
| `department_id` | `VARCHAR(50)` | `NOT NULL, REFERENCES departments(id) ON DELETE RESTRICT` | Curriculum department |
| `code` | `VARCHAR(20)` | `NOT NULL, UNIQUE` | University course code |
| `name` | `VARCHAR(255)` | `NOT NULL` | Course title (e.g. `'Database Management Systems'`) |
| `is_lab` | `BOOLEAN` | `NOT NULL, DEFAULT FALSE` | Laboratory indicator flag |
| `semester` | `INT` | `NOT NULL, CHECK (semester BETWEEN 1 AND 8)` | Semester curriculum number |

#### Table: `faculty_teaching_assignments`
Timetabled teaching slots (including cross-department teaching).
| Column | Type | Constraints | Description |
| :--- | :--- | :--- | :--- |
| `id` | `VARCHAR(100)` | `PRIMARY KEY` | Natural assignment ID (e.g. `'asg-arun-p1'`) |
| `staff_id` | `UUID` | `NOT NULL, REFERENCES staff_accounts(id) ON DELETE CASCADE` | Assigned faculty |
| `class_id` | `VARCHAR(100)` | `NOT NULL, REFERENCES academic_classes(id) ON DELETE RESTRICT` | Target class section |
| `subject_id` | `VARCHAR(50)` | `NOT NULL, REFERENCES subjects(id) ON DELETE RESTRICT` | Subject taught |
| `period_id` | `VARCHAR(10)` | `NOT NULL, CHECK (period_id IN ('P1','P2','P3','P4','P5','P6','P7','P8'))` | Centralized period ID |
| `day_of_week` | `VARCHAR(15)` | `NOT NULL, CHECK (day_of_week IN ('Monday','Tuesday','Wednesday','Thursday','Friday','Saturday'))` | Scheduled weekday |
| `room` | `VARCHAR(100)` | `NOT NULL` | Classroom / Laboratory name |
| `is_active` | `BOOLEAN` | `NOT NULL, DEFAULT TRUE` | Active schedule status |

#### Table: `timetable_versions`
Department timetable versions.
| Column | Type | Constraints | Description |
| :--- | :--- | :--- | :--- |
| `id` | `UUID` | `PRIMARY KEY, DEFAULT gen_random_uuid()` | Timetable version ID |
| `department_id` | `VARCHAR(50)` | `NOT NULL, REFERENCES departments(id) ON DELETE RESTRICT` | Owning department |
| `academic_year` | `INT` | `NOT NULL, CHECK (academic_year BETWEEN 1 AND 4)` | Year curriculum |
| `semester` | `INT` | `NOT NULL, CHECK (semester BETWEEN 1 AND 8)` | Semester |
| `version_number` | `VARCHAR(20)` | `NOT NULL` | e.g. `'v1.0'`, `'v1.1'` |
| `status` | `VARCHAR(20)` | `NOT NULL, DEFAULT 'DRAFT', CHECK (status IN ('DRAFT','APPROVED','ACTIVE','ARCHIVED'))` | Lifecycle status |
| `effective_from` | `DATE` | `NOT NULL` | Implementation start date |
| `created_by` | `UUID` | `NOT NULL, REFERENCES staff_accounts(id) ON DELETE RESTRICT` | HOD author |
| `approved_by` | `UUID` | `NULL, REFERENCES staff_accounts(id) ON DELETE SET NULL` | Approver |
| `approved_at` | `TIMESTAMPTZ` | `NULL` | Approval timestamp |
| `notes` | `TEXT` | `NULL` | Revision remarks |

### 3.4 Attendance Sessions, Records & Edit Control Tables

#### Table: `attendance_sessions`
Core roll-call session record.
| Column | Type | Constraints | Description |
| :--- | :--- | :--- | :--- |
| `id` | `VARCHAR(100)` | `PRIMARY KEY` | Session ID (e.g. `'sess-today-p1-arun'`) |
| `class_id` | `VARCHAR(100)` | `NOT NULL, REFERENCES academic_classes(id) ON DELETE RESTRICT` | Class section marked |
| `subject_id` | `VARCHAR(50)` | `NOT NULL, REFERENCES subjects(id) ON DELETE RESTRICT` | Subject marked |
| `faculty_id` | `UUID` | `NOT NULL, REFERENCES staff_accounts(id) ON DELETE RESTRICT` | Actual marking faculty (regular or sub) |
| `regular_faculty_id` | `UUID` | `NOT NULL, REFERENCES staff_accounts(id) ON DELETE RESTRICT` | Permanent timetabled faculty |
| `is_substitute` | `BOOLEAN` | `NOT NULL, DEFAULT FALSE` | Substitute indicator flag |
| `substitution_id` | `UUID` | `NULL, REFERENCES faculty_substitutions(id) ON DELETE SET NULL` | Link to substitution approval |
| `period_id` | `VARCHAR(10)` | `NOT NULL, CHECK (period_id IN ('P1','P2','P3','P4','P5','P6','P7','P8'))` | Teaching period slot |
| `session_date` | `DATE` | `NOT NULL` | Date of classroom session |
| `academic_status` | `VARCHAR(20)` | `NOT NULL, DEFAULT 'SUBMITTED', CHECK (academic_status IN ('DRAFT','SUBMITTED','REJECTED','RESUBMITTED','ACCEPTED','FINAL'))` | Academic verification status |
| `total_students` | `INT` | `NOT NULL, CHECK (total_students >= 0)` | Eligible roster size |
| `present_count` | `INT` | `NOT NULL, CHECK (present_count >= 0)` | Count of marked 'P' |
| `absent_count` | `INT` | `NOT NULL, CHECK (absent_count >= 0)` | Count of marked 'A' |
| `od_count` | `INT` | `NOT NULL, CHECK (od_count >= 0)` | Count of marked 'OD' |
| `rejection_reason` | `TEXT` | `NULL` | Mandatory reason if REJECTED |
| `hod_reviewed_by` | `UUID` | `NULL, REFERENCES staff_accounts(id) ON DELETE SET NULL` | HOD reviewer ID |
| `hod_reviewed_at` | `TIMESTAMPTZ` | `NULL` | HOD review timestamp |
| `created_at` | `TIMESTAMPTZ` | `NOT NULL, DEFAULT NOW()` | Initial submission timestamp |
| `updated_at` | `TIMESTAMPTZ` | `NOT NULL, DEFAULT NOW()` | Last modification timestamp |

#### Table: `attendance_records`
Individual student roll-call entry within a session.
| Column | Type | Constraints | Description |
| :--- | :--- | :--- | :--- |
| `id` | `UUID` | `PRIMARY KEY, DEFAULT gen_random_uuid()` | Record item ID |
| `session_id` | `VARCHAR(100)` | `NOT NULL, REFERENCES attendance_sessions(id) ON DELETE CASCADE` | Associated session |
| `student_id` | `UUID` | `NOT NULL, REFERENCES students(id) ON DELETE RESTRICT` | Student marked |
| `membership_id` | `UUID` | `NOT NULL, REFERENCES student_class_memberships(id) ON DELETE RESTRICT` | Verified historical membership |
| `status` | `VARCHAR(5)` | `NOT NULL, CHECK (status IN ('P', 'A', 'OD'))` | Roll call status |
| `remarks` | `VARCHAR(255)` | `NULL` | e.g. `'Medical'`, `'Sports OD'`, `'Unexcused'` |
| `marked_at` | `TIMESTAMPTZ` | `NOT NULL, DEFAULT NOW()` | Time individual record was logged |

#### Table: `cc_edit_allowances`
Enforces the strict maximum 2-edit rounds per session for Class Coordinators.
| Column | Type | Constraints | Description |
| :--- | :--- | :--- | :--- |
| `session_id` | `VARCHAR(100)` | `PRIMARY KEY, REFERENCES attendance_sessions(id) ON DELETE CASCADE` | Target session |
| `max_edits` | `INT` | `NOT NULL, DEFAULT 2` | Maximum allowable CC edit rounds |
| `used_edits` | `INT` | `NOT NULL, DEFAULT 0, CHECK (used_edits <= 2)` | Consumed edit rounds |
| `created_at` | `TIMESTAMPTZ` | `NOT NULL, DEFAULT NOW()` | Allowance initialization timestamp |
| `updated_at` | `TIMESTAMPTZ` | `NOT NULL, DEFAULT NOW()` | Last update timestamp |

#### Table: `cc_attendance_edits`
Granular before/after audit log for each student modified by CC.
| Column | Type | Constraints | Description |
| :--- | :--- | :--- | :--- |
| `id` | `UUID` | `PRIMARY KEY, DEFAULT gen_random_uuid()` | Edit entry ID |
| `session_id` | `VARCHAR(100)` | `NOT NULL, REFERENCES attendance_sessions(id) ON DELETE CASCADE` | Session modified |
| `edit_round` | `INT` | `NOT NULL, CHECK (edit_round IN (1, 2))` | CC edit round batch number |
| `student_id` | `UUID` | `NOT NULL, REFERENCES students(id) ON DELETE RESTRICT` | Student affected |
| `edited_by` | `UUID` | `NOT NULL, REFERENCES staff_accounts(id) ON DELETE RESTRICT` | CC staff ID |
| `edited_at` | `TIMESTAMPTZ` | `NOT NULL, DEFAULT NOW()` | Edit timestamp |
| `from_status` | `VARCHAR(5)` | `NOT NULL, CHECK (from_status IN ('P', 'A', 'OD'))` | Previous status |
| `to_status` | `VARCHAR(5)` | `NOT NULL, CHECK (to_status IN ('P', 'A', 'OD'))` | New status |
| `is_same_value` | `BOOLEAN` | `NOT NULL, DEFAULT FALSE` | TRUE if no-op (does not consume round) |

### 3.5 Substitution, Availability, Transfer & System Tables

#### Table: `faculty_availabilities`
Faculty self-reported leave/duty unavailability.
| Column | Type | Constraints | Description |
| :--- | :--- | :--- | :--- |
| `id` | `UUID` | `PRIMARY KEY, DEFAULT gen_random_uuid()` | Record ID |
| `staff_id` | `UUID` | `NOT NULL, REFERENCES staff_accounts(id) ON DELETE CASCADE` | Reporting faculty |
| `date` | `DATE` | `NOT NULL` | Date of unavailability |
| `type` | `VARCHAR(30)` | `NOT NULL, CHECK (type IN ('AVAILABLE','FULL_DAY_UNAVAILABLE','PERIODS_UNAVAILABLE'))` | Unavailability scope |
| `unavailable_periods` | `VARCHAR(10)[]` | `NOT NULL, DEFAULT '{}'` | Array of period IDs (e.g. `{'P1','P2'}`) |
| `notes` | `TEXT` | `NULL` | Reason / Leave remarks |
| `updated_at` | `TIMESTAMPTZ` | `NOT NULL, DEFAULT NOW()` | Last update timestamp |

#### Table: `faculty_substitutions`
HOD manual substitution assignments.
| Column | Type | Constraints | Description |
| :--- | :--- | :--- | :--- |
| `id` | `UUID` | `PRIMARY KEY, DEFAULT gen_random_uuid()` | Substitution ID |
| `session_date` | `DATE` | `NOT NULL` | Date of substitution |
| `period_id` | `VARCHAR(10)` | `NOT NULL, CHECK (period_id IN ('P1','P2','P3','P4','P5','P6','P7','P8'))` | Target period |
| `class_id` | `VARCHAR(100)` | `NOT NULL, REFERENCES academic_classes(id) ON DELETE RESTRICT` | Classroom section |
| `subject_id` | `VARCHAR(50)` | `NOT NULL, REFERENCES subjects(id) ON DELETE RESTRICT` | Subject taught |
| `regular_faculty_id` | `UUID` | `NOT NULL, REFERENCES staff_accounts(id) ON DELETE RESTRICT` | Absent regular teacher |
| `substitute_faculty_id`| `UUID` | `NULL, REFERENCES staff_accounts(id) ON DELETE RESTRICT` | Assigned substitute teacher |
| `coverage_status` | `VARCHAR(20)` | `NOT NULL, DEFAULT 'UNASSIGNED', CHECK (coverage_status IN ('UNASSIGNED','ASSIGNED','CANCELLED'))` | Coverage workflow state |
| `assigned_by` | `UUID` | `NULL, REFERENCES staff_accounts(id) ON DELETE SET NULL` | HOD staff ID |
| `assigned_at` | `TIMESTAMPTZ` | `NULL` | Assignment timestamp |
| `notes` | `TEXT` | `NULL` | Instructions to substitute |
| `has_conflict_warning`| `BOOLEAN` | `NOT NULL, DEFAULT FALSE` | Flag if substitute has another slot |
| `conflict_reason` | `TEXT` | `NULL` | Description of detected clash |

#### Table: `section_transfer_requests`
CC-submitted student transfer between sections.
| Column | Type | Constraints | Description |
| :--- | :--- | :--- | :--- |
| `id` | `UUID` | `PRIMARY KEY, DEFAULT gen_random_uuid()` | Transfer request ID |
| `student_id` | `UUID` | `NOT NULL, REFERENCES students(id) ON DELETE CASCADE` | Student to transfer |
| `from_class_id` | `VARCHAR(100)` | `NOT NULL, REFERENCES academic_classes(id) ON DELETE RESTRICT` | Origin class section |
| `to_class_id` | `VARCHAR(100)` | `NOT NULL, REFERENCES academic_classes(id) ON DELETE RESTRICT` | Destination class section |
| `reason` | `TEXT` | `NOT NULL` | Reason for transfer |
| `status` | `VARCHAR(20)` | `NOT NULL, DEFAULT 'PENDING', CHECK (status IN ('PENDING','APPROVED','REJECTED'))` | Workflow decision |
| `requested_by` | `UUID` | `NOT NULL, REFERENCES staff_accounts(id) ON DELETE RESTRICT` | Origin CC staff ID |
| `requested_at` | `TIMESTAMPTZ` | `NOT NULL, DEFAULT NOW()` | Request timestamp |
| `reviewed_by` | `UUID` | `NULL, REFERENCES staff_accounts(id) ON DELETE SET NULL` | HOD reviewer |
| `reviewed_at` | `TIMESTAMPTZ` | `NULL` | Decision timestamp |
| `effective_date` | `DATE` | `NULL` | Set by HOD upon approval |
| `rejection_reason` | `TEXT` | `NULL` | Set by HOD if rejected |

#### Table: `audit_events`
Immutable institution-wide audit trail.
| Column | Type | Constraints | Description |
| :--- | :--- | :--- | :--- |
| `id` | `UUID` | `PRIMARY KEY, DEFAULT gen_random_uuid()` | Audit record ID |
| `action` | `VARCHAR(100)` | `NOT NULL` | Action code (e.g. `'ACCEPT_ATTENDANCE'`, `'CC_EDIT'`) |
| `target_type` | `VARCHAR(50)` | `NOT NULL` | Entity type (e.g. `'ATTENDANCE_SESSION'`, `'MEMBERSHIP'`) |
| `target_id` | `VARCHAR(100)` | `NOT NULL` | Primary key of target entity |
| `actor_id` | `UUID` | `NOT NULL, REFERENCES staff_accounts(id) ON DELETE RESTRICT` | Operating user ID |
| `actor_name` | `VARCHAR(255)` | `NOT NULL` | Operating user full name |
| `actor_role` | `VARCHAR(20)` | `NOT NULL` | Role active during action |
| `timestamp` | `TIMESTAMPTZ` | `NOT NULL, DEFAULT NOW()` | Authoritative server timestamp |
| `details` | `JSONB` | `NOT NULL, DEFAULT '{}'` | Before/after state snapshot & payload |
| `reason` | `TEXT` | `NULL` | Justification note |
| `ip_address` | `VARCHAR(45)` | `NULL` | Client IPv4 / IPv6 address |

#### Table: `sync_operations`
Tracks mobile offline idempotency operations.
| Column | Type | Constraints | Description |
| :--- | :--- | :--- | :--- |
| `id` | `UUID` | `PRIMARY KEY, DEFAULT gen_random_uuid()` | Internal sync ID |
| `client_operation_id`| `UUID` | `NOT NULL, UNIQUE` | Mobile client UUID idempotency key |
| `staff_id` | `UUID` | `NOT NULL, REFERENCES staff_accounts(id) ON DELETE CASCADE` | Submitting faculty |
| `entity_type` | `VARCHAR(50)` | `NOT NULL` | e.g. `'ATTENDANCE_SUBMISSION'` |
| `entity_id` | `VARCHAR(100)` | `NOT NULL` | Server entity ID produced |
| `status` | `VARCHAR(20)` | `NOT NULL, CHECK (status IN ('SUCCESS','CONFLICT','FAILED'))` | Ingestion status |
| `error_message` | `TEXT` | `NULL` | Diagnostic details on failure |
| `processed_at` | `TIMESTAMPTZ` | `NOT NULL, DEFAULT NOW()` | Processing timestamp |

---

## 4. Entity-Relationship (ER) Diagram

```mermaid
erDiagram
    COLLEGES ||--o{ DEPARTMENTS : contains
    DEPARTMENTS ||--o{ STAFF_ACCOUNTS : employs
    DEPARTMENTS ||--o{ DEPARTMENT_MEMBERSHIPS : receives
    STAFF_ACCOUNTS ||--o{ DEPARTMENT_MEMBERSHIPS : requests
    DEPARTMENTS ||--o{ ACADEMIC_CLASSES : operates
    STAFF_ACCOUNTS ||--o{ CLASS_COORDINATOR_ASSIGNMENTS : assigned_as_cc
    ACADEMIC_CLASSES ||--o{ CLASS_COORDINATOR_ASSIGNMENTS : coordinated_by

    STUDENTS ||--o{ STUDENT_CLASS_MEMBERSHIPS : possesses
    ACADEMIC_CLASSES ||--o{ STUDENT_CLASS_MEMBERSHIPS : enrolls
    DEPARTMENTS ||--o{ SUBJECTS : offers

    STAFF_ACCOUNTS ||--o{ FACULTY_TEACHING_ASSIGNMENTS : teaches
    ACADEMIC_CLASSES ||--o{ FACULTY_TEACHING_ASSIGNMENTS : receives_teaching
    SUBJECTS ||--o{ FACULTY_TEACHING_ASSIGNMENTS : curriculum

    ACADEMIC_CLASSES ||--o{ ATTENDANCE_SESSIONS : records_for
    SUBJECTS ||--o{ ATTENDANCE_SESSIONS : subject_session
    STAFF_ACCOUNTS ||--o{ ATTENDANCE_SESSIONS : marks
    STAFF_ACCOUNTS ||--o{ ATTENDANCE_SESSIONS : regular_teacher

    ATTENDANCE_SESSIONS ||--o{ ATTENDANCE_RECORDS : contains
    STUDENTS ||--o{ ATTENDANCE_RECORDS : attendance_for
    STUDENT_CLASS_MEMBERSHIPS ||--o{ ATTENDANCE_RECORDS : verified_by

    ATTENDANCE_SESSIONS ||--|| CC_EDIT_ALLOWANCES : governs
    ATTENDANCE_SESSIONS ||--o{ CC_ATTENDANCE_EDITS : logs_edits
    STUDENTS ||--o{ CC_ATTENDANCE_EDITS : student_edited

    STAFF_ACCOUNTS ||--o{ FACULTY_AVAILABILITIES : logs_leave
    ACADEMIC_CLASSES ||--o{ FACULTY_SUBSTITUTIONS : class_covered
    STAFF_ACCOUNTS ||--o{ FACULTY_SUBSTITUTIONS : substitute_teacher
    FACULTY_SUBSTITUTIONS ||--o{ ATTENDANCE_SESSIONS : links_to_session

    STUDENTS ||--o{ SECTION_TRANSFER_REQUESTS : transferred
    ACADEMIC_CLASSES ||--o{ SECTION_TRANSFER_REQUESTS : from_class
    ACADEMIC_CLASSES ||--o{ SECTION_TRANSFER_REQUESTS : to_class

    STAFF_ACCOUNTS ||--o{ AUDIT_EVENTS : performs_action
    STAFF_ACCOUNTS ||--o{ SYNC_OPERATIONS : submits_offline_ops

    COLLEGES {
        UUID id PK
        VARCHAR name
        VARCHAR code UK
        VARCHAR timezone
    }
    DEPARTMENTS {
        VARCHAR id PK
        VARCHAR name
        VARCHAR code UK
        VARCHAR dept_code UK
    }
    STAFF_ACCOUNTS {
        UUID id PK
        VARCHAR staff_id UK
        VARCHAR full_name
        VARCHAR email UK
        VARCHAR system_role
        VARCHAR home_department_id FK
    }
    ACADEMIC_CLASSES {
        VARCHAR id PK
        VARCHAR department_id FK
        INT year
        VARCHAR section
        VARCHAR label
    }
    STUDENTS {
        UUID id PK
        VARCHAR reg_no UK
        VARCHAR full_name
        VARCHAR email UK
    }
    STUDENT_CLASS_MEMBERSHIPS {
        UUID id PK
        UUID student_id FK
        VARCHAR class_id FK
        BOOLEAN is_active
        DATE joined_at
        DATE left_at
    }
    ATTENDANCE_SESSIONS {
        VARCHAR id PK
        VARCHAR class_id FK
        VARCHAR subject_id FK
        UUID faculty_id FK
        UUID regular_faculty_id FK
        VARCHAR period_id
        DATE session_date
        VARCHAR academic_status
    }
    ATTENDANCE_RECORDS {
        UUID id PK
        VARCHAR session_id FK
        UUID student_id FK
        UUID membership_id FK
        VARCHAR status
        VARCHAR remarks
    }
    CC_EDIT_ALLOWANCES {
        VARCHAR session_id PK,FK
        INT max_edits
        INT used_edits
    }
```

---

## 5. Authentication, Role Scope & Authorization Matrix

### 5.1 Authentication Design
- **Credentials & Hashing**: Staff passwords hashed with **Argon2id** (Memory: 64MB, Iterations: 3, Parallelism: 4).
- **Session Tokens**: Dual-token standard:
  - **Access Token**: Short-lived JWT (15 minutes). Payload contains: `{ sub: staff_account_id, staffId: 'FAC001', role: 'FACULTY', deptId: 'dept-cse', membershipStatus: 'APPROVED' }`.
  - **Refresh Token**: Long-lived (7 days in mobile secure storage / HttpOnly secure cookie). Stored in Redis with automatic rotation and revocation on logout.
- **Independence from Frontend Route Guards**: The backend validates tokens and scopes on every single API request. Client-supplied headers, form bodies, or claims regarding role, department, or edit allowances are ignored.

### 5.2 Separation of Role from Scope

```
ROLE: Institutional designation tier (PRINCIPAL, HOD, FACULTY)
SCOPE: Operational boundary over entities (COLLEGE_WIDE, DEPARTMENT_WIDE, CLASS_ASSIGNED, SESSION_ONLY)
```

1. **PRINCIPAL / ADMIN**:
   - **Scope**: Entire College (all 10 departments).
   - **Permission Boundary**: Strictly **READ-ONLY** for all operational attendance records, student rosters, classes, and timetables. Blocked from attendance marking, review approvals, substitutions, and class creation.
2. **HEAD OF DEPARTMENT (HOD)**:
   - **Scope**: Strictly the assigned home department (`home_department_id`).
   - **Permission Boundary**: Full operational authority over department classes, timetables, substitute assignments, registration approvals, transfer approvals, and attendance sign-off. Blocked from modifying classes or sessions of other departments (cross-department teaching sessions are signed off by the teaching department HOD).
3. **FACULTY**:
   - **Scope**: Assigned teaching sessions only.
   - **Permission Boundary**: Can take roll call and submit/resubmit attendance *only* for teaching assignments where they are assigned as regular or substitute faculty for that date and period.
4. **CLASS COORDINATOR (CC)**:
   - **Scope**: Faculty + Assigned Class Section (`class_id`).
   - **Permission Boundary**: Inherits Faculty rights + Class Roster management (Excel import, student addition, deactivation), Section Transfer submission, and Attendance Oversight with a strict maximum of 2 edit rounds per session.
5. **PENDING / REJECTED Membership**:
   - **Scope**: None.
   - **Permission Boundary**: Blocked from all operational endpoints. Can only view membership status and profile.

### 5.3 Fine-Grained Authorization Matrix

| Domain Action | HTTP Endpoint | Required Role | Required Entity Scope & Conditions | Enforced Guard Rule |
| :--- | :--- | :--- | :--- | :--- |
| **Login / Session Refresh** | `POST /auth/login` | Any Registered Staff | Unrestricted | Verifies password; returns active role & membership status. |
| **Approve Faculty Registration** | `POST /memberships/:id/approve` | `HOD` | Department Scope (`membership.dept_id == actor.dept_id`) | Only HOD of applied department can approve. |
| **Reject Faculty Registration** | `POST /memberships/:id/reject` | `HOD` | Department Scope (`membership.dept_id == actor.dept_id`) | Mandatory non-empty rejection reason required. |
| **Submit Roll-Call Attendance** | `POST /attendance/sessions` | `FACULTY` (or `CC`) | Session Scope: Timetabled regular faculty OR active substitute | Server verifies valid roster completion; status becomes `SUBMITTED`. |
| **Resubmit Rejected Attendance** | `POST /attendance/sessions/:id/resubmit` | `FACULTY` (or `CC`) | Session Scope: Originating marking faculty; status == `REJECTED` | Status becomes `RESUBMITTED`; rejection reason cleared. |
| **CC Edit Attendance (Round 1/2)**| `PATCH /attendance/sessions/:id/cc-edit` | `FACULTY` + `isCC` | Class Scope: Actor must be appointed CC for session's `class_id` | Verifies `used_edits < 2`; no-op edits consume 0 rounds; rejects if `FINAL`. |
| **HOD Review: Accept Attendance** | `POST /reviews/:id/accept` | `HOD` | Department Scope: Session department == HOD department | Transitions status to `ACCEPTED`; logs audit trail. |
| **HOD Review: Reject Attendance** | `POST /reviews/:id/reject` | `HOD` | Department Scope: Session department == HOD department | Mandatory non-empty rejection reason; transitions to `REJECTED`. |
| **HOD Edit Attendance Window** | `PATCH /reviews/:id/edit` | `HOD` | Department Scope + Open Window (`now <= following_period.end`) | Rejects if past window or status == `FINAL`; does NOT consume CC allowance. |
| **Lock Attendance to FINAL** | `POST /attendance/sessions/:id/finalize` | System / HOD | Department Scope: Status must be `ACCEPTED` | Transitions to `FINAL`; permanently locks records against any future edits. |
| **Assign Class Coordinator** | `POST /classes/:id/coordinator` | `HOD` | Department Scope: Class must belong to HOD department | Assigns faculty as CC; updates `class_coordinator_assignments`. |
| **Import Students Roster** | `POST /classes/:id/import` | `FACULTY` + `isCC` | Class Scope: Actor must be appointed CC for class | Validates CSV/Excel columns; creates staging import session. |
| **Request Section Transfer** | `POST /transfers/request` | `FACULTY` + `isCC` | Class Scope: Student must be in CC's current active roster | Submits request; origin CC verified. |
| **Approve Section Transfer** | `POST /transfers/:id/approve` | `HOD` | Department Scope: Both origin & target class in HOD dept | Sets `effective_date`; schedules membership cutover. |
| **Assign Faculty Substitute** | `POST /substitutions/assign` | `HOD` | Department Scope: Absent faculty & session in HOD dept | Manual assignment; emits conflict warning if substitute is busy. |
| **View Principal Executive View** | `GET /principal/*` | `PRINCIPAL` | College-wide Scope | Read-only aggregates; all mutation endpoints strictly reject with HTTP 403. |
| **Principal Mutate Attempt** | Any `POST/PUT/PATCH/DELETE` | `PRINCIPAL` | Any Scope | **BLOCKED (HTTP 403 Forbidden)**: Principal has strictly read-only access. |

---

## 6. Attendance Domain Model & Academic Lifecycle

### 6.1 Status Vocabulary & Percentage Calculation
- **Permitted Roll-Call Statuses**: Exactly `'P'` (Present), `'A'` (Absent), and `'OD'` (On Duty).
- **Mandatory Present Count Rule**: On Duty (`'OD'`) strictly counts as Present for official attendance percentages:
  $$\text{Official Attendance Rate (\%)} = \min\left(100, \max\left(0, \text{round}\left(\frac{\text{Present} + \text{OD}}{\text{Total Eligible Students}} \times 100\right)\right)\right)$$
- **Server-Side Roster Completion Validation**:
  - The client may provide convenience buttons (e.g. *"Mark All Present"* or *"Mark All Absent"*).
  - The backend server enforces that **every single active enrolled student** in the class membership ledger for that session date has an explicit status assigned (`P`, `A`, or `OD`).
  - If any student is missing or unassigned, the server rejects the submission with HTTP 422 Unprocessable Entity (`UNMARKED_STUDENTS_IN_ROSTER`).

### 6.2 Double-Period & Laboratory Session Representation
1. **Curriculum Modeling**: Laboratory sessions and double-period blocks span two consecutive periods (e.g. P1–P2 or P3–P4).
2. **Database Representation**:
   - The timetable slot defines `is_lab = TRUE` and linked periods (e.g., `period_id = 'P3'`, `secondary_period_id = 'P4'`).
   - The faculty conducts a single roll call.
   - The server atomically writes two records in `attendance_sessions` sharing the same `session_group_id`, or writes a single unified session with `period_count = 2`.
   - In reporting calculations, double periods contribute **2 session weights** to total student session counts.

### 6.3 Academic Attendance Lifecycle State Machine

```mermaid
stateDiagram-v2
    [*] --> DRAFT : Faculty opens roll-call roster
    DRAFT --> SUBMITTED : Faculty submits verified roster
    
    SUBMITTED --> ACCEPTED : HOD approves submission
    SUBMITTED --> REJECTED : HOD rejects (Mandatory reason required)
    
    REJECTED --> RESUBMITTED : Faculty corrects roster & resubmits
    
    RESUBMITTED --> ACCEPTED : HOD approves corrected roster
    RESUBMITTED --> REJECTED : HOD rejects again (New reason required)
    
    ACCEPTED --> FINAL : HOD editing window closes OR Daily cron at 15:30
    
    FINAL --> [*] : Permanent Immutability (Read-Only)
```

- **Rejection Enforcement**: HOD rejection strictly requires a non-empty, non-whitespace string in `rejection_reason`.
- **Immutability of `FINAL`**: Once a session reaches `FINAL`, all mutation endpoints (`PATCH`, `PUT`, `DELETE`) reject requests with HTTP 403 Forbidden (`SESSION_LOCKED_FINAL`).

---

## 7. Centralized Period Schedule & Temporal Window Rules

### 7.1 Authoritative 8-Period Schedule Specification
The system implements the centralized college schedule with **exactly eight teaching periods** spanning 08:30 to 15:30 IST, with morning tea and lunch breaks. No period counts or times are invented.

| Slot ID | Slot Label | Period Type | Start Time (IST) | End Time (IST) | Duration (min) | Teaching Period? |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| **P1** | Period 1 | `PERIOD` | **08:30** | **09:20** | 50 min | **Yes (1)** |
| **P2** | Period 2 | `PERIOD` | **09:20** | **10:10** | 50 min | **Yes (2)** |
| **P3** | Period 3 | `PERIOD` | **10:10** | **11:00** | 50 min | **Yes (3)** |
| **BREAK**| Tea Break | `BREAK` | **11:00** | **11:15** | 15 min | No |
| **P4** | Period 4 | `PERIOD` | **11:15** | **12:00** | 45 min | **Yes (4)** |
| **P5** | Period 5 | `PERIOD` | **12:00** | **12:45** | 45 min | **Yes (5)** |
| **LUNCH**| Lunch Break | `LUNCH` | **12:45** | **13:15** | 30 min | No |
| **P6** | Period 6 | `PERIOD` | **13:15** | **14:00** | 45 min | **Yes (6)** |
| **P7** | Period 7 | `PERIOD` | **14:00** | **14:45** | 45 min | **Yes (7)** |
| **P8** | Period 8 | `PERIOD` | **14:45** | **15:30** | 45 min | **Yes (8)** |

### 7.2 Grace Period & HOD Operational Window Calculation
1. **15-Minute Faculty Grace Period**:
   - For period slot $P_i$ starting at $T_{\text{start}}$, faculty can submit without penalty until $T_{\text{start}} + 15\text{ min}$.
   - Example: For P1 (08:30 start), grace period expires at **08:45**. Submissions after 08:45 are accepted but flagged in audit logs as `LATE_SUBMISSION`.
2. **HOD Access & Review Window**:
   - The HOD editing and review window for period $P_i$ remains open **until the conclusion of the following teaching period** $P_{i+1}$.
   - Breaks (Tea Break, Lunch Break) do not count as teaching periods; the window extends to the end of the next actual teaching period.

#### Detailed Window Calculation Table:
| Session Period | Period Start & End | Following Teaching Period | HOD Permitted Window Closes At |
| :--- | :--- | :--- | :--- |
| **P1** | 08:30 – 09:20 | P2 (09:20 – 10:10) | **10:10 IST** |
| **P2** | 09:20 – 10:10 | P3 (10:10 – 11:00) | **11:00 IST** |
| **P3** | 10:10 – 11:00 | P4 (11:15 – 12:00) *(skips 11:00-11:15 Tea Break)*| **12:00 IST** |
| **P4** | 11:15 – 12:00 | P5 (12:00 – 12:45) | **12:45 IST** |
| **P5** | 12:00 – 12:45 | P6 (13:15 – 14:00) *(skips 12:45-13:15 Lunch)* | **14:00 IST** |
| **P6** | 13:15 – 14:00 | P7 (14:00 – 14:45) | **14:45 IST** |
| **P7** | 14:00 – 14:45 | P8 (14:45 – 15:30) | **15:30 IST** |
| **P8** | 14:45 – 15:30 | College Concluded *(No subsequent period)* | **15:30 IST (End of Day)** |

3. **Past Date Lockdown**: Any session from a previous calendar day (`session_date < CURRENT_DATE`) is permanently locked as `FINAL`.

---

## 8. CC Edit Allowance & Immutable Audit System

### 8.1 Class Coordinator (CC) 2-Edit Allowance Rules
The Class Coordinator has oversight over the class roster and can modify attendance records under strict constraints:
1. **Allowance Cap**: Exactly **two (2) distinct modification rounds** permitted per attendance session.
2. **Batch Operation Semantics**: A CC editing 1 student or 15 students in a single modal save operation consumes exactly **one (1) round**.
3. **No-Op Change Rule**: If a CC opens the editor, re-selects the same statuses (`from_status == to_status`), and saves, **zero (0) rounds are consumed**.
4. **HOD Independence**: Edits made by the HOD during the HOD review window do not increment or consume the CC's 2-round allowance.
5. **Concurrency Protection**: Enforced using row-level locking in PostgreSQL:
   ```sql
   -- Executed in an ACID transaction
   SELECT used_edits, max_edits 
   FROM cc_edit_allowances 
   WHERE session_id = $1 
   FOR UPDATE;
   ```

### 8.2 Immutable Audit Trail Architecture
Every state-changing operation in the college generates an immutable record in `audit_events`. Deletions or updates to `audit_events` are blocked by database trigger:
```sql
CREATE OR REPLACE FUNCTION prevent_audit_tampering()
RETURNS TRIGGER AS $$
BEGIN
    RAISE EXCEPTION 'Audit log entries are strictly immutable and cannot be updated or deleted.';
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER trg_protect_audit_events
BEFORE UPDATE OR DELETE ON audit_events
FOR EACH ROW EXECUTE FUNCTION prevent_audit_tampering();
```

---

## 9. Student Roster Management & Section Transfers

### 9.1 Effective-Dated Roster Association
A critical architectural requirement is that **historical attendance records must remain tied to the class membership active at the session date**.
- If a student transfers from **CSE III-A** to **CSE III-B** effective September 28, 2026:
  - Attendance taken on September 22, 2026 reflects the student in CSE III-A.
  - Attendance taken on September 28, 2026 reflects the student in CSE III-B.
- The `student_class_memberships` table enforces this via `joined_at` and `left_at` bounds:
  $$\text{Session Date} \ge \text{joined\_at} \quad \text{AND} \quad (\text{left\_at IS NULL} \;\lor\; \text{Session Date} < \text{left\_at})$$

### 9.2 Section Transfer Workflow
1. **Request Initiation**: CC of the origin class submits `TransferRequest` specifying the target section and reason.
2. **HOD Adjudication**: HOD reviews the request. If approved, HOD selects the `effective_date`.
3. **Atomic Execution**: On the `effective_date`, an atomic database transaction:
   - Sets `left_at = effective_date` on the origin membership.
   - Inserts a new membership record for the target section with `joined_at = effective_date`.
   - Emits audit log entries and notifications to both Class Coordinators.

---

## 10. Faculty Unavailability & Substitution Engine

### 10.1 Unavailability Modeling
- Faculty can declare unavailability via mobile:
  - `FULL_DAY_UNAVAILABLE`: Applies to all 8 periods for that date.
  - `PERIODS_UNAVAILABLE`: Specific period IDs (e.g. `['P3', 'P4']`).
- Unavailability marks the faculty's duty status as `'ON_LEAVE'` or `'BUSY'` on the HOD's substitution workbench.

### 10.2 Substitution Conflict Detection & Manual Decision
- The HOD manually pairs an absent slot with an available department teacher.
- **Clash Detection**: If Candidate Faculty $F$ already has a timetabled slot or an active substitution in that period, the backend returns:
  ```json
  {
    "hasConflictWarning": true,
    "conflictReason": "Prof. D. Suresh is already scheduled for CSE IV-A (Cloud Architecture) during Period 4 in Hall 401."
  }
  ```
- **HOD Decision**: The HOD retains ultimate authority to override the warning if another arrangement exists. The backend logs the override in the audit trail.
- **Session Attribution**: The resulting attendance session preserves both `regular_faculty_id` (timetabled faculty) and `faculty_id` (substitute faculty), with `is_substitute = TRUE`. The permanent weekly timetable is never altered.

---

## 11. Timetable Management & Day Schedule Mapping

### 11.1 Versioned Timetable Architecture
- Timetables are managed by academic year, semester, and department.
- A draft timetable version can be edited without impacting current live classes until the HOD transitions it to `ACTIVE`, archiving previous versions.

### 11.2 Saturday & Holiday Day Mapping
- Colleges frequently designate working Saturdays that follow a specific weekday's schedule (e.g., *"Saturday, Oct 3 follows Tuesday's timetable"*).
- The `saturday_schedules` table stores this configuration:
  - If `is_working_day = TRUE` and `follows_weekday = 'Tuesday'`, the session resolver maps Saturday's teaching assignments to Tuesday's timetable slots.
  - If `is_working_day = FALSE`, expected session counters for that Saturday are zeroed college-wide.

---

## 12. RESTful API Contracts & OpenAPI Specifications

All responses use a standardized JSON wrapper:
```typescript
interface ApiResponse<T> {
  success: boolean;
  data?: T;
  error?: {
    code: string;
    message: string;
    details?: any;
  };
  metadata?: {
    timestamp: string;
    requestId: string;
  };
}
```

### 12.1 Authentication & Membership Endpoints
- `POST /api/v1/auth/login`: Authenticate with `staffId` and `password`.
- `POST /api/v1/auth/register`: Public faculty/HOD registration (sets `membershipStatus: PENDING`).
- `GET /api/v1/auth/me`: Fetch current user, role, and active class coordinator assignment.
- `GET /api/v1/memberships/pending`: Fetch pending membership requests (HOD only, scoped to department).
- `POST /api/v1/memberships/:id/approve`: Approve membership (HOD only).
- `POST /api/v1/memberships/:id/reject`: Reject membership with mandatory `reason` (HOD only).

### 12.2 Attendance Operations Endpoints
- `GET /api/v1/attendance/sessions/today`: List today's sessions for the authenticated faculty.
- `POST /api/v1/attendance/sessions`: Submit a completed roll-call session.
  ```json
  // Request Payload
  {
    "assignmentId": "asg-arun-p1",
    "periodId": "P1",
    "records": [
      { "studentId": "stud-1", "status": "P" },
      { "studentId": "stud-2", "status": "A", "remarks": "Fever" },
      { "studentId": "stud-3", "status": "OD", "remarks": "NSS Camp" }
    ],
    "clientOperationId": "550e8400-e29b-41d4-a716-446655440000"
  }
  ```
- `POST /api/v1/attendance/sessions/:id/resubmit`: Resubmit a rejected session after correction.
- `PATCH /api/v1/attendance/sessions/:id/cc-edit`: CC batch edit (max 2 rounds, class scope).
  ```json
  // Request Payload
  {
    "edits": [
      { "studentId": "stud-2", "toStatus": "P" }
    ]
  }
  // Response on Limit Exceeded (HTTP 409 Conflict)
  {
    "success": false,
    "error": {
      "code": "CC_EDIT_LIMIT_EXCEEDED",
      "message": "Class Coordinator edit allowance exhausted (2/2 rounds consumed)."
    }
  }
  ```

### 12.3 HOD Review & Administrative Endpoints
- `GET /api/v1/reviews/pending`: List department sessions awaiting review.
- `POST /api/v1/reviews/:id/accept`: Accept attendance session (HOD only).
- `POST /api/v1/reviews/:id/reject`: Reject attendance session with mandatory `reason`.
- `PATCH /api/v1/reviews/:id/edit`: HOD window edit (open until end of following period).

### 12.4 Principal Executive Read-Only Endpoints
- `GET /api/v1/principal/metrics`: College-wide dashboard summary metrics.
- `GET /api/v1/principal/departments`: 10-department operational status directory.
- `GET /api/v1/principal/attendance`: Filterable college-wide session logs.
- `GET /api/v1/principal/reports/condonation`: Institutional attendance shortage (<75%) audit list.

---

## 13. Offline Synchronization & Idempotency Architecture

### 13.1 Offline Sync Protocol
1. **Client-Side Queue**: When the mobile app is offline (e.g. poor classroom Wi-Fi), operations are persisted in local AsyncStorage with a unique UUIDv4 `client_operation_id`.
2. **Idempotency Guarantee**: Upon reconnection, the mobile app replays requests to `POST /api/v1/sync/batch`.
3. **Server Deduplication**:
   - The server queries `sync_operations` for the given `client_operation_id`.
   - If the operation was already processed, the server returns the cached response without re-executing logic or consuming edit allowances.
4. **Academic Status vs Sync Status**:
   - `academic_status` (`DRAFT`, `SUBMITTED`, `ACCEPTED`, `FINAL`) represents institutional review workflow.
   - `sync_status` (`LOCAL`, `PENDING_SYNC`, `SYNCED`, `SYNC_FAILED`) represents transport state.
   - These two concerns are maintained independently.

---

## 14. Event-Driven Notifications & Reporting Aggregates

### 14.1 Notification Delivery Rules
- **Faculty Alerts**: Triggered when HOD accepts or rejects a submitted session (contains rejection reason).
- **HOD Alerts**: Triggered when a faculty submits attendance, a new registration occurs, or a CC requests a student transfer.
- **Principal Aggregate Alerts**: The Principal **never** receives alerts for individual class submissions. The Principal receives institution-level event digests:
  - Daily college completion summary at 15:35 IST (e.g., *"College attendance completion reached 98.4% across 10 departments"*).
  - Monthly condonation alerts identifying students below 75% attendance.

### 14.2 Department Completion Calculation
$$\text{Department Completion Rate (\%)} = \frac{\text{Submitted Sessions} + \text{Accepted Sessions} + \text{Final Sessions}}{\text{Expected Timetable Sessions up to Current Period}} \times 100$$

---

## 15. Security, Threat Mitigation & Row-Level Protection

### 15.1 Threat Checklist & Security Mitigations

| Threat Vector | Attack Scenario | Backend Security Mitigation |
| :--- | :--- | :--- |
| **Insecure Direct Object Reference (IDOR)** | Faculty modifies session ID belonging to another department. | Service layer validates session ownership against verified staff ID and assigned teaching slots. |
| **Privilege Escalation** | Regular faculty attempts to call CC oversight or HOD review endpoints. | Scope middleware checks database role and active CC assignments; denies access with HTTP 403. |
| **Principal Mutation Bypass** | Malicious client calls attendance submit endpoint with Principal token. | Security guard rejects any mutation request from a Principal account with HTTP 403. |
| **Tampering with Edit Limits** | CC sends client payload claiming `usedEdits: 0`. | Client edit counters are ignored; server authoritative count is queried and locked via `SELECT ... FOR UPDATE`. |
| **Backdated Session Injection** | Faculty attempts to submit attendance for a past date. | Server enforces that submission date matches server `CURRENT_DATE`; rejects backdated submissions. |
| **SQL Injection** | SQL payload injected in student search or remarks. | Parameterized queries enforced via Prisma/Kysely; no raw string concatenation. |

---

## 16. Database Migrations, Mock Mapping & Comprehensive Test Strategy

### 16.1 Seed Data Mapping from Existing Frontend Mocks

| Frontend Mock Object | Source File | Target Database Table | Initial Migration Action |
| :--- | :--- | :--- | :--- |
| `INITIAL_DEPARTMENTS` | `src/data/seedData.ts` | `departments` | Seed 10 academic departments with exact codes and colors. |
| `INITIAL_MOCK_USERS` | `src/mock/users.ts` | `staff_accounts` | Seed default accounts (`ADM001`, `HOD001`, `FAC001`, `CC001`). |
| `INITIAL_HOD_CLASSES` | `src/services/mock/mockHODService.ts` | `academic_classes` | Seed Year 1–4 classes for CSE, IT, ECE. |
| `COLLEGE_PERIODS` | `src/utils/periodSchedule.ts` | System Config | Seed exactly 8 teaching periods spanning 08:30–15:30. |
| `INITIAL_TEACHING_ASSIGNMENTS` | `src/services/mock/mockTeachingService.ts` | `faculty_teaching_assignments` | Seed assignments including cross-department teaching (CSE in ECE). |
| `generateStudentsForSection` | `src/data/seedData.ts` | `students` & `student_class_memberships` | Seed student rosters with exact 12-digit registration numbers. |

### 16.2 Test Matrix for Backend Verification

| Test Category | Target Workflow | Success Verification Criteria |
| :--- | :--- | :--- |
| **Unit Tests** | Attendance Rate Formula | Verifies $OD + Present$ counts as Present; validates $100\%$ and $0\%$ edge cases. |
| **Unit Tests** | Temporal Window Resolver | Verifies P1 HOD window closes at 10:10 IST; verifies P3 window skips tea break and closes at 12:00 IST. |
| **Integration Tests** | CC 2-Edit Allowance | Batch editing 3 students consumes 1 round; no-op edit consumes 0 rounds; 3rd round throws HTTP 409. |
| **Integration Tests** | Roster Incompletion | Omitting 1 student from a 45-student roster triggers HTTP 422 `UNMARKED_STUDENTS_IN_ROSTER`. |
| **Security Tests** | Principal Mutation Rejection | Verifies all write operations (`POST`, `PATCH`, `DELETE`) fail with HTTP 403 for Principal credentials. |
| **Concurrency Tests** | Parallel CC Edits | Simultaneous parallel requests do not exceed the 2-edit allowance cap. |
| **Lifecycle Tests** | Terminal Immutability | Verifies session with status `FINAL` rejects any modification by Faculty, CC, or HOD. |

---

## 17. Unresolved Business Assumptions & Future Roadmap

The following operational assumptions are documented for institutional sign-off prior to production deployment:
1. **Lab Roll-Call Grouping**: Whether 3-hour laboratory sessions require roll call once per lab session (default assumption) or once per academic period slot.
2. **Timetable Upload Format**: The exact CSV/Excel column structure for institutional timetable imports has not been standardized by college administration; a flexible schema mapper is designed.
3. **Condonation Shortage Boundary**: 75% attendance is modeled as the default shortage threshold per Anna University / AICTE regulations; institutional condonation approval workflows remain manual.
4. **Emergency Closure Protocol**: Centralized holiday override mechanism for unexpected weather or government-declared holidays requires future administrative dashboard tooling.

---

*End of Phase 8 Backend Architecture & Database Design Specification.*
