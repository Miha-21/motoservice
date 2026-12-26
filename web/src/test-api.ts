import { vi } from 'vitest';

type Reply = { status?: number; body: unknown };
export type Handler = (init: { token?: string; body?: unknown }) => Reply;

/** Nadomesti zaledje; vrne seznam klicev v obliki »METODA pot«. */
export function mockApi(handlers: Record<string, Handler>): string[] {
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
