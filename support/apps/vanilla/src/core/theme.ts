import { store } from './store';

/** Clé du navigateur qui garde le choix ; index.html la lit avant le premier affichage (pas d'éclair blanc) */
export const THEME_KEY = 'app.theme';

/** Thème clair / sombre : classe .theme-dark sur <html> */
export const dark = store<boolean>(document.documentElement.classList.contains('theme-dark'));

export function setDark(d: boolean): void {
  document.documentElement.classList.toggle('theme-dark', d);
  try {
    localStorage.setItem(THEME_KEY, d ? 'dark' : 'light');
  } catch {
    /* stockage indisponible */
  }
  dark.set(d);
}

export const toggleTheme = (): void => setDark(!dark.get());
