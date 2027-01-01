import { Component, DestroyRef, computed, inject, signal } from '@angular/core';
import { NavigationEnd, Router, RouterModule } from '@angular/router';
import { filter } from 'rxjs';
import { PoadIconComponent, PoadMenuComponent, PoadTooltipDirective, type PoadMenuItem } from '@poadio/ui-angular';
import { AuthService } from '../core/auth.service';
import { ThemeService } from '../core/theme.service';
import { APP } from '../app.meta';
import { LayoutService, RAIL_MAX, RAIL_MIN } from './layout.service';
import { AppMenu } from './app-menu';
import { CanvasHead } from './canvas-head';

/**
 * Cadre de l'application, repris du layout du template Cadriciel.
 *
 * Un RAIL de navigation, une BARRE SUPÉRIEURE qui porte l'utilisateur, un
 * CANEVAS flottant qui porte le contenu.
 *
 * Le rail obéit à un seul concept : sa visibilité.
 *  - verrouillé (cadenas fermé) : il occupe la mise en page, largeur ajustable ;
 *  - déverrouillé : il devient un tiroir, rappelé au survol du bord ou par le hamburger ;
 *  - fenêtre étroite : le tiroir s'impose, sans choix offert.
 *
 * Chaque commande n'apparaît que là où elle a un sens : le `×` seulement en
 * tiroir, le cadenas seulement en fenêtre large, le hamburger seulement quand
 * le rail est hors du flux. ⌘B (Ctrl+B) range ou rappelle le rail.
 */
@Component({
  selector: 'app-layout',
  imports: [RouterModule, AppMenu, CanvasHead, PoadIconComponent, PoadMenuComponent, PoadTooltipDirective],
  template: `
    <div
      class="layout-container"
      [class.rail-drawer]="!layout.railInFlow()"
      [class.drawer-open]="layout.drawerOpen()"
      [class.is-narrow]="layout.narrow()"
      [class.is-resizing]="layout.resizing()"
      [style.--lay-rail.px]="layout.railWidth()"
    >
      @if (!layout.railInFlow()) {
        <!-- Bande sensible du bord : rappelle le tiroir au survol. -->
        <div class="rail-hot" (mouseenter)="layout.peek(true)" aria-hidden="true"></div>
      }

      @if (layout.drawerOpen()) {
        <button type="button" class="layout-scrim" aria-label="Fermer le menu" (click)="layout.closeDrawer()"></button>
      }

      <aside class="layout-rail" (mouseenter)="layout.holdOpen()" (mouseleave)="layout.peek(false)">
        <div class="rail-head">
          <a class="rail-brand" routerLink="/" [attr.title]="app.name">
            <span class="brand-mark" aria-hidden="true"><img src="logo.svg" alt="" /></span>
            <span class="brand-name">{{ app.name }}</span>
          </a>

          @if (!layout.railInFlow()) {
            <button type="button" class="rail-btn" aria-label="Ranger le menu" (click)="layout.closeDrawer()">
              <poad-icon name="x" [size]="15" />
            </button>
          }

          @if (!layout.narrow()) {
            <button
              type="button"
              class="rail-btn is-lock"
              [attr.aria-pressed]="layout.locked()"
              [poadTooltip]="lockLabel()"
              [attr.aria-label]="lockLabel()"
              (click)="layout.toggleLock()"
            >
              <poad-icon [name]="layout.locked() ? 'lock' : 'unlock'" [size]="15" />
            </button>
          }
        </div>

        <label class="rail-search">
          <poad-icon name="search" [size]="14" />
          <input type="search" placeholder="Rechercher…" [value]="query()" (input)="onQuery($event)" />
        </label>

        <nav app-menu [filterText]="query()" aria-label="Navigation principale"></nav>

        <div class="rail-foot">
          <div class="theme-switch" role="group" aria-label="Thème">
            <button type="button" [class.is-on]="!theme.dark()" aria-label="Thème clair" (click)="theme.dark() && theme.toggle()">
              <poad-icon name="sun" [size]="14" />
            </button>
            <button type="button" [class.is-on]="theme.dark()" aria-label="Thème sombre" (click)="!theme.dark() && theme.toggle()">
              <poad-icon name="moon" [size]="14" />
            </button>
          </div>
          <span class="rail-version">v{{ app.version }}</span>
        </div>

        @if (layout.railInFlow()) {
          <div
            class="rail-handle"
            role="separator"
            aria-orientation="vertical"
            tabindex="0"
            aria-label="Redimensionner le menu"
            [attr.aria-valuenow]="layout.railWidth()"
            [attr.aria-valuemin]="railMin"
            [attr.aria-valuemax]="railMax"
            [class.is-active]="layout.resizing()"
            (pointerdown)="onHandleDown($event)"
            (dblclick)="layout.resetWidth()"
            (keydown)="onHandleKey($event)"
          ></div>
        }
      </aside>

      <div class="layout-main">
        <header class="layout-topbar">
          @if (!layout.railInFlow()) {
            <button type="button" class="topbar-btn" aria-label="Ouvrir le menu" (click)="layout.toggleDrawer()">
              <poad-icon name="menu" [size]="17" />
            </button>
          }

          @if (app.description) {
            <span class="project-mark" aria-hidden="true">{{ projectInitials() }}</span>
            <span class="project-title">{{ app.description }}</span>
          }

          <span class="topbar-spacer"></span>

          @if (auth.user()) {
            <button type="button" class="topbar-user" (click)="userMenu.toggle($event)">
              <span class="user-avatar">{{ initials() }}</span>
              <span class="user-id">
                <span class="user-name">{{ auth.displayName() }}</span>
                @if (subtitle(); as sub) {
                  <span class="user-sub">{{ sub }}</span>
                }
              </span>
              <poad-icon class="user-chevron" name="chevron-down" [size]="13" />
            </button>
          } @else {
            <a class="topbar-signin" routerLink="/login" [queryParams]="{ next: router.url }">
              <poad-icon name="log-in" [size]="15" /> Se connecter
            </a>
          }
          <poad-menu #userMenu [items]="userItems" [popup]="true" [minWidth]="210" />
        </header>

        <main class="layout-canvas">
          <header canvas-head></header>
          <div class="canvas-body">
            <router-outlet />
          </div>
        </main>
      </div>
    </div>
  `,
})
export class AppLayout {
  readonly layout = inject(LayoutService);
  readonly theme = inject(ThemeService);
  readonly auth = inject(AuthService);
  readonly router = inject(Router);
  private readonly destroyRef = inject(DestroyRef);

