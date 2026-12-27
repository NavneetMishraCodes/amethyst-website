// @ts-check
import { defineConfig } from 'astro/config';
import react from '@astrojs/react';
import sitemap from '@astrojs/sitemap';
import tailwindcss from '@tailwindcss/vite';
import { loadEnv } from 'vite';

// Production Worker URL: https://amethyst.anofficialamethyst.workers.dev
// Priority: explicit process environment SITE_URL, then .env SITE_URL, then
// the production URL.
const env = loadEnv(process.env.NODE_ENV ?? 'production', process.cwd(), '');
const site =
  process.env.SITE_URL || env.SITE_URL || 'https://amethyst.anofficialamethyst.workers.dev';

export default defineConfig({
  site,
  output: 'static',
  integrations: [react(), sitemap()],
  vite: {
    plugins: [tailwindcss()],
  },
});
