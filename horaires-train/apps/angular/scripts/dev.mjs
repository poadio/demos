// bun start : tout ce qu'il faut pour travailler, y compris juste après un
// git clone sur un poste où rien n'est installé :
//   1. les dépendances, si node_modules manque ;
//   2. le projet poad local (poad/config.toml ici ou dans un dossier parent),
//      s'il ne tourne pas : « poad start » crée les secrets de ce poste, la
//      base, applique les migrations et le seed, remplace les ports déjà pris
//      et lance les services du projet (Keycloak, Valkey…) ;
//   3. les variables d'environnement (public/env.json, réécrit quand un .env*
//      change), les routes générées, puis ng serve, avec le générateur de
//      routes en surveillance à côté ;
//   4. les journaux : les lignes de ng serve et celles du navigateur (POST
//      /__poad/logs, passé par le proxy de ng serve) vont au puits de logs du
//      projet poad (poad logs <app>), en plus du terminal.
// Le projet poad et les dépendances peuvent être dans un dossier parent
// (apps/<nom> d'un projet à plusieurs fronts).
// Les arguments sont passés à ng serve : bun start --port 4300
import { spawn, spawnSync } from 'node:child_process';
import { existsSync, mkdtempSync, readFileSync, rmSync, watch, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join, resolve } from 'node:path';
import { createInterface } from 'node:readline';

const windows = process.platform === 'win32';
const node = process.execPath;
const { root, findPoadProject, writeEnvJson, dotenvFiles, appName, gelfPort } = await import('./env.mjs');
const { gelfSender, logReceiver, serverEntry } = await import('./logs.mjs');

// node_modules du front, ou d'un dossier parent : dans un projet à plusieurs
// fronts (apps/<nom>, bun workspaces), les dépendances sont à la racine
const findBin = (name) => {
  for (let dir = root; ; dir = dirname(dir)) {
    const bin = join(dir, 'node_modules', '.bin', windows ? `${name}.cmd` : name);
    if (existsSync(bin)) return bin;
    if (dirname(dir) === dir) return null;
  }
};
let ngBin = findBin('ng');

// 1. Dépendances : bun s'il est là, sinon npm
if (!ngBin) {
  console.log('Dependencies are missing: installing them.');
  const tried = ['bun', 'npm'].some((cmd) => {
    const r = spawnSync(cmd, ['install'], { cwd: root, stdio: 'inherit', shell: windows });
    return !r.error && r.status === 0;
  });
  ngBin = findBin('ng');
  if (!tried || !ngBin) {
    console.error('Dependencies could not be installed: run "bun install" (or "npm install"), then "bun start" again.');
    process.exit(1);
  }
}

// 2. Projet poad local : démarré s'il ne tourne pas (sans effet sinon) ;
//    POAD_SKIP_START : déjà fait par le bun start de la racine du projet
const project = process.env.POAD_URL || process.env.POAD_SKIP_START ? null : findPoadProject(root);
if (project) {
  const r = spawnSync('poad', ['start', '--quiet'], { cwd: project, stdio: 'inherit', shell: windows });
  if (r.error && /** @type {NodeJS.ErrnoException} */ (r.error).code === 'ENOENT') console.warn('The poad CLI is not installed: the local backend was not started (npm install -g poad, then "poad start").');
  else if (r.error || r.status) console.warn('The local poad project did not start: the application will not reach its backend ("poad start" to see why).');
}

