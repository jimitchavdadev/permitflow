# Deployment and Operations — PermitFlow: Digital Civic Permissions (U07)

**Verification Status:** `IMPLEMENTED AND VERIFIED`

## 1. Containerized Infrastructure
`docker-compose.yml` images:
- `cgr.dev/chainguard/minio:latest`
- `postgres:16-alpine`

## 2. Health Checks & Monitoring
- Backend exposes health endpoints (e.g., `/api/health` or `/health`) and structured logs.
- Production orchestration beyond local Docker Compose (e.g., managed cloud DB, autoscaling) is `PLANNED` unless a `k8s/` manifest is present.
