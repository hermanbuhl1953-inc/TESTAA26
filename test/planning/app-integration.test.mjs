// Integrazione senza browser: DOM minimo e storage in memoria, rete sempre disabilitata.
// Cambio intenzionale (v5): Home con saldo e scadenze, Registra con ricorrenze, Scadenze, Report, Impostazioni.
// I controlli di sicurezza delle versioni precedenti (escaping, backup malevoli, conflitti tra schede,
// rollback su quota piena, Web Lock) restano coperti qui sotto.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import vm from 'node:vm';
import * as modello from '../../movimenti.js';
import { MODULI, INTERFACCIA, IMPORT_LOCALE } from '../../scripts/moduli.mjs';

const radice = new URL('../../', import.meta.url);
// Ogni import locale di app-source.js diventa una lettura dal modulo vero (stesso elenco della build).
const moduli = Object.fromEntries(await Promise.all(MODULI.map(async f => [f.replace('.js', ''), await import(new URL(f, radice))])));
const sorgente = (await readFile(new URL(INTERFACCIA, radice), 'utf8'))
  .replace(IMPORT_LOCALE, (_, nomi, modulo) => `const {${nomi}} = moduli[${JSON.stringify(modulo)}];\n`);
const backupV3 = JSON.parse(await readFile(new URL('test/planning/fixtures/backup-v3.json', radice), 'utf8'));
const KEY = 'scadenzario.pwa.v5', V4 = 'scadenzario.pwa.v4', V3 = 'scadenzario.pwa.v3', V1 = 'scadenzario.pwa.v1';
const OGGI = '2026-11-18';
const testoPiano = html => html.replace(/<[^>]+>/g, ' ').replace(/ | /g, ' ').replace(/\s+/g, ' ');

function harness(iniziale = {}, opzioni = {}, codice = sorgente) {
  const nodes = new Map();
  const listeners = { window: {}, document: {} };
  const node = selector => {
    if (!nodes.has(selector)) nodes.set(selector, { value: '', textContent: '', innerHTML: '', hidden: false, dataset: {}, files: null,
      classList: { add() {}, remove() {}, toggle() {} }, setAttribute(k, v) { this[k] = v; }, append() {}, remove() {}, click() { this.clicked = (this.clicked ?? 0) + 1; },
      addEventListener(tipo, fn) { (this.ascoltatori ??= {})[tipo] = fn; }, focus() { this.focused = (this.focused ?? 0) + 1; } });
    return nodes.get(selector);
  };
  let creati = 0;
  const storage = new Map(Object.entries(iniziale));
  let quotaPiena = false;
  let blob = null;
  const erroriConsole = [];
  const timer = [];
  const risposte = { confirm: true, prompt: null, ...opzioni };
  const context = vm.createContext({
    modello, moduli, domandeManuali: Boolean(opzioni.domandeManuali),
    document: { querySelector: node, createElement: () => node(`creato-${creati++}`), body: { append() {} }, activeElement: null,
      addEventListener(tipo, fn) { listeners.document[tipo] = fn; }, hidden: false },
    localStorage: { getItem: k => storage.get(k) ?? null, setItem(k, v) { if (quotaPiena) throw new Error('quota esaurita'); storage.set(k, v); }, removeItem: k => storage.delete(k) },
    window: { addEventListener(tipo, fn) { listeners.window[tipo] = fn; }, confirm: () => risposte.confirm, prompt: () => risposte.prompt, isSecureContext: false, location: { reload() {}, search: opzioni.search ?? '' },
      ...(opzioni.BarcodeDetector ? { BarcodeDetector: opzioni.BarcodeDetector } : {}), ...(opzioni.showSaveFilePicker ? { showSaveFilePicker: opzioni.showSaveFilePicker } : {}), ...(opzioni.Capacitor ? { Capacitor: opzioni.Capacitor } : {}) },
    createImageBitmap: opzioni.createImageBitmap,
    navigator: { ...(opzioni.senzaLock ? {} : { locks: { request(name, options, action) { return action(); } } }),
      ...(opzioni.storage ? { storage: opzioni.storage } : {}), ...(opzioni.clipboard ? { clipboard: opzioni.clipboard } : {}), ...(opzioni.userAgent ? { userAgent: opzioni.userAgent, standalone: opzioni.standalone } : {}) },
    setTimeout(fn, ms) { timer.push({ fn, ms, attivo: true }); return timer.length; }, clearTimeout(id) { if (timer[id - 1]) timer[id - 1].attivo = false; }, console: { error(...a) { erroriConsole.push(a.join(' ')); }, warn() {} },
    Date: class extends Date { constructor(...args) { super(...(args.length ? args : [`${OGGI}T12:00:00`])); } static now() { return 1; } }, Intl, Math, JSON,
    fetch: async () => { throw new Error('Rete disabilitata nel test'); },
    Blob, URLSearchParams, URL: { createObjectURL(value) { blob = value; return 'blob:test'; }, revokeObjectURL() {} },
  });
  // Le domande dell'app (foglio «dialogo», al posto di confirm/prompt del browser) ricevono la risposta da
  // \`risposte\`: confirm = scelta principale (false = seconda scelta, se c'è, altrimenti Annulla), prompt = testo del campo.
  vm.runInContext(`${codice}
function rispondiAuto() {
  let esito;
  for (let giri = 0; dialogo && giri < 10; giri++) {
    const d = dialogo;
    if (d.campo) { esito = rispondiDialogo(window.prompt()); continue; }
    esito = rispondiDialogo(window.confirm() ? d.scelte[0].valore : d.scelte[1]?.valore ?? null);
  }
  return esito;
}
const conRisposte = fn => (...a) => { const r = fn(...a); const e = domandeManuali ? undefined : rispondiAuto(); return r ?? e; };
globalThis.api = { get dati() { return dati; }, get vista() { return vista; }, get foglio() { return foglio; }, get dialogo() { return dialogo; }, get bloccato() { return archivio.bloccato; }, bozza, render, rispondiDialogo,
  handleClick: conRisposte(handleClick), handleSubmit: conRisposte(handleSubmit), handleInput,
  restoreBackup: async f => { await restoreBackup(f); await rispondiAuto(); }, exportBackup };`, context);
  const api = context.api;
  const h = {
    api, storage, node, listeners, risposte, erroriConsole, timer,
    html: () => node('#app').innerHTML,
    // Controllo che ha il focus prima di un'azione (nel DOM finto: dataset/id e posizione).
    attivo(elemento, { nelToast = false } = {}) { context.document.activeElement = { dataset: {}, ...elemento, closest: sel => sel === '.toast' ? nelToast : true }; },
    testo: () => testoPiano(node('#app').innerHTML),
    // Il primo elemento creato dall'app è il toast.
    toast: () => node('creato-0').textContent,
    quotaPiena() { quotaPiena = true; },
    blob: () => blob,
    click(action, dataset = {}) { api.handleClick({ target: { closest: () => ({ dataset: { action, ...dataset } }) } }); },
    invia(id) { api.handleSubmit({ target: { id }, preventDefault() {} }); },
    registra(importo, campi = {}) {
      node('#importo').value = importo; node('#data').value = campi.data ?? OGGI; node('#nota').value = campi.nota ?? ''; node('#fine').value = campi.fine ?? '';
      h.invia('form-movimento');
    },
    saldo(valore, soglia = '') { node('#saldo').value = valore; node('#soglia').value = soglia; h.invia('form-conto'); },
  };
  return h;
}
const v5 = (dati, revisione = 1) => JSON.stringify({ ...dati, storageRevision: revisione });
const file = valore => { const text = typeof valore === 'string' ? valore : JSON.stringify(valore); return { size: text.length, text: async () => text }; };

test('primo avvio: benvenuto in 3 passi, dati di esempio esplorabili e rimovibili, poi i dati veri', () => {
  const h = harness();
  assert.match(h.testo(), /Benvenuto in Scadenzario .* Inserisci il saldo del conto .* Aggiungi scadenze e abbonamenti .* Pianifica le spese grosse .* Prova con dati di esempio Ripristina un backup/);
  h.click('carica-esempio');
  assert.equal(h.api.dati.esempio, true);
  assert.match(h.toast(), /Dati di esempio caricati/);
  for (const v of ['home', 'registra', 'acqua', 'scadenze', 'report', 'impostazioni']) {
    h.click('vista', { vista: v });
    assert.match(h.testo(), /Stai usando dati di esempio \. Inizia con i tuoi dati/, v);
  }
  h.click('vista', { vista: 'home' });
  assert.match(h.testo(), /Saldo disponibile/);
  assert.doesNotMatch(h.testo(), /Benvenuto|Backup:/);
  h.click('vista', { vista: 'acqua' });
  assert.match(h.testo(), /Assicurazione auto/);
  // Con dati presenti l’esempio non si ricarica sopra.
  h.click('carica-esempio');
  assert.match(h.toast(), /solo quando l’app è vuota/);
  // Uscita: conferma rifiutata → nulla cambia; confermata → app vuota e di nuovo il benvenuto.
  h.risposte.confirm = false;
  h.click('esci-esempio');
  assert.equal(h.api.dati.esempio, true);
  h.risposte.confirm = true;
  h.click('esci-esempio');
  assert.equal(h.api.dati.esempio, undefined); assert.equal(h.api.dati.ricorrenze.length, 0);
  assert.match(h.testo(), /Benvenuto in Scadenzario/);
  h.saldo('800');
  assert.doesNotMatch(h.testo(), /Benvenuto|dati di esempio/);
});

test('scorciatoie del manifest: ?vista= apre la scheda richiesta, valori sconosciuti ignorati', async () => {
  assert.equal(harness({}, { search: '?vista=acqua' }).api.vista, 'acqua');
  // «registra» non è più una pagina: apre il foglio del nuovo movimento sopra la Home.
  assert.equal(harness({}, { search: '?vista=registra' }).api.foglio, 'movimento');
  assert.equal(harness({}, { search: '?vista=<script>' }).api.vista, 'home');
  const manifest = JSON.parse(await readFile(new URL('manifest.webmanifest', radice), 'utf8'));
  for (const s of manifest.shortcuts) assert.match(s.url, /^\.\/\?vista=(acqua|registra)$/);
  assert.ok(manifest.categories.includes('finance'));
});

test('installazione su iPhone: istruzioni solo su iOS non installato', () => {
  const altro = harness();
  altro.click('vista', { vista: 'impostazioni' });
  assert.doesNotMatch(altro.testo(), /Installa su iPhone/, 'browser non iOS');
  const iphone = 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15 Safari/604.1';
  const ios = harness({}, { userAgent: iphone });
  ios.click('vista', { vista: 'impostazioni' });
  assert.match(ios.testo(), /Installa su iPhone o iPad In Safari tocca Condividi e poi Aggiungi alla schermata Home/);
  const installata = harness({}, { userAgent: iphone, standalone: true });
  installata.click('vista', { vista: 'impostazioni' });
  assert.doesNotMatch(installata.testo(), /Installa su iPhone/, 'già installata');
});

test('prima apertura: Home chiede il saldo; dopo il saldo mostra disponibile e quota accantonabile', () => {
  const h = harness();
  assert.equal(h.api.vista, 'home');
  assert.match(h.html(), /id="form-conto"/);
  h.saldo('1.250,00', '200');
  assert.deepEqual(h.api.dati.conto, { saldoCents: 125000, data: OGGI, sogliaCents: 20000, inclusi: [], verificato: OGGI });
  const testo = h.testo();
  assert.match(testo, /Saldo disponibile 1250,00 €/);
  assert.match(testo, /Puoi accantonare 1050,00 €/);
  assert.equal(JSON.parse(h.storage.get(KEY)).storageRevision, 1);
});

test('saldo: importo non valido rifiutato, conto in rosso, correzione che include i movimenti di oggi', () => {
  const h = harness();
  h.saldo('abc');
  assert.equal(h.api.dati.conto, null); assert.match(h.node('#errore-conto').textContent, /saldo del conto/);
  h.click('saldo-negativo');
  h.saldo('120,50');
  assert.equal(h.api.dati.conto.saldoCents, -12050);
  h.click('vista', { vista: 'registra' });
  h.registra('10');
  assert.equal(modello.saldoAttuale(h.api.dati), -13050);
  h.click('correggi-saldo');
  assert.equal(h.api.vista, 'home'); assert.match(h.html(), /Correggi il saldo/);
  assert.match(h.html(), /data-action="saldo-negativo" aria-pressed="true"/, 'parte dal segno del saldo attuale');
  h.click('saldo-negativo');
  h.saldo('500');
  assert.deepEqual(h.api.dati.conto.inclusi, [h.api.dati.movimenti[0].id], 'la spesa di oggi è già nel saldo della banca');
  assert.equal(modello.saldoAttuale(h.api.dati), 50000);
});

test('registra una spesa: importo + invio, form svuotato, focus sull’importo, saldo aggiornato', () => {
  const h = harness();
  h.saldo('1000');
  h.click('vista', { vista: 'registra' });
  assert.ok(h.node('#importo').focused >= 1);
  assert.match(h.html(), /inputmode="decimal"/);
  h.registra('12,50');
  assert.deepEqual({ ...h.api.dati.movimenti[0], id: 'x' }, { id: 'x', tipo: 'spesa', importoCents: 1250, categoria: 'Casa', data: OGGI });
  // Dopo il salvataggio il foglio si chiude e si torna alla pagina di prima.
  assert.equal(h.api.bozza.importo, ''); assert.equal(h.api.foglio, null); assert.equal(h.api.vista, 'home');
  assert.match(h.toast(), /Salvato: Spesa 12,50\s€ · Casa/);
  assert.equal(modello.saldoAttuale(h.api.dati), 100000 - 1250);
});

test('al massimo 3 tocchi: tipo + categoria + salva; tipo e categoria restano per il movimento successivo', () => {
  const h = harness();
  h.click('vista', { vista: 'registra' });
  h.click('tipo', { tipo: 'entrata' });
  h.click('categoria', { categoria: 'Stipendio' });
  h.registra('2000', { nota: 'Novembre' });
  h.registra('50');
  assert.deepEqual(h.api.dati.movimenti.map(m => [m.tipo, m.categoria, m.importoCents]), [['entrata', 'Stipendio', 200000], ['entrata', 'Stipendio', 5000]]);
});

test('importo non valido: nessun salvataggio e messaggio nel form', () => {
  const h = harness();
  h.click('vista', { vista: 'registra' });
  for (const valore of ['', '0', '-3', 'abc', '12,345']) h.registra(valore);
  assert.equal(h.api.dati.movimenti.length, 0); assert.equal(h.storage.has(KEY), false);
  assert.match(h.node('#errore-movimento').textContent, /importo maggiore di zero/);
});

