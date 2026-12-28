import pkg from '../package.json';
import type { MessageKey } from '~/i18n';

/** Identité de l'application, tirée de package.json (title, description, version) */
export const APP = {
  name: (pkg as { title?: string }).title || pkg.name,
  description: (pkg as { description?: string }).description ?? '',
  version: pkg.version,
};

/**
 * Entrée du menu du rail. Une entrée de premier niveau sans lien et avec des
 * enfants est un intitulé de groupe ; une entrée avec lien et enfants est un
 * parent dépliable. label : clé du catalogue (app/i18n/fr.ts).
 */
export interface AppMenuItem {
  label: MessageKey;
  icon?: string;
  href?: string;
  /** Lien externe (nouvel onglet) */
  url?: string;
  badge?: string | number;
  disabled?: boolean;
  visible?: boolean;
  items?: AppMenuItem[];
}

/** Menu de l'application */
export const MENU: AppMenuItem[] = [
  {
    label: 'menu.general',
    items: [
      { label: 'title.departures', icon: 'train', href: '/app' },
      { label: 'title.map', icon: 'map', href: '/app/carte' },
      { label: 'title.myTrains', icon: 'star', href: '/app/mes-trains' },
    ],
  },
  {
    label: 'menu.account',
    items: [{ label: 'menu.myAccount', icon: 'user', href: '/app/account' }],
  },
];
