import type { APIRoute } from 'astro';
import { SITE } from '../data/site';
import { renderSiteOgImage } from '../lib/og-image';

export const GET: APIRoute = async () => {
  const png = await renderSiteOgImage({
    name: SITE.name,
    description: SITE.description,
    domain: 'k9i.app',
  });
  return new Response(new Uint8Array(png).buffer, { headers: { 'content-type': 'image/png' } });
};
