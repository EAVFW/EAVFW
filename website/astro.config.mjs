import starlight from '@astrojs/starlight';
import { defineConfig } from 'astro/config';

import { sidebar } from './sidebar.mjs';

/** Where the site is, and below which path. Set both when it is hosted. */
const { SITE_URL, SITE_BASE } = process.env;

export default defineConfig({
  site: SITE_URL,
  base: SITE_BASE,
  integrations: [
    starlight({
      title: 'EAVFW',
      logo: {
        light: './src/assets/logo.svg',
        dark: './src/assets/logo-dark.svg',
        replacesTitle: true,
        alt: 'EAVFW',
      },
      social: [{ icon: 'github', label: 'GitHub', href: 'https://github.com/EAVFW/EAVFW' }],
      customCss: [
        '@fontsource-variable/schibsted-grotesk',
        '@fontsource/commit-mono/400.css',
        '@fontsource/commit-mono/700.css',
        './src/styles/tokens.css',
        './src/styles/docs.css',
      ],
      expressiveCode: { styleOverrides: { borderRadius: '6px' } },
      sidebar,
      // The banner of every page, from banner.mjs.
      routeMiddleware: './src/routeData.ts',
    }),
  ],
});
