import { fireEvent, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router';
import { beforeEach, expect, it, vi } from 'vitest';
import { App } from '../App';
import { startSession } from '../api/session';
import { type Handler, mockApi } from '../test-api';

const created = {
  id: 'm1',
  make: 'KTM',
  model: '350 EXC-F',
  year: 2021,
  plate: null,
  vin: null,
  hasHourMeter: true,
  currentKm: 0,
  currentHours: 12.5,
};

function setup(path: string, handlers: Record<string, Handler>) {
  mockApi({
    'GET /users/me': () => ({
      body: { firstName: 'Ana', lastName: 'Novak', role: 'OWNER' },
    }),
    'GET /motorcycles': () => ({ body: [] }),
    'GET /motorcycles/m1': () => ({ body: created }),
    'GET /motorcycles/m1/schedule': () => ({ body: [] }),
    'GET /motorcycles/m1/access': () => ({ body: [] }),
    'GET /motorcycles/m1/readings': () => ({ body: [] }),
    'GET /motorcycles/m1/services': () => ({ body: [] }),
    ...handlers,
  });
  render(
    <MemoryRouter initialEntries={[path]}>
      <App />
    </MemoryRouter>,
  );
}
const type = (label: string | RegExp, text: string) =>
  userEvent.type(screen.getByLabelText(label), text);
const click = (name: string) =>
  userEvent.click(screen.getByRole('button', { name }));

beforeEach(() => startSession({ accessToken: 'a1', refreshToken: 'r1' }));

it('s praznega seznama doda motocikel in odpre njegove podrobnosti', async () => {
  const post = vi.fn((_body: unknown) => ({ status: 201, body: created }));
  setup('/', { 'POST /motorcycles': ({ body }) => post(body) });
  await userEvent.click(
    await screen.findByRole('link', { name: 'Dodaj motocikel' }),
  );

  await type('Znamka', 'KTM');
  await type('Model', '350 EXC-F');
  await type('Letnik', '2021');
  expect(screen.queryByLabelText('Ure motorja ob nakupu')).toBeNull();
  await userEvent.click(screen.getByRole('checkbox'));
  await type('Ure motorja ob nakupu', '12,5');
  fireEvent.change(screen.getByLabelText(/^Datum nakupa/), {
    target: { value: '2021-05-10' },
  });
  await click('Dodaj motocikel');

  expect(
    await screen.findByRole('heading', { name: 'KTM 350 EXC-F' }),
  ).toBeVisible();
  expect(post).toHaveBeenCalledExactlyOnceWith({
    make: 'KTM',
    model: '350 EXC-F',
    year: 2021,
    plate: null,
    vin: null,
    hasHourMeter: true,
    purchaseDate: '2021-05-10',
    initialKm: 0,
    initialHours: 12.5,
  });
});

it('vpiše stanje števca in pokaže novo stanje', async () => {
  let currentHours = 12.5;
  setup('/motocikli/m1', {
    'GET /motorcycles/m1': () => ({ body: { ...created, currentHours } }),
    'POST /motorcycles/m1/readings': ({ body }) => {
      expect(body).toMatchObject({ km: null, engineHours: 20 });
      currentHours = 20;
      return { status: 201, body: {} };
    },
  });
  await userEvent.click(
    await screen.findByRole('link', { name: 'Vpiši stanje števca' }),
  );

  await type(/^Ure motorja/, '20');
  await click('Shrani stanje');

  expect(await screen.findByText('20 h')).toBeVisible();
});

it('pri vpisu števca pokaže razlog zavrnitve', async () => {
  setup('/motocikli/m1/stevec', {
    'POST /motorcycles/m1/readings': () => ({
      status: 400,
      body: { message: 'Vpiši kilometre ali ure motorja.' },
    }),
  });
  await screen.findByLabelText('Datum');
  await click('Shrani stanje');

  expect(await screen.findByRole('alert')).toHaveTextContent(
    'Vpiši kilometre ali ure motorja.',
  );
});

it('izbriše samostojen vpis števca, vpisa servisa pa ne ponudi', async () => {
  const typo = {
    id: 'r1',
    date: '2026-12-20T00:00:00.000Z',
    km: null,
    engineHours: 1120,
    fromService: false,
  };
  const service = { ...typo, id: 'r2', engineHours: 95, fromService: true };
  let readings = [typo, service];
  vi.stubGlobal('confirm', () => true);
  setup('/motocikli/m1/stevec', {
    'GET /motorcycles/m1/readings': () => ({ body: readings }),
    'DELETE /motorcycles/m1/readings/r1': () => {
      readings = [service];
      return { body: null };
    },
  });
  await userEvent.click(
    await screen.findByRole('button', { name: 'Izbriši vpis 1.120 h' }),
  );

  await expect.poll(() => screen.queryByText('1.120 h')).toBeNull();
  expect(screen.getByText('95 h')).toBeVisible();
  expect(screen.queryByRole('button', { name: /^Izbriši/ })).toBeNull();
});
