import { existsSync } from 'node:fs';
import path from 'node:path';
import tailwindcss from '@tailwindcss/vite';
import { config as loadDotenv } from 'dotenv';

const rootEnvPath = path.resolve(import.meta.dirname, '../../.env');
if (existsSync(rootEnvPath)) {
  loadDotenv({ path: rootEnvPath, quiet: true });
}

export default defineNuxtConfig({
  compatibilityDate: '2026-12-09',
  devtools: { enabled: false },
  app: {
    head: {
      htmlAttrs: { lang: 'id' },
      meta: [
        {
          name: 'viewport',
          content: 'width=device-width, initial-scale=1, viewport-fit=cover',
        },
      ],
      link: [
        { rel: 'preconnect', href: 'https://fonts.googleapis.com' },
        {
          rel: 'preconnect',
          href: 'https://fonts.gstatic.com',
          crossorigin: '',
        },
        {
          rel: 'stylesheet',
          href: 'https://fonts.googleapis.com/css2?family=JetBrains+Mono:wght@400;500;600&family=Plus+Jakarta+Sans:wght@400;500;600;700&display=swap',
        },
      ],
    },
  },
  css: ['~/assets/css/main.css'],
  vite: {
    plugins: [tailwindcss()],
  },
  devServer: {
    port: Number.parseInt(process.env.WEB_PORT || '3000', 10),
  },
  runtimeConfig: {
    apiBaseUrl: process.env.NUXT_API_BASE_URL || 'http://127.0.0.1:3001',
    public: {
      schoolName: process.env.NUXT_PUBLIC_SCHOOL_NAME || 'Portal Sekolah',
      primaryColor: process.env.NUXT_PUBLIC_PRIMARY_COLOR || '#1d4ed8',
    },
  },
});
