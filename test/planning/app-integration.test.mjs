// Integrazione senza browser: DOM minimo e storage in memoria, rete sempre disabilitata.
// Cambio intenzionale (Step 21): Fondo (risparmi e spese da preparare), Spese, Storico, Impostazioni; nessun saldo del conto.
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
    window: { innerWidth: 360, addEventListener(tipo, fn) { listeners.window[tipo] = fn; }, confirm: () => risposte.confirm, prompt: () => risposte.prompt, isSecureContext: false, location: { reload() {}, search: opzioni.search ?? '' },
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
    // Dallo Step 21 l'app non chiede più il saldo del conto: resta un passo vuoto nei test scritti prima.
    saldo() {},
  };
  return h;
}
const v5 = (dati, revisione = 1) => JSON.stringify({ ...dati, storageRevision: revisione });
const file = valore => { const text = typeof valore === 'string' ? valore : JSON.stringify(valore); return { size: text.length, text: async () => text }; };

test('primo avvio: benvenuto in 3 passi, dati di esempio esplorabili e rimovibili, poi i dati veri', () => {
  const h = harness();
  assert.match(h.testo(), /Benvenuto in Scadenzario .* Il conto in banca non serve: .* Scegli le spese da preparare : .* Versa ogni mese .* aggiungi bollette e abbonamenti come promemoria: non toccano i risparmi\. \+ Prima spesa da preparare Da QR code Prova con dati di esempio Ripristina un backup/);
  h.click('carica-esempio');
  assert.equal(h.api.dati.esempio, true);
  assert.match(h.toast(), /Dati di esempio caricati/);
  for (const v of ['home', 'registra', 'acqua', 'scadenze', 'report', 'impostazioni']) {
    h.click('vista', { vista: v });
    assert.match(h.testo(), /Stai usando dati di esempio \. Inizia con i tuoi dati/, v);
  }
  h.click('vista', { vista: 'home' });
  assert.match(h.testo(), /Messo da parte 150,00 € di 1.110,00 € · mancano 960,00 € ✓ Mese fatto: 150,00 €/);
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
  assert.match(h.toast(), /aggiungi la prima spesa da preparare/);
  h.click('vista', { vista: 'registra' }); h.registra('8');
  assert.doesNotMatch(h.testo(), /Benvenuto|dati di esempio/);
});

