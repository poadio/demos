import pkg from '../../package.json';

/** Identité de l'application, tirée de package.json (title, description, version) */
export const APP = {
  name: (pkg as { title?: string }).title || pkg.name,
  description: (pkg as { description?: string }).description ?? '',
  version: pkg.version,
};

/**
 * Entrée du menu du rail. Une entrée de premier niveau sans lien et avec des
 * enfants est un intitulé de groupe ; une entrée avec lien et enfants est un
 * parent dépliable.
 */
export interface AppMenuItem {
  label: string;
  icon?: string;
  routerLink?: string | unknown[];
  queryParams?: Record<string, unknown>;
  url?: string;
  target?: string;
  title?: string;
  badge?: string | number;
  disabled?: boolean;
  visible?: boolean;
  items?: AppMenuItem[];
  command?: (event: { item: AppMenuItem; originalEvent?: Event }) => void;
}

/** Menu de l'application */
export const MENU: AppMenuItem[] = [
  {
    label: 'Trains',
    items: [
      { label: 'Départs et arrivées', icon: 'train', routerLink: '/app' },
      { label: 'Carte des retards', icon: 'map', routerLink: '/app/carte' },
      { label: 'Mes trains', icon: 'star', routerLink: '/app/mes-trains' },
    ],
  },
  {
    label: 'Compte',
    items: [{ label: 'Mon compte', icon: 'user', routerLink: '/app/account' }],
  },
];
