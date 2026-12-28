import { refreshUi, registerUiMessages, setUiLocale, UI_FR } from '@poadio/ui-elements';
import { store } from '../core/store';
import { fr, type MessageKey, type Messages } from './fr';

export type { MessageKey, Messages };

/** Langues de l'application ; la première est celle par défaut */
export const LOCALES = ['fr'] as const;
export type Locale = (typeof LOCALES)[number];
export const DEFAULT_LOCALE: Locale = 'fr';

/** Clé du navigateur qui garde le choix de l'utilisateur (sélecteur de langue) */
export const LOCALE_KEY = 'app.locale';

export const CATALOGS: Record<Locale, Messages> = { fr };

/** Locale complète, pour Intl */
export const INTL: Record<Locale, string> = { fr: 'fr-FR' };

export const isLocale = (v: unknown): v is Locale => LOCALES.includes(v as Locale);

export type Translate = (key: MessageKey, params?: Record<string, string | number>) => string;

export function translator(locale: Locale): Translate {
  const messages = CATALOGS[locale];
  return (key, params) => {
    const text = messages[key] ?? fr[key] ?? key;
    return params ? text.replace(/\{(\w+)\}/g, (m, p: string) => (p in params ? String(params[p]) : m)) : text;
  };
}

/** Langue choisie (navigateur), sinon celle du navigateur, sinon celle par défaut */
function initialLocale(): Locale {
  try {
    const saved = localStorage.getItem(LOCALE_KEY);
    if (isLocale(saved)) return saved;
  } catch {
    /* stockage indisponible */
  }
  for (const tag of navigator.languages ?? [navigator.language]) {
    const l = String(tag).slice(0, 2).toLowerCase();
    if (isLocale(l)) return l;
  }
  return DEFAULT_LOCALE;
}

// Textes des composants (fermer, jauge de mot de passe…) : catalogues de la bibliothèque
registerUiMessages('fr', UI_FR);

/** Langue courante : le routeur redessine la page quand elle change */
export const locale = store<Locale>(initialLocale());

function apply(l: Locale): void {
  document.documentElement.lang = l;
  setUiLocale(l);
}
apply(locale.get());

/** Texte de l'application dans la langue courante : t('login.sentTo', { email }) */
export const t: Translate = (key, params) => translator(locale.get())(key, params);

/** Locale complète courante (fr-FR), pour Intl */
export const intl = (): string => INTL[locale.get()];

export function setLocale(l: Locale): void {
  try {
    localStorage.setItem(LOCALE_KEY, l);
  } catch {
    /* le choix vaut pour la session */
  }
  apply(l);
  locale.set(l);
  refreshUi();
}
