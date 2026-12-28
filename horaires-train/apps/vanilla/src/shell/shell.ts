import { APP, MENU, type AppMenuItem } from '../app.meta';
import { auth, signOut } from '../core/auth';
import { h, icon, region, replace, type Child } from '../core/dom';
import { current, navigate } from '../core/router';
import { watch } from '../core/store';
import { themeSwitch } from '../components/common';
import { t } from '../i18n';

const LOCK_KEY = 'app.rail-locked';
const WIDTH_KEY = 'app.rail-width';
/** En deçà, le rail ne tient plus dans le flux : le tiroir est imposé. */
const NARROW_AT = 992;
const RAIL_MIN = 190;
const RAIL_MAX = 380;
const RAIL_DEFAULT = 238;
/** Sous ce seuil, relâcher la poignée range le rail au lieu de le rétrécir. */
const RAIL_COLLAPSE_AT = 160;

const read = (key: string): string | null => {
  try {
    return localStorage.getItem(key);
  } catch {
    return null;
  }
};
const write = (key: string, value: string): void => {
  try {
    localStorage.setItem(key, value);
  } catch {
    // stockage indisponible : la préférence vaut pour la session
  }
};

export interface Shell {
  el: HTMLElement;
  /** Contenu du canevas (la page) */
  setContent(node: Node): void;
  /** Titre de l'en-tête du canevas ('' : dérivé de l'adresse) */
  setTitle(text: string): void;
  destroy(): void;
}

