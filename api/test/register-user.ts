import { randomUUID } from 'node:crypto';
import { INestApplication } from '@nestjs/common';
import request from 'supertest';
import { App } from 'supertest/types';
import type { TokensDto } from '../src/auth/dto/tokens.dto';
import type { Role } from '../src/generated/prisma/client';
import { PrismaService } from '../src/prisma/prisma.service';
import type { UserProfileDto } from '../src/users/dto/user-profile.dto';

/** Ustvari in prijavi novega uporabnika ter vrne njegov odjemalec API. */
export async function registerUser(
  app: INestApplication<App>,
  role: Role = 'OWNER',
) {
  const server = app.getHttpServer();
  const email = `${randomUUID()}@example.com`;
  const credentials = {
    email,
    password: 'varno-geslo',
  };
  const registered = await request(server)
    .post('/api/v1/auth/register')
    .send({
      ...credentials,
      firstName: 'Test',
      lastName: 'Uporabnik',
      // Administrator se ne more registrirati, vlogo dobi v bazi.
      role: role === 'ADMIN' ? 'OWNER' : role,
      ...(role === 'WORKSHOP' && { workshopName: 'Delavnica' }),
    })
    .expect(201);
  const { id } = registered.body as UserProfileDto;
  if (role === 'ADMIN') {
    await app.get(PrismaService).user.update({ where: { id }, data: { role } });
  }
  const login = await request(server)
    .post('/api/v1/auth/login')
    .send(credentials)
    .expect(200);

  const { accessToken } = login.body as TokensDto;
  const send = (
    method: 'get' | 'post' | 'put' | 'patch' | 'delete',
    path: string,
  ) =>
    request(server)
      [method](`/api/v1${path}`)
      .set('Authorization', `Bearer ${accessToken}`);

  return {
    id,
    email,
    get: (path: string) => send('get', path),
    post: (path: string, body: object) => send('post', path).send(body),
    put: (path: string, body: object) => send('put', path).send(body),
    patch: (path: string, body: object) => send('patch', path).send(body),
    delete: (path: string) => send('delete', path),
  };
}

export type TestUser = Awaited<ReturnType<typeof registerUser>>;
