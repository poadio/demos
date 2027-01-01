// node --test scripts/*.test.mjs : variables du front et contrat du modèle (poad create)
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { appName, dotenvAdditions, fromPoadProject, isPublic, parseDotenv, poadDefaults, publicEnv, root } from './env.mjs';

/** Projet poad factice : poad/config.toml, poad/secrets.toml (valeurs de test, pas de vrai secret) */
function fakeProject() {
  const dir = mkdtempSync(join(tmpdir(), 'starter-nuxt-'));
  mkdirSync(join(dir, 'poad'));
  writeFileSync(join(dir, 'poad', 'config.toml'), '[web]\nport = 41234 # gateway\n\n[mail]\nport = 41235\n');
  writeFileSync(join(dir, 'poad', 'secrets.toml'), '[auth]\nanon = "test-anon"\n');
  const app = join(dir, 'app');
  mkdirSync(app);
  return { dir, app };
}

test('parseDotenv : guillemets, commentaires, export', () => {
  assert.deepEqual(parseDotenv('# c\nA=1\nexport B="x y"\nC=\'z\' \nD=v # fin\n'), { A: '1', B: 'x y', C: 'z', D: 'v' });
});

test('isPublic : PUBLIC_*, POAD_URL / ANON_KEY / MAIL_URL seulement', () => {
  for (const k of ['PUBLIC_X', 'POAD_URL', 'POAD_ANON_KEY', 'POAD_MAIL_URL']) assert.ok(isPublic(k), k);
  for (const k of ['POAD_SERVICE_KEY', 'DATABASE_URL', 'SECRET', 'PATH']) assert.ok(!isPublic(k), k);
});