/**
 * Cadre de l'application, repris des starters Angular et Next.js (mêmes classes,
 * mêmes feuilles : src/styles/shell.css).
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
export function createShell(): Shell {
  // État du rail. Le verrou est une PRÉFÉRENCE : le rail n'occupe la mise en
  // page que si la préférence ET la largeur le permettent.
  const state = {
    locked: read(LOCK_KEY) !== '0',
    railWidth: (() => {
      const w = Number(read(WIDTH_KEY));
      return Number.isFinite(w) && w >= RAIL_MIN && w <= RAIL_MAX ? w : RAIL_DEFAULT;
    })(),
    drawerOpen: false,
    resizing: false,
    narrow: innerWidth < NARROW_AT,
  };
  const railInFlow = () => state.locked && !state.narrow;
  let query = '';
  const timers: { open?: ReturnType<typeof setTimeout>; close?: ReturnType<typeof setTimeout> } = {};
  const clearTimers = () => {
    clearTimeout(timers.open);
    clearTimeout(timers.close);
  };

  const setDrawer = (open: boolean) => {
    state.drawerOpen = open;
    apply();
  };
  const stow = () => {
    state.locked = false;
    state.drawerOpen = false;
    write(LOCK_KEY, '0');
    apply();
  };
  const resizeTo = (px: number) => {
    if (px < RAIL_COLLAPSE_AT) return stow();
    state.railWidth = Math.min(RAIL_MAX, Math.max(RAIL_MIN, Math.round(px)));
    write(WIDTH_KEY, String(state.railWidth));
    apply();
  };
  const peek = (on: boolean) => {
    if (railInFlow()) return;
    clearTimers();
    if (on) timers.open = setTimeout(() => setDrawer(true), 120);
    else timers.close = setTimeout(() => setDrawer(false), 160);
  };

  // ─── Rail ───
  const menuHost = h('nav', { class: 'layout-menu-host', 'aria-label': t('shell.nav') });
  const renderMenu = () => replace(menuHost, appMenu(query, current.get().path));

  const lockLabel = () => (state.locked ? t('shell.locked') : t('shell.unlocked'));
  const lockBtn = h('button', {
    type: 'button',
    class: 'rail-btn is-lock',
    onclick: () => {
      if (state.narrow) return;
      state.locked = !state.locked;
      state.drawerOpen = false;
      write(LOCK_KEY, state.locked ? '1' : '0');
      apply();
    },
  });
  const lockTip = h('poad-tooltip', { text: lockLabel() }, lockBtn);
  const stowBtn = h('button', { type: 'button', class: 'rail-btn', 'aria-label': t('shell.stowMenu'), onclick: () => setDrawer(false) }, icon('x', 15));

  const handle = h('div', {
    class: 'rail-handle',
    role: 'separator',
    'aria-orientation': 'vertical',
    tabindex: '0',
    'aria-label': t('shell.resize'),
    'aria-valuemin': String(RAIL_MIN),
    'aria-valuemax': String(RAIL_MAX),
    ondblclick: () => resizeTo(RAIL_DEFAULT),
    // La poignée est atteignable au clavier : les flèches ajustent la largeur
    onkeydown: (e: KeyboardEvent) => {
      const step = e.shiftKey ? 32 : 8;
      if (e.key === 'ArrowLeft') {
        e.preventDefault();
        resizeTo(state.railWidth - step);
      } else if (e.key === 'ArrowRight') {
        e.preventDefault();
        resizeTo(state.railWidth + step);
      }
    },
    // Glissement ; le seuil de 4 px ignore les micro-mouvements
    onpointerdown: (event: PointerEvent) => {
      event.preventDefault();
      const startX = event.clientX;
      const target = event.currentTarget as HTMLElement;
      target.setPointerCapture?.(event.pointerId);
      let moved = false;
      const move = (e: PointerEvent) => {
        if (!moved && Math.abs(e.clientX - startX) < 4) return;
        if (!moved) {
          moved = true;
          state.resizing = true;
        }
        resizeTo(e.clientX);
      };
      const up = () => {
        target.removeEventListener('pointermove', move);
        target.removeEventListener('pointerup', up);
        target.removeEventListener('pointercancel', up);
        state.resizing = false;
        apply();
      };
      target.addEventListener('pointermove', move);
      target.addEventListener('pointerup', up);
      target.addEventListener('pointercancel', up);
    },
  });

  const rail = h(
    'aside',
    { class: 'layout-rail', onmouseenter: clearTimers, onmouseleave: () => peek(false) },
    h(
      'div',
      { class: 'rail-head' },
      h('a', { class: 'rail-brand', href: '/', title: APP.name }, h('span', { class: 'brand-mark', 'aria-hidden': 'true' }, h('img', { src: '/logo.svg', alt: '' })), h('span', { class: 'brand-name' }, APP.name)),
      stowBtn,
      lockTip,
    ),
    h(
      'label',
      { class: 'rail-search' },
      icon('search', 14),
      h('input', {
        type: 'search',
        placeholder: t('shell.search'),
        oninput: (e: Event) => {
          query = (e.target as HTMLInputElement).value;
          renderMenu();
        },
      }),
    ),
    menuHost,
    h('div', { class: 'rail-foot' }, themeSwitch(), h('span', { class: 'rail-version' }, `v${APP.version}`)),
    handle,
  );

  // ─── Barre supérieure ───
  const burger = h('button', { type: 'button', class: 'topbar-btn', 'aria-label': t('shell.openMenu'), onclick: () => !railInFlow() && setDrawer(!state.drawerOpen) }, icon('menu', 17));
  const initials = APP.description
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((w) => w[0])
    .join('')
    .toUpperCase();
  const user = region(userArea);
  const topbar = h(
    'header',
    { class: 'layout-topbar' },
    burger,
    APP.description && [h('span', { class: 'project-mark', 'aria-hidden': 'true' }, initials), h('span', { class: 'project-title' }, APP.description)],
    h('span', { class: 'topbar-spacer' }),
    user.el,
  );

  // ─── Canevas ───
  const title = h('h1', { class: 'canvas-title' });
  const body = h('div', { class: 'canvas-body' });
  let pageTitle = '';
  const canvas = h(
    'main',
    { class: 'layout-canvas' },
    h('header', { class: 'canvas-head' }, h('div', { style: 'min-width: 0' }, title), h('div', { class: 'canvas-actions' })),
    body,
  );

  const hot = h('div', { class: 'rail-hot', 'aria-hidden': 'true', onmouseenter: () => peek(true) });
  const scrim = h('button', { type: 'button', class: 'layout-scrim', 'aria-label': t('shell.closeMenu'), onclick: () => setDrawer(false) });
  const el = h('div', { class: 'layout-container' }, hot, scrim, rail, h('div', { class: 'layout-main' }, topbar, canvas));

  function apply(): void {
    const inFlow = railInFlow();
    el.className = [
      'layout-container',
      'is-ready',
      !inFlow && 'rail-drawer',
      state.drawerOpen && 'drawer-open',
      state.narrow && 'is-narrow',
      state.resizing && 'is-resizing',
    ]
      .filter(Boolean)
      .join(' ');
    el.style.setProperty('--lay-rail', `${state.railWidth}px`);
    hot.hidden = inFlow;
    scrim.hidden = !state.drawerOpen;
    stowBtn.hidden = inFlow;
    burger.hidden = inFlow;
    lockTip.hidden = state.narrow;
    handle.hidden = !inFlow;
    handle.className = state.resizing ? 'rail-handle is-active' : 'rail-handle';
    handle.setAttribute('aria-valuenow', String(state.railWidth));
    lockBtn.setAttribute('aria-pressed', String(state.locked));
    lockBtn.setAttribute('aria-label', lockLabel());
    (lockTip as HTMLElement & { text?: string }).text = lockLabel();
    replace(lockBtn, icon(state.locked ? 'lock' : 'unlock', 15));
  }

  const onResize = () => {
    const narrow = innerWidth < NARROW_AT;
    if (narrow === state.narrow) return;
    state.narrow = narrow;
    // Passer en fenêtre étroite referme le tiroir
    if (narrow) state.drawerOpen = false;
    apply();
  };
  // ⌘B / Ctrl+B : range le rail s'il est en place, sinon bascule le tiroir
  const onKeydown = (e: KeyboardEvent) => {
    if (!(e.metaKey || e.ctrlKey) || e.key.toLowerCase() !== 'b') return;
    e.preventDefault();
    if (railInFlow()) stow();
    else setDrawer(!state.drawerOpen);
  };
  addEventListener('resize', onResize, { passive: true });
  addEventListener('keydown', onKeydown);

  // Naviguer referme le tiroir et met à jour le menu
  const offRoute = current.subscribe(() => {
    state.drawerOpen = false;
    apply();
    renderMenu();
    // Le lien de connexion porte ?next= : la page courante
    if (!auth.get().user) user.refresh();
    setTitle(pageTitle);
  });
  // Redessiné seulement quand ce qu'il montre change (pas à chaque jeton renouvelé)
  let shownUser = '';
  watch(el, auth, (s) => {
    const key = `${s.ready}|${s.user?.id}|${s.displayName}|${s.user?.email}|${s.user?.is_anonymous}`;
    if (key === shownUser) return;
    shownUser = key;
    user.refresh();
  });

  function setTitle(text: string): void {
    pageTitle = text;
    title.textContent = text || titleFromUrl(current.get().path, t('title.departures'));
  }

  apply();
  renderMenu();

  return {
    el,
    setContent: (node) => replace(body, node),
    setTitle,
    destroy() {
      removeEventListener('resize', onResize);
      removeEventListener('keydown', onKeydown);
      offRoute();
    },
  };
}

/** Utilisateur dans la barre : menu (compte, déconnexion), sinon bouton de connexion */
function userArea(): Child {
  const s = auth.get();
  if (!s.user) {
    if (!s.ready) return null;
    return h('a', { class: 'topbar-signin', href: `/login?next=${encodeURIComponent(current.get().path)}` }, icon('log-in', 15), ` ${t('common.signIn')}`);
  }
  const parts = s.displayName.split(/[\s@._-]+/).filter(Boolean);
  const initials = ((parts[0]?.[0] ?? '?') + (parts[1]?.[0] ?? '')).toUpperCase();
  // Sous le nom : l'adresse (si le nom n'est pas déjà l'adresse), sinon « anonyme »
  const subtitle = s.user.is_anonymous ? t('common.anonymous') : s.user.email && s.user.email !== s.displayName ? s.user.email : '';
  return h(
    'poad-menu',
    {
      items: [
        { label: t('menu.myAccount'), icon: 'user', command: () => navigate('/app/account') },
        { separator: true },
        { label: t('common.signOut'), icon: 'log-out', command: () => signOut() },
      ],
      minWidth: 210,
      'aria-label': t('shell.userMenu'),
    },
    h(
      'button',
      { type: 'button', class: 'topbar-user', slot: 'trigger' },
      h('span', { class: 'user-avatar' }, initials),
      h('span', { class: 'user-id' }, h('span', { class: 'user-name' }, s.displayName), subtitle && h('span', { class: 'user-sub' }, subtitle)),
      icon('chevron-down', 13, { class: 'user-chevron' }),
    ),
  );
}

