import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { startSession } from '../api/session';
import { mockApi } from '../test-api';
import { ReminderSettings } from './ReminderSettings';

const json = {
  endpoint: 'https://push.test/1',
  keys: { p256dh: 'p', auth: 'a' },
};
let subscribed: boolean;
let saved: unknown[];
/** Brskalnik naročnino vrne šele, ko se to razreši. */
let subscribing: Promise<void>;

/** Nadomesti vmesnike brskalnika, ki jih jsdom nima. */
function setup(permission: NotificationPermission, publicKey: string | null) {
  const subscription = {
    toJSON: () => ({ ...json, expirationTime: null }),
    unsubscribe: async () => (subscribed = false),
  };
  const registration = {
    pushManager: {
      getSubscription: async () => (subscribed ? subscription : null),
      subscribe: async () => {
        await subscribing;
        subscribed = true;
        return subscription;
      },
    },
  };
  vi.stubGlobal('PushManager', class {});
  vi.stubGlobal('Notification', {
    permission,
    requestPermission: async () => 'granted',
  });
  Object.defineProperty(navigator, 'serviceWorker', {
    configurable: true,
    value: {
      ready: Promise.resolve(registration),
      register: async () => registration,
      getRegistration: async () => registration,
    },
  });
  mockApi({
    'GET /push/key': () => ({ body: { publicKey } }),
    'POST /push/subscriptions': ({ body }) => {
      saved.push(body);
      return { body: null };
    },
  });
  return render(
    <QueryClientProvider client={new QueryClient()}>
      <ReminderSettings />
    </QueryClientProvider>,
  );
}

beforeEach(() => {
  startSession({ accessToken: 'a1', refreshToken: 'r1' });
  subscribed = false;
  saved = [];
  subscribing = Promise.resolve();
});
afterEach(() => {
  Reflect.deleteProperty(navigator, 'serviceWorker');
});

it('opomnike vklopi in izklopi', async () => {
  setup('default', 'kljuc');
  await userEvent.click(
    await screen.findByRole('button', { name: 'Vklopi opomnike' }),
  );
  const off = await screen.findByRole('button', { name: 'Izklopi opomnike' });
  expect(saved[0]).toEqual(json);

  await userEvent.click(off);
  expect(
    await screen.findByRole('button', { name: 'Vklopi opomnike' }),
  ).toBeVisible();
  expect(subscribed).toBe(false);
});

it('med vklapljanjem pove, da lahko traja', async () => {
  let resolve = () => {};
  subscribing = new Promise((done) => (resolve = done));
  setup('default', 'kljuc');
  const button = await screen.findByRole('button', { name: 'Vklopi opomnike' });
  await userEvent.click(button);
  expect(await screen.findByText(/^Vklapljam/)).toBeVisible();
  expect(button).toBeDisabled();

  resolve();
  await screen.findByRole('button', { name: 'Izklopi opomnike' });
  expect(screen.queryByText(/^Vklapljam/)).toBeNull();
});

it('pove, da so obvestila blokirana', async () => {
  setup('denied', 'kljuc');
  expect(await screen.findByText(/blokirana/)).toBeVisible();
});

it('brez ključa zaledja ne pokaže ničesar', async () => {
  const { container } = setup('default', null);
  await new Promise((resolve) => setTimeout(resolve, 50));
  expect(container).toBeEmptyDOMElement();
});
