// preview.k9i.app: the site built with drafts and scheduled posts included.
// Every request runs through here before any file is served
// (`run_worker_first` in wrangler.preview.jsonc).
import { accessToken, isAllowed } from './access';

interface Env {
  ASSETS: { fetch(request: Request): Promise<Response> };
  TEAM_DOMAIN?: string;
  POLICY_AUD?: string;
}

const PRIVATE_HEADERS = {
  'Cache-Control': 'private, no-store',
  'X-Robots-Tag': 'noindex, nofollow',
};

export default {
  async fetch(request: Request, env: Env): Promise<Response> {
    const allowed = await isAllowed(accessToken(request), {
      teamDomain: env.TEAM_DOMAIN,
      audience: env.POLICY_AUD,
    });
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
  },
};
