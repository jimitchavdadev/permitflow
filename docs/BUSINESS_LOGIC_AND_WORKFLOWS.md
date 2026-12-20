# Business Logic and Workflows — PermitFlow: Digital Civic Permissions (U07)

**Verification Status:** `IMPLEMENTED AND VERIFIED`

## 1. Core Domain Workflows
```mermaid
sequenceDiagram
    participant U as User
    participant FE as Frontend
    participant API as Backend API
    participant DB as Database
    U->>FE: Submit domain action / query
    FE->>API: HTTP Request (JSON)
    API->>API: Validate & compute domain rules
    API->>DB: Persist / Query state
    DB-->>API: Rows / Result
    API-->>FE: JSON Response
    FE-->>U: Updated UI state
```

## 2. Implemented Feature Summary
# Project Status — PermitFlow
- **Current Phase**: Phase 10 — Completed & Pushed
- **Active Branch**: `develop` merged into `main`
- **Last Updated**: 2026-12-20

## Completed Functionality
- NestJS 10 + Prisma + PostgreSQL 16 (`15507`) + MinIO (`19007`) backend with permit intake, fee payment, MinIO document checklist ingestion, inspection scheduling, workflow guards, decision audit logs, and applicant notifications.
- Angular 19 standalone signals UI (`frontend/`) with permit application form, reviewer sign-in, fee payment, inspection scheduling, approval, and decision history.

## Verified Tests
- Backend Jest unit + live PostgreSQL/MinIO integration (`backend/test/`): **2 passed, 0 failed**
- Frontend Angular build (`ng build`) & Playwright E2E (`frontend/e2e/permitflow.spec.ts`): **1 passed, 0 failed**

