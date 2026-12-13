# Campus ERP — Faculty Attendance Management Module

A collaborative faculty attendance module within a wider institutional ERP ecosystem. The module is being developed for structured academic attendance, faculty workflows, departmental review and institutional oversight.

> **Project status:** In development and testing. The backend and database foundation are present, but several frontend workflows are still being migrated from mock services to live APIs. This repository should not be treated as a production-ready institutional attendance system.

## Scope

This repository focuses on the faculty attendance module. It is not the complete ERP for the institution and does not represent the separate QPGen, CCR/CCMS or every branch-level system.

The repository also contains an experimental `overall-admin/` application. It is a separate integration surface and should be assessed independently from the attendance module before any deployment.

## Technology Stack

| Layer | Technology |
|---|---|
| Mobile frontend | React Native, Expo, TypeScript |
| API backend | Node.js, Fastify, TypeScript |
| Data access | Prisma ORM |
| Primary database | PostgreSQL |
| Authentication | JWT-based access and refresh tokens |
| Client persistence | AsyncStorage for client-side session/local state |
| Testing | Node.js test scripts and HTTP integration tests |

The frontend package still contains Supabase dependencies and environment placeholders from the earlier implementation. The current backend architecture uses PostgreSQL through Prisma; verify any remaining legacy Supabase usage before removing those dependencies or configuration values.

## Main Capabilities

### Role-based workflows

The application is structured around the following roles:

- **Faculty:** teaching assignments, attendance marking, submission and attendance history.
- **Class Coordinator (CC):** class roster and student administration, attendance oversight and permitted correction workflows.
- **Head of Department (HOD):** departmental review, membership approvals, class/CC assignments, substitutions and academic administration.
- **Principal:** college-level read-only attendance oversight.
- **Super Admin:** broader system and institutional administration.

Availability varies by screen and integration stage. A role or screen existing in the codebase does not necessarily mean its complete workflow is connected to the backend.

### Attendance domain

The backend contains domain logic and API workflows for:

- Eight teaching periods.
- Present, Absent and On Duty (OD) attendance states, with OD included as present in attendance-rate calculations.
- Roster-completion validation before submission.
- Attendance lifecycle: draft, submitted, accepted/rejected, resubmitted and final.
- HOD review and rejection reasons.
- CC correction limits, including two edit rounds and no-op protection.
- Final-session immutability.
- Substitute assignments and availability records.
- Transfers and audit events.
- Asia/Kolkata institutional time handling.

Some rules are represented in domain helpers but are not yet enforced end-to-end in every live route. In particular, effective timetable resolution, grace-period enforcement and substitute authorization require further integration and verification.

## Architecture

```text
ERP-PVT/
├── frontend/                 # Expo / React Native application
│   └── src/
│       ├── screens/          # Faculty, CC, HOD, Principal and Super Admin screens
│       ├── services/         # API clients, adapters and legacy/mock services
│       └── ...
├── backend/                  # Fastify API
│   ├── prisma/               # Prisma schema, migrations and seed
│   ├── src/
│   │   ├── routes/           # Auth, attendance, reviews, classes, etc.
│   │   ├── domain/            # Schedule, calculations, lifecycle and edit rules
│   │   ├── middleware/        # Authentication and authorization
│   │   └── storage/           # Repository implementations
│   └── scripts/              # Backend test and database utilities
├── overall-admin/            # Separate experimental integration application
├── scripts/                  # Cross-workspace integration tests
├── .env.example
└── package.json              # npm workspaces and root scripts
```

### Data flow

```text
Expo / React Native client
        |
        v
Fastify REST API
        |
        v
Domain rules + authorization
        |
        v
Prisma repository
        |
        v
PostgreSQL
```

The repository currently includes an in-memory fallback when PostgreSQL is unavailable. This is useful during development, but it must not be mistaken for durable database persistence. Production operation must fail safely rather than silently accepting attendance changes that are not stored in PostgreSQL.

