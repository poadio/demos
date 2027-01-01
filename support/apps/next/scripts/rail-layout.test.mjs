// node --test scripts/*.test.mjs : le rail et son tiroir (src/components/shell/use-layout.ts)
// Régression du 11/12/2026 : le hamburger ne dépliait plus le tiroir — l'effet
// « naviguer referme le tiroir » dépendait d'une fonction recréée à chaque rendu
// et refermait le tiroir dans le rendu même qui l'ouvrait.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { registerHooks } from 'node:module';

const fake = new URL('./support/mini-react.mjs', import.meta.url).href;
registerHooks({
  resolve(specifier, context, next) {
    if (specifier === 'react') return { url: fake, shortCircuit: true };
    return next(specifier, context);
  },
});

globalThis.window = { innerWidth: 2400, addEventListener() {}, removeEventListener() {} };
const { renderHook } = await import(fake);
const { useRailLayout } = await import('../src/components/shell/use-layout.ts');

function unlockedRail(width = 2400) {
  window.innerWidth = width;
  const h = renderHook((path) => useRailLayout(path));
  h.render('/app');
  if (h.result.locked && !h.result.narrow) h.act((l) => l.toggleLock());
  assert.equal(h.result.railInFlow, false, 'rail en tiroir');
  return h;
}

for (const [label, width] of [['écran large, rail déverrouillé', 2400], ['fenêtre étroite', 600]]) {
  test(`hamburger : ${label}, le tiroir se déplie, reste ouvert, puis se replie`, () => {
    const h = unlockedRail(width);
    assert.equal(h.result.drawerOpen, false);
    h.act((l) => l.toggleDrawer());
    assert.equal(h.result.drawerOpen, true, 'déplié après le clic');
    h.render('/app'); // un rendu de plus (même page) ne le referme pas
    assert.equal(h.result.drawerOpen, true, 'reste déplié');
    h.act((l) => l.toggleDrawer());
    assert.equal(h.result.drawerOpen, false, 'replié au second clic');
  });
}

test('naviguer referme le tiroir', () => {
  const h = unlockedRail();
  h.act((l) => l.toggleDrawer());
  assert.equal(h.result.drawerOpen, true);
  h.render('/app/account');
  assert.equal(h.result.drawerOpen, false);
});

test('les actions du rail sont stables d’un rendu à l’autre (dépendances d’effets)', () => {
  const h = unlockedRail();
  const before = h.result;
  h.act((l) => l.toggleDrawer());
  for (const k of ['closeDrawer', 'toggleDrawer', 'toggleFromKeyboard', 'toggleLock', 'peek', 'holdOpen', 'resizeTo', 'resetWidth']) {
    assert.equal(h.result[k], before[k], `${k} change d'identité`);
  }
});

test('⌘B : rail en place → rangé ; tiroir → bascule', () => {
  window.innerWidth = 2400;
  const h = renderHook((path) => useRailLayout(path));
  h.render('/app');
  assert.equal(h.result.railInFlow, true);
  h.act((l) => l.toggleFromKeyboard());
  assert.equal(h.result.railInFlow, false);
  h.act((l) => l.toggleFromKeyboard());
  assert.equal(h.result.drawerOpen, true);
});
