'use client';
import { useEffect, useMemo, useState, type KeyboardEvent, type PointerEvent, type ReactNode } from 'react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { PoadIcon, PoadMenu, PoadTooltip, type PoadMenuItem } from '@poadio/ui-react';
import { APP } from '@/app.meta';
import { useAuth } from '@/core/auth';
import { useT } from '@/i18n/client';
import { AppMenu } from './app-menu';
import { TitleProvider, useCanvasTitle } from './page-title';
import { ThemeSwitch } from './switches';
import { RAIL_MAX, RAIL_MIN, useRailLayout } from './use-layout';

/**
 * Cadre de l'application, repris du starter Angular (layout du template Cadriciel).
 *
 * Un RAIL de navigation, une BARRE SUPÉRIEURE qui porte l'utilisateur, un
 * CANEVAS flottant qui porte le contenu.
 *
 * Le rail obéit à un seul concept : sa visibilité.
 *  - verrouillé (cadenas fermé) : il occupe la mise en page, largeur ajustable ;
 *  - déverrouillé : il devient un tiroir, rappelé au survol du bord ou par le hamburger ;
 *  - fenêtre étroite : le tiroir s'impose, sans choix offert.
 * ⌘B (Ctrl+B) range ou rappelle le rail.
 */
export function AppShell({ children }: { children: ReactNode }) {
  return (
    <TitleProvider>
      <Shell>{children}</Shell>
    </TitleProvider>
  );
}