test('Home: saldo con azioni rapide, al massimo 5 pagamenti in arrivo, elenco completo in Scadenze', () => {
  const h = harness();
  h.saldo('1000');
  assert.match(h.testo(), /Saldo disponibile 1000,00 € .* Spesa Entrata Accantona Banca/);
  h.click('registra-tipo', { tipo: 'entrata' });
  assert.equal(h.api.foglio, 'movimento'); assert.equal(h.api.bozza.tipo, 'entrata'); assert.equal(h.api.bozza.ripete, 0);
  h.click('registra-tipo', { tipo: 'spesa' });
  assert.equal(h.api.bozza.tipo, 'spesa');
  for (const [nota, data] of [['Netflix', '2026-11-20'], ['Palestra', '2026-11-25']]) {
    h.click('nuova-scadenza'); h.click('categoria', { categoria: 'Abbonamenti' });
    h.registra('10', { data, nota });
  }
  h.click('vista', { vista: 'home' });
  const home = h.testo();
  assert.equal(home.match(/ Pagata/g).length, 5, '6 scadenze in 3 mesi, in Home solo le prime 5');
  assert.match(home, /Tutte le scadenze \(6\)/);
  assert.doesNotMatch(home, /Uscite programmate|\+ Nuova scadenza/, 'registrare e il calendario stanno nelle schede dedicate');
  h.click('vista', { vista: 'scadenze' });
  assert.match(h.testo(), /Scadenze e abbonamenti Uscite ricorrenti 20,00 € .* Da confermare 0 tutto in ordine Scadenze fino al 18 feb 2027 .* Uscite programmate 60,00 €/);
});

test('focus: resta sul controllo usato dopo il ridisegno, va al titolo cambiando scheda, al contenuto dopo il toast', () => {
  const h = harness();
  h.saldo('1000');
  h.click('vista', { vista: 'scadenze' });
  assert.ok(h.node('main.contenuto h1').focused >= 1, 'cambio scheda: focus sul titolo della pagina');
  assert.equal(h.node('main.contenuto h1').tabindex, '-1');
  h.attivo({ dataset: { action: 'periodo', mesi: '1' } });
  h.click('periodo', { mesi: '1' });
  assert.equal(h.node('[data-action="periodo"][data-mesi="1"]').focused, 1, 'chip del periodo di nuovo a fuoco');
  h.attivo({ dataset: { action: 'filtra', categoria: 'Casa "nuova" \\ x' } });
  h.api.render();
  assert.equal(h.node('[data-action="filtra"][data-categoria="Casa \\"nuova\\" \\\\ x"]').focused, 1, 'valori con virgolette e barre ricostruiti nel selettore');
  h.attivo({ id: 'soglia' });
  h.api.render();
  assert.equal(h.node('[id="soglia"]').focused, 1);
  const prima = h.node('main.contenuto').focused ?? 0;
  h.attivo({ dataset: { action: 'annulla' } }, { nelToast: true });
  h.api.render();
  assert.equal(h.node('main.contenuto').focused, prima + 1, 'dal toast il focus va al contenuto principale');
});

test('abbonamento ricorrente: creato da Registra, compare in Home e Scadenze, Pagata e Salta annullabili', () => {
  const h = harness();
  h.saldo('1000', '100');
  h.click('nuova-scadenza');
  assert.equal(h.api.foglio, 'movimento'); assert.equal(h.api.bozza.ripete, 1);
  assert.match(h.html(), /Prima scadenza/);
  h.click('categoria', { categoria: 'Abbonamenti' });
  h.registra('13,99', { data: '2026-11-20', nota: 'Netflix' });
  const [r] = h.api.dati.ricorrenze;
  assert.deepEqual({ ...r, id: 'x' }, { id: 'x', tipo: 'spesa', titolo: 'Netflix', importoCents: 1399, categoria: 'Abbonamenti', inizio: '2026-11-20', ogniMesi: 1, fine: null, saltate: [] });
  assert.equal(h.api.dati.movimenti.length, 0, 'prima scadenza futura: nessun pagamento');
  h.click('vista', { vista: 'home' });
  assert.match(h.testo(), /20 nov Netflix Abbonamenti · ricorrente −13,99 €/);
  assert.match(h.testo(), /Prossimi pagamenti 20 nov Netflix .* Pagata Tutte le scadenze/);
  // Il calendario completo per periodo sta nella scheda Scadenze.
  h.click('vista', { vista: 'scadenze' });
  assert.match(h.testo(), /Uscite programmate 41,97 €/, '3 mesi: 20/11, 20/12, 20/1');
  h.click('periodo', { mesi: '1' });
  assert.match(h.testo(), /Uscite programmate 13,99 €/, '1 mese: fino al 18/12');
  h.click('vista', { vista: 'home' });
  h.click('pagata', { id: r.id, chiave: '2026-11-20' });
  assert.deepEqual(h.api.dati.movimenti.map(m => [m.importoCents, m.data, m.serieId, m.chiave]), [[1399, OGGI, r.id, '2026-11-20']]);
  assert.equal(modello.saldoAttuale(h.api.dati), 100000 - 1399);
  h.click('annulla');
  assert.equal(h.api.dati.movimenti.length, 0, 'Annulla toglie il pagamento');
  h.click('salta', { id: r.id, chiave: '2026-11-20' });
  assert.deepEqual(h.api.dati.ricorrenze[0].saltate, ['2026-11-20']);
  h.click('annulla');
  assert.deepEqual(h.api.dati.ricorrenze[0].saltate, []);
  h.click('vista', { vista: 'scadenze' });
  assert.match(h.testo(), /Uscite ricorrenti 13,99 €/);
  assert.match(h.testo(), /Netflix Abbonamenti · Ogni mese · prossima 20 nov/);
});

test('ricorrenza con prima scadenza di oggi già pagata; una tantum futura diventa scadenza programmata', () => {
  const h = harness();
  h.saldo('1000');
  h.click('vista', { vista: 'registra' });
  h.click('ripete', { mesi: '12' });
  h.registra('300', { data: OGGI, nota: 'Assicurazione' });
  assert.equal(h.api.dati.ricorrenze[0].ogniMesi, 12);
  assert.deepEqual(h.api.dati.movimenti.map(m => [m.importoCents, m.chiave]), [[30000, OGGI]]);
  h.click('ripete', { mesi: '0' });
  h.registra('80', { data: '2026-12-24', nota: 'Regali' });
  assert.deepEqual(h.api.dati.ricorrenze.map(r => [r.titolo, r.ogniMesi, r.inizio]), [['Assicurazione', 12, OGGI], ['Regali', 0, '2026-12-24']]);
  assert.equal(h.api.dati.movimenti.length, 1);
  assert.match(h.toast(), /Programmata per il 24 dic/);
});

test('scaduta non confermata dopo il saldo: in Home “Da confermare” e conta oggi nella proiezione', () => {
  const dati = modello.aggiungiRicorrenza(
    modello.impostaConto(modello.datiVuoti(), { saldoCents: 50000, data: '2026-11-10', sogliaCents: 0 }, OGGI),
    { id: 'gas', tipo: 'spesa', titolo: 'Gas', importoCents: 6000, categoria: 'Bollette', inizio: '2026-11-15', ogniMesi: 2, fine: null, saltate: [] }, OGGI);
  const h = harness({ [KEY]: v5(dati) });
  assert.match(h.testo(), /Da confermare \(1\)/);
  assert.match(h.testo(), /Scaduta · Bollette/);
  assert.match(h.testo(), /punto più basso 380,00 € il 15 gen/);
  h.click('pagata', { id: 'gas', chiave: '2026-11-15' });
  assert.equal(h.api.dati.movimenti[0].data, '2026-11-15', 'scaduta: pagamento alla data di scadenza');
  assert.doesNotMatch(h.testo(), /Da confermare/);
});

test('entrata ricorrente dal pulsante dedicato: Registra impostato su Entrata, Incassata in Home', () => {
  const h = harness();
  h.saldo('100');
  h.click('nuova-entrata');
  assert.equal(h.api.foglio, 'movimento'); assert.equal(h.api.bozza.tipo, 'entrata'); assert.equal(h.api.bozza.ripete, 1);
  h.click('categoria', { categoria: 'Stipendio' });
  h.registra('1800', { data: '2026-11-27', nota: 'Stipendio' });
  assert.deepEqual(h.api.dati.ricorrenze.map(r => [r.tipo, r.titolo, r.ogniMesi]), [['entrata', 'Stipendio', 1]]);
  h.click('vista', { vista: 'home' });
  assert.match(h.testo(), /27 nov Stipendio Stipendio · ricorrente \+1800,00 € Incassata/);
  h.click('vista', { vista: 'scadenze' });
  assert.match(h.testo(), /Entrate previste 5400,00 €/);
  assert.match(h.testo(), /Entrate ricorrenti 1800,00 €/);
  assert.match(h.html(), /data-action="nuova-entrata"/);
});

test('confronta con la banca: differenza, scadute da confermare, registra differenza e annulla', () => {
  const dati = modello.aggiungiRicorrenza(
    modello.impostaConto(modello.datiVuoti(), { saldoCents: 100000, data: '2026-11-01', sogliaCents: 0 }, OGGI),
    { id: 'gas', tipo: 'spesa', titolo: 'Gas', importoCents: 6000, categoria: 'Bollette', inizio: '2026-11-15', ogniMesi: 2, fine: null, saltate: [] }, OGGI);
  const h = harness({ [KEY]: v5(dati) });
  assert.match(h.testo(), /Controllo consigliato: l’ultimo confronto con la banca è di 17 giorni fa/);
  h.click('confronta-banca');
  assert.match(h.html(), /id="form-banca"/); assert.match(h.testo(), /saldo disponibile/);
  h.node('#banca').value = 'xx'; h.invia('form-banca');
  assert.match(h.node('#errore-banca').textContent, /saldo che vedi in banca/);
  h.node('#banca').value = '900'; h.invia('form-banca');
  assert.match(h.testo(), /Il saldo non coincide/);
  assert.match(h.testo(), /Saldo nell’app 1000,00 € Saldo in banca 900,00 € Differenza -100,00 €/);
  assert.match(h.testo(), /Prima controlla: scadenze non ancora confermate \(1\) .*Gas/);
  // Confermando il gas la differenza si riduce, il confronto resta aperto.
  h.click('pagata', { id: 'gas', chiave: '2026-11-15' });
  assert.match(h.testo(), /Differenza -40,00 €/);
  h.click('allinea', { modo: 'differenza' });
  assert.equal(modello.saldoAttuale(h.api.dati), 90000);
  assert.equal(h.api.dati.movimenti.at(-1).categoria, 'Non registrato');
  assert.equal(h.api.dati.conto.verificato, OGGI);
  assert.match(h.testo(), /Ultimo controllo con la banca: oggi/);
  h.click('annulla');
  assert.equal(modello.saldoAttuale(h.api.dati), 94000, 'annulla toglie solo la differenza, il pagamento del gas resta');
  assert.equal(h.api.dati.conto.verificato, '2026-11-01');
});

test('confronta con la banca: coincide, oppure nuovo saldo da oggi', () => {
  const h = harness();
  h.saldo('500');
  h.click('confronta-banca');
  h.node('#banca').value = '500'; h.invia('form-banca');
  assert.match(h.testo(), /Il saldo coincide con la banca/);
  h.click('allinea', { modo: 'conferma' });
  assert.equal(h.api.dati.conto.verificato, OGGI);
  h.click('confronta-banca');
  h.click('saldo-negativo');
  h.node('#banca').value = '20'; h.invia('form-banca');
  h.click('allinea', { modo: 'saldo' });
  assert.equal(h.api.dati.conto.saldoCents, -2000); assert.equal(modello.saldoAttuale(h.api.dati), -2000);
  assert.equal(h.api.dati.movimenti.length, 0, 'nuovo saldo senza movimenti');
});

test('fondi sullo stesso conto: scelta obbligatoria nel confronto, saldo della banca compresi i fondi', () => {
  const dati = modello.aggiungiMovimento(modello.impostaConto(modello.datiVuoti(), { saldoCents: 100000, data: '2026-11-01', sogliaCents: 0 }, OGGI),
    { id: 'q', tipo: 'risparmio', importoCents: 8000, categoria: 'Fondo emergenze', data: '2026-11-10' }, OGGI);
  const h = harness({ [KEY]: v5(dati) });
  h.click('confronta-banca');
  assert.match(h.testo(), /I soldi accantonati nei fondi \(80,00 €\) stanno Sullo stesso conto Su un altro conto/);
  h.node('#banca').value = '1000'; h.invia('form-banca');
  assert.match(h.node('#errore-banca').textContent, /dove stanno i soldi accantonati/);
  h.click('fondi-sul-conto', { valore: 'si' });
  assert.equal(h.api.dati.conto.fondiSulConto, true);
  assert.equal(h.node('#banca').value, '1000', 'la cifra scritta resta');
  assert.match(h.testo(), /si aggiungono i 80,00 € accantonati/);
  h.invia('form-banca');
  assert.match(h.testo(), /Il saldo coincide con la banca/);
  assert.match(h.testo(), /compresi 80,00 € nei fondi/);
  h.click('allinea', { modo: 'conferma' });
  // Correggi il saldo: precompilato con la cifra della banca, salvato come disponibile.
  h.click('correggi-saldo');
  assert.match(h.testo(), /Saldo in banca oggi, fondi compresi/);
  assert.match(h.html(), /id="saldo"[^>]*value="1000,00"/);
  h.node('#saldo').value = '950'; h.invia('form-conto');
  assert.equal(modello.saldoAttuale(h.api.dati), 87000);
  h.click('vista', { vista: 'impostazioni' });
  assert.match(h.testo(), /Serve al confronto con la banca/);
  h.click('fondi-sul-conto', { valore: 'no' });
  assert.equal(h.api.dati.conto.fondiSulConto, false);
});

test('scadenza di un impegno già nel saldo: avviso in Acqua alla gola, chiusura con il fondo e annulla', () => {
  let d = modello.impostaConto(modello.datiVuoti(), { saldoCents: 100000, data: '2026-10-01', sogliaCents: 0 }, '2026-10-01');
  d = modello.aggiungiImpegno(d, { id: 'rata', titolo: 'Rata', importoCents: 12000, categoria: 'Altro', inizio: '2026-11-10', ogniMesi: 12, giaAccantonatoCents: 12000, idAccantonato: 'g' }, '2026-10-01');
  const vecchio = { ...d, conto: { ...d.conto, saldoCents: 70000, data: '2026-11-15', verificato: '2026-11-15', inclusi: [] } };
  const h = harness({ [KEY]: v5(vecchio) });
  h.click('vista', { vista: 'acqua' });
  assert.match(h.testo(), /Già pagate secondo il saldo/);
  assert.match(h.testo(), /10 nov Rata 120,00 €/);
  h.click('chiudi-nel-saldo');
  assert.equal(modello.fondoDi(h.api.dati, 'rata'), 0);
  assert.equal(modello.saldoAttuale(h.api.dati), 70000);
  assert.doesNotMatch(h.testo(), /Già pagate secondo il saldo/);
  h.click('annulla');
  assert.equal(modello.fondoDi(h.api.dati, 'rata'), 12000, 'annulla ripristina il fondo');
  // Nuovo saldo dalla Home: chiude la scadenza e lo dice.
  h.click('correggi-saldo');
  h.node('#saldo').value = '700'; h.invia('form-conto');
  assert.match(h.node('#errore-conto').textContent, /dove stanno i soldi accantonati/, 'con fondi pieni la scelta è obbligatoria');
  h.click('fondi-sul-conto', { valore: 'no' });
  h.invia('form-conto');
  assert.equal(modello.fondoDi(h.api.dati, 'rata'), 0);
  assert.match(h.toast(), /Già comprese nel saldo e pagate con il fondo: Rata del 10 nov/);
});

