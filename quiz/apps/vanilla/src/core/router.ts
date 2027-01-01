import { store } from './store';

/**
 * Routeur maison, sur l'API History du navigateur (pas de bibliothèque) :
 *
 *   navigate('/app/account')               nouvelle entrée d'historique
 *   navigate('/login?next=%2Fapp', true)   remplace l'entrée courante
 *   <a href="/app">                        un lien local est intercepté tout seul
 *                                          (sauf target, download, Ctrl/⌘-clic, data-external)
 *
 * Les routes sont dans src/routes.ts ; le motif /app/notes/:id donne
 * params.id à la page. Le serveur (vite, nginx) renvoie index.html pour toute
 * adresse inconnue : une URL de l'application se recharge telle quelle.
 */
export interface Location {
  path: string;
  search: string;
  hash: string;
}

const read = (): Location => ({ path: location.pathname, search: location.search, hash: location.hash });

/** Adresse courante : le rendu (main.ts) s'y abonne */
export const current = store<Location>(read());

export function navigate(to: string, replace = false): void {
  const url = new URL(to, location.origin);
  if (url.origin !== location.origin) {
    location.assign(url.href);
    return;
  }
  const target = url.pathname + url.search + url.hash;
  if (target === location.pathname + location.search + location.hash && !replace) return;
  history[replace ? 'replaceState' : 'pushState'](null, '', target);
  current.set(read());
  if (!url.hash) window.scrollTo(0, 0);
}

/** Paramètre de la query string courante */
export const query = (name: string): string | null => new URLSearchParams(location.search).get(name);

/**
 * Motif de route → expression : « :nom » prend un segment, « * » le reste.
 * matchPath('/app/notes/:id', '/app/notes/42') → { id: '42' }
 */
export function matchPath(pattern: string, path: string): Record<string, string> | null {
  const names: string[] = [];
  const re = pattern
    .replace(/\/+$/, '')
    .split('/')
    .map((seg) => {
      if (seg === '*') {
        names.push('rest');
        return '(.*)';
      }
      if (seg.startsWith(':')) {
        names.push(seg.slice(1));
        return '([^/]+)';
      }
      return seg.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    })
    .join('/');
  const m = new RegExp(`^${re || ''}/?$`).exec(path);
  if (!m) return null;
  const params: Record<string, string> = {};
  names.forEach((n, i) => {
    try {
      params[n] = decodeURIComponent(m[i + 1] ?? '');
    } catch {
      params[n] = m[i + 1] ?? '';
    }
  });
  return params;
}

/** Liens et boutons retour / avant : une fois, au démarrage */
export function startRouter(): void {
  addEventListener('popstate', () => current.set(read()));
  document.addEventListener('click', (e) => {
    if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
    const a = (e.target as Element | null)?.closest?.('a');
    if (!a || !a.href || a.target || a.hasAttribute('download') || a.hasAttribute('data-external')) return;
    const url = new URL(a.href);
    if (url.origin !== location.origin) return;
    e.preventDefault();
    navigate(url.pathname + url.search + url.hash);
  });
}
