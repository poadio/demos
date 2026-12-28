/** Valeur observable, sans bibliothèque : get(), set(), subscribe() (rend la fonction de désabonnement) */
export interface Store<T> {
  get(): T;
  set(value: T): void;
  update(fn: (value: T) => T): void;
  subscribe(fn: (value: T) => void): () => void;
}

export function store<T>(initial: T): Store<T> {
  let value = initial;
  const subs = new Set<(value: T) => void>();
  return {
    get: () => value,
    set(next) {
      if (Object.is(next, value)) return;
      value = next;
      for (const fn of [...subs]) fn(value);
    },
    update(fn) {
      this.set(fn(value));
    },
    subscribe(fn) {
      subs.add(fn);
      return () => subs.delete(fn);
    },
  };
}

/**
 * Suit une valeur tant qu'un élément est dans la page : fn(valeur) tout de
 * suite, puis à chaque changement ; l'abonnement tombe de lui-même quand
 * l'élément a quitté la page (pas de fuite quand le routeur remplace la page).
 */
export function watch<T>(el: Node, s: Store<T>, fn: (value: T) => void): void {
  let seen = el.isConnected;
  fn(s.get());
  const off = s.subscribe((v) => {
    if (el.isConnected) seen = true;
    else if (seen) return void off();
    fn(v);
  });
}
