/**
 * Variables d'environnement, chargées AU DÉMARRAGE (avant le premier rendu,
 * voir main.ts) : la même construction se déploie partout. Deux sources, la
 * seconde l'emporte :
 *
 *  1. les variables publiques du projet poad pour cette application
 *     (GET <POAD_URL>/env/v1?app=<POAD_APP>, console > Variables) : elles
 *     changent sans redéployer, et chaque front d'un même backend a les siennes ;
 *  2. /env.json : en local, le serveur de développement le sert à chaque requête
 *     (vite.config.ts, scripts/env.mjs) ; dans l'image Docker,
 *     docker/40-env-json.sh l'écrit au démarrage du conteneur.
 *
 * env.json ne contient que PUBLIC_* et POAD_URL, POAD_ANON_KEY, POAD_MAIL_URL,
 * POAD_APP (nom d'application : poad.app du package.json).
 *
 * Ensuite, poad.env (client-js) suit ces mêmes variables en direct.
 */
let values: Record<string, string> = {};

/** Variables publiques du projet poad pour l'application ; {} si le backend ne répond pas */
export async function projectEnv(url: string, anonKey: string, app: string, fetcher: typeof fetch = fetch): Promise<Record<string, string>> {
  const out: Record<string, string> = {};
  try {
    const res = await fetcher(`${url.replace(/\/+$/, '')}/env/v1${app ? `?app=${encodeURIComponent(app)}` : ''}`, {
      headers: { apikey: anonKey, Authorization: `Bearer ${anonKey}` },
      cache: 'no-store',
      signal: AbortSignal.timeout(2000),
    });
    if (res.ok) {
      const body = (await res.json()) as { variables?: Record<string, unknown> };
      for (const [k, v] of Object.entries(body.variables ?? {})) if (k.startsWith('PUBLIC_') && typeof v === 'string') out[k] = v;
    }
  } catch {
    /* backend arrêté ou injoignable : les valeurs de env.json seules */
  }
  return out;
}

export async function loadEnv(): Promise<void> {
  let local: Record<string, string> = {};
  try {
    const res = await fetch('/env.json', { cache: 'no-store' });
    if (res.ok) local = (await res.json()) as Record<string, string>;
  } catch {
    /* pas de fichier : l'application affichera la page d'aide (/setup) */
  }
  const url = local['POAD_URL'];
  const key = local['POAD_ANON_KEY'];
  const remote = url && key ? await projectEnv(url, key, local['POAD_APP'] ?? '') : {};
  values = { ...remote, ...local };
}

/** Valeur d'une variable : env('PUBLIC_API_URL'), env('POAD_URL') */
export function env(name: string): string | undefined;
export function env(name: string, fallback: string): string;
export function env(name: string, fallback?: string): string | undefined {
  return values[name] ?? fallback;
}

/** Projet poad de l'application, lu dans les variables d'environnement */
export interface PoadConfig {
  /** URL du projet poad (passerelle) : POAD_URL */
  url: string;
  /** Clé anon du projet : publique, elle ne donne que les droits du rôle anon (POAD_ANON_KEY) */
  anonKey: string;
  /** Nom d'application (variables publiques de ce front) : POAD_APP */
  app?: string;
  /** Interface web des e-mails du projet local, Mailpit (POAD_MAIL_URL) */
  mail: string | null;
}

export function loadConfig(): PoadConfig | null {
  const url = env('POAD_URL');
  const anonKey = env('POAD_ANON_KEY');
  return url && anonKey ? { url, anonKey, app: env('POAD_APP') || undefined, mail: env('POAD_MAIL_URL') ?? null } : null;
}
