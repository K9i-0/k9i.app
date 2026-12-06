import type { APIRoute, GetStaticPaths } from 'astro';
import { SITE } from '../../data/site';
import { NON_DEFAULT_LOCALES, ui, type NonDefaultLocale } from '../../lib/i18n';
import { renderSiteOgImage } from '../../lib/og-image';

export const getStaticPaths: GetStaticPaths = () =>
  NON_DEFAULT_LOCALES.map((locale) => ({ params: { locale } }));

export const GET: APIRoute = async ({ params }) => {
  const locale = params.locale as NonDefaultLocale;
  const png = await renderSiteOgImage({
    name: SITE.name,
    description: ui(locale).site.description,
    domain: 'k9i.app',
    locale,
  });
  return new Response(new Uint8Array(png).buffer, { headers: { 'content-type': 'image/png' } });
};
