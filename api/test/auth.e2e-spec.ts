import { randomUUID } from 'node:crypto';
import { INestApplication } from '@nestjs/common';
import request from 'supertest';
import { App } from 'supertest/types';
import type { TokensDto } from '../src/auth/dto/tokens.dto';
import { createApp } from './create-app';

describe('Prijava (e2e)', () => {
  let app: INestApplication<App>;
  // Naslov je za vsak zagon nov, zato baze ni treba prazniti.
  const email = `ana-${randomUUID()}@example.com`;
  const password = 'varno-geslo';
  const account = { email, password, firstName: 'Ana', lastName: 'Novak' };

  const post = (path: string, body: object) =>
    request(app.getHttpServer()).post(`/api/v1/auth/${path}`).send(body);
  const me = (token?: string) => {
    const req = request(app.getHttpServer()).get('/api/v1/users/me');
    return token ? req.set('Authorization', `Bearer ${token}`) : req;
  };

  beforeAll(async () => {
    app = await createApp();
    await post('register', account).expect(201);
  });

  afterAll(async () => {
    await app.close();
  });

  it('celoten tok: prijava, profil, osvežitev', async () => {
    // Velikost črk v naslovu ni pomembna.
    const login = await post('login', {
      email: email.toUpperCase(),
      password,
    }).expect(200);
    const { accessToken, refreshToken } = login.body as TokensDto;

    const profile = await me(accessToken).expect(200);
    expect(profile.body).toEqual({
      id: expect.any(String) as string,
      email,
      firstName: 'Ana',
      lastName: 'Novak',
      role: 'OWNER',
      workshopName: null,
    });

    const refreshed = await post('refresh', { refreshToken }).expect(200);
    await me((refreshed.body as TokensDto).accessToken).expect(200);

    // Žeton za osvežitev ne sme odpirati zaščitenih klicev.
    await me(refreshToken).expect(401);
  });

  it('brez žetona ali z neveljavnim žetonom vrne 401', async () => {
    await me().expect(401);
    await me('ni-zeton').expect(401);
  });

  it('napačno geslo vrne 401', () =>
    post('login', { email, password: 'napacno-geslo' }).expect(401));

  it('podvojen naslov vrne 409', () =>
    post('register', { ...account, email: email.toUpperCase() }).expect(409));

  it.each([
    ['vlogo ADMIN', { role: 'ADMIN' }],
    ['delavnico brez imena', { role: 'WORKSHOP' }],
    ['kratko geslo', { password: 'kratko' }],
    ['geslo nad 72 bajtov', { password: 'č'.repeat(37) }],
    ['neveljaven naslov', { email: 'ni-naslov' }],
    ['prazno ime', { firstName: '  ' }],
    ['neznano polje', { isAdmin: true }],
  ])('registracija zavrne %s', (_name, change) =>
    post('register', {
      ...account,
      email: `nov-${randomUUID()}@example.com`,
      ...change,
    }).expect(400),
  );

  it('registrira delavnico', async () => {
    const res = await post('register', {
      ...account,
      email: `delavnica-${randomUUID()}@example.com`,
      role: 'WORKSHOP',
      workshopName: 'Moto Center',
    }).expect(201);
    expect(res.body).toMatchObject({
      role: 'WORKSHOP',
      workshopName: 'Moto Center',
    });
    expect(res.body).not.toHaveProperty('passwordHash');
  });
});
