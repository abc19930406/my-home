// @ts-check
import { defineConfig } from 'astro/config';
import tailwindcss from '@tailwindcss/vite';
import vercel from '@astrojs/vercel';

// https://astro.build/config
export default defineConfig({
  output: 'server',
  adapter: vercel(),
  redirects: {
    '/japan': '/trip',
    '/travel': '/trip',
    // 改版期間的網址。先用 302，避免退回舊版時瀏覽器還記著轉址
    '/trip-new': { status: 302, destination: '/trip' },
  },
  vite: {
    plugins: [
      tailwindcss()
    ],
    build: {
      modulePreload: {
        polyfill: false,
        resolveDependencies: () => []
      }
    }
  }
});