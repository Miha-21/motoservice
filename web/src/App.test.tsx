import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { App } from './App';
import { endSession, getRefreshToken, startSession } from './api/session';

const owner = { firstName: 'Ana', lastName: 'Novak', role: 'OWNER' };
const motorcycle = {
  id: 'm1',
  make: 'Yamaha',
  model: 'MT-07',
  year: 2019,
  plate: 'LJ AB-123',
  currentKm: 23480,
  currentHours: null,
  nextDue: {
    serviceTypeId: 'chain',
    name: 'Čiščenje in mazanje verige',
    status: 'SOON',
    worst: 0.3,
    remainingKm: 180,
  },
};
const unauthorized = { status: 401, body: { message: 'Prijava je potrebna.' } };

type Reply = { status?: number; body: unknown };
type Handler = (init: { token?: string; body?: unknown }) => Reply;

/** Nadomesti zaledje; vrne seznam klicev v obliki »METODA pot«. */
function mockApi(handlers: Record<string, Handler>): string[] {
  const calls: string[] = [];
  vi.stubGlobal('fetch', async (url: string, init: RequestInit) => {
    const call = `${init.method} ${url.replace('http://api.test/api/v1', '')}`;
    calls.push(call);
    const headers = init.headers as Record<string, string>;
    const { status = 200, body } = handlers[call]({
      token: headers.Authorization?.replace('Bearer ', ''),
      body: init.body ? JSON.parse(init.body as string) : undefined,
    });
    return new Response(JSON.stringify(body), { status });
  });
  return calls;
}

const requires =
  (valid: string, body: unknown): Handler =>
  ({ token }) =>
    token === valid ? { body } : unauthorized;

const renderApp = () =>
  render(
    <MemoryRouter>
      <App />
    </MemoryRouter>,
  );

beforeEach(() => endSession());

describe('prijava', () => {
  it('po prijavi pokaže motocikle s stanjem, odjava pa vrne na prijavo', async () => {
    const user = userEvent.setup();
    mockApi({
      'POST /auth/login': ({ body }) => {
        expect(body).toEqual({
          email: 'ana@example.com',
          password: 'geslo123',
        });
        return { body: { accessToken: 'a1', refreshToken: 'r1' } };
      },
      'GET /users/me': requires('a1', owner),
      'GET /motorcycles': requires('a1', [motorcycle]),
    });
    renderApp();

    await user.type(
      screen.getByLabelText('E-poštni naslov'),
      'ana@example.com',
    );
    await user.type(screen.getByLabelText('Geslo'), 'geslo123');
    await user.click(screen.getByRole('button', { name: 'Prijava' }));

    expect(await screen.findByText('Yamaha MT-07')).toBeVisible();
    expect(screen.getByText('Ana Novak')).toBeVisible();
    expect(screen.getByText('Kmalu')).toBeVisible();
    expect(screen.getByText(/čez 180 km/)).toBeVisible();

    await user.click(screen.getByRole('button', { name: 'Odjava' }));
    expect(screen.getByRole('button', { name: 'Prijava' })).toBeVisible();
    expect(getRefreshToken()).toBeNull();
  });

  it('ob napačnem geslu pokaže sporočilo zaledja', async () => {
    const user = userEvent.setup();
    mockApi({
      'POST /auth/login': () => ({
        status: 401,
        body: { message: 'Napačen e-poštni naslov ali geslo.' },
      }),
    });
    renderApp();

    await user.type(
      screen.getByLabelText('E-poštni naslov'),
      'ana@example.com',
    );
    await user.type(screen.getByLabelText('Geslo'), 'napacno');
    await user.click(screen.getByRole('button', { name: 'Prijava' }));

    expect(await screen.findByRole('alert')).toHaveTextContent(
      'Napačen e-poštni naslov ali geslo.',
    );
  });
});

describe('seja', () => {
  it('potekel žeton osveži enkrat in ponovi klic', async () => {
    startSession({ accessToken: 'potekel', refreshToken: 'r1' });
    const calls = mockApi({
      'POST /auth/refresh': () => ({ body: { accessToken: 'a2' } }),
      'GET /users/me': requires('a2', owner),
      'GET /motorcycles': requires('a2', [motorcycle]),
    });
    renderApp();

    expect(await screen.findByText('Yamaha MT-07')).toBeVisible();
    expect(calls.filter((c) => c === 'POST /auth/refresh')).toHaveLength(1);
  });

  it('ob neveljavnem žetonu za osvežitev vrne na prijavo', async () => {
    startSession({ accessToken: 'potekel', refreshToken: 'potekel' });
    mockApi({
      'POST /auth/refresh': () => unauthorized,
      'GET /users/me': () => unauthorized,
    });
    renderApp();

    expect(await screen.findByLabelText('Geslo')).toBeVisible();
    expect(getRefreshToken()).toBeNull();
  });

  it('delavnici pove, da pogled zanjo še ni na voljo', async () => {
    startSession({ accessToken: 'a1', refreshToken: 'r1' });
    mockApi({
      'GET /users/me': requires('a1', { ...owner, role: 'WORKSHOP' }),
    });
    renderApp();

    expect(await screen.findByText(/samo lastnikom/)).toBeVisible();
  });
});
