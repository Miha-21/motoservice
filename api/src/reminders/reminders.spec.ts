import type { ConfigService } from '@nestjs/config';
import { sendNotification, WebPushError } from 'web-push';
import type { PushSubscription } from '../generated/prisma/client';
import { PushSender } from './push-sender';
import { isDaytime } from './reminders.service';

jest.mock('web-push', () => ({
  ...jest.requireActual<object>('web-push'),
  sendNotification: jest.fn(),
}));

const sender = (env: Record<string, string>) =>
  new PushSender({ get: (key: string) => env[key] } as ConfigService);
const env = {
  VAPID_PUBLIC_KEY: 'javni',
  VAPID_PRIVATE_KEY: 'zasebni',
  VAPID_SUBJECT: 'https://example.com',
};
const to = { endpoint: 'https://x', p256dh: 'p', auth: 'a' };
const message = { title: 'MT-07', body: 'Kmalu: Svečke', path: '/' };
const send = (from: PushSender) => from.send(to as PushSubscription, message);

describe('PushSender', () => {
  const mocked = jest.mocked(sendNotification);
  const fail = (status: number) =>
    mocked.mockRejectedValueOnce(
      new WebPushError('napaka', status, {}, '', 'https://x'),
    );

  it('brez ključev je izklopljen', async () => {
    const off = sender({ ...env, VAPID_PRIVATE_KEY: '' });
    expect(off.publicKey).toBeNull();
    await expect(send(off)).resolves.toBe('failed');
    expect(mocked).not.toHaveBeenCalled();
  });

  it('loči poslano, odjavljeno in neuspelo obvestilo', async () => {
    const on = sender(env);
    jest.spyOn(on['logger'], 'warn').mockImplementation();
    await expect(send(on)).resolves.toBe('sent');
    expect(mocked.mock.lastCall?.[1]).toBe(JSON.stringify(message));
    fail(410);
    await expect(send(on)).resolves.toBe('gone');
    fail(500);
    await expect(send(on)).resolves.toBe('failed');
    mocked.mockRejectedValueOnce(new Error('timeout'));
    await expect(send(on)).resolves.toBe('failed');
  });
});

it.each([
  ['2026-12-27T05:59:00Z', false],
  ['2026-12-27T06:00:00Z', true],
  ['2026-07-01T05:00:00Z', true],
  ['2026-07-01T18:59:00Z', true],
  ['2026-07-01T19:00:00Z', false],
])('isDaytime(%s) je %s', (moment, expected) => {
  expect(isDaytime(new Date(moment))).toBe(expected);
});
