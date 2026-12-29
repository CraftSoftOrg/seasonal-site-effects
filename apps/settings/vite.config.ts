import { defineConfig } from 'vite';

export default defineConfig({
  // Relative addresses, so the page works from any folder.
  base: './',
  build: { target: 'es2022', rollupOptions: { input: ['index.html', 'preview.html'] } },
});
