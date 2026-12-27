import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router';
import { beforeEach, expect, it } from 'vitest';
import { App } from '../App';
import { endSession, getRefreshToken } from '../api/session';
import { mockApi } from '../test-api';

const user = {
  email: 'ana@example.com',
  password: 'varno-geslo',
  firstName: 'Ana',
  lastName: 'Novak',
};

async function fillAndSubmit() {
  render(
    <MemoryRouter>
      <App />
    </MemoryRouter>,
  );
  await userEvent.click(screen.getByRole('link', { name: 'Ustvari račun' }));
  await userEvent.type(screen.getByLabelText('Ime'), user.firstName);
  await userEvent.type(screen.getByLabelText('Priimek'), user.lastName);
  await userEvent.type(screen.getByLabelText('E-poštni naslov'), user.email);
  await userEvent.type(screen.getByLabelText(/^Geslo/), user.password);
  await userEvent.click(screen.getByRole('button', { name: 'Ustvari račun' }));
}

beforeEach(() => endSession());

it('ustvari račun in uporabnika takoj prijavi', async () => {
  const calls = mockApi({
    'POST /auth/register': ({ body }) => {
      expect(body).toEqual({ ...user, role: 'OWNER' });
      return { status: 201, body: {} };
    },
    'POST /auth/login': ({ body }) => {
      expect(body).toEqual({ email: user.email, password: user.password });
      return { body: { accessToken: 'a1', refreshToken: 'r1' } };
    },
    'GET /users/me': () => ({ body: { ...user, role: 'OWNER' } }),
    'GET /motorcycles': () => ({ body: [] }),
  });
  await fillAndSubmit();

  expect(await screen.findByText(/Nimaš še nobenega motocikla/)).toBeVisible();
  expect(screen.getByText('Ana Novak')).toBeVisible();
  expect(calls.slice(0, 2)).toEqual([
    'POST /auth/register',
    'POST /auth/login',
  ]);
});

it('ob zasedenem naslovu pokaže razlog in ne prijavi', async () => {
  const calls = mockApi({
    'POST /auth/register': () => ({
      status: 409,
      body: { message: 'Račun s tem naslovom že obstaja.' },
    }),
  });
  await fillAndSubmit();

  expect(await screen.findByRole('alert')).toHaveTextContent(
    'Račun s tem naslovom že obstaja.',
  );
  expect(calls).toEqual(['POST /auth/register']);
  expect(getRefreshToken()).toBeNull();
});
