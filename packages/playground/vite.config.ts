import { fileURLToPath } from 'node:url';
import react from '@vitejs/plugin-react';
import { defineConfig } from 'vite';

/** One page that is shown in a frame. The website serves it as plain files. */
export default defineConfig({
  base: './',
  plugins: [react()],
  // `@eavfw/manifest` reads it where a browser has no `process`.
  define: { 'process.env.NEXT_PUBLIC_API_BASE_URL': JSON.stringify('/api') },
  // Tailwind for the shadcn kit's styles.
  css: { postcss: fileURLToPath(new URL('../showcase', import.meta.url)) },
});
