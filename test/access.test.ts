import { SignJWT, createLocalJWKSet, exportJWK, generateKeyPair } from 'jose';
import { beforeAll, describe, expect, it } from 'vitest';
import { accessToken, isAllowed } from '../worker/access';
import { handle, type Env } from '../worker/preview';

const config = { teamDomain: 'https://example.cloudflareaccess.com', audience: 'aud-of-the-app' };

type Keys = Awaited<ReturnType<typeof generateKeyPair>>;
let ours: Keys;
let theirs: Keys;
let keySet: ReturnType<typeof createLocalJWKSet>;

function sign(
  keys: Keys,
  { issuer = config.teamDomain, audience = config.audience, expires = '1h' } = {},
) {
  return new SignJWT({ email: 'owner@example.com' })
    .setProtectedHeader({ alg: 'RS256', kid: 'test' })
    .setIssuer(issuer)
    .setAudience(audience)
    .setIssuedAt()
    .setExpirationTime(expires)
    .sign(keys.privateKey);
}

beforeAll(async () => {
  ours = await generateKeyPair('RS256');
  theirs = await generateKeyPair('RS256');
  keySet = createLocalJWKSet({ keys: [{ ...(await exportJWK(ours.publicKey)), kid: 'test' }] });
});

describe('isAllowed', () => {
  it('accepts a token from this team for this application', async () => {
    expect(await isAllowed(await sign(ours), config, keySet)).toBe(true);
  });

  it('accepts the team domain written without the scheme', async () => {
    const bare = { ...config, teamDomain: 'example.cloudflareaccess.com' };
    expect(await isAllowed(await sign(ours), bare, keySet)).toBe(true);
  });

  it('rejects a missing or garbage token', async () => {
    expect(await isAllowed(null, config, keySet)).toBe(false);
    expect(await isAllowed('', config, keySet)).toBe(false);
    expect(await isAllowed('not.a.token', config, keySet)).toBe(false);
  });

  it('rejects a token signed with another key', async () => {
    expect(await isAllowed(await sign(theirs), config, keySet)).toBe(false);
  });

  it('rejects a tampered token', async () => {
    const [header, , signature] = (await sign(ours)).split('.');
    const payload = btoa(JSON.stringify({ iss: config.teamDomain, aud: config.audience, exp: 9e9 }))
      .replace(/=+$/, '');
    expect(await isAllowed(`${header}.${payload}.${signature}`, config, keySet)).toBe(false);
  });

  it('rejects an expired token', async () => {
    expect(await isAllowed(await sign(ours, { expires: '-1m' }), config, keySet)).toBe(false);
  });

  it('rejects a token for another application or another team', async () => {
    expect(await isAllowed(await sign(ours, { audience: 'other-app' }), config, keySet)).toBe(false);
    const issuer = 'https://other.cloudflareaccess.com';
    expect(await isAllowed(await sign(ours, { issuer }), config, keySet)).toBe(false);
  });

  it('rejects an unsigned token', async () => {
    const part = (value: object) => btoa(JSON.stringify(value)).replace(/=+$/, '');
    const token = `${part({ alg: 'none' })}.${part({ iss: config.teamDomain, aud: config.audience, exp: 9e9 })}.`;
    expect(await isAllowed(token, config, keySet)).toBe(false);
  });

  it('stays closed when the worker is not configured', async () => {
    const token = await sign(ours);
    expect(await isAllowed(token, {}, keySet)).toBe(false);
    expect(await isAllowed(token, { teamDomain: config.teamDomain }, keySet)).toBe(false);
    expect(await isAllowed(token, { audience: config.audience }, keySet)).toBe(false);
    expect(await isAllowed(token, { ...config, audience: '  ' }, keySet)).toBe(false);
    expect(await isAllowed(token, { ...config, teamDomain: 'https://evil.example' }, keySet)).toBe(false);
  });
});

describe('accessToken', () => {
  const request = (headers: Record<string, string>) => new Request('https://preview.k9i.app/', { headers });

  it('reads the header Access adds, then the cookie', () => {
    expect(accessToken(request({ 'Cf-Access-Jwt-Assertion': 'a.b.c' }))).toBe('a.b.c');
    expect(accessToken(request({ Cookie: 'x=1; CF_Authorization=d.e.f; y=2' }))).toBe('d.e.f');
    expect(accessToken(request({ Cookie: 'NOT_CF_Authorization=d.e.f' }))).toBe(null);
    expect(accessToken(request({}))).toBe(null);
  });
});

describe('preview worker', () => {
  const assets = (response: () => Response) => {
    const seen: string[] = [];
    return {
      seen,
      ASSETS: {
        fetch: async (request: Request) => {
          seen.push(new URL(request.url).pathname);
          return response();
        },
      },
    };
  };
  const env = (ASSETS: Env['ASSETS']): Env => ({
    ASSETS,
    TEAM_DOMAIN: config.teamDomain,
    POLICY_AUD: config.audience,
  });
  const signedIn = async (path: string) =>
    new Request(`https://preview.k9i.app${path}`, {
      headers: { 'Cf-Access-Jwt-Assertion': await sign(ours) },
    });

  it('serves the file to a signed-in request, marked private', async () => {
    const site = assets(() => new Response('<h1>draft</h1>', { headers: { 'Content-Type': 'text/html' } }));
    const response = await handle(await signedIn('/blog/syntax-sample/'), env(site.ASSETS), keySet);
    expect(response.status).toBe(200);
    expect(await response.text()).toBe('<h1>draft</h1>');
    expect(response.headers.get('Content-Type')).toBe('text/html');
    expect(response.headers.get('Cache-Control')).toBe('private, no-store');
    expect(response.headers.get('X-Robots-Tag')).toBe('noindex, nofollow');
    expect(site.seen).toEqual(['/blog/syntax-sample/']);
  });

  it('keeps the status of a missing page and of a redirect', async () => {
    const missing = assets(() => new Response('not found', { status: 404 }));
    expect((await handle(await signedIn('/nope'), env(missing.ASSETS), keySet)).status).toBe(404);

    const moved = assets(() => new Response(null, { status: 307, headers: { Location: '/blog/' } }));
    const response = await handle(await signedIn('/blog'), env(moved.ASSETS), keySet);
    expect(response.status).toBe(307);
    expect(response.headers.get('Location')).toBe('/blog/');
    expect(response.headers.get('Cache-Control')).toBe('private, no-store');
  });

  it('never reads a file for a request that is not signed in', async () => {
    const site = assets(() => new Response('<h1>draft</h1>'));
    const anonymous = new Request('https://preview.k9i.app/blog/syntax-sample/');
    const forged = new Request(anonymous, {
      headers: { 'Cf-Access-Jwt-Assertion': await sign(theirs) },
    });
    for (const request of [anonymous, forged]) {
      const response = await handle(request, env(site.ASSETS), keySet);
      expect(response.status).toBe(403);
      expect(await response.text()).not.toContain('draft');
    }
    const unconfigured = await handle(await signedIn('/'), { ASSETS: site.ASSETS }, keySet);
    expect(unconfigured.status).toBe(403);
    expect(site.seen).toEqual([]);
  });
});
