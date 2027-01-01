'use client';
import { useState } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { PoadIcon } from '@poadio/ui-react';
import { MENU, type AppMenuItem } from '@/app.meta';
import { useT } from '@/i18n/client';
import type { Translate } from '@/i18n';

/**
 * Menu du rail.
 *
 * Une entrée de premier niveau SANS lien et AVEC des enfants est un intitulé de
 * groupe : c'est ce qui donne au rail sa hiérarchie sans encadré ni séparateur.
 *
 * Le filtre de recherche traverse toute la profondeur : une entrée est conservée
 * si elle correspond, ou si l'un de ses enfants correspond.
 */
export function AppMenu({ filterText }: { filterText: string }) {
  const t = useT();
  const q = filterText.trim().toLowerCase();
  const shown = MENU.filter((i) => i.visible !== false);
  const visible = q ? shown.map((i) => keep(i, q, t)).filter((i): i is AppMenuItem => i !== null) : shown;
  const isGroup = (e: AppMenuItem) => !e.href && !e.url && !!e.items?.length;

  return (
    <nav className="layout-menu-host" aria-label={t('shell.nav')}>
      <ul className="layout-menu">
        {visible.map((entry) =>
          isGroup(entry) ? (
            <GroupEntries key={entry.label} entry={entry} />
          ) : (
            <li key={entry.label} style={{ display: 'block' }}>
              <MenuItem item={entry} />
            </li>
          ),
        )}
        {!visible.length && <li className="menu-empty">{t('menu.empty')}</li>}
      </ul>
    </nav>
  );
}

function GroupEntries({ entry }: { entry: AppMenuItem }) {
  const t = useT();
  return (
    <>
      <li className="menu-group-label">{t(entry.label)}</li>
      {(entry.items ?? []).map((child) => (
        <li key={child.label} style={{ display: 'block' }}>
          <MenuItem item={child} />
        </li>
      ))}
    </>
  );
}

/**
 * Une entrée : un lien, ou un parent dépliable dont les enfants s'affichent en
 * puces indentées. Les liens de premier niveau (« / », « /app ») se comparent
 * en exact : sinon « /app » resterait actif sur toutes les pages.
 */
function MenuItem({ item }: { item: AppMenuItem }) {
  const t = useT();
  const pathname = usePathname();
  // Déplié par défaut : un sous-menu replié cacherait la page courante
  const [open, setOpen] = useState(true);
  const children = (item.items ?? []).filter((c) => c.visible !== false);
  const active = (href?: string) => {
    if (!href) return false;
    const exact = href.split('/').filter(Boolean).length <= 1;
    return exact ? pathname === href : pathname === href || pathname.startsWith(`${href}/`);
  };

  if (children.length) {
    return (
      <>
        <button type="button" className="menu-item" aria-expanded={open} disabled={item.disabled} onClick={() => setOpen(!open)}>
          {item.icon && <PoadIcon name={item.icon} size={15} />}
          <span className="menu-label">{t(item.label)}</span>
          <PoadIcon className="menu-caret" name={open ? 'chevron-down' : 'chevron-right'} size={13} />
        </button>
        {open && (
          <ul className="menu-submenu">
            {children.map((child) => (
              <li key={child.label}>
                <Link className={active(child.href) ? 'menu-subitem is-active' : 'menu-subitem'} href={child.href ?? '#'}>
                  <span className="menu-dot" aria-hidden="true" />
                  <span className="menu-label">{t(child.label)}</span>
                </Link>
              </li>
            ))}
          </ul>
        )}
      </>
    );
  }

  const body = (
    <>
      {item.icon && <PoadIcon name={item.icon} size={15} />}
      <span className="menu-label">{t(item.label)}</span>
      {item.badge != null && <span className="menu-count">{item.badge}</span>}
    </>
  );
  if (item.url) {
    return (
      <a className="menu-item" href={item.url} target="_blank" rel="noopener" title={t(item.label)}>
        {body}
      </a>
    );
  }
  return (
    <Link className={active(item.href) ? 'menu-item is-active' : 'menu-item'} href={item.href ?? '#'} title={t(item.label)} aria-current={active(item.href) ? 'page' : undefined}>
      {body}
    </Link>
  );
}

/** Conserve une entrée si elle correspond, ou si un descendant correspond (on ne garde alors que ceux-là) */
function keep(item: AppMenuItem, q: string, t: Translate): AppMenuItem | null {
  const self = t(item.label).toLowerCase().includes(q);
  const kids = (item.items ?? []).map((c) => keep(c, q, t)).filter((c): c is AppMenuItem => c !== null);
  if (self) return item;
  if (kids.length) return { ...item, items: kids };
  return null;
}
