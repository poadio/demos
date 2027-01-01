// bun start : tout ce qu'il faut pour travailler, y compris juste après un
// git clone sur un poste où rien n'est installé :
//   1. les dépendances, si node_modules manque ;
//   2. le projet poad local (poad/config.toml ici ou dans un dossier parent),
//      s'il ne tourne pas : « poad start » crée les secrets de ce poste, la
//      base, applique les migrations et le seed, remplace les ports déjà pris
//      et lance les services du projet (Keycloak, Valkey…) ;
//   3. vite sur un port libre (poad.port du package.json, sinon 5300) : il sert
//      /env.json (variables publiques, relues à chaque requête) et envoie ses
//      journaux et ceux du navigateur au puits de logs du projet (vite.config.ts).
// Le projet poad et les dépendances peuvent être dans un dossier parent
// (apps/<nom> d'un projet à plusieurs fronts).
// Les arguments sont passés à vite : bun start --port 5400 (port fixe)
import { spawn, spawnSync } from 'node:child_process';
import { existsSync, readFileSync } from 'node:fs';
import { connect, createServer } from 'node:net';
import { dirname, join } from 'node:path';

const windows = process.platform === 'win32';
const { root, findPoadProject, publicEnv, appName } = await import('./env.mjs');
// node_modules du front, ou d'un dossier parent : dans un projet à plusieurs
// fronts (apps/<nom>, bun workspaces), les dépendances sont à la racine
const findBin = (name) => {
  for (let dir = root; ; dir = dirname(dir)) {
    const bin = join(dir, 'node_modules', '.bin', windows ? `${name}.cmd` : name);
    if (existsSync(bin)) return bin;
    if (dirname(dir) === dir) return null;
  }
};
let viteBin = findBin('vite');

// 1. Dépendances : bun s'il est là, sinon npm
if (!viteBin) {
  console.log('Dependencies are missing: installing them.');
  const tried = ['bun', 'npm'].some((cmd) => {
    const r = spawnSync(cmd, ['install'], { cwd: root, stdio: 'inherit', shell: windows });
    return !r.error && r.status === 0;
  });
  viteBin = findBin('vite');
  if (!tried || !viteBin) {
    console.error('Dependencies could not be installed: run "bun install" (or "npm install"), then "bun start" again.');
    process.exit(1);
  }
}

// 2. Projet poad local : démarré s'il ne tourne pas (sans effet sinon) ;
//    POAD_SKIP_START : déjà fait par le bun start de la racine du projet
const project = process.env.POAD_URL || process.env.POAD_SKIP_START ? null : findPoadProject(root);
if (project) {
  const r = spawnSync('poad', ['start', '--quiet'], { cwd: project, stdio: 'inherit', shell: windows });
  if (r.error && r.error.code === 'ENOENT') console.warn('The poad CLI is not installed: the local backend was not started (npm install -g poad, then "poad start").');
  else if (r.error || r.status) console.warn('The local poad project did not start: the application will not reach its backend ("poad start" to see why).');
}

// 3. Variables : les noms seulement (la clé anon est publique, mais n'a rien à faire dans un journal)
const env = publicEnv('development');
console.log(`[env] /env.json: ${Object.keys(env).join(', ') || 'no variable'} (application "${appName(root) || 'web'}")`);
if (!env.POAD_URL || !env.POAD_ANON_KEY) console.warn('[env] POAD_URL or POAD_ANON_KEY missing: "poad init" here, or set them in .env.local');

/** Premier port libre à partir de start */
// Rien n'y répond (IPv4 ni IPv6 : un serveur sur [::1] seul n'empêche pas
// d'écouter sur 127.0.0.1, mais localhost peut y mener) et on peut y écouter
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
async function freePort(start) {
  for (let port = start; port < start + 100; port++) if (await free(port)) return port;
  return start;
}

const args = process.argv.slice(2);
if (!args.some((a) => a === '--port' || a.startsWith('--port='))) {
  const pkg = JSON.parse(readFileSync(join(root, 'package.json'), 'utf8'));
  const port = await freePort(Number(process.env.PORT) || Number(pkg.poad?.port) || 5300);
  args.push('--port', String(port));
}

const vite = spawn(viteBin, ['--host', 'localhost', ...args], { cwd: root, stdio: 'inherit', shell: windows });
const stop = () => vite.kill();
process.on('SIGINT', stop);
process.on('SIGTERM', stop);
vite.on('exit', (code) => process.exit(code ?? 0));
