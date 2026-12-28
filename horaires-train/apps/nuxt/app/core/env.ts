import type { Ref } from 'vue';

/**
 * Variables publiques, posées par le serveur à chaque requête
 * (app/plugins/env.server.ts, app/core/env.server.ts) et transmises au
 * navigateur avec la page. Dans un composant : useEnv('PUBLIC_API_URL') ;
 * ailleurs (code hors composant, côté navigateur) : env('PUBLIC_API_URL').
 */
export const ENV_STATE = 'poad.env';

let values: Record<string, string> = {};

/** Toutes les variables publiques (état de la page) */
export const useEnvValues = (): Ref<Record<string, string>> => useState<Record<string, string>>(ENV_STATE, () => ({}));

/** Valeur d'une variable, dans un composant : useEnv('PUBLIC_API_URL') */
export function useEnv(name: string): string | undefined {
  return useEnvValues().value[name];
}

/** Gardé pour env() : appelé par app/plugins/env.client.ts */
export function rememberEnv(v: Record<string, string>): void {
  values = v;
}

/** Valeur d'une variable : env('PUBLIC_API_URL'), env('POAD_URL') */
export function env(name: string): string | undefined;
export function env(name: string, fallback: string): string;
export function env(name: string, fallback?: string): string | undefined {
  return values[name] ?? fallback;
}

/** Projet poad de l'application */
export interface PoadConfig {
  /** URL du projet poad (gateway) : POAD_URL */
  url: string;
  /** Clé anon du projet : publique, elle ne donne que les droits du rôle anon (POAD_ANON_KEY) */
  anonKey: string;
  /** Interface web des e-mails du projet local, Mailpit (POAD_MAIL_URL) */
  mail: string | null;
  /** Nom d'application du front : ses variables publiques à lui (POAD_APP, poad.app du package.json) */
  app: string;
}

export function configFrom(v: Record<string, string>): PoadConfig | null {
  const url = v['POAD_URL'];
  const anonKey = v['POAD_ANON_KEY'];
  return url && anonKey ? { url, anonKey, mail: v['POAD_MAIL_URL'] ?? null, app: v['POAD_APP'] ?? '' } : null;
}
