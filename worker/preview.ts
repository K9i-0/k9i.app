// preview.k9i.app: the site built with drafts and scheduled posts included.
// Every request runs through here before any file is served
// (`run_worker_first` in wrangler.preview.jsonc).
import type { JWTVerifyGetKey } from 'jose';
import { accessToken, isAllowed } from './access';

export interface Env {
  ASSETS: { fetch(request: Request): Promise<Response> };
  TEAM_DOMAIN?: string;
  POLICY_AUD?: string;
}

const PRIVATE_HEADERS = {
  'Cache-Control': 'private, no-store',
  'X-Robots-Tag': 'noindex, nofollow',
};

/** `keys` replaces Access's published keys in tests. */
export async function handle(request: Request, env: Env, keys?: JWTVerifyGetKey): Promise<Response> {
  const allowed = await isAllowed(
    accessToken(request),
    { teamDomain: env.TEAM_DOMAIN, audience: env.POLICY_AUD },
    keys,
  );
  if (!allowed) {
    return new Response('Forbidden\n', {
      status: 403,
      headers: { ...PRIVATE_HEADERS, 'Content-Type': 'text/plain; charset=utf-8' },
    });
  }
  const asset = await env.ASSETS.fetch(request);
  const response = new Response(asset.body, asset);
  for (const [name, value] of Object.entries(PRIVATE_HEADERS)) response.headers.set(name, value);
  return response;
}

export default {
  fetch: (request: Request, env: Env) => handle(request, env),
};