test('scorciatoie del manifest: ?vista= apre la scheda richiesta, valori sconosciuti ignorati', async () => {
  // «acqua» era la pagina del piano: ora apre il Piano, che ne raccoglie i dettagli.
  assert.equal(harness({}, { search: '?vista=acqua' }).api.vista, 'piano');
  assert.equal(harness({}, { search: '?vista=piano' }).api.vista, 'piano');
  assert.equal(harness({}, { search: '?vista=scadenze' }).api.vista, 'scadenze');
  // «registra» non è più una pagina: apre il foglio del nuovo movimento sopra la Home.
  assert.equal(harness({}, { search: '?vista=registra' }).api.foglio, 'movimento');
  assert.equal(harness({}, { search: '?vista=<script>' }).api.vista, 'home');
  const manifest = JSON.parse(await readFile(new URL('manifest.webmanifest', radice), 'utf8'));
  for (const s of manifest.shortcuts) assert.match(s.url, /^\.\/\?vista=(registra|prepara|home|scadenze)$/);
  assert.equal(harness({}, { search: '?vista=prepara' }).api.foglio, 'impegno');
  // Le app native hanno le stesse scorciatoie, con gli stessi nomi e nello stesso ordine.
  const leggi = f => readFile(new URL(f, radice), 'utf8'), nomi = (testo, re) => [...testo.matchAll(re)].map(m => m[1]);
  const sito = manifest.shortcuts.map(s => s.url.split('=')[1]);
  assert.deepEqual(nomi(await leggi('android/app/src/main/res/xml/shortcuts.xml'), /scadenzario:\/\/(\w+)"/g), sito);
  assert.deepEqual(nomi(await leggi('ios/App/App/Info.plist'), /ItemType<\/key>\s*<string>(\w+)</g), sito);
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

test('prima apertura: nessun saldo del conto da inserire; il Fondo parte da zero dopo la prima spesa da preparare', () => {
  const h = harness();
  assert.equal(h.api.vista, 'home');
  assert.doesNotMatch(h.html(), /id="form-conto"|id="saldo"/);
  assert.doesNotMatch(h.testo(), /saldo del conto|saldo in banca/i);
  h.click('nuova-spesa-futura');
  assert.equal(h.api.foglio, 'impegno');
  h.node('#impegno-nome').value = 'Bollo'; h.node('#impegno-importo').value = '240'; h.node('#impegno-data').value = '2027-11-10';
  h.invia('form-impegno');
  assert.equal(h.api.dati.conto, null);
  assert.equal(h.api.dati.avvio, OGGI, 'la data di partenza è il primo inserimento');
  assert.match(h.testo(), /Messo da parte 0,00 € di 240,00 € · mancano 240,00 € Questo mese 19,46 €/);
  assert.match(h.html(), /data-action="accantona-piano">Versa 19,46\s€/);
  assert.equal(JSON.parse(h.storage.get(KEY)).storageRevision, 1);
});

test('spese e entrate di tutti i giorni non toccano quanto è messo da parte', () => {
  const h = harness();
  h.click('accantona');
  h.click('categoria', { categoria: 'Vacanze' }); h.registra('100');
  h.click('vista', { vista: 'registra' }); h.click('tipo', { tipo: 'spesa' });
  h.registra('10');
  h.click('vista', { vista: 'registra' }); h.click('tipo', { tipo: 'entrata' }); h.registra('1500');
  assert.match(h.testo(), /Messo da parte 100,00 €/);
  assert.deepEqual(modello.riepilogoRisparmi(h.api.dati, OGGI).messoDaParteCents, 10000);
});

test('registra una spesa: importo + invio, form svuotato, focus sull’importo, fondo invariato', () => {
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
  assert.equal(modello.riepilogoRisparmi(h.api.dati, OGGI).messoDaParteCents, 0, 'una spesa normale non tocca il fondo');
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

test('Fondo: solo i pagamenti della settimana (al massimo 3), elenco completo in Spese', () => {
  const h = harness();
  h.click('registra-tipo', { tipo: 'entrata' });
  assert.equal(h.api.foglio, 'movimento'); assert.equal(h.api.bozza.tipo, 'entrata'); assert.equal(h.api.bozza.ripete, 0);
  h.click('registra-tipo', { tipo: 'spesa' });
  assert.equal(h.api.bozza.tipo, 'spesa');
  for (const [nota, data] of [['Netflix', '2026-11-19'], ['Palestra', '2026-11-20'], ['Musica', '2026-11-22'], ['Cloud', '2026-11-25'], ['Giornale', '2026-11-28']]) {
    h.click('nuova-scadenza'); h.click('categoria', { categoria: 'Abbonamenti' });
    h.registra('10', { data, nota });
  }
  h.click('vista', { vista: 'home' });
  const home = h.testo();
  assert.match(home, /Da pagare questa settimana 19 nov Netflix .* 20 nov Palestra .* 22 nov Musica .* Tutte le spese \(4\)/);
  assert.equal(home.match(/ Pagata/g).length, 3, '4 pagamenti entro 7 giorni, sul Fondo solo i primi 3');
  assert.doesNotMatch(home, /Giornale|Uscite programmate|\+ Nuova scadenza/, 'il calendario completo sta in Spese');
  h.click('vista', { vista: 'scadenze' });
  assert.match(h.testo(), /Spese e promemoria Uscite ricorrenti 50,00 € .* Da confermare 0 tutto in ordine Scadenze fino al 18 feb 2027 .* Uscite programmate 150,00 €/);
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

test('abbonamento ricorrente: creato da Registra, compare nel Fondo e in Spese, Pagata e Salta annullabili', () => {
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
  assert.match(h.testo(), /Da pagare questa settimana 20 nov Netflix .* Pagata Tutte le spese/);
  // Il calendario completo per periodo sta nella scheda Scadenze.
  h.click('vista', { vista: 'scadenze' });
  assert.match(h.testo(), /Uscite programmate 41,97 €/, '3 mesi: 20/11, 20/12, 20/1');
  h.click('periodo', { mesi: '1' });
  assert.match(h.testo(), /Uscite programmate 13,99 €/, '1 mese: fino al 18/12');
  h.click('vista', { vista: 'home' });
  h.click('pagata', { id: r.id, chiave: '2026-11-20' });
  assert.deepEqual(h.api.dati.movimenti.map(m => [m.importoCents, m.data, m.serieId, m.chiave]), [[1399, OGGI, r.id, '2026-11-20']]);
  assert.equal(modello.riepilogoRisparmi(h.api.dati, OGGI).messoDaParteCents, 0, 'un promemoria pagato non tocca il fondo');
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

test('scaduta non confermata: sul Fondo «Da confermare», pagata alla data di scadenza', () => {
  const dati = modello.aggiungiRicorrenza({ ...modello.datiVuoti(), avvio: '2026-11-10' },
    { id: 'gas', tipo: 'spesa', titolo: 'Gas', importoCents: 6000, categoria: 'Bollette', inizio: '2026-11-15', ogniMesi: 2, fine: null, saltate: [] }, OGGI);
  const h = harness({ [KEY]: v5(dati) });
  assert.match(h.testo(), /Da confermare \(1\)/);
  assert.match(h.testo(), /Scaduta · Bollette/);
  h.click('pagata', { id: 'gas', chiave: '2026-11-15' });
  assert.equal(h.api.dati.movimenti[0].data, '2026-11-15', 'scaduta: pagamento alla data di scadenza');
  assert.doesNotMatch(h.testo(), /Da confermare/);
  // Le scadenze prima della data di partenza non si chiedono.
  const prima = harness({ [KEY]: v5({ ...dati, avvio: '2026-11-16' }) });
  assert.doesNotMatch(prima.testo(), /Da confermare/);
});

test('entrata ricorrente dal pulsante dedicato: Registra impostato su Entrata, Incassata in Spese', () => {
  const h = harness();
  h.click('nuova-entrata');
  assert.equal(h.api.foglio, 'movimento'); assert.equal(h.api.bozza.tipo, 'entrata'); assert.equal(h.api.bozza.ripete, 1);
  h.click('categoria', { categoria: 'Stipendio' });
  h.registra('1800', { data: '2026-11-27', nota: 'Stipendio' });
  assert.deepEqual(h.api.dati.ricorrenze.map(r => [r.tipo, r.titolo, r.ogniMesi]), [['entrata', 'Stipendio', 1]]);
  h.click('vista', { vista: 'scadenze' });
  assert.match(h.testo(), /27 nov Stipendio Stipendio · ricorrente \+1.800,00 €/);
  assert.match(h.testo(), /Entrate previste 5.400,00 €/);
  assert.match(h.testo(), /Entrate ricorrenti 1.800,00 €/);
  assert.match(h.html(), /data-action="nuova-entrata"/);
});

test('dati delle versioni con il conto: scadenza di un impegno già nel saldo segnalata sul Fondo, chiusura con il fondo e annulla', () => {
  let d = modello.impostaConto(modello.datiVuoti(), { saldoCents: 100000, data: '2026-10-01', sogliaCents: 0 }, '2026-10-01');
  d = modello.aggiungiImpegno(d, { id: 'rata', titolo: 'Rata', importoCents: 12000, categoria: 'Altro', inizio: '2026-11-10', ogniMesi: 12, giaAccantonatoCents: 12000, idAccantonato: 'g' }, '2026-10-01');
  const vecchio = { ...d, conto: { ...d.conto, saldoCents: 70000, data: '2026-11-15', verificato: '2026-11-15', inclusi: [] } };
  const h = harness({ [KEY]: v5(vecchio) });
  assert.match(h.testo(), /Già pagate secondo il vecchio saldo/);
  assert.match(h.testo(), /10 nov Rata 120,00 €/);
  h.click('chiudi-nel-saldo');
  assert.equal(modello.fondoDi(h.api.dati, 'rata'), 0);
  assert.equal(modello.saldoAttuale(h.api.dati), 70000);
  assert.doesNotMatch(h.testo(), /Già pagate secondo il vecchio saldo/);
  h.click('annulla');
  assert.equal(modello.fondoDi(h.api.dati, 'rata'), 12000, 'annulla ripristina il fondo');
  assert.doesNotMatch(h.html(), /correggi-saldo|form-conto/, 'il saldo del conto non si corregge più');
});

test('cifra costante e spese di tutti i giorni nel verdetto: scelta sul Fondo, carta coerente', () => {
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
  assert.match(h.testo(), /Fattibile : entrate previste 1.000,00 € meno le spese di tutti i giorni .* ti restano 50,00 €/, '1000 − 800 € di spese correnti − 150 € del piano');
  const variabile = modello.pianoAccantonamenti(h.api.dati, OGGI).daVersareCents;
  h.click('quote-costanti', { valore: 'si' });
  assert.equal(h.api.dati.quoteCostanti, true);
  const p = modello.pianoAccantonamenti(h.api.dati, OGGI);
  assert.ok(p.daVersareCents < variabile, 'la cifra costante distribuisce il bollo vicino');
  assert.match(h.testo(), new RegExp(`questo mese ${testoPiano(modello.euro(p.cifraMeseCents)).replace('.', '\\.')}`));
  h.click('vista', { vista: 'home' });
  assert.match(h.testo(), new RegExp(`Questo mese ${testoPiano(modello.euro(p.daVersareCents)).replace('.', '\\.')}`), 'la carta del Fondo segue la cifra costante');
  h.click('vista', { vista: 'piano' });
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

test('promemoria stipendio sulla carta del Fondo: prima e dopo l’incasso', () => {
  let d = modello.impostaConto(modello.datiVuoti(), { saldoCents: 100000, data: '2026-11-15', sogliaCents: 0 }, OGGI);
  d = modello.aggiungiRicorrenza(d, { id: 'st', tipo: 'entrata', titolo: 'Pensione', importoCents: 150000, categoria: 'Stipendio', inizio: '2026-10-27', ogniMesi: 1, fine: null, saltate: [] }, OGGI);
  d = modello.aggiungiImpegno(d, { id: 'b', titolo: 'Bollo', importoCents: 30000, categoria: 'Altro', inizio: '2027-01-05', ogniMesi: 12 }, OGGI);
  const h = harness({ [KEY]: v5(d) });
  assert.match(h.testo(), /Questo mese 100,00 € · dopo Pensione \(27 nov\)/);
  h.click('vista', { vista: 'scadenze' });
  h.click('pagata', { id: 'st', chiave: '2026-11-27' });
  h.click('vista', { vista: 'home' });
  assert.match(h.testo(), /Questo mese 100,00 € · Pensione arrivato/);
  assert.doesNotMatch(h.testo(), /dopo Pensione/);
});

test('fondo imprevisti: attivazione con obiettivo suggerito, accantona, Home, non alimentare più e annulla', () => {
  let d = modello.impostaConto(modello.datiVuoti(), { saldoCents: 500000, data: '2026-11-15', sogliaCents: 0 }, OGGI);
  d = modello.aggiungiRicorrenza(d, { id: 'aff', tipo: 'spesa', titolo: 'Affitto', importoCents: 80000, categoria: 'Casa', inizio: '2026-12-05', ogniMesi: 1, fine: null, saltate: [] }, OGGI);
  const h = harness({ [KEY]: v5(d) });
  h.click('vista', { vista: 'acqua' });
  assert.match(h.testo(), /Fondo imprevisti \? Suggerito/, 'la spiegazione si apre con «?»');
  h.click('aiuto', { id: 'imprevisti' });
  assert.match(h.testo(), /Fondo imprevisti \? Una riserva per le spese che non puoi prevedere/);
  h.click('aiuto', { id: 'imprevisti' });
  assert.doesNotMatch(h.testo(), /Una riserva per le spese/);
  assert.match(h.testo(), /Suggerito: 3 mesi di spese \(800,00 € al mese tra fisse e di tutti i giorni\) = 2.400,00 €/);
  h.click('apri-imprevisti');
  assert.match(h.html(), /id="imp-obiettivo"[^>]*value="2400,00"/);
  h.node('#imp-obiettivo').value = '2400'; h.node('#imp-mensile').value = '3000'; h.invia('form-imprevisti');
  assert.match(h.node('#errore-imprevisti').textContent, /non può superare/);
  h.node('#imp-mensile').value = '200'; h.invia('form-imprevisti');
  assert.deepEqual(h.api.dati.imprevisti, { fondo: 'Fondo emergenze', obiettivoCents: 240000, mensileCents: 20000 });
  assert.match(h.testo(), /200,00 € al mese fino all’obiettivo · Questo mese 200,00 €/);
  assert.match(h.testo(), /Fondo imprevisti verso l’obiettivo di 2.400,00 € 200,00 €/);
  h.click('accantona-impegno', { id: 'imprevisti' });
  assert.match(testoPiano(h.toast()), /Versati 200,00 € nel fondo/);
  assert.equal(modello.fondi(h.api.dati.movimenti).find(f => f.nome === 'Fondo emergenze').cents, 20000);
  h.click('vista', { vista: 'home' });
  assert.match(h.testo(), /Messo da parte 200,00 €/, 'il fondo imprevisti fa parte di quanto è messo da parte');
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
  h.click('vista', { vista: 'home' });
  assert.match(h.testo(), /Assicurazione fra 11 mesi 0% 0,00 € di 600,00 € rimandata/);
  h.click('vista', { vista: 'piano' });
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
  assert.match(h.testo(), /Da preparare .* Dentista Dai movimenti · ogni 6 mesi · prossima 8 mar 2027 210,00 € Metti nel piano Non si ripete/);
  assert.match(h.testo(), /Caldaia Dai movimenti · ogni anno · prossima 10 ott 2027 480,00 €/);
  h.click('pianifica-suggerita', { chiave: 'Casa|caldaia' });
  const r = h.api.dati.ricorrenze[0];
  assert.deepEqual([r.titolo, r.importoCents, r.inizio, r.ogniMesi, r.categoria, Boolean(r.fondo)], ['Caldaia', 48000, '2027-10-10', 12, 'Casa', true]);
  assert.doesNotMatch(h.testo(), /Caldaia Dai movimenti/);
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

test('versare: dal Fondo con «Versa o preleva», il totale messo da parte sale e scende; prelievo oltre il fondo rifiutato', () => {
  const h = harness();
  h.saldo('1000', '200');
  h.click('accantona');
  assert.equal(h.api.foglio, 'movimento'); assert.equal(h.api.bozza.tipo, 'risparmio');
  h.click('categoria', { categoria: 'Vacanze' });
  h.registra('300');
  h.click('vista', { vista: 'home' });
  assert.match(h.testo(), /Messo da parte 300,00 €/);
  h.click('vista', { vista: 'registra' });
  h.click('tipo', { tipo: 'prelievo' });
  h.click('categoria', { categoria: 'Vacanze' });
  h.registra('400');
  assert.match(h.node('#errore-movimento').textContent, /sotto zero/);
  h.registra('100');
  assert.equal(modello.riepilogoRisparmi(h.api.dati, OGGI).messoDaParteCents, 20000);
  h.click('vista', { vista: 'home' });
  assert.match(h.testo(), /Messo da parte 200,00 €/);
});

test('Fondo: nuova spesa da preparare, quota del mese, versa e annulla, pagamento dal fondo', () => {
  const h = harness();
  h.click('vista', { vista: 'acqua' });
  assert.equal(h.api.vista, 'piano');
  assert.match(h.testo(), /Scegli prima le spese da preparare\. \+ Spesa da preparare/);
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
  // 6 quote (nov→apr, mese della scadenza compreso): 100 € al mese. «Quanto versare» mostra solo le quote.
  assert.match(h.testo(), /Quanto versare a Novembre 2026 › Da mettere da parte: 100,00 €/);
  assert.match(h.testo(), /Assicurazione auto per il 18 apr 2027 · 6 quote rimaste 100,00 €/);
  // La carta del Fondo in cima: messo da parte, quanto serve e quanto versare questo mese; una riga per spesa.
  h.click('vista', { vista: 'home' });
  assert.match(h.testo(), /Messo da parte 0,00 € di 600,00 € · mancano 600,00 € Questo mese 100,00 € Versa 100,00 €/);
  assert.match(h.testo(), /Spese da preparare \(1\) Assicurazione auto fra 5 mesi 0% 0,00 € di 600,00 € \+100,00 €\/mese/);
  assert.match(h.html(), /aria-label="Assicurazione auto: 0% di 600,00\s€, fra 5 mesi"/);
  h.click('accantona-piano');
  assert.match(testoPiano(h.toast()), /Versati 100,00 € nel fondo/);
  assert.match(h.testo(), /Messo da parte 100,00 € di 600,00 € · mancano 500,00 € ✓ Mese fatto: 100,00 €/);
  h.click('annulla');
  assert.equal(modello.riepilogoRisparmi(h.api.dati, OGGI).messoDaParteCents, 0);
  // Il tocco sulla riga apre il dettaglio: il suo fondo, lo stato e «Versa» per la sola quota.
  h.click('modifica-ricorrenza', { id: r.id });
  assert.match(h.testo(), /Assicurazione auto × 0,00 € di 600,00 € 0% Scade il 18 apr 2027 \(fra 5 mesi\) · .* Versa 100,00 €/);
  h.click('accantona-impegno', { id: r.id });
  assert.match(h.testo(), /100,00 € di 600,00 € 16% .*Coperta al 16%/);
  h.click('chiudi-foglio');
  h.click('vista', { vista: 'piano' });
  assert.match(h.testo(), /Quote di questo mese accantonate/);
  // Pagata in anticipo: 100 € dal fondo, 500 € a parte; annullare toglie anche il prelievo.
  h.click('pagata', { id: r.id, chiave: '2027-04-18' });
  assert.match(testoPiano(h.toast()), /dal fondo 100,00 €, a parte 500,00 €/);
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

test('quanto versare: solo le quote, spese fisse come promemoria, mese selezionabile, entrate solo per la fattibilità', () => {
  const prova = stipendio => {
    const h = harness();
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
  // Novembre: bollo 300/3 (nov, dic, gen) = 100 da versare; l'affitto (800) è solo un promemoria ma pesa sul verdetto.
  assert.match(h.testo(), /Da mettere da parte: 100,00 € .* Spese fisse del mese: 800,00 € \(solo promemoria\) Affitto 20 nov 800,00 €/);
  assert.match(h.testo(), /Fattibile : entrate previste 2.000,00 €, ti restano 1.100,00 €/);
  assert.match(h.testo(), /Resta da versare 100,00 €/);
  // Mese precedente non disponibile; avanti fino a gennaio: ultima quota, poi il bollo si paga dal fondo.
  h.click('mese-acqua', { delta: '-1' });
  assert.match(h.testo(), /Quanto versare a Novembre 2026/);
  for (let i = 0; i < 2; i += 1) h.click('mese-acqua', { delta: '1' });
  assert.match(h.testo(), /Quanto versare a Gennaio 2027/);
  assert.match(h.testo(), /Da mettere da parte: 100,00 €/);
  assert.match(h.testo(), /Bollo scade il 10 gen 2027: ultima quota 100,00 €/);
  // Febbraio: nuovo ciclo per gennaio 2028, 12 quote da 25 €.
  h.click('mese-acqua', { delta: '1' });
  assert.match(h.testo(), /Da mettere da parte: 25,00 €/);
  assert.match(h.testo(), /Previsione: presuppone/);
  h.click('mese-acqua-corrente');
  assert.match(h.testo(), /Quanto versare a Novembre 2026/);
  // Stipendio basso: stesso importo da versare, verdetto diverso con lo scostamento.
  const basso = prova('500');
  assert.match(basso.testo(), /Da mettere da parte: 100,00 €/);
  assert.match(basso.testo(), /Attenzione: non fattibile con le entrate attuali . Entrate previste 500,00 €, mancano 400,00 €/);
  // Entrate che coprono solo le spese fisse: suggerito «Questo mese salto».
  assert.match(prova('850').testo(), /le entrate coprono solo le spese fisse . Entrate previste 850,00 €, per accantonare tutto mancano 50,00 €/);

  // Scelta del mese: salto → nulla da versare, quote dopo più alte; annullabile.
  assert.match(h.testo(), /Cosa fai questo mese\? Verso le quote metti da parte 100,00 € ora Questo mese salto il fondo resta, le prossime quote salgono/);
  assert.match(h.testo(), /Il mese prossimo le quote passano da 100,00 € a 150,00 €/);
  h.click('scelta-mese', { modo: 'solo-spese' });
  assert.deepEqual([...h.api.dati.soloSpese], ['2026-11']);
  assert.match(h.testo(), /Questo mese non versi\. Nel fondo restano 0,00 €/);
  h.click('vista', { vista: 'home' });
  assert.match(h.testo(), /Bollo fra 2 mesi 0% 0,00 € di 300,00 € rimandata/);
  assert.match(h.testo(), /Questo mese salti/);
  assert.doesNotMatch(h.testo(), /Versa 100/);
  h.click('vista', { vista: 'piano' });
  h.click('annulla');
  assert.equal(h.api.dati.soloSpese, undefined);
  // Di nuovo solo spese, poi «Ho cambiato idea»: toglie la scelta e accantona in un solo passo.
  h.click('scelta-mese', { modo: 'solo-spese' });
  h.click('scelta-mese', { modo: 'accantona' });
  assert.equal(h.api.dati.soloSpese, undefined);
  assert.match(testoPiano(h.toast()), /Versati 100,00 € nel fondo/);
  assert.match(h.testo(), /Le tue scelte, mese per mese Mese Scelta Versato Nei fondi Novembre 2026 Versato 100,00 € 100,00 €/);
  h.click('annulla');
  assert.deepEqual([...h.api.dati.soloSpese], ['2026-11'], 'annullare ripristina anche la scelta precedente');
});

test('Fondo sul telefono: prima «quanto versare», spese da preparare con la barra; creazione rapida da Registra nel piano', () => {
  const h = harness();
  assert.match(h.testo(), /\+ Prima spesa da preparare/);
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
  assert.match(h.toast(), /Tra le spese da preparare/);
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
  const prima = h.testo().match(/Questo mese ([\d.,]+ €)/)[1];
  h.click('vista', { vista: 'registra' });
  h.click('ripete', { mesi: '0' });
  h.click('categoria', { categoria: 'Trasporti' });
  h.registra('60', { nota: 'Benzina' });
  h.click('vista', { vista: 'home' });
  assert.equal(h.testo().match(/Questo mese ([\d.,]+ €)/)[1], prima);
  assert.equal(prima, '100,00 €', 'Caldaia 300 € in 3 quote (nov, dic, gen)');
  assert.match(h.testo(), /Spese da preparare \(1\) Caldaia fra 2 mesi 0% 0,00 € di 300,00 € \+100,00 €\/mese/);
  assert.match(h.testo(), /Messo da parte 0,00 € di 300,00 €/);
  assert.doesNotMatch(h.testo(), /Quanto versare/, 'il dettaglio del mese sta nel Piano');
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

test('ritardo e avanzi in vista: ritardo dopo un mese saltato, avanzo ritirato dal fondo con annulla', () => {
  // Impegno nel piano da ottobre (dati salvati), a novembre nulla nel fondo: in ritardo.
  let d = { ...modello.datiVuoti(), avvio: '2026-10-01' };
  d = modello.aggiungiImpegno(d, { id: 'ass', titolo: 'Assicurazione', importoCents: 60000, categoria: 'Trasporti', inizio: '2027-03-15', ogniMesi: 12 }, '2026-10-01');
  d = modello.aggiungiImpegno(d, { id: 'tari', titolo: 'TARI', importoCents: 10000, categoria: 'Casa', inizio: '2026-11-10', ogniMesi: 0, giaAccantonatoCents: 15000, idAccantonato: 'g' }, '2026-10-01');
  d = modello.pagaScadenza(d, 'tari', '2026-11-10', OGGI, 'p');
  const h = harness({ [KEY]: v5({ ...d, quoteCostanti: false }) });
  // Ott–mar = 6 quote da 100: a novembre attesi 100, nel fondo 0.
  assert.match(h.testo(), /Questo mese 120,00 € ! In ritardo di 100,00 €/);
  assert.match(h.testo(), /Assicurazione fra 4 mesi 0% 0,00 € di 600,00 € ! 100,00 €/);
  assert.match(h.testo(), /Messo da parte 50,00 € .* Avanzi da ritirare dal fondo TARI Pagata · avanzati nel fondo 50,00 € Ritira dal fondo/);
  h.click('libera-fondo', { id: 'tari' });
  assert.match(h.toast(), /Ritirato dal fondo l’avanzo di TARI/);
  assert.equal(modello.riepilogoRisparmi(h.api.dati, OGGI).messoDaParteCents, 0);
  assert.doesNotMatch(h.testo(), /Avanzi da ritirare/);
  h.click('annulla');
  assert.equal(modello.riepilogoRisparmi(h.api.dati, OGGI).messoDaParteCents, 5000);
});

test('togli dal piano: con denaro nel fondo si sceglie se ritirarlo o lasciarlo nel fondo', () => {
  let risposte = [];
  const h = harness();
  // window.confirm risponde in ordine dalla coda `risposte`.
  Object.defineProperty(h.risposte, 'confirm', { get: () => risposte.shift() ?? true, configurable: true });
  h.click('vista', { vista: 'acqua' });
  h.node('#impegno-nome').value = 'Bollo'; h.node('#impegno-importo').value = '200'; h.node('#impegno-data').value = '2027-03-10'; h.node('#impegno-gia').value = '50';
  h.invia('form-impegno');
  const id = h.api.dati.ricorrenze[0].id;
  // Una sola domanda: «Togli e lasciali nel fondo» (seconda scelta) tiene il denaro.
  risposte = [false];
  h.click('togli-impegno', { id });
  assert.match(h.toast(), /restano nel fondo/);
  assert.equal(modello.riepilogoRisparmi(h.api.dati, OGGI).messoDaParteCents, 5000);
  h.click('prepara-impegno', { id });
  risposte = [true];
  h.click('togli-impegno', { id });
  assert.match(testoPiano(h.toast()), /50,00 € ritirati dal fondo/);
  assert.equal(modello.riepilogoRisparmi(h.api.dati, OGGI).messoDaParteCents, 0);
  // Annulla: torna nel piano e il prelievo sparisce.
  h.click('annulla');
  assert.ok(h.api.dati.ricorrenze[0].fondo);
  assert.equal(modello.riepilogoRisparmi(h.api.dati, OGGI).messoDaParteCents, 5000);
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
  // Termina senza conferma: si annulla dal messaggio.
  h.click('termina-ricorrenza', { id: palestra.id });
  assert.equal(h.api.dati.ricorrenze[0].fine, OGGI);
  assert.match(h.toast(), /Terminata: Palestra/);
  h.click('annulla');
  assert.equal(h.api.dati.ricorrenze[0].fine, null);
  h.click('termina-ricorrenza', { id: palestra.id });
  assert.equal(h.api.dati.ricorrenze[0].fine, OGGI);
  h.click('elimina-ricorrenza', { id: corso.id });
  assert.equal(h.api.dati.ricorrenze.length, 1);
  h.click('annulla');
  assert.equal(h.api.dati.ricorrenze.length, 2);
});

test('conversione da localStorage v3: scadenze riattivate, saldo del conto conservato ma non mostrato, chiave v3 intatta per il rollback', () => {
  const raw = JSON.stringify({ ...backupV3, storageRevision: 4 });
  const h = harness({ [V3]: raw });
  assert.equal(h.storage.get(V3), raw);
  const salvato = JSON.parse(h.storage.get(KEY));
  assert.equal(salvato.schemaVersion, 5); assert.equal(salvato.storageRevision, 1);
  assert.deepEqual({ ...salvato, storageRevision: undefined }, { ...modello.migraDati(backupV3, OGGI), storageRevision: undefined });
  assert.match(h.testo(), /Messo da parte 0,00 €/); assert.doesNotMatch(h.testo(), /1081,63/);
  h.click('vista', { vista: 'scadenze' });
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
  assert.match(h.testo(), /Messo da parte 0,00 €/);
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
  h3.click('vista', { vista: 'registra' }); h3.registra('10');
  await h3.api.restoreBackup(file({ app: 'Scadenzario', ...JSON.parse(lontano) }));
  assert.match(h3.toast(), /Backup non importato: contiene date fino al 23 nov, ma questo dispositivo segna il 18 nov/);
  assert.deepEqual(h3.api.dati.movimenti.map(m => m.importoCents), [1000]);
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
  h.click('vista', { vista: 'registra' });
  for (const importo of ['1', '2', '3', '4']) h.registra(importo);
  h.click('vista', { vista: 'home' });
  assert.doesNotMatch(h.testo(), /Backup:/, '4 salvataggi: ancora nessun promemoria');
  h.click('vista', { vista: 'registra' }); h.registra('5');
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

test('backup con «Salva con nome»: segnato solo se il file è scritto; annullare lascia il promemoria', async () => {
  const scritti = [];
  let annulla = true;
  const picker = async () => { if (annulla) { const e = new Error('annullato'); e.name = 'AbortError'; throw e; }
    return { createWritable: async () => ({ write: async t => scritti.push(t), close: async () => {} }) }; };
  const h = harness({}, { showSaveFilePicker: picker });
  h.click('vista', { vista: 'registra' }); h.registra('10');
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
  h.click('vista', { vista: 'registra' }); h.registra('1');
  const altra = v5(modello.datiVuoti(), 9);
  h.storage.set(KEY, altra);
  h.click('vista', { vista: 'registra' }); h.registra('2');
  assert.equal(h.storage.get(KEY), altra); assert.deepEqual(h.api.dati.movimenti.map(m => m.importoCents), [100]);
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

test('storico: entrate, spese, bilancio del mese, categorie, 6 mesi in SVG e filtro per categoria', () => {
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
  assert.match(testo, /Entrate 2.000,00 €/); assert.match(testo, /Spese 1.000,00 €/);
  assert.match(testo, /Bilancio del mese 600,00 € hai tenuto il 50% delle entrate Entrate 2.000,00 € Spese 1.000,00 € Versati nel fondo 400,00 €/);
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
  // Sul Fondo «Paga» sta nel dettaglio della spesa, che si apre toccando la riga.
  h.click('modifica-ricorrenza', { id: r.id });
  assert.match(h.html(), new RegExp(`data-action="paga" data-id="${r.id}"`));
  h.click('chiudi-foglio');
  h.click('vista', { vista: 'scadenze' });
  // In Spese il tocco sulla riga apre il foglio con quella scadenza: Pagata, Paga, Salta.
  const chiave = h.html().match(new RegExp(`data-action="modifica-ricorrenza" data-id="${r.id}" data-chiave="([^"]+)"`))[1];
  h.click('modifica-ricorrenza', { id: r.id, chiave });
  assert.match(h.testo(), /Multa × 20 dic \(fra 1 mese\) −123,50 € Pagata Paga Salta 0,00 € di 123,50 €/);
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
  // Niente conferma: si toglie subito e si annulla dal messaggio.
  h.click('rimuovi-pagacon', { id: r.id });
  assert.equal(h.api.dati.ricorrenze.find(x => x.id === r.id).pagaCon, undefined);
  assert.match(h.toast(), /Dati di pagamento rimossi/);
  h.click('annulla');
  assert.ok(h.api.dati.ricorrenze.find(x => x.id === r.id).pagaCon);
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

test('Fondo: subito quanto è messo da parte, quanto serve e quanto versare; niente saldo del conto', () => {
  // Dati delle versioni con il conto: il saldo resta nei dati ma non si mostra.
  const base = modello.impostaConto(modello.datiVuoti(), { saldoCents: 200000, data: OGGI, sogliaCents: 0 }, OGGI);
  let dati = modello.aggiungiRicorrenza(base, { id: 'luce', tipo: 'spesa', titolo: 'Luce', importoCents: 8000, categoria: 'Bollette', inizio: '2026-11-19', ogniMesi: 1, fine: null, saltate: [] }, OGGI);
  let h = harness({ [KEY]: v5(dati) });
  assert.match(h.testo(), /Messo da parte 0,00 € Versa o preleva/);
  assert.match(h.testo(), /Spese da preparare Nessuna ancora/);
  assert.doesNotMatch(h.testo(), /2000,00|Saldo disponibile|Dettagli del saldo|Confronta/);
  assert.match(h.testo(), /Da pagare questa settimana 19 nov Luce/);
  // Con una spesa da preparare e un po’ messo da parte: copertura totale e cifra del mese.
  dati = modello.aggiungiImpegno(dati, { id: 'ass', titolo: 'Assicurazione', importoCents: 60000, categoria: 'Altro', inizio: '2027-04-18', ogniMesi: 12, giaAccantonatoCents: 12000, idAccantonato: 'g' }, OGGI);
  h = harness({ [KEY]: v5(dati) });
  assert.match(h.testo(), /Messo da parte 120,00 € di 600,00 € · mancano 480,00 € ✓ Mese fatto: 120,00 € Versa o preleva Piano e dettagli ›/);
  assert.match(h.html(), /role="img" aria-label="Spese scelte coperte al 20%"/);
});

test('barra a macro aree: Fondo, Spese, «+», Storico; il sottomenu si apre al tocco, le voci portano a schede, sezioni e azioni', () => {
  const dati = modello.aggiungiImpegno(modello.datiVuoti(), { id: 'b', titolo: 'Bollo', importoCents: 30000, categoria: 'Altro', inizio: '2027-01-05', ogniMesi: 12 }, OGGI);
  const h = harness({ [KEY]: v5(dati) });
  assert.match(h.testo(), /Fondo Spese Storico Altro/);
  assert.doesNotMatch(h.testo(), /Risparmio|Movimenti Home/);
  assert.match(h.html(), /data-action="vista" data-vista="impostazioni"><svg[^>]*>.*?<\/svg><span>Altro<\/span>/, 'le impostazioni sono la quinta voce, il «+» resta al centro');
  assert.match(h.html(), /class="scheda scheda-nuovo" data-action="piu" aria-label="Nuovo: spesa, versamento, spesa da preparare"/);
  assert.match(h.html(), /data-action="vista" data-vista="home" aria-current="page" aria-label="Fondo, da versare questo mese">.*<span class="pallino" aria-hidden="true">/, 'pallino: questo mese c’è da versare');
  assert.doesNotMatch(h.html(), /class="sottomenu"/);
  assert.match(h.html(), /data-area="scadenze" aria-expanded="false" aria-controls="sottomenu"/);
  h.click('area', { area: 'scadenze' });
  assert.match(h.html(), /data-area="scadenze" aria-expanded="true"/);
  assert.match(h.testo(), /Prossimi pagamenti › Bollette, abbonamenti e ricorrenze › \+ Nuovo promemoria di spesa › \+ Nuova entrata ricorrente ›/);
  assert.ok(h.node('.sottomenu-voce').focused, 'il focus va sulla prima voce');
  // Stessa area: chiude. Esc chiude e rimette il focus sul bottone dell'area.
  h.click('area', { area: 'scadenze' });
  assert.doesNotMatch(h.html(), /class="sottomenu"/);
  h.click('area', { area: 'scadenze' });
  h.listeners.document.keydown({ key: 'Escape' });
  assert.doesNotMatch(h.html(), /class="sottomenu"/);
  assert.ok(h.node('[data-action="area"][data-area="scadenze"]').focused);
  // Sfondo: chiude senza cambiare scheda.
  h.click('area', { area: 'movimenti' }); h.click('chiudi-area');
  assert.equal(h.api.vista, 'home'); assert.doesNotMatch(h.html(), /class="sottomenu"/);
  // Voce con sezione: apre la scheda, porta il focus sul titolo e chiude il sottomenu; l'area risulta corrente.
  h.click('area', { area: 'scadenze' });
  h.click('sezione', { vista: 'scadenze', sezione: 'titolo-attive' });
  assert.equal(h.api.vista, 'scadenze');
  assert.ok(h.node('#titolo-attive').focused);
  assert.doesNotMatch(h.html(), /class="sottomenu"/);
  assert.match(h.html(), /data-area="scadenze" aria-expanded="false" aria-controls="sottomenu" aria-current="page"/);
  // Un link vecchio alla pagina del piano porta al Piano, sulla sua sezione; la riga Imprevisti del Fondo fa lo stesso.
  h.click('sezione', { vista: 'acqua', sezione: 'titolo-versare' });
  assert.equal(h.api.vista, 'piano'); assert.ok(h.node('#titolo-versare').focused);
  h.click('sezione', { vista: 'piano', sezione: 'titolo-imprevisti' });
  assert.ok(h.node('#titolo-imprevisti').focused);
  // Sezione non valida: ignorata senza errori. Voce che è un'azione: apre il foglio per versare.
  h.click('sezione', { vista: 'home', sezione: 'x"]' });
  h.click('area', { area: 'movimenti' });
  assert.match(h.testo(), /Il mese in breve › Tutti i movimenti del mese › Versa o preleva dal fondo ›/);
  h.click('accantona');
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
  const dati = modello.aggiungiMovimento(modello.datiVuoti(), { id: 'm', tipo: 'spesa', importoCents: 100, categoria: 'Casa', data: OGGI }, OGGI);
  const h = harness({ [KEY]: v5(dati) });
  const indietro = vista => h.listeners.window.popstate({ state: vista ? { scadenzario: true, vista } : null });
  h.click('vista', { vista: 'report' });
  h.click('nuovo');
  indietro('report');
  assert.equal(h.api.foglio, null); assert.equal(h.api.vista, 'report');
  h.click('area', { area: 'scadenze' });
  indietro('report');
  assert.doesNotMatch(h.html(), /class="sottomenu"/); assert.equal(h.api.vista, 'report');
  // Una voce della cronologia salvata con il nome vecchio («acqua») porta al Piano, che fa parte del Fondo.
  indietro('acqua');
  assert.equal(h.api.vista, 'piano');
  assert.match(h.html(), /data-vista="home" aria-current="page"/);
  h.click('vista', { vista: 'scadenze' });
  indietro(null);
  assert.equal(h.api.vista, 'home');
  assert.ok(h.node('main.contenuto h1').focused || h.node('main.contenuto').focused);
});

test('Scadenze compatte: riepilogo in una riga, mesi con totale, il tocco sulla riga apre Pagata/Salta, serie da toccare', () => {
  let dati = modello.impostaConto(modello.datiVuoti(), { saldoCents: 100000, data: OGGI, sogliaCents: 0 }, OGGI);
  dati = modello.aggiungiRicorrenza(dati, { id: 'luce', tipo: 'spesa', titolo: 'Luce', importoCents: 8000, categoria: 'Bollette', inizio: '2026-11-25', ogniMesi: 1, fine: null, saltate: [] }, OGGI);
  dati = modello.aggiungiRicorrenza(dati, { id: 'corso', tipo: 'spesa', titolo: 'Corso', importoCents: 5000, categoria: 'Svago', inizio: '2027-01-10', ogniMesi: 1, fine: null, saltate: [] }, OGGI);
  const h = harness({ [KEY]: v5(dati) });
  h.click('vista', { vista: 'scadenze' });
  const testo = h.testo();
  assert.match(testo, /Uscite ricorrenti 130,00 € in media al mese Entrate ricorrenti 0,00 € in media al mese Da confermare 0/);
  assert.match(testo, /1 mese 3 mesi 6 mesi 1 anno/);
  assert.match(testo, /Novembre 2026 −80,00 € 25 nov Luce Bollette · ricorrente −80,00 € › Dicembre 2026 −80,00 €/);
  assert.match(h.html(), /<h3 class="mese-gruppo">/);
  assert.doesNotMatch(h.html().split('titolo-attive')[0], /data-action="pagata"/, 'Pagata solo nel foglio della riga');
  assert.match(h.html(), /aria-label="Luce del 25 nov, −80,00\s€"/);
  h.click('modifica-ricorrenza', { id: 'luce', chiave: '2026-11-25' });
  assert.equal(h.api.foglio, 'movimento');
  assert.match(h.testo(), /Luce × 25 nov \(fra 7 gg\) −80,00 € Pagata Salta/);
  assert.ok(h.node('#titolo-foglio').focused, 'foglio da consultare: niente tastiera, fuoco sul titolo');
  assert.ok(!h.node('#importo').focused);
  // Salta dal foglio: il foglio si chiude, la scadenza è saltata, si annulla dal messaggio.
  h.click('salta', { id: 'luce', chiave: '2026-11-25' });
  assert.equal(h.api.foglio, null);
  assert.match(h.toast(), /Saltata: Luce del 25 nov/);
  h.click('annulla');
  // Una chiave che non è più aperta non mostra il blocco.
  h.click('modifica-ricorrenza', { id: 'luce', chiave: '2020-01-01' });
  assert.doesNotMatch(h.testo(), /Pagata/);
  h.click('chiudi-foglio');
  // Abbonamenti e ricorrenze: la riga apre il foglio della serie, con Termina (iniziata) o Elimina (mai iniziata).
  assert.match(h.testo(), /Bollette, abbonamenti e ricorrenze \(2\) Luce Bollette · Ogni mese · prossima 25 nov −80,00 € ›/);
  h.click('modifica-ricorrenza', { id: 'corso' });
  assert.match(h.html(), /data-action="elimina-ricorrenza" data-id="corso">Elimina<\/button>/);
  h.click('elimina-ricorrenza', { id: 'corso' });
  assert.equal(h.api.foglio, null); assert.equal(h.api.dati.ricorrenze.length, 1);
  h.click('annulla');
  assert.equal(h.api.dati.ricorrenze.length, 2);
});

test('Fondo compatto: prima la carta e le spese da preparare, nuova spesa nel foglio, approfondimenti chiusi che restano aperti', () => {
  const dati = modello.aggiungiMovimento(modello.datiVuoti(), { id: 'm', tipo: 'spesa', importoCents: 100, categoria: 'Casa', data: OGGI }, OGGI);
  const h = harness({ [KEY]: v5(dati) });
  h.click('vista', { vista: 'acqua' });
  assert.doesNotMatch(h.html(), /id="form-impegno"/, 'il modulo non sta più in fondo alla pagina');
  h.click('nuova-spesa-futura');
  assert.equal(h.api.foglio, 'impegno'); assert.ok(h.node('#impegno-nome').focused);
  assert.match(h.testo(), /Nuova spesa da preparare × Da QR code Cosa/);
  for (const [nome, importo, data] of [['Bollo', '300', '2027-01-18'], ['Assicurazione', '600', '2027-06-18']]) {
    if (!h.api.foglio) h.click('nuova-spesa-futura');
    h.node('#impegno-nome').value = nome; h.node('#impegno-importo').value = importo; h.node('#impegno-data').value = data; h.node('#impegno-gia').value = '';
    h.invia('form-impegno');
    assert.equal(h.api.foglio, null, 'salvato: il foglio si chiude');
  }
  // Nel Piano: prima il mese, poi le scelte di fondo, chiuse.
  const testo = h.testo();
  assert.ok(testo.indexOf('Quanto versare') < testo.indexOf('Come mettere da parte'), 'le scelte di fondo dopo');
  // Sul Fondo: la carta, poi una riga per spesa; nessuna spiegazione.
  h.click('vista', { vista: 'home' });
  const fondo = h.testo();
  assert.match(fondo, /Messo da parte 0,00 € di 900,00 € · mancano 900,00 €/);
  assert.ok(fondo.indexOf('Messo da parte') < fondo.indexOf('Spese da preparare (2)'), 'prima la carta del fondo');
  assert.doesNotMatch(fondo, /Quanto versare|Come funziona|Come mettere da parte/);
  h.click('vista', { vista: 'piano' });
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
  const stato = { programmate: [], permesso: 'prompt', ascolta: {}, gruppi: [], riquadro: null, vibrazioni: 0, scritti: [], condivisi: [] };
  const Plugins = {
    LocalNotifications: {
      getPending: async () => ({ notifications: stato.programmate.map(n => ({ id: n.id })) }),
      cancel: async ({ notifications }) => { const via = new Set(notifications.map(n => n.id)); stato.programmate = stato.programmate.filter(n => !via.has(n.id)); },
      checkPermissions: async () => ({ display: stato.permesso }),
      requestPermissions: async () => { stato.permesso = permesso; return { display: permesso }; },
      registerActionTypes: async ({ types }) => { stato.gruppi = types; },
      schedule: async ({ notifications }) => { stato.programmate.push(...notifications); },
      addListener(evento, fn) { stato.ascolta[evento] = fn; },
    },
    Riquadro: { aggiorna: async v => { stato.riquadro = v; } },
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
  assert.equal(primo.title, 'Domani: Luce'); assert.equal(primo.id, 20261125); assert.equal(JSON.stringify(primo.extra), '{"vista":"scadenze","id":"luce","chiave":"2026-11-25"}');
  assert.equal(primo.actionTypeId, 'pagamento'); assert.ok(app.stato.gruppi.some(g => g.id === 'pagamento'), 'bottoni registrati');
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

test('«+»: tre scelte grandi, versa il mese con un tocco, spese recenti da rifare oggi con un tocco', () => {
  let dati = modello.aggiungiMovimento(modello.datiVuoti(), { id: 'caffe', tipo: 'spesa', importoCents: 150, categoria: 'Svago', data: '2026-11-17', nota: 'Caffè' }, OGGI);
  dati = modello.aggiungiMovimento(dati, { id: 'caffe2', tipo: 'spesa', importoCents: 150, categoria: 'Svago', data: '2026-11-10', nota: 'Caffè' }, OGGI);
  dati = modello.aggiungiMovimento(dati, { id: 'spesa', tipo: 'spesa', importoCents: 4230, categoria: 'Alimentari', data: '2026-11-12' }, OGGI);
  dati = modello.aggiungiMovimento(dati, { id: 'vecchia', tipo: 'spesa', importoCents: 999, categoria: 'Casa', data: '2026-08-01' }, OGGI);
  dati = modello.aggiungiImpegno(dati, { id: 'bollo', titolo: 'Bollo', importoCents: 30000, categoria: 'Altro', inizio: '2027-01-18', ogniMesi: 12 }, OGGI);
  const h = harness({ [KEY]: v5(dati) });
  h.click('piu');
  assert.equal(h.api.foglio, 'scelta');
  assert.ok(h.node('.scelta-piu').focused, 'il fuoco sulla prima scelta');
  // Doppioni uniti, spese più vecchie di 60 giorni escluse, le ricorrenze mai.
  assert.match(h.testo(), /Nuovo × Spesa di oggi Versa 100,00 € quote del mese Da preparare spesa futura Entrata Altra cifra nel fondo Preleva dal fondo Di nuovo, oggi Caffè 1,50 € Alimentari 42,30 €/);
  assert.doesNotMatch(h.testo(), /Caffè 1,50 € Caffè|9,99/);
  // Ripeti: registra subito, il foglio si chiude, si annulla dal messaggio.
  h.click('ripeti', { id: 'caffe' });
  assert.equal(h.api.foglio, null);
  const nuovo = h.api.dati.movimenti.at(-1);
  assert.deepEqual({ ...nuovo, id: 'x' }, { id: 'x', tipo: 'spesa', importoCents: 150, categoria: 'Svago', data: OGGI, nota: 'Caffè' });
  assert.match(testoPiano(h.toast()), /Salvato: Caffè 1,50 € oggi/);
  h.click('annulla');
  assert.equal(h.api.dati.movimenti.length, 4);
  // Versa il mese dal «+»: un tocco.
  h.click('piu');
  h.click('accantona-piano');
  assert.equal(h.api.foglio, null);
  assert.equal(modello.riepilogoRisparmi(h.api.dati, OGGI).messoDaParteCents, 10000);
  h.click('piu');
  assert.match(h.testo(), /Spesa di oggi Versa nel fondo Da preparare/, 'mese fatto: «Versa» apre il foglio');
  // Le scelte aprono i fogli giusti; Indietro/× chiude.
  h.click('nuovo');
  assert.equal(h.api.foglio, 'movimento'); assert.equal(h.api.bozza.tipo, 'spesa');
  h.click('chiudi-foglio');
  h.click('piu'); h.click('preleva');
  assert.equal(h.api.foglio, 'movimento'); assert.equal(h.api.bozza.tipo, 'prelievo');
  h.click('chiudi-foglio');
  h.click('piu'); h.click('nuova-spesa-futura');
  assert.equal(h.api.foglio, 'impegno');
  h.click('chiudi-foglio');
  h.click('ripeti', { id: 'inesistente' });
  assert.equal(h.api.dati.movimenti.length, 5);
});

test('Pagata dal foglio: usa l’importo corretto nel campo solo per quel pagamento; importo vuoto non paga', () => {
  let dati = modello.aggiungiRicorrenza(modello.datiVuoti(), { id: 'luce', tipo: 'spesa', titolo: 'Luce', importoCents: 8000, categoria: 'Bollette', inizio: '2026-11-25', ogniMesi: 1, fine: null, saltate: [], importi: { '2026-12-25': 9000 } }, OGGI);
  dati = modello.aggiungiImpegno(dati, { id: 'bollo', titolo: 'Bollo', importoCents: 30000, categoria: 'Altro', inizio: '2027-01-18', ogniMesi: 12, giaAccantonatoCents: 10000, idAccantonato: 'g' }, OGGI);
  const h = harness({ [KEY]: v5(dati) });
  const scrivi = value => h.api.handleInput({ target: { id: 'importo', value } });
  const paga = (id, chiave, importo) => { h.click('modifica-ricorrenza', { id, chiave }); if (importo !== undefined) scrivi(importo); h.click('pagata', { id, chiave }); };
  paga('luce', '2026-11-25', '');
  assert.equal(h.api.foglio, 'movimento', 'importo vuoto: resta aperto');
  assert.equal(h.api.dati.movimenti.length, 1);
  assert.match(h.node('#errore-movimento').textContent, /importo maggiore di zero/);
  paga('luce', '2026-11-25', '95');
  assert.equal(h.api.dati.movimenti.at(-1).importoCents, 9500);
  assert.match(testoPiano(h.toast()), /Pagata: Luce 95,00 €/);
  assert.equal(h.api.dati.ricorrenze[0].importoCents, 8000, 'la serie non cambia');
  h.click('annulla');
  assert.equal(h.api.dati.movimenti.length, 1);
  // Campo non toccato: vale il previsto di quella scadenza, anche se ha un importo proprio.
  paga('luce', '2026-12-25');
  assert.equal(h.api.dati.movimenti.at(-1).importoCents, 9000);
  // Spesa da preparare: dal fondo esce al massimo quanto si è pagato davvero.
  paga('bollo', '2027-01-18', '70');
  assert.match(testoPiano(h.toast()), /Pagata: Bollo 70,00 € · dal fondo 70,00 €\./);
  assert.equal(modello.riepilogoRisparmi(h.api.dati, OGGI).messoDaParteCents, 3000);
});

test('«Di nuovo, oggi»: dalla spesa più recente anche nello stesso giorno, senza «Non registrato»', () => {
  let dati = modello.datiVuoti();
  for (const nota of ['Uno', 'Due', 'Tre', 'Quattro', 'Cinque']) dati = modello.aggiungiMovimento(dati, { id: nota, tipo: 'spesa', importoCents: 100, categoria: 'Svago', data: OGGI, nota }, OGGI);
  dati = modello.aggiungiMovimento(dati, { id: 'diff', tipo: 'spesa', importoCents: 33333, categoria: modello.CATEGORIA_DIFFERENZA, data: OGGI }, OGGI);
  const h = harness({ [KEY]: v5(dati) });
  h.click('piu');
  assert.match(h.testo(), /Di nuovo, oggi Cinque 1,00 € Quattro 1,00 € Tre 1,00 € Due 1,00 €/);
  assert.doesNotMatch(h.testo(), /333,33|Uno/);
});

test('il messaggio con «Annulla» sta sopra il foglio aperto', async () => {
  const css = await readFile(new URL('styles.css', radice), 'utf8');
  const livello = selettore => Number(css.split('\n').find(r => r.startsWith(`${selettore} {`)).match(/z-index: (\d+)/)[1]);
  assert.ok(livello('.con-foglio .toast') > livello('.foglio'));
  assert.ok(livello('.con-foglio .toast') < livello('.dialogo-sfondo'));
});

test('anteprima nei fogli: effetto di nuova spesa, prelievo, versamento e nuovo importo, uguale a quello salvato', () => {
  let dati = modello.aggiungiImpegno(modello.datiVuoti(), { id: 'ass', titolo: 'Assicurazione', importoCents: 60000, categoria: 'Altro', inizio: '2027-04-18', ogniMesi: 12 }, OGGI);
  dati = modello.aggiungiMovimento(dati, { id: 'old', tipo: 'risparmio', importoCents: 30000, categoria: 'Assicurazione', data: '2026-10-05' }, OGGI);
  const h = harness({ [KEY]: v5(dati) });
  const scrivi = (id, value) => { h.node(`#${id}`).value = value; h.api.handleInput({ target: { id, value } }); };
  const effetto = () => testoPiano(h.node('#effetto').textContent);
  // Nuova spesa: prima quota e mese, niente finché i campi non bastano; nulla viene salvato.
  h.click('nuova-spesa-futura');
  scrivi('impegno-importo', '300'); assert.equal(effetto(), '');
  scrivi('impegno-data', '2027-01-18');
  // Cifra costante: 100 € al mese bastano per entrambe (prima il bollo, poi l’assicurazione), non 50 + 100.
  assert.equal(effetto(), '+50,00 € al mese · questo mese da versare 100,00 €');
  scrivi('impegno-data', '2026-11-01'); assert.equal(effetto(), '', 'data passata');
  scrivi('impegno-data', '2027-01-18'); scrivi('impegno-gia', '100');
  assert.notEqual(effetto(), '');
  assert.equal(h.api.dati.ricorrenze.length, 1); assert.equal(h.api.dati.movimenti.length, 1);
  const annunciato = effetto();
  h.node('#impegno-nome').value = 'Bollo'; h.invia('form-impegno');
  const da = modello.pianoAccantonamenti(h.api.dati, OGGI).daVersareCents;
  if (/da versare/.test(annunciato)) assert.ok(annunciato.includes(testoPiano(modello.euro(da)).trim()), 'la cifra annunciata è quella vera dopo il salvataggio');

  const g = harness({ [KEY]: v5(dati) });
  const scriviG = value => { g.node('#importo').value = value; g.api.handleInput({ target: { id: 'importo', value } }); };
  const effettoG = () => testoPiano(g.node('#effetto').textContent);
  g.click('preleva'); g.click('categoria', { categoria: 'Assicurazione' });
  assert.match(g.testo(), /Nel fondo Assicurazione: 300,00 €/);
  scriviG('90'); assert.equal(effettoG(), 'Assicurazione: 300,00 € → 210,00 € +15,00 € al mese · questo mese da versare 65,00 €');
  scriviG('301'); assert.equal(effettoG(), '! Nel fondo Assicurazione ci sono solo 300,00 €');
  g.click('tipo', { tipo: 'risparmio' }); scriviG('300');
  // Coperta la scadenza di aprile, la cifra costante prepara quella dopo: 1.200 € in 29 mesi = 41,38 (−8,62), dal mese prossimo.
  assert.match(effettoG(), /300,00 € → 600,00 € −8,62 € al mese da dicembre · questo mese da versare 0,00 €/);
  g.click('chiudi-foglio');
  // Importo della serie: solo se cambia davvero.
  g.click('modifica-ricorrenza', { id: 'ass' });
  scriviG('600'); assert.equal(effettoG(), '');
  scriviG('720'); assert.equal(effettoG(), '+20,00 € al mese · questo mese da versare 70,00 €');
  g.click('chiudi-foglio');
  // Una spesa normale non tocca il fondo: nessuna anteprima.
  g.click('nuovo'); scriviG('50'); assert.equal(effettoG(), '');
});

test('anteprima: dice se il mese regge ancora con la nuova spesa; fondo con HTML escapato', () => {
  let dati = modello.aggiungiRicorrenza(modello.datiVuoti(), { id: 'st', tipo: 'entrata', titolo: 'Stipendio', importoCents: 20000, categoria: 'Stipendio', inizio: '2026-11-27', ogniMesi: 1, fine: null, saltate: [] }, OGGI);
  const h = harness({ [KEY]: v5(dati) });
  h.click('nuova-spesa-futura');
  const scrivi = (id, value) => h.api.handleInput({ target: { id, value } });
  scrivi('impegno-data', '2027-01-18'); scrivi('impegno-importo', '300');
  assert.match(testoPiano(h.node('#effetto').textContent), /✓ Ce la fai · restano 100,00 €/);
  scrivi('impegno-importo', '900');
  assert.match(testoPiano(h.node('#effetto').textContent), /! Mancano 100,00 € questo mese/);
  dati = modello.aggiungiCategoria(modello.datiVuoti(), 'risparmio', '<img src=x>', OGGI);
  const g = harness({ [KEY]: v5(dati) });
  g.click('preleva'); g.click('categoria', { categoria: '<img src=x>' });
  assert.doesNotMatch(g.html(), /<img src=x>/);
  assert.match(g.html(), /Nel fondo &lt;img/);
});

test('bottoni delle notifiche: Pagata, Paga e Versa agiscono una volta sola; notifica vecchia o dati inventati non cambiano nulla', () => {
  let dati = modello.aggiungiRicorrenza(modello.datiVuoti(), { id: 'luce', tipo: 'spesa', titolo: 'Luce', importoCents: 8000, categoria: 'Bollette', inizio: '2026-11-19', ogniMesi: 1, fine: null, saltate: [] }, OGGI);
  dati = modello.aggiungiImpegno(dati, { id: 'multa', titolo: 'Multa', importoCents: 12000, categoria: 'Altro', inizio: '2026-12-10', ogniMesi: 0, pagaCon: { canale: 'bonifico', iban: 'IT60X0542811101000000123456', beneficiario: 'Comune' } }, OGGI);
  const app = finteApp(), h = harness({ [KEY]: v5(dati) }, { Capacitor: app.Capacitor });
  const tocca = (actionId, extra) => app.stato.ascolta.localNotificationActionPerformed({ actionId, notification: { extra } });
  const luce = { vista: 'scadenze', id: 'luce', chiave: '2026-11-19' };
  h.click('nuovo'); // un foglio aperto si chiude
  tocca('pagata', luce);
  assert.equal(h.api.foglio, null); assert.equal(h.api.vista, 'scadenze');
  assert.equal(h.api.dati.movimenti.length, 1); assert.equal(h.api.dati.movimenti[0].chiave, '2026-11-19');
  assert.match(testoPiano(h.toast()), /Pagata: Luce 80,00 €/);
  tocca('pagata', luce);
  assert.equal(h.api.dati.movimenti.length, 1, 'due volte: un solo pagamento');
  assert.match(h.toast(), /Già pagata o saltata/);
  for (const extra of [{ ...luce, id: 'x' }, { ...luce, chiave: '2026-11-20' }, { ...luce, chiave: undefined }, { ...luce, vista: 'x' }, undefined]) tocca('pagata', extra);
  assert.equal(h.api.dati.movimenti.length, 1);
  // Paga: apre i dati per pagare, senza segnare nulla.
  tocca('paga', { vista: 'scadenze', id: 'multa', chiave: '2026-12-10' });
  assert.match(h.testo(), /Paga: Multa/); assert.equal(h.api.dati.movimenti.length, 1);
  // Versa: non con la notifica di un altro mese; poi una volta sola.
  tocca('versa', { vista: 'home', mese: '2026-10' });
  assert.equal(h.api.dati.movimenti.length, 1);
  tocca('versa', { vista: 'home', mese: '2026-11' });
  const versato = modello.riepilogoRisparmi(h.api.dati, OGGI).messoDaParteCents;
  assert.ok(versato > 0); assert.equal(h.api.vista, 'home');
  tocca('versa', { vista: 'home', mese: '2026-11' });
  assert.equal(modello.riepilogoRisparmi(h.api.dati, OGGI).messoDaParteCents, versato);
  assert.match(h.toast(), /Niente da versare/);
  // Tocco semplice sulla notifica: apre solo la pagina.
  tocca('tap', luce);
  assert.equal(h.api.vista, 'scadenze'); assert.match(h.toast(), /Niente da versare/, 'nessun messaggio nuovo');
});

test('icone native: sfondo Android a colore pieno, immagini di avvio iPhone chiare e scure tutte presenti', async () => {
  const leggi = f => readFile(new URL(f, radice), 'utf8'), res = 'android/app/src/main/res/';
  for (const f of ['ic_launcher', 'ic_launcher_round']) assert.match(await leggi(`${res}mipmap-anydpi-v26/${f}.xml`), /<background android:drawable="@color\/ic_launcher_background"\/>/);
  assert.match(await leggi(`${res}values/ic_launcher_background.xml`), /#0A2540/);
  const avvio = 'ios/App/App/Assets.xcassets/Splash.imageset/', { images } = JSON.parse(await leggi(`${avvio}Contents.json`));
  assert.equal(images.filter(i => i.appearances).length, 3, 'tema scuro');
  for (const i of images) assert.ok((await readFile(new URL(avvio + i.filename, radice))).length > 1000, i.filename);
});

test('gesti: riga a destra Pagata, a sinistra Salta, foglio giù si chiude; tocchi corti, bordi, mouse e gesti interrotti non fanno nulla', () => {
  let dati = modello.datiVuoti();
  for (const id of ['luce', 'gas']) dati = modello.aggiungiRicorrenza(dati, { id, tipo: 'spesa', titolo: id, importoCents: 8000, categoria: 'Bollette', inizio: '2026-11-25', ogniMesi: 1, fine: null, saltate: [] }, OGGI);
  const h = harness({ [KEY]: v5(dati) });
  h.click('vista', { vista: 'scadenze' });
  const classi = new Set();
  const finto = dataset => ({ dataset, style: {}, parentElement: { classList: { add: c => classi.add(c), remove: (...c) => c.forEach(x => classi.delete(x)), toggle: (c, si) => si ? classi.add(c) : classi.delete(c) } } });
  const riga = id => { const el = finto({ id, chiave: '2026-11-25' }); return { el, target: { closest: s => s.includes('riga-apri') ? el : null } }; };
  const trascina = (target, dx, dy, { tipo = 'touch', fine = 'pointerup', x = 180 } = {}) => {
    const e = (clientX, clientY) => ({ target, isPrimary: true, pointerType: tipo, clientX, clientY });
    h.listeners.document.pointerdown(e(x, 300)); h.listeners.document.pointermove(e(x + dx, 300 + dy)); h.listeners.document[fine](e(x + dx, 300 + dy));
  };
  const invariato = () => { assert.equal(h.api.dati.movimenti.length, 0); assert.deepEqual([...h.api.dati.ricorrenze[0].saltate], []); };
  trascina(riga('luce').target, 95, 0); invariato();
  trascina(riga('luce').target, 150, 0, { tipo: 'mouse' }); invariato();
  trascina(riga('luce').target, 150, 0, { x: 10 }); invariato();
  trascina(riga('luce').target, 150, 0, { fine: 'pointercancel' }); invariato();
  const luce = riga('luce');
  trascina(luce.target, 96, 5);
  assert.equal(h.api.dati.movimenti[0]?.serieId, 'luce'); assert.match(h.toast(), /Pagata: luce/);
  assert.equal(luce.el.style.translate, ''); assert.equal(classi.size, 0, 'la riga torna a posto');
  trascina(riga('luce').target, 150, 0);
  assert.equal(h.api.dati.movimenti.length, 1, 'già pagata: non si ripete');
  h.click('annulla'); invariato();
  trascina(riga('gas').target, -120, 0);
  assert.deepEqual([...h.api.dati.ricorrenze.find(r => r.id === 'gas').saltate], ['2026-11-25']);
  // Foglio: giù si chiude, su o poco no.
  h.click('nuovo');
  const testa = { closest: s => s === '.foglio-testa' ? { closest: () => finto({}) } : null };
  trascina(testa, 0, 60); trascina(testa, 0, -200); assert.equal(h.api.foglio, 'movimento');
  trascina(testa, 0, 120); assert.equal(h.api.foglio, null);
  // Scoperta: la spiegazione è dietro al «?».
  assert.doesNotMatch(h.testo(), /Scorri una riga/);
  h.click('aiuto', { id: 'gesti' }); assert.match(h.testo(), /Scorri una riga in arrivo verso destra/);
});

test('widget Android: riceve le cifre a ogni modifica e le perde con «Cancella tutto», che toglie anche i promemoria', async () => {
  let dati = modello.aggiungiImpegno(modello.datiVuoti(), { id: 'bollo', titolo: 'Bollo', importoCents: 30000, categoria: 'Altro', inizio: '2026-12-18', ogniMesi: 12, giaAccantonatoCents: 6000, idAccantonato: 'g' }, OGGI);
  dati = modello.impostaPromemoria(dati, true, OGGI);
  const app = finteApp(); app.stato.permesso = 'granted';
  const h = harness({ [KEY]: v5(dati) }, { Capacitor: app.Capacitor });
  eseguiTimer(h); await attendiApp();
  assert.equal(testoPiano(app.stato.riquadro.totale), '60,00 €'); assert.ok(app.stato.programmate.length > 0);
  h.risposte.prompt = 'CANCELLA';
  h.click('cancella-tutto'); eseguiTimer(h); await attendiApp();
  assert.equal(h.api.dati.ricorrenze.length, 0);
  assert.equal(JSON.stringify(app.stato.riquadro), '{}'); assert.deepEqual(app.stato.programmate, []);
});
