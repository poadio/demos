// Variables d'environnement du front, lues par bun start.
//
// Du moins au plus prioritaire, puis l'environnement du processus (comme Next.js) :
//   .env  .env.<mode>  .env.local  .env.<mode>.local      (mode : development, production)
// nuxt dev ne lit lui-même que .env : scripts/dev.mjs lui passe les autres.
//
// Ce module ajoute le branchement automatique sur le projet poad local : sans
// POAD_URL ni POAD_ANON_KEY (ni dans les fichiers .env*, ni dans
// l'environnement), elles sont lues dans poad/local.toml, poad/config.toml et poad/secrets.toml
// (ce dossier ou un parent). scripts/dev.mjs les passe alors à nuxt dev.
//
// Les valeurs ne sont JAMAIS compilées dans le code : le serveur Nuxt les
// lit à chaque requête (app/core/env.server.ts) et n'envoie au navigateur que
// les variables PUBLIC_* et POAD_URL, POAD_ANON_KEY, POAD_MAIL_URL,
// POAD_APP ; il y ajoute les variables publiques du projet poad pour cette
// application (/env/v1?app=<POAD_APP>), que les valeurs locales remplacent.
//
// node scripts/env.mjs [mode]   affiche les variables que verra le navigateur (noms seulement)
import { existsSync, readFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

export const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');

// POAD_APP : nom d'application du front (variables publiques par application,
// /env/v1?app=<nom>) ; un nom, rien de secret
const POAD_KEYS = ['POAD_URL', 'POAD_ANON_KEY', 'POAD_MAIL_URL', 'POAD_APP'];
const APP_RE = /^[a-z][a-z0-9-]{0,62}$/;

/**
 * Nom d'application du front : POAD_APP, sinon poad.app du package.json, sinon
 * le nom du paquet (sans scope) ; '' si aucun n'est un nom valide (valeurs
 * communes seulement). Même règle que l'engine : a-z, 0-9, « - ».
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

/** Même règle que app/core/env.server.ts */
export const isPublic = (key) => key.startsWith('PUBLIC_') || POAD_KEYS.includes(key);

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

/**
 * URL, clé anon et boîte e-mail du projet poad local : ports dans poad/local.toml ou
 * poad/config.toml, clé dans poad/secrets.toml (CLI 2.12 et plus ; avant, dans config.toml)
 */
export function fromPoadProject(from = root) {
  const dir = findPoadProject(from);
  if (!dir) return {};
  // Ports de cette machine : poad/local.toml (hors git) ; config.toml l'emporte s'il en fixe un
  const conf = parseToml(join(dir, 'poad', 'local.toml'));
  parseToml(join(dir, 'poad', 'config.toml'), conf);
  parseToml(join(dir, 'poad', 'secrets.toml'), conf);
  const out = {};
  if (conf.web?.port) out.POAD_URL = `http://localhost:${conf.web.port}`;
  if (conf.auth?.anon) out.POAD_ANON_KEY = conf.auth.anon;
  // [mail] depuis l'engine 0.7.0 (Mailpit), [inbucket] avant
  const mail = conf.mail?.port ?? conf.inbucket?.port;
  if (mail) out.POAD_MAIL_URL = `http://localhost:${mail}`;
  // Collecteur du puits de logs (GELF en UDP) : les journaux du serveur du
  // front y vont aussi (server/utils/log.ts) ; jamais transmis au navigateur
  if (conf.logs?.gelf_port) out.POAD_LOGS_GELF = `udp://127.0.0.1:${conf.logs.gelf_port}`;
  return out;
}

/** Variables des fichiers .env*, dans l'ordre de Nuxt */
export function fromDotenvFiles(mode = 'development', dir = root) {
  let vars = {};
  const files = ['.env', `.env.${mode}`, ...(mode === 'test' ? [] : ['.env.local']), `.env.${mode}.local`];
  for (const name of files) {
    const file = join(dir, name);
    if (existsSync(file)) vars = { ...vars, ...parseDotenv(readFileSync(file, 'utf8')) };
  }
  return vars;
}

/**
 * Variables du projet poad local à AJOUTER à l'environnement de nuxt dev :
 * seulement celles que ni les fichiers .env*, ni l'environnement ne donnent
 * (une variable déjà présente dans le processus n'est jamais remplacée).
 */
export function poadDefaults(mode = 'development', env = process.env, dir = root) {
  const given = { ...fromDotenvFiles(mode, dir), ...env };
  const out = {};
  const app = appName(dir, {});
  for (const [k, v] of Object.entries({ ...fromPoadProject(dir), ...(app ? { POAD_APP: app } : {}) })) {
    if (given[k] === undefined || given[k] === '') out[k] = v;
  }
  return out;
}

/**
 * Variables des fichiers .env* à AJOUTER à l'environnement de nuxt dev (qui ne
 * lit que .env) : celles que l'environnement du processus ne donne pas déjà.
 */
export function dotenvAdditions(mode = 'development', env = process.env, dir = root) {
  return Object.fromEntries(Object.entries(fromDotenvFiles(mode, dir)).filter(([k]) => env[k] === undefined));
}

/** Variables qu'aura le navigateur (même règle que le serveur) */
export function publicEnv(mode = 'development', env = process.env, dir = root) {
  const app = appName(dir, {});
  const vars = { ...fromPoadProject(dir), ...(app ? { POAD_APP: app } : {}), ...fromDotenvFiles(mode, dir), ...env };
  return Object.fromEntries(
    Object.entries(vars)
      .filter(([k, v]) => isPublic(k) && v !== undefined && v !== '')
      .sort(([a], [b]) => a.localeCompare(b)),
  );
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const mode = process.argv[2] || process.env.NODE_ENV || 'development';
  const env = publicEnv(mode);
  // Les noms seulement : la clé anon est publique, mais n'a rien à faire dans un journal
  console.log(`[env] ${mode} : ${Object.keys(env).join(', ') || 'aucune variable'}`);
  if (!env.POAD_URL || !env.POAD_ANON_KEY) {
    console.warn('[env] POAD_URL ou POAD_ANON_KEY manquant : `poad init` ici, ou renseignez-les dans .env.local');
  }
}
