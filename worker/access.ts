// Checks the token Cloudflare Access attaches to every request it lets through.
// Access in front of the hostname is what asks for the login; this check makes
// sure a request really came through it, so the drafts stay closed even if the
// Access application is removed or misconfigured.
import { createRemoteJWKSet, jwtVerify, type JWTVerifyGetKey } from 'jose';

export interface AccessConfig {
  /** `https://<team>.cloudflareaccess.com`, or just `<team>.cloudflareaccess.com`. */
  teamDomain?: string;
  /** The Access application's audience (AUD) tag. */
  audience?: string;
}

const keySets = new Map<string, JWTVerifyGetKey>();

export function accessToken(request: Request): string | null {
  const header = request.headers.get('Cf-Access-Jwt-Assertion');
  if (header) return header;
  const cookie = request.headers.get('Cookie') ?? '';
  return cookie.match(/(?:^|;\s*)CF_Authorization=([^;]+)/)?.[1] ?? null;
}

/** True only for a token signed by this team's Access for this application. */
export async function isAllowed(
  token: string | null,
  config: AccessConfig,
  keys?: JWTVerifyGetKey,
): Promise<boolean> {
  const audience = config.audience?.trim();
  const host = config.teamDomain?.trim().replace(/^https:\/\//, '').replace(/\/+$/, '');
  // Not configured means closed, never open.
  if (!token || !audience || !host || !/^[a-z0-9-]+\.cloudflareaccess\.com$/.test(host)) {
    return false;
  }
  const issuer = `https://${host}`;
  let keySet = keys ?? keySets.get(issuer);
  if (!keySet) {
    keySet = createRemoteJWKSet(new URL(`${issuer}/cdn-cgi/access/certs`));
    keySets.set(issuer, keySet);
  }
  try {
    await jwtVerify(token, keySet, { issuer, audience, algorithms: ['RS256'] });
    return true;
  } catch {
    return false;
  }
}
