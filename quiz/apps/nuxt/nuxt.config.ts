import pkg from './package.json';

/**
 * Rendu serveur par Nitro (sortie node-server : .output/server/index.mjs). Les
 * variables publiques (POAD_URL, POAD_ANON_KEY, PUBLIC_*) sont lues par le
 * serveur À CHAQUE REQUÊTE (app/plugins/env.server.ts), jamais compilées : une
 * seule image Docker, configurée au démarrage. Pas de runtimeConfig.public,
 * dont les valeurs par défaut seraient figées au build.
 */
export default defineNuxtConfig({
  compatibilityDate: '2026-11-01',
  devtools: { enabled: false },
  telemetry: false,
  // Feuilles de @poadio/ui-core (une par composant utilisé), puis celle du quiz
  css: ['@poadio/ui-core/tokens.css', '@poadio/ui-core/base.css', '@poadio/ui-core/button.css', '@poadio/ui-core/field.css', '@poadio/ui-core/otp.css', '@poadio/ui-core/qrcode.css', '~/assets/css/quiz.css'],
  app: {
    head: {
      title: pkg.title,
      htmlAttrs: { lang: 'fr' },
      meta: [{ name: 'description', content: pkg.description }],
      link: [{ rel: 'icon', type: 'image/svg+xml', href: '/favicon.svg' }],
    },
  },
  typescript: { strict: true },
});
