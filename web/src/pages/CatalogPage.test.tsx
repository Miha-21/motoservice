import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router';
import { beforeEach, expect, it } from 'vitest';
import { App } from '../App';
import { startSession } from '../api/session';
import type { ServiceType } from '../api/types';
import { mockApi, type Handler } from '../test-api';

const chain: ServiceType = {
  id: 'chain',
  name: 'Mazanje verige',
  category: 'Pogon',
  intervalKm: 600,
  intervalHours: 5,
  intervalMonths: null,
};

function setup(path: string, handlers: Record<string, Handler> = {}) {
  mockApi({
    'GET /users/me': () => ({
      body: { role: 'ADMIN', firstName: 'Tine', lastName: 'Brezigar' },
    }),
    'GET /catalog/service-types': () => ({ body: [chain] }),
    ...handlers,
  });
  render(
    <MemoryRouter initialEntries={[path]}>
      <App />
    </MemoryRouter>,
  );
}

beforeEach(() => startSession({ accessToken: 'a1', refreshToken: 'r1' }));

it('administrator popravi interval', async () => {
  let types = [chain];
  setup('/', {
    'GET /catalog/service-types': () => ({ body: types }),
    'PUT /catalog/service-types/chain': ({ body }) => {
      types = [{ id: 'chain', ...(body as Omit<ServiceType, 'id'>) }];
      return { body: types[0] };
    },
  });
  expect(await screen.findByText('600 km ali 5 h')).toBeVisible();
  await userEvent.click(
    screen.getByRole('link', { name: 'Uredi: Mazanje verige' }),
  );
  const km = await screen.findByLabelText('Kilometri');
  await userEvent.clear(km);
  await userEvent.type(km, '1.000');
  await userEvent.clear(screen.getByLabelText('Ure motorja'));
  await userEvent.type(screen.getByLabelText('Meseci'), '2');
  await userEvent.click(
    screen.getByRole('button', { name: 'Shrani spremembe' }),
  );

  expect(await screen.findByText('1.000 km ali 2 meseca')).toBeVisible();
});

it('ob dodajanju pokaže napako zaledja', async () => {
  let sent: unknown;
  setup('/sifrant/nova', {
    'POST /catalog/service-types': ({ body }) => {
      sent = body;
      return { status: 409, body: { message: 'Tak naziv že obstaja.' } };
    },
  });
  await userEvent.type(await screen.findByLabelText('Naziv'), 'Vilice');
  await userEvent.type(screen.getByLabelText('Kategorija'), 'Vzmetenje');
  await userEvent.click(
    screen.getByRole('button', { name: 'Dodaj vrsto posega' }),
  );

  expect(await screen.findByText('Tak naziv že obstaja.')).toBeVisible();
  expect(sent).toEqual({
    name: 'Vilice',
    category: 'Vzmetenje',
    intervalKm: null,
    intervalHours: null,
    intervalMonths: null,
  });
});

it('administratorja z zaslona motocikla vrne na šifrant', async () => {
  setup('/motocikli/m1');
  expect(
    await screen.findByRole('heading', { name: 'Vrste posegov' }),
  ).toBeVisible();
});

it('lastniku šifranta ne ponudi', async () => {
  setup('/sifrant/nova', {
    'GET /users/me': () => ({ body: { role: 'OWNER', workshopName: 'x' } }),
    'GET /motorcycles': () => ({ body: [] }),
  });
  expect(
    await screen.findByRole('heading', { name: 'Moji motocikli' }),
  ).toBeVisible();
});
