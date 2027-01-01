'use client';
import { createContext, useCallback, useContext, useEffect, useState, type ReactNode } from 'react';
import { THEME_KEY as KEY } from './theme-script';

interface Theme {
  dark: boolean;
  toggle(): void;
  set(dark: boolean): void;
}

const ThemeContext = createContext<Theme | null>(null);

/** Thème clair / sombre : classe .theme-dark sur <html>, choix gardé dans le navigateur */
export function ThemeProvider({ children }: { children: ReactNode }) {
  const [dark, setDark] = useState(false);

  // Le script de <head> a déjà choisi : on le lit après l'hydratation
  useEffect(() => setDark(document.documentElement.classList.contains('theme-dark')), []);

  const set = useCallback((d: boolean) => {
    setDark(d);
    document.documentElement.classList.toggle('theme-dark', d);
    try {
      localStorage.setItem(KEY, d ? 'dark' : 'light');
    } catch {
      /* stockage indisponible */
    }
  }, []);

  return <ThemeContext.Provider value={{ dark, set, toggle: () => set(!dark) }}>{children}</ThemeContext.Provider>;
}

export function useTheme(): Theme {
  const v = useContext(ThemeContext);
  if (!v) throw new Error('useTheme : ThemeProvider manquant');
  return v;
}
