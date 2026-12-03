// @ts-check
import { defineConfig } from 'astro/config';

export default defineConfig({
  site: 'https://automationrex.github.io',
  i18n: {
    defaultLocale: 'en',
    locales: ['en', 'fr', 'pt-pt'],
    routing: { prefixDefaultLocale: false },
  },
});
