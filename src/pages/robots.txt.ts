import type { APIRoute } from 'astro';

/**
 * robots.txt is generated so the Sitemap line always uses the configured SITE_URL.
 * The fallback is the production Cloudflare Worker URL (see astro.config.mjs).
 */
export const GET: APIRoute = ({ site }) => {
  const base = site ?? new URL('https://amethyst.anofficialamethyst.workers.dev');
  const body = `User-agent: *\nAllow: /\n\nSitemap: ${new URL('/sitemap-index.xml', base).href}\n`;
  return new Response(body, { headers: { 'Content-Type': 'text/plain; charset=utf-8' } });
};
