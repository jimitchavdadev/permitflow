# Code Quality & Architecture Report — PermitFlow: Digital Civic Permissions

## Findings
- **Backend**: `main.ts` (16), `app.module.ts` (21), `auth.module.ts` (104), `minio.service.ts` (27), `permit.controller.ts` (104), `permit.service.ts` (157).
- **Frontend**: `app.component.ts` (295 lines).
- **Observation**: Keycloak and Camunda mentioned in `README.md` are not used; authentication and workflow state machine are implemented natively in NestJS + Prisma.