## Local Development

### Prerequisites

- Node.js version compatible with the Expo and backend dependencies (Node.js 22 is a suitable project baseline).
- npm.
- PostgreSQL.
- Android Studio or an Expo-supported device/emulator for native testing.

### 1. Clone and install

```bash
git clone https://github.com/akashprabhu683/ERP-PVT.git
cd ERP-PVT
npm install
```

### 2. Configure environment variables

Create local environment files from the examples:

- Copy `backend/.env.example` to `backend/.env`.
- Copy `frontend/.env.example` to `frontend/.env`.

Set a valid PostgreSQL connection string in `backend/.env`:

```env
NODE_ENV=development
PORT=4000
HOST=0.0.0.0
TIMEZONE=Asia/Kolkata
DATABASE_URL=postgresql://USER:PASSWORD@localhost:5432/campus_erp?schema=public
JWT_SECRET=replace_with_a_long_random_secret
JWT_EXPIRES_IN=15m
REFRESH_TOKEN_SECRET=replace_with_another_long_random_secret
REFRESH_TOKEN_EXPIRES_IN=7d
CORS_ORIGIN=http://localhost:8081,http://localhost:8082,http://localhost:19006
```

Configure the frontend API URL in `frontend/.env`:

```env
EXPO_PUBLIC_BACKEND_URL=http://localhost:4000/api/v1
EXPO_PUBLIC_USE_BACKEND=true
```

Use newly generated secrets for local and production environments. Never commit `.env` files, database passwords, signing keys or API credentials.

### 3. Prepare the database

From the repository root:

```bash
npm run prisma:generate
npm run prisma:migrate
npm run prisma:seed
```

Use the migration and seed commands only against a development database that you are authorized to modify.

### 4. Start the backend

```bash
npm run dev:backend
```

The API runs on the configured port (default `4000`). The health endpoint is:

```text
http://localhost:4000/api/health
```

### 5. Start the frontend

In a second terminal:

```bash
npm run start
```

Use the Expo terminal instructions to open the app on an emulator, simulator or supported device.

## Available Scripts

| Command | Purpose |
|---|---|
| `npm run dev:backend` | Start the Fastify backend in development mode |
| `npm run start` | Start the Expo frontend |
| `npm run web` | Start the frontend in web mode |
| `npm run prisma:generate` | Generate the Prisma client |
| `npm run prisma:migrate` | Run development database migrations |
| `npm run prisma:deploy` | Apply existing migrations for deployment |
| `npm run prisma:seed` | Seed development data |
| `npm run server:test` | Run backend HTTP tests |
| `npm run test:integration` | Run cross-workspace integration tests |
| `npm run test:frontend` | Run frontend verification scripts |

Test scripts are provided in the repository, but test results depend on the current environment and database configuration. Run them before relying on a build or deployment.

## Current Development Boundaries

The following areas require further implementation and verification before production use:

- Complete migration of Faculty, CC, HOD and Principal screens from mock services to live APIs.
- Consistent department-level authorization on every read and mutation.
- Server-side resolution of the effective timetable, period and teaching assignment.
- Enforcement of the attendance grace period and approved substitute permissions.
- Consistent roster validation for submissions and resubmissions.
- Atomic persistence of attendance records, summary counts and audit/edit history.
- Complete live timetable, Saturday override, notification and reporting workflows.
- Authentication and authorization hardening for the separate `overall-admin/` application.

## Security Notes

- Keep environment files out of Git.
- Generate unique, strong JWT and refresh-token secrets.
- Restrict CORS origins to trusted application domains.
- Use a dedicated development database for local tests.
- Do not use the in-memory fallback as a production persistence strategy.
- Review role and department authorization before exposing the API to institutional users.

## Contribution Context

This is a collaborative project. Contributions include core attendance-rule design, frontend/API integration, database architecture and subsequent team development. The repository contains work from multiple contributors; individual contribution should be evaluated from commit history rather than inferred from the overall feature set.
