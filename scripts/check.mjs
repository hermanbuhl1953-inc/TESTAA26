// Controllo senza dipendenze: sintassi di tutti i sorgenti JavaScript del prodotto, degli script e dei test.
// _archivio/ è escluso: non fa parte del prodotto.
import { execFileSync } from 'node:child_process';
import { readdir, readFile } from 'node:fs/promises';
import { MODULI, INTERFACCIA } from './moduli.mjs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.dirname(path.dirname(fileURLToPath(import.meta.url)));
// android/ e ios/ sono i progetti nativi di Capacitor; www/ è la copia generata della PWA.
const escluse = new Set(['_archivio', 'node_modules', 'site', 'www', 'android', 'ios', '.git']);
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

// CSS: lo stesso selettore ridefinito più volte nello stesso contesto (@media) rende fragile la cascata
// (così la scheda attiva su desktop era finita con testo e sfondo dello stesso colore). I doppioni esistenti
// si riducono un po' alla volta: questo numero può solo scendere. Se ne togli, abbassalo.
const DOPPIONI_CSS_MASSIMI = 31;
const css = (await readFile(path.join(root, 'styles.css'), 'utf8')).replace(/\/\*[\s\S]*?\*\//g, '');
const contesti = [], conteggio = new Map();
for (let pos = 0; pos < css.length;) {
  const apre = css.indexOf('{', pos), chiude = css.indexOf('}', pos);
  if (apre < 0 && chiude < 0) break;
  if (apre >= 0 && (chiude < 0 || apre < chiude)) {
    const testa = css.slice(pos, apre).trim().replace(/\s+/g, ' ');
    if (testa.startsWith('@')) { contesti.push(testa); pos = apre + 1; continue; }
    for (const selettore of testa.split(',').map(x => x.trim())) {
      const chiave = `${contesti.join(' ')} ${selettore}`.trim();
      conteggio.set(chiave, (conteggio.get(chiave) ?? 0) + 1);
    }
    pos = css.indexOf('}', apre) + 1;
  } else { contesti.pop(); pos = chiude + 1; }
}
const doppioniCss = [...conteggio].filter(([, n]) => n > 1).map(([k]) => k);
if (doppioniCss.length > DOPPIONI_CSS_MASSIMI) {
  console.error(`✗ styles.css: ${doppioniCss.length} selettori ridefiniti nello stesso contesto (massimo ${DOPPIONI_CSS_MASSIMI}). Unisci le regole invece di aggiungerne in coda:\n  ${doppioniCss.join('\n  ')}`);
  process.exit(1);
}
console.info(`CSS: ${doppioniCss.length} selettori ridefiniti (massimo ${DOPPIONI_CSS_MASSIMI}, da ridurre).`);
