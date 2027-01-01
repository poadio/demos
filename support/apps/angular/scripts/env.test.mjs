// node --test scripts/*.test.mjs : variables du front, journaux et contrat du modèle (poad create)
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createSocket } from 'node:dgram';
import { existsSync, mkdtempSync, mkdirSync, readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { appName, fromDotenvFiles, fromPoadProject, gelfPort, isPublic, parseDotenv, publicEnv, root, writeEnvJson } from './env.mjs';
import { browserEntry, gelfSender, logReceiver, mask, serverEntry } from './logs.mjs';

/** Projet poad factice : poad/config.toml, poad/secrets.toml (valeurs de test, pas de vrai secret) */
function fakeProject() {
  const dir = mkdtempSync(join(tmpdir(), 'starter-angular-'));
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

test('.env, .env.development, .env.local, .env.development.local : le dernier l’emporte, l’environnement jamais remplacé', () => {
  const { dir, app } = fakeProject();
  try {
    writeFileSync(join(app, '.env'), 'PUBLIC_A=env\nPUBLIC_B=env\nPUBLIC_C=env\nPUBLIC_D=env\nPUBLIC_E=env\n');
    writeFileSync(join(app, '.env.development'), 'PUBLIC_B=dev\nPUBLIC_C=dev\nPUBLIC_D=dev\n');
    writeFileSync(join(app, '.env.local'), 'PUBLIC_C=local\nPUBLIC_D=local\n');
    writeFileSync(join(app, '.env.development.local'), 'PUBLIC_D=devlocal\n');
    writeFileSync(join(app, '.env.production'), 'PUBLIC_A=prod\n');
    assert.deepEqual(fromDotenvFiles('development', app), { PUBLIC_A: 'env', PUBLIC_B: 'dev', PUBLIC_C: 'local', PUBLIC_D: 'devlocal', PUBLIC_E: 'env' });
    const pub = publicEnv('development', { PUBLIC_E: 'shell' }, app);
    assert.equal(pub.PUBLIC_D, 'devlocal');
    assert.equal(pub.PUBLIC_E, 'shell', 'l’environnement du processus l’emporte');
    mkdirSync(join(app, 'public'));
    const written = writeEnvJson('development', {}, app);
    assert.deepEqual(JSON.parse(readFileSync(join(app, 'public', 'env.json'), 'utf8')), written);
    assert.equal(written.POAD_ANON_KEY, 'test-anon');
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

test('serverEntry : couleurs du terminal retirées, source ng', () => {
  const e = serverEntry('\u001b[32m  Local: \u001b[39m http://localhost:4300/', 'web');
  assert.equal(e.msg, 'Local: http://localhost:4300/');
  assert.equal(e.source, 'ng');
  assert.equal(serverEntry('   ', 'web'), null);
});

test('logReceiver : POST /__poad/logs nettoyé, service imposé, 204 ; le reste refusé', async () => {
  const got = [];
  const r = await logReceiver('web', (e) => got.push(e));
  try {
    const base = `http://127.0.0.1:${r.port}`;
    const res = await fetch(`${base}/__poad/logs`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify([{ level: 'error', service: 'x', msg: 'boom', attrs: { path: '/reset?token=abc', password: 'p' } }, { msg: ' ' }]),
    });
    assert.equal(res.status, 204);
    await new Promise((ok) => setTimeout(ok, 50));
    assert.equal(got.filter(Boolean).length, 1);
    const e = got.find(Boolean);
    assert.equal(e.service, 'web');
    assert.equal(e.path, '/reset');
    assert.equal(e.password, undefined);
    assert.equal((await fetch(`${base}/__poad/logs`)).status, 405);
    assert.equal((await fetch(`${base}/other`, { method: 'POST', body: '{}' })).status, 404);
  } finally {
    r.close();
  }
});

test('gelfSender : un message GELF dont short_message est la ligne au format commun', async () => {
  const server = createSocket('udp4');
  await new Promise((ok) => server.bind(0, '127.0.0.1', () => ok(undefined)));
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
  assert.equal(pkg.poad.template.framework, 'angular');
  assert.equal(pkg.poad.template.appEnv, true);
  assert.ok(Number(pkg.poad.template.port) > 0);
  assert.ok(pkg.scripts.start && pkg.scripts.build && pkg.scripts.test, 'bun start, build, test');
  for (const f of pkg.files.filter((f) => !f.startsWith('!'))) assert.ok(existsSync(join(root, f)), `${f} publié mais absent`);
  assert.ok(pkg.files.includes('gitignore') && pkg.files.includes('!public/env.json'));
  assert.equal(readFileSync(join(root, 'gitignore'), 'utf8'), readFileSync(join(root, '.gitignore'), 'utf8'), 'npm ne publie jamais .gitignore');
  for (const line of ['/public/env.json', '/public/poad.json', '/src/app/app.routes.gen.ts', '/dev/keycloak']) {
    assert.ok(pkg.poad.template.gitignore.includes(line), `${line} dans poad.template.gitignore`);
  }
  // Types de Node déclarés : la vérification des scripts en a besoin, en CI comme sur un poste
  assert.ok(pkg.devDependencies['@types/node'], '@types/node déclaré');
  for (const f of ['docker/nginx.conf', 'docker/logs.js', 'docker/40-env-json.sh']) assert.ok(existsSync(join(root, f)), f);
});

test('jamais de <select> natif dans l’application', () => {
  const walk = (dir) =>
    readdirSync(dir, { withFileTypes: true }).flatMap((n) => {
      const p = join(dir, n.name);
      return n.isDirectory() ? walk(p) : [p];
    });
  for (const file of walk(join(root, 'src'))) {
    assert.ok(!/<select[\s>]|createElement\(\s*'select'/.test(readFileSync(file, 'utf8')), file);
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
