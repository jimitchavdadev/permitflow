# System Architecture — PermitFlow: Digital Civic Permissions (U07)

**Verification Status:** `IMPLEMENTED AND VERIFIED`

## 1. Architectural Style
PermitFlow: Digital Civic Permissions follows a decoupled client-server architecture with a dedicated API backend, persistent datastore(s), and an interactive frontend client.

## 2. High-Level Architecture Diagram
```mermaid
flowchart LR
    User["User / Operator"] --> UI["Frontend Client (@angular-devkit/build-angular, @angular/cli, @angular/common)"]
    UI -->|HTTP / JSON| API["Backend Service (@nestjs/cli, @nestjs/common, @nestjs/core)"]
    API --> DB["Data Store (cgr.dev/chainguard/minio:latest, postgres:16-alpine)"]
```

## 3. Component Responsibilities
- **Frontend:** Located in `frontend/src/app/app.component.ts`, handles user workflows, forms, and live API state rendering.
- **Backend API:** Exposes REST/HTTP endpoints (9 detected) and executes domain logic.
- **Database & Infrastructure:** Provisioned via `docker-compose.yml` (cgr.dev/chainguard/minio:latest, postgres:16-alpine).

## 4. Error Handling & Recovery
- Input validation errors return HTTP `400` / `422` JSON responses.
- Database schema initialization is idempotent on startup or migration execution.
