import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { startSession } from '../api/session';
import type { Motorcycle } from '../api/types';
import { ExportButton } from './ExportButton';

const motorcycle = { id: 'm1', make: 'KTM', model: '350' } as Motorcycle;
const show = () =>
  render(
    <QueryClientProvider client={new QueryClient()}>
      <ExportButton motorcycle={motorcycle} />
    </QueryClientProvider>,
  );
const click = () =>
  userEvent.click(screen.getByRole('button', { name: 'Izvozi v PDF' }));

beforeEach(() => startSession({ accessToken: 'a1', refreshToken: 'r1' }));
afterEach(() => vi.restoreAllMocks());

it('prenese datoteko z imenom motocikla', async () => {
  vi.stubGlobal('fetch', async (url: string) => {
    expect(url).toMatch(/\/motorcycles\/m1\/export\.pdf$/);
    return new Response('%PDF-', { status: 200 });
  });
  URL.createObjectURL = vi.fn(() => 'blob:pdf');
  const names: string[] = [];
  vi.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(function (
    this: HTMLAnchorElement,
  ) {
    names.push(this.download);
  });
  show();
  await click();

  await expect.poll(() => names).toEqual(['Servisna knjižica KTM 350.pdf']);
});

it('ob napaki pokaže sporočilo zaledja', async () => {
  vi.stubGlobal(
    'fetch',
    async () =>
      new Response(JSON.stringify({ message: 'Motocikel ne obstaja.' }), {
        status: 404,
      }),
  );
  show();
  await click();

  expect(await screen.findByRole('alert')).toHaveTextContent(
    'Motocikel ne obstaja.',
  );
});