/**
 * Menu du rail. Une entrée de premier niveau SANS lien et AVEC des enfants est
 * un intitulé de groupe. Le filtre traverse toute la profondeur : une entrée
 * est conservée si elle correspond, ou si l'un de ses enfants correspond.
 */
function appMenu(filterText: string, pathname: string): HTMLElement {
  const q = filterText.trim().toLowerCase();
  const shown = MENU.filter((i) => i.visible !== false);
  const visible = q ? shown.map((i) => keep(i, q)).filter((i): i is AppMenuItem => i !== null) : shown;
  const isGroup = (e: AppMenuItem) => !e.href && !e.url && !!e.items?.length;
  return h(
    'ul',
    { class: 'layout-menu' },
    visible.map((entry) =>
      isGroup(entry)
        ? [h('li', { class: 'menu-group-label' }, t(entry.label)), (entry.items ?? []).map((child) => h('li', { style: 'display: block' }, menuItem(child, pathname)))]
        : h('li', { style: 'display: block' }, menuItem(entry, pathname)),
    ),
    !visible.length && h('li', { class: 'menu-empty' }, t('menu.empty')),
  );
}

/**
 * Une entrée : un lien, ou un parent dépliable. Les liens de premier niveau
 * (« / », « /app ») se comparent en exact : sinon « /app » resterait actif partout.
 */
