# Security Audit — PermitFlow: Digital Civic Permissions

## Verified Controls & Findings
- **Authentication & RBAC**: JWT (`bcryptjs` password hashing) + `RolesGuard` enforcing `REVIEWER`/`INSPECTOR` on inspection and status transitions.
- **Upload Security**: 10MB size limit, MIME allowlist (`pdf`, `png`, `jpeg`, `txt`), sanitized filenames before MinIO key generation.
- **Headers & Validation**: `helmet()` + global `ValidationPipe({ whitelist: true, forbidNonWhitelisted: true })`.
- **SQL Injection**: All queries use Prisma ORM.

## Operational Note
Local development secrets in `.env` are non-production placeholders and must be replaced via a secret manager before any production deployment.
