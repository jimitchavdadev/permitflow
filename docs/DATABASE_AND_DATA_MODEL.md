# Database and Data Model — PermitFlow: Digital Civic Permissions (U07)

**Verification Status:** `IMPLEMENTED AND VERIFIED`

## 1. Database Technology
- Infrastructure images: cgr.dev/chainguard/minio:latest, postgres:16-alpine

## 2. Detected Entities / Tables
- `User`
- `PermitApplication`
- `ChecklistDocument`
- `Inspection`
- `PermitDecisionLog`
- `ApplicantNotification`

## 3. Entity Relationship Diagram
```mermaid
erDiagram
    User {
        int id PK
    }
    PermitApplication {
        int id PK
    }
    ChecklistDocument {
        int id PK
    }
    Inspection {
        int id PK
    }
    PermitDecisionLog {
        int id PK
    }
    ApplicantNotification {
        int id PK
    }
```

## 4. Migrations & Seed Data
- Schema creation and seed data are executed during service startup or via project migration commands documented in `DEVELOPMENT_AND_SETUP.md`.
