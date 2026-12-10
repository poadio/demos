// Structure et secrets (CI) : chaque démo de index.json a son dossier poad/, aucun fichier interdit, aucun secret.
import { readFileSync, readdirSync, statSync, existsSync } from 'node:fs';
import { join } from 'node:path';

const index = JSON.parse(readFileSync('index.json', 'utf8'));
const problems = [];
if (index.schema !== 1 || !Array.isArray(index.demos)) problems.push('index.json : schema 1 et demos attendus');
const FORBIDDEN = [/(^|\/)\.env(\.[a-z]+)?$/, /(^|\/)secrets\.toml$/, /(^|\/)poad\/config\.toml$/, /(^|\/)keycloak\.json$/, /(^|\/)poad\/(data|backups)\//, /\.(tgz|pem|key|p12)$/];
const SECRET = [/eyJ[A-Za-z0-9_-]{10,}\.[A-Za-z0-9_-]{10,}/, /sk_(live|test)_[A-Za-z0-9]{8,}/, /AKIA[0-9A-Z]{16}/, /-----BEGIN [A-Z ]*PRIVATE KEY-----/, /gh[pousr]_[A-Za-z0-9]{20,}/, /xox[abp]-[A-Za-z0-9-]{10,}/, /password\s*[:=]\s*["'][^"'$]{6,}["']/i, /\b[a-z0-9]{12}\.poad\.(io|dev)\b/];
const walk = (dir) => readdirSync(dir).flatMap((n) => {
  const p = join(dir, n);
  if (n === '.git' || n === 'node_modules') return [];
  return statSync(p).isDirectory() ? walk(p) : [p];
});
for (const d of index.demos ?? []) {
  if (!/^[a-z][a-z0-9-]{0,62}$/.test(d.id)) problems.push(`id invalide : ${d.id}`);
  for (const k of ['path', 'min_engine', 'title', 'description', 'license']) if (!d[k]) problems.push(`${d.id} : ${k} manquant`);
  if (!existsSync(join(d.path, 'poad', 'migrations'))) problems.push(`${d.id} : ${d.path}/poad/migrations manquant`);
  if (!existsSync(join(d.path, 'demo.json'))) problems.push(`${d.id} : demo.json manquant`);
  if (!existsSync(join(d.path, 'README.md'))) problems.push(`${d.id} : README.md manquant`);
}
for (const f of walk('.')) {
  const rel = f.replace(/^\.\//, '');
  if (FORBIDDEN.some((re) => re.test(rel)) && !rel.endsWith('.env.example')) problems.push(`fichier interdit : ${rel}`);
  const text = readFileSync(f, 'utf8');
  for (const re of SECRET) if (re.test(text)) problems.push(`secret possible dans ${rel} (${re.source.slice(0, 30)})`);
  for (const m of text.matchAll(/[a-z0-9._%+-]+@([a-z0-9.-]+\.[a-z]{2,})/gi)) if (!/\.(test|example|invalid|localhost)$/.test(m[1]) && !/^(example\.(com|org)|noreply\.github\.com)$/.test(m[1])) problems.push(`adresse réelle possible dans ${rel} : ${m[0]}`);
}
if (problems.length) {
  for (const p of problems) console.error('✗ ' + p);
  process.exit(1);
}
console.log(`${index.demos.length} démo(s), structure et secrets : tout est propre`);
