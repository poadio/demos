import pkg from '../../package.json';

/**
 * Variables publiques du front, lues par le serveur Nitro À CHAQUE REQUÊTE
 * (jamais compilées dans le code) : la même image Docker se déploie partout.
 * Appelé par app/plugins/env.server.ts, qui les pose dans l'état de la page
 * (useState('poad.env'), transmis au navigateur avec le rendu).
 *
 * Deux sources, la seconde l'emporte :
 *  1. les variables publiques du projet poad pour cette application
 *     (GET <POAD_URL>/env/v1?app=<POAD_APP>, console > Variables) : elles
 *     changent sans redéployer, et chaque front d'un même backend a les siennes ;
 *  2. l'environnement du serveur : en local, `bun start` les prend dans .env*
 *     ou, à défaut, dans le projet poad (poad/config.toml, poad/secrets.toml) ;
 *     dans l'image Docker, `docker run -e POAD_URL=… -e POAD_ANON_KEY=…`.
 *
 * Seules passent au navigateur PUBLIC_* et POAD_URL, POAD_ANON_KEY,
 * POAD_MAIL_URL, POAD_APP : le reste ne quitte pas le serveur.
 */
const POAD_KEYS = ['POAD_URL', 'POAD_ANON_KEY', 'POAD_MAIL_URL', 'POAD_APP'];
const APP_RE = /^[a-z][a-z0-9-]{0,62}$/;

export const isPublic = (key: string): boolean => key.startsWith('PUBLIC_') || POAD_KEYS.includes(key);

type Manifest = { name?: string; poad?: { app?: string } };

/**
 * Nom d'application du front : POAD_APP, sinon poad.app du package.json
 * (écrit par poad create, relevé au build), sinon le nom du paquet ; '' : valeurs communes.
 */
export function appName(env: Record<string, string | undefined> = process.env, manifest: Manifest = pkg as Manifest): string {
  if (APP_RE.test(env.POAD_APP ?? '')) return env.POAD_APP as string;
  if (APP_RE.test(manifest.poad?.app ?? '')) return manifest.poad?.app as string;
  const name = String(manifest.name ?? '')
    .replace(/^@[^/]+\//, '')
    .toLowerCase()
    .replace(/[^a-z0-9-]+/g, '-')
    .replace(/^[^a-z]+|-+$/g, '')
    .slice(0, 63);
  return APP_RE.test(name) ? name : '';
}

// Une lecture du backend par intervalle de 2 s au plus, par (URL, application)
const TTL = 2000;
const cache = new Map<string, { at: number; values: Record<string, string> }>();

/** Variables publiques du projet poad pour l'application ; {} si le backend ne répond pas */
export async function projectEnv(url: string, anonKey: string, app: string): Promise<Record<string, string>> {
  const key = `${url}|${app}`;
  const hit = cache.get(key);
  if (hit && Date.now() - hit.at < TTL) return hit.values;
  let values: Record<string, string> = {};
  try {
    const res = await fetch(`${url.replace(/\/+$/, '')}/env/v1${app ? `?app=${encodeURIComponent(app)}` : ''}`, {
      headers: { apikey: anonKey, Authorization: `Bearer ${anonKey}` },
      cache: 'no-store',
      signal: AbortSignal.timeout(1500),
    });
    if (res.ok) {
      const body = (await res.json()) as { variables?: Record<string, unknown> };
      for (const [k, v] of Object.entries(body.variables ?? {})) if (k.startsWith('PUBLIC_') && typeof v === 'string') values[k] = v;
    }
  } catch {
    // Backend arrêté ou injoignable : les valeurs locales seules
    values = hit?.values ?? {};
  }
  cache.set(key, { at: Date.now(), values });
  return values;
}

export async function publicEnv(env: Record<string, string | undefined> = process.env): Promise<Record<string, string>> {
  // Parcours dynamique de l'environnement du processus : rien n'est remplacé à la compilation
  const local = Object.fromEntries(
    Object.keys(env)
      .filter((k) => isPublic(k) && env[k])
      .map((k) => [k, env[k] as string]),
  );
  const app = appName(env);
  if (app) local.POAD_APP = app;
  const remote = local.POAD_URL && local.POAD_ANON_KEY ? await projectEnv(local.POAD_URL, local.POAD_ANON_KEY, app) : {};
  const all = { ...remote, ...local };
  return Object.fromEntries(Object.keys(all).sort().map((k) => [k, all[k] as string]));
}
