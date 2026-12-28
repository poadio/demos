import { computed, type ComputedRef, type Ref } from 'vue';
import { INTL, LOCALE_COOKIE, fromAcceptLanguage, isLocale, translator, type Locale, type Translate } from './index';

export interface I18n {
  locale: Ref<Locale>;
  /** Locale complète (fr-FR), pour Intl */
  intl: ComputedRef<string>;
  t: Translate;
  /** Change de langue : cookie (relu par le serveur), puis textes redessinés sans recharger */
  setLocale(locale: Locale): void;
}

/**
 * Textes de l'application (app/i18n/fr.ts, en.ts), dans la langue de la page :
 * le choix de l'utilisateur (cookie app.locale), sinon celle du navigateur
 * (Accept-Language, lu par le serveur). Ceux des composants viennent du
 * catalogue de la bibliothèque (UI_FR / UI_EN, provideUiI18n dans app.vue).
 */
export function useI18n(): I18n {
  const cookie = useCookie<string | null>(LOCALE_COOKIE, { path: '/', maxAge: 31536000, sameSite: 'lax' });
  const header = import.meta.server ? useRequestHeaders(['accept-language'])['accept-language'] : undefined;
  const locale = useState<Locale>('app.locale', () => (isLocale(cookie.value) ? cookie.value : fromAcceptLanguage(header)));
  return {
    locale,
    intl: computed(() => INTL[locale.value]),
    // Lit locale.value à chaque appel : un gabarit qui appelle t() suit la langue
    t: (key, params) => translator(locale.value)(key, params),
    setLocale(next) {
      cookie.value = next;
      locale.value = next;
    },
  };
}

/** Raccourci : const t = useT(); t('home.openText', { name }) */
export const useT = (): Translate => useI18n().t;