// 3. Variables : .env, .env.development, .env.local, .env.development.local,
//    l'environnement par-dessus ; les noms seulement à l'écran (la clé anon est
//    publique, mais n'a rien à faire dans un journal)
const service = appName(root) || 'web';
const writeEnv = () => {
  try {
    const env = writeEnvJson('development');
    console.log(`[env] public/env.json: ${Object.keys(env).join(', ') || 'no variable'} (application "${service}")`);
    if (!env.POAD_URL || !env.POAD_ANON_KEY) console.warn('[env] POAD_URL or POAD_ANON_KEY missing: "poad init" here, or set them in .env.local');
  } catch (e) {
    console.error(`[env] public/env.json not written: ${e.message}`);
  }
};
writeEnv();
// Un .env* modifié : env.json réécrit (l'application le relit au rechargement de la page)
const envNames = new Set(dotenvFiles('development'));
let envTimer = null;
const envWatcher = watch(root, (_event, name) => {
  if (!name || !envNames.has(String(name))) return;
  clearTimeout(envTimer);
  envTimer = setTimeout(writeEnv, 200);
});

// 4. Journaux vers le puits de logs du projet poad (rien sans projet local ni collecteur)
const sink = gelfSender(gelfPort(root), { container: service });
const args = process.argv.slice(2);
let proxyDir = null;
{
  // Toujours en place (sans collecteur, les lignes sont ignorées) : le navigateur n'a jamais de 404
  const receiver = await logReceiver(service, (entry) => sink.send(entry));
  const route = { '/__poad/logs': { target: `http://127.0.0.1:${receiver.port}`, secure: false } };
  // Proxy de ng serve : celui du projet (angular.json, en JSON) complété, sauf s'il est donné en argument
  if (!args.some((a) => a === '--proxy-config' || a.startsWith('--proxy-config='))) {
    let own = {};
    try {
      const ng = JSON.parse(readFileSync(join(root, 'angular.json'), 'utf8'));
      const file = Object.values(ng.projects ?? {})[0]?.architect?.serve?.options?.proxyConfig;
      if (file) own = file.endsWith('.json') ? JSON.parse(readFileSync(resolve(root, file), 'utf8')) : null;
    } catch {
      own = {};
    }
    if (own && !Array.isArray(own)) {
      proxyDir = mkdtempSync(join(tmpdir(), 'poad-ng-'));
      const file = join(proxyDir, 'proxy.json');
      writeFileSync(file, JSON.stringify({ ...own, ...route }, null, 2));
      args.push('--proxy-config', file);
    } else console.warn('[logs] proxyConfig of angular.json is not a JSON object: browser lines stay in the browser (add /__poad/logs to it)');
  }
  if (sink.enabled) console.log(`[logs] ng serve and browser lines go to the poad log sink: poad logs ${service}`);
}

/** Sortie d'un processus : au terminal telle quelle, et ligne par ligne au puits */
const forward = (stream, out, level) => {
  stream.on('data', (chunk) => out.write(chunk));
  if (!sink.enabled) return;
  createInterface({ input: stream }).on('line', (line) => {
    const lvl = level === 'error' ? (/\b(error|failed)\b/i.test(line) ? 'error' : 'warn') : /\berror\b/i.test(line) ? 'error' : /\bwarn(ing)?\b/i.test(line) ? 'warn' : 'info';
    sink.send(serverEntry(line, service, lvl));
  });
};

const routes = spawn(node, [join(root, 'scripts', 'routes.mjs'), '--watch'], { cwd: root, stdio: 'inherit' });
const ng = spawn(ngBin, ['serve', ...args], {
  cwd: root,
  stdio: ['inherit', 'pipe', 'pipe'],
  shell: windows,
  // Couleurs gardées au terminal malgré le tube (retirées dans le puits)
  env: { FORCE_COLOR: '1', ...process.env },
});
forward(ng.stdout, process.stdout, 'info');
forward(ng.stderr, process.stderr, 'error');

const cleanup = () => {
  envWatcher.close();
  if (proxyDir) rmSync(proxyDir, { recursive: true, force: true });
};
const stop = () => {
  routes.kill();
  ng.kill();
};
process.on('SIGINT', stop);
process.on('SIGTERM', stop);
ng.on('exit', (code) => {
  routes.kill();
  cleanup();
  sink.close();
  process.exit(code ?? 0);
});
