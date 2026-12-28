// Variables d'environnement du front, à la Next.js : écrit public/env.json,
// lu par l'application AU DÉMARRAGE (pas compilé dedans).
//
// Fichiers lus, du moins au plus prioritaire, puis l'environnement du processus
// par-dessus (une variable déjà dans l'environnement n'est jamais remplacée) :
//   .env  .env.<mode>  .env.local  .env.<mode>.local      (mode : development par défaut)
//
// Seules passent au navigateur les variables PUBLIC_* et celles du projet
// poad (POAD_URL, POAD_ANON_KEY, POAD_MAIL_URL, POAD_APP) : le reste ne quitte
// pas la machine. POAD_APP (nom d'application) vient de poad.app du package.json.
// Au démarrage, l'application y ajoute les variables publiques du projet poad
// pour POAD_APP (src/app/core/env.ts).
// Sans POAD_URL ni POAD_ANON_KEY, elles sont lues dans poad/local.toml,
// poad/config.toml et poad/secrets.toml (ce dossier ou un parent) : un projet poad local se branche tout seul.
//
// bun start réécrit env.json quand un fichier .env* change ; en production,
// docker/40-env-json.sh fait la même chose au démarrage du conteneur.
//
// node scripts/env.mjs [mode]   écrit public/env.json (affiche les noms seulement)
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

export const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');

// POAD_APP : nom d'application du front (variables publiques par application,
// /env/v1?app=<nom>) ; un nom, rien de secret
const POAD_KEYS = ['POAD_URL', 'POAD_ANON_KEY', 'POAD_MAIL_URL', 'POAD_APP'];
export const APP_RE = /^[a-z][a-z0-9-]{0,62}$/;

/** Variable qui peut aller au navigateur (même règle que docker/40-env-json.sh) */
export const isPublic = (key) => /^PUBLIC_[A-Za-z0-9_]+$/.test(key) || POAD_KEYS.includes(key);

/**
 * Nom d'application du front : POAD_APP, sinon poad.app du package.json (écrit
 * par poad create), sinon le nom du paquet (sans scope) ; '' si aucun n'est un
 * nom valide (valeurs communes seulement). Même règle que l'engine : a-z, 0-9, « - ».
 */
