import { INestApplication } from '@nestjs/common';
import request from 'supertest';
import { App } from 'supertest/types';
import type { ServiceTypeDto } from '../src/catalog/dto/service-type.dto';
import type { MotorcycleDto } from '../src/motorcycles/dto/motorcycle.dto';
import type { ReadingListItemDto } from '../src/motorcycles/dto/reading.dto';
import { PrismaService } from '../src/prisma/prisma.service';
import { createApp } from './create-app';
import { registerUser, type TestUser } from './register-user';

describe('Motocikli in šifrant (e2e)', () => {
  let app: INestApplication<App>;
  let owner: TestUser;
  let stranger: TestUser;
  let workshop: TestUser;

  const mt07 = { make: 'Yamaha', model: 'MT-07', year: 2019 };
  const addBike = async (data: object = {}) =>
    (await owner.post('/motorcycles', { ...mt07, ...data }).expect(201))
      .body as MotorcycleDto;

  beforeAll(async () => {
    app = await createApp();
    [owner, stranger, workshop] = await Promise.all([
      registerUser(app),
      registerUser(app),
      registerUser(app, 'WORKSHOP'),
    ]);
  });

  afterAll(async () => {
    await app.close();
  });

  it('šifrant vrne vrste posegov samo prijavljenim', async () => {
    await request(app.getHttpServer())
      .get('/api/v1/catalog/service-types')
      .expect(401);
    const res = await workshop.get('/catalog/service-types').expect(200);
    const types = res.body as ServiceTypeDto[];
    expect(types).toHaveLength(7);
    expect(types.find(({ id }) => id === 'oil-change')).toMatchObject({
      name: 'Menjava olja in filtra',
      intervalKm: 6000,
      intervalHours: 15,
      intervalMonths: 12,
    });
  });

  it('celoten tok: dodajanje, vpis števca, urejanje, seznam', async () => {
    const bike = await addBike({ initialKm: 100, plate: ' LJ AB-123 ' });
    expect(bike).toMatchObject({
      ...mt07,
      plate: 'LJ AB-123',
      hasHourMeter: false,
      currentKm: 100,
      currentHours: null,
    });

    const readings = `/motorcycles/${bike.id}/readings`;
    await owner.post(readings, { date: '2026-01-10', km: 2000 }).expect(201);
    await owner.post(readings, { date: '2026-01-05', km: 1500 }).expect(201);
    await owner.post(readings, { date: '2026-01-11', km: 1999 }).expect(400);
    await owner.post(readings, { date: '2026-01-04', km: 1501 }).expect(400);

    await owner
      .patch(`/motorcycles/${bike.id}`, { plate: null, year: 2020 })
      .expect(200);
    const detail = await owner.get(`/motorcycles/${bike.id}`).expect(200);
    expect(detail.body).toMatchObject({
      make: 'Yamaha',
      year: 2020,
      plate: null,
      currentKm: 2000,
    });

    const list = await owner.get('/motorcycles').expect(200);
    expect(list.body).toContainEqual(
      expect.objectContaining(detail.body as object),
    );
    await stranger.get('/motorcycles').expect(200).expect([]);
  });

  it('stanje ob nakupu ne sme biti višje od poznejših vpisov', async () => {
    const { id } = await addBike({
      initialKm: 1000,
      purchaseDate: '2025-01-01',
    });
    const path = `/motorcycles/${id}`;
    for (const [date, km] of [
      ['2024-06-01', 500],
      ['2025-06-01', 2000],
    ]) {
      await owner.post(`${path}/readings`, { date, km }).expect(201);
    }
    const res = await owner.patch(path, { initialKm: 2001 }).expect(400);
    expect(JSON.stringify(res.body)).toContain('Stanje ob nakupu je višje');
    // S premaknjenim nakupom bi za nakupom ostal vpis 500 km.
    await owner.patch(path, { purchaseDate: '2024-05-01' }).expect(400);
    await owner.patch(path, { initialKm: 2000 }).expect(200);
    await owner.patch(path, { initialKm: 2000, plate: 'LJ 1' }).expect(200);
  });

  it('samostojen vpis števca izbriše, vpisa servisa pa ne', async () => {
    const { id } = await addBike();
    const path = `/motorcycles/${id}/readings`;
    await owner.post(path, { date: '2026-01-05', km: 230000 }).expect(201);
    await owner
      .post(`/motorcycles/${id}/services`, {
        date: '2026-01-04',
        km: 22000,
        items: [{ serviceTypeId: 'chain' }],
      })
      .expect(201);

    const list = (await owner.get(path).expect(200))
      .body as ReadingListItemDto[];
    expect(list.map(({ km, fromService }) => [km, fromService])).toEqual([
      [230000, false],
      [22000, true],
    ]);
    const [typo, fromService] = list.map((reading) => `${path}/${reading.id}`);

    await stranger.get(path).expect(404);
    await stranger.delete(typo).expect(404);
    await owner.delete(fromService).expect(400);
    await owner.delete(typo).expect(204);
    await owner.delete(typo).expect(404);
    const detail = await owner.get(`/motorcycles/${id}`).expect(200);
    expect((detail.body as MotorcycleDto).currentKm).toBe(22000);
  });

  it('tuj in neobstoječ motocikel vrneta enak 404', async () => {
    const { id } = await addBike();
    const foreign = await stranger.get(`/motorcycles/${id}`).expect(404);
    const missing = await stranger.get('/motorcycles/ne-obstaja').expect(404);
    expect(foreign.body).toEqual(missing.body);

    await stranger.patch(`/motorcycles/${id}`, { year: 2000 }).expect(404);
    await stranger
      .post(`/motorcycles/${id}/readings`, { date: '2026-01-01', km: 1 })
      .expect(404);
  });

  it('delavnica vidi motocikel samo z veljavnim dostopom', async () => {
    const { id } = await addBike();
    const path = `/motorcycles/${id}`;
    await workshop.get(path).expect(404);

    const { workshopAccess } = app.get(PrismaService);
    const access = await workshopAccess.create({
      data: {
        motorcycleId: id,
        workshopId: workshop.id,
        validUntil: new Date(Date.now() + 60_000),
      },
    });
    await workshop.get(path).expect(200);

    // Branje ne pomeni pravice do urejanja ali vpisa števca.
    await workshop.patch(path, { year: 2000 }).expect(403);
    await workshop
      .post(`${path}/readings`, { date: '2026-01-01', km: 1 })
      .expect(403);
    await workshop.post('/motorcycles', mt07).expect(403);

    const where = { id: access.id };
    await workshopAccess.update({ where, data: { status: 'REVOKED' } });
    await workshop.get(path).expect(404);
    await workshopAccess.update({
      where,
      data: { status: 'ACTIVE', validUntil: new Date(Date.now() - 1000) },
    });
    await workshop.get(path).expect(404);
  });

  it.each([
    ['brez znamke', { make: undefined }],
    ['letnik kot besedilo', { year: '2019' }],
    ['negativni kilometri', { initialKm: -1 }],
    ['prevelik števec', { initialKm: 3_000_000_000 }],
    ['neobstoječ datum', { purchaseDate: '2026-02-30' }],
    ['števec ur null', { hasHourMeter: null }],
    ['tuj lastnik', { ownerId: 'x' }],
  ])('dodajanje zavrne: %s', (_name, change) =>
    owner.post('/motorcycles', { ...mt07, ...change }).expect(400),
  );

  it('urejanje zavrne null v obveznem polju', async () => {
    const { id } = await addBike();
    await owner.patch(`/motorcycles/${id}`, { make: null }).expect(400);
  });
});
