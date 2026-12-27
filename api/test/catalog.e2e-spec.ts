import { randomUUID } from 'node:crypto';
import { INestApplication } from '@nestjs/common';
import { App } from 'supertest/types';
import type { ServiceTypeDto } from '../src/catalog/dto/service-type.dto';
import { PrismaService } from '../src/prisma/prisma.service';
import { createApp } from './create-app';
import { registerUser, TestUser } from './register-user';

const PATH = '/catalog/service-types';

describe('Šifrant (e2e)', () => {
  let app: INestApplication<App>;
  let admin: TestUser;
  // Vrste so skupne vsem testom, ki tečejo hkrati. Brez intervalov ne
  // vplivajo na izračun rokov, naključna oznaka pa prepreči trke.
  const tag = randomUUID();
  const type = (name: string) => ({
    name: `${name} ${tag}`,
    category: 'Vzmetenje',
  });

  beforeAll(async () => {
    app = await createApp();
    admin = await registerUser(app, 'ADMIN');
  });

  afterAll(async () => {
    await app
      .get(PrismaService)
      .serviceType.deleteMany({ where: { id: { endsWith: tag } } });
    await app.close();
  });

  it('administrator doda in uredi vrsto posega', async () => {
    const res = await admin.post(PATH, type('Olje v vilicah')).expect(201);
    const created = res.body as ServiceTypeDto;
    expect(created).toEqual({
      ...type('Olje v vilicah'),
      id: `olje-v-vilicah-${tag}`,
      intervalKm: null,
      intervalHours: null,
      intervalMonths: null,
    });

    const path = `${PATH}/${created.id}`;
    await admin.put(path, type('Vilice')).expect(200);
    const list = await admin.get(PATH).expect(200);
    expect(list.body).toContainEqual({ ...created, ...type('Vilice') });
    await admin.put(`${PATH}/neznana`, type('Neznana')).expect(404);
  });

  it('zavrne podvojen naziv in neveljavne podatke', async () => {
    await admin.post(PATH, type('Ležaji')).expect(201);
    await admin.post(PATH, type('LEŽAJI')).expect(409);
    await admin.post(PATH, type('Ležaji!')).expect(409);
    const other = await admin.post(PATH, type('Tesnila')).expect(201);
    const { id } = other.body as ServiceTypeDto;
    await admin.put(`${PATH}/${id}`, type('ležaji')).expect(409);

    for (const invalid of [
      { name: ' ' },
      { name: '???' },
      { category: null },
      { intervalKm: 0 },
      { intervalKm: 1.5 },
      { intervalHours: 0 },
      { intervalMonths: -1 },
    ]) {
      await admin.post(PATH, { ...type('Slabo'), ...invalid }).expect(400);
    }
  });

  it('lastnik in delavnica šifranta ne urejata', async () => {
    for (const role of ['OWNER', 'WORKSHOP'] as const) {
      const user = await registerUser(app, role);
      await user.post(PATH, type('Tuje')).expect(403);
      await user.put(`${PATH}/chain`, type('Tuje')).expect(403);
      await user.get(PATH).expect(200);
    }
  });
});
