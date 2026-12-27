import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router';
import { beforeEach, expect, it } from 'vitest';
import { App } from '../App';
import { endSession, startSession } from '../api/session';
import { mockApi } from '../test-api';

const motorcycle = {
  id: 'm1',
  make: 'Yamaha',
  model: 'MT-07',
  year: 2019,
  plate: 'LJ AB-123',
  vin: null,
  currentKm: 23480,
  currentHours: null,
};
const chain = {
  serviceTypeId: 'chain',
  name: 'Čiščenje in mazanje verige',
  status: 'SOON',
  worst: 0.3,
  remainingKm: 180,
  dueKm: 23660,
};
const service = {
  id: 's1',
  date: '2026-09-12T00:00:00.000Z',
  km: 22960,
  engineHours: null,
  note: 'Naslednjič preveri verigo.',
  addedBy: {
    firstName: 'Moto',
    lastName: 'Center',
    workshopName: 'Moto Center',
  },
  items: [
    {
      id: 'i1',
      serviceType: { id: 'oil-change', name: 'Menjava olja in filtra' },
      parts: 'Motul 7100 10W-40',
      price: 98,
    },
    {
      id: 'i2',
      serviceType: { id: 'brake-fluid', name: 'Zavorna tekočina' },
      parts: null,
      price: 47,
    },
  ],
  totalPrice: 145,
};

const api = {
  'GET /users/me': () => ({
    body: { firstName: 'Ana', lastName: 'Novak', role: 'OWNER' },
  }),
  'GET /motorcycles': () => ({ body: [{ ...motorcycle, nextDue: chain }] }),
  'GET /motorcycles/m1': () => ({ body: motorcycle }),
  'GET /motorcycles/m1/schedule': () => ({ body: [chain] }),
  'GET /motorcycles/m1/access': () => ({ body: [] }),
  'GET /motorcycles/m1/services': () => ({ body: [service] }),
};

const renderAt = (path: string) =>
  render(
    <MemoryRouter initialEntries={[path]}>
      <App />
    </MemoryRouter>,
  );

beforeEach(() => startSession({ accessToken: 'a1', refreshToken: 'r1' }));

it('s seznama odpre podrobnosti s posegi in zgodovino', async () => {
  mockApi(api);
  renderAt('/');
  await userEvent.click(
    await screen.findByRole('link', { name: 'Yamaha MT-07' }),
  );

  const schedule = await screen.findByRole('region', {
    name: 'Naslednji posegi',
  });
  expect(await within(schedule).findByText('čez 180 km')).toBeVisible();
  expect(within(schedule).getByText('Rok: 23.660 km')).toBeVisible();

  const history = screen.getByRole('region', { name: 'Zgodovina servisov' });
  expect(await within(history).findByText('12. sep. 2026')).toBeVisible();
  expect(history).toHaveTextContent('22.960 km · vpis: Moto Center');
  expect(history).toHaveTextContent('Motul 7100 10W-40');
  expect(history).toHaveTextContent(/145,00\s€/);
  expect(history).toHaveTextContent('Naslednjič preveri verigo.');
});

it('nov motocikel nima zgodovine', async () => {
  mockApi({ ...api, 'GET /motorcycles/m1/services': () => ({ body: [] }) });
  renderAt('/motocikli/m1');

  expect(
    await screen.findByText('Vpisanega še ni nobenega servisa.'),
  ).toBeVisible();
});

it('neobstoječ motocikel pokaže sporočilo in pot nazaj', async () => {
  const notFound = () => ({
    status: 404,
    body: { message: 'Motocikel ne obstaja.' },
  });
  mockApi({
    ...api,
    'GET /motorcycles/m1': notFound,
    'GET /motorcycles/m1/schedule': notFound,
    'GET /motorcycles/m1/services': notFound,
  });
  renderAt('/motocikli/m1');

  expect(await screen.findByRole('alert')).toHaveTextContent(
    'Motocikel ne obstaja.',
  );
  expect(screen.queryByRole('button', { name: 'Poskusi znova' })).toBeNull();
  expect(screen.getByRole('link', { name: /Moji motocikli/ })).toBeVisible();
});

it('napaka v enem delu ne skrije drugih', async () => {
  mockApi({
    ...api,
    'GET /motorcycles/m1/schedule': () => ({
      status: 403,
      body: { message: 'Izračun ni uspel.' },
    }),
  });
  renderAt('/motocikli/m1');

  expect(await screen.findByText('Izračun ni uspel.')).toBeVisible();
  expect(await screen.findByText('12. sep. 2026')).toBeVisible();
});

async function logIn() {
  await userEvent.type(
    await screen.findByLabelText('E-poštni naslov'),
    'a@b.si',
  );
  await userEvent.type(screen.getByLabelText('Geslo'), 'geslo123');
  await userEvent.click(screen.getByRole('button', { name: 'Prijava' }));
}
const loginApi = {
  ...api,
  'POST /auth/login': () => ({
    body: { accessToken: 'a2', refreshToken: 'r2' },
  }),
};

it('po odjavi se nova prijava začne na seznamu', async () => {
  mockApi(loginApi);
  renderAt('/motocikli/m1');
  await userEvent.click(await screen.findByRole('button', { name: 'Odjava' }));
  await logIn();

  expect(
    await screen.findByRole('heading', { name: 'Moji motocikli' }),
  ).toBeVisible();
});

it('neposredna povezava se odpre po prijavi', async () => {
  endSession();
  mockApi(loginApi);
  renderAt('/motocikli/m1');
  await logIn();

  expect(
    await screen.findByRole('heading', { name: 'Naslednji posegi' }),
  ).toBeVisible();
});
