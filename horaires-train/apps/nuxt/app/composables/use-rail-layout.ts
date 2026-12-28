import { computed, onBeforeUnmount, onMounted, reactive, watch } from 'vue';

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
export function useRailLayout() {
  // Valeurs du rendu serveur ; celles du navigateur sont lues après le montage
  const s = reactive({ locked: true, railWidth: RAIL_DEFAULT, drawerOpen: false, resizing: false, viewport: 1280, loaded: false });
  const narrow = computed(() => s.viewport < NARROW_AT);
  const railInFlow = computed(() => s.locked && !narrow.value);
  const onResize = () => (s.viewport = window.innerWidth);

  onMounted(() => {
    const l = read(LOCK_KEY);
    if (l !== null) s.locked = l === '1';
    const w = Number(read(WIDTH_KEY));
    if (Number.isFinite(w) && w >= RAIL_MIN && w <= RAIL_MAX) s.railWidth = w;
    s.viewport = window.innerWidth;
    s.loaded = true;
    window.addEventListener('resize', onResize, { passive: true });
  });
  onBeforeUnmount(() => window.removeEventListener('resize', onResize));

  watch(() => s.locked, (v) => s.loaded && write(LOCK_KEY, v ? '1' : '0'));
  watch(() => s.railWidth, (v) => s.loaded && write(WIDTH_KEY, String(v)));
  // Passer en fenêtre étroite referme le tiroir
  watch(narrow, (n) => n && (s.drawerOpen = false));

  const timers: { open?: ReturnType<typeof setTimeout>; close?: ReturnType<typeof setTimeout> } = {};
  const clearTimers = () => {
    clearTimeout(timers.open);
    clearTimeout(timers.close);
  };
  const stow = () => {
    s.locked = false;
    s.drawerOpen = false;
  };

  return reactive({
    /** Vrai une fois la largeur et les préférences lues dans le navigateur */
    loaded: computed(() => s.loaded),
    locked: computed(() => s.locked),
    railWidth: computed(() => s.railWidth),
    drawerOpen: computed(() => s.drawerOpen),
    resizing: computed(() => s.resizing),
    narrow,
    railInFlow,
    setResizing: (v: boolean) => (s.resizing = v),
    toggleLock() {
      if (narrow.value) return;
      s.locked = !s.locked;
      s.drawerOpen = false;
    },
    closeDrawer: () => (s.drawerOpen = false),
    toggleDrawer() {
      if (!railInFlow.value) s.drawerOpen = !s.drawerOpen;
    },
    /** ⌘B : range le rail s'il est en place, sinon bascule le tiroir. */
    toggleFromKeyboard() {
      if (railInFlow.value) stow();
      else s.drawerOpen = !s.drawerOpen;
    },
    /** Ouverture différée au survol du bord — un passage rapide ne déclenche rien. */
    peek(on: boolean) {
      if (railInFlow.value) return;
      clearTimers();
      if (on) timers.open = setTimeout(() => (s.drawerOpen = true), 120);
      else timers.close = setTimeout(() => (s.drawerOpen = false), 160);
    },
    holdOpen: clearTimers,
    resizeTo(px: number) {
      if (px < RAIL_COLLAPSE_AT) stow();
      else s.railWidth = Math.min(RAIL_MAX, Math.max(RAIL_MIN, Math.round(px)));
    },
    resetWidth: () => (s.railWidth = RAIL_DEFAULT),
  });
}