test('cifra costante e spese di tutti i giorni nel verdetto: scelta in Acqua alla gola, Home coerente', () => {
  let d = modello.impostaConto(modello.datiVuoti(), { saldoCents: 500000, data: '2026-11-01', sogliaCents: 0 }, OGGI);
  d = modello.aggiungiRicorrenza(d, { id: 'stip', tipo: 'entrata', titolo: 'Stipendio', importoCents: 100000, categoria: 'Stipendio', inizio: '2026-11-27', ogniMesi: 1, fine: null, saltate: [] }, OGGI);
  d = modello.aggiungiImpegno(d, { id: 'bollo', titolo: 'Bollo', importoCents: 30000, categoria: 'Altro', inizio: '2027-01-05', ogniMesi: 12 }, OGGI);
  d = modello.aggiungiImpegno(d, { id: 'ass', titolo: 'Assicurazione', importoCents: 60000, categoria: 'Altro', inizio: '2027-10-10', ogniMesi: 12 }, OGGI);
  for (const [id, data, importoCents] of [['a', '2026-08-20', 1000], ['b', '2026-09-10', 80000], ['c', '2026-10-10', 80000]]) d = modello.aggiungiMovimento(d, { id, tipo: 'spesa', importoCents, categoria: 'Spesa', data }, OGGI);
  // Utente che usa il modo «per scadenza».
  const h = harness({ [KEY]: v5({ ...d, quoteCostanti: false }) });
  h.click('vista', { vista: 'acqua' });
  assert.match(h.testo(), /Come mettere da parte: per scadenza Modo delle quote Per scadenza Cifra costante/);
  assert.match(h.testo(), /meno le spese di tutti i giorni \(media degli ultimi 2 mesi\) 800,00 €/);
  assert.match(h.testo(), /Fattibile : entrate previste 1000,00 € meno le spese di tutti i giorni .* ti restano 50,00 €/, '1000 − 800 € di spese correnti − 150 € del piano');
  const variabile = modello.pianoAccantonamenti(h.api.dati, OGGI).daVersareCents;
  h.click('quote-costanti', { valore: 'si' });
  assert.equal(h.api.dati.quoteCostanti, true);
  const p = modello.pianoAccantonamenti(h.api.dati, OGGI);
  assert.ok(p.daVersareCents < variabile, 'la cifra costante distribuisce il bollo vicino');
  assert.match(h.testo(), new RegExp(`questo mese ${testoPiano(modello.euro(p.cifraMeseCents)).replace('.', '\\.')}`));
  h.click('vista', { vista: 'home' });
  assert.match(h.testo(), /Cifra costante del mese/);
  h.click('vista', { vista: 'acqua' });
  h.click('quote-costanti', { valore: 'no' });
  assert.equal(h.api.dati.quoteCostanti, false);
});

test('importi che crescono: proposta dopo la correzione del pagamento e aumento annuo in Modifica', () => {
  let d = modello.impostaConto(modello.datiVuoti(), { saldoCents: 100000, data: '2026-11-15', sogliaCents: 0 }, OGGI);
  d = modello.aggiungiRicorrenza(d, { id: 'ass', tipo: 'spesa', titolo: 'Assicurazione', importoCents: 50000, categoria: 'Trasporti', inizio: '2026-11-16', ogniMesi: 12, fine: null, saltate: [] }, OGGI);
  d = modello.pagaScadenza(d, 'ass', '2026-11-16', OGGI, 'p1');
  const h = harness({ [KEY]: v5(d) });
  h.click('modifica', { id: 'p1' });
  h.node('#importo').value = '540'; h.node('#data').value = '2026-11-16'; h.node('#nota').value = 'Assicurazione';
  h.invia('form-movimento');
  assert.match(testoPiano(h.toast()), /Il previsto era 500,00 €: usare 540,00 € dalla prossima scadenza di Assicurazione\?/);
  h.click('usa-importo');
  assert.equal(modello.importoOccorrenza(h.api.dati.ricorrenze[0], '2027-11-16'), 54000);
  h.click('annulla');
  assert.equal(modello.importoOccorrenza(h.api.dati.ricorrenze[0], '2027-11-16'), 50000, 'annullabile');
  // Aumento annuo dalla modifica della scadenza.
  h.click('modifica-ricorrenza', { id: 'ass' });
  assert.match(h.testo(), /Aumento annuo previsto/);
  h.node('#importo').value = '500'; h.node('#nota').value = 'Assicurazione'; h.node('#fine').value = '';
  h.node('#aumento').value = 'tanto'; h.invia('form-movimento');
  assert.match(h.node('#errore-movimento').textContent, /Aumento annuo/);
  h.node('#aumento').value = '4'; h.invia('form-movimento');
  const r = h.api.dati.ricorrenze[0];
  assert.deepEqual([r.aumentoAnnuo, r.aumentoDal, modello.importoOccorrenza(r, '2028-11-16')], [4, '2027-11-16', 52000]);
});

test('importo solo per una scadenza: dalla modifica della serie, annullabile e ripristinabile', () => {
  let d = modello.impostaConto(modello.datiVuoti(), { saldoCents: 100000, data: '2026-11-15', sogliaCents: 0 }, OGGI);
  d = modello.aggiungiRicorrenza(d, { id: 'ass', tipo: 'spesa', titolo: 'Assicurazione', importoCents: 60000, categoria: 'Trasporti', inizio: '2027-03-15', ogniMesi: 12, fine: null, saltate: [] }, OGGI);
  const h = harness({ [KEY]: v5(d) }, { prompt: 'xx' });
  h.click('modifica-ricorrenza', { id: 'ass' });
  assert.match(h.testo(), /Prossime scadenze 15 mar 2027 importo della serie 600,00 € Cambia 15 mar 2028 importo della serie 600,00 € Cambia/);
  h.click('importo-scadenza', { id: 'ass', chiave: '2028-03-15' });
  assert.match(h.toast(), /Importo non valido/);
  h.risposte.prompt = '650';
  h.click('importo-scadenza', { id: 'ass', chiave: '2028-03-15' });
  assert.equal(modello.importoOccorrenza(h.api.dati.ricorrenze[0], '2028-03-15'), 65000);
  assert.equal(h.api.foglio, 'movimento', 'resta nella modifica');
  assert.match(h.testo(), /15 mar 2028 importo solo per questa scadenza 650,00 € Cambia Ripristina/);
  h.click('annulla');
  assert.equal(modello.importoOccorrenza(h.api.dati.ricorrenze[0], '2028-03-15'), 60000);
  h.click('importo-scadenza', { id: 'ass', chiave: '2028-03-15' });
  h.click('importo-serie', { id: 'ass', chiave: '2028-03-15' });
  assert.equal(h.api.dati.ricorrenze[0].importi, undefined);
  h.risposte.prompt = null;
  h.click('importo-scadenza', { id: 'ass', chiave: '2029-03-15' });
  assert.equal(h.api.dati.ricorrenze[0].importi, undefined, 'Annulla del prompt: nessuna modifica');
});

test('promemoria stipendio nella Home: prima e dopo l’incasso', () => {
  let d = modello.impostaConto(modello.datiVuoti(), { saldoCents: 100000, data: '2026-11-15', sogliaCents: 0 }, OGGI);
  d = modello.aggiungiRicorrenza(d, { id: 'st', tipo: 'entrata', titolo: 'Pensione', importoCents: 150000, categoria: 'Stipendio', inizio: '2026-10-27', ogniMesi: 1, fine: null, saltate: [] }, OGGI);
  d = modello.aggiungiImpegno(d, { id: 'b', titolo: 'Bollo', importoCents: 30000, categoria: 'Altro', inizio: '2027-01-05', ogniMesi: 12 }, OGGI);
  const h = harness({ [KEY]: v5(d) });
  assert.match(h.testo(), /Da accantonare questo mese/);
  assert.match(h.testo(), /Incasso «Pensione» previsto il 27 nov: accantona dopo l’incasso/);
  h.click('pagata', { id: 'st', chiave: '2026-11-27' });
  assert.match(h.testo(), /Incasso «Pensione» arrivato: da accantonare/);
  assert.doesNotMatch(h.testo(), /accantona dopo l’incasso/);
});

test('fondo imprevisti: attivazione con obiettivo suggerito, accantona, Home, non alimentare più e annulla', () => {
  let d = modello.impostaConto(modello.datiVuoti(), { saldoCents: 500000, data: '2026-11-15', sogliaCents: 0 }, OGGI);
  d = modello.aggiungiRicorrenza(d, { id: 'aff', tipo: 'spesa', titolo: 'Affitto', importoCents: 80000, categoria: 'Casa', inizio: '2026-12-05', ogniMesi: 1, fine: null, saltate: [] }, OGGI);
  const h = harness({ [KEY]: v5(d) });
  h.click('vista', { vista: 'acqua' });
  assert.match(h.testo(), /Fondo imprevisti Una riserva per le spese che non puoi prevedere/);
  assert.match(h.testo(), /Suggerito: 3 mesi di spese \(800,00 € al mese tra fisse e di tutti i giorni\) = 2400,00 €/);
  h.click('apri-imprevisti');
  assert.match(h.html(), /id="imp-obiettivo"[^>]*value="2400,00"/);
  h.node('#imp-obiettivo').value = '2400'; h.node('#imp-mensile').value = '3000'; h.invia('form-imprevisti');
  assert.match(h.node('#errore-imprevisti').textContent, /non può superare/);
  h.node('#imp-mensile').value = '200'; h.invia('form-imprevisti');
  assert.deepEqual(h.api.dati.imprevisti, { fondo: 'Fondo emergenze', obiettivoCents: 240000, mensileCents: 20000 });
  assert.match(h.testo(), /200,00 € al mese fino all’obiettivo · Questo mese 200,00 €/);
  assert.match(h.testo(), /Fondo imprevisti verso l’obiettivo di 2400,00 € 200,00 €/);
  h.click('accantona-impegno', { id: 'imprevisti' });
  assert.match(testoPiano(h.toast()), /Accantonati 200,00 € nei fondi del piano/);
  assert.equal(modello.fondi(h.api.dati.movimenti).find(f => f.nome === 'Fondo emergenze').cents, 20000);
  h.click('vista', { vista: 'home' });
  assert.match(h.testo(), /Fondo imprevisti 200,00 € su 2400,00 € \(8%\)/);
  h.click('vista', { vista: 'acqua' });
  h.click('togli-imprevisti');
  assert.equal(h.api.dati.imprevisti, undefined);
  assert.match(testoPiano(h.toast()), /i 200,00 € restano nel fondo/);
  h.click('annulla');
  assert.equal(h.api.dati.imprevisti.mensileCents, 20000);
});

test('mese stretto: proposta di cosa rimandare, rimanda, ho cambiato idea, annulla', () => {
  let d = modello.impostaConto(modello.datiVuoti(), { saldoCents: 100000, data: '2026-11-15', sogliaCents: 0 }, OGGI);
  d = modello.aggiungiRicorrenza(d, { id: 'st', tipo: 'entrata', titolo: 'Stipendio', importoCents: 100000, categoria: 'Stipendio', inizio: '2026-11-27', ogniMesi: 1, fine: null, saltate: [] }, OGGI);
  d = modello.aggiungiRicorrenza(d, { id: 'aff', tipo: 'spesa', titolo: 'Affitto', importoCents: 85000, categoria: 'Casa', inizio: '2026-11-28', ogniMesi: 1, fine: null, saltate: [] }, OGGI);
  d = modello.aggiungiImpegno(d, { id: 'bollo', titolo: 'Bollo', importoCents: 30000, categoria: 'Altro', inizio: '2026-12-20', ogniMesi: 12 }, OGGI);
  d = modello.aggiungiImpegno(d, { id: 'ass', titolo: 'Assicurazione', importoCents: 60000, categoria: 'Altro', inizio: '2027-10-10', ogniMesi: 12 }, OGGI);
  // Quote per scadenza (il primo impegno attiva la cifra costante): ora la scelta resta anche alla riapertura.
  const h = harness({ [KEY]: v5({ ...d, quoteCostanti: false }) });
  h.click('vista', { vista: 'acqua' });
  assert.match(h.testo(), /Per farcela questo mese Puoi rimandare a dopo: Assicurazione dal mese prossimo 54,55 € invece di 50,00 € 50,00 €/);
  assert.match(h.testo(), /Questo mese versi 50,00 € in meno e il mese diventa fattibile/);
  h.click('rimanda');
  assert.deepEqual(h.api.dati.rimandati, { '2026-11': ['ass'] });
  assert.match(h.testo(), /Rimandati questo mese: Assicurazione/);
  assert.match(h.testo(), /Assicurazione 600,00 € .* Rimandato questo mese/);
  assert.doesNotMatch(h.testo(), /Per farcela questo mese/);
  h.click('annulla');
  assert.equal(h.api.dati.rimandati, undefined);
  h.click('rimanda');
  h.click('annulla-rimando');
  assert.equal(h.api.dati.rimandati, undefined);
  assert.match(h.testo(), /Per farcela questo mese/);
});

