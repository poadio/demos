import { APP } from '../app.meta';
import { h, icon } from '../core/dom';
import { watch } from '../core/store';
import { dark, setDark } from '../core/theme';
import { t } from '../i18n';

/** Logo + nom de l'application (public/logo.svg, title de package.json) */
export function brand(size = 32, version = false, className?: string): HTMLElement {
  return h(
    'span',
    { class: className ? `brand ${className}` : 'brand' },
    h('img', { class: 'brand-logo', src: '/logo.svg', alt: '', width: size, height: size }),
    h('span', { class: 'brand-txt' }, h('span', { class: 'brand-title' }, APP.name), version && h('span', { class: 'brand-ver' }, APP.version)),
  );
}

/** Attente d'une garde (session pas encore lue) */
export const pending = (): HTMLElement => h('div', { class: 'pending', role: 'status', 'aria-busy': 'true' }, h('poad-spinner', { size: 22 }));

/** Bascule clair / sombre */
export function themeSwitch(): HTMLElement {
  const light = h('button', { type: 'button', 'aria-label': t('common.themeLight'), onclick: () => setDark(false) }, icon('sun', 14));
  const night = h('button', { type: 'button', 'aria-label': t('common.themeDark'), onclick: () => setDark(true) }, icon('moon', 14));
  const sync = (d: boolean) => {
    light.className = d ? '' : 'is-on';
    night.className = d ? 'is-on' : '';
    light.setAttribute('aria-pressed', String(!d));
    night.setAttribute('aria-pressed', String(d));
  };
  const el = h('div', { class: 'theme-switch', role: 'group', 'aria-label': t('common.theme') }, light, night);
  watch(el, dark, sync);
  return el;
}
