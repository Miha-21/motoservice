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

  describe('urejanje in brisanje', () => {
    const add = async (user: TestUser, change: object = {}) => {
      const res = await user.post(path, { ...oilChange, ...change });
      expect(res.status).toBe(201);
      return res.body as ServiceDto;
    };
    const allowWorkshop = () =>
      app.get(PrismaService).workshopAccess.create({
        data: {
          motorcycleId: bikeId,
          workshopId: workshop.id,
          validUntil: new Date(Date.now() + 60_000),
        },
      });

    it('zamenja podatke, postavke in stanje števca', async () => {
      const { id, canEdit } = await add(owner);
      expect(canEdit).toBe(true);

      // Tipkarsko napako v števcu je mogoče popraviti tudi navzdol.
      const change = {
        date: '2026-09-13',
        km: 22000,
        items: [{ serviceTypeId: 'chain', price: 12.5 }],
        note: 'Popravek',
      };
      const res = await owner.put(`${path}/${id}`, change).expect(200);
      expect(res.body).toMatchObject({
        id,
        km: 22000,
        note: 'Popravek',
        totalPrice: 12.5,
        items: [{ serviceType: { id: 'chain' } }],
      });
      expect(await currentKm()).toBe(22000);
      const history = await owner.get(path).expect(200);
      expect(history.body).toEqual([res.body]);

      await owner.put(`${path}/${id}`, { ...change, km: null }).expect(200);
      expect(await currentKm()).toBe(0);
      await owner.put(`${path}/${id}`, change).expect(200);
      expect(await currentKm()).toBe(22000);
    });

    it('pri urejanju upošteva druge vpise števca', async () => {
      await owner
        .post(`/motorcycles/${bikeId}/readings`, {
          date: '2026-09-01',
          km: 22500,
        })
        .expect(201);
      const { id } = await add(owner);
      await owner.put(`${path}/${id}`, { ...oilChange, km: 22400 }).expect(400);
      await owner.put(`${path}/${id}`, { ...oilChange, items: [] }).expect(400);
      expect(await currentKm()).toBe(22960);
    });

    it('izbriše servis in samo njegov vpis števca', async () => {
      const reading = { date: '2026-09-01', km: 22500 };
      await owner.post(`/motorcycles/${bikeId}/readings`, reading).expect(201);
      const { id } = await add(owner);

      await owner.delete(`${path}/${id}`).expect(204);
      await owner.delete(`${path}/${id}`).expect(404);
      await owner.get(path).expect(200).expect([]);
      expect(await currentKm()).toBe(22500);
    });

    it('vsak spreminja samo svoje vnose, delavnica 24 ur', async () => {
      const access = await allowWorkshop();
      const own = await add(owner);
      const theirs = await add(workshop, { date: '2026-09-20', km: 23000 });
      const theirsPath = `${path}/${theirs.id}`;

      const seenBy = async (user: TestUser) =>
        Object.fromEntries(
          ((await user.get(path).expect(200)).body as ServiceDto[]).map(
            ({ id, canEdit }) => [id, canEdit],
          ),
        );
      expect(await seenBy(owner)).toEqual({
        [own.id]: true,
        [theirs.id]: false,
      });
      expect(await seenBy(workshop)).toEqual({
        [own.id]: false,
        [theirs.id]: true,
      });

      await owner.put(theirsPath, oilChange).expect(403);
      await owner.delete(theirsPath).expect(403);
      await workshop.delete(`${path}/${own.id}`).expect(403);
      await stranger.delete(theirsPath).expect(404);
      const change = { ...oilChange, date: '2026-09-20', km: 23001 };
      await workshop.put(theirsPath, change).expect(200);

      const prisma = app.get(PrismaService);
      await prisma.service.update({
        where: { id: theirs.id },
        data: { createdAt: new Date(Date.now() - 24 * 60 * 60 * 1000 - 1000) },
      });
      await workshop.put(theirsPath, change).expect(403);
      await workshop.delete(theirsPath).expect(403);
      expect((await seenBy(workshop))[theirs.id]).toBe(false);

      await prisma.workshopAccess.delete({ where: { id: access.id } });
      await workshop.delete(theirsPath).expect(404);
    });

    it('servisa ni mogoče doseči prek drugega motocikla', async () => {
      const { id } = await add(owner);
      const other = await owner
        .post('/motorcycles', { make: 'KTM', model: '350 EXC-F', year: 2021 })
        .expect(201);
      const otherId = (other.body as MotorcycleDto).id;
      await owner.delete(`/motorcycles/${otherId}/services/${id}`).expect(404);
    });
  });
});
