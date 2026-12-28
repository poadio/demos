// Moteur de hooks minimal pour tester un hook React sous node --test, sans DOM
// ni dépendance : mêmes règles que React pour ce qui compte ici (état par
// position, effets relancés quand une dépendance change selon Object.is,
// rendu relancé tant qu'un setState arrive).
let current = null;

function changed(prev, next) {
  return !prev || !next || prev.length !== next.length || next.some((d, i) => !Object.is(d, prev[i]));
}

export function useState(initial) {
  const c = current;
  const i = c.index++;
  if (!(i in c.slots)) c.slots[i] = typeof initial === 'function' ? initial() : initial;
  const set = (v) => {
    const next = typeof v === 'function' ? v(c.slots[i]) : v;
    if (Object.is(next, c.slots[i])) return;
    c.slots[i] = next;
    c.dirty = true;
  };
  return [c.slots[i], set];
}

export function useRef(initial) {
  const c = current;
  const i = c.index++;
  if (!(i in c.slots)) c.slots[i] = { current: initial };
  return c.slots[i];
}

export function useMemo(factory, deps) {
  const c = current;
  const i = c.index++;
  const prev = c.slots[i];
  if (!prev || changed(prev.deps, deps)) c.slots[i] = { value: factory(), deps };
  return c.slots[i].value;
}

export const useCallback = (fn, deps) => useMemo(() => fn, deps);

export function useEffect(effect, deps) {
  const c = current;
  const i = c.index++;
  const prev = c.slots[i];
  if (!prev || changed(prev.deps, deps)) {
    c.slots[i] = { deps, cleanup: prev?.cleanup };
    c.pending.push(() => {
      if (typeof c.slots[i].cleanup === 'function') c.slots[i].cleanup();
      const cleanup = effect();
      c.slots[i].cleanup = cleanup;
    });
  }
}

/** Monte `hook` ; render(props) relance un rendu, les effets, et les rendus qu'ils provoquent. */
export function renderHook(hook) {
  const c = { slots: {}, index: 0, pending: [], dirty: false, result: undefined, props: undefined };
  const render = (props = c.props) => {
    c.props = props;
    for (let n = 0; ; n++) {
      if (n > 50) throw new Error('boucle de rendus');
      current = c;
      c.index = 0;
      c.dirty = false;
      c.result = hook(props);
      current = null;
      const effects = c.pending.splice(0);
      for (const run of effects) run();
      if (!c.dirty) return c.result;
    }
  };
  /** Ce qu'un clic ferait : l'action, puis le rendu qui suit. */
  const act = (fn) => {
    fn(c.result);
    if (c.dirty) render();
    return c.result;
  };
  render();
  return { get result() { return c.result; }, render, act };
}
