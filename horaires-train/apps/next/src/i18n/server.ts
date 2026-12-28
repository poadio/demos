import { cookies, headers } from 'next/headers';
import { DEFAULT_LOCALE, LOCALE_COOKIE, fromAcceptLanguage, isLocale, translator, type Locale, type MessageKey } from './index';

/**
 * Langue de la requête (composants serveur, generateMetadata) : le choix de
 * l'utilisateur (cookie app.locale), sinon celle du navigateur (Accept-Language).
 */
export async function getLocale(): Promise<Locale> {
  const chosen = (await cookies()).get(LOCALE_COOKIE)?.value;
  if (isLocale(chosen)) return chosen;
  return fromAcceptLanguage((await headers()).get('accept-language')) ?? DEFAULT_LOCALE;
}

export async function getT() {
  return translator(await getLocale());
}

/** Titre d'une page, traduit : export const generateMetadata = titled('title.account'); */
export const titled = (key: MessageKey) => async () => ({ title: (await getT())(key) });
