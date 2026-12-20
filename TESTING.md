# Testing — PermitFlow
- `backend/test/permit.service.spec.ts`: Verifies fee & checklist document guards before permit approval.
- `backend/test/permit.e2e-spec.ts`: Exercises permit intake, MinIO document upload, fee payment, JWT auth, inspection scheduling, and approval against live PostgreSQL + MinIO.
- `frontend/e2e/permitflow.spec.ts`: Playwright E2E against live NestJS + Angular servers.
