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
  build: {
    rolldownOptions: {
      output: {
        // What every page needs and what rarely changes, so that a browser can keep it when the app is updated.
        codeSplitting: {
          groups: [
            {
              name: 'react',
              test: /node_modules[\\/](react|react-dom|react-router|scheduler)[\\/]/,
            },
          ],
        },
      },
    },
  },
  server: { proxy: { '/api': localApi, '/health': localApi } },
  test: {
    environment: 'jsdom',
    setupFiles: ['src/test/setup.ts'],
    restoreMocks: true,
    // A whole page with coverage takes a second alone, and several on a busy computer such as that of the CI.
    testTimeout: 30_000,
    coverage: {
      include: ['src/**'],
      exclude: ['src/test/**'],
      reporter: ['text-summary', 'lcov'],
    },
  },
});
