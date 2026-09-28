# Phase 9: Backend Implementation Plan & Architectural Assessment

**System Scope:** Single-College Campus ERP Attendance Management System  
**Document Version:** 1.0.0  
**Status:** In Progress / Active Implementation Plan  
**Target Environment:** Node.js (TypeScript) + Fastify + PostgreSQL (Prisma ORM)  
**Authoritative Timezone:** Asia/Kolkata (IST, UTC+05:30)

---

## 1. Executive Summary & Assessment

This document serves as the implementation blueprint for **Phase 9: Backend Implementation**, building upon the approved Phase 8 specification in `docs/BACKEND_ARCHITECTURE_AND_DATABASE_DESIGN.md`.

### 1.1 Source of Truth & Repository Boundaries
- **Frontend / Client**: React Native (Expo SDK 57 + TypeScript) residing in `src/`, currently executing with a zero-backend mock architecture (`src/services/mock/`).
- **Target Backend**: Modular Monolith Node.js/TypeScript application powered by **Fastify**, residing in `server/`, communicating via versioned REST API (`/api/v1/*`).
- **Data Persistence**: PostgreSQL 16 schema containing 25 normalized relational tables managed via **Prisma ORM**.
- **Mock Mode Preservation Guarantee**: The existing frontend mock mode is fully preserved and remains the active default (`EXPO_PUBLIC_USE_BACKEND=false`). Introducing the backend does not alter, delete, or break mock services, seed data, or the existing 18 integration tests.

---

## 2. ORM & Query Layer Decision: Prisma ORM vs. Kysely

### 2.1 Comparative Analysis

| Evaluation Metric | Prisma ORM | Kysely |
| :--- | :--- | :--- |
| **Schema Definition** | Declarative `schema.prisma` single source of truth for all 25 tables, enums, indexes, and relations. | Manual TypeScript interfaces for each table, or generated via external introspection tool. |
| **Migration Workflow** | Native `prisma migrate dev` generates deterministic, version-controlled SQL files with rollback/deploy parity. | Requires external migration runner (e.g. custom scripts, Umzug, or db-migrate). |
| **Type Generation** | Auto-generates exact models, payload types, relation includes, and filter DTOs on every migration. | Generates types only if DB is running and inspected via `kysely-codegen`. |
| **Transaction Semantics** | Interactive transactions `prisma.$transaction(async (tx) => { ... })` with configurable isolation levels. | Strong transaction support via `db.transaction().execute()`. |
| **Concurrency Control (`SELECT ... FOR UPDATE`)** | Supported seamlessly via `prisma.$queryRaw` or `$executeRaw` within an interactive transaction. | First-class SQL builder syntax for `forUpdate()`. |
| **Team Maintainability & Learning Curve** | High consistency with TypeScript; minimal SQL boilerplate for nested relations (e.g. sessions with records and student details). | Steeper boilerplate for relational joins; more verbose query construction. |

### 2.2 Decision & Rationale
**Primary Selection: Prisma ORM**
- **Single Source of Truth**: The Phase 8 design requires 25 normalized tables with rich foreign-key relationships. Prisma's declarative schema cleanly represents all models, composite keys, cascades, and check constraints in one place (`prisma/schema.prisma`).
- **Deterministic SQL Migrations**: Produces clean, reviewable SQL migrations in `prisma/migrations/` that can be inspected and executed in any standard PostgreSQL environment.
- **Narrowly Justified Exception for Raw SQL**: Where PostgreSQL-specific locking semantics are required (specifically `SELECT ... FOR UPDATE` during the CC edit allowance concurrency check to prevent race conditions on the 2-edit limit), Prisma's `$queryRaw` / `$executeRaw` will be used within `prisma.$transaction`. No secondary ORM is needed.

---

## 3. Phased Implementation Roadmap

