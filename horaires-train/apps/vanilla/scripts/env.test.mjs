// node --test scripts/*.test.mjs : variables du front, journaux, routeur et contrat du modèle (poad create)
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createSocket } from 'node:dgram';
import { existsSync, mkdtempSync, mkdirSync, readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { appName, fromPoadProject, gelfPort, isPublic, parseDotenv, publicEnv, root } from './env.mjs';
import { browserEntry, gelfSender, mask, serverEntry } from './logs.mjs';

/** Projet poad factice : poad/config.toml, poad/secrets.toml (valeurs de test, pas de vrai secret) */
function fakeProject() {
  const dir = mkdtempSync(join(tmpdir(), 'starter-vanilla-'));
  mkdirSync(join(dir, 'poad'));
  writeFileSync(join(dir, 'poad', 'config.toml'), '[web]\nport = 41234 # gateway\n\n[mail]\nport = 41235\n\n[logs]\ngelf_port = 41236\n');
  writeFileSync(join(dir, 'poad', 'secrets.toml'), '[auth]\nanon = "test-anon"\n');
  const app = join(dir, 'app');
  mkdirSync(app);
  return { dir, app };
}

test('parseDotenv : guillemets, commentaires, export', () => {
  assert.deepEqual(parseDotenv('# c\nA=1\nexport B="x y"\nC=\'z\' \nD=v # fin\n'), { A: '1', B: 'x y', C: 'z', D: 'v' });
});

test('isPublic : PUBLIC_* et POAD_URL / ANON_KEY / MAIL_URL / APP seulement', () => {
  for (const k of ['PUBLIC_X', 'POAD_URL', 'POAD_ANON_KEY', 'POAD_MAIL_URL', 'POAD_APP']) assert.ok(isPublic(k), k);
  for (const k of ['POAD_SERVICE_KEY', 'DATABASE_URL', 'SECRET', 'PATH', 'VITE_X', 'PUBLIC_']) assert.ok(!isPublic(k), k);
});

test('fromPoadProject et gelfPort : lus dans un dossier parent', () => {
  const { dir, app } = fakeProject();
  try {
    assert.deepEqual(fromPoadProject(app), { POAD_URL: 'http://localhost:41234', POAD_ANON_KEY: 'test-anon', POAD_MAIL_URL: 'http://localhost:41235' });
    assert.equal(gelfPort(app, {}), 41236);
    assert.equal(gelfPort(app, { POAD_GELF_PORT: '5000' }), 5000);
    assert.equal(gelfPort(tmpdir(), {}), null);
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});

test('publicEnv : .env* et l’environnement l’emportent sur le projet poad, rien de privé', () => {
  const { dir, app } = fakeProject();
  try {
    writeFileSync(join(app, '.env.local'), 'POAD_URL=https://example.test\nDATABASE_URL=postgres://x\n');
    const pub = publicEnv('development', { POAD_ANON_KEY: 'from-env', OTHER: 'no', POAD_APP: 'Bad Name' }, app);
    assert.equal(pub.POAD_URL, 'https://example.test');
    assert.equal(pub.POAD_ANON_KEY, 'from-env');
    assert.equal(pub.OTHER, undefined);
    assert.equal(pub.DATABASE_URL, undefined);
    assert.equal(pub.POAD_APP, undefined, 'nom d’application invalide écarté');
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});

test('appName : POAD_APP, sinon poad.app, sinon le nom du paquet', () => {
  const { dir, app } = fakeProject();
  try {
    assert.equal(appName(app, {}), '');
    writeFileSync(join(app, 'package.json'), JSON.stringify({ name: '@acme/Site_Web' }));
    assert.equal(appName(app, {}), 'site-web');
    writeFileSync(join(app, 'package.json'), JSON.stringify({ name: 'x', poad: { app: 'admin' } }));
    assert.equal(appName(app, {}), 'admin');
    assert.equal(appName(app, { POAD_APP: 'shop' }), 'shop');
    assert.equal(publicEnv('development', {}, app).POAD_APP, 'admin');
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});

test('mask : jetons, paramètres sensibles et en-têtes Bearer masqués', () => {
  const jwt = ['eyJhbGciOiJIUzI1NiJ9', 'eyJzdWIiOiIxMjM0NTYifQ', 'c2lnbmF0dXJlLXRlc3Q'].join('.');
  assert.equal(mask(`token ${jwt} here`), 'token [jwt] here');
  assert.equal(mask('/cb?access_token=abc&x=1&code=123456'), '/cb?access_token=[masked]&x=1&code=[masked]');
  assert.equal(mask('Authorization: Bearer abc.def'), 'Authorization: Bearer [masked]');
});

test('browserEntry : niveau, service imposé, attributs choisis, chemin sans query string', () => {
  const e = browserEntry(
    { ts: '2026-11-26T10:00:00Z', level: 'error', service: 'auth', msg: 'boom\nline', attrs: { path: '/app?token=x', user_id: 'u1', password: 'p', other: 'drop' } },
    'web',
  );
  assert.equal(e.service, 'web');
  assert.equal(e.level, 'error');
  assert.equal(e.msg, 'boom line');
  assert.equal(e.path, '/app');
  assert.equal(e.user_id, 'u1');
  assert.equal(e.source, 'browser');
  assert.equal(e.password, undefined);
  assert.equal(e.other, undefined);
  assert.equal(browserEntry({ level: 'nope', msg: 'x' }, 'web').level, 'info');
  assert.equal(browserEntry({ msg: '  ' }, 'web'), null);
  assert.equal(browserEntry('x', 'web'), null);
  assert.ok(browserEntry({ msg: 'a'.repeat(5000) }, 'web').msg.length <= 2001);
});

test('serverEntry : couleurs du terminal retirées', () => {
  assert.equal(serverEntry('\u001b[32m  ready \u001b[39m in 120 ms', 'web').msg, 'ready in 120 ms');
  assert.equal(serverEntry('   ', 'web'), null);
});

test('gelfSender : un message GELF dont short_message est la ligne au format commun', async () => {
  const server = createSocket('udp4');
  await new Promise((ok) => server.bind(0, '127.0.0.1', ok));
  const got = new Promise((ok) => server.once('message', (m) => ok(JSON.parse(String(m)))));
  const sender = gelfSender(server.address().port, { container: 'web' });
  sender.send({ ts: new Date().toISOString(), level: 'warn', service: 'web', msg: 'hello' });
  const gelf = await got;
  sender.close();
  server.close();
  assert.equal(gelf.version, '1.1');
  assert.equal(gelf.level, 4);
  assert.equal(gelf._container_name, 'web');
  assert.deepEqual(JSON.parse(gelf.short_message).msg, 'hello');
  assert.equal(gelfSender(null).enabled, false);
});

const pkg = JSON.parse(readFileSync(join(root, 'package.json'), 'utf8'));

// Seulement dans le dépôt du modèle : une application créée par poad create n'a plus poad.template
test('contrat du modèle : poad.template, fichiers publiés, gitignore', { skip: !pkg.poad?.template && 'application créée depuis le modèle' }, () => {
  assert.equal(pkg.poad.template.framework, 'vanilla');
  assert.equal(pkg.poad.template.appEnv, true);
  assert.ok(Number(pkg.poad.port) > 0 && pkg.poad.port === pkg.poad.template.port);
  assert.ok(pkg.scripts.start, 'bun start');
  for (const f of pkg.files.filter((f) => !f.startsWith('!'))) assert.ok(existsSync(join(root, f)), `${f} publié mais absent`);
  assert.ok(pkg.files.includes('gitignore') && pkg.files.includes('!public/env.json'));
  assert.equal(readFileSync(join(root, 'gitignore'), 'utf8'), readFileSync(join(root, '.gitignore'), 'utf8'));
  // Pas de dépendance tierce au cœur : Vite seul, en outil de développement
  assert.deepEqual(Object.keys(pkg.dependencies).sort(), ['@poadio/client-js', '@poadio/data', '@poadio/ui-core', '@poadio/ui-elements']);
  assert.match(pkg.devDependencies.vite, /^\d+\.\d+\.\d+$/, 'vite épinglé');
});

test('jamais de <select> natif dans l’application', () => {
  const walk = (dir) =>
    readdirSync(dir, { withFileTypes: true }).flatMap((n) => {
      const p = join(dir, n.name);
      return n.isDirectory() ? walk(p) : [p];
    });
  for (const file of walk(join(root, 'src')).concat(join(root, 'index.html'))) {
    assert.ok(!/<select[\s>]|h\(\s*'select'/.test(readFileSync(file, 'utf8')), file);
  }
});

test('ports de la machine dans poad/local.toml ; config.toml l’emporte', () => {
  const { dir, app } = fakeProject();
  try {
    writeFileSync(join(dir, 'poad', 'config.toml'), 'project_id = "x"\n');
    writeFileSync(join(dir, 'poad', 'local.toml'), '[web]\nport = 41250\n\n[mail]\nport = 41251\n\n[logs]\ngelf_port = 41252\n');
    assert.deepEqual(fromPoadProject(app), { POAD_URL: 'http://localhost:41250', POAD_ANON_KEY: 'test-anon', POAD_MAIL_URL: 'http://localhost:41251' });
    assert.equal(gelfPort(app, {}), 41252);
    writeFileSync(join(dir, 'poad', 'config.toml'), '[web]\nport = 41260\n');
    assert.equal(fromPoadProject(app).POAD_URL, 'http://localhost:41260');
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});
