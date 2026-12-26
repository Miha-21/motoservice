import { INestApplication } from '@nestjs/common';
import request from 'supertest';
import { App } from 'supertest/types';
import { createApp } from './create-app';

describe('Osnova aplikacije (e2e)', () => {
  let app: INestApplication<App>;

  beforeAll(async () => {
    app = await createApp();
  });

  afterAll(async () => {
    await app.close();
  });

  it('GET /api/v1/health potrdi povezavo z bazo', () =>
    request(app.getHttpServer())
      .get('/api/v1/health')
      .expect(200)
      .expect({ status: 'ok' }));

  it('GET /api/docs vrne Swagger', () =>
    request(app.getHttpServer())
      .get('/api/docs')
      .expect(200)
      .expect('Content-Type', /html/));

  it('klici zunaj /api/v1 ne obstajajo', () =>
    request(app.getHttpServer()).get('/health').expect(404));
});
