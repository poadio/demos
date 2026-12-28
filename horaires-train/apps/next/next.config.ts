import type { NextConfig } from 'next';

const nextConfig: NextConfig = {
  // Image Docker : serveur autonome (.next/standalone/server.js), sans node_modules complet
  output: 'standalone',
  // Pas d'en-tête « x-powered-by: Next.js »
  poweredByHeader: false,
  // Indicateur de next dev en bas à droite : en bas à gauche, il couvre le pied du rail (thème, langue)
  devIndicators: { position: 'bottom-right' },
  // next dev n'écrit pas AGENTS.md dans l'application (fichier que l'utilisateur n'a pas demandé)
  agentRules: false,
  experimental: { agentUpgrade: false },
};

export default nextConfig;