function Shell({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  const layout = useRailLayout(pathname);
  const auth = useAuth();
  const t = useT();
  const router = useRouter();
  const [query, setQuery] = useState('');
  const { toggleFromKeyboard } = layout;

  // ⌘B / Ctrl+B : range ou rappelle le rail
  useEffect(() => {
    const onKeydown = (e: globalThis.KeyboardEvent) => {
      if (!(e.metaKey || e.ctrlKey) || e.key.toLowerCase() !== 'b') return;
      e.preventDefault();
      toggleFromKeyboard();
    };
    window.addEventListener('keydown', onKeydown);
    return () => window.removeEventListener('keydown', onKeydown);
  }, [toggleFromKeyboard]);

  const projectInitials = APP.description
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((w) => w[0])
    .join('')
    .toUpperCase();

  const parts = auth.displayName.split(/[\s@._-]+/).filter(Boolean);
  const initials = ((parts[0]?.[0] ?? '?') + (parts[1]?.[0] ?? '')).toUpperCase();
  const user = auth.user;
  // Sous le nom : l'adresse (si le nom n'est pas déjà l'adresse), sinon « anonyme »
  const subtitle = !user ? '' : user.is_anonymous ? t('common.anonymous') : user.email && user.email !== auth.displayName ? user.email : '';
  const lockLabel = layout.locked ? t('shell.locked') : t('shell.unlocked');

  const userItems = useMemo<PoadMenuItem[]>(
    () => [
      { label: t('menu.myAccount'), icon: 'user', command: () => router.push('/app/account') },
      { separator: true },
      { label: t('common.signOut'), icon: 'log-out', command: () => auth.signOut() },
    ],
    [t, router, auth],
  );

  /** Glissement de la poignée ; le seuil de 4 px ignore les micro-mouvements. */
  const onHandleDown = (event: PointerEvent<HTMLDivElement>) => {
    event.preventDefault();
    const startX = event.clientX;
    const target = event.currentTarget;
    target.setPointerCapture?.(event.pointerId);
    let moved = false;
    const move = (e: globalThis.PointerEvent) => {
      if (!moved && Math.abs(e.clientX - startX) < 4) return;
      if (!moved) {
        moved = true;
        layout.setResizing(true);
      }
      layout.resizeTo(e.clientX);
    };
    const up = () => {
      target.removeEventListener('pointermove', move);
      target.removeEventListener('pointerup', up);
      target.removeEventListener('pointercancel', up);
      layout.setResizing(false);
    };
    target.addEventListener('pointermove', move);
    target.addEventListener('pointerup', up);
    target.addEventListener('pointercancel', up);
  };

  /** La poignée est atteignable au clavier : les flèches ajustent la largeur. */
  const onHandleKey = (event: KeyboardEvent<HTMLDivElement>) => {
    const step = event.shiftKey ? 32 : 8;
    if (event.key === 'ArrowLeft') {
      event.preventDefault();
      layout.resizeTo(layout.railWidth - step);
    } else if (event.key === 'ArrowRight') {
      event.preventDefault();
      layout.resizeTo(layout.railWidth + step);
    }
  };

  const classes = [
    'layout-container',
    layout.loaded && 'is-ready',
    !layout.railInFlow && 'rail-drawer',
    layout.drawerOpen && 'drawer-open',
    layout.narrow && 'is-narrow',
    layout.resizing && 'is-resizing',
  ]
    .filter(Boolean)
    .join(' ');

  return (
    <div className={classes} style={{ '--lay-rail': `${layout.railWidth}px` } as React.CSSProperties}>
      {/* Bande sensible du bord : rappelle le tiroir au survol. */}
      {!layout.railInFlow && <div className="rail-hot" onMouseEnter={() => layout.peek(true)} aria-hidden="true" />}

      {layout.drawerOpen && <button type="button" className="layout-scrim" aria-label={t('shell.closeMenu')} onClick={layout.closeDrawer} />}

      <aside className="layout-rail" onMouseEnter={layout.holdOpen} onMouseLeave={() => layout.peek(false)}>
        <div className="rail-head">
          <Link className="rail-brand" href="/" title={APP.name}>
            <span className="brand-mark" aria-hidden="true">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src="/logo.svg" alt="" />
            </span>
            <span className="brand-name">{APP.name}</span>
          </Link>

          {!layout.railInFlow && (
            <button type="button" className="rail-btn" aria-label={t('shell.stowMenu')} onClick={layout.closeDrawer}>
              <PoadIcon name="x" size={15} />
            </button>
          )}

          {!layout.narrow && (
            <PoadTooltip content={lockLabel}>
              <button type="button" className="rail-btn is-lock" aria-pressed={layout.locked} aria-label={lockLabel} onClick={layout.toggleLock}>
                <PoadIcon name={layout.locked ? 'lock' : 'unlock'} size={15} />
              </button>
            </PoadTooltip>
          )}
        </div>

        <label className="rail-search">
          <PoadIcon name="search" size={14} />
          <input type="search" placeholder={t('shell.search')} value={query} onChange={(e) => setQuery(e.target.value)} />
        </label>

        <AppMenu filterText={query} />

        <div className="rail-foot">
          <ThemeSwitch />
          <span className="rail-version">v{APP.version}</span>
        </div>

        {layout.railInFlow && (
          <div
            className={layout.resizing ? 'rail-handle is-active' : 'rail-handle'}
            role="separator"
            aria-orientation="vertical"
            tabIndex={0}
            aria-label={t('shell.resize')}
            aria-valuenow={layout.railWidth}
            aria-valuemin={RAIL_MIN}
            aria-valuemax={RAIL_MAX}
            onPointerDown={onHandleDown}
            onDoubleClick={layout.resetWidth}
            onKeyDown={onHandleKey}
          />
        )}
      </aside>

      <div className="layout-main">
        <header className="layout-topbar">
          {!layout.railInFlow && (
            <button type="button" className="topbar-btn" aria-label={t('shell.openMenu')} onClick={layout.toggleDrawer}>
              <PoadIcon name="menu" size={17} />
            </button>
          )}

          {APP.description && (
            <>
              <span className="project-mark" aria-hidden="true">
                {projectInitials}
              </span>
              <span className="project-title">{APP.description}</span>
            </>
          )}

          <span className="topbar-spacer" />

          {user ? (
            <PoadMenu
              items={userItems}
              minWidth={210}
              aria-label={t('shell.userMenu')}
              trigger={
                <button type="button" className="topbar-user">
                  <span className="user-avatar">{initials}</span>
                  <span className="user-id">
                    <span className="user-name">{auth.displayName}</span>
                    {subtitle && <span className="user-sub">{subtitle}</span>}
                  </span>
                  <PoadIcon className="user-chevron" name="chevron-down" size={13} />
                </button>
              }
            />
          ) : (
            auth.ready && (
              <Link className="topbar-signin" href={`/login?next=${encodeURIComponent(pathname)}`}>
                <PoadIcon name="log-in" size={15} /> {t('common.signIn')}
              </Link>
            )
          )}
        </header>

        <main className="layout-canvas">
          <CanvasHead />
          <div className="canvas-body">{children}</div>
        </main>
      </div>
    </div>
  );
}

/**
 * En-tête du canevas : titre posé par la page (<PageTitle>), sinon dérivé du
 * dernier segment d'URL — une page reste titrée sans rien avoir à câbler.
 */
function CanvasHead() {
  const title = useCanvasTitle();
  const pathname = usePathname();
  const t = useT();
  return (
    <header className="canvas-head">
      <div style={{ minWidth: 0 }}>
        <h1 className="canvas-title">{title || titleFromUrl(pathname, t('title.departures'))}</h1>
      </div>
      <div className="canvas-actions" />
    </header>
  );
}

function titleFromUrl(url: string, home: string): string {
  const segment = url.split('/').filter(Boolean).pop();
  if (!segment) return home;
  const words = decodeURIComponent(segment).replace(/[-_]+/g, ' ').trim();
  return words.charAt(0).toUpperCase() + words.slice(1);
}
