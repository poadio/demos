import { fr, type MessageKey, type Messages } from './fr';

export type { MessageKey, Messages };

/** Langues de l'application ; la première est celle par défaut */
export const LOCALES = ['fr'] as const;
export type Locale = (typeof LOCALES)[number];
export const DEFAULT_LOCALE: Locale = 'fr';

/** Cookie qui garde le choix de l'utilisateur (sélecteur de langue) */
export const LOCALE_COOKIE = 'app.locale';

export const CATALOGS: Record<Locale, Messages> = { fr };

/** Locale complète, pour Intl et @poadio/ui-react */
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

/** Langue d'après l'en-tête Accept-Language (première langue connue), sinon celle par défaut */
export function fromAcceptLanguage(header: string | null | undefined): Locale {
  for (const part of (header ?? '').split(',')) {
    const tag = part.split(';')[0]?.trim().toLowerCase().slice(0, 2);
    if (isLocale(tag)) return tag;
  }
  return DEFAULT_LOCALE;
}