  readonly app = APP;
  readonly railMin = RAIL_MIN;
  readonly railMax = RAIL_MAX;
  readonly query = signal('');

  readonly projectInitials = computed(() =>
    APP.description
      .split(/\s+/)
      .filter(Boolean)
      .slice(0, 2)
      .map((w) => w[0])
      .join('')
      .toUpperCase()
  );

  readonly initials = computed(() => {
    const parts = this.auth
      .displayName()
      .split(/[\s@._-]+/)
      .filter(Boolean);
    return ((parts[0]?.[0] ?? '?') + (parts[1]?.[0] ?? '')).toUpperCase();
  });

  /** Sous le nom : l'adresse (si le nom n'est pas déjà l'adresse), sinon « anonyme » */
  readonly subtitle = computed(() => {
    const u = this.auth.user();
    if (!u) return '';
    if (u.is_anonymous) return 'anonyme';
    return u.email && u.email !== this.auth.displayName() ? u.email : '';
  });

  readonly lockLabel = computed(() =>
    this.layout.locked() ? 'Verrouillé — le menu reste en place' : 'Déverrouillé — le menu est un tiroir'
  );

  readonly userItems: PoadMenuItem[] = [
    { label: 'Mon compte', icon: 'user', routerLink: '/app/account' },
    { separator: true },
    { label: 'Se déconnecter', icon: 'log-out', command: () => this.auth.signOut() },
  ];

  constructor() {
    // Naviguer referme le tiroir
    this.router.events.pipe(filter((e) => e instanceof NavigationEnd)).subscribe(() => this.layout.closeDrawer());

    // ⌘B / Ctrl+B : range ou rappelle le rail. Écouteur global, retiré à la destruction.
    if (typeof window !== 'undefined') {
      const onKeydown = (e: KeyboardEvent) => {
        if (!(e.metaKey || e.ctrlKey) || e.key.toLowerCase() !== 'b') return;
        e.preventDefault();
        this.layout.toggleFromKeyboard();
      };
      window.addEventListener('keydown', onKeydown);
      this.destroyRef.onDestroy(() => window.removeEventListener('keydown', onKeydown));
    }
  }

  onQuery(event: Event): void {
    this.query.set((event.target as HTMLInputElement).value);
  }

  /** Glissement de la poignée ; le seuil de 4 px ignore les micro-mouvements. */
  onHandleDown(event: PointerEvent): void {
    event.preventDefault();
    const startX = event.clientX;
    const target = event.target as HTMLElement;
    target.setPointerCapture?.(event.pointerId);
    let moved = false;

    const move = (e: PointerEvent) => {
      if (!moved && Math.abs(e.clientX - startX) < 4) return;
      if (!moved) {
        moved = true;
        this.layout.resizing.set(true);
      }
      this.layout.resizeTo(e.clientX);
    };
    const up = () => {
      target.removeEventListener('pointermove', move);
      target.removeEventListener('pointerup', up);
      target.removeEventListener('pointercancel', up);
      this.layout.resizing.set(false);
    };

    target.addEventListener('pointermove', move);
    target.addEventListener('pointerup', up);
    target.addEventListener('pointercancel', up);
  }

  /** La poignée est atteignable au clavier : les flèches ajustent la largeur. */
  onHandleKey(event: KeyboardEvent): void {
    const step = event.shiftKey ? 32 : 8;
    if (event.key === 'ArrowLeft') {
      event.preventDefault();
      this.layout.resizeTo(this.layout.railWidth() - step);
    } else if (event.key === 'ArrowRight') {
      event.preventDefault();
      this.layout.resizeTo(this.layout.railWidth() + step);
    }
  }
}
