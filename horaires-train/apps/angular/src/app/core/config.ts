import { env } from './env';

/** Projet poad de l'application, lu dans les variables d'environnement (env.json) */
export interface PoadConfig {
  /** URL du projet poad (gateway) : POAD_URL */
  url: string;
  /** Clé anon du projet : publique, elle ne donne que les droits du rôle anon (POAD_ANON_KEY) */
  anonKey: string;
  /** Interface web des e-mails du projet local, Mailpit (POAD_MAIL_URL) */
  mail?: string | null;
}

export function loadConfig(): PoadConfig | null {
  const url = env('POAD_URL');
  const anonKey = env('POAD_ANON_KEY');
  return url && anonKey ? { url, anonKey, mail: env('POAD_MAIL_URL') ?? null } : null;
}
