import type { APIRoute } from 'astro';

/**
 * robots.txt is generated so the Sitemap line always uses the configured SITE_URL.
 * Set SITE_URL in .env (see .env.example) when the domain is chosen.
 */
export const GET: APIRoute = ({ site }) => {
  const base = site ?? new URL('https://your-domain.example');
  const body = `User-agent: *\nAllow: /\n\nSitemap: ${new URL('/sitemap-index.xml', base).href}\n`;
  return new Response(body, { headers: { 'Content-Type': 'text/plain; charset=utf-8' } });
};