function menuItem(item: AppMenuItem, pathname: string): Child {
  const children = (item.items ?? []).filter((c) => c.visible !== false);
  const active = (href?: string) => {
    if (!href) return false;
    const exact = href.split('/').filter(Boolean).length <= 1;
    return exact ? pathname === href : pathname === href || pathname.startsWith(`${href}/`);
  };
  if (children.length) {
    const sub = h(
      'ul',
      { class: 'menu-submenu' },
      children.map((child) =>
        h(
          'li',
          null,
          h('a', { class: active(child.href) ? 'menu-subitem is-active' : 'menu-subitem', href: child.href ?? '#' }, h('span', { class: 'menu-dot', 'aria-hidden': 'true' }), h('span', { class: 'menu-label' }, t(child.label))),
        ),
      ),
    );
    const caret = icon('chevron-down', 13, { class: 'menu-caret' });
    const btn = h(
      'button',
      {
        type: 'button',
        class: 'menu-item',
        'aria-expanded': 'true',
        disabled: item.disabled,
        onclick: () => {
          const open = btn.getAttribute('aria-expanded') !== 'true';
          btn.setAttribute('aria-expanded', String(open));
          sub.hidden = !open;
          (caret as HTMLElement & { name: string }).name = open ? 'chevron-down' : 'chevron-right';
        },
      },
      item.icon && icon(item.icon, 15),
      h('span', { class: 'menu-label' }, t(item.label)),
      caret,
    );
    return [btn, sub];
  }
  const body = [item.icon && icon(item.icon, 15), h('span', { class: 'menu-label' }, t(item.label)), item.badge != null && h('span', { class: 'menu-count' }, String(item.badge))];
  if (item.url) return h('a', { class: 'menu-item', href: item.url, target: '_blank', rel: 'noopener', title: t(item.label) }, body);
  const on = active(item.href);
  return h('a', { class: on ? 'menu-item is-active' : 'menu-item', href: item.href ?? '#', title: t(item.label), 'aria-current': on ? 'page' : undefined }, body);
}

function keep(item: AppMenuItem, q: string): AppMenuItem | null {
  const self = t(item.label).toLowerCase().includes(q);
  const kids = (item.items ?? []).map((c) => keep(c, q)).filter((c): c is AppMenuItem => c !== null);
  if (self) return item;
  if (kids.length) return { ...item, items: kids };
  return null;
}

/** Titre dérivé du dernier segment d'URL : une page reste titrée sans rien avoir à câbler */
function titleFromUrl(url: string, home: string): string {
  const segment = url.split('/').filter(Boolean).pop();
  if (!segment) return home;
  let words = segment;
  try {
    words = decodeURIComponent(segment);
  } catch {
    /* segment mal encodé : tel quel */
  }
  words = words.replace(/[-_]+/g, ' ').trim();
  return words.charAt(0).toUpperCase() + words.slice(1);
}
