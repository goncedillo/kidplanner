const ALLOWED_PATH_PREFIX = '/api/';
const HOP_BY_HOP_HEADERS = [
  'connection',
  'keep-alive',
  'proxy-authenticate',
  'proxy-authorization',
  'te',
  'trailer',
  'transfer-encoding',
  'upgrade',
] as const;

export type FetchLike = (
  input: RequestInfo | URL,
  init?: RequestInit,
) => Promise<Response>;

export async function forwardRequest(
  request: Request,
  upstreamOrigin: string,
  fetcher: FetchLike = fetch,
): Promise<Response> {
  const requestUrl = new URL(request.url);

  // D-45: expose only paths implemented by the API through the edge proxy.
  if (!requestUrl.pathname.startsWith(ALLOWED_PATH_PREFIX)) {
    return new Response('Not Found', { status: 404 });
  }

  const upstreamUrl = new URL(upstreamOrigin);
  upstreamUrl.pathname = requestUrl.pathname;
  upstreamUrl.search = requestUrl.search;

  const headers = new Headers(request.headers);
  const connectionHeaders = headers.get('connection');
  headers.delete('connection');
  for (const header of connectionHeaders?.split(',') ?? []) {
    headers.delete(header.trim());
  }
  for (const header of HOP_BY_HOP_HEADERS) {
    headers.delete(header);
  }
  headers.delete('host');
  headers.set('x-forwarded-host', requestUrl.host);
  headers.set('x-forwarded-proto', requestUrl.protocol.slice(0, -1));

  // Cloudflare Workers forwards the body without duplex; Node fetch needs duplex: 'half'.
  return fetcher(upstreamUrl, {
    method: request.method,
    headers,
    body: request.body,
    redirect: 'manual',
  });
}

export interface Env {
  UPSTREAM_ORIGIN: string;
}

export default {
  fetch(request: Request, env: Env): Promise<Response> {
    return forwardRequest(request, env.UPSTREAM_ORIGIN);
  },
};
