/** Nom affiché des fournisseurs connus ; les autres gardent leur nom technique */
const LABELS: Record<string, string> = {
  google: 'Google',
  github: 'GitHub',
  gitlab: 'GitLab',
  keycloak: 'Keycloak',
  keycloack: 'Keycloak',
  apple: 'Apple',
  azure: 'Microsoft',
  slack: 'Slack',
  linkedin: 'LinkedIn',
  twitch: 'Twitch',
  discord: 'Discord',
  facebook: 'Facebook',
  spotify: 'Spotify',
  bitbucket: 'Bitbucket',
  notion: 'Notion',
  zoom: 'Zoom',
  workos: 'WorkOS',
};

/** Logos fournis dans public/providers (les autres gardent l'icône générique) */
const LOGOS: Record<string, string> = {
  google: '/providers/google.svg',
  keycloak: '/providers/keycloak.svg',
  keycloack: '/providers/keycloak.svg',
};

export const providerLogo = (name: string): string | null => LOGOS[name] ?? null;

export const providerLabel = (name: string): string =>
  LABELS[name] ?? name.replace(/[-_]+/g, ' ').replace(/^\w/, (c) => c.toUpperCase());
