import { fireEvent, render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router';
import { beforeEach, describe, expect, it } from 'vitest';
import { App } from '../App';
import { endSession, startSession } from '../api/session';
import { type Handler, mockApi } from '../test-api';

const motorcycle = {
  id: 'm1',
  make: 'Yamaha',
  model: 'MT-07',
  year: 2019,
  plate: 'LJ AB-123',
  vin: null,
  hasHourMeter: false,
  currentKm: 23480,
  currentHours: null,
  nextDue: null,
};
const access = {
  id: 'a1',
  validUntil: '2999-01-31',
  workshop: {
    id: 'w1',
    email: 'moto@example.com',
    workshopName: 'Moto Center',
  },
};
const profile =
  (role: string, workshopName: string | null = null) =>
  () => ({
    body: {
      firstName: 'Ana',
      lastName: 'Novak',
      email: 'moto@example.com',
      role,
      workshopName,
    },
  });
const workshop = profile('WORKSHOP', 'Moto Center');

function open(path: string, handlers: Record<string, Handler>) {
  const calls = mockApi({
    'GET /motorcycles/m1': () => ({ body: motorcycle }),
    'GET /motorcycles/m1/schedule': () => ({ body: [] }),
    'GET /motorcycles/m1/services': () => ({ body: [] }),
    'GET /workshop/motorcycles': () => ({
      body: [{ ...motorcycle, accessValidUntil: '2999-01-31' }],
    }),
    ...handlers,
  });
  render(
    <MemoryRouter initialEntries={[path]}>
      <App />
    </MemoryRouter>,
  );
  return calls;
}

beforeEach(() => startSession({ accessToken: 't1', refreshToken: 'r1' }));

describe('lastnik', () => {
  it('dodeli in prekliče dostop', async () => {
    let accesses: unknown[] = [];
    open('/motocikli/m1', {
      'GET /users/me': profile('OWNER'),
      'GET /motorcycles/m1/access': () => ({ body: accesses }),
      'POST /motorcycles/m1/access': ({ body }) => {
        expect(body).toEqual({
          workshopEmail: 'moto@example.com',
          validUntil: '2999-01-31',
        });
        accesses = [access];
        return { status: 201, body: access };
      },
      'DELETE /motorcycles/m1/access/a1': () => {
        accesses = [];
        return { body: null };
      },
    });
    const section = within(
      await screen.findByRole('region', { name: 'Dostop delavnic' }),
    );
    const email = section.getByLabelText('E-poštni naslov delavnice');
    await userEvent.type(email, 'moto@example.com');
    fireEvent.change(section.getByLabelText('Dostop do vključno'), {
      target: { value: '2999-01-31' },
    });
    await userEvent.click(
      section.getByRole('button', { name: 'Dodeli dostop' }),
    );

    expect(await section.findByText('Moto Center')).toBeVisible();
    expect(section.getByText(/do 31\. jan\. 2999/)).toBeVisible();
    expect(email).toHaveValue('');

    await userEvent.click(
      section.getByRole('button', { name: 'Prekliči dostop: Moto Center' }),
    );
    await expect.poll(() => section.queryByText('Moto Center')).toBeNull();
  });

  it('pokaže, zakaj dostopa ni mogoče dodeliti', async () => {
    const message = 'Delavnica s tem e-poštnim naslovom ne obstaja.';
    open('/motocikli/m1', {
      'GET /users/me': profile('OWNER'),
      'GET /motorcycles/m1/access': () => ({ body: [] }),
      'POST /motorcycles/m1/access': () => ({ status: 400, body: { message } }),
    });
    const email = await screen.findByLabelText('E-poštni naslov delavnice');
    await userEvent.type(email, 'nihce@example.com');
    fireEvent.change(screen.getByLabelText('Dostop do vključno'), {
      target: { value: '2999-01-31' },
    });
    await userEvent.click(
      screen.getByRole('button', { name: 'Dodeli dostop' }),
    );

    expect(await screen.findByRole('alert')).toHaveTextContent(message);
    expect(email).toHaveValue('nihce@example.com');
  });
});

describe('delavnica', () => {
  it('vidi motocikle strank, v podrobnostih pa samo vpis servisa', async () => {
    const calls = open('/', { 'GET /users/me': workshop });

    expect(await screen.findByText('Dostop do 31. jan. 2999')).toBeVisible();
    expect(screen.getByText('Moto Center')).toBeVisible();
    expect(screen.queryByRole('link', { name: 'Dodaj motocikel' })).toBeNull();

    await userEvent.click(screen.getByRole('link', { name: 'Yamaha MT-07' }));
    expect(
      await screen.findByRole('link', { name: 'Vnesi servis' }),
    ).toBeVisible();
    expect(screen.queryByRole('link', { name: 'Uredi' })).toBeNull();
    expect(
      screen.queryByRole('link', { name: 'Vpiši stanje števca' }),
    ).toBeNull();
    expect(
      screen.queryByRole('region', { name: 'Dostop delavnic' }),
    ).toBeNull();
    expect(calls).not.toContain('GET /motorcycles/m1/access');
  });

  it('z lastnikovega zaslona jo vrne na začetno stran', async () => {
    open('/motocikli/m1/uredi', { 'GET /users/me': workshop });
    expect(
      await screen.findByRole('heading', { name: 'Motocikli strank' }),
    ).toBeVisible();
  });

  it('brez dostopov pove, kako ga dobi', async () => {
    open('/', {
      'GET /users/me': workshop,
      'GET /workshop/motorcycles': () => ({ body: [] }),
    });
    expect(await screen.findByText('moto@example.com')).toBeVisible();
  });

  it('se registrira z imenom delavnice', async () => {
    endSession();
    open('/registracija', {
      'POST /auth/register': ({ body }) => {
        expect(body).toEqual({
          email: 'moto@example.com',
          password: 'varno-geslo',
          firstName: 'Ana',
          lastName: 'Novak',
          role: 'WORKSHOP',
          workshopName: 'Moto Center',
        });
        return { status: 201, body: {} };
      },
      'POST /auth/login': () => ({
        body: { accessToken: 't1', refreshToken: 'r1' },
      }),
      'GET /users/me': workshop,
    });
    await userEvent.selectOptions(
      screen.getByLabelText('Vrsta računa'),
      'Delavnica',
    );
    const fields: [string | RegExp, string][] = [
      ['Ime delavnice', 'Moto Center'],
      ['Ime', 'Ana'],
      ['Priimek', 'Novak'],
      ['E-poštni naslov', 'moto@example.com'],
      [/^Geslo/, 'varno-geslo'],
    ];
    for (const [label, text] of fields) {
      await userEvent.type(screen.getByLabelText(label), text);
    }
    await userEvent.click(
      screen.getByRole('button', { name: 'Ustvari račun' }),
    );

    expect(
      await screen.findByRole('heading', { name: 'Motocikli strank' }),
    ).toBeVisible();
  });
});