export function appName(dir = root, env = process.env) {
  if (APP_RE.test(env.POAD_APP ?? '')) return env.POAD_APP;
  let pkg = {};
  try {
    pkg = JSON.parse(readFileSync(join(dir, 'package.json'), 'utf8'));
  } catch {
    return '';
  }
  if (APP_RE.test(pkg.poad?.app ?? '')) return pkg.poad.app;
  const name = String(pkg.name ?? '')
    .replace(/^@[^/]+\//, '')
    .toLowerCase()
    .replace(/[^a-z0-9-]+/g, '-')
    .replace(/^[^a-z]+|-+$/g, '')
    .slice(0, 63);
  return APP_RE.test(name) ? name : '';
}

/** Lecture d'un fichier .env : KEY=valeur, guillemets, commentaires, « export » */
export function parseDotenv(text) {
  const out = {};
  for (const raw of text.split(/\r?\n/)) {
    const line = raw.trim();
    if (!line || line.startsWith('#')) continue;
    const m = /^(?:export\s+)?([A-Za-z_][A-Za-z0-9_]*)\s*=\s*(.*)$/.exec(line);
    if (!m) continue;
    let v = m[2];
    const quoted = /^(['"])([\s\S]*)\1$/.exec(v);
    if (quoted) v = quoted[1] === '"' ? quoted[2].replace(/\\n/g, '\n').replace(/\\"/g, '"') : quoted[2];
    else v = v.replace(/\s+#.*$/, '').trim();
    out[m[1]] = v;
  }
  return out;
}

/** Sections et clés d'un fichier TOML simple (pas de tableaux ni de multilignes) */
export function parseToml(file, conf = {}) {
  if (!existsSync(file)) return conf;
  let section = '';
  for (const raw of readFileSync(file, 'utf8').split(/\r?\n/)) {
    const line = raw.replace(/#.*$/, '').trim();
    const s = /^\[([^\]]+)\]$/.exec(line);
    if (s) {
      section = s[1].trim();
      continue;
    }
    const kv = /^([A-Za-z0-9_.-]+)\s*=\s*"?([^"]*)"?$/.exec(line);
    if (kv) (conf[section] ??= {})[kv[1]] = kv[2];
  }
  return conf;
}

/** Dossier du projet poad (poad/config.toml) : from ou un parent, sinon null */
export function findPoadProject(from = root) {
  for (let dir = from; ; dir = dirname(dir)) {
    if (existsSync(join(dir, 'poad', 'config.toml'))) return dir;
    if (dirname(dir) === dir) return null;
  }
}

/** poad/config.toml et poad/secrets.toml du projet poad local ({} sans projet) */
function poadConfig(from = root) {
  const dir = findPoadProject(from);
  if (!dir) return {};
  // Ports de cette machine : poad/local.toml (hors git) ; config.toml l'emporte s'il en fixe un
  const conf = parseToml(join(dir, 'poad', 'local.toml'));
  parseToml(join(dir, 'poad', 'config.toml'), conf);
  return parseToml(join(dir, 'poad', 'secrets.toml'), conf);
}

/**
 * URL, clé anon et boîte e-mail du projet poad local : ports dans poad/local.toml ou
 * poad/config.toml, clé dans poad/secrets.toml (CLI 2.12 et plus ; avant, dans config.toml)
 */
export function fromPoadProject(from = root) {
  const conf = poadConfig(from);
  const out = {};
  if (conf.web?.port) out.POAD_URL = `http://localhost:${conf.web.port}`;
  if (conf.auth?.anon) out.POAD_ANON_KEY = conf.auth.anon;
  // [mail] depuis l'engine 0.7.0 (Mailpit), [inbucket] avant
  const mail = conf.mail?.port ?? conf.inbucket?.port;
  if (mail) out.POAD_MAIL_URL = `http://localhost:${mail}`;
  return out;
}

/**
 * Port UDP du collecteur de journaux du projet poad local ([logs] gelf_port,
 * écrit par poad start) : bun start y envoie les lignes de ng serve et celles
 * du navigateur (scripts/logs.mjs). null sans projet ou sans collecteur.
 */
export function gelfPort(from = root, env = process.env) {
  const given = Number(env.POAD_GELF_PORT);
  if (given > 0) return given;
  const port = Number(poadConfig(from).logs?.gelf_port);
  return port > 0 ? port : null;
}

/** Fichiers .env* lus, du moins au plus prioritaire */
export const dotenvFiles = (mode = 'development') => ['.env', `.env.${mode}`, ...(mode === 'test' ? [] : ['.env.local']), `.env.${mode}.local`];

/** Variables des fichiers .env*, dans l'ordre (le dernier l'emporte) */
export function fromDotenvFiles(mode = 'development', dir = root) {
  let vars = {};
  for (const name of dotenvFiles(mode)) {
    const file = join(dir, name);
    if (existsSync(file)) vars = { ...vars, ...parseDotenv(readFileSync(file, 'utf8')) };
  }
  return vars;
}

/**
 * Variables qu'aura le navigateur (env.json) : projet poad local, nom
 * d'application, puis .env*, puis l'environnement du processus par-dessus.
 */
export function publicEnv(mode = 'development', env = process.env, dir = root) {
  const app = appName(dir, {});
  const vars = { ...fromPoadProject(dir), ...(app ? { POAD_APP: app } : {}), ...fromDotenvFiles(mode, dir), ...env };
  if (vars.POAD_APP !== undefined && !APP_RE.test(vars.POAD_APP)) delete vars.POAD_APP;
  return Object.fromEntries(
    Object.entries(vars)
      .filter(([k, v]) => isPublic(k) && v !== undefined && v !== '')
      .sort(([a], [b]) => a.localeCompare(b)),
  );
}

/** Écrit public/env.json ; rend les variables écrites */
export function writeEnvJson(mode = 'development', env = process.env, dir = root) {
  const vars = publicEnv(mode, env, dir);
  writeFileSync(join(dir, 'public', 'env.json'), JSON.stringify(vars, null, 2) + '\n');
  return vars;
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const mode = process.argv[2] || process.env.NODE_ENV || 'development';
  const env = writeEnvJson(mode);
  // Les noms seulement : la clé anon est publique, mais n'a rien à faire dans un journal
  console.log(`[env] public/env.json (${mode}) : ${Object.keys(env).join(', ') || 'aucune variable'}`);
  if (!env.POAD_URL || !env.POAD_ANON_KEY) {
    console.warn('[env] POAD_URL ou POAD_ANON_KEY manquant : `poad init` ici, ou renseignez-les dans .env.local');
  }
}
