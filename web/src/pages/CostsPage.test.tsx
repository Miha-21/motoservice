import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router';
import { beforeEach, expect, it } from 'vitest';
import { App } from '../App';
import { startSession } from '../api/session';
import { mockApi } from '../test-api';

const zeros = Array<number>(12).fill(0);
const costs2026 = {
  year: 2026,
  total: 0,
  months: zeros,
  byType: [],
  years: [2025],
};
const costs2025 = {
  year: 2025,
  total: 153,
  months: zeros.with(8, 153),
  byType: [
    { serviceTypeId: 'oil-change', name: 'Menjava olja', total: 138 },
    { serviceTypeId: 'brake-pads', name: 'Zavorne ploščice', total: 15 },
  ],
  years: [2025],
};

beforeEach(() => startSession({ accessToken: 'a1', refreshToken: 'r1' }));

it('pokaže stroške izbranega leta po mesecih in vrsti', async () => {
  mockApi({
    'GET /users/me': () => ({ body: { role: 'OWNER', workshopName: 'x' } }),
    'GET /motorcycles/m1': () => ({ body: { make: 'Yamaha', model: 'MT-07' } }),
    'GET /motorcycles/m1/costs': () => ({ body: costs2026 }),
    'GET /motorcycles/m1/costs?year=2025': () => ({ body: costs2025 }),
  });
  render(
    <MemoryRouter initialEntries={['/motocikli/m1/stroski']}>
      <App />
    </MemoryRouter>,
  );
  expect(
    await screen.findByText('V letu 2026 ni vpisanih stroškov.'),
  ).toBeVisible();

  await userEvent.selectOptions(screen.getByLabelText('Leto'), '2025');

  const byType = await screen.findByRole('region', { name: 'Po vrsti posega' });
  expect(
    within(byType).getByRole('row', { name: /Menjava olja 138,00/ }),
  ).toBeVisible();
  await userEvent.click(screen.getByText('Prikaži kot tabelo'));
  expect(screen.getByRole('row', { name: /september 153,00/ })).toBeVisible();
  expect(screen.getByRole('row', { name: /oktober 0,00/ })).toBeVisible();
  expect(screen.getByLabelText('Leto')).toHaveValue('2025');
});
