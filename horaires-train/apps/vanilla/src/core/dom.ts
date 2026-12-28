/**
 * Fabrique de DOM, sans framework :
 *
 *   h('poad-button', { variant: 'outline', onclick: save }, 'Enregistrer')
 *   h('a', { href: '/app', class: 'door' }, [icon, label])
 *
 * - `class`, `style` (texte ou objet), `on<évènement>` (fonction : écouteur) ;
 * - une propriété connue de l'élément (`loading`, `value`, `items`, `options`…)
 *   est posée comme propriété : tableaux, objets et booléens passent tels quels ;
 * - le reste devient un attribut (`aria-label`, `slot`, `data-*`…) ; false,
 *   null et undefined ne posent rien.
 *
 * Les composants de @poadio/ui-elements capturent leurs enfants à la connexion :
 * h() les ajoute AVANT que l'élément n'entre dans la page, l'arbre est donc
 * toujours construit en entier puis inséré.
 */
export type Child = Node | string | number | null | undefined | false | Child[];
export type Props = Record<string, unknown>;

export function h<K extends keyof HTMLElementTagNameMap>(tag: K, props?: Props | null, ...children: Child[]): HTMLElementTagNameMap[K];
export function h(tag: string, props?: Props | null, ...children: Child[]): HTMLElement;
export function h(tag: string, props?: Props | null, ...children: Child[]): HTMLElement {
  const el = document.createElement(tag);
  for (const [key, value] of Object.entries(props ?? {})) {
    if (value === undefined || value === null || value === false) continue;
    if (key === 'class') el.className = String(value);
    else if (key === 'style') {
      if (typeof value === 'string') el.setAttribute('style', value);
      else Object.assign(el.style, value);
    } else if (key.startsWith('on') && typeof value === 'function') {
      el.addEventListener(key.slice(2), value as EventListener);
    } else if (key in el && !key.includes('-')) {
      (el as unknown as Record<string, unknown>)[key] = value;
    } else el.setAttribute(key, value === true ? '' : String(value));
  }
  append(el, children);
  return el;
}

export function append(parent: Node, children: Child | Child[]): void {
  for (const c of Array.isArray(children) ? children.flat(Infinity as 1) : [children]) {
    if (c === null || c === undefined || c === false) continue;
    parent.appendChild(typeof c === 'object' ? (c as Node) : document.createTextNode(String(c)));
  }
}

/** Remplace le contenu d'un nœud */
export function replace(parent: Element, ...children: Child[]): void {
  parent.replaceChildren();
  append(parent, children);
}

/**
 * Zone redessinée à la demande : const z = region(() => [...]) ; z.el dans la
 * page, z.refresh() quand ce qu'elle montre a changé. Le reste de la page
 * (champs en cours de saisie, focus) n'est pas touché.
 */
export function region(render: () => Child, tag = 'div', props?: Props): { el: HTMLElement; refresh(): void } {
  const el = h(tag, props ?? { style: 'display: contents' });
  const refresh = () => replace(el, render());
  refresh();
  return { el, refresh };
}

/** Icône de la bibliothèque */
export const icon = (name: string, size = 16, extra?: Props): HTMLElement => h('poad-icon', { name, size, ...extra });

/** Champ natif habillé par la bibliothèque : <input class="poad-input"> */
export function input(props: Props & { value?: string; oninput?: (e: Event) => void }): HTMLInputElement {
  const mono = props['mono'];
  const rest = { ...props };
  delete rest['mono'];
  return h('input', { class: mono ? 'poad-input is-mono' : 'poad-input', ...rest }) as HTMLInputElement;
}

/** Formulaire qui ne recharge jamais la page */
export function form(onSubmit: () => unknown, ...children: Child[]): HTMLFormElement {
  return h('form', {
    class: 'form',
    onsubmit: (e: Event) => {
      e.preventDefault();
      void onSubmit();
    },
  }, ...children);
}

/** Noms techniques d'un texte traduit (variables, fichiers, commandes) mis en <code> */
const TECH =
  /(POAD_[A-Z_]+|[\w./[\]-]+\.(?:toml|local|example|ts|json|svg)\b|poad (?:init|start|run kc)|bun start|signedIn|@poadio\/ui-elements|user_metadata\.\w+|secure_password_change|src\/pages\b)/g;

export function rich(text: string): Child[] {
  return text.split(TECH).map((p, i) => (i % 2 ? h('code', null, p) : p));
}
