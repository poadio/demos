import { h, icon, type Child, type Props } from '../core/dom';

/**
 * Raccourcis pour les composants web de @poadio/ui-elements les plus utilisés.
 * Tout autre composant s'écrit directement : h('poad-tag', { value, severity }).
 */
export type PoadButton = HTMLElement & { loading: boolean; disabled: boolean };

/** <poad-button> : button('Enregistrer', { type: 'submit' }, 'save') ; btn.loading = true pendant l'appel */
export function button(label: Child, props: Props = {}, iconName?: string): PoadButton {
  return h('poad-button', { type: 'button', ...props }, iconName && icon(iconName, 16), iconName ? ' ' : null, label) as PoadButton;
}

/** <poad-field> autour d'un contrôle */
export const field = (props: Props, control: Node): HTMLElement => h('poad-field', props, control);

/** <poad-card> ; header facultatif */
export const card = (header: string | null, ...children: Child[]): HTMLElement => h('poad-card', header ? { header } : null, ...children);

/** <poad-message> */
export const message = (severity: string, ...children: Child[]): HTMLElement => h('poad-message', { severity, variant: 'soft' }, ...children);

/** <poad-tag> */
export const tag = (value: string, severity = 'neutral', size = 'sm'): HTMLElement => h('poad-tag', { value, severity, size });

/** <poad-password> : valeur dans .value, évènement input à chaque frappe */
export function password(props: Props & { oninput?: (value: string) => void }): HTMLElement & { value: string } {
  const { oninput, ...rest } = props;
  const el = h('poad-password', rest) as HTMLElement & { value: string };
  if (oninput) el.addEventListener('input', () => (oninput as (v: string) => void)(el.value ?? ''));
  return el;
}

/**
 * <poad-tabs> + <poad-tab> : tabs([{ value, label, icon, content }], { value, onchange }).
 * onchange ne reçoit que les changements d'onglet (pas les évènements change
 * des champs qui remontent du panneau).
 */
export function tabs(
  items: { value: string; label: string; icon?: string; count?: number | null; content: Node }[],
  props: Props & { value: string; onchange?: (value: string) => void },
): HTMLElement & { value: unknown } {
  const { onchange, ...rest } = props;
  const el = h(
    'poad-tabs',
    { variant: 'line', ...rest },
    items.map((i) => h('poad-tab', { value: i.value, label: i.label, icon: i.icon, count: i.count ?? null }, i.content)),
  ) as HTMLElement & { value: unknown };
  el.addEventListener('change', (e) => {
    if (e.target !== el || !(e instanceof CustomEvent)) return;
    (onchange as ((v: string) => void) | undefined)?.(String(e.detail));
  });
  return el;
}

/** Appel asynchrone avec un indicateur sur le bouton */
export async function busy<T>(btn: PoadButton | null | undefined, fn: () => Promise<T>): Promise<T> {
  if (btn) btn.loading = true;
  try {
    return await fn();
  } finally {
    if (btn) btn.loading = false;
  }
}
