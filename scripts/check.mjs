// Controllo senza dipendenze: sintassi di tutti i sorgenti JavaScript del prodotto, degli script e dei test.
// _archivio/ è escluso: non fa parte del prodotto.
import { execFileSync } from 'node:child_process';
import { readdir, readFile } from 'node:fs/promises';
import { MODULI, INTERFACCIA } from './moduli.mjs';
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

// I moduli finiscono in un unico bundle: due dichiarazioni di primo livello con lo stesso nome
// si sovrascriverebbero in silenzio (es. due funzioni «copia»). Qui diventano un errore.
const dichiarati = new Map();
for (const f of [...MODULI, INTERFACCIA]) {
  const testo = await readFile(path.join(root, f), 'utf8');
  for (const [, nome] of testo.matchAll(/^(?:export\s+)?(?:async\s+)?(?:function\*?|const|let|var|class)\s+([A-Za-z_$][\w$]*)/gm)) {
    dichiarati.set(nome, [...(dichiarati.get(nome) ?? []), f]);
  }
}
const doppioni = [...dichiarati].filter(([, dove]) => dove.length > 1);
for (const [nome, dove] of doppioni) console.error(`✗ «${nome}» dichiarato più volte nel bundle: ${dove.join(', ')}`);
if (doppioni.length) process.exit(1);
console.info(`Nessun nome duplicato tra i ${MODULI.length + 1} moduli del bundle.`);
