import { fireEvent, render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router';
import { beforeEach, expect, it, vi } from 'vitest';
import { App } from '../App';
import { startSession } from '../api/session';
import { mockApi } from '../test-api';

const motorcycle = {
  id: 'm1',
  make: 'KTM',
  model: '350 EXC-F',
  year: 2021,
  hasHourMeter: true,
  currentKm: 0,
  currentHours: 112,
};
const oil = {
  id: 'oil-change',
  name: 'Menjava olja in filtra',
  category: 'Motor',
};
const fluid = {
  id: 'brake-fluid',
  name: 'Zavorna tekočina',
  category: 'Zavore',
};

function setup(post: (body: unknown) => { status?: number; body: unknown }) {
  let services: unknown[] = [];
  const onPost = vi.fn(post);
  const calls = mockApi({
    'GET /users/me': () => ({
      body: { firstName: 'Ana', lastName: 'Novak', role: 'OWNER' },
    }),
    'GET /motorcycles/m1': () => ({ body: motorcycle }),
    'GET /motorcycles/m1/schedule': () => ({ body: [] }),
    'GET /motorcycles/m1/access': () => ({ body: [] }),
    'GET /motorcycles/m1/services': () => ({ body: services }),
    'GET /catalog/service-types': () => ({ body: [oil, fluid] }),
    'POST /motorcycles/m1/services': ({ body }) => {
      const reply = onPost(body);
      if (!reply.status) services = [reply.body];
      return reply;
    },
  });
  render(
    <MemoryRouter initialEntries={['/motocikli/m1']}>
      <App />
    </MemoryRouter>,
  );
  return { calls, onPost };
}

const openForm = async () =>
  userEvent.click(await screen.findByRole('link', { name: 'Vnesi servis' }));
const submit = () =>
  userEvent.click(screen.getByRole('button', { name: 'Shrani servis' }));
const item = (number: number) =>
  within(screen.getByRole('group', { name: `${number}. postavka` }));

beforeEach(() => startSession({ accessToken: 'a1', refreshToken: 'r1' }));

it('shrani servis s postavkami in pokaže osveženo zgodovino', async () => {
  const { onPost } = setup(() => ({
    body: {
      id: 's1',
      date: '2026-12-20T00:00:00.000Z',
      km: null,
      engineHours: 112.5,
      note: null,
      addedBy: { firstName: 'Ana', lastName: 'Novak', workshopName: null },
      items: [{ id: 'i1', serviceType: oil, parts: null, price: 45.5 }],
      totalPrice: 45.5,
    },
  }));
  expect(
    await screen.findByText('Vpisanega še ni nobenega servisa.'),
  ).toBeVisible();
  await openForm();

  fireEvent.change(await screen.findByLabelText('Datum'), {
    target: { value: '2026-12-20' },
  });
  await userEvent.type(screen.getByLabelText(/^Ure motorja/), '112,5');

  // Prva postavka se odstrani, ostali dve morata ohraniti svoje vrednosti.
  await userEvent.click(screen.getByRole('button', { name: 'Dodaj postavko' }));
  await userEvent.click(screen.getByRole('button', { name: 'Dodaj postavko' }));
  await userEvent.selectOptions(item(2).getByRole('combobox'), oil.name);
  await userEvent.type(item(2).getByLabelText('Deli in material'), 'Motul');
  await userEvent.type(item(2).getByLabelText('Cena (€)'), '45,50');
  await userEvent.selectOptions(item(3).getByRole('combobox'), fluid.name);
  await userEvent.click(
    screen.getByRole('button', { name: 'Odstrani 1. postavko' }),
  );
  await submit();

  expect(await screen.findByText('20. dec. 2026')).toBeVisible();
  expect(onPost).toHaveBeenCalledExactlyOnceWith({
    date: '2026-12-20',
    km: null,
    engineHours: 112.5,
    items: [
      { serviceTypeId: 'oil-change', parts: 'Motul', price: 45.5 },
      { serviceTypeId: 'brake-fluid', parts: null, price: null },
    ],
    note: null,
  });
});

it('neveljavnega števila ne pošlje', async () => {
  const { onPost } = setup(() => ({ body: {} }));
  await openForm();

  await userEvent.selectOptions(await screen.findByRole('combobox'), oil.name);
  await userEvent.type(screen.getByLabelText('Cena (€)'), 'veliko');
  await submit();

  expect(await screen.findByRole('alert')).toHaveTextContent(
    '1. postavka, cena: vpiši veljavno število.',
  );
  expect(onPost).not.toHaveBeenCalled();
});

it('ob zavrnitvi pokaže sporočilo zaledja in ohrani vnos', async () => {
  const message = 'Stanje števca je nižje od prejšnjega vpisa (112 h).';
  setup(() => ({ status: 400, body: { message } }));
  await openForm();

  await userEvent.selectOptions(await screen.findByRole('combobox'), oil.name);
  await userEvent.type(screen.getByLabelText(/^Ure motorja/), '11');
  await submit();

  expect(await screen.findByRole('alert')).toHaveTextContent(message);
  expect(screen.getByLabelText(/^Ure motorja/)).toHaveValue('11');
  expect(screen.getByRole('combobox')).toHaveValue('oil-change');
});
