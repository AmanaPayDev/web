/// <reference types="vitest/config" />
import { fileURLToPath, URL } from 'node:url';
import react from '@vitejs/plugin-react';
import { msw } from 'msw/vite';
import { defineConfig, loadEnv } from 'vite';

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), '');
  // The real API. In dev the Vite server proxies /v1 to it so the auth cookies stay same-origin.
  const apiTarget = env.VITE_API_PROXY_TARGET || 'http://localhost:8000';

  return {
    // `msw()` only serves /mockServiceWorker.js in dev; nothing is emitted in production builds
    // because the app never imports `virtual:msw`.
    plugins: [react(), msw()],
    resolve: {
      alias: { '@': fileURLToPath(new URL('./src', import.meta.url)) },
    },
    build: {
      rolldownOptions: {
        output: {
          // Long-term cacheable vendor chunks: framework code changes far less often than the app.
          codeSplitting: {
            groups: [
              { name: 'react', test: /node_modules[\\/](react|react-dom|scheduler|react-router)[\\/]/ },
              { name: 'vendor', test: /node_modules/ },
            ],
          },
        },
      },
    },
    server: {
      port: 5173,
      proxy: { '/v1': { target: apiTarget, changeOrigin: false } },
    },
    test: {
      environment: 'jsdom',
      globals: true,
      setupFiles: ['./src/test/setup.ts'],
      css: false,
      env: { TZ: 'UTC' },
    },
  };
});
