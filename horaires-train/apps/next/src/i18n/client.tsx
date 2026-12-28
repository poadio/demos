'use client';
import { createContext, useCallback, useContext, useMemo, type ReactNode } from 'react';
import { useRouter } from 'next/navigation';
import { UI_EN, UI_FR, UiI18nProvider } from '@poadio/ui-react';
import { INTL, LOCALE_COOKIE, translator, type Locale, type Translate } from './index';

interface I18n {
  locale: Locale;
  /** Locale complète (fr-FR), pour Intl */
  intl: string;
  t: Translate;
  /** Change de langue : cookie, puis rendu serveur à nouveau (titres, métadonnées) */
  setLocale(locale: Locale): void;
}

const I18nContext = createContext<I18n | null>(null);

/**
 * Textes de l'application (src/i18n/fr.ts, en.ts) et des composants
 * (@poadio/ui-react, catalogues UI_FR / UI_EN), dans la langue choisie par le serveur.
 */
export function I18nProvider({ locale, children }: { locale: Locale; children: ReactNode }) {
  const router = useRouter();
  const setLocale = useCallback(
    (next: Locale) => {
      document.cookie = `${LOCALE_COOKIE}=${next}; path=/; max-age=31536000; samesite=lax`;
      router.refresh();
    },
    [router],
  );
  const value = useMemo(() => ({ locale, intl: INTL[locale], t: translator(locale), setLocale }), [locale, setLocale]);
  return (
    <I18nContext.Provider value={value}>
      <UiI18nProvider locale={INTL[locale]} messages={locale === 'fr' ? UI_FR : UI_EN}>
        {children}
      </UiI18nProvider>
    </I18nContext.Provider>
  );
}

export function useI18n(): I18n {
  const v = useContext(I18nContext);
  if (!v) throw new Error('useI18n : I18nProvider manquant');
  return v;
}

export const useT = (): Translate => useI18n().t;
