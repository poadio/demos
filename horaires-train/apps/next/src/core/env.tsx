'use client';
import { createContext, useContext, type ReactNode } from 'react';

/**
 * Variables publiques, posées par le serveur à chaque requête (app/layout.tsx,
 * core/env.server.ts). Dans un composant : useEnv('PUBLIC_API_URL') ; ailleurs
 * (code hors React, côté navigateur) : env('PUBLIC_API_URL').
 */
let values: Record<string, string> = {};

const EnvContext = createContext<Record<string, string>>({});

export function EnvProvider({ values: v, children }: { values: Record<string, string>; children: ReactNode }) {
  values = v;
  return <EnvContext.Provider value={v}>{children}</EnvContext.Provider>;
}

export function useEnv(name: string): string | undefined {
  return useContext(EnvContext)[name];
}

/** Toutes les variables publiques */
export const useEnvValues = (): Record<string, string> => useContext(EnvContext);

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