test('spese ricorrenti dai movimenti: proposte in Acqua alla gola, metti nel piano o non si ripete', () => {
  let d = modello.impostaConto(modello.datiVuoti(), { saldoCents: 300000, data: '2026-11-15', sogliaCents: 0 }, OGGI);
  for (const [id, data, importoCents, nota] of [['c1', '2025-10-03', 45000, 'Caldaia'], ['c2', '2026-10-10', 48000, 'Caldaia'], ['g1', '2026-03-05', 20000, 'Dentista'], ['g2', '2026-09-08', 21000, 'Dentista']]) {
    d = modello.aggiungiMovimento(d, { id, tipo: 'spesa', importoCents, categoria: nota === 'Caldaia' ? 'Casa' : 'Salute', data, nota }, OGGI);
  }
  const h = harness({ [KEY]: v5(d) });
  h.click('vista', { vista: 'acqua' });
  assert.match(h.testo(), /Da preparare .* Dentista Dai tuoi movimenti: ogni 6 mesi, l’ultima il 8 set · prossima verso il 8 mar 2027 210,00 € Metti nel piano Non si ripete/);
  assert.match(h.testo(), /Caldaia Dai tuoi movimenti: ogni anno, l’ultima il 10 ott · prossima verso il 10 ott 2027 480,00 €/);
  h.click('pianifica-suggerita', { chiave: 'Casa|caldaia' });
  const r = h.api.dati.ricorrenze[0];
  assert.deepEqual([r.titolo, r.importoCents, r.inizio, r.ogniMesi, r.categoria, Boolean(r.fondo)], ['Caldaia', 48000, '2027-10-10', 12, 'Casa', true]);
  assert.doesNotMatch(h.testo(), /Caldaia Dai tuoi movimenti/);
  assert.equal(h.api.dati.quoteCostanti, true, 'il primo impegno attiva la cifra costante');
  h.click('annulla');
  assert.equal(h.api.dati.ricorrenze.length, 0);
  assert.equal(h.api.dati.quoteCostanti, undefined, 'annullando torna anche la scelta di prima (nessuna)');
  h.click('ignora-suggerita', { chiave: 'Salute|dentista' });
  assert.deepEqual(h.api.dati.ignorati, ['Salute|dentista']);
  assert.doesNotMatch(h.testo(), /Dentista Dai tuoi movimenti/);
  h.click('annulla');
  assert.equal(h.api.dati.ignorati, undefined);
});

test('accantonare: dalla Home al fondo, saldo disponibile ridotto e prelievo oltre il fondo rifiutato', () => {
  const h = harness();
  h.saldo('1000', '200');
  h.click('accantona');
  assert.equal(h.api.foglio, 'movimento'); assert.equal(h.api.bozza.tipo, 'risparmio');
  h.click('categoria', { categoria: 'Vacanze' });
  h.registra('300');
  h.click('vista', { vista: 'home' });
  assert.match(h.testo(), /Saldo disponibile 700,00 €/);
  assert.match(h.testo(), /Accantonato nei fondi 300,00 € Vacanze 300,00 €/);
  h.click('vista', { vista: 'registra' });
  h.click('tipo', { tipo: 'prelievo' });
  h.click('categoria', { categoria: 'Vacanze' });
  h.registra('400');
  assert.match(h.node('#errore-movimento').textContent, /sotto zero/);
  h.registra('100');
  assert.equal(modello.saldoAttuale(h.api.dati), 80000);
});

test('acqua alla gola: nuovo impegno, quota del mese, accantona e annulla, pagamento dal fondo', () => {
  const h = harness();
  h.saldo('3000', '200');
  h.click('vista', { vista: 'acqua' });
  assert.match(h.testo(), /Nessun impegno ancora/);
  // Validazione: data passata rifiutata senza salvare.
  h.node('#impegno-nome').value = 'Assicurazione auto'; h.node('#impegno-importo').value = '600'; h.node('#impegno-data').value = '2026-11-01'; h.node('#impegno-gia').value = '';
  h.invia('form-impegno');
  assert.match(h.node('#errore-impegno').textContent, /data di scadenza futura/);
  assert.equal(h.api.dati.ricorrenze.length, 0);
  h.node('#impegno-data').value = '2027-04-18';
  h.click('ripete-impegno', { mesi: '12' });
  h.invia('form-impegno');
  const [r] = h.api.dati.ricorrenze;
  assert.equal(r.fondo, 'Assicurazione auto'); assert.equal(r.ogniMesi, 12); assert.equal(r.importoCents, 60000);
  // 6 quote (nov→apr, mese della scadenza compreso): 100 € al mese. Cambio intenzionale: la card «Questo mese» è diventata «Quanto versare»
  // (spese del mese + quote), senza spese ricorrenti il totale coincide con la quota.
  assert.match(h.testo(), /Quanto versare a Novembre 2026 › Totale da versare: 100,00 € Spese del mese 0,00 € Accantonamento per le scadenze future 100,00 €/);
  assert.match(h.testo(), /Assicurazione auto per il 18 apr 2027 · 6 quote rimaste 100,00 €/);
  assert.match(h.testo(), /Assicurazione auto 600,00 €/);
  h.click('vista', { vista: 'home' });
  // Cambio intenzionale: la Home apre con «Da accantonare questo mese».
  assert.match(h.testo(), /Da accantonare questo mese 100,00 €/);
  h.click('accantona-piano');
  assert.match(testoPiano(h.toast()), /Accantonati 100,00 €/);
  assert.equal(modello.saldoAttuale(h.api.dati), 290000);
  h.click('annulla');
  assert.equal(modello.saldoAttuale(h.api.dati), 300000);
  h.click('vista', { vista: 'acqua' });
  h.click('accantona-impegno', { id: r.id });
  assert.match(h.testo(), /Quote di questo mese accantonate/);
  assert.match(h.testo(), /Nel fondo 100,00 € su 600,00 €/);
  // Pagata in anticipo: 100 € dal fondo, 500 € dal saldo; annullare toglie anche il prelievo.
  h.click('pagata', { id: r.id, chiave: '2027-04-18' });
  assert.match(testoPiano(h.toast()), /dal fondo 100,00 €, dal saldo 500,00 €/);
  assert.equal(modello.fondi(h.api.dati.movimenti).find(f => f.nome === 'Assicurazione auto')?.cents ?? 0, 0);
  h.click('annulla');
  assert.equal(h.api.dati.movimenti.filter(m => m.tipo === 'prelievo').length, 0);
  // Togli dal piano: resta una scadenza normale.
  h.click('togli-impegno', { id: r.id });
  assert.equal(h.api.dati.ricorrenze[0].fondo, undefined);
  assert.match(h.testo(), /Da preparare/);
  h.click('prepara-impegno', { id: r.id });
  assert.ok(h.api.dati.ricorrenze[0].fondo);
});

test('quanto versare: spese + quote, mese selezionabile, entrate solo per la fattibilità', () => {
  const prova = stipendio => {
    const h = harness();
    h.saldo('3000');
    // Affitto 800 € dal 20/11, ogni mese; stipendio dal 27/11.
    h.click('nuova-scadenza'); h.click('categoria', { categoria: 'Casa' });
    h.registra('800', { data: '2026-11-20', nota: 'Affitto' });
    h.click('nuova-entrata'); h.click('categoria', { categoria: 'Stipendio' });
    h.registra(stipendio, { data: '2026-11-27', nota: 'Stipendio' });
    h.click('vista', { vista: 'acqua' });
    h.node('#impegno-nome').value = 'Bollo'; h.node('#impegno-importo').value = '300'; h.node('#impegno-data').value = '2027-01-10'; h.node('#impegno-gia').value = '';
    h.invia('form-impegno');
    return h;
  };
  const h = prova('2000');
  // Novembre: affitto 800 + bollo 300/3 (nov, dic, gen) = 900.
  assert.match(h.testo(), /Totale da versare: 900,00 € Spese del mese 800,00 € Accantonamento per le scadenze future 100,00 €/);
  assert.match(h.testo(), /Fattibile : entrate previste 2000,00 €, ti restano 1100,00 €/);
  assert.match(h.testo(), /Resta 900,00 €/);
  // Mese precedente non disponibile; avanti fino a gennaio: ultima quota, poi il bollo si paga dal fondo.
  h.click('mese-acqua', { delta: '-1' });
  assert.match(h.testo(), /Quanto versare a Novembre 2026/);
  for (let i = 0; i < 2; i += 1) h.click('mese-acqua', { delta: '1' });
  assert.match(h.testo(), /Quanto versare a Gennaio 2027/);
  assert.match(h.testo(), /Totale da versare: 900,00 €/);
  assert.match(h.testo(), /Bollo scade il 10 gen 2027: ultima quota 100,00 €/);
  // Febbraio: nuovo ciclo per gennaio 2028, 12 quote da 25 €.
  h.click('mese-acqua', { delta: '1' });
  assert.match(h.testo(), /Totale da versare: 825,00 €/);
  assert.match(h.testo(), /Previsione: presuppone/);
  h.click('mese-acqua-corrente');
  assert.match(h.testo(), /Quanto versare a Novembre 2026/);
  // Stipendio basso: stesso importo da versare, verdetto diverso con lo scostamento.
  const basso = prova('500');
  assert.match(basso.testo(), /Totale da versare: 900,00 € Spese del mese 800,00 € Accantonamento per le scadenze future 100,00 €/);
  assert.match(basso.testo(), /Attenzione: non fattibile con le entrate attuali . Entrate previste 500,00 €, mancano 400,00 €/);
  // Entrate che coprono solo le spese fisse: suggerito «Solo spese fisse».
  assert.match(prova('850').testo(), /le entrate coprono solo le spese fisse . Entrate previste 850,00 €, per accantonare tutto mancano 50,00 €/);

  // Scelta del mese: solo spese fisse → totale 800, nulla da accantonare, quote dopo più alte; annullabile.
  assert.match(h.testo(), /Cosa fai questo mese\? Spese \+ accantonamento 900,00 € · accantona 100,00 € ora Solo spese fisse 800,00 €/);
  assert.match(h.testo(), /Il mese prossimo le quote passano da 100,00 € a 150,00 €/);
  h.click('scelta-mese', { modo: 'solo-spese' });
  assert.deepEqual([...h.api.dati.soloSpese], ['2026-11']);
  assert.match(h.testo(), /Totale da versare: 800,00 €/);
  assert.match(h.testo(), /Questo mese: solo spese fisse \(800,00 €\). Nei fondi restano 0,00 €/);
  assert.match(h.testo(), /Rimandato questo mese/);
  h.click('vista', { vista: 'home' });
  assert.match(h.testo(), /Questo mese: solo spese fisse/);
  assert.doesNotMatch(h.testo(), /Da accantonare questo mese/);
  h.click('annulla');
  assert.equal(h.api.dati.soloSpese, undefined);
  // Di nuovo solo spese, poi «Ho cambiato idea»: toglie la scelta e accantona in un solo passo.
  h.click('vista', { vista: 'acqua' });
  h.click('scelta-mese', { modo: 'solo-spese' });
  h.click('scelta-mese', { modo: 'accantona' });
  assert.equal(h.api.dati.soloSpese, undefined);
  assert.match(testoPiano(h.toast()), /Accantonati 100,00 €/);
  assert.match(h.testo(), /Le tue scelte, mese per mese Mese Scelta Versato Nei fondi Novembre 2026 Spese \+ accantonamento 100,00 € 100,00 €/);
  h.click('annulla');
  assert.deepEqual([...h.api.dati.soloSpese], ['2026-11'], 'annullare ripristina anche la scelta precedente');
});

test('Home mobile: prima «quanto accantonare», spese certe con copertura; creazione rapida da Registra nel piano', () => {
  const h = harness();
  h.saldo('2000');
  assert.match(h.testo(), /Programma le spese certe .* \+ Spesa futura/);
  h.click('nuova-spesa-futura');
  assert.equal(h.api.foglio, 'impegno'); assert.equal(h.api.vista, 'home');
  h.click('chiudi-foglio');
  // Registra: spesa una tantum futura → nel piano per impostazione predefinita.
  h.click('vista', { vista: 'registra' });
  assert.doesNotMatch(h.testo(), /Se la data è futura/, 'nota, ripetizione e piano stanno in «Più opzioni»');
  h.click('piu-opzioni');
  assert.match(h.testo(), /Se la data è futura: metti da parte una quota ogni mese/);
  h.click('categoria', { categoria: 'Casa' });
  h.registra('300', { data: '2027-01-20', nota: 'Caldaia' });
  const [caldaia] = h.api.dati.ricorrenze;
  assert.equal(caldaia.fondo, 'Caldaia'); assert.equal(caldaia.pianoDal, OGGI);
  assert.match(h.toast(), /Nel piano/);
  // Spesa ogni 6 mesi con il piano disattivato → scadenza normale.
  h.click('vista', { vista: 'registra' });
  h.click('ripete', { mesi: '6' });
  assert.match(h.testo(), /Metti da parte una quota ogni mese per questa spesa/);
  h.click('nel-piano');
  h.registra('80', { data: '2027-03-01', nota: 'Revisione' });
  assert.equal(h.api.dati.ricorrenze[1].fondo, undefined);
  // Mensile: niente piano (si paga col mese).
  h.click('ripete', { mesi: '1' });
  assert.doesNotMatch(h.testo(), /metti da parte una quota/i);
  // Spesa quotidiana: non cambia la cifra da accantonare.
  h.click('vista', { vista: 'home' });
  const prima = h.testo().match(/Da accantonare questo mese ([\d.,]+ €)/)[1];
  h.click('vista', { vista: 'registra' });
  h.click('ripete', { mesi: '0' });
  h.click('categoria', { categoria: 'Trasporti' });
  h.registra('60', { nota: 'Benzina' });
  h.click('vista', { vista: 'home' });
  assert.equal(h.testo().match(/Da accantonare questo mese ([\d.,]+ €)/)[1], prima);
  assert.equal(prima, '100,00 €', 'Caldaia 300 € in 3 quote (nov, dic, gen)');
  assert.match(h.testo(), /Prossime spese certe Caldaia 20 gen 2027 0,00 € \/ 300,00 € Coperta al 0% · questo mese 100,00 €/);
  h.click('vista', { vista: 'acqua' });
  assert.match(h.testo(), /Acqua alla gola Pronti nei fondi 0,00 € coperto il 0% Ancora da coprire 300,00 € su 300,00 € Impegni attivi 1 prossimo: Caldaia 20 gen 2027 .*Totale da versare: 100,00 €/);
  h.click('vista', { vista: 'home' });
});

test('riapertura e salvataggio conservano piano, fondo imprevisti, rimandi e suggerimenti ignorati', () => {
  let d = modello.impostaConto(modello.datiVuoti(), { saldoCents: 100000, data: '2026-11-15', sogliaCents: 0 }, OGGI);
  d = modello.aggiungiImpegno(d, { id: 'bollo', titolo: 'Bollo', importoCents: 30000, categoria: 'Trasporti', inizio: '2027-03-10', ogniMesi: 12 }, OGGI);
  d = modello.impostaImprevisti(d, { obiettivoCents: 300000, mensileCents: 10000 }, OGGI);
  d = { ...d, quoteCostanti: true, rimandati: { '2026-11': ['bollo'] }, ignorati: ['Casa|caldaia'] };
  const h = harness({ [KEY]: v5(d) });
  for (const campo of ['quoteCostanti', 'imprevisti', 'rimandati', 'ignorati']) assert.deepEqual(h.api.dati[campo], d[campo], campo);
  h.click('vista', { vista: 'registra' });
  h.registra('5', { nota: 'Caffè' });
  const salvato = JSON.parse(h.storage.get(KEY));
  for (const campo of ['quoteCostanti', 'imprevisti', 'rimandati', 'ignorati']) assert.deepEqual(salvato[campo], d[campo], `${campo} dopo un salvataggio`);
});

