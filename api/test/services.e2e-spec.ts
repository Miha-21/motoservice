import { INestApplication } from '@nestjs/common';
import { App } from 'supertest/types';
import type { MotorcycleDto } from '../src/motorcycles/dto/motorcycle.dto';
import { PrismaService } from '../src/prisma/prisma.service';
import type { ServiceDto } from '../src/services/dto/service.dto';
import { createApp } from './create-app';
import { registerUser, type TestUser } from './register-user';

describe('Servisi (e2e)', () => {
  let app: INestApplication<App>;
  let owner: TestUser;
  let stranger: TestUser;
  let workshop: TestUser;
  let bikeId: string;
  let path: string;

  const oilChange = {
    date: '2026-09-12',
    km: 22960,
    engineHours: null,
    items: [
      { serviceTypeId: 'oil-change', parts: 'Motul 7100 10W-40', price: 98.0 },
      { serviceTypeId: 'brake-pads', price: 46.99 },
    ],
    note: '',
  };
  const currentKm = async () =>
    (
      (await owner.get(`/motorcycles/${bikeId}`).expect(200))
        .body as MotorcycleDto
    ).currentKm;

  beforeAll(async () => {
    app = await createApp();
    [owner, stranger, workshop] = await Promise.all([
      registerUser(app),
      registerUser(app),
      registerUser(app, 'WORKSHOP'),
    ]);
  });

  beforeEach(async () => {
    const res = await owner
      .post('/motorcycles', { make: 'Yamaha', model: 'MT-07', year: 2019 })
      .expect(201);
    bikeId = (res.body as MotorcycleDto).id;
    path = `/motorcycles/${bikeId}/services`;
  });

  afterAll(async () => {
    await app.close();
  });

  it('vpis servisa posodobi števec in zgodovino', async () => {
    const created = await owner.post(path, oilChange).expect(201);
    expect(created.body).toMatchObject({
      km: 22960,
      note: null,
      totalPrice: 144.99,
      addedBy: { id: owner.id, role: 'OWNER' },
    });
    const { items } = created.body as ServiceDto;
    expect(items).toHaveLength(2);
    expect(items).toContainEqual(
      expect.objectContaining({
        parts: 'Motul 7100 10W-40',
        price: 98,
        serviceType: {
          id: 'oil-change',
          name: 'Menjava olja in filtra',
          category: 'Motor',
        },
      }),
    );
    expect(await currentKm()).toBe(22960);

    // Starejši servis, vpisan naknadno, je v zgodovini za novejšim.
    await owner
      .post(path, { ...oilChange, date: '2025-09-01', km: 17000 })
      .expect(201);
    const history = await owner.get(path).expect(200);
    expect((history.body as ServiceDto[]).map(({ km }) => km)).toEqual([
      22960, 17000,
    ]);
    expect(await currentKm()).toBe(22960);
  });

  it('delavnica vpiše servis samo z veljavnim dostopom', async () => {
    await workshop.post(path, oilChange).expect(404);
    await app.get(PrismaService).workshopAccess.create({
      data: {
        motorcycleId: bikeId,
        workshopId: workshop.id,
        validUntil: new Date(Date.now() + 60_000),
      },
    });
    await workshop.post(path, oilChange).expect(201);

    const history = await owner.get(path).expect(200);
    expect((history.body as ServiceDto[])[0].addedBy).toMatchObject({
      id: workshop.id,
      workshopName: 'Delavnica',
    });
    expect(JSON.stringify(history.body)).not.toContain('passwordHash');
  });

  it('tuj lastnik ne vidi in ne vpisuje servisov', async () => {
    await stranger.get(path).expect(404);
    await stranger.post(path, oilChange).expect(404);
  });

  it.each<[string, object, string]>([
    ['brez postavk', { items: [] }, 'Dodaj vsaj eno postavko.'],
    ['prazna postavka', { items: [null] }, 'Postavka ni veljavna.'],
    [
      'negativna cena',
      { items: [oilChange.items[0], { ...oilChange.items[1], price: -1 }] },
      '2. postavka: Cena ne sme biti negativna.',
    ],
    [
      'neznana vrsta',
      { items: [{ serviceTypeId: 'ne-obstaja' }] },
      'Izbrana vrsta posega ne obstaja.',
    ],
    ['ure brez števca ur', { engineHours: 5 }, 'Motocikel nima števca ur.'],
  ])('zavrne: %s, in ne shrani ničesar', async (_name, change, message) => {
    const res = await owner.post(path, { ...oilChange, ...change }).expect(400);
    expect(
      [(res.body as { message: string | string[] }).message].flat(),
    ).toContain(message);
    await owner.get(path).expect(200).expect([]);
    expect(await currentKm()).toBe(0);
  });

  it('zavrne števec, nižji od prejšnjega vpisa', async () => {
    await owner.post(path, oilChange).expect(201);
    await owner
      .post(path, { ...oilChange, date: '2026-10-01', km: 22000 })
      .expect(400);
  });
});
