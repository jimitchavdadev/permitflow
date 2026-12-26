import { INestApplication, ValidationPipe } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import * as request from 'supertest';
import { AppModule } from '../src/app.module';

describe('PermitFlow Live API & MinIO Integration', () => {
  let app: INestApplication;
  let reviewerToken: string;
  let applicantToken: string;

  beforeAll(async () => {
    const moduleRef = await Test.createTestingModule({ imports: [AppModule] }).compile();
    app = moduleRef.createNestApplication();
    app.setGlobalPrefix('api');
    app.useGlobalPipes(new ValidationPipe({ whitelist: true, forbidNonWhitelisted: true, transform: true }));
    await app.init();
  }, 20000);

  afterAll(async () => {
    await app.close();
  });

  it('enforces RBAC, upload validation, and full permit lifecycle', async () => {
    const revLogin = await request(app.getHttpServer())
      .post('/api/auth/login')
      .send({ email: 'reviewer@permitflow.local', password: 'PermitFlow!2026' })
      .expect(201);
    reviewerToken = revLogin.body.accessToken;

    const appLogin = await request(app.getHttpServer())
      .post('/api/auth/login')
      .send({ email: 'applicant@permitflow.local', password: 'PermitFlow!2026' })
      .expect(201);
    applicantToken = appLogin.body.accessToken;

    const created = await request(app.getHttpServer())
      .post('/api/permits')
      .send({
        permitType: 'BUILDING',
        applicantName: 'Integration Builder',
        applicantEmail: 'builder@example.com',
        siteAddress: '100 Main St',
        description: 'Commercial awning installation',
      })
      .expect(201);
    const permitId = created.body.id;

    // Missing file rejected with 400 (no 500 crash)
    await request(app.getHttpServer())
      .post(`/api/permits/${permitId}/documents`)
      .expect(400);

    // Disallowed MIME type rejected with 400
    await request(app.getHttpServer())
      .post(`/api/permits/${permitId}/documents`)
      .field('docType', 'SITE_PLAN')
      .attach('file', Buffer.from('binary'), { filename: 'bad.exe', contentType: 'application/x-msdownload' })
      .expect(400);

    // Upload valid PDF to MinIO
    await request(app.getHttpServer())
      .post(`/api/permits/${permitId}/documents`)
      .field('docType', 'SITE_PLAN')
      .attach('file', Buffer.from('%PDF-1.4 MOCK'), { filename: 'site-plan.pdf', contentType: 'application/pdf' })
      .expect(201);

    // Pay fee + reject duplicate payment
    const paid = await request(app.getHttpServer()).post(`/api/permits/${permitId}/pay`).expect(201);
    expect(paid.body.feeStatus).toBe('PAID');
    await request(app.getHttpServer()).post(`/api/permits/${permitId}/pay`).expect(409);

    // Unauthenticated inspection rejected with 401
    await request(app.getHttpServer())
      .post(`/api/permits/${permitId}/inspections`)
      .send({ inspectorName: 'Marcus Vance', scheduledFor: '2026-12-28T10:00:00Z' })
      .expect(401);

    // Applicant role forbidden from scheduling inspection or approving (403)
    await request(app.getHttpServer())
      .post(`/api/permits/${permitId}/inspections`)
      .set('Authorization', `Bearer ${applicantToken}`)
      .send({ inspectorName: 'Marcus Vance', scheduledFor: '2026-12-28T10:00:00Z' })
      .expect(403);

    await request(app.getHttpServer())
      .patch(`/api/permits/${permitId}/status`)
      .set('Authorization', `Bearer ${applicantToken}`)
      .send({ status: 'APPROVED', rationale: 'Self-approval attempt' })
      .expect(403);

    // Reviewer schedules inspection & approves
    await request(app.getHttpServer())
      .post(`/api/permits/${permitId}/inspections`)
      .set('Authorization', `Bearer ${reviewerToken}`)
      .send({ inspectorName: 'Marcus Vance', scheduledFor: '2026-12-28T10:00:00Z' })
      .expect(201);

    const approved = await request(app.getHttpServer())
      .patch(`/api/permits/${permitId}/status`)
      .set('Authorization', `Bearer ${reviewerToken}`)
      .send({ status: 'APPROVED', rationale: 'Inspection passed' })
      .expect(200);
    expect(approved.body.status).toBe('APPROVED');
    expect(approved.body.decisions.length).toBeGreaterThanOrEqual(3);

    // Terminal state transition blocked with 409
    await request(app.getHttpServer())
      .patch(`/api/permits/${permitId}/status`)
      .set('Authorization', `Bearer ${reviewerToken}`)
      .send({ status: 'REJECTED', rationale: 'Post-approval change' })
      .expect(409);
  });
});
