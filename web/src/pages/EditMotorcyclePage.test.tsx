import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router';
import { beforeEach, expect, it } from 'vitest';
import { App } from '../App';
import { startSession } from '../api/session';
import { mockApi } from '../test-api';

const ktm = {
  id: 'm1',
  make: 'KTM',
  model: '350 EXC-F',
  year: 2021,
  plate: 'LJ AB-123',
  vin: null,
  hasHourMeter: true,
  purchaseDate: '2021-05-10T00:00:00.000Z',
  initialKm: 0,
  initialHours: 12.5,
  currentKm: 0,
  currentHours: 112,
};
const unchanged = {
  make: 'KTM',
  model: '350 EXC-F',
  year: 2021,
  plate: 'LJ AB-123',
  vin: null,
  hasHourMeter: true,
  purchaseDate: '2021-05-10',
  initialKm: 0,
  initialHours: 12.5,
};

/** Odpre urejanje s strani s podrobnostmi; vrne poslane spremembe. */
async function openEdit() {
  let current: object = ktm;
  const sent: unknown[] = [];
  mockApi({
    'GET /users/me': () => ({
      body: { firstName: 'Ana', lastName: 'Novak', role: 'OWNER' },
    }),
    'GET /motorcycles/m1': () => ({ body: current }),
    'GET /motorcycles/m1/schedule': () => ({ body: [] }),
    'GET /motorcycles/m1/access': () => ({ body: [] }),
    'GET /motorcycles/m1/services': () => ({ body: [] }),
    'PATCH /motorcycles/m1': ({ body }) => {
      sent.push(body);
      current = { ...ktm, ...(body as object) };
      return { body: current };
    },
  });
  render(
    <MemoryRouter initialEntries={['/motocikli/m1']}>
      <App />
    </MemoryRouter>,
  );
  await userEvent.click(await screen.findByRole('link', { name: 'Uredi' }));
  return sent;
}
const save = () =>
  userEvent.click(screen.getByRole('button', { name: 'Shrani spremembe' }));

beforeEach(() => startSession({ accessToken: 'a1', refreshToken: 'r1' }));

it('popravi podatke, nespremenjena polja pa ohrani', async () => {
  const sent = await openEdit();
  const model = screen.getByLabelText('Model');
  await userEvent.clear(model);
  await userEvent.type(model, '250 EXC-F');
  await userEvent.clear(screen.getByLabelText(/^Registrska oznaka/));
  await save();

  expect(
    await screen.findByRole('heading', { name: 'KTM 250 EXC-F' }),
  ).toBeVisible();
  expect(sent).toEqual([{ ...unchanged, model: '250 EXC-F', plate: null }]);
});

it('brez števca ur ne pošlje začetnih ur', async () => {
  const sent = await openEdit();
  await userEvent.click(screen.getByRole('checkbox'));
  await save();

  await screen.findByRole('heading', { name: 'KTM 350 EXC-F' });
  expect(sent).toEqual([
    { ...unchanged, hasHourMeter: false, initialHours: null },
  ]);
});