test('elimina un pagamento del piano e annulla: saldo e fondo tornano come prima', () => {
  let d = modello.impostaConto(modello.datiVuoti(), { saldoCents: 100000, data: '2026-11-01', sogliaCents: 0 }, OGGI);
  d = modello.aggiungiImpegno(d, { id: 'bollo', titolo: 'Bollo', importoCents: 30000, categoria: 'Trasporti', inizio: '2026-11-10', ogniMesi: 12, giaAccantonatoCents: 30000, idAccantonato: 'acc' }, OGGI);
  d = modello.pagaScadenza(d, 'bollo', '2026-11-10', OGGI, 'pag');
  const h = harness({ [KEY]: v5(d) });
  const prima = { saldo: modello.saldoAttuale(h.api.dati), fondo: modello.fondoDi(h.api.dati, 'bollo') };
  h.click('elimina', { id: 'pag' });
  assert.equal(modello.fondoDi(h.api.dati, 'bollo'), 30000, 'eliminato il pagamento, il prelievo torna nel fondo');
  h.click('annulla');
  assert.deepEqual({ saldo: modello.saldoAttuale(h.api.dati), fondo: modello.fondoDi(h.api.dati, 'bollo') }, prima);
  assert.deepEqual(h.api.dati.movimenti.map(m => m.id).sort(), d.movimenti.map(m => m.id).sort());
});

test('ritardo e avanzi in vista: ritardo dopo un mese saltato, avanzo rimesso nel saldo con annulla', () => {
  // Impegno nel piano da ottobre (dati salvati), a novembre nulla nel fondo: in ritardo.
  let d = modello.impostaConto(modello.datiVuoti(), { saldoCents: 100000, data: '2026-10-01', sogliaCents: 0 }, '2026-10-01');
  d = modello.aggiungiImpegno(d, { id: 'ass', titolo: 'Assicurazione', importoCents: 60000, categoria: 'Trasporti', inizio: '2027-03-15', ogniMesi: 12 }, '2026-10-01');
  d = modello.aggiungiImpegno(d, { id: 'tari', titolo: 'TARI', importoCents: 10000, categoria: 'Casa', inizio: '2026-11-10', ogniMesi: 0, giaAccantonatoCents: 15000, idAccantonato: 'g' }, '2026-10-01');
  d = modello.pagaScadenza(d, 'tari', '2026-11-10', OGGI, 'p');
  const h = harness({ [KEY]: v5({ ...d, quoteCostanti: false }) });
  // Ott–mar = 6 quote da 100: a novembre attesi 100, nel fondo 0.
  assert.match(h.testo(), /In ritardo di 100,00 € rispetto a quote costanti/);
  assert.match(h.testo(), /Assicurazione .* ! In ritardo di 100,00 € · coperta al 0%/);
  h.click('vista', { vista: 'acqua' });
  assert.match(h.testo(), /Avanzi da rimettere nel saldo TARI Pagata · avanzati nel fondo 50,00 € Rimetti nel saldo/);
  const saldo = modello.saldoAttuale(h.api.dati);
  h.click('libera-fondo', { id: 'tari' });
  assert.equal(modello.saldoAttuale(h.api.dati), saldo + 5000);
  assert.doesNotMatch(h.testo(), /Avanzi da rimettere/);
  h.click('annulla');
  assert.equal(modello.saldoAttuale(h.api.dati), saldo);
});

test('togli dal piano: con denaro nel fondo si sceglie se rimetterlo nel saldo', () => {
  let risposte = [];
  const h = harness();
  // window.confirm risponde in ordine dalla coda `risposte`.
  Object.defineProperty(h.risposte, 'confirm', { get: () => risposte.shift() ?? true, configurable: true });
  h.saldo('1000');
  h.click('vista', { vista: 'acqua' });
  h.node('#impegno-nome').value = 'Bollo'; h.node('#impegno-importo').value = '200'; h.node('#impegno-data').value = '2027-03-10'; h.node('#impegno-gia').value = '50';
  h.invia('form-impegno');
  const id = h.api.dati.ricorrenze[0].id;
  // Prima conferma sì, seconda (rimettere nel saldo) no: il fondo resta.
  risposte = [true, false];
  h.click('togli-impegno', { id });
  assert.match(h.toast(), /restano nel fondo/);
  assert.equal(modello.saldoAttuale(h.api.dati), 95000);
  h.click('prepara-impegno', { id });
  risposte = [true, true];
  h.click('togli-impegno', { id });
  assert.match(h.toast(), /tornati nel saldo/);
  assert.equal(modello.saldoAttuale(h.api.dati), 100000);
});

test('acqua alla gola: nome impegno con HTML escapato', () => {
  const h = harness();
  h.saldo('1000');
  h.click('vista', { vista: 'acqua' });
  h.node('#impegno-nome').value = '<img src=x onerror=alert(1)>'; h.node('#impegno-importo').value = '300'; h.node('#impegno-data').value = '2027-02-10';
  h.invia('form-impegno');
  for (const v of ['acqua', 'home', 'scadenze']) {
    h.click('vista', { vista: v });
    assert.doesNotMatch(h.html(), /<img/);
  }
  h.click('vista', { vista: 'acqua' });
  assert.match(h.html(), /&lt;img src=x onerror=alert\(1\)&gt;/);
});

test('scadenze: modifica importo, termina ed elimina con annullamento', () => {
  const h = harness();
  h.saldo('1000');
  h.click('nuova-scadenza');
  h.registra('10', { data: '2026-11-01', nota: 'Palestra' });
  h.click('nuova-scadenza');
  h.registra('50', { data: '2027-01-10', nota: 'Corso' });
  const [palestra, corso] = h.api.dati.ricorrenze;
  h.click('modifica-ricorrenza', { id: palestra.id });
  assert.match(h.html(), /Modifica scadenza/);
  // Il campo data è precompilato con la data della scadenza (nessun pagamento: si potrebbe spostare).
  h.node('#importo').value = '12'; h.node('#nota').value = 'Palestra'; h.node('#fine').value = ''; h.node('#data').value = '2026-11-01';
  h.invia('form-movimento');
  assert.equal(h.api.dati.ricorrenze[0].importoCents, 1200);
  assert.equal(h.api.dati.ricorrenze[0].inizio, '2026-11-01', 'date e cadenza invariate');
  // Spostare la data del corso (non ancora pagato) in avanti.
  h.click('modifica-ricorrenza', { id: corso.id });
  assert.match(h.testo(), /Puoi spostare la data finché non ci sono pagamenti/);
  h.node('#importo').value = '50'; h.node('#nota').value = 'Corso'; h.node('#data').value = '2027-02-15';
  h.invia('form-movimento');
  assert.equal(h.api.dati.ricorrenze[1].inizio, '2027-02-15');
  h.click('termina-ricorrenza', { id: palestra.id });
  assert.equal(h.api.dati.ricorrenze[0].fine, OGGI);
  h.click('elimina-ricorrenza', { id: corso.id });
  assert.equal(h.api.dati.ricorrenze.length, 1);
  h.click('annulla');
  assert.equal(h.api.dati.ricorrenze.length, 2);
});

test('conversione da localStorage v3: scadenze e saldo riattivati, chiave v3 intatta per il rollback', () => {
  const raw = JSON.stringify({ ...backupV3, storageRevision: 4 });
  const h = harness({ [V3]: raw });
  assert.equal(h.storage.get(V3), raw);
  const salvato = JSON.parse(h.storage.get(KEY));
  assert.equal(salvato.schemaVersion, 5); assert.equal(salvato.storageRevision, 1);
  assert.deepEqual({ ...salvato, storageRevision: undefined }, { ...modello.migraDati(backupV3, OGGI), storageRevision: undefined });
  assert.match(h.testo(), /Saldo disponibile 1081,63 €/);
  assert.match(h.testo(), /Bolletta luce nuova tariffa/);
  const h2 = harness(Object.fromEntries(h.storage));
  assert.equal(h2.storage.get(KEY), h.storage.get(KEY), 'riapertura senza riconversione');
});

test('conversione dalla chiave v4 e dalla legacy v1', () => {
  const v4 = { schemaVersion: 4, storageRevision: 3, profilo: { nome: 'Anna' }, categorie: { spesa: ['Casa'], risparmio: ['Fondo'], entrata: ['Altro'] }, movimenti: [{ id: 'a', tipo: 'spesa', importoCents: 100, categoria: 'Casa', data: '2026-11-01' }], archivioV3: null };
  const h = harness({ [V4]: JSON.stringify(v4) });
  assert.equal(h.api.dati.movimenti.length, 1); assert.ok(h.storage.has(V4)); assert.ok(h.storage.has(KEY));
  const h1 = harness({ [V1]: JSON.stringify({ schemaVersion: 1, profile: { name: 'Bea', type: 'single' }, deadlines: [] }) });
  assert.deepEqual(h1.api.dati.profilo, { nome: 'Bea' });
});

test('orologio indietro: entro 2 giorni l’app si apre usando la data dei dati, oltre spiega e permette di esportare', async () => {
  // Movimento registrato «domani» (es. prima di un viaggio verso ovest): il dispositivo segna ancora il 18.
  const domani = '2026-11-19';
  let d = modello.impostaConto(modello.datiVuoti(), { saldoCents: 100000, data: domani, sogliaCents: 0 }, domani);
  d = modello.aggiungiMovimento(d, { id: 'caffe', tipo: 'spesa', importoCents: 150, categoria: 'Svago', data: domani }, domani);
  const h = harness({ [KEY]: v5(d) });
  assert.match(h.testo(), /Saldo disponibile 998,50 €/); assert.match(h.testo(), /Dettagli del saldo Dal saldo del 19 nov/);
  assert.match(h.toast(), /data di questo dispositivo è indietro .* usa il 19 nov/);
  h.click('vista', { vista: 'registra' });
  h.registra('2', { data: domani, nota: 'Giornale' });
  assert.equal(h.api.dati.movimenti.length, 2, 'si salva con la data dei dati');
  // Cinque giorni avanti: non si indovina. Nessuna scrittura, spiegazione, copia esportabile.
  const avanti = '2026-11-23';
  const lontano = v5(modello.impostaConto(modello.datiVuoti(), { saldoCents: 5000, data: avanti, sogliaCents: 0 }, avanti));
  const h2 = harness({ [KEY]: lontano });
  assert.match(h2.testo(), /Non riesco ad aprire i dati Questo dispositivo segna il 18 nov , ma i dati salvati arrivano al 23 nov : la data del dispositivo sembra indietro/);
  assert.doesNotMatch(h2.html(), /data-action="scegli-backup"/, 'con l’orologio indietro non si propone di sovrascrivere i dati');
  h2.click('esporta-grezzi');
  const copia = JSON.parse(await h2.blob().text());
  assert.equal(copia.app, 'Scadenzario'); assert.equal(copia.conto.data, avanti);
  assert.equal(h2.storage.get(KEY), lontano, 'nessuna scrittura');
  // Backup con date oltre la tolleranza: rifiutato con spiegazione, dati intatti.
  const h3 = harness();
  h3.saldo('10');
  await h3.api.restoreBackup(file({ app: 'Scadenzario', ...JSON.parse(lontano) }));
  assert.match(h3.toast(), /Backup non importato: contiene date fino al 23 nov, ma questo dispositivo segna il 18 nov/);
  assert.equal(modello.saldoAttuale(h3.api.dati), 1000);
});

