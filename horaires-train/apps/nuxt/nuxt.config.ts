import pkg from './package.json';
import { THEME_SCRIPT } from './app/core/theme-script';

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
  css: [
    // Composants des pages : feuilles de @poadio/ui-core, une fois pour toute l'application
    '@poadio/ui-core/tokens.css',
    '@poadio/ui-core/base.css',
    '@poadio/ui-core/icon.css',
    '@poadio/ui-core/button.css',
    '@poadio/ui-core/field.css',
    '@poadio/ui-core/password.css',
    '@poadio/ui-core/meter.css',
    '@poadio/ui-core/select.css',
    '@poadio/ui-core/option-list.css',
    '@poadio/ui-core/floating.css',
    '@poadio/ui-core/sheet.css',
    '@poadio/ui-core/tooltip.css',
    '@poadio/ui-core/popover.css',
    '@poadio/ui-core/menu.css',
    '@poadio/ui-core/tabs.css',
    '@poadio/ui-core/tag.css',
    '@poadio/ui-core/message.css',
    '@poadio/ui-core/divider.css',
    '@poadio/ui-core/progress.css',
    '@poadio/ui-core/toast.css',
    '@poadio/ui-core/card.css',
    // Table liée à un store (app/core/stores.ts). Autre composant : ajoutez sa feuille, ou remplacez toute la liste
    // par '@poadio/ui-core/styles/all.css' (tous les composants, 88 ko compressés)
    '@poadio/ui-core/table.css',
    '@poadio/ui-core/paginator.css',
    '@poadio/ui-core/combo.css',
    '@poadio/ui-core/segmented.css',
    '@poadio/ui-core/map.css',
    'maplibre-gl/dist/maplibre-gl.css',
    '~/assets/css/globals.css',
    '~/assets/css/shell.css',
    '~/assets/css/trains.css',
  ],
  app: {
    head: {
      title: pkg.title,
      meta: [{ name: 'description', content: pkg.description }],
      link: [{ rel: 'icon', type: 'image/svg+xml', href: '/favicon.svg' }],
      // Thème choisi avant le premier affichage : pas d'éclair blanc en sombre
      script: [{ innerHTML: THEME_SCRIPT, tagPosition: 'head' }],
    },
  },
  typescript: { strict: true },
});
