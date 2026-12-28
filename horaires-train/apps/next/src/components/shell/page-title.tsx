'use client';
import { createContext, useContext, useEffect, useState, type ReactNode } from 'react';
import { useT } from '@/i18n/client';
import type { MessageKey } from '@/i18n';

/** Titre affiché en tête du canevas, posé par la page (<PageTitle>) */
const TitleContext = createContext<{ title: string; set(t: string): void }>({ title: '', set: () => {} });

export function TitleProvider({ children }: { children: ReactNode }) {
  const [title, set] = useState('');
  return <TitleContext.Provider value={{ title, set }}>{children}</TitleContext.Provider>;
}

export const useCanvasTitle = () => useContext(TitleContext).title;

/**
 * Titre de la page dans l'en-tête du canevas : <PageTitle k="title.account" />.
 * Le titre de l'onglet, lui, vient de generateMetadata (titled() dans src/i18n/server.ts).
 */
export function PageTitle({ k, text }: { k?: MessageKey; text?: string }) {
  const t = useT();
  const { set } = useContext(TitleContext);
  const value = text ?? (k ? t(k) : '');
  useEffect(() => {
    set(value);
    return () => set('');
  }, [value, set]);
  return null;
}