test('archivio locale corrotto o malevolo: errore leggibile, nessuna scrittura, escaping del messaggio', () => {
  for (const raw of ['{', JSON.stringify({ schemaVersion: 5, storageRevision: 1, movimenti: '<img src=x onerror=alert(1)>' }), JSON.stringify({ schemaVersion: 5 })]) {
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
  h.click('vista', { vista: 'registra' });
  h.registra('9,99', { nota: 'Caffè' });
  h.click('esporta');
  const esportato = JSON.parse(await h.blob().text());
  assert.equal(esportato.app, 'Scadenzario'); assert.equal(esportato.schemaVersion, 5); assert.equal(esportato.movimenti[0].nota, 'Caffè');
  await h.api.restoreBackup(file(backupV3));
  assert.deepEqual(JSON.parse(JSON.stringify(h.api.dati)), modello.migraDati(backupV3, OGGI));
  assert.equal(h.api.vista, 'home');
  h.click('esporta');
  const secondo = JSON.parse(await h.blob().text());
  const h2 = harness();
  await h2.api.restoreBackup(file(secondo));
  assert.deepEqual(h2.api.dati, h.api.dati);
  assert.deepEqual(h2.api.dati.archivioV3.deadlines, backupV3.deadlines);
});

test('backup non valido, malevolo, di conflitto o rifiutato non sovrascrive i dati', async () => {
  const h = harness();
  h.saldo('10');
  const prima = h.storage.get(KEY);
  for (const contenuto of ['non json', { app: 'Altro', schemaVersion: 5 }, { ...backupV3, schemaVersion: 9 },
    { ...backupV3, planner: { ...backupV3.planner, balanceDate: '<img src=x onerror=1>' } }, { app: 'Scadenzario', conflictDraft: true, ...h.api.dati }]) {
    await h.api.restoreBackup(file(contenuto));
    assert.equal(h.storage.get(KEY), prima);
  }
  await h.api.restoreBackup({ size: 6 * 1024 * 1024, text: async () => '{}' });
  h.risposte.confirm = false;
  await h.api.restoreBackup(file(backupV3));
  assert.equal(h.storage.get(KEY), prima);
});

test('sicurezza: categorie, note, nomi di scadenze e profilo con HTML sempre escapati in tutte le viste', () => {
  const h = harness({}, { prompt: '<img src=x onerror=alert(1)>' });
  h.saldo('100');
  h.click('vista', { vista: 'registra' });
  h.click('nuova-categoria', { gruppo: 'spesa' });
  h.registra('1', { nota: '<script>alert(1)</script>' });
  h.click('ripete', { mesi: '1' });
  h.registra('2', { data: '2026-11-25', nota: '<svg onload=alert(1)>' });
  h.node('#profilo-nome').value = '"><svg onload=alert(1)>';
  h.invia('form-profilo');
  for (const vista of ['home', 'registra', 'scadenze', 'report', 'impostazioni']) {
    h.click('vista', { vista });
    assert.doesNotMatch(h.html(), /<img|<script|<svg onload/, vista);
    assert.match(h.html(), /&lt;(img src=x|svg onload)/, vista);
  }
});

test('modifica ed eliminazione di un movimento con un tocco, con annullamento', () => {
  const h = harness();
  h.click('vista', { vista: 'registra' });
  h.registra('10');
  const id = h.api.dati.movimenti[0].id;
  h.click('modifica', { id });
  assert.equal(h.api.bozza.importo, '10,00'); assert.match(h.html(), /Modifica movimento/);
  h.registra('11,5');
  assert.equal(h.api.dati.movimenti.length, 1); assert.equal(h.api.dati.movimenti[0].importoCents, 1150);
  h.click('elimina', { id });
  assert.equal(h.api.dati.movimenti.length, 0);
  h.click('annulla');
  assert.equal(h.api.dati.movimenti[0].importoCents, 1150);
});

test('backup e archiviazione: promemoria in Home dopo 5 salvataggi, sparisce dopo l’esportazione; permanente richiesta una volta', async () => {
  let richieste = 0;
  const h = harness({}, { storage: { persisted: async () => false, persist: async () => { richieste += 1; return true; } } });
  h.saldo('1000');
  h.click('vista', { vista: 'registra' });
  for (const importo of ['1', '2', '3']) h.registra(importo);
  h.click('vista', { vista: 'home' });
  assert.doesNotMatch(h.testo(), /Backup:/, '4 salvataggi: ancora nessun promemoria');
  h.click('vista', { vista: 'registra' }); h.registra('4');
  h.click('vista', { vista: 'home' });
  assert.match(h.testo(), /Backup: Non hai ancora un backup dei tuoi dati\. I dati stanno solo in questo browser\. Esporta ora/);
  h.click('esporta');
  assert.match(h.toast(), /conservalo fuori dal telefono/);
  assert.doesNotMatch(h.testo(), /Backup:/);
  assert.deepEqual(JSON.parse(h.storage.get('scadenzario.pwa.ultimo-backup')), { data: OGGI, revisione: 5 });
  await new Promise(r => setImmediate(r));
  assert.equal(richieste, 1, 'archiviazione permanente chiesta una sola volta');
  h.click('vista', { vista: 'impostazioni' });
  assert.match(h.testo(), /Ultimo backup: 18 nov \(oggi\), nessuna modifica dopo\. Archiviazione permanente attiva/);
  // La cancellazione totale dimentica anche la data dell’ultimo backup.
  h.risposte.prompt = 'CANCELLA';
  h.click('cancella-tutto');
  assert.equal(h.storage.has('scadenzario.pwa.ultimo-backup'), false);
});

test('Annulla resta 10 secondi e il tempo si ferma mentre il messaggio è in uso; gli altri messaggi 3 secondi', () => {
  const h = harness();
  h.saldo('1000');
  h.click('vista', { vista: 'registra' });
  h.registra('5');
  const ultimo = () => h.timer.filter(t => t.attivo).at(-1);
  assert.equal(ultimo().ms, 3000);
  const [m] = h.api.dati.movimenti;
  h.click('elimina', { id: m.id });
  assert.equal(ultimo().ms, 10000, 'con Annulla: 10 secondi');
  const toast = h.node('creato-0');
  toast.ascoltatori.focusin();
  assert.equal(h.timer.filter(t => t.attivo).length, 0, 'col focus sul messaggio il tempo è fermo');
  toast.ascoltatori.focusout();
  assert.equal(ultimo().ms, 10000, 'uscendo riparte');
  toast.ascoltatori.pointerenter();
  h.click('annulla');
  assert.equal(ultimo().ms, 3000, 'un nuovo messaggio riparte pulito anche se il precedente era in uso');
});

test('Home a 3 mesi fissi: il periodo scelto in Scadenze non cambia il saldo previsto', () => {
  const h = harness();
  h.saldo('1000');
  h.click('vista', { vista: 'scadenze' });
  h.click('periodo', { mesi: '12' });
  assert.match(h.testo(), /Scadenze fino al 18 nov 2027/);
  h.click('vista', { vista: 'home' });
  assert.match(h.testo(), /Saldo previsto al 18 feb 2027/);
});

test('backup con «Salva con nome»: segnato solo se il file è scritto; annullare lascia il promemoria', async () => {
  const scritti = [];
  let annulla = true;
  const picker = async () => { if (annulla) { const e = new Error('annullato'); e.name = 'AbortError'; throw e; }
    return { createWritable: async () => ({ write: async t => scritti.push(t), close: async () => {} }) }; };
  const h = harness({}, { showSaveFilePicker: picker });
  h.saldo('1000');
  await h.api.exportBackup();
  assert.match(h.toast(), /Backup non salvato: nessun file scelto/);
  assert.equal(h.storage.has('scadenzario.pwa.ultimo-backup'), false);
  annulla = false;
  await h.api.exportBackup();
  assert.equal(JSON.parse(scritti[0]).app, 'Scadenzario');
  assert.match(h.toast(), /Backup esportato/);
  assert.deepEqual(JSON.parse(h.storage.get('scadenzario.pwa.ultimo-backup')), { data: OGGI, revisione: 1 });
});

test('conflitto tra schede: evento storage blocca i salvataggi senza sovrascrivere', () => {
  const h = harness();
  h.saldo('1');
  const altra = v5(modello.datiVuoti(), 9);
  h.storage.set(KEY, altra);
  h.saldo('2');
  assert.equal(h.storage.get(KEY), altra); assert.equal(h.api.dati.conto.saldoCents, 100);
  const h2 = harness();
  h2.storage.set(KEY, altra);
  h2.listeners.window.storage({ key: KEY });
  assert.equal(h2.api.bloccato, true);
});

test('quota piena o browser senza Web Lock: nessun dato cambiato', () => {
  const h = harness();
  h.click('vista', { vista: 'registra' });
  h.quotaPiena();
  h.registra('3');
  assert.equal(h.api.dati.movimenti.length, 0); assert.match(h.node('#errore-movimento').textContent, /quota esaurita/);
  const h2 = harness({}, { senzaLock: true });
  h2.saldo('3');
  assert.equal(h2.storage.has(KEY), false);
});

test('report: entrate, spese, SALDO del mese, categorie, 6 mesi in SVG e filtro per categoria', () => {
  const h = harness();
  h.click('vista', { vista: 'registra' });
  h.click('tipo', { tipo: 'entrata' }); h.registra('2000');
  h.click('tipo', { tipo: 'spesa' }); h.click('categoria', { categoria: 'Casa' }); h.registra('700');
  h.click('categoria', { categoria: 'Svago' }); h.registra('300');
  h.click('tipo', { tipo: 'risparmio' }); h.registra('400');
  h.click('tipo', { tipo: 'spesa' }); h.registra('50', { data: '2026-10-05' });
  h.click('vista', { vista: 'report' });
  const testo = h.testo();
  assert.match(testo, /Novembre 2026/);
  assert.match(testo, /Entrate 2000,00 €/); assert.match(testo, /Spese 1000,00 €/);
  assert.match(testo, /Saldo del mese 600,00 € hai tenuto il 50% delle entrate Entrate 2000,00 € Spese 1000,00 € Accantonati 400,00 €/);
  // «Risparmio» è anche il nome di un'area della barra: qui conta che non compaia come categoria nel report.
  assert.doesNotMatch(testo.replace('Home Scadenze Risparmio Movimenti', ''), /Risparmio/);
  assert.match(h.html(), /<svg class="grafico"/); assert.match(h.html(), /class="barra" style="width:100\.0%"/);
  h.click('filtra', { categoria: 'Svago' });
  assert.doesNotMatch(h.html().split('titolo-elenco')[1], /data-action="modifica"[^>]*Casa/);
  h.click('mese', { delta: '-1' });
  assert.match(h.html(), /Ottobre 2026/);
});

test('cancellazione dati: doppia conferma, poi rimuove anche le chiavi precedenti', () => {
  const h = harness({ [V3]: JSON.stringify(backupV3) }, { prompt: 'no' });
  h.click('cancella-tutto');
  assert.equal(h.api.dati.movimenti.length, 5);
  h.risposte.prompt = 'CANCELLA';
  h.click('cancella-tutto');
  assert.equal(h.api.dati.movimenti.length, 0); assert.equal(h.api.dati.ricorrenze.length, 0); assert.equal(h.api.dati.conto, null);
  assert.equal(h.storage.has(V3), false);
});

test('shell: build, worker e pagine pubblicano solo la PWA', async () => {
  const [index, worker, pagine, release] = await Promise.all(['index.html', 'service-worker.js', 'scripts/build-pages.mjs', 'assets/shell/release.json'].map(f => readFile(new URL(f, radice), 'utf8')));
  assert.match(index, /data-scadenzario-runtime=/);
  assert.match(worker, /scadenzario-shell-v18-/);
  assert.doesNotMatch(worker + pagine, /radar|benefits|catalog/);
  assert.ok(JSON.parse(release).files.some(f => f.path === './movimenti.js'));
});

test('shell: index.html generato dal template, CSP con hash esatto dello script in linea, nessuna risorsa esterna', async () => {
  const { createHash } = await import('node:crypto');
  const [index, template] = await Promise.all(['index.html', 'index.template.html'].map(f => readFile(new URL(f, radice), 'utf8')));
  assert.match(template, /<script src="\.\/app\.js" type="module"><\/script>/);
  assert.ok(template.split('\n').length < 40, 'il template resta leggibile');
  const csp = index.match(/<meta http-equiv="Content-Security-Policy" content="([^"]+)">/)?.[1];
  assert.ok(csp, 'CSP presente');
  assert.ok(index.indexOf('<meta charset="utf-8">') < index.indexOf('Content-Security-Policy'), 'charset prima di tutto');
  for (const regola of ["default-src 'self'", "object-src 'none'", "base-uri 'none'", "form-action 'none'", "connect-src 'self'"]) assert.ok(csp.includes(regola), regola);
  const script = index.match(/<script type="module" data-scadenzario-runtime="[^"]+">([\s\S]*?)<\/script>/)[1];
  assert.ok(csp.includes(`'sha256-${createHash('sha256').update(script).digest('base64')}'`), 'hash dello script in linea');
  assert.doesNotMatch(index, /<(?:script|link)[^>]+(?:src|href)="https?:/, 'nessuna risorsa da altri domini');
});

test('bundle generato app.js: avvio senza errori in console, conversione v3 e salvataggio funzionanti', async () => {
  const bundle = await readFile(new URL('app.js', radice), 'utf8');
  const h = harness({ [V3]: JSON.stringify(backupV3) }, {}, bundle);
  assert.deepEqual(h.erroriConsole, []);
  assert.equal(h.api.dati.ricorrenze.length, 5);
  h.click('vista', { vista: 'registra' });
  h.registra('4,20');
  assert.equal(JSON.parse(h.storage.get(KEY)).movimenti.length, 6);
  h.click('vista', { vista: 'report' });
  assert.match(h.html(), /Novembre 2026/);
});

// ---- Step 3: scadenza da QR code e pagamento fuori dall'app ----------------
const QR_PAGOPA = 'PAGOPA|002|301000000000123456|80001234568|12350';
const conImpegnoDaQr = (opzioni = {}) => {
  const h = harness({}, opzioni);
  h.saldo('1000');
  h.click('vista', { vista: 'acqua' });
  h.click('apri-qr');
  h.node('#qr-testo').value = QR_PAGOPA;
  h.click('leggi-qr');
  return h;
};
const inviaImpegno = (h, nome = 'Multa', data = '2026-12-20') => {
  h.node('#impegno-nome').value = nome; h.node('#impegno-importo').value = '123,50'; h.node('#impegno-data').value = data; h.node('#impegno-gia').value = '';
  h.invia('form-impegno');
};
const attendi = () => new Promise(r => setImmediate(r));

test('QR pagoPA: precompila importo e dati di pagamento, la data la mette l’utente; doppione segnalato', () => {
  const h = harness();
  h.saldo('1000');
  // Dalla Home (nessun impegno): «Da QR code» apre il foglio «Nuova spesa futura» con il pannello aperto.
  assert.match(h.html(), /data-action="apri-qr"/);
  h.click('apri-qr');
  assert.equal(h.api.foglio, 'impegno');
  // Senza BarcodeDetector (iPhone): niente foto, istruzioni per incollare il testo.
  assert.doesNotMatch(h.html(), /id="qr-foto"/);
  assert.match(h.testo(), /non legge il QR da sola/);
  h.node('#qr-testo').value = QR_PAGOPA;
  h.click('leggi-qr');
  assert.match(h.toast(), /controlla nome e importo e indica la scadenza/);
  assert.doesNotMatch(h.html(), /id="qr-testo"/, 'pannello chiuso dopo la lettura');
  assert.match(h.html(), /id="impegno-importo"[^>]*value="123,50"/);
  assert.match(h.html(), /id="impegno-nome"[^>]*value="Avviso pagoPA"/);
  assert.match(h.html(), /id="impegno-data"[^>]*value=""/);
  assert.match(h.testo(), /Codice avviso 3010 0000 0000 1234 56 · Codice fiscale ente 80001234568/);
  assert.match(h.testo(), /il QR non la contiene/);
  assert.match(h.html(), /data-action="ripete-impegno" data-mesi="0" aria-pressed="true"/, 'avvisi: una tantum');
  inviaImpegno(h);
  const r = h.api.dati.ricorrenze.find(x => x.titolo === 'Multa');
  assert.deepEqual({ ...r.pagaCon }, { canale: 'pagopa', codiceAvviso: '301000000000123456', cfEnte: '80001234568' });
  assert.equal(r.importoCents, 12350); assert.equal(r.ogniMesi, 0); assert.equal(r.inizio, '2026-12-20');
  assert.match(h.toast(), /Nel piano: Multa/);
  assert.doesNotMatch(h.html(), /Codice avviso 3010/, 'bozza ripulita dopo il salvataggio');
  // Stesso avviso letto di nuovo: avviso in pagina e conferma prima di aggiungerlo.
  h.click('apri-qr');
  h.node('#qr-testo').value = QR_PAGOPA;
  h.click('leggi-qr');
  assert.match(h.testo(), /già registrato in «Multa»/);
  h.risposte.confirm = false;
  inviaImpegno(h, 'Multa bis');
  assert.equal(h.api.dati.ricorrenze.filter(x => x.pagaCon).length, 1);
  h.click('togli-pagacon');
  assert.doesNotMatch(h.testo(), /già registrato/);
});

test('QR non valido o codici scritti a mano: errori chiari, nessuna modifica ai dati', () => {
  const h = harness();
  h.saldo('1000');
  h.click('vista', { vista: 'acqua' });
  h.click('apri-qr');
  const prima = h.storage.get(KEY);
  h.node('#qr-testo').value = 'https://esempio.it/paga';
  h.click('leggi-qr');
  assert.match(h.node('#errore-qr').textContent, /QR non riconosciuto/);
  h.node('#qr-testo').value = 'PAGOPA|002|301000000000123456|80001234560|100';
  h.click('leggi-qr');
  assert.match(h.node('#errore-qr').textContent, /Codice fiscale dell’ente non valido/);
  h.node('#qr-avviso').value = '1234'; h.node('#qr-cf').value = '80001234568';
  h.click('usa-avviso');
  assert.match(h.node('#errore-qr').textContent, /18 cifre/);
  h.node('#qr-avviso').value = '3010 0000 0000 1234 56';
  h.click('usa-avviso');
  assert.match(h.testo(), /Codice avviso 3010 0000 0000 1234 56/);
  assert.equal(h.storage.get(KEY), prima, 'leggere un QR non salva nulla');
  h.click('apri-qr'); h.click('chiudi-qr');
  assert.doesNotMatch(h.html(), /id="qr-testo"/);
});

test('QR bonifico con testo malevolo: beneficiario sempre escapato, anche nel pannello Paga', () => {
  const h = harness();
  h.saldo('1000');
  h.click('vista', { vista: 'acqua' });
  h.click('apri-qr');
  h.node('#qr-testo').value = 'BCD\n002\n1\nSCT\n\n<img src=x onerror=alert(1)>\nIT60X0542811101000000123456\nEUR80.00\n\n\n"><script>x</script>';
  h.click('leggi-qr');
  assert.doesNotMatch(h.html(), /<img src=x|<script>/);
  assert.match(h.html(), /&lt;img src=x onerror=alert\(1\)&gt;/);
  h.node('#impegno-nome').value = '<img src=x onerror=alert(1)>'; h.node('#impegno-importo').value = '80'; h.node('#impegno-data').value = '2027-01-10'; h.node('#impegno-gia').value = '';
  h.invia('form-impegno');
  const r = h.api.dati.ricorrenze.find(x => x.pagaCon?.canale === 'bonifico');
  assert.equal(r.pagaCon.iban, 'IT60X0542811101000000123456');
  h.click('paga', { id: r.id });
  assert.match(h.testo(), /Bonifico/);
  assert.doesNotMatch(h.html(), /<img src=x|<script>/);
  assert.doesNotMatch(h.html(), /checkout\.pagopa/, 'bonifico: nessun link esterno');
});

test('Paga: dati da copiare, link ufficiale pagoPA, «Ho pagato» registra il pagamento dal fondo', async () => {
  const copiati = [];
  const h = conImpegnoDaQr({ clipboard: { writeText: async v => { copiati.push(v); } } });
  inviaImpegno(h);
  const r = h.api.dati.ricorrenze.find(x => x.titolo === 'Multa');
  assert.match(h.html(), new RegExp(`data-action="paga" data-id="${r.id}"`));
  h.click('vista', { vista: 'scadenze' });
  // In Scadenze «Paga» sta fra le azioni del «⋯» della riga.
  const riga = h.html().match(new RegExp(`data-action="azioni-riga" data-riga="(${r.id}\\|[^"]+)"`))[1];
  h.click('azioni-riga', { riga });
  assert.match(h.html(), new RegExp(`data-action="paga" data-id="${r.id}"`));
  h.click('paga', { id: r.id });
  const html = h.html(), testo = h.testo();
  assert.match(testo, /Paga: Multa Avviso pagoPA · scadenza 20 dic/);
  assert.match(html, /href="https:\/\/checkout\.pagopa\.it\/" target="_blank" rel="noopener noreferrer"/);
  assert.match(testo, /L’app non esegue pagamenti/);
  assert.match(testo, /Importo 123,50 €/);
  h.click('copia', { valore: '301000000000123456', etichetta: 'Codice avviso' });
  await attendi();
  assert.deepEqual(copiati, ['301000000000123456']);
  assert.match(h.toast(), /Codice avviso copiato/);
  // Accantono, poi «Ho pagato»: l'importo esce dal fondo e il pannello si chiude.
  h.click('accantona-impegno', { id: r.id });
  h.click('paga', { id: r.id });
  h.click('pagata', { id: r.id, chiave: '2026-12-20' });
  assert.ok(h.api.dati.movimenti.some(m => m.serieId === r.id && m.chiave === '2026-12-20'));
  assert.match(h.toast(), /Pagata: Multa .* dal fondo/);
  assert.doesNotMatch(h.testo(), /Paga: Multa/);
  // Id sconosciuto o senza dati di pagamento: nessun pannello.
  h.click('paga', { id: 'non-esiste' });
  assert.doesNotMatch(h.html(), /class="card pagamento"/);
});

test('Paga senza appunti disponibili: messaggio per copiare a mano; dati rimovibili da Modifica', () => {
  const h = conImpegnoDaQr();
  inviaImpegno(h);
  const r = h.api.dati.ricorrenze.find(x => x.titolo === 'Multa');
  h.click('paga', { id: r.id });
  h.click('copia', { valore: '80001234568', etichetta: 'Codice fiscale ente' });
  assert.match(h.toast(), /Copia non riuscita: tieni premuto/);
  h.click('chiudi-pagamento');
  assert.doesNotMatch(h.html(), /class="card pagamento"/);
  h.click('modifica-ricorrenza', { id: r.id });
  assert.match(h.testo(), /Dati per pagare: Avviso pagoPA/);
  h.risposte.confirm = false;
  h.click('rimuovi-pagacon', { id: r.id });
  assert.ok(h.api.dati.ricorrenze.find(x => x.id === r.id).pagaCon);
  h.risposte.confirm = true;
  h.click('rimuovi-pagacon', { id: r.id });
  assert.equal(h.api.dati.ricorrenze.find(x => x.id === r.id).pagaCon, undefined);
  assert.match(h.toast(), /Dati di pagamento rimossi/);
});

test('foto del QR con BarcodeDetector (Android): lettura riuscita, foto senza QR, errore del browser', async () => {
  let risultato = [{ rawValue: QR_PAGOPA }];
  class BarcodeDetector { constructor(o) { assert.deepEqual([...o.formats], ['qr_code']); } async detect() { if (risultato === 'errore') throw new Error('x'); return risultato; } }
  const h = harness({}, { BarcodeDetector, createImageBitmap: async () => ({ close() {} }) });
  h.saldo('1000');
  h.click('vista', { vista: 'acqua' });
  h.click('apri-qr');
  assert.match(h.html(), /id="qr-foto"[^>]*accept="image\/\*" capture="environment"/);
  const scatta = async () => { h.listeners.document.change({ target: { id: 'qr-foto', files: [{}] } }); await attendi(); };
  risultato = [];
  await scatta();
  assert.match(h.node('#errore-qr').textContent, /Nessun QR trovato/);
  risultato = 'errore';
  await scatta();
  assert.match(h.node('#errore-qr').textContent, /Non riesco a leggere la foto/);
  risultato = [{ rawValue: QR_PAGOPA }];
  await scatta();
  assert.match(h.html(), /id="impegno-importo"[^>]*value="123,50"/);
  // Il change di altri input non attiva la lettura.
  h.listeners.document.change({ target: { id: 'altro', files: [{}] } });
});

test('Home: subito i dati chiave (da mettere da parte, prossima scadenza), dettagli del saldo raccolti', () => {
  const base = modello.impostaConto(modello.datiVuoti(), { saldoCents: 200000, data: OGGI, sogliaCents: 0 }, OGGI);
  // Senza piano: invito a programmare le spese certe; nessuna scadenza nei 3 mesi.
  let h = harness({ [KEY]: v5(base) });
  assert.match(h.testo(), /Saldo disponibile 2000,00 € Da mettere da parte — Programma le spese certe › Prossima scadenza — nessuna fino al/);
  assert.match(h.html(), /<details class="dettagli-saldo" id="dettagli-saldo"><summary>Dettagli del saldo<\/summary>/);
  // Con una spesa ricorrente e una spesa futura nel piano: cifra da versare e prossima scadenza con i giorni.
  let dati = modello.aggiungiRicorrenza(base, { id: 'luce', tipo: 'spesa', titolo: 'Luce', importoCents: 8000, categoria: 'Bollette', inizio: '2026-11-19', ogniMesi: 1, fine: null, saltate: [] }, OGGI);
  dati = modello.aggiungiRicorrenza(dati, { id: 'stip', tipo: 'entrata', titolo: 'Stipendio', importoCents: 150000, categoria: 'Stipendio', inizio: '2026-11-18', ogniMesi: 1, fine: null, saltate: [] }, OGGI);
  h = harness({ [KEY]: v5(dati) });
  assert.match(h.testo(), /Prossima scadenza 80,00 € Luce · domani ›/);
  h.click('vista', { vista: 'registra' });
  h.click('categoria', { categoria: 'Casa' });
  h.registra('600', { data: '2027-05-18', nota: 'Assicurazione' });
  h.click('vista', { vista: 'home' });
  assert.match(h.testo(), /Da mettere da parte questo mese \d+,\d\d € vedi dove ›/);
  assert.match(h.html(), /class="chiave chiave-attenzione" data-action="sezione" data-vista="acqua" data-sezione="titolo-versare"/);
});

test('barra a macro aree: il sottomenu si apre al tocco, le voci portano a schede, sezioni e azioni', () => {
  const dati = modello.impostaConto(modello.datiVuoti(), { saldoCents: 100000, data: OGGI, sogliaCents: 0 }, OGGI);
  const h = harness({ [KEY]: v5(dati) });
  assert.match(h.testo(), /Home Scadenze Risparmio Movimenti/);
  assert.match(h.html(), /class="scheda scheda-nuovo" data-action="nuovo" aria-label="Nuovo movimento"/);
  assert.doesNotMatch(h.html(), /class="sottomenu"/);
  assert.match(h.html(), /data-area="risparmio" aria-expanded="false" aria-controls="sottomenu"/);
  h.click('area', { area: 'risparmio' });
  assert.match(h.html(), /data-area="risparmio" aria-expanded="true"/);
  assert.match(h.testo(), /Quanto mettere da parte questo mese › Le spese certe nel piano › Fondo imprevisti › \+ Nuova spesa futura ›/);
  assert.ok(h.node('.sottomenu-voce').focused, 'il focus va sulla prima voce');
  // Stessa area: chiude. Esc chiude e rimette il focus sul bottone dell'area.
  h.click('area', { area: 'risparmio' });
  assert.doesNotMatch(h.html(), /class="sottomenu"/);
  h.click('area', { area: 'scadenze' });
  h.listeners.document.keydown({ key: 'Escape' });
  assert.doesNotMatch(h.html(), /class="sottomenu"/);
  assert.ok(h.node('[data-action="area"][data-area="scadenze"]').focused);
  // Sfondo: chiude senza cambiare scheda.
  h.click('area', { area: 'movimenti' }); h.click('chiudi-area');
  assert.equal(h.api.vista, 'home'); assert.doesNotMatch(h.html(), /class="sottomenu"/);
  // Voce con sezione: apre la scheda, porta il focus sul titolo e chiude il sottomenu; l'area risulta corrente.
  h.click('area', { area: 'risparmio' });
  h.click('sezione', { vista: 'acqua', sezione: 'titolo-versare' });
  assert.equal(h.api.vista, 'acqua');
  assert.ok(h.node('#titolo-versare').focused);
  assert.doesNotMatch(h.html(), /class="sottomenu"/);
  assert.match(h.html(), /data-area="risparmio" aria-expanded="false" aria-controls="sottomenu" aria-current="page"/);
  // Sezione non valida: ignorata senza errori. Voce che è un'azione: apre il foglio per accantonare.
  h.click('sezione', { vista: 'acqua', sezione: 'x"]' });
  h.click('area', { area: 'movimenti' }); h.click('accantona');
  assert.equal(h.api.foglio, 'movimento'); assert.equal(h.api.bozza.tipo, 'risparmio');
  assert.doesNotMatch(h.html(), /class="sottomenu"/);
  h.click('chiudi-foglio');
  h.click('sezione', { vista: 'report', sezione: 'titolo-elenco' });
  assert.match(h.html(), /data-area="movimenti"[^>]*aria-current="page"/);
});

test('«+»: foglio dal basso da qualsiasi pagina, categoria più usata, Oggi/Ieri, più opzioni, chiudi e Esc', () => {
  let dati = modello.impostaConto(modello.datiVuoti(), { saldoCents: 100000, data: '2026-11-01', sogliaCents: 0 }, OGGI);
  for (const [i, data] of ['2026-11-10', '2026-11-12', '2026-11-15'].entries()) dati = modello.aggiungiMovimento(dati, { id: `b${i}`, tipo: 'spesa', importoCents: 1000, categoria: 'Bollette', data }, OGGI);
  const h = harness({ [KEY]: v5(dati) });
  h.click('vista', { vista: 'scadenze' });
  h.click('nuovo');
  assert.equal(h.api.foglio, 'movimento'); assert.equal(h.api.vista, 'scadenze', 'la pagina sotto resta quella di prima');
  assert.ok(h.node('#importo').focused >= 1);
  const html = h.html();
  assert.match(html, /role="dialog" aria-modal="true" aria-labelledby="titolo-foglio"/);
  assert.match(html, /<main class="contenuto vista-scadenze" inert>/);
  // Le più usate negli ultimi 90 giorni vengono prima e la prima è già scelta.
  assert.match(h.testo(), /Nuovo movimento × Spesa Entrata Accantona Importo in € Categoria Bollette Casa .* Data Oggi Ieri Altra data Più opzioni/);
  assert.match(h.html(), /data-categoria="Bollette" aria-pressed="true"/);
  assert.doesNotMatch(h.testo(), /Si ripete/, 'nota, ripetizione e piano in «Più opzioni»');
  h.click('data-rapida', { giorni: '1' });
  assert.equal(h.api.bozza.data, '2026-11-17');
  h.click('piu-opzioni');
  assert.match(h.testo(), /Nota \(facoltativa\) Si ripete/);
  h.registra('4,20', { data: '2026-11-17' });
  assert.equal(h.api.foglio, null); assert.equal(h.api.vista, 'scadenze');
  assert.deepEqual(h.api.dati.movimenti.at(-1), { ...h.api.dati.movimenti.at(-1), categoria: 'Bollette', data: '2026-11-17', importoCents: 420 });
  // Chiudi (×, sfondo, Esc): il foglio sparisce e l'importo scritto non resta.
  h.click('nuovo'); h.api.bozza.importo = '9'; h.click('chiudi-foglio');
  assert.equal(h.api.foglio, null); assert.equal(h.api.bozza.importo, '');
  h.click('nuovo'); h.listeners.document.keydown({ key: 'Escape' });
  assert.equal(h.api.foglio, null);
});

test('modifica dal tocco sulla riga: foglio già compilato, Elimina nel foglio con annulla, niente × sulle righe', () => {
  let dati = modello.impostaConto(modello.datiVuoti(), { saldoCents: 100000, data: '2026-11-01', sogliaCents: 0 }, OGGI);
  dati = modello.aggiungiMovimento(dati, { id: 'm1', tipo: 'spesa', importoCents: 2500, categoria: 'Svago', data: '2026-11-16', nota: 'Cinema' }, OGGI);
  const h = harness({ [KEY]: v5(dati) });
  h.click('vista', { vista: 'report' });
  assert.doesNotMatch(h.html(), /riga-elimina/);
  h.click('modifica', { id: 'm1' });
  assert.equal(h.api.foglio, 'movimento');
  assert.match(h.testo(), /Modifica movimento × Spesa Importo in €/);
  assert.match(h.html(), /id="nota"[^>]*value="Cinema"/, 'con una nota le opzioni sono già aperte');
  assert.match(h.html(), /data-action="elimina" data-id="m1">Elimina<\/button><button class="button primario" type="submit">Salva modifiche/);
  h.click('elimina', { id: 'm1' });
  assert.equal(h.api.foglio, null); assert.equal(h.api.dati.movimenti.length, 0); assert.equal(h.api.vista, 'report');
  assert.match(h.toast(), /Eliminato: Spesa 25,00/);
  h.click('annulla');
  assert.equal(h.api.dati.movimenti.length, 1);
});

test('tasto Indietro: chiude prima il foglio o il sottomenu, poi torna alla pagina precedente', () => {
  const dati = modello.impostaConto(modello.datiVuoti(), { saldoCents: 100000, data: OGGI, sogliaCents: 0 }, OGGI);
  const h = harness({ [KEY]: v5(dati) });
  const indietro = vista => h.listeners.window.popstate({ state: vista ? { scadenzario: true, vista } : null });
  h.click('vista', { vista: 'acqua' });
  h.click('nuovo');
  indietro('acqua');
  assert.equal(h.api.foglio, null); assert.equal(h.api.vista, 'acqua');
  h.click('area', { area: 'scadenze' });
  indietro('acqua');
  assert.doesNotMatch(h.html(), /class="sottomenu"/); assert.equal(h.api.vista, 'acqua');
  indietro(null);
  assert.equal(h.api.vista, 'home');
  assert.ok(h.node('main.contenuto h1').focused || h.node('main.contenuto').focused);
});

test('Scadenze compatte: riepilogo in una riga, mesi con totale, «⋯» per Pagata/Salta/Modifica, serie da toccare', () => {
  let dati = modello.impostaConto(modello.datiVuoti(), { saldoCents: 100000, data: OGGI, sogliaCents: 0 }, OGGI);
  dati = modello.aggiungiRicorrenza(dati, { id: 'luce', tipo: 'spesa', titolo: 'Luce', importoCents: 8000, categoria: 'Bollette', inizio: '2026-11-25', ogniMesi: 1, fine: null, saltate: [] }, OGGI);
  dati = modello.aggiungiRicorrenza(dati, { id: 'corso', tipo: 'spesa', titolo: 'Corso', importoCents: 5000, categoria: 'Svago', inizio: '2027-01-10', ogniMesi: 1, fine: null, saltate: [] }, OGGI);
  const h = harness({ [KEY]: v5(dati) });
  h.click('vista', { vista: 'scadenze' });
  const testo = h.testo();
  assert.match(testo, /Uscite ricorrenti 130,00 € in media al mese Entrate ricorrenti 0,00 € in media al mese Da confermare 0/);
  assert.match(testo, /1 mese 3 mesi 6 mesi 1 anno/);
  assert.match(testo, /Novembre 2026 −80,00 € 25 nov Luce Bollette · ricorrente −80,00 € ⋯ Dicembre 2026 −80,00 €/);
  assert.match(h.html(), /<h3 class="mese-gruppo">/);
  assert.doesNotMatch(h.html().split('titolo-attive')[0], /data-action="pagata"/, 'Pagata solo dopo «⋯»');
  h.click('azioni-riga', { riga: 'luce|2026-11-25' });
  assert.match(h.html(), /data-riga="luce\|2026-11-25" aria-expanded="true"/);
  assert.match(h.testo(), /25 nov Luce Bollette · ricorrente −80,00 € ⋯ Pagata Salta Modifica/);
  h.click('azioni-riga', { riga: 'luce|2026-11-25' });
  assert.doesNotMatch(h.testo(), /⋯ Pagata/);
  // Abbonamenti e ricorrenze: la riga apre il foglio della serie, con Termina (iniziata) o Elimina (mai iniziata).
  assert.match(h.testo(), /Abbonamenti e ricorrenze \(2\) Luce Bollette · Ogni mese · prossima 25 nov −80,00 € ›/);
  h.click('modifica-ricorrenza', { id: 'corso' });
  assert.match(h.html(), /data-action="elimina-ricorrenza" data-id="corso">Elimina<\/button>/);
  h.click('elimina-ricorrenza', { id: 'corso' });
  assert.equal(h.api.foglio, null); assert.equal(h.api.dati.ricorrenze.length, 1);
  h.click('annulla');
  assert.equal(h.api.dati.ricorrenze.length, 2);
});

test('Acqua alla gola compatta: prima il mese, nuova spesa futura nel foglio, approfondimenti chiusi che restano aperti', () => {
  const dati = modello.impostaConto(modello.datiVuoti(), { saldoCents: 300000, data: OGGI, sogliaCents: 0 }, OGGI);
  const h = harness({ [KEY]: v5(dati) });
  h.click('vista', { vista: 'acqua' });
  assert.doesNotMatch(h.html(), /id="form-impegno"/, 'il modulo non sta più in fondo alla pagina');
  h.click('nuova-spesa-futura');
  assert.equal(h.api.foglio, 'impegno'); assert.ok(h.node('#impegno-nome').focused);
  assert.match(h.testo(), /Nuova spesa futura × Da QR code Cosa/);
  for (const [nome, importo, data] of [['Bollo', '300', '2027-01-18'], ['Assicurazione', '600', '2027-06-18']]) {
    if (!h.api.foglio) h.click('nuova-spesa-futura');
    h.node('#impegno-nome').value = nome; h.node('#impegno-importo').value = importo; h.node('#impegno-data').value = data; h.node('#impegno-gia').value = '';
    h.invia('form-impegno');
    assert.equal(h.api.foglio, null, 'salvato: il foglio si chiude');
  }
  const testo = h.testo();
  assert.match(testo, /Acqua alla gola Pronti nei fondi 0,00 € coperto il 0% Ancora da coprire 900,00 €/);
  assert.ok(testo.indexOf('Totale da versare') < testo.indexOf('I tuoi impegni'), 'il mese prima degli impegni');
  assert.ok(testo.indexOf('I tuoi impegni') < testo.indexOf('Come mettere da parte'), 'le scelte di fondo dopo');
  assert.match(h.html(), /<details class="card piega" id="piega-quote"><summary><h2 id="titolo-modo-quote">/);
  h.listeners.document.toggle({ target: { id: 'piega-quote', open: true } });
  h.api.render();
  assert.match(h.html(), /id="piega-quote" open>/);
  // Togli dal piano: dal foglio della serie, che poi si chiude.
  const bollo = h.api.dati.ricorrenze.find(r => r.titolo === 'Bollo');
  h.click('modifica-ricorrenza', { id: bollo.id });
  assert.match(h.html(), /data-action="togli-impegno"/);
  h.click('togli-impegno', { id: bollo.id });
  assert.equal(h.api.foglio, null); assert.equal(h.api.dati.ricorrenze.find(r => r.id === bollo.id).fondo, undefined);
});

// Finto Capacitor: plugin nativi in window.Capacitor.Plugins, con risposte asincrone come sul telefono.
function finteApp({ permesso = 'granted' } = {}) {
  const stato = { programmate: [], permesso: 'prompt', ascolta: {}, vibrazioni: 0, scritti: [], condivisi: [] };
  const Plugins = {
    LocalNotifications: {
      getPending: async () => ({ notifications: stato.programmate.map(n => ({ id: n.id })) }),
      cancel: async ({ notifications }) => { const via = new Set(notifications.map(n => n.id)); stato.programmate = stato.programmate.filter(n => !via.has(n.id)); },
      checkPermissions: async () => ({ display: stato.permesso }),
      requestPermissions: async () => { stato.permesso = permesso; return { display: permesso }; },
      schedule: async ({ notifications }) => { stato.programmate.push(...notifications); },
      addListener(evento, fn) { stato.ascolta[evento] = fn; },
    },
    Haptics: { impact: async () => { stato.vibrazioni++; } },
    Filesystem: { writeFile: async v => { stato.scritti.push(v); return { uri: `file:///cache/${v.path}` }; } },
    Share: { share: async v => { stato.condivisi.push(v); } },
  };
  return { stato, Capacitor: { isNativePlatform: () => true, Plugins } };
}
const attendiApp = async () => { for (let i = 0; i < 20; i++) await new Promise(r => setImmediate(r)); };
const eseguiTimer = h => { for (const t of h.timer) if (t.attivo && t.ms === 400) { t.attivo = false; t.fn(); } };

test('app nativa: promemoria con permesso, programmati dal piano, tolti se spenti; tocco sulla notifica apre Scadenze', async () => {
  let dati = modello.impostaConto(modello.datiVuoti(), { saldoCents: 100000, data: OGGI, sogliaCents: 0 }, OGGI);
  dati = modello.aggiungiRicorrenza(dati, { id: 'luce', tipo: 'spesa', titolo: 'Luce', importoCents: 8000, categoria: 'Bollette', inizio: '2026-11-25', ogniMesi: 1, fine: null, saltate: [] }, OGGI);
  const app = finteApp();
  const h = harness({ [KEY]: v5(dati) }, { Capacitor: app.Capacitor });
  // Nel browser la sezione non c'è; nell'app sì, e niente istruzioni per «installare».
  h.click('vista', { vista: 'impostazioni' });
  assert.match(h.testo(), /Promemoria Avvisami il giorno prima di ogni pagamento \(alle 09:00\)/);
  assert.match(h.testo(), /I dati restano solo su questo telefono/);
  assert.doesNotMatch(h.testo(), /Installa/);
  h.click('promemoria');
  await attendiApp();
  assert.equal(h.api.dati.promemoria, true); assert.equal(app.stato.permesso, 'granted');
  assert.match(h.toast(), /Promemoria attivi: ti avviso il giorno prima di ogni pagamento, alle 09:00/);
  eseguiTimer(h); await attendiApp();
  const [primo] = app.stato.programmate;
  assert.equal(primo.title, 'Domani: Luce'); assert.equal(primo.id, 20261125); assert.equal(JSON.stringify(primo.extra), '{"vista":"scadenze"}');
  assert.equal(app.stato.programmate.length, 2, 'novembre e dicembre nei 60 giorni');
  // Pagata: si riprogramma senza quella di novembre; vibrazione leggera.
  h.click('pagata', { id: 'luce', chiave: '2026-11-25' });
  eseguiTimer(h); await attendiApp();
  assert.deepEqual(app.stato.programmate.map(n => n.id), [20261225]);
  assert.ok(app.stato.vibrazioni >= 1);
  // Tocco sulla notifica: si apre Scadenze.
  app.stato.ascolta.localNotificationActionPerformed({ notification: { extra: { vista: 'scadenze' } } });
  assert.equal(h.api.vista, 'scadenze');
  // Spenti: nessuna notifica resta in attesa.
  h.click('vista', { vista: 'impostazioni' });
  h.click('promemoria'); await attendiApp();
  eseguiTimer(h); await attendiApp();
  assert.equal(h.api.dati.promemoria, undefined); assert.deepEqual(app.stato.programmate, []);
});

test('app nativa: permesso negato spiega cosa fare; backup con il pannello Condividi del telefono', async () => {
  const dati = modello.impostaConto(modello.datiVuoti(), { saldoCents: 100000, data: OGGI, sogliaCents: 0 }, OGGI);
  const app = finteApp({ permesso: 'denied' });
  const h = harness({ [KEY]: v5(dati) }, { Capacitor: app.Capacitor });
  h.click('vista', { vista: 'impostazioni' });
  h.click('promemoria'); await attendiApp();
  assert.equal(h.api.dati.promemoria, undefined);
  assert.match(h.toast(), /notifiche sono bloccate: attivale per Scadenzario nelle impostazioni del telefono/);
  await h.api.exportBackup();
  assert.equal(app.stato.scritti[0].path, 'scadenzario-backup-2026-11-18.json'); assert.equal(app.stato.scritti[0].directory, 'CACHE');
  assert.equal(JSON.parse(app.stato.scritti[0].data).app, 'Scadenzario');
  assert.equal(JSON.stringify(app.stato.condivisi[0].files), '["file:///cache/scadenzario-backup-2026-11-18.json"]');
  assert.match(h.toast(), /Backup esportato/);
  assert.equal(h.blob(), null, 'nessun download del browser nell’app');
});

test('domande dell’app al posto delle finestre del browser: Annulla, Esc e Indietro non cambiano nulla, il campo resta ai ridisegni', () => {
  const h = harness({}, { domandeManuali: true });
  h.click('carica-esempio');
  h.click('esci-esempio');
  assert.ok(h.api.dialogo, 'la domanda è aperta');
  assert.match(h.html(), /role="alertdialog"[^>]*aria-labelledby="titolo-dialogo"/);
  assert.match(h.testo(), /Iniziare con i tuoi dati\? .* Cancella e inizia Annulla/);
  assert.match(h.html(), /<main class="contenuto[^"]*" inert>/, 'la pagina dietro è inerte');
  assert.match(h.html(), /class="button primario distruttivo-pieno"/, 'azione distruttiva riconoscibile');
  h.click('dialogo-annulla');
  assert.equal(h.api.dialogo, null); assert.equal(h.api.dati.esempio, true);
  assert.doesNotMatch(h.html(), /alertdialog/);
  h.click('esci-esempio');
  h.listeners.document.keydown({ key: 'Escape', preventDefault() {} });
  assert.equal(h.api.dialogo, null); assert.equal(h.api.dati.esempio, true, 'Esc = Annulla');
  h.click('esci-esempio');
  h.listeners.window.popstate({ state: null });
  assert.equal(h.api.dialogo, null); assert.equal(h.api.dati.esempio, true, 'Indietro chiude solo la domanda');
  assert.equal(h.api.vista, 'home');
  h.click('esci-esempio');
  h.click('dialogo-scelta', { indice: '0' });
  assert.equal(h.api.dati.esempio, undefined, 'la scelta principale esegue l’azione');

  // Domanda con campo sopra il foglio «+»: il foglio resta aperto e inerte, il testo scritto sopravvive ai ridisegni.
  h.saldo('800');
  h.click('nuovo');
  h.click('nuova-categoria', { gruppo: 'spesa' });
  assert.equal(h.api.foglio, 'movimento');
  assert.match(h.html(), /<div class="foglio" role="dialog"[^>]* inert>/);
  assert.match(h.html(), /id="dialogo-campo"[^>]*maxlength="40"/);
  h.api.handleInput({ target: { id: 'dialogo-campo', value: 'Animali' } });
  h.api.render();
  assert.match(h.html(), /id="dialogo-campo" value="Animali"/);
  h.node('#dialogo-campo').value = 'Animali';
  h.invia('form-dialogo');
  assert.equal(h.api.dialogo, null);
  assert.ok(h.api.dati.categorie.spesa.includes('Animali'));
  assert.equal(h.api.foglio, 'movimento', 'il foglio sotto resta aperto');
});
