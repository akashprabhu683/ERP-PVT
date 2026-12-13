# Campus ERP — Faculty Attendance Management Module

A collaborative faculty attendance module developed as part of a wider institutional ERP ecosystem. The current repository contains a React Native application, a Fastify API backend, and a PostgreSQL database layer managed with Prisma.

> **Project status:** In development and testing. The repository contains both API-backed and mock-backed frontend workflows. It is not presented as a production-ready institutional deployment.

## Scope

This repository focuses on the **Faculty Attendance Management Module**. It is not the complete Jaya Group ERP, QPGen system, CCR/CCMS platform, or every branch-level application. The `overall-admin/` directory is an additional integration application in this repository; its presence does not imply that all external institutional systems or branch repositories are fully integrated.

## Technology Stack

| Layer | Technologies |
|---|---|
| Mobile / cross-platform frontend | React Native, Expo, TypeScript |
| API backend | Node.js, Fastify, TypeScript, Zod |
| Database | PostgreSQL, Prisma |
| Authentication | JWT, bcrypt |
| Client-side persistence | AsyncStorage |
| Additional integration portal | Express.js in `overall-admin/` |

## Functional Areas

The application is organized around institutional roles:

- **Faculty:** teaching assignments, attendance marking, submission and attendance history.
- **Class Coordinator (CC):** class roster and attendance oversight, with restricted correction workflows.
- **Head of Department (HOD):** membership approval, attendance review, rejection and resubmission workflows, and department-level administration.
- **Principal:** read-only attendance and institutional oversight.
- **Super Admin:** broader administrative and configuration workflows.

Backend route groups currently include authentication, departments, classes/rosters, attendance sessions, HOD reviews, membership approvals, student transfers, substitutions and audit events.

**Integration note:** not every frontend screen is connected to the live API yet. Some faculty, CC, HOD and Principal screens still use mock services or mixed mock/API data. Database models and backend endpoints should not be interpreted as proof that the corresponding end-to-end user journey is complete.

## Attendance Rules Represented in the Codebase

The domain and service layers include rules such as:

- Eight teaching periods in the centralized schedule.
- Present, Absent and On Duty (OD) attendance statuses; OD is counted as present in attendance-rate calculations.
- Roster-completion validation before submission.
- Attendance lifecycle states for submission, HOD review, rejection, resubmission, acceptance and finalization.
- A two-round CC correction allowance, with no-op changes excluded from the allowance.
- Finalized attendance records are protected from further edits.
- Principal-level read-only restrictions.

Some rules are only partially connected or enforced in the current API flow. In particular, grace-period enforcement, effective timetable resolution, substitute-faculty authorization and consistent department-level authorization remain areas for development and verification.

## Architecture

```text
ERP-PVT/
├── frontend/                 # Expo + React Native application
│   └── src/
│       ├── screens/          # Faculty, CC, HOD, Principal and Admin screens
│       ├── services/         # API adapters and remaining mock services
│       └── ...
├── backend/                  # Fastify API
│   ├── prisma/               # Prisma schema, migrations and seed
│   └── src/
│       ├── routes/           # REST API route plugins
│       ├── domain/           # Schedule, calculation, lifecycle and edit rules
│       ├── middleware/       # Authentication and authorization helpers
│       └── storage/          # Repository and database integration
├── overall-admin/            # Additional Express-based integration portal
├── scripts/                  # Integration test scripts
├── .env.example
└── package.json              # npm workspaces and root scripts
```

## Getting Started

### Prerequisites

- Node.js compatible with the workspace dependencies (Node.js 22 recommended)
- npm
- PostgreSQL
- Git

### 1. Clone the repository

```bash
git clone https://github.com/akashprabhu683/ERP-PVT.git
cd ERP-PVT
npm install
```

### 2. Configure environment variables

Create local environment files using the supplied examples:

- Root: `.env.example`
- Backend: `backend/.env.example`
- Frontend: `frontend/.env.example`

Configure a local PostgreSQL database and use unique, strong secrets for JWT and refresh-token signing. Do not commit real `.env` files, credentials, API keys or production connection strings.

### 3. Configure the database

Set `DATABASE_URL` in the backend environment, then generate Prisma Client and apply the required migrations:

```bash
npm run prisma:generate
npm run prisma:deploy
npm run prisma:seed
```

For local schema development, use the Prisma migration workflow documented by the team.

### 4. Run the backend

```bash
npm run dev:backend
```

The API defaults to port `4000`. The health endpoint is available at:

```text
http://localhost:4000/api/health
```

### 5. Run the frontend

In a separate terminal:

```bash
npm run start
```

For a web preview:

```bash
npm run web
```

Set `EXPO_PUBLIC_BACKEND_URL` in the frontend environment to the API base URL used by your device or emulator. A physical phone cannot normally reach the development machine through `127.0.0.1`; use the machine's LAN address when testing on a device.

## Available Scripts

| Command | Purpose |
|---|---|
| `npm run dev:backend` | Start the backend in development mode |
| `npm run server:start` | Start the backend server |
| `npm run web` | Start the Expo web application |
| `npm run android` | Start the Android development target |
| `npm run test:integration` | Run root integration tests |
| `npm run server:test` | Run backend HTTP/API tests |
| `npm run test:frontend` | Run frontend test scripts |
| `npm run prisma:generate` | Generate Prisma Client |
| `npm run prisma:deploy` | Apply committed Prisma migrations |
| `npm run prisma:seed` | Seed development data |
| `npm run db:check` | Check database connectivity |

The repository includes automated test scripts, but test results depend on the configured database, environment and test setup. Run the suites locally before relying on a particular branch's status.

## Development and Security Notes

- The backend repository layer includes an in-memory fallback for selected database connection failures. This is a development resilience mechanism, not a substitute for durable production persistence. Verify the active storage mode and fail safely before any institutional deployment.
- Review department-level authorization, substitute attendance authorization, timetable validation and transaction boundaries as part of ongoing testing.
- The additional `overall-admin/` application has a separate security and integration scope; it should receive an independent authentication, authorization and deployment review before exposure to institutional data.
- Keep secrets outside Git. Use the example environment files only as templates and rotate any credential that may have been committed previously.

## Contribution Context

This is a collaborative project. Contributions have included attendance-rule design, frontend/API integration, database architecture and subsequent role-specific interfaces and administrative integrations by other contributors. Individual contributions should be attributed through the repository's commit history.

## License

MIT
