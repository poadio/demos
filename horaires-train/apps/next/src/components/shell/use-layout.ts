'use client';
import { useCallback, useEffect, useRef, useState } from 'react';

const LOCK_KEY = 'app.rail-locked';
const WIDTH_KEY = 'app.rail-width';

/** En deçà, le rail ne tient plus dans le flux : le tiroir est imposé. */
export const NARROW_AT = 992;
export const RAIL_MIN = 190;
export const RAIL_MAX = 380;
export const RAIL_DEFAULT = 238;
/** Sous ce seuil, relâcher la poignée range le rail au lieu de le rétrécir. */
export const RAIL_COLLAPSE_AT = 160;

function read(key: string): string | null {
  try {
    return localStorage.getItem(key);
  } catch {
    return null;
  }
}
function write(key: string, value: string): void {
  try {
    localStorage.setItem(key, value);
  } catch {
    // stockage indisponible : la préférence vaut pour la session
  }
}

/**
 * État du rail (repris du LayoutService du starter Angular).
 *
 * Le verrou est une PRÉFÉRENCE de l'utilisateur, pas un état d'affichage : le
 * rail n'occupe la mise en page que si la préférence ET la largeur le
 * permettent. En fenêtre étroite le tiroir s'impose, sans choix offert — et la
 * préférence reprend d'elle-même à l'élargissement.
 */
export function useRailLayout(pathname?: string) {
  // Valeurs du rendu serveur ; celles du navigateur sont lues après l'hydratation
  const [locked, setLocked] = useState(true);
  const [railWidth, setRailWidth] = useState(RAIL_DEFAULT);
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [resizing, setResizing] = useState(false);
  const [viewport, setViewport] = useState(1280);
  const [loaded, setLoaded] = useState(false);

  useEffect(() => {
    const l = read(LOCK_KEY);
    if (l !== null) setLocked(l === '1');
    const w = Number(read(WIDTH_KEY));
    if (Number.isFinite(w) && w >= RAIL_MIN && w <= RAIL_MAX) setRailWidth(w);
    setViewport(window.innerWidth);
    setLoaded(true);
    const onResize = () => setViewport(window.innerWidth);
    window.addEventListener('resize', onResize, { passive: true });
    return () => window.removeEventListener('resize', onResize);
  }, []);

  useEffect(() => {
    if (loaded) write(LOCK_KEY, locked ? '1' : '0');
  }, [locked, loaded]);
  useEffect(() => {
    if (loaded) write(WIDTH_KEY, String(railWidth));
  }, [railWidth, loaded]);

  const narrow = viewport < NARROW_AT;
  const railInFlow = locked && !narrow;

  // Passer en fenêtre étroite referme le tiroir
  useEffect(() => {
    if (narrow) setDrawerOpen(false);
  }, [narrow]);

  // Naviguer referme le tiroir. Dépend du SEUL chemin : un effet qui dépendrait
  // d'une fonction recréée à chaque rendu refermerait le tiroir aussitôt ouvert
  // (le hamburger « ne faisait plus rien », 11/12/2026).
  useEffect(() => {
    setDrawerOpen(false);
  }, [pathname]);

  const timers = useRef<{ open?: ReturnType<typeof setTimeout>; close?: ReturnType<typeof setTimeout> }>({});
  const clearTimers = useCallback(() => {
    clearTimeout(timers.current.open);
    clearTimeout(timers.current.close);
  }, []);

  const stow = useCallback(() => {
    setLocked(false);
    setDrawerOpen(false);
  }, []);

  // Fonctions STABLES d'un rendu à l'autre : le cadre les met dans des
  // dépendances d'effets (⌘B…). Ce qui dépend de l'état passe par une ref.
  const state = useRef({ narrow, railInFlow });
  state.current = { narrow, railInFlow };

  const toggleLock = useCallback(() => {
    if (state.current.narrow) return;
    setLocked((v) => !v);
    setDrawerOpen(false);
  }, []);
  const closeDrawer = useCallback(() => setDrawerOpen(false), []);
  const toggleDrawer = useCallback(() => {
    if (!state.current.railInFlow) setDrawerOpen((v) => !v);
  }, []);
  const toggleFromKeyboard = useCallback(() => {
    if (state.current.railInFlow) stow();
    else setDrawerOpen((v) => !v);
  }, [stow]);
  const peek = useCallback(
    (on: boolean) => {
      if (state.current.railInFlow) return;
      clearTimers();
      if (on) timers.current.open = setTimeout(() => setDrawerOpen(true), 120);
      else timers.current.close = setTimeout(() => setDrawerOpen(false), 160);
    },
    [clearTimers],
  );
  const resizeTo = useCallback(
    (px: number) => {
      if (px < RAIL_COLLAPSE_AT) stow();
      else setRailWidth(Math.min(RAIL_MAX, Math.max(RAIL_MIN, Math.round(px))));
    },
    [stow],
  );
  const resetWidth = useCallback(() => setRailWidth(RAIL_DEFAULT), []);

  return {
    /** Vrai une fois la largeur et les préférences lues dans le navigateur */
    loaded,
    locked,
    railWidth,
    drawerOpen,
    resizing,
    narrow,
    railInFlow,
    setResizing,
    toggleLock,
    closeDrawer,
    toggleDrawer,
    /** ⌘B : range le rail s'il est en place, sinon bascule le tiroir. */
    toggleFromKeyboard,
    /** Ouverture différée au survol du bord — un passage rapide ne déclenche rien. */
    peek,
    holdOpen: clearTimers,
    resizeTo,
    resetWidth,
  };
}
