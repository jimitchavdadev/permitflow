import { INestApplication, ValidationPipe } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import * as request from 'supertest';
import { AppModule } from '../src/app.module';

describe('PermitFlow Live API & MinIO Integration', () => {
  let app: INestApplication;
  let token: string;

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

  it('executes permit intake -> MinIO document upload -> fee payment -> inspection -> approval', async () => {
    const login = await request(app.getHttpServer())
      .post('/api/auth/login')
      .send({ email: 'reviewer@permitflow.local', password: 'PermitFlow!2026' })
      .expect(201);
    token = login.body.accessToken;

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

    // Upload document to MinIO
    await request(app.getHttpServer())
      .post(`/api/permits/${permitId}/documents`)
      .field('docType', 'SITE_PLAN')
      .attach('file', Buffer.from('PDF-MOCK-PLAN'), 'site-plan.pdf')
      .expect(201);

    // Pay fee
    const paid = await request(app.getHttpServer()).post(`/api/permits/${permitId}/pay`).expect(201);
    expect(paid.body.feeStatus).toBe('PAID');

    // Schedule inspection (requires auth)
    await request(app.getHttpServer())
      .post(`/api/permits/${permitId}/inspections`)
      .send({ inspectorName: 'Marcus Vance', scheduledFor: '2026-12-28T10:00:00Z' })
      .expect(401);

    await request(app.getHttpServer())
      .post(`/api/permits/${permitId}/inspections`)
      .set('Authorization', `Bearer ${token}`)
      .send({ inspectorName: 'Marcus Vance', scheduledFor: '2026-12-28T10:00:00Z' })
      .expect(201);

    // Approve
    const approved = await request(app.getHttpServer())
      .patch(`/api/permits/${permitId}/status`)
      .set('Authorization', `Bearer ${token}`)
      .send({ status: 'APPROVED', rationale: 'Inspection passed' })
      .expect(200);
    expect(approved.body.status).toBe('APPROVED');
    expect(approved.body.decisions.length).toBeGreaterThanOrEqual(3);
  });
});
