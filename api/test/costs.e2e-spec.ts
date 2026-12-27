import { INestApplication } from '@nestjs/common';
import { App } from 'supertest/types';
import type { CostsDto } from '../src/costs/dto/costs.dto';
import type { MotorcycleDto } from '../src/motorcycles/dto/motorcycle.dto';
import { createApp } from './create-app';
import { registerUser } from './register-user';

describe('Stroški (e2e)', () => {
  let app: INestApplication<App>;

  beforeAll(async () => {
    app = await createApp();
  });

  afterAll(async () => {
    await app.close();
  });

  it('sešteje stroške po mesecih in vrstah za izbrano leto', async () => {
    const [owner, stranger, workshop] = await Promise.all([
      registerUser(app),
      registerUser(app),
      registerUser(app, 'WORKSHOP'),
    ]);
    const bike = await owner
      .post('/motorcycles', { make: 'Yamaha', model: 'MT-07', year: 2019 })
      .expect(201);
    const path = `/motorcycles/${(bike.body as MotorcycleDto).id}`;

    const empty = await owner.get(`${path}/costs`).expect(200);
    expect(empty.body).toMatchObject({ total: 0, byType: [], years: [] });

    const oil = (price?: number) => ({ serviceTypeId: 'oil-change', price });
    const chain = (price?: number) => ({ serviceTypeId: 'chain', price });
    const services: [string, object[]][] = [
      ['2024-12-31', [oil(50)]],
      ['2025-01-01', [oil(0.1), chain(0.2)]],
      ['2025-01-20', [oil(100)]],
      ['2025-12-31', [chain(20), chain()]],
      // Servis brez cene ne ustvari leta v seznamu.
      ['2023-05-01', [chain()]],
    ];
    for (const [date, items] of services) {
      await owner.post(`${path}/services`, { date, items }).expect(201);
    }

    const res = await owner.get(`${path}/costs?year=2025`).expect(200);
    const expected: CostsDto = {
      year: 2025,
      total: 120.3,
      months: [100.3, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 20],
      byType: [
        {
          serviceTypeId: 'oil-change',
          name: 'Menjava olja in filtra',
          total: 100.1,
        },
        {
          serviceTypeId: 'chain',
          name: 'Čiščenje in mazanje verige',
          total: 20.2,
        },
      ],
      years: [2025, 2024],
    };
    expect(res.body).toEqual(expected);

    await owner.get(`${path}/costs?year=abc`).expect(400);
    await stranger.get(`${path}/costs`).expect(404);
    await workshop.get(`${path}/costs`).expect(403);
  });
});
