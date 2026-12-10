// Integrazione senza browser: DOM minimo e storage in memoria, rete sempre disabilitata.
// Cambio intenzionale (v4): la vecchia interfaccia (saldo, riserva, entrate ricorrenti, agenda, radar)
// è stata sostituita da Registra / Report / Impostazioni. I controlli di sicurezza precedenti
// (escaping, backup malevoli, conflitti tra schede, rollback su quota piena) sono riportati qui sotto.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import vm from 'node:vm';
import * as modello from '../../movimenti.js';

const radice = new URL('../../', import.meta.url);
const sorgente = (await readFile(new URL('app-source.js', radice), 'utf8'))
  .replace(/^import \{([^}]*)\} from '\.\/movimenti\.js';/m, 'const {$1} = modello;');
const backupV3 = JSON.parse(await readFile(new URL('test/planning/fixtures/backup-v3.json', radice), 'utf8'));
const KEY = 'scadenzario.pwa.v4', V3 = 'scadenzario.pwa.v3', V1 = 'scadenzario.pwa.v1';
const OGGI = '2026-11-18';

function harness(iniziale = {}, opzioni = {}, codice = sorgente) {
  const nodes = new Map();
  const listeners = { window: {}, document: {} };
  const node = selector => {
    if (!nodes.has(selector)) nodes.set(selector, { value: '', textContent: '', innerHTML: '', hidden: false, dataset: {}, files: null,
      classList: { add() {}, remove() {}, toggle() {} }, setAttribute(k, v) { this[k] = v; }, append() {}, remove() {}, click() { this.clicked = (this.clicked ?? 0) + 1; },
      addEventListener() {}, focus() { this.focused = (this.focused ?? 0) + 1; } });
    return nodes.get(selector);
  };
  let creati = 0;
  const storage = new Map(Object.entries(iniziale));
  let quotaPiena = false;
  let blob = null;
  const erroriConsole = [];
  const risposte = { confirm: true, prompt: null, ...opzioni };
  const context = vm.createContext({
    modello,
    document: { querySelector: node, createElement: () => node(`creato-${creati++}`), body: { append() {} },
      addEventListener(tipo, fn) { listeners.document[tipo] = fn; }, hidden: false },
    localStorage: { getItem: k => storage.get(k) ?? null, setItem(k, v) { if (quotaPiena) throw new Error('quota esaurita'); storage.set(k, v); }, removeItem: k => storage.delete(k) },
    window: { addEventListener(tipo, fn) { listeners.window[tipo] = fn; }, confirm: () => risposte.confirm, prompt: () => risposte.prompt, isSecureContext: false, location: { reload() {} } },
    navigator: opzioni.senzaLock ? {} : { locks: { request(name, options, action) { return action(); } } },
    setTimeout() {}, clearTimeout() {}, console: { error(...a) { erroriConsole.push(a.join(' ')); }, warn() {} },
    Date: class extends Date { constructor(...args) { super(...(args.length ? args : [`${OGGI}T12:00:00`])); } static now() { return 1; } }, Intl, Math, JSON,
    fetch: async () => { throw new Error('Rete disabilitata nel test'); },
    Blob, URL: { createObjectURL(value) { blob = value; return 'blob:test'; }, revokeObjectURL() {} },
  });
  vm.runInContext(`${codice}
globalThis.api = { get dati() { return dati; }, get vista() { return vista; }, get bloccato() { return storageBlocked; }, bozza, render, handleClick, handleSubmit, handleInput, restoreBackup, exportBackup };`, context);
  const api = context.api;
  return {
    api, storage, node, listeners, risposte, erroriConsole,
    html: () => node('#app').innerHTML,
    quotaPiena() { quotaPiena = true; },
    blob: () => blob,
    click(action, dataset = {}) { api.handleClick({ target: { closest: () => ({ dataset: { action, ...dataset } }) } }); },
    registra(importo, campi = {}) {
      node('#importo').value = importo; node('#data').value = campi.data ?? OGGI; node('#nota').value = campi.nota ?? '';
      api.handleSubmit({ target: { id: 'form-movimento' }, preventDefault() {} });
    },
  };
}
const v4 = (dati, revisione = 1) => JSON.stringify({ ...dati, storageRevision: revisione });
const file = valore => { const text = typeof valore === 'string' ? valore : JSON.stringify(valore); return { size: text.length, text: async () => text }; };

