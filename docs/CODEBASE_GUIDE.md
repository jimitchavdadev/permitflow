# Codebase Guide — PermitFlow: Digital Civic Permissions (U07)

**Verification Status:** `IMPLEMENTED AND VERIFIED`

## 1. Directory & File Inventory
Total tracked source/config files (excluding `node_modules`, `.next`, `.git`, build caches): **39**

```text
.env
.env.example
.gitignore
CHANGELOG.md
PROJECT_STATUS.md
README.md
TESTING.md
docker-compose.host.yml
docker-compose.yml
backend/jest.config.ts
backend/nest-cli.json
backend/package-lock.json
backend/package.json
backend/tsconfig.build.json
backend/tsconfig.json
backend/prisma/schema.prisma
backend/prisma/seed.ts
backend/src/app.module.ts
backend/src/auth.module.ts
backend/src/main.ts
backend/src/minio.service.ts
backend/src/permit.controller.ts
backend/src/permit.service.ts
backend/src/prisma.module.ts
backend/test/permit.e2e-spec.ts
backend/test/permit.service.spec.ts
frontend/angular.json
frontend/package-lock.json
frontend/package.json
frontend/playwright.config.ts
frontend/tsconfig.app.json
frontend/.angular/cache/19.2.27/permitflow-frontend/.tsbuildinfo
frontend/.angular/cache/19.2.27/permitflow-frontend/angular-compiler.db
frontend/.angular/cache/19.2.27/permitflow-frontend/angular-compiler.db-lock
frontend/e2e/permitflow.spec.ts
frontend/src/index.html
frontend/src/main.ts
frontend/src/styles.css
frontend/src/app/app.component.ts
```

## 2. Entry Points & Key Files
- **Frontend entry/pages:**
- `frontend/src/app/app.component.ts`
- **Test suites:**
- `backend/test/permit.service.spec.ts`
- `frontend/e2e/permitflow.spec.ts`

## 3. Dependency Management
- **Backend packages:** @nestjs/cli, @nestjs/common, @nestjs/core, @nestjs/jwt, @nestjs/passport, @nestjs/platform-express, @nestjs/testing, @prisma/client, @types/bcryptjs, @types/express, @types/jest, @types/multer, @types/node, @types/passport-jwt, @types/supertest, bcryptjs, class-transformer, class-validator, helmet, jest, minio, passport, passport-jwt, reflect-metadata, rxjs
- **Frontend packages:** @angular-devkit/build-angular, @angular/cli, @angular/common, @angular/compiler, @angular/compiler-cli, @angular/core, @angular/forms, @angular/platform-browser, @angular/platform-browser-dynamic, @playwright/test, rxjs, tslib, typescript, zone.js
