// bun start (à la racine du projet) : les dépendances si elles manquent, le backend poad une fois, puis le serveur
// de développement de chaque front, en parallèle, chacun sur son port.
//
//   bun start            poad, puis tous les fronts (workspaces du package.json, apps/*)
//   bun start web admin  poad, puis ces fronts-là seulement (bun run start:web : un seul)
//
// Chaque ligne est préfixée du nom du front ([web], [admin]). Ctrl+C arrête
// tous les fronts ; le backend continue (poad stop pour l'arrêter).
//
// Écrit par poad create ; sans dépendance (modules de Node seulement), à
// modifier librement.
import { spawn, spawnSync } from 'node:child_process';
import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs';
import { connect, createServer } from 'node:net';
import { basename, dirname, join, relative, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const windows = process.platform === 'win32';
const readJson = (file) => {
  try {
    return JSON.parse(readFileSync(file, 'utf8'));
  } catch {
    return null;
  }
};

const APP_RE = /^[a-z][a-z0-9-]{0,62}$/;
const rootPkg = readJson(join(root, 'package.json')) || {};

/** Fronts du projet : dossiers des workspaces (« apps/* » ou chemin exact), sinon apps/* */
function apps() {
  const patterns = Array.isArray(rootPkg.workspaces) ? rootPkg.workspaces : rootPkg.workspaces?.packages || ['apps/*'];
  const dirs = [];
  for (const raw of patterns) {
    const p = String(raw).replace(/\/+$/, '');
    if (p.startsWith('!')) continue;
    if (p.endsWith('/*')) {
      const base = join(root, p.slice(0, -2));
      if (!existsSync(base)) continue;
      for (const n of readdirSync(base).sort()) if (statSync(join(base, n)).isDirectory()) dirs.push(join(base, n));
    } else if (!p.includes('*')) dirs.push(join(root, p));
  }
  return [...new Set(dirs)]
    .map((dir) => ({ dir, pkg: readJson(join(dir, 'package.json')) }))
    .filter((a) => a.pkg?.scripts?.start)
    .map(({ dir, pkg }) => ({ dir, pkg, name: APP_RE.test(pkg.poad?.app ?? '') ? pkg.poad.app : basename(dir), port: portOf(dir, pkg) }));
}

/** Port de développement : poad.port, sinon celui d'angular.json */
function portOf(dir, pkg) {
  if (Number(pkg.poad?.port)) return Number(pkg.poad.port);
  const ng = readJson(join(dir, 'angular.json'));
  for (const p of Object.values(ng?.projects || {})) if (Number(p?.architect?.serve?.options?.port)) return Number(p.architect.serve.options.port);
  return null;
}

// Port libre : rien n'y répond (IPv4 ni IPv6 : un serveur sur [::1] seul
// n'empêche pas d'écouter sur 127.0.0.1, mais localhost peut y mener) et on
// peut y écouter
const answers = (port, host) =>
  new Promise((ok) => {
    const c = connect({ port, host });
    c.setTimeout(500, () => c.destroy() && ok(false));
    c.once('connect', () => c.destroy() && ok(true));
    c.once('error', () => ok(false));
  });
const bindable = (port) =>
  new Promise((ok) => {
    const s = createServer().once('error', () => ok(false)).once('listening', () => s.close(() => ok(true)));
    s.listen(port, '127.0.0.1');
  });
const free = async (port) => !(await answers(port, '127.0.0.1')) && !(await answers(port, '::1')) && (await bindable(port));

/** Gestionnaire de paquets du projet : packageManager, sinon le fichier de verrouillage, sinon bun s'il est là */
function packageManager() {
  const declared = /^(bun|npm|pnpm|yarn)@/.exec(rootPkg.packageManager || '');
  if (declared) return declared[1];
  if (existsSync(join(root, 'bun.lock')) || existsSync(join(root, 'bun.lockb'))) return 'bun';
  if (existsSync(join(root, 'pnpm-lock.yaml'))) return 'pnpm';
  if (existsSync(join(root, 'yarn.lock'))) return 'yarn';
  if (existsSync(join(root, 'package-lock.json'))) return 'npm';
  const bun = spawnSync('bun', ['--version'], { shell: windows });
  return !bun.error && bun.status === 0 ? 'bun' : 'npm';
}

const all = apps();
const wanted = process.argv.slice(2).filter((a) => !a.startsWith('-'));
const unknown = wanted.filter((w) => !all.some((a) => a.name === w || relative(root, a.dir) === w));
if (unknown.length) {
  console.error(`Unknown front-end: ${unknown.join(', ')}. Known: ${all.map((a) => a.name).join(', ') || 'none'}.`);
  process.exit(1);
}
const chosen = wanted.length ? all.filter((a) => wanted.includes(a.name) || wanted.includes(relative(root, a.dir))) : all;
if (!chosen.length) {
  console.error('No front-end here: poad create <name> --template next|angular adds one (apps/<name>).');
  process.exit(1);
}

// 1. Les dépendances, une seule fois pour tout le projet (premier démarrage après un git clone ou poad init --from) :
//    chaque front les installe s'il est lancé seul, mais ensemble ils écriraient en même temps dans le même node_modules
const pm = packageManager();
const installed = (dir, name) => {
  for (let d = dir; ; d = dirname(d)) {
    if (existsSync(join(d, 'node_modules', name, 'package.json'))) return true;
    if (d === root || dirname(d) === d) return false;
  }
};
if (chosen.some((a) => Object.keys({ ...a.pkg.dependencies, ...a.pkg.devDependencies }).some((name) => !installed(a.dir, name)))) {
  console.log(`Dependencies are missing: ${pm} install (once for the whole project).`);
  const r = spawnSync(pm, ['install'], { cwd: root, stdio: 'inherit', shell: windows });
  // status null : installation tuée par un signal (mémoire…), pas réussie
  if (r.error || r.status !== 0) {
    console.error(r.error?.code === 'ENOENT' ? `${pm} is not installed${pm === 'bun' ? ' (https://bun.sh)' : ''}: install it, then run "bun start" again.` : `Dependencies could not be installed: run "${pm} install" to see why.`);
    process.exit(1);
  }
}

// 2. Le backend, une seule fois (sans effet s'il tourne déjà)
if (!process.env.POAD_URL && existsSync(join(root, 'poad', 'config.toml'))) {
  const r = spawnSync('poad', ['start', '--quiet'], { cwd: root, stdio: 'inherit', shell: windows });
  if (r.error && r.error.code === 'ENOENT') console.warn('The poad CLI is not installed: the local backend was not started (npm install -g poad, then "poad start").');
  else if (r.error || r.status) console.warn('The local poad project did not start: the front-ends will not reach their backend ("poad start" to see why).');
}

// 3. Un port libre et distinct par front, à partir du sien
const taken = new Set();
for (const app of chosen) {
  if (!app.port) continue;
  let port = app.port;
  while (taken.has(port) || !(await free(port))) port++;
  taken.add(port);
  app.port = port;
}

// 4. Les fronts, en parallèle, sortie préfixée
const colors = [36, 35, 33, 32, 34, 31];
const width = Math.max(...chosen.map((a) => a.name.length));
const tty = process.stdout.isTTY;
const children = [];

for (const [i, app] of chosen.entries()) {
  const label = `[${app.name}]`.padEnd(width + 2);
  const prefix = tty ? `\x1b[${colors[i % colors.length]}m${label}\x1b[0m ` : `${label} `;
  const extra = app.port ? ['--port', String(app.port)] : [];
  const args = pm === 'npm' || pm === 'bun' ? ['run', 'start', ...(extra.length ? ['--', ...extra] : [])] : ['run', 'start', ...extra];
  console.log(`${prefix}${pm} ${args.join(' ')}${app.port ? `   http://localhost:${app.port}` : ''}`);
  const child = spawn(pm, args, {
    cwd: app.dir,
    // Groupe de processus à lui : Ctrl+C arrête le front et ce qu'il a lancé
    detached: !windows,
    shell: windows,
    stdio: ['ignore', 'pipe', 'pipe'],
    env: { ...process.env, POAD_APP: app.name, POAD_SKIP_START: '1', ...(tty ? { FORCE_COLOR: '1' } : {}) },
  });
  for (const stream of [child.stdout, child.stderr]) {
    let rest = '';
    stream.on('data', (chunk) => {
      const lines = (rest + chunk).split(/\r?\n/);
      rest = lines.pop();
      for (const line of lines) (stream === child.stderr ? process.stderr : process.stdout).write(`${prefix}${line}\n`);
    });
    stream.on('end', () => rest && process.stdout.write(`${prefix}${rest}\n`));
  }
  child.on('exit', (code, signal) => {
    console.log(`${prefix}stopped${signal ? ` (${signal})` : code ? ` (exit ${code})` : ''}`);
    children.splice(children.indexOf(child), 1);
    if (!children.length) process.exit(stopping ? 0 : code ?? 0);
  });
  children.push(child);
}

let stopping = false;
const stop = (signal) => {
  const hard = stopping;
  stopping = true;
  for (const child of children) {
    try {
      if (windows) child.kill();
      else process.kill(-child.pid, hard ? 'SIGKILL' : signal);
    } catch {
      /* déjà arrêté */
    }
  }
  if (!hard) console.log('Stopping the front-ends (again to force). The poad backend keeps running: poad stop.');
};
process.on('SIGINT', () => stop('SIGINT'));
process.on('SIGTERM', () => stop('SIGTERM'));
