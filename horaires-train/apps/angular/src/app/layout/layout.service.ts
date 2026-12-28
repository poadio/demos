import { Injectable, computed, effect, signal } from '@angular/core';
const LOCK_KEY = 'app.rail-locked';
const WIDTH_KEY = 'app.rail-width';

/** En deçà, le rail ne tient plus dans le flux : le tiroir est imposé. */
export const NARROW_AT = 992;

export const RAIL_MIN = 190;
export const RAIL_MAX = 380;
export const RAIL_DEFAULT = 238;

/** Sous ce seuil, relâcher la poignée range le rail au lieu de le rétrécir. */
export const RAIL_COLLAPSE_AT = 160;

/**
 * État du rail.
 *
 * Le verrou est une PRÉFÉRENCE de l'utilisateur, pas un état d'affichage : le
 * rail n'occupe la mise en page que si la préférence ET la largeur le
 * permettent. En fenêtre étroite le tiroir s'impose, sans choix offert — et la
 * préférence reprend d'elle-même à l'élargissement.
 *
 * Le thème appartient à `ThemeService` et l'élément de menu
 * actif à `routerLinkActive` : ni l'un ni l'autre ne transite par ici.
 */
@Injectable({
    providedIn: 'root',
})
export class LayoutService {
    /** Préférence : le rail reste-t-il en place ? */
    readonly locked = signal<boolean>(readBool(LOCK_KEY, true));

    /** Largeur du rail quand il est dans le flux. */
    readonly railWidth = signal<number>(readWidth());

    /** Tiroir déployé (n'a de sens que hors du flux). */
    readonly drawerOpen = signal(false);

    /** Vrai pendant un glissement de la poignée. */
    readonly resizing = signal(false);

    readonly viewportWidth = signal<number>(typeof window === 'undefined' ? 1280 : window.innerWidth);
    readonly narrow = computed(() => this.viewportWidth() < NARROW_AT);

    /** Le rail occupe-t-il réellement la mise en page ? */
    readonly railInFlow = computed(() => this.locked() && !this.narrow());

    private closeTimer: ReturnType<typeof setTimeout> | null = null;
    private openTimer: ReturnType<typeof setTimeout> | null = null;

    constructor() {
        if (typeof window !== 'undefined') {
            window.addEventListener('resize', () => this.viewportWidth.set(window.innerWidth), { passive: true });
        }

        effect(() => write(LOCK_KEY, this.locked() ? '1' : '0'));
        effect(() => write(WIDTH_KEY, String(this.railWidth())));

        // Passer en fenêtre étroite referme le tiroir : on ne laisse pas un
        // panneau ouvert par-dessus un écran devenu exigu.
        effect(() => {
            if (this.narrow()) this.drawerOpen.set(false);
        });
    }

    toggleLock(): void {
        if (this.narrow()) return; // aucun choix à offrir : le tiroir s'impose
        const next = !this.locked();
        this.locked.set(next);
        this.drawerOpen.set(false);
    }

    /** Range le rail : il quitte la mise en page et se referme. */
    stow(): void {
        this.locked.set(false);
        this.drawerOpen.set(false);
    }

    openDrawer(): void {
        if (!this.railInFlow()) this.drawerOpen.set(true);
    }

    closeDrawer(): void {
        this.drawerOpen.set(false);
    }

    toggleDrawer(): void {
        if (this.railInFlow()) return;
        this.drawerOpen.update((v) => !v);
    }

    /**
     * ⌘B : range le rail s'il est en place, sinon bascule le tiroir.
     * Une seule touche pour un seul concept — la visibilité du rail.
     */
    toggleFromKeyboard(): void {
        if (this.railInFlow()) this.stow();
        else this.toggleDrawer();
    }

    /** Ouverture différée au survol du bord — un passage rapide ne déclenche rien. */
    peek(on: boolean): void {
        if (this.railInFlow()) return;
        this.clearTimers();
        if (on) this.openTimer = setTimeout(() => this.drawerOpen.set(true), 120);
        else this.closeTimer = setTimeout(() => this.drawerOpen.set(false), 160);
    }

    holdOpen(): void {
        this.clearTimers();
    }

    private clearTimers(): void {
        if (this.openTimer) clearTimeout(this.openTimer);
        if (this.closeTimer) clearTimeout(this.closeTimer);
        this.openTimer = this.closeTimer = null;
    }

    resizeTo(px: number): void {
        if (px < RAIL_COLLAPSE_AT) {
            this.stow();
            return;
        }
        this.railWidth.set(Math.min(RAIL_MAX, Math.max(RAIL_MIN, Math.round(px))));
    }

    resetWidth(): void {
        this.railWidth.set(RAIL_DEFAULT);
    }
}

function readBool(key: string, fallback: boolean): boolean {
    if (typeof localStorage === 'undefined') return fallback;
    try {
        const v = localStorage.getItem(key);
        return v === null ? fallback : v === '1';
    } catch {
        return fallback;
    }
}

function readWidth(): number {
    if (typeof localStorage === 'undefined') return RAIL_DEFAULT;
    try {
        const n = Number(localStorage.getItem(WIDTH_KEY));
        return Number.isFinite(n) && n >= RAIL_MIN && n <= RAIL_MAX ? n : RAIL_DEFAULT;
    } catch {
        return RAIL_DEFAULT;
    }
}

function write(key: string, value: string): void {
    if (typeof localStorage === 'undefined') return;
    try {
        localStorage.setItem(key, value);
    } catch {
        // stockage indisponible : la préférence vaut pour la session
    }
}
