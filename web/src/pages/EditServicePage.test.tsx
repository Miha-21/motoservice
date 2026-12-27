import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router';
import { beforeEach, expect, it, vi } from 'vitest';
import { App } from '../App';
import { startSession } from '../api/session';
import { mockApi } from '../test-api';

const motorcycle = {
  id: 'm1',
  make: 'Yamaha',
  model: 'MT-07',
  year: 2019,
  hasHourMeter: false,
  currentKm: 22960,
  currentHours: null,
};
const oil = { id: 'oil-change', name: 'Menjava olja', category: 'Motor' };
const chain = { id: 'chain', name: 'Mazanje verige', category: 'Pogon' };
const author = { firstName: 'Ana', lastName: 'Novak', workshopName: null };
const service = {
  id: 's1',
  date: '2026-09-12T00:00:00.000Z',
  km: 22960,
  engineHours: null,
  note: 'Opomba',
  addedBy: author,
  items: [
    { id: 'i1', serviceType: oil, parts: 'Motul', price: 98.5 },
    { id: 'i2', serviceType: chain, parts: null, price: null },
  ],
  totalPrice: 98.5,
  canEdit: true,
};
const foreign = {
  ...service,
  id: 's2',
  date: '2026-10-10T00:00:00.000Z',
  canEdit: false,
};

function open(path = '/motocikli/m1') {
  let services: { id: string }[] = [foreign, service];
  const sent: unknown[] = [];
  const calls = mockApi({
    'GET /users/me': () => ({ body: { ...author, role: 'OWNER' } }),
    'GET /motorcycles/m1': () => ({ body: motorcycle }),
    'GET /motorcycles/m1/schedule': () => ({ body: [] }),
    'GET /motorcycles/m1/access': () => ({ body: [] }),
    'GET /motorcycles/m1/services': () => ({ body: services }),
    'GET /catalog/service-types': () => ({ body: [oil, chain] }),
    'PUT /motorcycles/m1/services/s1': ({ body }) => {
      sent.push(body);
      const updated = { ...service, note: 'Popravljeno' };
      services = [foreign, updated];
      return { body: updated };
    },
    'DELETE /motorcycles/m1/services/s1': () => {
      services = [foreign];
      return { body: null };
    },
  });
  render(
    <MemoryRouter initialEntries={[path]}>
      <App />
    </MemoryRouter>,
  );
  return { calls, sent };
}
const openEdit = async () => {
  const history = await screen.findByRole('region', {
    name: 'Zgodovina servisov',
  });
  // Tuj servis nima povezave za urejanje.
  await userEvent.click(
    await within(history).findByRole('link', { name: /^Uredi servis/ }),
  );
};

beforeEach(() => startSession({ accessToken: 'a1', refreshToken: 'r1' }));

it('uredi servis in ohrani nespremenjena polja', async () => {
  const { sent } = open();
  await openEdit();

  const km = await screen.findByLabelText(/^Kilometri/);
  expect(km).toHaveValue('22960');
  await userEvent.clear(km);
  await userEvent.type(km, '22.690');
  await userEvent.click(
    screen.getByRole('button', { name: 'Odstrani 2. postavko' }),
  );
  await userEvent.click(
    screen.getByRole('button', { name: 'Shrani spremembe' }),
  );

  // Opomba je med osveževanjem kratek čas tudi v polju obrazca.
  const history = await screen.findByRole('region', {
    name: 'Zgodovina servisov',
  });
  expect(within(history).getByText('Popravljeno')).toBeVisible();
  expect(sent).toEqual([
    {
      date: '2026-09-12',
      km: 22690,
      engineHours: null,
      items: [{ serviceTypeId: 'oil-change', parts: 'Motul', price: 98.5 }],
      note: 'Opomba',
    },
  ]);
});

it('servis izbriše šele po potrditvi', async () => {
  const confirm = vi.fn(() => false);
  vi.stubGlobal('confirm', confirm);
  const { calls } = open();
  await openEdit();
  const remove = await screen.findByRole('button', { name: 'Izbriši servis' });

  await userEvent.click(remove);
  expect(calls).not.toContain('DELETE /motorcycles/m1/services/s1');

  confirm.mockReturnValue(true);
  await userEvent.click(remove);
  expect(
    await screen.findByRole('heading', { name: 'Zgodovina servisov' }),
  ).toBeVisible();
  expect(screen.queryByText('12. sep. 2026')).toBeNull();
  expect(screen.getByText('10. okt. 2026')).toBeVisible();
});

it('tujega servisa ne ponudi v urejanje', async () => {
  open('/motocikli/m1/servisi/s2');
  expect(
    await screen.findByText('Tega servisa ne moreš urediti.'),
  ).toBeVisible();
  expect(screen.queryByRole('button', { name: 'Izbriši servis' })).toBeNull();
});
