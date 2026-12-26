# PermitFlow — Digital Civic Permissions Platform

![NestJS](https://img.shields.io/badge/NestJS-10-E0234E?logo=nestjs&logoColor=white)
![Angular](https://img.shields.io/badge/Angular-19-DD0031?logo=angular&logoColor=white)
![PostgreSQL](https://img.shields.io/badge/PostgreSQL-16-4169E1?logo=postgresql&logoColor=white)
![Prisma](https://img.shields.io/badge/Prisma-5.22-2D3748?logo=prisma&logoColor=white)
![MinIO](https://img.shields.io/badge/MinIO-S3%20Storage-C72E49?logo=minio&logoColor=white)

PermitFlow is a municipal permitting and inspection workflow platform built with NestJS 10, Prisma, PostgreSQL 16, MinIO S3 object storage, and Angular 19. It supports permit intake with automated fee calculation, MinIO document checklist uploads, fee payment tracking, role-gated inspection scheduling, and auditable approval/rejection decision logs.

## Table of Contents

- [Real-World Problem & Value Proposition](#real-world-problem--value-proposition)
- [Key Capabilities](#key-capabilities)
- [Application Screenshots](#application-screenshots)
- [Technology Stack](#technology-stack)
- [System Architecture](#system-architecture)
- [Major Workflows](#major-workflows)
- [Database & Data Model](#database--data-model)
- [API Overview](#api-overview)
- [Authentication & Security](#authentication--security)
- [Project Structure](#project-structure)
- [Local Setup & Running](#local-setup--running)
- [Automated Tests & Verification](#automated-tests--verification)
- [Limitations & Roadmap](#limitations--roadmap)
- [Documentation Index](#documentation-index)

## Real-World Problem & Value Proposition

Municipal permitting often breaks down when fee payments, required site plans, and field inspections are tracked in separate systems, allowing incomplete applications to be approved without an audit trail. PermitFlow enforces prerequisite gates (fee `PAID` + `>= 1` verified checklist document) and strict RBAC (`REVIEWER` / `INSPECTOR`) before a permit can be approved.

## Key Capabilities

- **Permit Intake & Fee Calculation**: Automatic fee schedule by permit type (`BUILDING`, `ZONING`, `EVENT`, `UTILITY_CUT`), initial decision log, and applicant notification.
- **MinIO Document Checklist Upload**: Validates MIME type (`PDF`, `PNG`, `JPEG`, `TXT`) and 10 MB size cap, stores objects in MinIO (`permitflow-docs`), and records `ChecklistDocument`.
- **Fee Payment & Idempotency**: Marks fee `PAID` with generated receipt reference and blocks duplicate payment (`409 Conflict`).
- **RBAC Inspection Scheduling & Decisions**: Only `REVIEWER` and `INSPECTOR` roles can schedule inspections or approve/reject permits (`403 Forbidden` for `APPLICANT`), with terminal state `409 Conflict` guards.

## Application Screenshots

| Desktop Permit & Reviewer Queue | Mobile Responsive View (`375px`) |
|---|---|
| ![PermitFlow Desktop Dashboard](docs/assets/screenshots/dashboard.png) | ![PermitFlow Mobile View](docs/assets/screenshots/mobile-dashboard.png) |

| Screenshot | What It Demonstrates | Linked Verification |
|---|---|---|
| `docs/assets/screenshots/dashboard.png` | Permit application form, MinIO file upload, fee payment, staff login, inspection & approval workflow | `frontend/e2e/run-e2e.mjs` (desktop `1280x800`) |
| `docs/assets/screenshots/tablet-dashboard.png` | Responsive layout at tablet width | `frontend/e2e/run-e2e.mjs` (tablet `768x1024`) |
| `docs/assets/screenshots/mobile-dashboard.png` | Single-column mobile layout with zero horizontal overflow | `frontend/e2e/run-e2e.mjs` (mobile `375x812`) |

## Technology Stack

- **Backend**: NestJS 10, TypeScript, Prisma 5.22, Passport JWT, `bcryptjs`, Helmet, `class-validator`, MinIO SDK
- **Frontend**: Angular 19 (Standalone Components & Signals), TypeScript
- **Datastores**: PostgreSQL 16 (`15507`), MinIO S3 (`19007` API / `19017` Console)

## System Architecture

```mermaid
flowchart LR
    User["Applicant / Staff Browser (Angular 19 :13107)"] -->|REST + JWT| API["NestJS API (:14107)"]
    API --> PG["PostgreSQL 16 (:15507)"]
    API --> MinIO["MinIO Object Storage (:19007)"]
```

## Major Workflows

1. **Applicant Intake & Checklist**: Applicant submits permit (`POST /api/permits`), uploads a PDF/image site plan (`POST /api/permits/:id/documents`), and pays the fee (`POST /api/permits/:id/pay`).
2. **Staff Review & Approval**: `REVIEWER` or `INSPECTOR` signs in (`POST /api/auth/login`), schedules an inspection (`POST /api/permits/:id/inspections`), and approves or rejects (`PATCH /api/permits/:id/status`).

## Database & Data Model

- `User`: `id`, `email`, `passwordHash`, `fullName`, `role` (`APPLICANT`, `REVIEWER`, `INSPECTOR`)
- `PermitApplication`: `id`, `permitNumber`, `permitType`, `feeAmountCents`, `feeStatus`, `feeReceiptRef`, `status`
- `ChecklistDocument`: `id`, `permitId` (FK), `docType`, `fileName`, `objectKey`, `verified`
- `Inspection`: `id`, `permitId` (FK), `inspectorName`, `scheduledFor`, `outcome`
- `PermitDecisionLog` & `ApplicantNotification`: immutable audit trail and notification log per permit

## API Overview

| Method | Endpoint | Auth / Role | Purpose |
|---|---|---|---|
| `GET` | `/api/health` | Public | API health status |
| `POST` | `/api/auth/login` | Public | Authenticate and issue JWT |
| `GET` | `/api/auth/me` | JWT | Current authenticated user |
| `GET` / `POST` | `/api/permits` | Public | List or submit permit applications |
| `POST` | `/api/permits/:id/documents` | Public | Upload checklist document to MinIO |
| `POST` | `/api/permits/:id/pay` | Public | Pay permit fee (`409` if already paid) |
| `POST` | `/api/permits/:id/inspections` | `REVIEWER`/`INSPECTOR` | Schedule field inspection |
| `PATCH` | `/api/permits/:id/status` | `REVIEWER`/`INSPECTOR` | Approve or reject permit |

## Authentication & Security

- Passwords hashed with `bcryptjs`; stateless JWT Bearer auth via Passport.
- `RolesGuard` enforces `REVIEWER`/`INSPECTOR` on inspection and status-transition endpoints.
- Helmet security headers, strict `ValidationPipe({ whitelist: true, forbidNonWhitelisted: true })`, and upload MIME/size enforcement.

## Project Structure

```text
permitflow/
├── backend/
│   ├── prisma/              # schema.prisma, seed.ts
│   ├── src/                 # main.ts, app.module.ts, auth.module.ts, permit.controller.ts, permit.service.ts, minio.service.ts
│   └── test/                # permit.service.spec.ts, permit.e2e-spec.ts
├── frontend/
│   ├── e2e/run-e2e.mjs      # Playwright E2E suite
│   └── src/app/app.component.ts
├── docs/
├── docker-compose.yml
└── docker-compose.host.yml
```

## Local Setup & Running

```bash
cp .env.example .env
docker compose -f docker-compose.yml -f docker-compose.host.yml up -d

# Backend
set -a && source .env && set +a
cd backend && npm install
npx prisma generate && npx prisma db push && npm run prisma:seed
npm run build && node dist/src/main

# Frontend (new terminal)
cd frontend && npm install && NG_CLI_ANALYTICS=false npm run build
python3 -m http.server 13107 --bind 127.0.0.1 --directory dist/permitflow-frontend/browser
```

## Automated Tests & Verification

- **Backend Jest Unit & Integration** (`cd backend && npm test`): **2 suites, 2 tests passed** against live PostgreSQL and MinIO (including 400 upload, 401/403 RBAC, and 409 state-guard assertions).
- **Frontend Build** (`NG_CLI_ANALYTICS=false npm run build`): **passed**.
- **Playwright E2E** (`node frontend/e2e/run-e2e.mjs`): **passed** across desktop, tablet, and mobile viewports with real MinIO file upload, reviewer sign-in, approval, reload persistence, and 0 console/page errors.

## Limitations & Roadmap

- Authentication and workflow state transitions are implemented natively in NestJS + Prisma rather than external Keycloak/Camunda services.
- Public `GET /api/permits` is unpaginated and unauthenticated for demonstration queue visibility.
- Planned: Applicant-scoped permit listing, pagination, and downloadable MinIO presigned document links.

## Documentation Index

- [Audit Report](docs/AUDIT_REPORT.md) · [Feature Verification Matrix](docs/FEATURE_VERIFICATION_MATRIX.md) · [Defect Register](docs/DEFECT_REGISTER.md)
- [E2E Test Report](docs/E2E_TEST_REPORT.md) · [Security Audit](docs/SECURITY_AUDIT.md) · [Final Quality Report](docs/FINAL_QUALITY_REPORT.md)

## License

Copyright 2026 Jimit Chavda. Licensed under the [Apache License, Version 2.0](LICENSE).
