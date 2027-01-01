import { THEME_KEY } from './theme-script';

/**
 * Thème clair / sombre : classe .theme-dark sur <html>, choix gardé dans le
 * navigateur (localStorage). Le script de <head> (theme-script.ts) l'a déjà
 * posé avant le premier affichage ; l'état est relu après l'hydratation.
 */
const dark = ref(false);
let read = false;

export function useTheme() {
  if (import.meta.client && !read) {
    read = true;
    onNuxtReady(() => (dark.value = document.documentElement.classList.contains('theme-dark')));
  }
  const set = (d: boolean) => {
    dark.value = d;
    document.documentElement.classList.toggle('theme-dark', d);
    try {
      localStorage.setItem(THEME_KEY, d ? 'dark' : 'light');
    } catch {
      /* stockage indisponible */
    }
  };
  return {
    dark: readonly(dark),
    set,
    toggle: () => set(!dark.value),
  };
}
