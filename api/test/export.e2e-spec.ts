import { createHash } from 'node:crypto';
import { INestApplication } from '@nestjs/common';
import { App } from 'supertest/types';
import type { MotorcycleDto } from '../src/motorcycles/dto/motorcycle.dto';
import { PrismaService } from '../src/prisma/prisma.service';
import { createApp } from './create-app';
import { registerUser } from './register-user';

describe('Izvoz PDF (e2e)', () => {
  let app: INestApplication<App>;

  beforeAll(async () => {
    app = await createApp();
  });

  afterAll(async () => {
    await app.close();
  });

  it('lastnik dobi PDF, zapisana sta koda in SHA-256', async () => {
    const [owner, stranger, workshop] = await Promise.all([
      registerUser(app),
      registerUser(app),
      registerUser(app, 'WORKSHOP'),
    ]);
    const bike = await owner
      .post('/motorcycles', { make: 'Yamaha', model: 'MT-07', year: 2019 })
      .expect(201);
    const { id } = bike.body as MotorcycleDto;
    await owner
      .post(`/motorcycles/${id}/services`, {
        date: '2026-09-12',
        km: 22960,
        items: [{ serviceTypeId: 'oil-change', price: 98 }],
      })
      .expect(201);
    const path = `/motorcycles/${id}/export.pdf`;

    await stranger.get(path).expect(404);
    await workshop.get(path).expect(403);

    const res = await owner
      .get(path)
      .responseType('blob')
      .expect(200)
      .expect('Content-Type', 'application/pdf')
      .expect('Content-Disposition', /^attachment; filename=".+\.pdf"$/);
    const pdf = res.body as Buffer;
    expect(pdf.subarray(0, 5).toString()).toBe('%PDF-');

    const exports = await app
      .get(PrismaService)
      .pdfExport.findMany({ where: { motorcycleId: id } });
    expect(exports).toHaveLength(1);
    expect(exports[0].code).toMatch(/^[0-9A-F]{12}$/);
    expect(exports[0].sha256).toBe(
      createHash('sha256').update(pdf).digest('hex'),
    );
  });
});