test('prima apertura: vista Registra, focus sull’importo, spesa salvata con importo + invio', () => {
  const h = harness();
  assert.equal(h.api.vista, 'registra');
  assert.ok(h.node('#importo').focused >= 1, 'focus iniziale sull’importo');
  assert.match(h.html(), /inputmode="decimal"/);
  h.registra('12,50');
  assert.equal(h.api.dati.movimenti.length, 1);
  assert.deepEqual({ ...h.api.dati.movimenti[0], id: 'x' }, { id: 'x', tipo: 'spesa', importoCents: 1250, categoria: 'Casa', data: OGGI });
  const salvato = JSON.parse(h.storage.get(KEY));
  assert.equal(salvato.storageRevision, 1); assert.equal(salvato.movimenti.length, 1);
  assert.equal(h.api.bozza.importo, '', 'il form si svuota'); assert.equal(h.api.bozza.modificaId, null);
  assert.ok(h.node('#importo').focused >= 2, 'il focus torna sull’importo');
});

test('al massimo 3 tocchi: tipo + categoria + salva; tipo e categoria restano per il movimento successivo', () => {
  const h = harness();
  h.click('tipo', { tipo: 'risparmio' });
  h.click('categoria', { categoria: 'Investimenti' });
  h.registra('200', { nota: 'PAC' });
  h.registra('50');
  assert.deepEqual(h.api.dati.movimenti.map(m => [m.tipo, m.categoria, m.importoCents, m.nota]), [['risparmio', 'Investimenti', 20000, 'PAC'], ['risparmio', 'Investimenti', 5000, undefined]]);
});

test('importo non valido: nessun salvataggio e messaggio nel form', () => {
  const h = harness();
  for (const valore of ['', '0', '-3', 'abc', '12,345']) h.registra(valore);
  assert.equal(h.api.dati.movimenti.length, 0);
  assert.equal(h.storage.has(KEY), false);
  assert.match(h.node('#errore-movimento').textContent, /importo maggiore di zero/);
});

test('migrazione da localStorage v3: dati convertiti in v4, chiave v3 intatta per il rollback', () => {
  const raw = JSON.stringify({ ...backupV3, storageRevision: 4 });
  const h = harness({ [V3]: raw });
  assert.equal(h.storage.get(V3), raw);
  const salvato = JSON.parse(h.storage.get(KEY));
  assert.equal(salvato.schemaVersion, 4); assert.equal(salvato.storageRevision, 1);
  assert.deepEqual({ ...salvato, storageRevision: undefined }, { ...modello.migraDati(backupV3, OGGI), storageRevision: undefined });
  assert.equal(h.api.dati.movimenti.length, 5);
  // La riapertura legge la v4 e non riconverte.
  const h2 = harness(Object.fromEntries(h.storage));
  assert.equal(h2.storage.get(KEY), h.storage.get(KEY));
});

test('migrazione dalla chiave legacy v1', () => {
  const v1 = { schemaVersion: 1, profile: { name: 'Anna', type: 'single' }, deadlines: [] };
  const h = harness({ [V1]: JSON.stringify(v1) });
  assert.deepEqual(h.api.dati.profilo, { nome: 'Anna' });
  assert.ok(h.storage.has(KEY)); assert.ok(h.storage.has(V1));
});

test('archivio locale corrotto o malevolo: errore leggibile, nessuna scrittura, escaping del messaggio', () => {
  for (const raw of ['{', JSON.stringify({ schemaVersion: 4, storageRevision: 1, movimenti: '<img src=x onerror=alert(1)>' }), JSON.stringify({ schemaVersion: 4 })]) {
    const h = harness({ [KEY]: raw });
    assert.equal(h.storage.get(KEY), raw);
    assert.match(h.html(), /Non riesco ad aprire i dati/);
    assert.doesNotMatch(h.html(), /<img/);
  }
  const malevolo = JSON.stringify({ ...backupV3, planner: { ...backupV3.planner, balanceDate: '<img src=x onerror=alert(1)>' } });
  const h = harness({ [V3]: malevolo });
  assert.equal(h.storage.has(KEY), false); assert.equal(h.storage.get(V3), malevolo);
  assert.doesNotMatch(h.html(), /<img/);
});

