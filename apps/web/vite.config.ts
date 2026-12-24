import { resolve } from 'node:path';

import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import { defineConfig } from 'vitest/config';

import { readEnv } from './vite.env.ts';

const env = readEnv();
const localApi = `http://${env.API_HOST}:${String(env.API_PORT)}`;

export default defineConfig({
  plugins: [react(), tailwindcss()],
  envDir: false,
  define: { 'import.meta.env.VITE_API_URL': JSON.stringify(env.VITE_API_URL) },
  resolve: { alias: { '@': resolve(import.meta.dirname, 'src') } },
  server: { proxy: { '/api': localApi, '/health': localApi } },
  test: {
    environment: 'jsdom',
    setupFiles: ['src/test/setup.ts'],
    restoreMocks: true,
    coverage: {
      include: ['src/**'],
      exclude: ['src/test/**'],
      reporter: ['text-summary', 'lcov'],
    },
  },
});