```mermaid
flowchart LR
    Step1["1. Architecture Assessment\n& Implementation Plan"] --> Step2["2. Fastify Server Foundation\n(Env, Logging, Errors, Health)"]
    Step2 --> Step3["3. Prisma Schema & Migrations\n(25 Tables, Seeds, DTOs)"]
    Step3 --> Step4["4. Auth & Authorization Engine\n(Argon2/Bcrypt, JWT, Role Scope)"]
    Step4 --> Step5["5. Attendance Domain Engine\n(8 Periods, OD Present, Lifecycle)"]
    Step5 --> Step6["6. CC Edit & Substitution Engine\n(2 Edits, Batch, Audit Log)"]
    Step6 --> Step7["7. Fastify REST API Routes\n(V1 Modular Monolith Plugins)"]
    Step7 --> Step8["8. Automated Test Suite\n(Auth, Roles, Edit Limits, Lifecycle)"]
    Step8 --> Step9["9. Frontend API Adapter &\nDocumentation Update"]
```

---

## 4. Preserved Rules & Domain Logic

1. **Centralized 8-Period Schedule**:
   - P1: 08:30 – 09:20
   - P2: 09:20 – 10:10
   - P3: 10:10 – 11:00
   - Tea Break: 11:00 – 11:15 (Non-teaching)
   - P4: 11:15 – 12:00
   - P5: 12:00 – 12:45
   - Lunch Break: 12:45 – 13:15 (Non-teaching)
   - P6: 13:15 – 14:00
   - P7: 14:00 – 14:45
   - P8: 14:45 – 15:30
   - Bound: 08:30 to 15:30. No period timings or counts are invented.
2. **On Duty (OD) Rule**:
   - OD counts as Present in all calculations:
     $$\text{Attendance Rate} = \min\left(100, \max\left(0, \text{round}\left(\frac{\text{Present} + \text{OD}}{\text{Total Students}} \times 100\right)\right)\right)$$
3. **Roster Completion**: Every student in the class roster must have a status (`P`, `A`, or `OD`). Missing entries block submission with HTTP 422.
4. **Academic Lifecycle**: `DRAFT` $\to$ `SUBMITTED` $\to$ `REJECTED` $\to$ `RESUBMITTED` $\to$ `ACCEPTED` $\to$ `FINAL`. `FINAL` is permanently immutable.
5. **HOD Operational Window**: Open until the end of the following teaching period (skips tea and lunch breaks).
6. **CC 2-Edit Allowance**: Max 2 rounds per session. Multi-student batch = 1 round. No-op = 0 rounds. HOD edits do not consume CC allowance.
7. **Principal Read-Only Access**: Complete college-wide visibility; all write mutations fail with HTTP 403 Forbidden.
8. **Pending/Rejected Accounts**: Zero operational access.

---

## 5. Explicitly Flagged Unresolved Institutional Decisions

The following 4 operational questions from Phase 8 are documented for institutional policy sign-off:

1. **Lab Roll-Call Policy**:
   - *Status*: Scaffolding implements single roll call covering double-period lab slots (e.g. P1-P2 or P3-P4) with double report weight. Configurable via `is_lab` flag.
2. **Timetable Import Format**:
   - *Status*: Flexible schema mapper designed. Standard college CSV/Excel template format awaits administrative confirmation.
3. **Condonation Policy**:
   - *Status*: Modeled at 75% threshold per AICTE/Anna University guidelines for reporting shortage warnings (`SHORTAGE`). Condonation fine collection/waiver workflows remain manual.
4. **Emergency Holiday Overrides**:
   - *Status*: Scaffolding supports `saturday_schedules` weekday timetable mapping and administrative holiday flags; emergency retroactive cancellation policies await institutional guideline.

---

## 6. Verification and Test Verification Strategy

1. **Automated Integration Tests**: Existing 18 tests in `scripts/test-integration.js` must pass throughout.
2. **Backend Automated Tests**: Dedicated Node.js test suite exercising:
   - Auth success/failure & token generation.
   - Route authorization guards for Principal, HOD, Faculty, CC, and Pending users.
   - Attendance lifecycle transitions & immutability.
   - OD present calculation & roster completion.
   - CC edit allowance, batch editing, and no-op changes.
   - HOD review window calculation & rejection reason requirement.
   - Idempotency key replay.
3. **TypeScript Compilation**: `npx tsc --noEmit` must pass with zero errors across the entire codebase.
