// node scripts/copier.mjs : les deux fichiers communs, écrits dans l'application sans framework, recopiés dans les
// trois autres (--verifier : seulement vérifier qu'ils sont identiques, comme le fait la CI).
import { copyFileSync, readFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const apps = resolve(dirname(fileURLToPath(import.meta.url)), '../apps');
const COMMUNS = {
  'vanilla/src/core/stores.ts': ['next/src/core/stores.ts', 'nuxt/app/core/stores.ts', 'angular/src/app/core/stores.ts'],
  'vanilla/src/styles/support.css': ['next/src/app/support.css', 'nuxt/app/assets/css/support.css', 'angular/src/support.css'],
};
let ecarts = 0;
for (const [source, copies] of Object.entries(COMMUNS)) {
  for (const copie of copies) {
    if (!process.argv.includes('--verifier')) copyFileSync(`${apps}/${source}`, `${apps}/${copie}`);
    else if (!readFileSync(`${apps}/${source}`).equals(readFileSync(`${apps}/${copie}`))) {
      console.error(`différent de ${source} : ${copie}`);
      ecarts++;
    }
  }
}
process.exit(ecarts ? 1 : 0);
