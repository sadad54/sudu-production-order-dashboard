import { fileURLToPath, URL } from 'node:url';
import { defineConfig } from 'vite';
import vue from '@vitejs/plugin-vue';

const sharedEntry = fileURLToPath(new URL('../../packages/shared/src/index.ts', import.meta.url));

export default defineConfig({
  plugins: [vue()],
  resolve: {
    alias: { '@sudu/shared': sharedEntry },
  },
  server: {
    port: 5173,
    // In development the browser calls /api on the Vite origin and Vite forwards it,
    // so no CORS setup is needed locally.
    proxy: { '/api': 'http://localhost:3000' },
  },
});