test('fromPoadProject : lit le projet dans un dossier parent', () => {
  const { dir, app } = fakeProject();
  try {
    assert.deepEqual(fromPoadProject(app), { POAD_URL: 'http://localhost:41234', POAD_ANON_KEY: 'test-anon', POAD_MAIL_URL: 'http://localhost:41235' });
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});

test('poadDefaults : .env* et l’environnement l’emportent sur le projet poad', () => {
  const { dir, app } = fakeProject();
  try {
    assert.deepEqual(Object.keys(poadDefaults('development', {}, app)).sort(), ['POAD_ANON_KEY', 'POAD_MAIL_URL', 'POAD_URL']);
    writeFileSync(join(app, '.env.local'), 'POAD_URL=https://example.test\n');
    const d = poadDefaults('development', { POAD_ANON_KEY: 'from-env' }, app);
    assert.deepEqual(Object.keys(d), ['POAD_MAIL_URL']);
    const pub = publicEnv('development', { POAD_ANON_KEY: 'from-env', OTHER: 'no' }, app);
    assert.equal(pub.POAD_URL, 'https://example.test');
    assert.equal(pub.POAD_ANON_KEY, 'from-env');
    assert.equal(pub.OTHER, undefined);
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});

test('fromPoadProject : collecteur GELF du puits de logs, jamais public', () => {
  const { dir, app } = fakeProject();
  try {
    writeFileSync(join(dir, 'poad', 'config.toml'), '[web]\nport = 41234\n\n[logs]\ngelf_port = 41299\n');
    assert.equal(fromPoadProject(app).POAD_LOGS_GELF, 'udp://127.0.0.1:41299');
    assert.ok(!isPublic('POAD_LOGS_GELF'));
    assert.equal(publicEnv('development', {}, app).POAD_LOGS_GELF, undefined);
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});

test('dotenvAdditions : .env.local et .env.development passés à nuxt dev, sans remplacer l’environnement', () => {
  const { dir, app } = fakeProject();
  try {
    writeFileSync(join(app, '.env'), 'PUBLIC_A=env\nPUBLIC_B=env\n');
    writeFileSync(join(app, '.env.development'), 'PUBLIC_B=dev\n');
    writeFileSync(join(app, '.env.local'), 'PUBLIC_C=local\n');
    assert.deepEqual(dotenvAdditions('development', { PUBLIC_A: 'process' }, app), { PUBLIC_B: 'dev', PUBLIC_C: 'local' });
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});

test('appName : POAD_APP, sinon poad.app, sinon le nom du paquet ; passé à nuxt dev', () => {
  const { dir, app } = fakeProject();
  try {
    assert.equal(appName(app, {}), '');
    writeFileSync(join(app, 'package.json'), JSON.stringify({ name: '@acme/Site_Web' }));
    assert.equal(appName(app, {}), 'site-web');
    writeFileSync(join(app, 'package.json'), JSON.stringify({ name: 'web', poad: { app: 'admin' } }));
    assert.equal(appName(app, {}), 'admin');
    assert.equal(appName(app, { POAD_APP: 'shop' }), 'shop');
    assert.equal(appName(app, { POAD_APP: 'Not Valid' }), 'admin');
    // Projet à plusieurs fronts : POAD_APP ajouté pour nuxt dev, sauf s'il est donné
    assert.equal(poadDefaults('development', {}, app).POAD_APP, 'admin');
    assert.equal(poadDefaults('development', { POAD_APP: 'shop' }, app).POAD_APP, undefined);
    assert.equal(publicEnv('development', {}, app).POAD_APP, 'admin');
    assert.ok(isPublic('POAD_APP'));
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});

// Dans une application créée par poad create, le modèle n'est plus là
// (poad.template et le fichier gitignore retirés) : ces tests-là sont sautés
const ownPkg = JSON.parse(readFileSync(join(root, 'package.json'), 'utf8'));
const isTemplate = { skip: ownPkg.poad?.template ? false : 'application créée par poad create' };

test('package.json : contrat du modèle attendu par poad create', isTemplate, () => {
  const pkg = JSON.parse(readFileSync(join(root, 'package.json'), 'utf8'));
  assert.equal(pkg.name, '@poadio/starter-nuxt');
  assert.equal(pkg.publishConfig?.access, 'public');
  assert.match(pkg.packageManager, /^bun@/);
  const tpl = pkg.poad?.template;
  assert.equal(tpl.framework, 'nuxt');
  // Lit les variables publiques de son application (/env/v1?app=) : poad create le sait
  assert.equal(tpl.appEnv, true);
  assert.ok(tpl.label && tpl.description && tpl.port);
  assert.ok(Array.isArray(tpl.gitignore) && tpl.gitignore.includes('/.nuxt/'));
  // Port gardé après poad create (qui retire poad.template)
  assert.equal(pkg.poad.port, tpl.port);
  for (const f of ['app', 'public', '!public/env.json', 'scripts', 'gitignore', 'Dockerfile', 'Dockerfile.dockerignore']) assert.ok(pkg.files.includes(f), f);
  for (const f of ['node_modules', '.nuxt', '.output', '.env.local', 'poad']) assert.ok(!pkg.files.includes(f), f);
});

test('gitignore (publié) et .gitignore (dépôt) sont identiques', isTemplate, () => {
  assert.equal(readFileSync(join(root, 'gitignore'), 'utf8'), readFileSync(join(root, '.gitignore'), 'utf8'));
});

test('ports de la machine dans poad/local.toml ; config.toml l’emporte', () => {
  const { dir, app } = fakeProject();
  try {
    writeFileSync(join(dir, 'poad', 'config.toml'), 'project_id = "x"\n');
    writeFileSync(join(dir, 'poad', 'local.toml'), '[web]\nport = 41250\n\n[mail]\nport = 41251\n\n[logs]\ngelf_port = 41252\n');
    assert.deepEqual(fromPoadProject(app), { POAD_URL: 'http://localhost:41250', POAD_ANON_KEY: 'test-anon', POAD_MAIL_URL: 'http://localhost:41251', POAD_LOGS_GELF: 'udp://127.0.0.1:41252' });
    writeFileSync(join(dir, 'poad', 'config.toml'), '[web]\nport = 41260\n');
    assert.equal(fromPoadProject(app).POAD_URL, 'http://localhost:41260');
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});
