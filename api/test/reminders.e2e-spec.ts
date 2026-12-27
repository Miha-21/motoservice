import { randomUUID } from 'node:crypto';
import { INestApplication } from '@nestjs/common';
import { App } from 'supertest/types';
import type { PushSubscription } from '../src/generated/prisma/client';
import type { MotorcycleDto } from '../src/motorcycles/dto/motorcycle.dto';
import { PrismaService } from '../src/prisma/prisma.service';
import {
  PushSender,
  type PushMessage,
  type PushResult,
} from '../src/reminders/push-sender';
import { RemindersService } from '../src/reminders/reminders.service';
import { createApp } from './create-app';
import { registerUser } from './register-user';

describe('Opomniki (e2e)', () => {
  let app: INestApplication<App>;
  let prisma: PrismaService;
  let sent: { endpoint: string; message: PushMessage }[];
  let result: PushResult;

  beforeAll(async () => {
    app = await createApp();
    prisma = app.get(PrismaService);
    jest
      .spyOn(app.get(PushSender), 'send')
      .mockImplementation((to: PushSubscription, message) => {
        sent.push({ endpoint: to.endpoint, message });
        return Promise.resolve(result);
      });
  });

  beforeEach(() => {
    sent = [];
    result = 'sent';
  });

  afterAll(async () => {
    await app.close();
  });

  const subscription = () => ({
    endpoint: `https://fcm.googleapis.com/fcm/send/${randomUUID()}`,
    keys: { p256dh: 'B'.repeat(87), auth: 'a'.repeat(22) },
  });

  /** Pošlje opomnike in vrne tiste za naslov (v bazi so tudi drugi). */
  async function run(endpoint: string): Promise<PushMessage[]> {
    sent = [];
    await app.get(RemindersService).sendDue();
    return sent
      .filter((item) => item.endpoint === endpoint)
      .map(({ message }) => message);
  }

  /** Lastnik z motociklom, ki mu je potekel rok za verigo (600 km). */
  async function setup() {
    const owner = await registerUser(app);
    const res = await owner
      .post('/motorcycles', { make: 'Yamaha', model: 'MT-07', year: 2019 })
      .expect(201);
    const { id } = res.body as MotorcycleDto;
    await owner
      .post(`/motorcycles/${id}/readings`, { date: '2026-01-01', km: 700 })
      .expect(201);
    const target = subscription();
    await owner.post('/push/subscriptions', target).expect(204);
    return { owner, id, target, endpoint: target.endpoint };
  }

  it('isti opomnik pošlje največ enkrat na teden', async () => {
    const { id, endpoint } = await setup();
    await expect(run(endpoint)).resolves.toEqual([
      {
        title: 'Yamaha MT-07',
        body: 'Čez rok: Čiščenje in mazanje verige',
        path: `/motocikli/${id}`,
      },
    ]);
    await expect(run(endpoint)).resolves.toEqual([]);

    const age = (days: number) =>
      prisma.sentReminder.updateMany({
        where: { motorcycleId: id },
        data: { sentAt: new Date(Date.now() - days * 24 * 60 * 60 * 1000) },
      });
    await age(6);
    await expect(run(endpoint)).resolves.toEqual([]);
    await age(7);
    await expect(run(endpoint)).resolves.toHaveLength(1);
  });

  it('neuspelo pošiljanje ponovi, odjavljen brskalnik izbriše', async () => {
    const { endpoint } = await setup();
    result = 'failed';
    await expect(run(endpoint)).resolves.toHaveLength(1);
    result = 'gone';
    await expect(run(endpoint)).resolves.toHaveLength(1);
    await expect(run(endpoint)).resolves.toEqual([]);
    await expect(
      prisma.pushSubscription.count({ where: { endpoint } }),
    ).resolves.toBe(0);
  });

  it('naročnina brskalnika preide na zadnjega prijavljenega lastnika', async () => {
    const { target, endpoint } = await setup();
    const other = await registerUser(app);
    await other.post('/push/subscriptions', target).expect(204);
    await expect(run(endpoint)).resolves.toEqual([]);
  });

  it('zavrne neznan strežnik, neveljavne ključe in delavnico', async () => {
    const owner = await registerUser(app);
    const valid = subscription();
    for (const invalid of [
      { endpoint: 'https://example.com/push' },
      { endpoint: 'http://fcm.googleapis.com/fcm/send/x' },
      { endpoint: 'https://fcm.googleapis.com.example.com/x' },
      { endpoint: 'https://fcm.googleapis.com@example.com/x' },
      { endpoint: 'https://localhost/push.apple.com/x' },
      { keys: { p256dh: 'x', auth: 'y' } },
      { keys: undefined },
    ]) {
      await owner
        .post('/push/subscriptions', { ...valid, ...invalid })
        .expect(400);
    }
    // V testih ključev VAPID ni.
    const key = await owner.get('/push/key').expect(200);
    expect(key.body).toEqual({ publicKey: null });

    const workshop = await registerUser(app, 'WORKSHOP');
    await workshop.post('/push/subscriptions', valid).expect(403);
  });
});
