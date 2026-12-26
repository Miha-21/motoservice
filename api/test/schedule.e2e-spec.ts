import { INestApplication } from '@nestjs/common';
import { App } from 'supertest/types';
import { today } from '../src/common/dates';
import type {
  MotorcycleDto,
  MotorcycleListItemDto,
} from '../src/motorcycles/dto/motorcycle.dto';
import type { NextDueDto } from '../src/schedule/dto/next-due.dto';
import { createApp } from './create-app';
import { registerUser, type TestUser } from './register-user';

describe('Naslednji servisi (e2e)', () => {
  let app: INestApplication<App>;
  let owner: TestUser;
  const date = today();

  const addBike = async (data: object) => {
    const res = await owner
      .post('/motorcycles', { year: 2021, purchaseDate: date, ...data })
      .expect(201);
    return (res.body as MotorcycleDto).id;
  };
  const schedule = async (id: string) =>
    (await owner.get(`/motorcycles/${id}/schedule`).expect(200))
      .body as NextDueDto[];

  beforeAll(async () => {
    app = await createApp();
    owner = await registerUser(app);
  });

  afterAll(async () => {
    await app.close();
  });

  it('celotna pot: motocikel, števec, servis, nov rok', async () => {
    const id = await addBike({
      make: 'Yamaha',
      model: 'MT-07',
      initialKm: 23060,
    });
    await owner
      .post(`/motorcycles/${id}/readings`, { date, km: 23480 })
      .expect(201);

    const before = await schedule(id);
    expect(before).toHaveLength(7);
    expect(before[0]).toEqual({
      serviceTypeId: 'chain',
      name: 'Čiščenje in mazanje verige',
      status: 'SOON',
      worst: 0.3,
      remainingKm: 180,
      dueKm: 23660,
    });
    const list = await owner.get('/motorcycles').expect(200);
    const item = (list.body as MotorcycleListItemDto[]).find(
      (bike) => bike.id === id,
    );
    expect(item?.nextDue).toEqual(before[0]);

    await owner
      .post(`/motorcycles/${id}/services`, {
        date,
        km: 23700,
        items: [{ serviceTypeId: 'chain' }],
      })
      .expect(201);
    expect(
      (await schedule(id)).find((due) => due.serviceTypeId === 'chain'),
    ).toMatchObject({ status: 'OK', remainingKm: 600, dueKm: 24300 });
  });

  it('terenski motocikel računa po urah', async () => {
    const id = await addBike({
      make: 'KTM',
      model: '350 EXC-F',
      hasHourMeter: true,
      initialHours: 95,
    });
    await owner
      .post(`/motorcycles/${id}/readings`, { date, engineHours: 112 })
      .expect(201);
    const oil = (await schedule(id)).find(
      (due) => due.serviceTypeId === 'oil-change',
    );
    expect(oil).toMatchObject({ status: 'OVERDUE', remainingHours: -2 });
    expect(oil).not.toHaveProperty('remainingKm');
  });

  it('tuj motocikel vrne 404', async () => {
    const id = await addBike({ make: 'A', model: 'B' });
    const stranger = await registerUser(app);
    await stranger.get(`/motorcycles/${id}/schedule`).expect(404);
  });
});
