import { describe, expect, it, jest } from '@jest/globals';
import { FetchLike, forwardRequest } from './worker';

describe('forwardRequest', () => {
  it.each(['/api/auth/session', '/api/health?ready=true'])(
    'allows the API path %s and rewrites only the origin',
    async (path) => {
      const fetcher = jest.fn<FetchLike>(
        async () => new Response(null, { status: 204 }),
      );

      await forwardRequest(
        new Request(`https://api.kidplanner.app${path}`),
        'https://kidplanner-api-rj6udkkfjq-no.a.run.app',
        fetcher,
      );

      expect(fetcher).toHaveBeenCalledTimes(1);
      expect(String(fetcher.mock.calls[0][0])).toBe(
        `https://kidplanner-api-rj6udkkfjq-no.a.run.app${path}`,
      );
    },
  );

  it('does not forward the client Host header', async () => {
    const fetcher = jest.fn<FetchLike>(
      async () => new Response(null, { status: 204 }),
    );
    const request = new Request('https://api.kidplanner.app/api/health', {
      headers: { host: 'spoofed.example', authorization: 'Bearer token' },
    });

    expect(request.headers.get('host')).toBe('spoofed.example');

    await forwardRequest(
      request,
      'https://kidplanner-api-rj6udkkfjq-no.a.run.app',
      fetcher,
    );

    const forwarded = fetcher.mock.calls[0][1] as RequestInit;
    const headers = new Headers(forwarded.headers);
    expect(headers.has('host')).toBe(false);
    expect(headers.get('authorization')).toBe('Bearer token');
    expect(headers.get('x-forwarded-host')).toBe('api.kidplanner.app');
    expect(headers.get('x-forwarded-proto')).toBe('https');
  });

  it('does not forward hop-by-hop connection headers', async () => {
    const fetcher = jest.fn<FetchLike>(
      async () => new Response(null, { status: 204 }),
    );
    const request = new Request('https://api.kidplanner.app/api/health', {
      headers: {
        connection: 'keep-alive, X-Trace-Hop',
        'keep-alive': 'timeout=5',
        'transfer-encoding': 'chunked',
        te: 'trailers',
        upgrade: 'websocket',
        'x-trace-hop': 'sensitive',
      },
    });

    await forwardRequest(
      request,
      'https://kidplanner-api-rj6udkkfjq-no.a.run.app',
      fetcher,
    );

    const forwarded = fetcher.mock.calls[0][1] as RequestInit;
    const headers = new Headers(forwarded.headers);
    for (const header of [
      'connection',
      'keep-alive',
      'transfer-encoding',
      'te',
      'upgrade',
      'x-trace-hop',
    ]) {
      expect(headers.has(header)).toBe(false);
    }
  });

  it('preserves the upstream Set-Cookie header and status', async () => {
    const upstreamResponse = new Response('ok', {
      status: 201,
      headers: { 'set-cookie': 'session=abc; Path=/; HttpOnly' },
    });

    const response = await forwardRequest(
      new Request('https://api.kidplanner.app/api/auth/session'),
      'https://kidplanner-api-rj6udkkfjq-no.a.run.app',
      jest.fn<FetchLike>(async () => upstreamResponse),
    );

    expect(response).toBe(upstreamResponse);
    expect(response.status).toBe(201);
    expect(response.headers.get('set-cookie')).toBe(
      'session=abc; Path=/; HttpOnly',
    );
  });

  it('preserves the request body', async () => {
    let forwardedBody = '';
    const fetcher = jest.fn<FetchLike>(async (_input, init) => {
      forwardedBody = await new Response(init?.body).text();
      return new Response(null, { status: 204 });
    });

    await forwardRequest(
      new Request('https://api.kidplanner.app/api/tasks', {
        method: 'POST',
        body: JSON.stringify({ title: 'Read' }),
        headers: { 'content-type': 'application/json' },
      }),
      'https://kidplanner-api-rj6udkkfjq-no.a.run.app',
      fetcher,
    );

    expect(fetcher.mock.calls[0][1]?.method).toBe('POST');
    expect(forwardedBody).toBe('{"title":"Read"}');
  });

  it.each(['/', '/api', '/health', '/robots.txt'])(
    'returns 404 without fetching for non-allowed path %s',
    async (path) => {
      const fetcher = jest.fn<FetchLike>(async () => new Response());

      const response = await forwardRequest(
        new Request(`https://api.kidplanner.app${path}`),
        'https://kidplanner-api-rj6udkkfjq-no.a.run.app',
        fetcher,
      );

      expect(response.status).toBe(404);
      expect(fetcher).not.toHaveBeenCalled();
    },
  );
});
