export const THEME_KEY = 'app.theme';

/**
 * Posé dans <head> (nuxt.config.ts, app.head), exécuté avant le premier affichage : la
 * classe .theme-dark est sur <html> avant que la page ne se peigne, sans éclair blanc.
 */
export const THEME_SCRIPT = `(function(){try{var s=localStorage.getItem('${THEME_KEY}');var d=s?s==='dark':matchMedia('(prefers-color-scheme: dark)').matches;document.documentElement.classList.toggle('theme-dark',d)}catch(e){}})()`;
