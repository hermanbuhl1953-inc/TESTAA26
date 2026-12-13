// Controllo senza dipendenze: sintassi di tutti i sorgenti JavaScript del prodotto, degli script e dei test.
// _archivio/ è escluso: non fa parte del prodotto.
import { execFileSync } from 'node:child_process';
import { readdir } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.dirname(path.dirname(fileURLToPath(import.meta.url)));
const escluse = new Set(['_archivio', 'node_modules', 'site', '.git']);
async function elenca(cartella) {
  const voci = await readdir(cartella, { withFileTypes: true });
  const file = [];
  for (const voce of voci) {
    const completo = path.join(cartella, voce.name);
    if (voce.isDirectory()) { if (!escluse.has(voce.name)) file.push(...await elenca(completo)); }
    else if (/\.(m?js)$/.test(voce.name) && !voce.name.startsWith('runtime-')) file.push(completo);
  }
  return file;
}
const file = await elenca(root);
let errori = 0;
for (const f of file) {
  try { execFileSync(process.execPath, ['--check', f], { stdio: 'pipe' }); }
  catch (error) { errori += 1; console.error(`✗ ${path.relative(root, f)}\n${error.stderr}`); }
}
if (errori) { console.error(`${errori} file con errori di sintassi.`); process.exit(1); }
console.info(`Sintassi corretta in ${file.length} file.`);