test('backup: esportazione completa e ripristino di un backup v3 senza perdita di dati', async () => {
  const h = harness();
  h.registra('9,99', { nota: 'Caffè' });
  h.click('vista', { vista: 'impostazioni' });
  h.click('esporta');
  const esportato = JSON.parse(await h.blob().text());
  assert.equal(esportato.app, 'Scadenzario'); assert.equal(esportato.schemaVersion, 4); assert.equal(esportato.movimenti[0].nota, 'Caffè');
  await h.api.restoreBackup(file(backupV3));
  assert.deepEqual(JSON.parse(JSON.stringify(h.api.dati)), modello.migraDati(backupV3, OGGI));
  assert.equal(h.api.vista, 'report');
  // Il backup v4 esportato dopo il ripristino reimporta identico, archivio v3 compreso.
  h.click('esporta');
  const secondo = JSON.parse(await h.blob().text());
  const h2 = harness();
  await h2.api.restoreBackup(file(secondo));
  assert.deepEqual(h2.api.dati, h.api.dati);
  assert.deepEqual(h2.api.dati.archivioV3.deadlines, backupV3.deadlines);
});

test('backup non valido, malevolo, di conflitto o rifiutato non sovrascrive i dati', async () => {
  const h = harness();
  h.registra('5');
  const prima = h.storage.get(KEY);
  for (const contenuto of ['non json', { app: 'Altro', schemaVersion: 4 }, { ...backupV3, schemaVersion: 9 },
    { ...backupV3, planner: { ...backupV3.planner, balanceDate: '<img src=x onerror=1>' } }, { app: 'Scadenzario', conflictDraft: true, ...h.api.dati }]) {
    await h.api.restoreBackup(file(contenuto));
    assert.equal(h.storage.get(KEY), prima);
  }
  await h.api.restoreBackup({ size: 6 * 1024 * 1024, text: async () => '{}' });
  h.risposte.confirm = false;
  await h.api.restoreBackup(file(backupV3));
  assert.equal(h.storage.get(KEY), prima);
  assert.equal(h.api.dati.movimenti.length, 1);
});

test('sicurezza: categorie, note e profilo con HTML vengono sempre escapati in tutte le viste', () => {
  const h = harness({}, { prompt: '<img src=x onerror=alert(1)>' });
  h.click('nuova-categoria', { tipo: 'spesa' });
  h.registra('1', { nota: '<script>alert(1)</script>' });
  h.node('#profilo-nome').value = '"><svg onload=alert(1)>';
  h.api.handleSubmit({ target: { id: 'form-profilo' }, preventDefault() {} });
  for (const vista of ['registra', 'report', 'impostazioni']) {
    h.click('vista', { vista });
    assert.doesNotMatch(h.html(), /<img|<script|<svg onload/, vista);
    assert.match(h.html(), /&lt;img src=x onerror=alert\(1\)&gt;/, vista);
  }
});

test('modifica ed eliminazione con un tocco, con annullamento', () => {
  const h = harness();
  h.registra('10');
  const id = h.api.dati.movimenti[0].id;
  h.click('modifica', { id });
  assert.equal(h.api.bozza.importo, '10,00'); assert.match(h.html(), /Aggiorna movimento/);
  h.registra('11,5');
  assert.equal(h.api.dati.movimenti.length, 1); assert.equal(h.api.dati.movimenti[0].importoCents, 1150);
  h.click('elimina', { id });
  assert.equal(h.api.dati.movimenti.length, 0);
  h.click('ripristina');
  assert.equal(h.api.dati.movimenti[0].importoCents, 1150);
});

