import { INestApplication } from '@nestjs/common';
import { App } from 'supertest/types';
import type { MotorcycleDto } from '../src/motorcycles/dto/motorcycle.dto';
import { today } from '../src/common/dates';
import { PrismaService } from '../src/prisma/prisma.service';
import type { WorkshopAccessDto } from '../src/workshop-access/dto/workshop-access.dto';
import { createApp } from './create-app';
import { registerUser, type TestUser } from './register-user';

describe('Dostop delavnice (e2e)', () => {
  let app: INestApplication<App>;
  let owner: TestUser;
  let stranger: TestUser;
  let workshop: TestUser;
  let bike: string;
  let access: string;

  const grant = async (validUntil = '2999-01-31') =>
    (
      await owner
        .post(access, { workshopEmail: workshop.email, validUntil })
        .expect(201)
    ).body as WorkshopAccessDto;

  beforeAll(async () => {
    app = await createApp();
    [owner, stranger] = await Promise.all([
      registerUser(app),
      registerUser(app),
    ]);
  });

  beforeEach(async () => {
    // Nova delavnica, da dostopi iz drugih testov ne vplivajo na sezname.
    workshop = await registerUser(app, 'WORKSHOP');
    const res = await owner
      .post('/motorcycles', { make: 'Yamaha', model: 'MT-07', year: 2019 })
      .expect(201);
    bike = `/motorcycles/${(res.body as MotorcycleDto).id}`;
    access = `${bike}/access`;
  });

  afterAll(async () => {
    await app.close();
  });

  it('delavnica z dostopom vpiše servis, po preklicu motocikla ne vidi', async () => {
    const service = { date: '2026-09-12', items: [{ serviceTypeId: 'chain' }] };
    await workshop.post(`${bike}/services`, service).expect(404);

    const granted = await grant();
    expect(granted).toEqual({
      id: expect.any(String) as string,
      validUntil: '2999-01-31',
      workshop: {
        id: workshop.id,
        email: workshop.email,
        workshopName: 'Delavnica',
      },
    });
    await owner.get(access).expect(200).expect([granted]);

    await workshop.post(`${bike}/services`, service).expect(201);
    const mine = await workshop.get('/workshop/motorcycles').expect(200);
    expect(mine.body).toEqual([
      expect.objectContaining({
        model: 'MT-07',
        accessValidUntil: '2999-01-31',
        nextDue: expect.any(Object) as object,
      }),
    ]);
    expect((mine.body as object[])[0]).not.toHaveProperty('ownerId');

    await owner.delete(`${access}/${granted.id}`).expect(204);
    await owner.delete(`${access}/${granted.id}`).expect(404);
    await owner.get(access).expect(200).expect([]);
    await workshop.get('/workshop/motorcycles').expect(200).expect([]);
    await workshop.get(bike).expect(404);
    await workshop.post(`${bike}/services`, service).expect(404);

    // Vpisani servis ostane v lastnikovi zgodovini.
    const history = await owner.get(`${bike}/services`).expect(200);
    expect(history.body).toHaveLength(1);
  });

  it('ponovna dodelitev zamenja datum in obnovi preklican dostop', async () => {
    const first = await grant(today());
    await workshop.get(bike).expect(200);
    const extended = await grant('2999-06-30');
    expect(extended).toEqual({ ...first, validUntil: '2999-06-30' });

    await owner.delete(`${access}/${first.id}`).expect(204);
    await grant();
    await workshop.get(bike).expect(200);
    const list = await owner.get(access).expect(200);
    expect(list.body).toHaveLength(1);
  });

  it('potekel dostop ne velja in ni na seznamih', async () => {
    const { id } = await grant();
    await app.get(PrismaService).workshopAccess.update({
      where: { id },
      data: { validUntil: new Date(Date.now() - 1000) },
    });
    await workshop.get(bike).expect(404);
    await workshop.get('/workshop/motorcycles').expect(200).expect([]);
    await owner.get(access).expect(200).expect([]);
  });

  it('dostop ureja samo lastnik motocikla', async () => {
    const { id } = await grant();
    const body = { workshopEmail: workshop.email, validUntil: '2999-01-31' };

    await stranger.get(access).expect(404);
    await stranger.post(access, body).expect(404);
    await stranger.delete(`${access}/${id}`).expect(404);
    await workshop.get(access).expect(403);
    await workshop.post(access, body).expect(403);
    await workshop.delete(`${access}/${id}`).expect(403);
    await owner.get('/workshop/motorcycles').expect(403);

    // Dostopa ni mogoče preklicati prek drugega motocikla.
    const other = await stranger
      .post('/motorcycles', { make: 'KTM', model: '350 EXC-F', year: 2021 })
      .expect(201);
    const otherId = (other.body as MotorcycleDto).id;
    await stranger.delete(`/motorcycles/${otherId}/access/${id}`).expect(404);
    await workshop.get(bike).expect(200);
  });

  it('zavrne neveljaven vnos', async () => {
    const valid = { workshopEmail: workshop.email, validUntil: '2999-01-31' };
    const cases: [object, string][] = [
      [{ validUntil: '2020-01-01' }, 'Datum ne sme biti v preteklosti.'],
      [{ workshopEmail: 'ni-naslov' }, 'E-poštni naslov ni veljaven.'],
      // Lastnik ni delavnica, odgovor je enak kot za neobstoječ račun.
      [{ workshopEmail: stranger.email }, 'Delavnica s tem e-poštnim'],
      [{ workshopEmail: 'nihce@example.com' }, 'Delavnica s tem e-poštnim'],
    ];
    for (const [change, message] of cases) {
      const res = await owner.post(access, { ...valid, ...change }).expect(400);
      expect(JSON.stringify(res.body)).toContain(message);
    }
  });
});
