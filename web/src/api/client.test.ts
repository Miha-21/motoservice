import { beforeEach, expect, it, vi } from 'vitest';
import { getMotorcycles, getProfile } from './client';
import { endSession, getRefreshToken, startSession } from './session';

const json = (status: number, body: unknown) =>
  new Response(JSON.stringify(body), { status });

beforeEach(() => endSession());

it('sočasni klici s poteklim žetonom sprožijo eno osvežitev', async () => {
  startSession({ accessToken: 'potekel', refreshToken: 'r1' });
  const fetchMock = vi.fn(async (url: string, init: RequestInit) => {
    if (url.endsWith('/auth/refresh')) return json(200, { accessToken: 'a2' });
    const headers = init.headers as Record<string, string>;
    return headers.Authorization === 'Bearer a2'
      ? json(200, [])
      : json(401, {});
  });
  vi.stubGlobal('fetch', fetchMock);

  await Promise.all([getProfile(), getMotorcycles()]);

  const refreshes = fetchMock.mock.calls.filter(([url]) =>
    url.endsWith('/auth/refresh'),
  );
  expect(refreshes).toHaveLength(1);
});

it('izpad strežnika med osvežitvijo ne odjavi uporabnika', async () => {
  startSession({ accessToken: 'potekel', refreshToken: 'r1' });
  vi.stubGlobal('fetch', async (url: string) =>
    url.endsWith('/auth/refresh')
      ? new Response('<html>', { status: 502 })
      : json(401, {}),
  );

  await expect(getProfile()).rejects.toMatchObject({ status: 502 });
  expect(getRefreshToken()).toBe('r1');
});

it('odjava med osvežitvijo ostane odjava', async () => {
  startSession({ accessToken: 'potekel', refreshToken: 'r1' });
  vi.stubGlobal('fetch', async (url: string) => {
    if (!url.endsWith('/auth/refresh')) return json(401, {});
    endSession();
    return json(200, { accessToken: 'a2' });
  });

  await expect(getProfile()).rejects.toMatchObject({ status: 401 });
  expect(getRefreshToken()).toBeNull();
});

it('nedosegljiv strežnik vrne razumljivo sporočilo', async () => {
  startSession({ accessToken: 'a1', refreshToken: 'r1' });
  vi.stubGlobal('fetch', async () => {
    throw new TypeError('Failed to fetch');
  });

  await expect(getProfile()).rejects.toMatchObject({
    status: 0,
    messages: ['Strežnik ni dosegljiv. Poskusi znova.'],
  });
});