test('conflitto tra schede: evento storage blocca i salvataggi senza sovrascrivere', () => {
  const h = harness();
  h.registra('1');
  const altra = v4(modello.datiVuoti(), 9);
  h.storage.set(KEY, altra);
  h.registra('2');
  assert.equal(h.storage.get(KEY), altra); assert.equal(h.api.dati.movimenti.length, 1);
  const h2 = harness();
  h2.storage.set(KEY, altra);
  h2.listeners.window.storage({ key: KEY });
  assert.equal(h2.api.bloccato, true);
});

test('quota piena o browser senza Web Lock: nessun dato cambiato', () => {
  const h = harness();
  h.quotaPiena();
  h.registra('3');
  assert.equal(h.api.dati.movimenti.length, 0); assert.match(h.node('#errore-movimento').textContent, /quota esaurita/);
  const h2 = harness({}, { senzaLock: true });
  h2.registra('3');
  assert.equal(h2.storage.has(KEY), false);
});

test('report: totali, percentuale, categorie, 6 mesi in SVG e filtro per categoria', () => {
  const h = harness();
  h.click('tipo', { tipo: 'entrata' }); h.registra('2000');
  h.click('tipo', { tipo: 'spesa' }); h.click('categoria', { categoria: 'Casa' }); h.registra('700');
  h.click('categoria', { categoria: 'Svago' }); h.registra('300');
  h.click('tipo', { tipo: 'risparmio' }); h.registra('400');
  h.click('tipo', { tipo: 'spesa' }); h.registra('50', { data: '2026-10-05' });
  h.click('vista', { vista: 'report' });
  const html = h.html();
  assert.match(html, /Novembre 2026/);
  for (const valore of ['2000,00', '1000,00', '50%', 'versati 400,00', 'liberi 600,00']) assert.ok(html.replace(/ |\./g, ' ').replace(/ /g, '').includes(valore.replace(/ /g, '')), valore);
  assert.match(html, /<svg class="grafico"/); assert.match(html, /class="barra" style="width:100\.0%"/);
  h.click('filtra', { categoria: 'Svago' });
  assert.doesNotMatch(h.html().split('titolo-elenco')[1], /data-action="modifica"[^>]*Casa/);
  h.click('mese', { delta: '-1' });
  assert.match(h.html(), /Ottobre 2026/);
});

test('cancellazione dati: doppia conferma richiesta, poi rimuove anche le chiavi precedenti', () => {
  const h = harness({ [V3]: JSON.stringify(backupV3) }, { prompt: 'no' });
  h.click('cancella-tutto');
  assert.equal(h.api.dati.movimenti.length, 5);
  h.risposte.prompt = 'CANCELLA';
  h.click('cancella-tutto');
  assert.equal(h.api.dati.movimenti.length, 0);
  assert.equal(h.storage.has(V3), false);
  assert.equal(JSON.parse(h.storage.get(KEY)).archivioV3, null);
});

test('shell: build, worker e pagine pubblicano solo la PWA semplificata', async () => {
  const [index, worker, pagine, release] = await Promise.all(['index.html', 'service-worker.js', 'scripts/build-pages.mjs', 'assets/shell/release.json'].map(f => readFile(new URL(f, radice), 'utf8')));
  assert.match(index, /data-scadenzario-runtime=/);
  assert.match(worker, /scadenzario-shell-v16-/);
  assert.doesNotMatch(worker + pagine, /radar|benefits|catalog/);
  assert.ok(JSON.parse(release).files.some(f => f.path === './movimenti.js'));
});

test('bundle generato app.js: avvio senza errori in console, conversione v3 e salvataggio funzionanti', async () => {
  const bundle = await readFile(new URL('app.js', radice), 'utf8');
  const h = harness({ [V3]: JSON.stringify(backupV3) }, {}, bundle);
  assert.deepEqual(h.erroriConsole, []);
  assert.equal(h.api.dati.movimenti.length, 5);
  h.registra('4,20');
  assert.equal(JSON.parse(h.storage.get(KEY)).movimenti.length, 6);
  h.click('vista', { vista: 'report' });
  assert.match(h.html(), /Novembre 2026/);
});
