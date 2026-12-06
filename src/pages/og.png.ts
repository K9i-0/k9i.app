import type { APIRoute } from 'astro';
import { SITE } from '../data/site';
import { ui } from '../lib/i18n';
import { renderSiteOgImage } from '../lib/og-image';

export const GET: APIRoute = async () => {
  const png = await renderSiteOgImage({
    name: SITE.name,
    description: ui('ja').site.description,
    domain: 'k9i.app',
    locale: 'ja',
  });
  return new Response(new Uint8Array(png).buffer, { headers: { 'content-type': 'image/png' } });
};
