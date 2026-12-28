// Routes par fichiers (mode « files », à la Next.js) : parcourt src/app/pages
// et écrit src/app/app.routes.gen.ts. Le mode se règle dans package.json :
// "poad": { "routing": "files" } ; sinon (« classic »), app.routes.ts écrit à
// la main fait foi et le fichier généré reste vide.
//
//   pages/index.ts            /
//   pages/about.ts            /about
//   pages/users/[id].ts       /users/:id   (le paramètre arrive en input())
//   pages/docs/[...slug].ts   /docs/**
//   pages/(auth)/login.ts     /login       (dossier entre parenthèses : groupe, sans segment d'URL)
//   pages/app/_layout.ts      cadre de toutes les pages de app/
//
// Une page exporte son composant par défaut, et ses options en littéral :
//   export const route = { title: 'Mon compte', auth: true };
// Options : title ; auth (true ou { roles: [...], mfa: false }) ; guest (pages
// de connexion) ; configured (exige le projet poad configuré).
//
// node scripts/routes.mjs [--watch]
import { existsSync, readFileSync, readdirSync, statSync, watch, writeFileSync } from 'node:fs';
import { dirname, join, relative, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const pagesDir = join(root, 'src', 'app', 'pages');
const target = join(root, 'src', 'app', 'app.routes.gen.ts');

const routingMode = () => JSON.parse(readFileSync(join(root, 'package.json'), 'utf8')).poad?.routing ?? 'classic';

/** Littéral `export const route = {...}` d'une page, évalué (code du projet) */
function readOptions(file) {
  const src = readFileSync(file, 'utf8');
  const m = /export\s+const\s+route\s*(?::[^=]+)?=\s*\{/.exec(src);
  if (!m) return {};
  let depth = 0;
  let i = m.index + m[0].length - 1;
  const start = i;
  for (; i < src.length; i++) {
    if (src[i] === '{') depth++;
    else if (src[i] === '}' && --depth === 0) break;
  }
  try {
    return new Function(`return (${src.slice(start, i + 1)});`)() ?? {};
  } catch (e) {
    throw new Error(`${relative(root, file)} : options de route illisibles (${e.message})`);
  }
}

/** Segment d'URL d'un nom de fichier ou de dossier */
function segment(name) {
  if (name === 'index') return { path: '', rank: 0 };
  if (/^\(.+\)$/.test(name)) return { path: '', rank: 1, group: true };
  if (/^\[\.\.\..+\]$/.test(name)) return { path: '**', rank: 4 };
  const dyn = /^\[(.+)\]$/.exec(name);
  if (dyn) return { path: `:${dyn[1]}`, rank: 3 };
  return { path: name, rank: 2 };
}

const q = (s) => `'${String(s).replace(/\\/g, '\\\\').replace(/'/g, "\\'")}'`;
const importPath = (file) => './' + relative(join(root, 'src', 'app'), file).replace(/\\/g, '/').replace(/\.ts$/, '');

/** canActivate et data d'une route, d'après ses options */
function decorate(opts, guards) {
  const parts = [];
  const can = [];
  if (opts.guest) can.push('configured', 'signedOut');
  else if (opts.auth) {
    const o = opts.auth === true ? {} : opts.auth;
    can.push(Object.keys(o).length ? `signedIn(${JSON.stringify(o)})` : 'signedIn()');
  } else if (opts.configured) can.push('configured');
  can.forEach((g) => guards.add(g.replace(/\(.*$/, '')));
  if (can.length) parts.push(`canActivate: [${can.join(', ')}]`);
  if (opts.title) parts.push(`data: { title: ${q(opts.title)} }`);
  return parts;
}

/** Routes d'un dossier, triées : statiques, groupes, dynamiques, attrape-tout */
function scan(dir, guards, indent) {
  /** @type {{ path: string, rank: number, group?: boolean, dir?: string, file?: string }[]} */
  const entries = [];
  for (const name of readdirSync(dir)) {
    const full = join(dir, name);
    if (statSync(full).isDirectory()) {
      entries.push({ ...segment(name), dir: full });
    } else if (name.endsWith('.ts') && !name.endsWith('.spec.ts') && !name.startsWith('_')) {
      entries.push({ ...segment(name.replace(/\.ts$/, '')), file: full });
    }
  }
  entries.sort((a, b) => a.rank - b.rank || a.path.localeCompare(b.path));

  const pad = ' '.repeat(indent);
  return entries.map((e) => {
    if (e.file) {
      const parts = [`path: ${q(e.path)}`];
      if (e.path === '') parts.push(`pathMatch: 'full'`);
      parts.push(...decorate(readOptions(e.file), guards));
      parts.push(`loadComponent: () => import(${q(importPath(e.file))})`);
      return `${pad}{ ${parts.join(', ')} }`;
    }
    const layout = join(e.dir, '_layout.ts');
    const parts = [`path: ${q(e.path)}`];
    if (existsSync(layout)) {
      parts.push(...decorate(readOptions(layout), guards));
      parts.push(`loadComponent: () => import(${q(importPath(layout))})`);
    }
    const children = scan(e.dir, guards, indent + 4);
    return `${pad}{\n${pad}  ${parts.join(',\n' + pad + '  ')},\n${pad}  children: [\n${children.join(',\n')}\n${pad}  ],\n${pad}}`;
  });
}

function generate() {
  // bun install avant la copie des sources (Dockerfile) : rien à générer encore
  if (!existsSync(pagesDir)) return;
  const mode = routingMode();
  const guards = new Set();
  let body = '';
  if (mode === 'files') {
    const routes = scan(pagesDir, guards, 2);
    // Sans page attrape-tout à la racine, une URL inconnue ramène à l'accueil
    if (!routes.some((r) => r.includes("path: '**'"))) routes.push(`  { path: '**', redirectTo: '' }`);
    body = `\n${routes.join(',\n')},\n`;
  }
  const imports = guards.size ? `import { ${[...guards].sort().join(', ')} } from './core/guards';\n` : '';
  const out = `// Généré par scripts/routes.mjs à partir de src/app/pages : ne pas modifier.
// Mode de routage : ${mode} (package.json, "poad": { "routing": "files" | "classic" }).
import { Routes } from '@angular/router';
${imports}
export const routing: 'files' | 'classic' = ${q(mode)};

export const fileRoutes: Routes = [${body}];
`;
  const before = existsSync(target) ? readFileSync(target, 'utf8') : '';
  // Réécrire à l'identique relancerait la compilation de ng serve pour rien
  if (out !== before) {
    writeFileSync(target, out);
    console.log(`[routes] ${relative(root, target)} (${mode})`);
  }
}

generate();

if (process.argv.includes('--watch')) {
  let timer = null;
  const again = () => {
    clearTimeout(timer);
    timer = setTimeout(() => {
      try {
        generate();
      } catch (e) {
        console.error(`[routes] ${e.message}`);
      }
    }, 120);
  };
  watch(pagesDir, { recursive: true }, again);
  watch(join(root, 'package.json'), again);
  console.log('[routes] surveille src/app/pages');
}
