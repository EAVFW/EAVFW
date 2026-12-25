import { fileURLToPath } from 'node:url';
import react from '@vitejs/plugin-react';
import { defineConfig } from 'vite';

const page = (name: string) => fileURLToPath(new URL(name, import.meta.url));

/** Two pages: the showcase itself, and the one each kit draws on. */
export default defineConfig({
  // Works from any folder, so it can be hosted as plain files.
  base: './',
  plugins: [react()],
  // `@eavfw/manifest` reads it where a browser has no `process`.
  define: { 'process.env.NEXT_PUBLIC_API_BASE_URL': JSON.stringify('/api') },
  build: { rollupOptions: { input: [page('index.html'), page('frame.html')] } },
});
