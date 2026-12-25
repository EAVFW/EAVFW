import { fileURLToPath } from 'node:url';
import { playwright } from '@vitest/browser-playwright';
import { defineConfig } from 'vitest/config';

/** Path of a Chromium to use instead of the one Playwright installs. */
const executablePath = process.env.EAVFW_CHROMIUM || undefined;
const gridViewerCss = fileURLToPath(
  new URL('packages/parity/src/oldUi/gridViewer.module.css', import.meta.url),
);

export default defineConfig({
  test: {
    projects: [
      {
        esbuild: { jsx: 'automatic' },
        test: {
          name: 'node',
          include: ['packages/*/src/**/*.test.{ts,tsx}', 'eslint.config.test.ts'],
          exclude: ['**/node_modules/**', '**/*.browser.test.tsx'],
          globals: true,
        },
      },
      {
        esbuild: { jsx: 'automatic' },
        define: {
          // `@eavfw/manifest` reads it where a browser has no `process`.
          'process.env.NEXT_PUBLIC_API_BASE_URL': JSON.stringify('/api'),
          // The example's router ends its addresses with a slash, as the template's apps do.
          'process.env.__NEXT_TRAILING_SLASH': 'true',
        },
        // Sass is not installed here, so the one stylesheet of `@eavfw/apps` that needs it is CSS.
        resolve: {
          alias: [
            { find: /^.*\/ModelDrivenGridViewer\.module\.scss$/, replacement: gridViewerCss },
          ],
        },
        // Not found by the scan; found late, it reloads the page in the middle of a test.
        optimizeDeps: {
          include: [
            'react/jsx-dev-runtime',
            'next/router',
            'next/dist/shared/lib/router-context.shared-runtime',
          ],
        },
        // Tailwind for the shadcn kit's styles.
        css: { postcss: fileURLToPath(new URL('packages/showcase', import.meta.url)) },
        test: {
          name: 'browser',
          include: ['packages/*/src/**/*.browser.test.tsx', 'examples/**/*.browser.test.{ts,tsx}'],
          browser: {
            enabled: true,
            headless: true,
            provider: playwright({ launchOptions: { executablePath } }),
            instances: [{ browser: 'chromium' }],
            viewport: { width: 1280, height: 800 },
            screenshotFailures: false,
          },
        },
      },
    ],
  },
});
