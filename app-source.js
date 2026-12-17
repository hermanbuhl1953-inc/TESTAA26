import { SCHEMA_MOVIMENTI, TIPI, TIPI_RICORRENZA, GRUPPI_CATEGORIE, ETICHETTE_TIPO, CADENZE, PERIODI, gruppoCategoria, datiVuoti, migraDati, validaDati, aggiungiMovimento, modificaMovimento, eliminaMovimento, aggiungiRicorrenza, modificaRicorrenza, terminaRicorrenza, eliminaRicorrenza, saltaScadenza, ripristinaScadenza, pagamentoDaScadenza, impostaConto, aggiungiCategoria, rimuoviCategoria, impostaProfilo, leggiImporto, leggiImportoConSegno, importoPerCampo, euro, meseDi, spostaMese, nomeMese, nomeMeseBreve, riepilogoMese, andamentoMesi, movimentiDelMese, riepilogoArchivio, quadro, scadenzeAperte, costoMensile, prossimaData, etichettaCadenza, saldoAttuale, confrontaConBanca, allineaConBanca, giorniTra, pianoAccantonamenti, aggiungiImpegno, preparaImpegno, togliImpegno, accantonaQuote, pagaScadenza, mesiTra, fabbisognoMese, MESI_FABBISOGNO, scegliSoloSpese, storicoPiano, liberaFondo, fondoDi, scadenzaConStessoPagamento, impostaFondiSulConto, saldoInBanca, totaleFondi, scadenzeNelSaldo, chiudiScadenzeNelSaldo, idNelSaldo, impostaQuoteCostanti, importoOccorrenza, propostaNuovoImporto, usaImportoPagato, AUMENTO_MASSIMO, impostaImportoScadenza, prossimeScadenze, suggerimentoImprevisti, impostaImprevisti, togliImprevisti, ID_IMPREVISTI, MESI_IMPREVISTI, fondi, propostaRimando, rimandaImpegni, speseRicorrentiNonPianificate, ignoraSuggerimento, ripristinaEliminato, ultimaDataNeiDati, impostaPromemoria } from './movimenti.js';
import { creaArchivio, CHIAVE_ARCHIVIO, promemoriaBackup } from './archivio.js';
import { datiEsempio } from './esempio.js';
import { leggiQr, ErroreQr, codiceAvvisoValido, codiceFiscaleEnteValido } from './qr.js';
import { pagaConDaQr, istruzioniPagamento } from './pagamenti.js';
import { promemoriaDaProgrammare, ORA_PROMEMORIA_SCADENZE } from './promemoria.js';

// Interfaccia: Home (saldo e scadenze), Scadenze, Risparmio (Acqua alla gola), Movimenti (Report), Impostazioni;
// il «+» apre il foglio per registrare o modificare un movimento.
// Regola: ogni valore inserito dall'utente o letto dai dati passa da escapeHtml prima di innerHTML.

// Il bootstrap della shell sostituisce il body, non i metadati in head.
function syncThemeColorMetadata() {
  if (!document.head) return;
  document.querySelectorAll('meta[name="theme-color"]').forEach(meta => meta.remove());
  for (const [scheme, content] of [['light', '#f2f3f7'], ['dark', '#0d131a']]) {
    const meta = document.createElement('meta');
    meta.name = 'theme-color';
    meta.media = `(prefers-color-scheme: ${scheme})`;
    meta.content = content;
    document.head.append(meta);
  }
}
syncThemeColorMetadata();

// Archivio locale (archivio.js): Web Lock esclusivo, controllo tra schede, chiavi precedenti intatte.
const archivio = creaArchivio({ storage: localStorage, locks: navigator.locks, schema: SCHEMA_MOVIMENTI });
const CLIENT_SHELL = typeof SHELL_ID === 'string' ? SHELL_ID : 'source-test';
// Pagine. «registra» non è una pagina: apre il foglio «Nuovo movimento» sopra la pagina corrente
// (resta accettato in ?vista= e in data-vista per le scorciatoie e i link già esistenti).
const VISTE = ['home', 'acqua', 'scadenze', 'report', 'impostazioni'];
// Barra di navigazione: 4 macro aree. «Home» apre subito il quadro con i dati chiave; le altre aprono un
// sottomenu con le voci dell'area (pensato come foglio dal basso su telefono, come nelle app native).
// Una voce porta a una scheda, a una sua sezione (data-sezione) o avvia un'azione (es. registra una spesa).
// Al centro il «+»: apre il foglio per registrare da qualsiasi pagina, sempre sotto il pollice.
const AREE = [
  { id: 'home', etichetta: 'Home', icona: 'home', viste: ['home'] },
  { id: 'scadenze', etichetta: 'Scadenze', icona: 'scadenze', viste: ['scadenze'], voci: [
    { testo: 'Prossimi pagamenti', azione: 'sezione', dati: { vista: 'scadenze', sezione: 'titolo-calendario' } },
    { testo: 'Abbonamenti e ricorrenze', azione: 'sezione', dati: { vista: 'scadenze', sezione: 'titolo-attive' } },
    { testo: '+ Nuova scadenza o abbonamento', azione: 'nuova-scadenza' },
    { testo: '+ Nuova entrata ricorrente', azione: 'nuova-entrata' },
  ] },
  { id: 'nuovo', etichetta: 'Nuovo', icona: 'piu', viste: [] },
  { id: 'risparmio', etichetta: 'Risparmio', icona: 'acqua', viste: ['acqua'], voci: [
    { testo: 'Quanto mettere da parte questo mese', azione: 'sezione', dati: { vista: 'acqua', sezione: 'titolo-versare' } },
    { testo: 'Le spese certe nel piano', azione: 'sezione', dati: { vista: 'acqua', sezione: 'titolo-impegni' } },
    { testo: 'Fondo imprevisti', azione: 'sezione', dati: { vista: 'acqua', sezione: 'titolo-imprevisti' } },
    { testo: '+ Nuova spesa futura', azione: 'nuova-spesa-futura' },
  ] },
  { id: 'movimenti', etichetta: 'Movimenti', icona: 'report', viste: ['report'], voci: [
    { testo: 'Report del mese', azione: 'sezione', dati: { vista: 'report', sezione: 'titolo-categorie' } },
    { testo: 'Tutti i movimenti del mese', azione: 'sezione', dati: { vista: 'report', sezione: 'titolo-elenco' } },
    { testo: 'Accantona in un fondo', azione: 'accantona' },
  ] },
];
// Icone delle schede: SVG in linea (nessuna risorsa esterna), decorative: l'etichetta resta testo.
const ICONE = {
  home: '<path d="M4 11.5 12 5l8 6.5V20a1 1 0 0 1-1 1h-4.5v-6h-5v6H5a1 1 0 0 1-1-1z"/>',
  registra: '<circle cx="12" cy="12" r="8.5"/><path d="M12 8v8M8 12h8"/>',
  piu: '<path d="M12 5v14M5 12h14"/>',
  acqua: '<path d="M12 3.5c3.2 4 6 7.2 6 10.3a6 6 0 0 1-12 0c0-3.1 2.8-6.3 6-10.3z"/><path d="M8.5 14.5a3.5 3.5 0 0 0 3.5 3"/>',
  scadenze: '<rect x="4" y="5.5" width="16" height="14.5" rx="2"/><path d="M4 10h16M8.5 3.5v4M15.5 3.5v4"/>',
  report: '<path d="M5 20V11M12 20V5M19 20v-6"/>',
  uscita: '<path d="M7 17 17 7M9 7h8v8"/>',
  entrata: '<path d="M17 7 7 17M15 17H7V9"/>',
  accantona: '<ellipse cx="12" cy="7" rx="6" ry="2.5"/><path d="M6 7v5c0 1.4 2.7 2.5 6 2.5s6-1.1 6-2.5V7M6 12v5c0 1.4 2.7 2.5 6 2.5s6-1.1 6-2.5v-5"/>',
  banca: '<path d="M3.5 9.5 12 4.5l8.5 5M5 9.5h14M6.5 10v7M10 10v7M14 10v7M17.5 10v7M4 20h16"/>',
  impostazioni: '<circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.7 1.7 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-1.8-.3 1.7 1.7 0 0 0-1 1.5V21a2 2 0 1 1-4 0v-.1a1.7 1.7 0 0 0-1.1-1.5 1.7 1.7 0 0 0-1.8.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.7 1.7 0 0 0 .3-1.8 1.7 1.7 0 0 0-1.5-1H3a2 2 0 1 1 0-4h.1a1.7 1.7 0 0 0 1.5-1.1 1.7 1.7 0 0 0-.3-1.8l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.7 1.7 0 0 0 1.8.3H9a1.7 1.7 0 0 0 1-1.5V3a2 2 0 1 1 4 0v.1a1.7 1.7 0 0 0 1 1.5 1.7 1.7 0 0 0 1.8-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.7 1.7 0 0 0-.3 1.8V9a1.7 1.7 0 0 0 1.5 1H21a2 2 0 1 1 0 4h-.1a1.7 1.7 0 0 0-1.5 1z"/>',
  qr: '<rect x="4" y="4" width="6" height="6" rx="1"/><rect x="14" y="4" width="6" height="6" rx="1"/><rect x="4" y="14" width="6" height="6" rx="1"/><path d="M14 14h2v2h-2zM18 18h2v2h-2zM14 18h2M18 14h2"/>',
};
const icona = id => `<svg class="icona" viewBox="0 0 24 24" aria-hidden="true" focusable="false">${ICONE[id]}</svg>`;
const LIMITE_BACKUP = 5 * 1024 * 1024;

// Oggi minimo ricavato dai dati quando l'orologio del dispositivo è indietro (vedi allineaOrologio).
let oggiMinimo = null;
let dati = datiVuoti();
let vista = 'home';
// Area con il sottomenu aperto (id di AREE) oppure null; dettagli del saldo aperti in Home.
let areaAperta = null;
let dettagliSaldoAperti = false;
// Foglio «Nuovo movimento / Modifica»: si apre dal basso sopra la pagina corrente, che resta sotto.
let foglio = null;             // null, 'movimento' (il «+») o 'impegno' (nuova spesa futura)
let piuOpzioni = false;
let fuocoPrimaFoglio = null;   // controllo da cui si è aperto il foglio: ci torna il focus alla chiusura
let fuocoForzato = null;       // selettore da mettere a fuoco al prossimo render (oppure '' = contenuto)
let dialogo = null;            // domanda aperta (finestra dell'app al posto di confirm/prompt del browser)
let focusDialogo = false;
let periodo = 3;
let rigaAperta = null;          // scadenza in arrivo con le azioni secondarie aperte (Paga, Salta, Modifica)
let meseReport = meseDi(todayIso());
let filtroCategoria = null;
let modificaConto = false;
// Confronto con la banca: null, { fase: 'inserisci' } oppure { bancaCents }.
let confronto = null;
const GIORNI_PROMEMORIA_BANCA = 7;
const CADENZE_IMPEGNO = [[0, 'Una volta'], [12, 'Ogni anno'], [6, 'Ogni 6 mesi'], [3, 'Ogni 3 mesi']];
// Bozza del nuovo impegno: i campi sopravvivono ai re-render (chip) e possono arrivare da un QR code.
const nuovaBozzaImpegno = () => ({ ripete: 12, categoria: null, nome: '', importo: '', data: '', gia: '', pagaCon: null });
const bozzaImpegno = nuovaBozzaImpegno();
// Pannello «Da QR code» aperto nel modulo del nuovo impegno.
let pannelloQr = false;
// Scadenza di cui mostrare i dati per pagarla fuori dall'app: id della ricorrenza oppure null.
let pagamentoAperto = null;
// Lettura del QR dalla foto: solo dove il browser offre BarcodeDetector (Chrome su Android). Su iPhone si incolla il testo.
const lettoreQrDisponibile = () => typeof window.BarcodeDetector === 'function';
// Mese mostrato in «Quanto versare»: si riallinea da solo al mese corrente quando questo cambia.
let meseAcqua = meseDi(todayIso());
let contoNegativo = false;
let annullaUltima = null;
// Pagamento corretto con un importo diverso dal previsto: id del movimento da usare per le prossime scadenze.
let propostaImporto = null;
// Form del fondo imprevisti aperto (attivazione o modifica).
let formImprevisti = false;
let salvataggioInCorso = false;
let focusImporto = false;
let importSession = 0;
let updateRegistration = null;
let reloadApproved = false;
let deferredInstallPrompt = null;
let toastTimer = null;
const bozza = nuovaBozza();

const app = document.querySelector('#app');
const backupFileInput = document.querySelector('#backup-file');
const toastElement = document.createElement('div');
toastElement.className = 'toast';
toastElement.setAttribute('role', 'status');
toastElement.setAttribute('aria-live', 'polite');
toastElement.hidden = true;
const storageNotice = document.createElement('div');
storageNotice.className = 'avviso avviso-errore';
storageNotice.setAttribute('role', 'alert');
storageNotice.hidden = true;
const updateNotice = document.createElement('div');
updateNotice.className = 'avviso';
updateNotice.setAttribute('role', 'status');
updateNotice.hidden = true;
document.body.append(storageNotice, updateNotice, toastElement);

function dataOrologio() {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}
// Orologio indietro (viaggio verso ovest, data corretta a mano): i dati possono avere date di «domani».
// Entro TOLLERANZA_OROLOGIO giorni l'app usa come oggi la data più recente dei dati, finché il calendario
// non la raggiunge; oltre, non indovina e chiede di controllare data e ora del dispositivo.
const TOLLERANZA_OROLOGIO = 2;
function todayIso() {
  const orologio = dataOrologio();
  return oggiMinimo !== null && oggiMinimo > orologio ? oggiMinimo : orologio;
}
// Restituisce true se i dati sono utilizzabili con l'orologio attuale (eventualmente alzando «oggi»).
function allineaOrologio(grezzo) {
  const ultima = ultimaDataNeiDati(grezzo), orologio = dataOrologio();
  if (ultima === null || ultima <= todayIso()) return true;
  if (giorniTra(orologio, ultima) > TOLLERANZA_OROLOGIO) return false;
  oggiMinimo = ultima;
  return true;
}
function escapeHtml(value) {
  return String(value ?? '').replace(/[&<>"']/g, character => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[character]);
}
const formatoPercento = new Intl.NumberFormat('it-IT', { style: 'percent', maximumFractionDigits: 0 });
const formatoGiorno = new Intl.DateTimeFormat('it-IT', { day: 'numeric', month: 'short', timeZone: 'UTC' });
const formatoGiornoAnno = new Intl.DateTimeFormat('it-IT', { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'UTC' });
const utc = iso => new Date(Date.UTC(Number(iso.slice(0, 4)), Number(iso.slice(5, 7)) - 1, Number(iso.slice(8, 10))));
function dataBreve(iso) { return (iso.slice(0, 4) === todayIso().slice(0, 4) ? formatoGiorno : formatoGiornoAnno).format(utc(iso)); }
function nuovoId() {
  if (typeof globalThis.crypto?.randomUUID === 'function') return globalThis.crypto.randomUUID();
  return `m-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`;
}
function nuovaBozza() {
  return { tipo: 'spesa', categoria: { spesa: null, entrata: null, risparmio: null }, importo: '', data: null, nota: '', fine: '',
    ripete: 0, primaPagata: true, nelPiano: true, modificaId: null, modificaRicorrenzaId: null, aumento: '' };
}
function resetBozza({ tieniTipo = true } = {}) {
  const { tipo, categoria } = bozza;
  Object.assign(bozza, nuovaBozza());
  if (tieniTipo) Object.assign(bozza, { tipo, categoria });
}

// Con un'azione (Annulla) il messaggio resta 10 secondi e il tempo si ferma mentre ci sei sopra col dito,
// col mouse o col focus: chi legge piano o usa la tastiera fa in tempo (WCAG 2.2.1).
const DURATA_TOAST = 3000, DURATA_TOAST_AZIONE = 10000;
let durataToast = DURATA_TOAST, toastInUso = false;
function avviaTimerToast() {
  clearTimeout(toastTimer);
  if (!toastInUso) toastTimer = setTimeout(() => { toastElement.hidden = true; }, durataToast);
}
function showToast(message, isError = false, azione = null) {
  clearTimeout(toastTimer);
  toastInUso = false; // il messaggio precedente può essere sparito col focus dentro: si riparte puliti
  toastElement.textContent = message;
  toastElement.classList.toggle('errore', isError);
  if (azione) {
    const button = document.createElement('button');
    button.type = 'button';
    button.className = 'toast-azione';
    button.dataset.action = azione.action;
    button.textContent = azione.label;
    toastElement.append(button);
  }
  toastElement.hidden = false;
  durataToast = azione ? DURATA_TOAST_AZIONE : DURATA_TOAST;
  avviaTimerToast();
}
for (const [evento, inUso] of [['pointerenter', true], ['pointerleave', false], ['focusin', true], ['focusout', false]]) {
  toastElement.addEventListener(evento, () => { toastInUso = inUso; if (inUso) clearTimeout(toastTimer); else avviaTimerToast(); });
}
function showStorageProblem(message, conflict = false) {
  archivio.blocca();
  storageNotice.hidden = false;
  storageNotice.innerHTML = `<strong>${escapeHtml(message)}</strong> <button class="text-button" type="button" data-action="esporta-conflitto">Esporta copia locale</button> <button class="text-button" type="button" data-action="ricarica">Ricarica</button>`;
  if (conflict) showToast(message, true);
}

// ---- Archivio locale ------------------------------------------------------
// Esegue action() nel blocco esclusivo; se il blocco non è disponibile lo dice e non salva nulla.
function withStorageLock(action) {
  try {
    const result = archivio.conBlocco(action);
    return result?.then ? result.catch(error => { showStorageProblem(`Salvataggio bloccato: ${error.message}`); return false; }) : result;
  } catch (error) {
    showStorageProblem(error.codice === 'blocco-assente' ? `Salvataggi bloccati: ${error.message}` : `Salvataggio bloccato: ${error.message}`);
    return false;
  }
}
function persist() { archivio.scrivi(dati); }
// Archiviazione permanente: chiesta al browser dopo il primo salvataggio, così i dati non vengono
// eliminati per liberare spazio (Safari e Chrome possono svuotare lo storage dei siti poco usati).
let archiviazione = 'sconosciuta';
let archiviazioneRichiesta = false;
async function chiediArchiviazionePermanente() {
  if (archiviazioneRichiesta || !navigator.storage?.persist) return;
  archiviazioneRichiesta = true;
  try {
    archiviazione = (await navigator.storage.persisted?.()) || (await navigator.storage.persist()) ? 'permanente' : 'normale';
  } catch { archiviazione = 'normale'; }
  if (vista === 'impostazioni') render();
}
function afterSave(result, done) {
  return result?.then ? result.then(saved => { done(saved === true); return saved; }) : (done(result === true), result);
}
// cambia(dati) restituisce dati nuovi; in caso di errore nulla cambia, né in memoria né nel browser.
function commit(cambia, { messaggio = null, azione = null, dopo = () => {}, errore = null, guardia = null } = {}) {
  const esito = withStorageLock(() => {
    const precedenti = dati;
    try {
      if (guardia && !guardia()) { showToast('Operazione superata da una più recente: nessun dato è stato sostituito.', true); return false; }
      if (archivio.inConflitto()) {
        showStorageProblem('Un’altra scheda ha salvato dati più recenti. Salvataggio bloccato: nessun dato è stato sostituito.', true);
        return false;
      }
      const nuovi = cambia(dati);
      validaDati(nuovi, todayIso());
      dati = nuovi;
      persist();
      return true;
    } catch (error) {
      dati = precedenti;
      const testoErrore = `Operazione non riuscita: ${error.message}`;
      if (errore) errore(testoErrore); else showToast(testoErrore, true);
      return false;
    }
  });
  return afterSave(esito, ok => {
    if (!ok) return;
    chiediArchiviazionePermanente();
    dopo();
    render();
    if (messaggio) showToast(messaggio, false, azione);
    programmaPromemoria();
  });
}
// Operazione annullabile dal toast: annulla(dati) riporta i dati come prima.
function commitAnnullabile(cambia, annulla, messaggio, dopo = () => {}) {
  return commit(cambia, { messaggio, azione: { action: 'annulla', label: 'Annulla' }, dopo: () => { annullaUltima = annulla; dopo(); } });
}
function loadSavedState() {
  const { grezzo, chiave } = archivio.carica();
  if (grezzo === null) return;
  if (!allineaOrologio(grezzo)) throw new ErroreOrologio(ultimaDataNeiDati(grezzo));
  if (oggiMinimo !== null) avvisoOrologio = true;
  if (chiave === CHIAVE_ARCHIVIO) { dati = migraDati(grezzo, todayIso()); return; }
  // Dati di una versione precedente: conversione salvata nella chiave nuova, la vecchia resta intatta.
  const convertiti = migraDati(grezzo, todayIso());
  dati = convertiti;
  const esito = withStorageLock(() => {
    if (archivio.inConflitto()) {
      showStorageProblem('Un’altra scheda ha già convertito i dati. Ricarica la pagina: nulla è stato sovrascritto.');
      return false;
    }
    try { dati = convertiti; persist(); return true; }
    catch (error) { showStorageProblem(`Conversione non salvata: ${error.message}. I dati precedenti sono intatti.`); return false; }
  });
  afterSave(esito, ok => {
    if (!ok) return;
    render();
    showToast(`Dati precedenti convertiti: ${convertiti.movimenti.length} movimenti e ${convertiti.ricorrenze.length} scadenze.`);
  });
}

// ---- Backup ---------------------------------------------------------------
// Nell'app nativa il download del browser non esiste: il file si scrive nella cache dell'app e si apre
// il pannello «Condividi» del telefono (Salva su File, Drive, email…). true se condiviso, false se annullato.
async function salvaNelTelefono(nome, contenuto) {
  const file = pluginNativo('Filesystem'), condividi = pluginNativo('Share');
  if (!file || !condividi) { showToast('Esportazione non disponibile in questa versione dell’app.', true); return false; }
  try {
    const { uri } = await file.writeFile({ path: nome, data: JSON.stringify(contenuto, null, 2), directory: 'CACHE', encoding: 'utf8' });
    await condividi.share({ title: nome, files: [uri] });
    return true;
  } catch (error) {
    if (!/cancel/i.test(String(error?.message ?? error))) showToast(`File non salvato: ${error?.message ?? error}`, true);
    return false;
  }
}
function scarica(nome, contenuto) {
  if (nativa()) { salvaNelTelefono(nome, contenuto); return; }
  const url = URL.createObjectURL(new Blob([JSON.stringify(contenuto, null, 2)], { type: 'application/json' }));
  const anchor = document.createElement('a');
  anchor.href = url;
  anchor.download = nome;
  document.body.append(anchor);
  anchor.click();
  anchor.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
// Dove il browser offre «Salva con nome» (showSaveFilePicker) il backup risulta fatto solo se il file è stato
// scritto; annullando la finestra il promemoria resta. Altrove (es. Safari) il download non dice se è andato
// a buon fine: si considera fatto, come prima. La revisione segnata è quella dei dati esportati.
async function exportBackup() {
  const nome = `scadenzario-backup-${todayIso()}.json`, revisione = archivio.revisione, oggi = todayIso();
  const contenuto = { app: 'Scadenzario', esportatoIl: new Date().toISOString(), ...dati };
  const fatto = () => {
    archivio.segnaBackup(oggi, revisione);
    showToast('Backup esportato: conservalo fuori dal telefono (email, cloud o computer).');
    if (vista === 'home' || vista === 'impostazioni') render();
  };
  if (nativa()) {
    if (await salvaNelTelefono(nome, contenuto)) fatto(); else showToast('Backup non salvato: nessuna destinazione scelta.');
    return;
  }
  if (typeof window.showSaveFilePicker === 'function') {
    let file = null;
    try { file = await window.showSaveFilePicker({ suggestedName: nome, types: [{ description: 'Backup Scadenzario', accept: { 'application/json': ['.json'] } }] }); }
    catch (error) { if (error?.name === 'AbortError') { showToast('Backup non salvato: nessun file scelto.'); return; } }
    if (file) {
      try { const scrittura = await file.createWritable(); await scrittura.write(JSON.stringify(contenuto, null, 2)); await scrittura.close(); }
      catch (error) { showToast(`Backup non salvato: ${error.message}`, true); return; }
      fatto();
      return;
    }
  }
  scarica(nome, contenuto);
  fatto();
}
function exportConflictDraft() {
  scarica(`scadenzario-copia-locale-${todayIso()}.json`, { app: 'Scadenzario', conflictDraft: true, sourceRevision: archivio.revisione, esportatoIl: new Date().toISOString(), ...dati });
}
async function restoreBackup(file) {
  const session = ++importSession, expected = archivio.firma;
  try {
    if (file.size > LIMITE_BACKUP) throw new Error('backup oltre il limite di 5 MB.');
    const text = await file.text();
    if (session !== importSession) return;
    if (archivio.firma !== expected) throw new Error('i dati sono cambiati durante la lettura. Riprova.');
    const parsed = JSON.parse(text);
    if (parsed?.conflictDraft === true) throw new Error('è una copia di conflitto: confrontala a mano, non può sostituire i dati.');
    if (parsed?.app !== 'Scadenzario') throw new Error('non è un backup Scadenzario.');
    if (!allineaOrologio(parsed)) throw new Error(`contiene date fino al ${dataBreve(ultimaDataNeiDati(parsed))}, ma questo dispositivo segna il ${dataBreve(dataOrologio())}. Controlla data e ora del dispositivo e riprova.`);
    const nuovi = migraDati(parsed, todayIso());
    conferma({ titolo: 'Ripristinare il backup?', testo: `Contiene ${nuovi.movimenti.length} movimenti e ${nuovi.ricorrenze.length} scadenze e sostituisce tutti i dati ${doveStannoIDati()}.`, scelte: [{ etichetta: 'Sostituisci i dati', valore: true }], distruttivo: true },
      () => commit(() => nuovi, {
        messaggio: `Backup ripristinato: ${nuovi.movimenti.length} movimenti e ${nuovi.ricorrenze.length} scadenze.`,
        guardia: () => session === importSession && archivio.firma === expected,
        dopo: () => { resetBozza({ tieniTipo: false }); vista = 'home'; meseReport = meseDi(todayIso()); filtroCategoria = null; annullaUltima = null; },
      }));
  } catch (error) {
    if (session === importSession) showToast(`Backup non importato: ${error.message}`, true);
  } finally {
    if (session === importSession && backupFileInput) backupFileInput.value = '';
  }
}
function cancellaTutto() {
  conferma({ titolo: 'Cancellare tutti i dati?', testo: `Movimenti, scadenze, saldo e archivio spariscono ${doveStannoIDati()}. Esporta prima un backup se ti serve.`, scelte: [{ etichetta: 'Continua', valore: true }], distruttivo: true },
    () => chiedi({ titolo: 'Conferma la cancellazione', testo: 'Non si può annullare.', campo: { etichetta: 'Scrivi CANCELLA', maxlength: 20 }, scelte: [{ etichetta: 'Cancella tutto', valore: true }], distruttivo: true },
      testo => { if (testo !== 'CANCELLA') { showToast('Cancellazione annullata: nessun dato è stato eliminato.'); return; } cancellaDavvero(); }));
}
function cancellaDavvero() {
  const esito = withStorageLock(() => {
    const precedenti = dati;
    try {
      if (archivio.inConflitto()) { showStorageProblem('Un’altra scheda ha salvato dati più recenti. Cancellazione bloccata.', true); return false; }
      dati = datiVuoti();
      persist();
      archivio.rimuoviPrecedenti();
      archivio.dimenticaBackup();
      return true;
    } catch (error) { dati = precedenti; showToast(`Cancellazione non riuscita: ${error.message}`, true); return false; }
  });
  afterSave(esito, ok => {
    if (!ok) return;
    resetBozza({ tieniTipo: false }); annullaUltima = null; vista = 'home'; render(); showToast('Tutti i dati sono stati cancellati.');
  });
}

// ---- Registra -------------------------------------------------------------
function categoriaScelta(tipo) {
  const gruppo = gruppoCategoria(tipo), elenco = dati.categorie[gruppo];
  const scelta = bozza.categoria[gruppo];
  if (scelta && (elenco.includes(scelta) || bozza.modificaId !== null || bozza.modificaRicorrenzaId !== null)) return scelta;
  return categorieOrdinate(gruppo)[0];
}
function valoreCampo(selector) { return String(document.querySelector(selector)?.value ?? ''); }
function erroreForm(message, selector = '#errore-movimento', fuoco = '#importo') {
  const node = document.querySelector(selector);
  if (node) node.textContent = message;
  document.querySelector(fuoco)?.focus();
}
// Dopo il salvataggio il foglio si chiude e si torna dove si era; tipo e categoria restano per la prossima volta.
function dopoSalvataggio(tipo, categoria) {
  return () => { resetBozza(); bozza.tipo = tipo; bozza.categoria[gruppoCategoria(tipo)] = categoria; chiudiFoglioStato(); vibra(); };
}
function salvaMovimento() {
  if (salvataggioInCorso) return;
  const cents = leggiImporto(valoreCampo('#importo'));
  if (cents === null) { erroreForm('Inserisci un importo maggiore di zero, ad esempio 12,50.'); return; }
  const oggi = todayIso(), tipo = bozza.tipo, categoria = categoriaScelta(tipo);
  const nota = valoreCampo('#nota').trim(), data = valoreCampo('#data') || oggi;
  let cambia, messaggio;
  if (bozza.modificaRicorrenzaId !== null) {
    const id = bozza.modificaRicorrenzaId;
    const campi = { titolo: nota || categoria, importoCents: cents, categoria, fine: valoreCampo('#fine') || null };
    const originale = dati.ricorrenze.find(r => r.id === id);
    if (originale && conAumento(originale)) {
      const testo = valoreCampo('#aumento').trim().replace('%', '');
      const aumento = testo === '' ? 0 : Number(testo);
      if (!Number.isInteger(aumento) || aumento < 0 || aumento > AUMENTO_MASSIMO) { erroreForm(`Aumento annuo: un numero intero da 0 a ${AUMENTO_MASSIMO}, oppure vuoto.`, '#errore-movimento', '#aumento'); return; }
      campi.aumentoAnnuo = aumento || null;
    }
    if (originale && dataRicorrenzaModificabile(originale) && valoreCampo('#data') && data !== originale.inizio) campi.inizio = data;
    cambia = d => modificaRicorrenza(d, id, campi, oggi);
    messaggio = `Scadenza aggiornata: ${nota || categoria} ${euro(cents)}`;
  } else if (bozza.modificaId !== null) {
    const movimento = { id: bozza.modificaId, tipo, importoCents: cents, categoria, data };
    if (nota) movimento.nota = nota;
    cambia = d => modificaMovimento(d, movimento, oggi);
    messaggio = `Aggiornato: ${ETICHETTE_TIPO[tipo]} ${euro(cents)}`;
    // Pagamento di una scadenza ricorrente con un importo diverso dal previsto: proponi di usarlo per le prossime.
    let proposta = null;
    try { proposta = propostaNuovoImporto(cambia(dati), movimento.id, oggi); } catch { /* l'errore lo mostra commit */ }
    if (proposta) {
      messaggio += `. Il previsto era ${euro(proposta.previstoCents)}: usare ${euro(proposta.nuovoCents)} dalla prossima scadenza di ${proposta.titolo}?`;
      salvataggioInCorso = true;
      const esito = commit(cambia, { messaggio, azione: { action: 'usa-importo', label: 'Usa per le prossime' }, dopo: () => { dopoSalvataggio(tipo, categoria)(); propostaImporto = movimento.id; }, errore: erroreForm });
      afterSave(esito, () => { salvataggioInCorso = false; });
      return;
    }
  } else if (TIPI_RICORRENZA.includes(tipo) && (bozza.ripete > 0 || data > oggi)) {
    // Ricorrente, oppure una tantum futura: diventa una scadenza programmata, non un movimento.
    const ricorrenza = { id: nuovoId(), tipo, titolo: nota || categoria, importoCents: cents, categoria, inizio: data, ogniMesi: bozza.ripete, fine: bozza.ripete > 0 ? valoreCampo('#fine') || null : null, saltate: [] };
    const pagaSubito = bozza.ripete > 0 && bozza.primaPagata && data <= oggi;
    const idPagamento = nuovoId();
    // Spesa certa futura o non mensile: entra nel piano di accantonamento (fondo dedicato), salvo scelta contraria.
    const nelPiano = tipo === 'spesa' && bozza.ripete !== 1 && bozza.nelPiano && (bozza.ripete > 1 || data > oggi);
    cambia = d => {
      const conRicorrenza = nelPiano
        ? aggiungiImpegno(d, { id: ricorrenza.id, titolo: ricorrenza.titolo, importoCents: cents, categoria, inizio: data, ogniMesi: bozza.ripete }, oggi)
        : aggiungiRicorrenza(d, ricorrenza, oggi);
      const conFine = nelPiano && ricorrenza.fine ? modificaRicorrenza(conRicorrenza, ricorrenza.id, { fine: ricorrenza.fine }, oggi) : conRicorrenza;
      return pagaSubito ? pagaScadenza(conFine, ricorrenza.id, data, oggi, idPagamento) : conFine;
    };
    messaggio = (bozza.ripete > 0 ? `Scadenza creata: ${ricorrenza.titolo} ${euro(cents)}, ${etichettaCadenza(bozza.ripete).toLowerCase()}` : `Programmata per il ${dataBreve(data)}: ${ricorrenza.titolo} ${euro(cents)}`)
      + (nelPiano ? '. Nel piano: trovi la quota mensile in «Acqua alla gola».' : '');
  } else {
    if (data > oggi) { erroreForm('Accantonamenti e prelievi non possono avere una data futura.', '#errore-movimento', '#data'); return; }
    const movimento = { id: nuovoId(), tipo, importoCents: cents, categoria, data };
    if (nota) movimento.nota = nota;
    cambia = d => aggiungiMovimento(d, movimento, oggi);
    messaggio = `Salvato: ${ETICHETTE_TIPO[tipo]} ${euro(cents)} · ${categoria}`;
  }
  salvataggioInCorso = true;
  const esito = commit(cambia, { messaggio, dopo: dopoSalvataggio(tipo, categoria), errore: erroreForm });
  afterSave(esito, () => { salvataggioInCorso = false; });
}
// La data di una scadenza si sposta solo se non ci sono pagamenti né date saltate (stessa regola del modello).
// Prossime scadenze nella modifica di una serie: l'importo di ognuna si può cambiare solo per quella.
function listaProssime(r, oggi) {
  const prossime = prossimeScadenze(dati, r, oggi);
  if (!prossime.length) return '';
  return `<h3>Prossime scadenze</h3><ul class="righe">${prossime.map(p => `<li class="riga"><span class="riga-data">${escapeHtml(dataBreve(p.chiave))}</span>
    <span class="riga-testo"><span class="riga-dettaglio">${p.proprio ? 'importo solo per questa scadenza' : 'importo della serie'}</span></span>
    <strong class="importo-${escapeHtml(r.tipo)}">${escapeHtml(euro(p.importoCents))}</strong>
    <span class="riga-azioni"><button type="button" class="button piccolo" data-action="importo-scadenza" data-id="${escapeHtml(r.id)}" data-chiave="${escapeHtml(p.chiave)}" aria-label="Cambia l’importo solo per la scadenza del ${escapeHtml(dataBreve(p.chiave))}">Cambia</button>${p.proprio ? `<button type="button" class="button piccolo" data-action="importo-serie" data-id="${escapeHtml(r.id)}" data-chiave="${escapeHtml(p.chiave)}" aria-label="Torna all’importo della serie per la scadenza del ${escapeHtml(dataBreve(p.chiave))}">Ripristina</button>` : ''}</span></li>`).join('')}</ul>
    <p class="nota-piccola">«Cambia» vale solo per quella scadenza (es. un rinnovo già comunicato); l’importo sopra vale per le altre.</p>`;
}
function importoScadenza(id, chiave, ripristina) {
  const r = dati.ricorrenze.find(x => x.id === id), oggi = todayIso();
  if (!r) return;
  const applica = cents => commitAnnullabile(d => impostaImportoScadenza(d, id, chiave, cents, oggi), d => ({ ...d, ricorrenze: d.ricorrenze.map(x => x.id === id ? r : x) }),
    ripristina ? `Scadenza del ${dataBreve(chiave)}: torna all’importo della serie.` : `Scadenza del ${dataBreve(chiave)}: ${euro(cents)} solo per questa.`);
  if (ripristina) { applica(null); return; }
  const attuale = importoOccorrenza(r, chiave);
  chiedi({ titolo: `${r.titolo}: scadenza del ${dataBreve(chiave)}`, testo: 'Il nuovo importo vale solo per questa scadenza: le altre non cambiano.', campo: { etichetta: 'Importo in €', valore: importoPerCampo(attuale), inputmode: 'decimal' }, scelte: [{ etichetta: 'Usa questo importo', valore: true }] }, testo => {
    if (testo === null) return;
    const cents = leggiImporto(testo);
    if (cents === null) { showToast('Importo non valido: inserisci un importo maggiore di zero, ad esempio 650,00.', true); return; }
    if (cents !== attuale) applica(cents);
  });
}
function fondoDiNome(nome) { return fondi(dati.movimenti).find(f => f.nome === nome)?.cents ?? 0; }
// Spesa che dai movimenti sembra ripetersi: diventa un impegno con la prossima data e l'ultimo importo.
function pianificaSuggerita(chiave, ignora) {
  const oggi = todayIso(), v = speseRicorrentiNonPianificate(dati, oggi).find(x => x.chiave === chiave);
  if (!v) return;
  if (ignora) { commitAnnullabile(d => ignoraSuggerimento(d, chiave, oggi), d => { const { ignorati = [], ...resto } = d; const altri = ignorati.filter(k => k !== chiave); return altri.length ? { ...resto, ignorati: altri } : resto; }, `Non verrà più proposta: ${v.titolo}.`); return; }
  const id = nuovoId(), quotePrima = dati.quoteCostanti;
  // Il primo impegno può attivare la cifra costante: annullando torna anche la scelta di prima.
  const annulla = d => { const { quoteCostanti, ...senza } = eliminaRicorrenza(d, id, todayIso()); return quotePrima === undefined ? senza : { ...senza, quoteCostanti: quotePrima }; };
  commitAnnullabile(d => aggiungiImpegno(d, { id, titolo: v.titolo, importoCents: v.importoCents, categoria: v.categoria, inizio: v.prossima, ogniMesi: v.ogniMesi }, oggi),
    annulla, `Nel piano: ${v.titolo} ${euro(v.importoCents)}, ${etichettaCadenza(v.ogniMesi).toLowerCase()}, prossima il ${dataBreve(v.prossima)}. Correggi data e importo da «Modifica».`);
}
function conAumento(r) { return r.tipo === 'spesa' && r.ogniMesi > 0; }
function usaImporto() {
  const id = propostaImporto, oggi = todayIso();
  propostaImporto = null;
  const proposta = id ? propostaNuovoImporto(dati, id, oggi) : null;
  if (!proposta) return;
  const r = dati.ricorrenze.find(x => x.id === proposta.serieId);
  commitAnnullabile(d => usaImportoPagato(d, id, oggi), d => ({ ...d, ricorrenze: d.ricorrenze.map(x => x.id === r.id ? r : x) }),
    `${proposta.titolo}: dalla prossima scadenza (${dataBreve(proposta.prossima)}) ${euro(proposta.nuovoCents)}.`);
}
function dataRicorrenzaModificabile(r) { return r.saltate.length === 0 && !dati.movimenti.some(m => m.serieId === r.id); }
function apriModifica(id) {
  const m = dati.movimenti.find(x => x.id === id);
  if (!m) return;
  resetBozza({ tieniTipo: false });
  Object.assign(bozza, { tipo: m.tipo, importo: importoPerCampo(m.importoCents), data: m.data, nota: m.nota ?? '', modificaId: m.id });
  bozza.categoria[gruppoCategoria(m.tipo)] = m.categoria;
  apriFoglio();
}
function apriModificaRicorrenza(id) {
  const r = dati.ricorrenze.find(x => x.id === id);
  if (!r) return;
  resetBozza({ tieniTipo: false });
  // Con l'aumento annuo l'importo mostrato è quello della prossima scadenza.
  const importo = r.aumentoAnnuo ? importoOccorrenza(r, prossimaData(dati, r, todayIso()) ?? r.inizio) : r.importoCents;
  Object.assign(bozza, { tipo: r.tipo, importo: importoPerCampo(importo), data: r.inizio, nota: r.titolo, fine: r.fine ?? '', ripete: r.ogniMesi, modificaRicorrenzaId: r.id, aumento: r.aumentoAnnuo ? String(r.aumentoAnnuo) : '' });
  bozza.categoria[r.tipo] = r.categoria;
  apriFoglio();
}
function elimina(id) {
  const m = dati.movimenti.find(x => x.id === id);
  if (!m) return;
  const prima = dati;
  commitAnnullabile(d => eliminaMovimento(d, id, todayIso()), d => ripristinaEliminato(d, prima, id, todayIso()),
    `Eliminato: ${ETICHETTE_TIPO[m.tipo]} ${euro(m.importoCents)}`, () => { if (bozza.modificaId === id) { resetBozza(); chiudiFoglioStato(); } });
}
function nuovaCategoria(gruppo) {
  const etichette = { spesa: 'spese', entrata: 'entrate', risparmio: 'fondi di accantonamento' };
  chiedi({ titolo: 'Nuova categoria', testo: `Si aggiunge alle categorie di ${etichette[gruppo]}.`, campo: { etichetta: 'Nome', maxlength: 40 }, scelte: [{ etichetta: 'Aggiungi', valore: true }] }, nome => {
    if (nome === null || !nome.trim()) return;
    commit(d => aggiungiCategoria(d, gruppo, nome, todayIso()), {
      messaggio: 'Categoria aggiunta.',
      dopo: () => { bozza.categoria[gruppo] = nome.trim().replace(/\s+/g, ' '); },
    });
  });
}

const segnoTipo = { spesa: '−', entrata: '+', risparmio: '−', prelievo: '+' };
// Stato vuoto: una frase che dice cosa manca e, se serve, il passo successivo.
function statoVuoto(testo, azione = '') { return `<div class="vuoto"><p>${escapeHtml(testo)}</p>${azione}</div>`; }
function listaMovimenti(elenco, vuoto) {
  if (!elenco.length) return statoVuoto(vuoto, '<button class="button piccolo" type="button" data-action="nuovo">+ Registra un movimento</button>');
  return `<ul class="righe">${elenco.map(m => `<li class="riga">
    <button type="button" class="riga-apri" data-action="modifica" data-id="${escapeHtml(m.id)}" aria-label="Modifica: ${escapeHtml(ETICHETTE_TIPO[m.tipo])} ${escapeHtml(m.categoria)} ${escapeHtml(euro(m.importoCents))}">
      <span class="riga-testo"><span class="riga-titolo">${escapeHtml(m.categoria)}</span><span class="riga-dettaglio">${escapeHtml(dataBreve(m.data))}${m.tipo !== 'spesa' ? ` · ${escapeHtml(ETICHETTE_TIPO[m.tipo])}` : ''}${m.nota ? ` · ${escapeHtml(m.nota)}` : ''}</span></span>
      <strong class="importo-${escapeHtml(m.tipo)}">${segnoTipo[m.tipo]}${escapeHtml(euro(m.importoCents))}</strong><span class="riga-freccia" aria-hidden="true">›</span>
    </button>
  </li>`).join('')}</ul>`;
}
// Categorie in ordine d'uso (ultimi 90 giorni), a parità nell'ordine scelto dall'utente: le più usate
// sono le prime della riga, già sotto il pollice. La categoria proposta è la più usata, o l'ultima scelta.
const GIORNI_USO_CATEGORIE = 90;
function categorieOrdinate(gruppo) {
  const oggi = todayIso(), uso = new Map();
  for (const m of dati.movimenti) {
    if (gruppoCategoria(m.tipo) !== gruppo || m.data > oggi || giorniTra(m.data, oggi) > GIORNI_USO_CATEGORIE) continue;
    uso.set(m.categoria, (uso.get(m.categoria) ?? 0) + 1);
  }
  return dati.categorie[gruppo].map((c, i) => [c, uso.get(c) ?? 0, i]).sort((a, b) => b[1] - a[1] || a[2] - b[2]).map(([c]) => c);
}
function chips(gruppo, scelta) {
  const ordinate = categorieOrdinate(gruppo);
  const elenco = ordinate.includes(scelta) ? ordinate : [...ordinate, scelta];
  return `${elenco.map(c => `<button type="button" class="chip" data-action="categoria" data-categoria="${escapeHtml(c)}" aria-pressed="${c === scelta}">${escapeHtml(c)}</button>`).join('')}<button type="button" class="chip chip-nuova" data-action="nuova-categoria" data-gruppo="${gruppo}">+ Nuova</button>`;
}
function ieri(oggi) { return new Date(utc(oggi).getTime() - 864e5).toISOString().slice(0, 10); }
// ---- Finestre dell'app al posto di confirm/prompt del browser -------------------------------------
// Dentro l'app per telefono le finestre del browser sembrano un sito («localhost dice…») e la richiesta
// di un importo apre la tastiera sbagliata. Qui: un foglio dal basso con domanda, eventuale campo e
// scelte con un nome chiaro. La risposta riprende l'azione con `dopo(valore)`: il valore della scelta,
// il testo del campo, oppure null se si chiude (Annulla, sfondo, Esc, Indietro).
function chiedi({ titolo, testo = '', scelte = [{ etichetta: 'Conferma', valore: true }], annulla = 'Annulla', campo = null, distruttivo = false }, dopo) {
  const fuocoPrima = dialogo ? dialogo.fuocoPrima : focusDaRicordare()?.selettore ?? null;
  dialogo = { titolo, testo, scelte, annulla, campo: campo && { ...campo, valore: campo.valore ?? '' }, distruttivo, dopo, fuocoPrima };
  focusDialogo = true;
  render();
}
// Conferma semplice: l'azione parte solo con la scelta principale.
function conferma(opzioni, azione) { chiedi(opzioni, valore => { if (valore) return azione(); }); }
function rispondiDialogo(valore) {
  if (!dialogo) return undefined;
  const { dopo, fuocoPrima } = dialogo;
  dialogo = null;
  fuocoForzato = fuocoPrima ?? '';
  const esito = dopo(valore);
  if (!dialogo) render();
  return esito;
}
function finestraDialogo() {
  const d = dialogo;
  const campo = d.campo ? `<label class="campo">${escapeHtml(d.campo.etichetta)}<input id="dialogo-campo" value="${escapeHtml(d.campo.valore)}" autocomplete="off" enterkeyhint="done"${d.campo.inputmode ? ` inputmode="${d.campo.inputmode}"` : ''}${d.campo.maxlength ? ` maxlength="${d.campo.maxlength}"` : ''}></label>` : '';
  const scelte = d.scelte.map((s, i) => `<button class="button${i === 0 ? d.distruttivo ? ' primario distruttivo-pieno' : ' primario' : ''}" ${d.campo && i === 0 ? 'type="submit"' : 'type="button"'} id="dialogo-scelta-${i}" data-action="dialogo-scelta" data-indice="${i}">${escapeHtml(s.etichetta)}</button>`).join('');
  return `<div class="dialogo-sfondo" data-action="dialogo-annulla" aria-hidden="true"></div>
  <form class="dialogo" id="form-dialogo" role="alertdialog" aria-modal="true" aria-labelledby="titolo-dialogo"${d.testo ? ' aria-describedby="testo-dialogo"' : ''} novalidate>
    <h2 id="titolo-dialogo">${escapeHtml(d.titolo)}</h2>${d.testo ? `<p id="testo-dialogo">${escapeHtml(d.testo)}</p>` : ''}${campo}
    <div class="dialogo-azioni">${scelte}<button class="button" type="button" id="dialogo-annulla" data-action="dialogo-annulla">${escapeHtml(d.annulla)}</button></div>
  </form>`;
}

function apriFoglio(tipo = 'movimento') {
  if (!foglio) { fuocoPrimaFoglio = focusDaRicordare()?.selettore ?? null; storiaAggiungi({ foglio: true }); }
  foglio = tipo; areaAperta = null; piuOpzioni = false; focusImporto = true;
  render();
}
// Chiude il foglio senza ridisegnare (lo fa chi chiama, es. commit): il focus torna al controllo di partenza.
function chiudiFoglioStato() {
  if (!foglio) return;
  foglio = null; piuOpzioni = false; pannelloQr = false;
  fuocoForzato = fuocoPrimaFoglio ?? '';
  fuocoPrimaFoglio = null;
  storiaTogli('foglio');
}
// Dopo Termina, Elimina o «Togli dal piano» dal foglio della serie: il foglio si chiude.
function chiudiSerieInModifica() {
  if (bozza.modificaRicorrenzaId === null) return;
  resetBozza(); chiudiFoglioStato();
}
function chiudiFoglio() {
  if (bozza.modificaId !== null || bozza.modificaRicorrenzaId !== null) resetBozza();
  else if (foglio === 'movimento') bozza.importo = '';
  chiudiFoglioStato();
  render();
}
// Azioni sulla serie in modifica, che prima stavano su ogni riga: Termina (con pagamenti o già iniziata)
// oppure Elimina (mai iniziata). «Togli dal piano» sta nel corpo del foglio per gli impegni.
function azioniSerie(r, oggi) {
  const prossima = prossimaData(dati, r, oggi), pagamenti = dati.movimenti.some(m => m.serieId === r.id);
  if (r.inizio <= oggi || pagamenti) return prossima ? `<button type="button" class="button distruttivo" data-action="termina-ricorrenza" data-id="${escapeHtml(r.id)}">Termina</button>` : '';
  return `<button type="button" class="button distruttivo" data-action="elimina-ricorrenza" data-id="${escapeHtml(r.id)}">Elimina</button>`;
}
// Foglio del movimento: in vista l'essenziale (tipo, importo, categoria, data, Salva);
// nota, ripetizione e piano in «Più opzioni». In modifica di una scadenza è tutto aperto.
function foglioMovimento() {
  const oggi = todayIso();
  const { tipo } = bozza, gruppo = gruppoCategoria(tipo), scelta = categoriaScelta(tipo);
  const inModifica = bozza.modificaId !== null, inModificaRicorrenza = bozza.modificaRicorrenzaId !== null;
  const ricorrente = TIPI_RICORRENZA.includes(tipo) && !inModifica && (bozza.ripete > 0 || inModificaRicorrenza);
  const fondo = tipo === 'risparmio' || tipo === 'prelievo';
  const titolo = inModificaRicorrenza ? 'Modifica scadenza' : inModifica ? 'Modifica movimento' : ricorrente ? (tipo === 'entrata' ? 'Nuova entrata ricorrente' : 'Nuova scadenza') : 'Nuovo movimento';
  const toggle = inModifica || inModificaRicorrenza ? `<p class="tipo-fisso">${escapeHtml(ETICHETTE_TIPO[tipo])}</p>`
    : `<div class="tipo-toggle" role="group" aria-label="Tipo di movimento">${[['spesa', 'Spesa'], ['entrata', 'Entrata'], ['risparmio', 'Accantona']].map(([t, etichetta]) => `<button type="button" class="tipo tipo-${t}" data-action="tipo" data-tipo="${t}" aria-pressed="${t === tipo || t === 'risparmio' && fondo}">${etichetta}</button>`).join('')}</div>
      ${fondo ? `<div class="chips" role="group" aria-label="Verso del fondo"><button type="button" class="chip" data-action="tipo" data-tipo="risparmio" aria-pressed="${tipo === 'risparmio'}">Versa nel fondo</button><button type="button" class="chip" data-action="tipo" data-tipo="prelievo" aria-pressed="${tipo === 'prelievo'}">Preleva dal fondo</button></div>` : ''}`;
  const ricorrenzaInModifica = inModificaRicorrenza ? dati.ricorrenze.find(r => r.id === bozza.modificaRicorrenzaId) : null;
  const dataModificabile = Boolean(ricorrenzaInModifica) && dataRicorrenzaModificabile(ricorrenzaInModifica);
  const ripetizione = TIPI_RICORRENZA.includes(tipo) && !inModifica && !inModificaRicorrenza
    ? `<fieldset class="chips"><legend>Si ripete</legend>${CADENZE.map(([n, etichetta]) => `<button type="button" class="chip" data-action="ripete" data-mesi="${n}" aria-pressed="${n === bozza.ripete}">${etichetta}</button>`).join('')}</fieldset>`
    : inModificaRicorrenza ? `<p class="nota-piccola">${escapeHtml(etichettaCadenza(bozza.ripete))}. ${dataModificabile ? 'Puoi spostare la data finché non ci sono pagamenti.' : 'Per cambiare data o cadenza, termina questa scadenza e creane una nuova.'}</p>` : '';
  const pianoChip = tipo === 'spesa' && !inModifica && !inModificaRicorrenza && bozza.ripete !== 1
    ? `<button type="button" class="chip chip-larga" data-action="nel-piano" aria-pressed="${bozza.nelPiano}">${bozza.ripete > 1 ? 'Metti da parte una quota ogni mese per questa spesa' : 'Se la data è futura: metti da parte una quota ogni mese'}</button>` : '';
  // Data: Oggi / Ieri con un tocco, oppure il calendario del sistema.
  const data = bozza.data ?? oggi, dataIeri = ieri(oggi);
  // Oggi / Ieri servono per i movimenti; per la prima scadenza di una serie basta il calendario.
  const campoData = inModificaRicorrenza && !dataModificabile ? ''
    : ricorrente ? `<label class="campo" for="data"><span>Prima scadenza</span><input id="data" name="data" type="date" value="${escapeHtml(data)}" required></label>`
    : `<fieldset class="chips date-rapide"><legend>${ricorrente ? 'Prima scadenza' : 'Data'}</legend>
      <button type="button" class="chip" data-action="data-rapida" data-giorni="0" aria-pressed="${data === oggi}">Oggi</button>
      <button type="button" class="chip" data-action="data-rapida" data-giorni="1" aria-pressed="${data === dataIeri}">Ieri</button>
      <label class="chip chip-data${data !== oggi && data !== dataIeri ? ' scelta' : ''}" for="data"><span class="visually-hidden">Altra data</span><input id="data" name="data" type="date" value="${escapeHtml(data)}" required></label></fieldset>`;
  const altroAperto = piuOpzioni || ricorrente || inModificaRicorrenza || (inModifica && bozza.nota !== '');
  const altro = `
      <label class="campo" for="nota"><span>${ricorrente ? 'Nome (es. Netflix, affitto)' : 'Nota (facoltativa)'}</span><input id="nota" name="nota" maxlength="${ricorrente ? 100 : 200}" enterkeyhint="done" value="${escapeHtml(bozza.nota)}"></label>
      ${ripetizione}
      ${ricorrente ? `<label class="campo" for="fine"><span>Ultima scadenza (facoltativa)</span><input id="fine" name="fine" type="date" value="${escapeHtml(bozza.fine)}"></label>` : ''}
      ${ricorrenzaInModifica && conAumento(ricorrenzaInModifica) ? `<label class="campo" for="aumento"><span>Aumento annuo previsto (%, facoltativo)</span><input id="aumento" name="aumento" inputmode="numeric" maxlength="3" placeholder="es. 5" value="${escapeHtml(bozza.aumento)}"></label>` : ''}
      ${ricorrenzaInModifica ? listaProssime(ricorrenzaInModifica, oggi) : ''}
      ${ricorrenzaInModifica && conAumento(ricorrenzaInModifica) ? '<p class="nota-piccola">Con un aumento annuo l’importo sopra vale per la prossima scadenza; le successive crescono di quella percentuale ogni anno (es. assicurazione, abbonamenti). Le quote del piano ne tengono conto.</p>' : ''}
      ${ricorrente && !inModificaRicorrenza ? `<button type="button" class="chip chip-larga" data-action="prima-pagata" aria-pressed="${bozza.primaPagata}">${tipo === 'entrata' ? 'Prima entrata già incassata' : 'Prima scadenza già pagata'} (se la data è oggi o passata)</button>` : ''}
      ${pianoChip}
      ${!ricorrente && TIPI_RICORRENZA.includes(tipo) && !inModifica ? '<p class="nota-piccola">Con una data futura diventa una scadenza programmata.</p>' : ''}
      ${ricorrenzaInModifica?.pagaCon ? `<div class="dati-pagamento"><div class="card-testa"><strong>Dati per pagare: ${escapeHtml(istruzioniPagamento(ricorrenzaInModifica.pagaCon, '').titolo)}</strong>${bottonePaga(ricorrenzaInModifica)}</div>
        <p class="riga-dettaglio">${istruzioniPagamento(ricorrenzaInModifica.pagaCon, '').voci.filter(v => v.copia).map(v => `${escapeHtml(v.etichetta)} ${escapeHtml(v.mostra)}`).join(' · ')}</p>
        <button type="button" class="text-button" data-action="rimuovi-pagacon" data-id="${escapeHtml(ricorrenzaInModifica.id)}">Rimuovi i dati di pagamento</button></div>` : ''}
      ${ricorrenzaInModifica?.fondo ? `<button type="button" class="text-button" data-action="togli-impegno" data-id="${escapeHtml(ricorrenzaInModifica.id)}">Togli dal piano di accantonamento</button>` : ''}`;
  return `<form id="form-movimento" class="registra foglio-form" novalidate autocomplete="off">
    <div class="foglio-testa"><h2 id="titolo-foglio">${titolo}</h2><button type="button" class="icon-button foglio-chiudi" data-action="chiudi-foglio" aria-label="Chiudi">×</button></div>
    <div class="foglio-corpo">
      ${toggle}
      <label class="campo-importo" for="importo"><span>Importo in €</span>
        <input id="importo" name="importo" inputmode="decimal" enterkeyhint="done" placeholder="0,00" value="${escapeHtml(bozza.importo)}" aria-describedby="errore-movimento" required></label>
      <fieldset class="chips chips-riga"><legend>${fondo ? 'Fondo' : 'Categoria'}</legend>${chips(gruppo, scelta)}</fieldset>
      ${campoData}
      ${altroAperto ? altro : '<button type="button" class="text-button piu-opzioni" data-action="piu-opzioni" aria-expanded="false">Più opzioni: nota, si ripete, piano</button>'}
      <p class="errore" id="errore-movimento" role="alert"></p>
    </div>
    <div class="foglio-piede">${inModifica ? `<button class="button distruttivo" type="button" data-action="elimina" data-id="${escapeHtml(bozza.modificaId)}">Elimina</button>` : ''}${ricorrenzaInModifica ? azioniSerie(ricorrenzaInModifica, oggi) : ''}<button class="button primario" type="submit">${inModifica || inModificaRicorrenza ? 'Salva modifiche' : 'Salva'}</button></div>
  </form>`;
}

// ---- Home -----------------------------------------------------------------
// Dove stanno i soldi accantonati: decide se la banca li mostra nel saldo. Serve solo se ci sono fondi.
function serveSceltaFondi() { return dati.conto !== null && totaleFondi(dati.movimenti) > 0; }
function sceltaFondi() {
  const v = dati.conto?.fondiSulConto;
  return `<fieldset class="chips"><legend>I soldi accantonati nei fondi (${escapeHtml(euro(totaleFondi(dati.movimenti)))}) stanno</legend>
    <button type="button" class="chip" data-action="fondi-sul-conto" data-valore="si" aria-pressed="${v === true}">Sullo stesso conto</button>
    <button type="button" class="chip" data-action="fondi-sul-conto" data-valore="no" aria-pressed="${v === false}">Su un altro conto</button></fieldset>`;
}
function impostaSceltaFondi(valore) {
  // I campi già scritti restano dopo il ridisegno (il saldo solo se l'utente l'ha cambiato).
  const campi = ['#banca', '#soglia', '#saldo'].map(sel => [sel, document.querySelector(sel)]).filter(([, n]) => n && (n.id !== 'saldo' || n.value !== n.dataset.iniziale)).map(([sel, n]) => [sel, n.value]);
  const ripristina = () => { for (const [sel, v] of campi) { const n = document.querySelector(sel); if (n) n.value = v; } };
  const esito = commit(d => impostaFondiSulConto(d, valore, todayIso()));
  if (esito?.then) esito.then(ripristina); else ripristina();
}
function formConto(oggi) {
  const attuale = saldoInBanca(dati), sulConto = dati.conto?.fondiSulConto === true;
  const valore = attuale === null ? '' : importoPerCampo(Math.abs(attuale));
  return `<form id="form-conto" class="form-conto" novalidate autocomplete="off">
    ${serveSceltaFondi() ? sceltaFondi() : ''}
    <div class="riga-campi">
      <label class="campo" for="saldo"><span>${sulConto ? 'Saldo in banca oggi, fondi compresi (€)' : 'Saldo del conto oggi (€)'}</span><input id="saldo" inputmode="decimal" placeholder="es. 1.250,00" value="${escapeHtml(valore)}" data-iniziale="${escapeHtml(valore)}" aria-describedby="errore-conto" required></label>
      <label class="campo" for="soglia"><span>Soglia minima da non superare (€)</span><input id="soglia" inputmode="decimal" placeholder="0" value="${dati.conto?.sogliaCents ? escapeHtml(importoPerCampo(dati.conto.sogliaCents)) : ''}"></label>
    </div>
    <button type="button" class="chip" data-action="saldo-negativo" aria-pressed="${contoNegativo}">Conto in rosso (saldo negativo)</button>
    <input id="saldo-data" type="hidden" value="${escapeHtml(oggi)}">
    <p class="errore" id="errore-conto" role="alert"></p>
    <div class="azioni"><button class="button primario" type="submit">Salva saldo</button>${dati.conto ? '<button class="button" type="button" data-action="annulla-conto">Annulla</button>' : ''}</div>
  </form>`;
}
function salvaConto() {
  const oggi = todayIso();
  let saldo = leggiImportoConSegno(valoreCampo('#saldo'));
  if (saldo === null) { erroreForm('Inserisci il saldo del conto, ad esempio 1.250,00.', '#errore-conto', '#saldo'); return; }
  if (contoNegativo && saldo !== 0) saldo = -Math.abs(saldo);
  const testoSoglia = valoreCampo('#soglia').trim();
  const soglia = testoSoglia === '' || leggiImportoConSegno(testoSoglia) === 0 ? 0 : leggiImporto(testoSoglia);
  if (soglia === null) { erroreForm('Soglia minima non valida: lascia vuoto o inserisci un importo.', '#errore-conto', '#soglia'); return; }
  if (serveSceltaFondi() && dati.conto.fondiSulConto === undefined) { erroreForm('Indica dove stanno i soldi accantonati: sullo stesso conto o su un altro.', '#errore-conto', '#saldo'); return; }
  commit(d => impostaConto(d, { saldoCents: saldo, data: oggi, sogliaCents: soglia, daBanca: true }, oggi), {
    messaggio: `Saldo impostato: ${euro(saldo)} al ${dataBreve(oggi)}.${testoNelSaldo(scadenzeNelSaldo(dati, oggi))}`,
    dopo: () => { modificaConto = false; contoNegativo = false; },
    errore: m => erroreForm(m, '#errore-conto', '#saldo'),
  });
}
// Scadenze di impegni che il nuovo saldo comprende già: diventano pagate usando il fondo.
function testoNelSaldo(elenco) {
  return elenco.length ? ` Già comprese nel saldo e pagate con il fondo: ${elenco.map(s => `${s.titolo} del ${dataBreve(s.chiave)}`).join(', ')}.` : '';
}
function idsNelSaldo(elenco) { return new Set(elenco.flatMap(s => [idNelSaldo(s.serieId, s.chiave), `${idNelSaldo(s.serieId, s.chiave)}:fondo`])); }
function righeScadenze(elenco) {
  return `<ul class="righe">${elenco.map(s => `<li class="riga riga-scadenza${s.scaduta ? ' scaduta' : ''}">
    <span class="riga-data">${escapeHtml(dataBreve(s.data))}</span>
    <span class="riga-testo"><span class="riga-titolo">${escapeHtml(s.titolo)}</span><span class="riga-dettaglio">${s.scaduta ? 'Scaduta · ' : ''}${escapeHtml(s.categoria)}${s.ricorrente ? ' · ricorrente' : ''}</span></span>
    <strong class="importo-${escapeHtml(s.tipo)}">${segnoTipo[s.tipo]}${escapeHtml(euro(s.importoCents))}</strong>
    <span class="riga-azioni">${s.tipo === 'spesa' ? bottonePaga(dati.ricorrenze.find(r => r.id === s.serieId) ?? {}) : ''}<button type="button" class="button piccolo primario" data-action="pagata" data-id="${escapeHtml(s.serieId)}" data-chiave="${escapeHtml(s.chiave)}" aria-label="${s.tipo === 'entrata' ? 'Incassata' : 'Pagata'}: ${escapeHtml(s.titolo)} del ${escapeHtml(dataBreve(s.data))}">${s.tipo === 'entrata' ? 'Incassata' : 'Pagata'}</button><button type="button" class="button piccolo" data-action="salta" data-id="${escapeHtml(s.serieId)}" data-chiave="${escapeHtml(s.chiave)}" aria-label="Salta: ${escapeHtml(s.titolo)} del ${escapeHtml(dataBreve(s.data))}">Salta</button></span>
  </li>`).join('')}</ul>`;
}
// Righe in arrivo in Scadenze: data, nome e importo su una riga; «⋯» apre Pagata, Paga, Salta e Modifica
// (i pagamenti dei prossimi giorni si confermano già dalla Home). La data è senza anno: lo dice il mese.
function righeInArrivo(elenco) {
  return `<ul class="righe righe-prossime">${elenco.map(s => {
    const chiaveRiga = `${s.serieId}|${s.chiave}`, aperta = rigaAperta === chiaveRiga, r = dati.ricorrenze.find(x => x.id === s.serieId) ?? {};
    const etichetta = `${escapeHtml(s.titolo)} del ${escapeHtml(dataBreve(s.data))}`;
    return `<li class="riga riga-prossima${aperta ? ' aperta' : ''}">
    <span class="riga-data data-pillola">${escapeHtml(formatoGiorno.format(utc(s.data)))}</span>
    <span class="riga-testo"><span class="riga-titolo">${escapeHtml(s.titolo)}</span><span class="riga-dettaglio">${escapeHtml(s.categoria)}${s.ricorrente ? ' · ricorrente' : ''}</span></span>
    <strong class="importo-${escapeHtml(s.tipo)}">${segnoTipo[s.tipo]}${escapeHtml(euro(s.importoCents))}</strong>
    <button type="button" class="icon-button altro" data-action="azioni-riga" data-riga="${escapeHtml(chiaveRiga)}" aria-expanded="${aperta}" aria-label="Azioni: ${etichetta}">⋯</button>
    ${aperta ? `<span class="riga-azioni riga-extra"><button type="button" class="button piccolo primario" data-action="pagata" data-id="${escapeHtml(s.serieId)}" data-chiave="${escapeHtml(s.chiave)}" aria-label="${s.tipo === 'entrata' ? 'Incassata' : 'Pagata'}: ${etichetta}">${s.tipo === 'entrata' ? 'Incassata' : 'Pagata'}</button>${s.tipo === 'spesa' ? bottonePaga(r) : ''}<button type="button" class="button piccolo" data-action="salta" data-id="${escapeHtml(s.serieId)}" data-chiave="${escapeHtml(s.chiave)}" aria-label="Salta: ${etichetta}">Salta</button>${r.id ? `<button type="button" class="button piccolo" data-action="modifica-ricorrenza" data-id="${escapeHtml(r.id)}" aria-label="Modifica ${escapeHtml(s.titolo)}">Modifica</button>` : ''}</span>` : ''}
  </li>`;
  }).join('')}</ul>`;
}
// Righe compatte per la Home: data, titolo, importo e un solo pulsante (Pagata/Incassata).
function righeProssime(elenco) {
  return `<ul class="righe righe-prossime">${elenco.map(s => `<li class="riga riga-prossima">
    <span class="riga-data data-pillola">${escapeHtml(dataBreve(s.data))}</span>
    <span class="riga-testo"><span class="riga-titolo">${escapeHtml(s.titolo)}</span><span class="riga-dettaglio">${escapeHtml(s.categoria)}${s.ricorrente ? ' · ricorrente' : ''}</span></span>
    <strong class="importo-${escapeHtml(s.tipo)}">${segnoTipo[s.tipo]}${escapeHtml(euro(s.importoCents))}</strong>
    <button type="button" class="button piccolo" data-action="pagata" data-id="${escapeHtml(s.serieId)}" data-chiave="${escapeHtml(s.chiave)}" aria-label="${s.tipo === 'entrata' ? 'Incassata' : 'Pagata'}: ${escapeHtml(s.titolo)} del ${escapeHtml(dataBreve(s.data))}">${s.tipo === 'entrata' ? 'Incassata' : 'Pagata'}</button>
  </li>`).join('')}</ul>`;
}
const PROSSIME_HOME = 5;
// Riquadro in evidenza in cima a ogni scheda: una cifra chiave, un anello facoltativo e fino a tre cifre di contorno.
function heroScheda({ etichetta, cifra, negativo = false, nota = '', stat = [], anello = null, extra = '' }) {
  return `<section class="card hero hero-scheda" aria-label="${escapeHtml(etichetta)}">
    <div class="hero-testa">
      <div><p class="hero-etichetta">${escapeHtml(etichetta)}</p><p class="hero-cifra${negativo ? ' negativo' : ''}">${escapeHtml(cifra)}</p></div>
      ${anello ? `<div class="anello" style="--p:${anello.p}" role="img" aria-label="${escapeHtml(anello.etichetta)}"><span aria-hidden="true">${anello.p}%<small>${escapeHtml(anello.sotto)}</small></span></div>` : ''}
    </div>
    ${nota ? `<p class="nota-piccola">${nota}</p>` : ''}
    ${stat.length ? `<div class="hero-stat">${stat.map(([etichettaStat, valore, sotto]) => `<div><span>${escapeHtml(etichettaStat)}</span><strong>${escapeHtml(valore)}</strong>${sotto ? `<small>${escapeHtml(sotto)}</small>` : ''}</div>`).join('')}</div>` : ''}
    ${extra}
  </section>`;
}
// Home: un colpo d'occhio. Saldo in evidenza, quanto accantonare, cosa scade, come stanno le spese certe.
// Registrare e modificare restano nelle schede dedicate.
// La Home guarda sempre 3 mesi avanti: il periodo scelto in Scadenze vale solo per quel calendario.
// Riepilogo compatto in cima a Scadenze e Acqua alla gola: tre cifre su una riga, non un riquadro a tutto schermo.
function riepilogo(etichetta, voci) {
  return `<section class="card hero hero-compatta" aria-label="${escapeHtml(etichetta)}"><div class="hero-stat">${voci.map(([e, valore, sotto]) => `<div><span>${escapeHtml(e)}</span><strong>${escapeHtml(valore)}</strong>${sotto ? `<small>${escapeHtml(sotto)}</small>` : ''}</div>`).join('')}</div></section>`;
}
const MESI_HOME = 3;
function vistaHome() {
  const oggi = todayIso(), q = quadro(dati, oggi, MESI_HOME);
  let saldo;
  if (dati.conto && confronto && !modificaConto) {
    saldo = pannelloConfronto(oggi);
  } else if (primoAvvio()) {
    saldo = benvenuto(oggi);
  } else if (!dati.conto || modificaConto) {
    saldo = `<section class="card saldo-card" aria-labelledby="titolo-saldo"><h1 id="titolo-saldo">${dati.conto ? 'Correggi il saldo' : 'Saldo del conto'}</h1>
      <p class="nota-piccola">${dati.conto ? 'Inserisci il saldo che vedi oggi in banca: i movimenti già registrati oggi sono considerati inclusi.' : 'Inserisci una volta il saldo attuale del conto: da qui l’app lo aggiorna con entrate, uscite e accantonamenti.'}</p>${formConto(oggi)}</section>`;
  } else {
    saldo = null; // il riquadro principale usa anche il piano: si costruisce sotto
  }
  const p = dati.conto && !modificaConto && !confronto ? pianoAccantonamenti(dati, oggi) : null;
  if (saldo === null) saldo = heroSaldo(oggi, q, p);
  return `${saldo}
  ${rigaBackup(oggi)}
  ${p ? cardAccantonaHome(oggi, p) : ''}
  ${primoAvvio() ? '' : cardProssimiPagamenti(q)}
  ${p ? cardSpeseCerte(p) : ''}`;
}
// I due dati chiave in cima alla Home, visibili appena si apre l'app: quanto mettere da parte
// questo mese e la prossima spesa da pagare (prima quelle scadute da confermare).
function quandoScade(oggi, data) {
  const g = giorniTra(oggi, data);
  return g < 0 ? (g === -1 ? 'scaduta ieri' : `scaduta da ${-g} giorni`) : g === 0 ? 'oggi' : g === 1 ? 'domani' : `fra ${g} giorni`;
}
function datiChiave(oggi, q, p) {
  const attivi = p ? p.impegni.filter(v => v.stato !== 'concluso') : [];
  let risparmio;
  if (!p || (!attivi.length && !p.imprevisti)) {
    risparmio = `<button type="button" class="chiave" data-action="nuova-spesa-futura"><span class="chiave-etichetta">Da mettere da parte</span><strong class="chiave-cifra">—</strong><small>Programma le spese certe ›</small></button>`;
  } else if (p.soloSpese) {
    risparmio = `<button type="button" class="chiave" data-action="sezione" data-vista="acqua" data-sezione="titolo-versare"><span class="chiave-etichetta">Da mettere da parte</span><strong class="chiave-cifra">0,00 €</strong><small>questo mese solo spese fisse ›</small></button>`;
  } else if (p.daVersareCents > 0) {
    risparmio = `<button type="button" class="chiave chiave-attenzione" data-action="sezione" data-vista="acqua" data-sezione="titolo-versare"><span class="chiave-etichetta">Da mettere da parte questo mese</span><strong class="chiave-cifra">${escapeHtml(euro(p.daVersareCents))}</strong><small>${p.versatoMeseCents > 0 ? `già messi ${escapeHtml(euro(p.versatoMeseCents))} ›` : 'vedi dove ›'}</small></button>`;
  } else {
    risparmio = `<button type="button" class="chiave chiave-ok" data-action="sezione" data-vista="acqua" data-sezione="titolo-versare"><span class="chiave-etichetta">Da mettere da parte questo mese</span><strong class="chiave-cifra">✓ Fatto</strong><small>messi ${escapeHtml(euro(p.versatoMeseCents))} ›</small></button>`;
  }
  const spese = q.scadenze.filter(s => s.tipo === 'spesa');
  const prossima = spese.find(s => s.scaduta) ?? spese[0];
  const scadenza = prossima
    ? `<button type="button" class="chiave${prossima.scaduta ? ' chiave-attenzione' : ''}" data-action="vista" data-vista="scadenze"><span class="chiave-etichetta">${prossima.scaduta ? 'Da confermare' : 'Prossima scadenza'}</span><strong class="chiave-cifra">${escapeHtml(euro(prossima.importoCents))}</strong><small>${escapeHtml(prossima.titolo)} · ${escapeHtml(quandoScade(oggi, prossima.data))} ›</small></button>`
    : `<button type="button" class="chiave" data-action="vista" data-vista="scadenze"><span class="chiave-etichetta">Prossima scadenza</span><strong class="chiave-cifra">—</strong><small>nessuna fino al ${escapeHtml(dataBreve(q.fine))} ›</small></button>`;
  return `<div class="dati-chiave">${risparmio}${scadenza}</div>`;
}
function heroSaldo(oggi, q, p) {
  const fine = escapeHtml(dataBreve(q.fine));
  const avviso = q.sottoSogliaData ? `<p class="avviso-riga" role="note"><strong>! Attenzione:</strong> il saldo previsto scende sotto la soglia di ${escapeHtml(euro(q.sogliaCents))} il ${escapeHtml(dataBreve(q.sottoSogliaData))}.</p>` : '';
  const rapida = (azione, icon, testo, extra = '') => `<button type="button" class="rapida" data-action="${azione}"${extra}><span class="rapida-cerchio">${icona(icon)}</span><span>${testo}</span></button>`;
  return `<section class="card hero saldo-hero" aria-labelledby="titolo-saldo">
    <h1 id="titolo-saldo" class="hero-etichetta">Saldo disponibile</h1>
    <p class="saldo-grande hero-cifra${q.saldoCents < 0 ? ' negativo' : ''}">${escapeHtml(euro(q.saldoCents))}</p>
    ${datiChiave(oggi, q, p)}
    ${avviso}
    ${giorniTra(dati.conto.verificato, oggi) > GIORNI_PROMEMORIA_BANCA ? rigaControlloBanca(oggi) : ''}
    <nav class="azioni-rapide" aria-label="Azioni rapide">
      ${rapida('registra-tipo', 'uscita', 'Spesa', ' data-tipo="spesa"')}
      ${rapida('registra-tipo', 'entrata', 'Entrata', ' data-tipo="entrata"')}
      ${rapida('accantona', 'accantona', 'Accantona')}
      ${rapida('confronta-banca', 'banca', 'Banca')}
    </nav>
    <details class="dettagli-saldo" id="dettagli-saldo"${dettagliSaldoAperti ? ' open' : ''}><summary>Dettagli del saldo</summary>
    <p class="nota-piccola">Dal saldo del ${escapeHtml(dataBreve(dati.conto.data))} più i movimenti registrati.</p>
    ${giorniTra(dati.conto.verificato, oggi) > GIORNI_PROMEMORIA_BANCA ? '' : rigaControlloBanca(oggi)}
    <div class="hero-stat">
      <div><span>${dati.ricorrenze.some(r => r.fondo) ? 'Puoi accantonare ancora (oltre al piano)' : 'Puoi accantonare'}</span><strong>${escapeHtml(euro(q.accantonabileCents))}</strong><small>senza scendere sotto ${escapeHtml(euro(q.sogliaCents))} fino al ${fine}</small></div>
      <div><span>Saldo previsto al ${fine}</span><strong>${escapeHtml(euro(q.saldoFineCents))}</strong><small>punto più basso ${escapeHtml(euro(q.minimoCents))} il ${escapeHtml(dataBreve(q.minimoData))}</small></div>
      <div><span>Accantonato nei fondi</span><strong>${escapeHtml(euro(q.accantonatoCents))}</strong><small>${q.fondi.length ? q.fondi.map(f => `${escapeHtml(f.nome)} ${escapeHtml(euro(f.cents))}`).join(' · ') : 'nessun fondo'}</small></div>
    </div>
    </details>
  </section>`;
}
// Prossimi pagamenti: prima quelli da confermare, poi i primi in arrivo. L'elenco completo è in Scadenze.
function cardProssimiPagamenti(q) {
  const scadute = q.scadenze.filter(s => s.scaduta), future = q.scadenze.filter(s => !s.scaduta);
  const tutte = future.length > PROSSIME_HOME ? `Tutte le scadenze (${future.length})` : 'Tutte le scadenze';
  return `<section class="card" aria-labelledby="titolo-scadenze">
    <h2 id="titolo-scadenze">Prossimi pagamenti</h2>
    ${scadute.length ? `<h3 class="titolo-scadute">Da confermare (${scadute.length})</h3>${righeScadenze(scadute)}${future.length ? '<h3>In arrivo</h3>' : ''}` : ''}
    ${future.length ? righeProssime(future.slice(0, PROSSIME_HOME)) : scadute.length ? '' : statoVuoto(`Nessuna scadenza fino al ${dataBreve(q.fine)}.`)}
    <div class="azioni"><button class="button" type="button" data-action="vista" data-vista="scadenze">${tutte}</button></div>
  </section>`;
}
// ---- Primo avvio e dati di esempio --------------------------------------
function primoAvvio() {
  return !dati.conto && !dati.movimenti.length && !dati.ricorrenze.length && dati.archivioV3 === null && !modificaConto;
}
function benvenuto(oggi) {
  return `<section class="card benvenuto" aria-labelledby="titolo-benvenuto">
    <h1 id="titolo-benvenuto">Benvenuto in Scadenzario</h1>
    <p>Il saldo vero del conto, le scadenze in arrivo e un piano per non farti sorprendere dalle spese grosse. Tutto resta su questo dispositivo, anche offline.</p>
    <ol class="passi">
      <li><strong>Inserisci il saldo del conto</strong> che vedi oggi in banca.</li>
      <li><strong>Aggiungi scadenze e abbonamenti</strong>: affitto, bollette, stipendio.</li>
      <li><strong>Pianifica le spese grosse</strong> in «Acqua alla gola»: assicurazione, tasse, bollo.</li>
    </ol>
    <h2 class="etichetta">1. Saldo del conto</h2>
    ${formConto(oggi)}
    <div class="azioni secondarie">
      <button class="button" type="button" data-action="carica-esempio">Prova con dati di esempio</button>
      <button class="button" type="button" data-action="scegli-backup">Ripristina un backup</button>
    </div>
  </section>`;
}
function caricaEsempio() {
  if (!primoAvvio()) { showToast('I dati di esempio si caricano solo quando l’app è vuota.', true); return; }
  commit(() => datiEsempio(todayIso()), { messaggio: 'Dati di esempio caricati: esplora le schede. Quando vuoi, inizia con i tuoi dati.' });
}
function esciEsempio() {
  conferma({ titolo: 'Iniziare con i tuoi dati?', testo: 'I dati di esempio, e quello che hai aggiunto provando, vengono cancellati.', scelte: [{ etichetta: 'Cancella e inizia', valore: true }], distruttivo: true },
    () => commit(() => datiVuoti(), { messaggio: 'Pronto: inserisci il saldo del tuo conto per iniziare.', dopo: () => { resetBozza({ tieniTipo: false }); annullaUltima = null; vista = 'home'; } }));
}
// Promemoria backup in Home: compare solo se ci sono modifiche non salvate in un backup da un po'.
function rigaBackup(oggi) {
  if (dati.esempio) return '';
  const p = promemoriaBackup(archivio.ultimoBackup(), archivio.revisione, oggi);
  if (!p) return '';
  const testo = p.mai ? 'Non hai ancora un backup dei tuoi dati.' : `Ultimo backup ${p.giorni} giorni fa, e da allora hai fatto modifiche.`;
  return `<p class="avviso-riga promemoria-backup" role="note"><strong>Backup:</strong> ${testo} I dati stanno solo ${doveStannoIDati()}. <button class="text-button" type="button" data-action="esporta">Esporta ora</button></p>`;
}
function testoUltimoBackup() {
  const u = archivio.ultimoBackup();
  if (!u) return 'Nessun backup esportato da questo browser.';
  const n = giorniTra(u.data, todayIso());
  return `Ultimo backup: ${dataBreve(u.data)} (${n === 0 ? 'oggi' : n === 1 ? 'ieri' : `${n} giorni fa`})${archivio.revisione > u.revisione ? ', con modifiche successive' : ', nessuna modifica dopo'}.`;
}
function rigaControlloBanca(oggi) {
  const giorni = giorniTra(dati.conto.verificato, oggi);
  const quando = giorni === 0 ? 'oggi' : giorni === 1 ? 'ieri' : `${giorni} giorni fa`;
  if (giorni > GIORNI_PROMEMORIA_BANCA) return `<p class="avviso-riga" role="note"><strong>Controllo consigliato:</strong> l’ultimo confronto con la banca è di ${escapeHtml(quando)}. <button class="text-button" type="button" data-action="confronta-banca">Confronta ora</button></p>`;
  return `<p class="nota-piccola">Ultimo controllo con la banca: ${escapeHtml(quando)}.</p>`;
}
function pannelloConfronto(oggi) {
  if (confronto.fase === 'inserisci') {
    return `<section class="card saldo-card" aria-labelledby="titolo-saldo"><h1 id="titolo-saldo">Confronta con la banca</h1>
      <p class="nota-piccola">Apri l’app della banca e copia il <strong>saldo disponibile</strong> (non quello contabile). L’app ti dirà se coincide.${dati.conto.fondiSulConto && serveSceltaFondi() ? ` Al saldo dell’app si aggiungono i ${escapeHtml(euro(totaleFondi(dati.movimenti)))} accantonati, perché stanno sullo stesso conto.` : ''}</p>
      <form id="form-banca" class="form-conto" novalidate autocomplete="off">
        ${serveSceltaFondi() ? sceltaFondi() : ''}
        <label class="campo" for="banca"><span>Saldo disponibile in banca oggi (€)</span><input id="banca" inputmode="decimal" placeholder="es. 1.250,00" aria-describedby="errore-banca" required></label>
        <button type="button" class="chip" data-action="saldo-negativo" aria-pressed="${contoNegativo}">Conto in rosso (saldo negativo)</button>
        <p class="errore" id="errore-banca" role="alert"></p>
        <div class="azioni"><button class="button primario" type="submit">Confronta</button><button class="button" type="button" data-action="annulla-confronto">Annulla</button></div>
      </form></section>`;
  }
  const c = confrontaConBanca(dati, confronto.bancaCents, oggi);
  const intestazione = `<div class="cifre"><div><span>Saldo nell’app</span><strong>${escapeHtml(euro(c.appCents))}</strong>${c.fondiSulConto && c.fondiCents > 0 ? `<small>compresi ${escapeHtml(euro(c.fondiCents))} nei fondi</small>` : ''}</div><div><span>Saldo in banca</span><strong>${escapeHtml(euro(c.bancaCents))}</strong></div><div><span>Differenza</span><strong class="${c.differenzaCents < 0 ? 'negativo' : c.differenzaCents > 0 ? 'importo-entrata' : ''}">${c.differenzaCents > 0 ? '+' : ''}${escapeHtml(euro(c.differenzaCents))}</strong></div></div>`;
  if (c.differenzaCents === 0) {
    return `<section class="card saldo-card" aria-labelledby="titolo-saldo"><h1 id="titolo-saldo">Il saldo coincide con la banca</h1>${intestazione}
      ${notaNelSaldo(c.nelSaldo)}<div class="azioni"><button class="button primario" type="button" data-action="allinea" data-modo="conferma">Fatto</button></div></section>`;
  }
  const verso = c.differenzaCents < 0 ? `In banca ci sono ${euro(-c.differenzaCents)} in meno: di solito sono spese non registrate.` : `In banca ci sono ${euro(c.differenzaCents)} in più: di solito è un’entrata non registrata.`;
  return `<section class="card saldo-card" aria-labelledby="titolo-saldo"><h1 id="titolo-saldo">Il saldo non coincide</h1>${intestazione}
    <p>${escapeHtml(verso)}</p>
    ${notaNelSaldo(c.nelSaldo)}
    ${c.daConfermare.length ? `<h3 class="titolo-scadute">Prima controlla: scadenze non ancora confermate (${c.daConfermare.length})</h3>${righeScadenze(c.daConfermare)}` : ''}
    <p class="nota-piccola">Se manca un movimento che ricordi, registralo da Registra e torna qui: la differenza si aggiorna.</p>
    <div class="azioni">
      <button class="button primario" type="button" data-action="allinea" data-modo="differenza">Registra la differenza come «Non registrato»</button>
      <button class="button" type="button" data-action="allinea" data-modo="saldo">Imposta come nuovo saldo</button>
      <button class="button" type="button" data-action="annulla-confronto">Annulla</button>
    </div>
    <p class="nota-piccola">«Non registrato» resta nel Report tra le spese (o le entrate), così vedi quanto ti sfugge ogni mese. «Nuovo saldo» riparte da oggi senza aggiungere movimenti.</p>
  </section>`;
}
function notaNelSaldo(elenco) {
  return elenco.length ? `<p class="nota-piccola">Già comprese nel saldo, quindi pagate con il loro fondo: ${elenco.map(s => `${escapeHtml(s.titolo)} del ${escapeHtml(dataBreve(s.chiave))}`).join(', ')}.</p>` : '';
}
function salvaBanca() {
  let cents = leggiImportoConSegno(valoreCampo('#banca'));
  if (cents === null) { erroreForm('Inserisci il saldo che vedi in banca, ad esempio 1.250,00.', '#errore-banca', '#banca'); return; }
  if (serveSceltaFondi() && dati.conto.fondiSulConto === undefined) { erroreForm('Indica dove stanno i soldi accantonati: sullo stesso conto o su un altro.', '#errore-banca', '#banca'); return; }
  if (contoNegativo && cents !== 0) cents = -Math.abs(cents);
  confronto = { bancaCents: cents };
  contoNegativo = false;
  render();
}
function allinea(modo) {
  if (typeof confronto?.bancaCents !== 'number') return;
  const oggi = todayIso(), banca = confronto.bancaCents, id = nuovoId();
  const contoPrima = JSON.parse(JSON.stringify(dati.conto));
  // Annulla: ripristina solo il conto e toglie il movimento di differenza e le scadenze chiuse perché comprese nel saldo.
  const chiuse = idsNelSaldo(scadenzeNelSaldo(dati, modo === 'saldo' ? oggi : dati.conto.data));
  const annulla = d => ({ ...d, conto: contoPrima, movimenti: d.movimenti.filter(m => m.id !== id && !chiuse.has(m.id)) });
  const messaggi = { conferma: 'Saldo verificato con la banca.', differenza: 'Differenza registrata: il saldo ora coincide con la banca.', saldo: `Nuovo saldo: ${euro(banca)} al ${dataBreve(oggi)}.` };
  const fatto = () => { confronto = null; };
  if (modo === 'conferma') commit(d => allineaConBanca(d, banca, 'conferma', oggi), { messaggio: messaggi.conferma, dopo: fatto });
  else if (modo === 'differenza' || modo === 'saldo') commitAnnullabile(d => allineaConBanca(d, banca, modo, oggi, id), annulla, messaggi[modo], fatto);
}
function pagata(serieId, chiave) {
  const oggi = todayIso(), id = nuovoId();
  const r = dati.ricorrenze.find(x => x.id === serieId);
  if (!r) return;
  const pagamento = pagamentoDaScadenza(dati, serieId, chiave, oggi, id);
  // Anteprima pura (nessun salvataggio) per dire subito quanto esce dal fondo e quanto dal saldo.
  let dalFondo = 0;
  try { dalFondo = pagaScadenza(dati, serieId, chiave, oggi, id).movimenti.find(m => m.id === `${id}:fondo`)?.importoCents ?? 0; } catch { /* l'errore lo mostra commit */ }
  commitAnnullabile(d => pagaScadenza(d, serieId, chiave, oggi, id), d => eliminaMovimento(d, id, todayIso()),
  r.fondo
    ? `Pagata: ${r.titolo} ${euro(pagamento.importoCents)} · dal fondo ${euro(dalFondo)}, dal saldo ${euro(pagamento.importoCents - dalFondo)}.`
    : `${r.tipo === 'entrata' ? 'Incassata' : 'Pagata'}: ${r.titolo} ${euro(pagamento.importoCents)} il ${dataBreve(pagamento.data)}. Importo o data diversi? Tocca il movimento per correggerlo.`);
}

// ---- Acqua alla gola --------------------------------------------------------
// Home, «Questo mese»: quanto accantonare, a che punto sei e se le entrate bastano.
function cardAccantonaHome(oggi, p) {
  const attivi = p.impegni.filter(v => v.stato !== 'concluso');
  if (!attivi.length && !p.imprevisti) {
    return `<section class="card accantona-home" aria-labelledby="titolo-accantona">
      <h2 id="titolo-accantona">Programma le spese certe</h2>
      <p>Assicurazione, tasse, bollo, manutenzioni: inseriscile una volta e l’app ti dice quanto mettere da parte ogni mese per avere i soldi pronti.${p.candidati.length ? ` Hai già ${p.candidati.length} ${p.candidati.length === 1 ? 'scadenza grossa da preparare' : 'scadenze grosse da preparare'}.` : ''}</p>
      <div class="azioni"><button class="button primario" type="button" data-action="nuova-spesa-futura">+ Spesa futura</button><button class="button" type="button" data-action="apri-qr">${icona('qr')}<span>Da QR code</span></button></div>
    </section>`;
  }
  const ritardo = attivi.reduce((t, v) => t + (v.ritardoCents ?? 0), 0);
  const titolo = p.soloSpese ? 'Questo mese: solo spese fisse' : p.daVersareCents > 0 ? (p.stipendio?.arrivato ? `Incasso «${p.stipendio.titolo}» arrivato: da accantonare` : 'Da accantonare questo mese') : 'Accantonamento del mese fatto';
  // Promemoria: le quote si versano dopo l'incasso dello stipendio (entrata mensile più grande).
  const attesa = p.stipendio && !p.stipendio.arrivato && p.daVersareCents > 0 && !p.soloSpese ? ` Incasso «${p.stipendio.titolo}» previsto il ${dataBreve(p.stipendio.data)}: accantona dopo l’incasso.` : '';
  const cifra = p.soloSpese ? p.versatoMeseCents : p.daVersareCents > 0 ? p.daVersareCents : p.versatoMeseCents;
  // Anello: quota del mese già messa da parte (testo equivalente nell'etichetta accessibile).
  const fatto = p.quotaMeseCents > 0 ? Math.min(100, Math.round(p.versatoMeseCents / p.quotaMeseCents * 100)) : 100;
  return `<section class="card mese-home accantona-home" aria-labelledby="titolo-accantona">
    <div class="hero-testa">
      <div>
        <h2 id="titolo-accantona" class="hero-etichetta">${escapeHtml(titolo)}</h2>
        <p class="hero-cifra">${escapeHtml(euro(cifra))}</p>
      </div>
      <div class="anello" style="--p:${fatto}" role="img" aria-label="Quota del mese messa da parte al ${fatto}%"><span aria-hidden="true">${fatto}%<small>del mese</small></span></div>
    </div>
    <p class="nota-piccola">${p.quoteCostanti ? 'Cifra costante del mese' : 'Quota del mese'} ${escapeHtml(euro(p.quotaMeseCents))}, già messi da parte ${escapeHtml(euro(p.versatoMeseCents))}.${escapeHtml(attesa)} Le spese di tutti i giorni non cambiano questa cifra.</p>
    ${verdettoHome(oggi)}
    ${ritardo > 0 ? `<p class="avviso-riga" role="note"><strong>In ritardo di ${escapeHtml(euro(ritardo))}</strong> rispetto a quote costanti: le prossime quote sono un po’ più alte per recuperare.</p>` : ''}
    <div class="azioni">${p.daVersareCents > 0 && !p.soloSpese ? `<button class="button primario" type="button" data-action="accantona-piano">Accantona ${escapeHtml(euro(p.daVersareCents))} ora</button>` : ''}<button class="button" type="button" data-action="vista" data-vista="acqua">Piano completo</button></div>
  </section>`;
}
// Verdetto in una riga: le entrate del mese bastano per spese fisse e quote? Testo + simbolo.
function verdettoHome(oggi) {
  const fa = fabbisognoMese(dati, oggi).fattibilita;
  if (fa.stato === 'senza-entrate') return '';
  if (fa.stato === 'fattibile') return `<p><span class="badge badge-ok">✓ Le entrate del mese bastano · restano ${escapeHtml(euro(fa.scartoCents))}</span></p>`;
  return `<p><span class="badge badge-ritardo">! ${fa.stato === 'solo-spese' ? 'Le entrate coprono solo le spese fisse' : 'Entrate del mese non sufficienti'} · mancano ${escapeHtml(euro(-fa.scartoCents))}</span></p>`;
}
// Home, spese certe: copertura delle prossime tre e del fondo imprevisti.
function cardSpeseCerte(p) {
  const attivi = p.impegni.filter(v => v.stato !== 'concluso');
  if (!attivi.length && !p.imprevisti) return '';
  const prossimi = attivi.slice(0, 3).map(v => `<li>
      <div class="barra-testa"><span>${escapeHtml(v.ricorrenza.titolo)} <span class="riga-dettaglio">${escapeHtml(dataBreve(v.prossima))}</span></span><span class="barra-valore">${escapeHtml(euro(v.fondoCents))} / ${escapeHtml(euro(v.importoCents))}</span></div>
      <div class="barra-traccia" role="img" aria-label="Coperto al ${v.coperturaPercento}%"><div class="barra barra-fondo" style="width:${Math.max(v.coperturaPercento ? 1 : 0, v.coperturaPercento)}%"></div></div>
      <p class="riga-dettaglio">${statoCopertura(v)}</p></li>`).join('');
  return `<section class="card" aria-labelledby="titolo-spese-certe">
    ${attivi.length ? `<h2 id="titolo-spese-certe">Prossime spese certe</h2><ul class="barre">${prossimi}</ul>` : '<h2 id="titolo-spese-certe">Fondo imprevisti</h2>'}
    ${p.imprevisti ? `<p class="riga-dettaglio">Fondo imprevisti ${escapeHtml(euro(p.imprevisti.fondoCents))} su ${escapeHtml(euro(p.imprevisti.obiettivoCents))} (${p.imprevisti.coperturaPercento}%).</p>` : ''}
    <div class="azioni"><button class="button" type="button" data-action="vista" data-vista="acqua">Apri «Acqua alla gola»</button></div>
  </section>`;
}
// Stato leggibile di un impegno: coperto, in ritardo, in linea. Testo + simbolo, mai solo colore.
function statoCopertura(v) {
  const badge = (classe, testo) => `<span class="badge badge-${classe}">${testo}</span>`;
  if (v.stato === 'coperto') return badge('ok', '✓ Coperta: i soldi sono pronti.');
  if (v.ritardoCents > 0) return badge('ritardo', `! In ritardo di ${escapeHtml(euro(v.ritardoCents))} · coperta al ${v.coperturaPercento}%`);
  if (v.ritardoCents === 0) return badge('linea', `In linea · coperta al ${v.coperturaPercento}% · quota ${escapeHtml(euro(v.quotaCents))} al mese`);
  if (dati.quoteCostanti) return badge('linea', `Coperta al ${v.coperturaPercento}% · ${v.quotaCents ? `questo mese ${escapeHtml(euro(v.quotaCents))}` : 'prima le scadenze più vicine'}`);
  return badge('linea', `Coperta al ${v.coperturaPercento}% · quota ${escapeHtml(euro(v.quotaCents))} al mese`);
}
const STATI_IMPEGNO = { rimandato: 'Rimandato questo mese', coperto: 'Coperto', urgente: 'Urgente', 'in-linea': 'In linea questo mese', 'da-versare': 'Da versare questo mese', concluso: 'Concluso' };
// Dati di versioni precedenti: scadenze comprese nel saldo senza usare il fondo.
function giaNelSaldo(p) {
  if (!p.nelSaldo.length) return '';
  return `<section class="card" aria-labelledby="titolo-nel-saldo"><h2 id="titolo-nel-saldo">Già pagate secondo il saldo</h2>
    <p class="avviso-riga" role="note">Queste scadenze cadono entro il saldo del ${escapeHtml(dataBreve(dati.conto.data))}, che le comprende già, ma il loro fondo non è stato usato: il ciclo successivo risulterebbe coperto senza esserlo.</p>
    <ul class="righe">${p.nelSaldo.map(s => `<li class="riga"><span class="riga-data">${escapeHtml(dataBreve(s.chiave))}</span><span class="riga-testo"><span class="riga-titolo">${escapeHtml(s.titolo)}</span></span><strong class="importo-spesa">${escapeHtml(euro(s.importoCents))}</strong></li>`).join('')}</ul>
    <div class="azioni"><button class="button primario" type="button" data-action="chiudi-nel-saldo">Segna pagate con il fondo</button></div></section>`;
}
// Come calcolare le quote: per scadenza (ogni impegno la sua) o una cifra costante per tutti.
function sceltaQuote(p) {
  return piega('piega-quote', `Come mettere da parte: ${p.quoteCostanti ? 'cifra costante' : 'per scadenza'}`, `
    <fieldset class="chips"><legend class="visually-hidden">Modo delle quote</legend>
      <button type="button" class="chip" data-action="quote-costanti" data-valore="no" aria-pressed="${!p.quoteCostanti}">Per scadenza</button>
      <button type="button" class="chip" data-action="quote-costanti" data-valore="si" aria-pressed="${p.quoteCostanti}">Cifra costante</button></fieldset>
    <p class="nota-piccola">${p.quoteCostanti
      ? `Una sola cifra al mese per tutti gli impegni, la più bassa che li copre tutti in tempo: questo mese ${escapeHtml(euro(p.cifraMeseCents))}, il prossimo ${escapeHtml(euro(p.cifraProssimaCents))}. Va prima alla scadenza più vicina. Comoda per un bonifico automatico.`
      : 'Ogni impegno ha la sua quota fino alla scadenza: il totale cambia da un mese all’altro. Con «Cifra costante» versi sempre circa la stessa cifra.'}</p>`, 'titolo-modo-quote');
}
function confermaGiaNelSaldo() {
  const oggi = todayIso(), ids = idsNelSaldo(scadenzeNelSaldo(dati, dati.conto.data));
  commitAnnullabile(d => chiudiScadenzeNelSaldo(d, oggi),
    d => ({ ...d, movimenti: d.movimenti.filter(m => !ids.has(m.id)), conto: { ...d.conto, inclusi: d.conto.inclusi.filter(x => !ids.has(x)) } }),
    'Scadenze segnate pagate: il fondo è stato usato.');
}
function vistaAcqua() {
  const oggi = todayIso(), p = pianoAccantonamenti(dati, oggi), meseOggi = meseDi(oggi);
  const attivi = p.impegni.filter(v => v.stato !== 'concluso');
  const fra = chiave => { const n = mesiTra(meseOggi, meseDi(chiave)); return chiave < oggi ? 'scaduta' : n <= 0 ? 'questo mese' : n === 1 ? 'il mese prossimo' : `fra ${n} mesi`; };
  const mese = cardVersamento(oggi, p);
  const righeImpegni = attivi.map(v => {
    const r = v.ricorrenza, percento = Math.min(100, Math.round(v.fondoCents / v.importoCents * 100));
    return `<li class="impegno impegno-${escapeHtml(v.stato)}">
      <button type="button" class="impegno-testa" data-action="modifica-ricorrenza" data-id="${escapeHtml(r.id)}" aria-label="Modifica ${escapeHtml(r.titolo)}"><span class="riga-titolo">${escapeHtml(r.titolo)}</span><strong>${escapeHtml(euro(v.importoCents))}</strong><span class="riga-freccia" aria-hidden="true">›</span></button>
      <p class="riga-dettaglio">${escapeHtml(dataBreve(v.prossima))} · ${escapeHtml(fra(v.prossima))} · ${escapeHtml(etichettaCadenza(r.ogniMesi))} · <span class="stato">${escapeHtml(STATI_IMPEGNO[v.stato])}</span></p>
      <div class="barra-traccia" role="img" aria-label="Nel fondo ${escapeHtml(euro(v.fondoCents))} su ${escapeHtml(euro(v.importoCents))}"><div class="barra barra-fondo" style="width:${Math.max(percento ? 1 : 0, percento)}%"></div></div>
      <p class="riga-dettaglio">Nel fondo ${escapeHtml(euro(v.fondoCents))} su ${escapeHtml(euro(v.importoCents))} · ${statoCopertura(v)}</p>
      ${v.daVersareCents > 0 || r.pagaCon ? `<div class="riga-azioni">${v.daVersareCents > 0 ? `<button type="button" class="button piccolo primario" data-action="accantona-impegno" data-id="${escapeHtml(r.id)}">Accantona ${escapeHtml(euro(v.daVersareCents))}</button>` : ''}${bottonePaga(r)}</div>` : ''}
    </li>`;
  }).join('');
  const pesanti = p.mesiPesanti.filter(m => m.cents > 0);
  const massimo = Math.max(1, ...pesanti.map(m => m.cents));
  const mesiPesanti = pesanti.length ? piega('piega-pesanti', 'Mesi pesanti, prossimi 12 mesi', `
      <ul class="barre">${pesanti.map(m => `<li><div class="barra-testa"><span>${escapeHtml(nomeMese(m.mese))}</span><span class="barra-valore">${escapeHtml(euro(m.cents))}</span></div>
        <div class="barra-traccia" aria-hidden="true"><div class="barra" style="width:${Math.max(1, m.cents / massimo * 100).toFixed(1)}%"></div></div>
        <p class="riga-dettaglio">${m.voci.map(escapeHtml).join(' · ')}</p></li>`).join('')}</ul>
      <p class="nota-piccola">Con il piano, questi mesi non pesano sul saldo: li paghi con i fondi.</p>`, 'titolo-pesanti') : '';
  // Da preparare: scadenze grosse o rare non nel piano, e spese che dai movimenti sembrano ripetersi.
  const suggerite = speseRicorrentiNonPianificate(dati, oggi);
  const righeSuggerite = suggerite.map(v => `<li class="riga riga-ricorrenza"><span class="riga-testo"><span class="riga-titolo">${escapeHtml(v.titolo)}</span><span class="riga-dettaglio">Dai tuoi movimenti: ${escapeHtml(etichettaCadenza(v.ogniMesi).toLowerCase())}, l’ultima il ${escapeHtml(dataBreve(v.ultima))} · prossima verso il ${escapeHtml(dataBreve(v.prossima))}</span></span><strong class="importo-spesa">${escapeHtml(euro(v.importoCents))}</strong><span class="riga-azioni"><button type="button" class="button piccolo primario" data-action="pianifica-suggerita" data-chiave="${escapeHtml(v.chiave)}">Metti nel piano</button><button type="button" class="button piccolo" data-action="ignora-suggerita" data-chiave="${escapeHtml(v.chiave)}">Non si ripete</button></span></li>`).join('');
  const candidati = p.candidati.length || suggerite.length ? `<section class="card" aria-labelledby="titolo-candidati"><h2 id="titolo-candidati">Da preparare</h2>
      <p class="nota-piccola">Queste scadenze sono grosse o rare: mettile nel piano per non farti trovare scoperto.</p>
      <ul class="righe">${righeSuggerite}${p.candidati.map(r => `<li class="riga riga-ricorrenza"><span class="riga-testo"><span class="riga-titolo">${escapeHtml(r.titolo)}</span><span class="riga-dettaglio">${escapeHtml(etichettaCadenza(r.ogniMesi))} · prossima ${escapeHtml(dataBreve(prossimaData(dati, r, oggi)))}</span></span><strong class="importo-spesa">${escapeHtml(euro(r.importoCents))}</strong><span class="riga-azioni"><button type="button" class="button piccolo primario" data-action="prepara-impegno" data-id="${escapeHtml(r.id)}">Metti nel piano</button></span></li>`).join('')}</ul></section>` : '';
  const totale = attivi.reduce((t, v) => t + v.importoCents, 0), pronti = attivi.reduce((t, v) => t + Math.min(v.fondoCents, v.importoCents), 0);
  const copertura = totale ? Math.min(100, Math.floor(pronti / totale * 100)) : 0;
  const spiegazione = 'Le spese grosse che sai che arriveranno. Metti da parte un po’ ogni mese: quando arrivano le paghi dal fondo e il saldo non ne risente.';
  const nuovo = `<div class="azioni"><button class="button primario" type="button" data-action="nuova-spesa-futura">+ Nuova spesa futura</button><button class="button" type="button" data-action="apri-qr">${icona('qr')}<span>Da QR code</span></button></div>`;
  // Sul telefono la pagina risponde subito a «quanto metto da parte questo mese?»: riepilogo in una riga,
  // poi il mese e gli impegni; le spiegazioni e le scelte di fondo sono chiuse in fondo.
  return `<h1 class="titolo-pagina">Acqua alla gola</h1>
  ${attivi.length ? riepilogo('Spese certe', [
    ['Pronti nei fondi', euro(pronti), `coperto il ${copertura}%`],
    ['Ancora da coprire', euro(totale - pronti), `su ${euro(totale)}`],
    ['Impegni attivi', String(attivi.length), attivi[0] ? `prossimo: ${attivi[0].ricorrenza.titolo} ${dataBreve(attivi[0].prossima)}` : ''],
  ]) : `<p class="nota-piccola">${escapeHtml(spiegazione)}</p>`}
  ${giaNelSaldo(p)}
  ${mese}
  ${avanzi(p)}
  ${attivi.length ? `<section class="card" aria-labelledby="titolo-impegni"><h2 id="titolo-impegni">I tuoi impegni (${attivi.length})</h2><ul class="impegni">${righeImpegni}</ul>${nuovo}</section>` : `<section class="card"><p class="vuoto">Nessun impegno ancora. Aggiungi le spese grosse dell’anno: assicurazioni, tasse, bollo, manutenzioni, regali di Natale.</p>${nuovo}</section>`}
  ${cardImprevisti(p, oggi)}
  ${candidati}
  ${attivi.length > 1 ? sceltaQuote(p) : ''}
  ${mesiPesanti}
  ${tabellaStorico(oggi)}
  ${attivi.length ? piega('piega-come', 'Come funziona', `<p>${escapeHtml(spiegazione)}</p><p class="nota-piccola">Quando una spesa arriva, «Pagata» la prende prima dal suo fondo e solo il resto dal saldo.</p>`) : ''}`;
}
// Foglio «Nuova spesa futura»: un impegno del piano (assicurazione, tasse, bollo), anche da QR.
function foglioImpegno() {
  const categorie = dati.categorie.spesa, b = bozzaImpegno;
  const sceltaCat = b.categoria && categorie.includes(b.categoria) ? b.categoria : categorie.includes('Altro') ? 'Altro' : categorie[0];
  return `<form id="form-impegno" class="registra foglio-form" novalidate autocomplete="off">
    <div class="foglio-testa"><h2 id="titolo-foglio">Nuova spesa futura</h2><button type="button" class="icon-button foglio-chiudi" data-action="chiudi-foglio" aria-label="Chiudi">×</button></div>
    <div class="foglio-corpo">
      ${pannelloQr ? pannelloLetturaQr() : `<button type="button" class="button piccolo" data-action="apri-qr">${icona('qr')}<span>Da QR code</span></button>`}
      ${b.pagaCon ? datiPagamentoBozza(b.pagaCon) : ''}
      <label class="campo" for="impegno-nome"><span>Cosa (es. Assicurazione auto, IMU, bollo, multa)</span><input id="impegno-nome" maxlength="100" value="${escapeHtml(b.nome)}" enterkeyhint="next" required></label>
      <label class="campo" for="impegno-importo"><span>Importo previsto (€)</span><input id="impegno-importo" inputmode="decimal" placeholder="0,00" value="${escapeHtml(b.importo)}" aria-describedby="errore-impegno" required></label>
      <label class="campo" for="impegno-data"><span>Quando scade${b.pagaCon ? ' (copiala dall’avviso: il QR non la contiene)' : ''}</span><input id="impegno-data" type="date" value="${escapeHtml(b.data)}" required></label>
      <fieldset class="chips"><legend>Si ripete</legend>${CADENZE_IMPEGNO.map(([n, etichetta]) => `<button type="button" class="chip" data-action="ripete-impegno" data-mesi="${n}" aria-pressed="${n === b.ripete}">${etichetta}</button>`).join('')}</fieldset>
      <fieldset class="chips chips-riga"><legend>Categoria della spesa</legend>${categorie.map(c => `<button type="button" class="chip" data-action="categoria-impegno" data-categoria="${escapeHtml(c)}" aria-pressed="${c === sceltaCat}">${escapeHtml(c)}</button>`).join('')}</fieldset>
      <label class="campo" for="impegno-gia"><span>Già messo da parte (facoltativo, €)</span><input id="impegno-gia" inputmode="decimal" placeholder="0" value="${escapeHtml(b.gia)}"></label>
      <p class="errore" id="errore-impegno" role="alert"></p>
    </div>
    <div class="foglio-piede"><button class="button primario" type="submit">Aggiungi al piano</button></div>
  </form>`;
}
// Sezioni di approfondimento chiuse sul telefono: si aprono con un tocco e restano aperte ai ridisegni.
const piegheAperte = new Set();
function piega(id, titolo, contenuto, idTitolo = '') {
  return `<details class="card piega" id="${id}"${piegheAperte.has(id) ? ' open' : ''}><summary><h2${idTitolo ? ` id="${idTitolo}"` : ''}>${titolo}</h2></summary>${contenuto}</details>`;
}
// Fondo imprevisti: riserva senza scadenza, alimentata dopo gli impegni fino all'obiettivo.
function cardImprevisti(p, oggi) {
  const imp = p.imprevisti, sug = suggerimentoImprevisti(dati, oggi);
  const form = () => `<form id="form-imprevisti" class="registra" novalidate autocomplete="off">
      <div class="riga-campi">
        <label class="campo" for="imp-obiettivo"><span>Obiettivo (€)</span><input id="imp-obiettivo" inputmode="decimal" placeholder="es. 3.000,00" value="${escapeHtml(imp ? importoPerCampo(imp.obiettivoCents) : sug.obiettivoCents ? importoPerCampo(sug.obiettivoCents) : '')}" aria-describedby="errore-imprevisti" required></label>
        <label class="campo" for="imp-mensile"><span>Quanto versare al mese (€)</span><input id="imp-mensile" inputmode="decimal" placeholder="es. 100,00" value="${escapeHtml(imp ? importoPerCampo(imp.mensileCents) : sug.mensileCents ? importoPerCampo(sug.mensileCents) : '')}" required></label>
      </div>
      <p class="errore" id="errore-imprevisti" role="alert"></p>
      <div class="azioni"><button class="button primario" type="submit">${imp ? 'Salva' : 'Attiva il fondo imprevisti'}</button>${imp ? '<button class="button" type="button" data-action="annulla-imprevisti">Annulla</button>' : ''}</div>
    </form>`;
  const suggerito = sug.obiettivoCents ? `Suggerito: ${MESI_IMPREVISTI} mesi di spese (${escapeHtml(euro(sug.speseMensiliCents))} al mese tra fisse e di tutti i giorni) = ${escapeHtml(euro(sug.obiettivoCents))}.` : 'Scegli un obiettivo, ad esempio tre mesi di spese.';
  if (!imp) {
    return `<section class="card" aria-labelledby="titolo-imprevisti"><h2 id="titolo-imprevisti">Fondo imprevisti</h2>
      <p>Una riserva per le spese che non puoi prevedere: un guasto, il medico, una multa. Non ha scadenza: ogni mese versi una cifra, dopo le quote degli impegni, finché arrivi all’obiettivo. Se lo usi, le quote riprendono da sole.</p>
      <p class="nota-piccola">${suggerito}</p>
      ${formImprevisti ? form() : '<div class="azioni"><button class="button" type="button" data-action="apri-imprevisti">Imposta il fondo imprevisti</button></div>'}</section>`;
  }
  const stato = imp.fondoCents >= imp.obiettivoCents ? '✓ Obiettivo raggiunto: nessuna quota finché non lo usi.'
    : imp.rimandato ? 'Rimandato questo mese.' : `Questo mese ${escapeHtml(euro(imp.quotaMeseCents))}${imp.versatoMeseCents ? `, già versati ${escapeHtml(euro(imp.versatoMeseCents))}` : ''}.`;
  return `<section class="card" aria-labelledby="titolo-imprevisti"><h2 id="titolo-imprevisti">Fondo imprevisti</h2>
    <div class="barra-testa"><span>${escapeHtml(imp.fondo)}</span><span class="barra-valore">${escapeHtml(euro(imp.fondoCents))} / ${escapeHtml(euro(imp.obiettivoCents))}</span></div>
    <div class="barra-traccia" role="img" aria-label="Fondo imprevisti al ${imp.coperturaPercento}% dell’obiettivo"><div class="barra barra-fondo" style="width:${Math.max(imp.coperturaPercento ? 1 : 0, imp.coperturaPercento)}%"></div></div>
    <p class="riga-dettaglio">${escapeHtml(euro(imp.mensileCents))} al mese fino all’obiettivo · ${stato}</p>
    ${formImprevisti ? form() : `<div class="azioni">${imp.daVersareCents > 0 ? `<button type="button" class="button primario" data-action="accantona-impegno" data-id="${ID_IMPREVISTI}">Accantona ${escapeHtml(euro(imp.daVersareCents))}</button>` : ''}<button type="button" class="button" data-action="apri-imprevisti">Modifica</button><button type="button" class="button" data-action="togli-imprevisti">Non alimentare più</button></div>`}
    <p class="nota-piccola">Per usarlo: da Registra, «Accantona» → «Preleva dal fondo» ${escapeHtml(imp.fondo)}.</p></section>`;
}
function salvaImprevisti() {
  const obiettivo = leggiImporto(valoreCampo('#imp-obiettivo')), mensile = leggiImporto(valoreCampo('#imp-mensile'));
  if (obiettivo === null) { erroreForm('Inserisci l’obiettivo, ad esempio 3.000,00.', '#errore-imprevisti', '#imp-obiettivo'); return; }
  if (mensile === null) { erroreForm('Inserisci quanto versare al mese, ad esempio 100,00.', '#errore-imprevisti', '#imp-mensile'); return; }
  const oggi = todayIso(), prima = dati.imprevisti;
  commit(d => impostaImprevisti(d, { obiettivoCents: obiettivo, mensileCents: mensile }, oggi), {
    messaggio: `${prima ? 'Fondo imprevisti aggiornato' : 'Fondo imprevisti attivo'}: obiettivo ${euro(obiettivo)}, ${euro(mensile)} al mese.`,
    dopo: () => { formImprevisti = false; }, errore: m => erroreForm(m, '#errore-imprevisti', '#imp-obiettivo'),
  });
}
// Card «Quanto versare»: spese del mese + quote per le scadenze future, con la verifica sulle entrate.
// Le entrate decidono solo il verdetto di fattibilità, mai l'importo da versare.
// Spese una tantum già pagate con denaro avanzato nel fondo: si rimette nel saldo con un tocco.
function avanzi(p) {
  const voci = p.impegni.filter(v => v.stato === 'concluso' && v.avanzoCents > 0);
  if (!voci.length) return '';
  return `<section class="card" aria-labelledby="titolo-avanzi"><h2 id="titolo-avanzi">Avanzi da rimettere nel saldo</h2><ul class="righe">${voci.map(v => `<li class="riga riga-ricorrenza"><span class="riga-testo"><span class="riga-titolo">${escapeHtml(v.ricorrenza.titolo)}</span><span class="riga-dettaglio">Pagata · avanzati nel fondo</span></span><strong class="importo-entrata">${escapeHtml(euro(v.avanzoCents))}</strong><span class="riga-azioni"><button type="button" class="button piccolo primario" data-action="libera-fondo" data-id="${escapeHtml(v.ricorrenza.id)}">Rimetti nel saldo</button></span></li>`).join('')}</ul></section>`;
}
function cardVersamento(oggi, p) {
  const meseOggi = meseDi(oggi);
  const distanza = mesiTra(meseOggi, meseAcqua);
  if (distanza < 0 || distanza >= MESI_FABBISOGNO) meseAcqua = meseOggi;
  const f = fabbisognoMese(dati, oggi, meseAcqua);
  if (!f.spese.length && !f.accantonamenti.length && !dati.ricorrenze.length) return '';
  const nome = escapeHtml(nomeMese(f.mese));
  const voceSpesa = v => `<li><span>${escapeHtml(v.titolo)} <span class="riga-dettaglio">${escapeHtml(dataBreve(v.chiave))}${v.pagata ? ' · ✓ pagata' : v.scaduta ? ' · scaduta, da pagare' : ''}</span></span><strong>${escapeHtml(euro(v.importoCents))}</strong></li>`;
  const voceQuota = v => {
    const quando = v.imprevisti ? `verso l’obiettivo di ${euro(v.importoCents)}` : v.prossima < oggi
      ? `scaduta il ${dataBreve(v.prossima)}: versa e pagala dal fondo`
      : v.prossima.slice(0, 7) === f.mese
      ? (v.quotaCents ? `scade il ${dataBreve(v.prossima)}: ultima quota` : `scade il ${dataBreve(v.prossima)}: la paghi dal fondo`)
      : `per il ${dataBreve(v.prossima)} · ${v.rateRimaste === 1 ? 'ultima quota' : `${v.rateRimaste} quote rimaste`}`;
    return `<li><span>${escapeHtml(v.titolo)} <span class="riga-dettaglio">${escapeHtml(quando)}${f.corrente && v.versatoCents ? ` · già versati ${escapeHtml(euro(v.versatoCents))}` : ''}</span></span><strong>${escapeHtml(euro(v.quotaCents))}</strong></li>`;
  };
  const fa = f.fattibilita;
  // Le spese di tutti i giorni riducono le entrate solo nel verdetto: la cifra da versare non cambia.
  const entrate = fa.speseCorrentiCents ? `Entrate previste ${escapeHtml(euro(fa.entrateCents))} meno le spese di tutti i giorni (media ${fa.mesiSpeseCorrenti === 1 ? 'dell’ultimo mese' : `degli ultimi ${fa.mesiSpeseCorrenti} mesi`}) ${escapeHtml(euro(fa.speseCorrentiCents))}` : `Entrate previste ${escapeHtml(euro(fa.entrateCents))}`;
  const verdetto = fa.stato === 'senza-entrate'
    ? '<p class="nota-piccola">Aggiungi le entrate ricorrenti (es. lo stipendio) per sapere se è fattibile. <button class="text-button" type="button" data-action="nuova-entrata">+ Entrata ricorrente</button></p>'
    : fa.stato === 'fattibile'
      ? `<p class="esito esito-ok" role="status"><strong>Fattibile</strong>: ${entrate.charAt(0).toLowerCase()}${entrate.slice(1)}, ti restano ${escapeHtml(euro(fa.scartoCents))}.</p>`
      : fa.stato === 'solo-spese'
        ? `<p class="esito esito-ko" role="status"><strong>Attenzione: le entrate coprono solo le spese fisse</strong>. ${entrate}, per accantonare tutto mancano ${escapeHtml(euro(-fa.scartoCents))}. Puoi scegliere «Solo spese fisse» e recuperare nei mesi successivi.</p>`
        : `<p class="esito esito-ko" role="status"><strong>Attenzione: non fattibile con le entrate attuali</strong>. ${entrate}, mancano ${escapeHtml(euro(-fa.scartoCents))}. Rivedi gli importi, sposta una scadenza o usa i risparmi.</p>`;
  const avanzamento = f.corrente
    ? `<p class="nota-piccola">Già fatto: pagati ${escapeHtml(euro(f.spesePagateCents))}, accantonati ${escapeHtml(euro(f.accantonatoCents))}. <strong>Resta ${escapeHtml(euro(f.restaCents))}</strong>.</p>`
    : '<p class="nota-piccola">Previsione: presuppone che nei mesi precedenti tu segua il piano.</p>';
  const azione = f.corrente ? sceltaDelMese(oggi, f, p) : '';
  return `<section class="card saldo-card" aria-labelledby="titolo-versare">
    <div class="mese-nav">
      <button class="icon-button" type="button" data-action="mese-acqua" data-delta="-1" aria-label="Mese precedente" ${distanza <= 0 ? 'disabled' : ''}>‹</button>
      <h2 id="titolo-versare">Quanto versare a ${nome}</h2>
      <button class="icon-button" type="button" data-action="mese-acqua" data-delta="1" aria-label="Mese successivo" ${distanza >= MESI_FABBISOGNO - 1 ? 'disabled' : ''}>›</button>
    </div>
    <p class="saldo-grande"><span class="visually-hidden">Totale da versare: </span>${escapeHtml(euro(f.totaleCents))}</p>
    <div class="cifre">
      <div><span>Spese del mese</span><strong>${escapeHtml(euro(f.speseCents))}</strong></div>
      <div><span>Accantonamento per le scadenze future</span><strong class="importo-entrata">${escapeHtml(euro(f.accantonamentoCents))}</strong></div>
    </div>
    ${f.spese.length ? `<h3>Spese del mese</h3><ul class="dettaglio-voci">${f.spese.map(voceSpesa).join('')}</ul>` : ''}
    ${f.accantonamenti.length ? `<h3>Da mettere da parte</h3><ul class="dettaglio-voci">${f.accantonamenti.map(voceQuota).join('')}</ul>
      <p class="nota-piccola">Queste quote vanno nei fondi: quando arriva la scadenza la paghi dal fondo e il saldo resta coperto.</p>` : ''}
    ${avanzamento}
    ${verdetto}
    ${azione}
    ${meseAcqua !== meseOggi ? '<p class="centrato"><button class="text-button" type="button" data-action="mese-acqua-corrente">Torna al mese corrente</button></p>' : ''}
  </section>`;
}
// Scelta del mese corrente: «Spese + accantonamento» oppure «Solo spese fisse». Mostra prima della scelta
// quanto salirebbero le quote del mese prossimo, così la decisione è informata.
// Impegni rimandati questo mese e, se il mese non è fattibile, la proposta di cosa rimandare.
function nomeRimandato(id) { return id === ID_IMPREVISTI ? 'Fondo imprevisti' : dati.ricorrenze.find(r => r.id === id)?.titolo ?? id; }
function bloccoRimandati(oggi) {
  const rimandati = dati.rimandati?.[meseDi(oggi)] ?? [];
  return rimandati.length ? `<p class="esito" role="status"><strong>Rimandati questo mese:</strong> ${rimandati.map(id => escapeHtml(nomeRimandato(id))).join(', ')}. Il loro fondo resta, le quote dei mesi dopo salgono un po’.</p>
    <div class="azioni"><button class="button" type="button" data-action="annulla-rimando">Ho cambiato idea: non rimandare</button></div>` : '';
}
function bloccoProposta(oggi) {
  const proposta = propostaRimando(dati, oggi);
  if (!proposta) return '';
  const effetto = v => v.serieId === ID_IMPREVISTI ? 'nessuna scadenza: riprende il mese prossimo'
    : v.dopoCents > v.primaCents ? `dal mese prossimo ${euro(v.dopoCents)} invece di ${euro(v.primaCents)}` : 'la quota dopo non cambia';
  return `<h3>Per farcela questo mese</h3>
    <p>Puoi rimandare a dopo:</p>
    <ul class="dettaglio-voci">${proposta.voci.map(v => `<li><span>${escapeHtml(v.titolo)} <span class="riga-dettaglio">${escapeHtml(effetto(v))}</span></span><strong>${escapeHtml(euro(v.oraCents))}</strong></li>`).join('')}</ul>
    <p class="nota-piccola">Questo mese versi ${escapeHtml(euro(proposta.risparmioCents))} in meno${proposta.fattibile ? ' e il mese diventa fattibile' : ''}. Prima il fondo imprevisti, poi le scadenze più lontane; quelle di questo mese e del prossimo non si toccano.</p>
    <div class="azioni"><button class="button primario" type="button" data-action="rimanda">Rimanda questi</button></div>`;
}
function rimanda(annulla = false) {
  const oggi = todayIso(), prima = dati.rimandati?.[meseDi(oggi)] ?? [];
  const ids = annulla ? [] : propostaRimando(dati, oggi)?.ids;
  if (!ids) return;
  commitAnnullabile(d => rimandaImpegni(d, oggi, ids), d => rimandaImpegni(d, todayIso(), prima),
    annulla ? 'Non rimandi più: questo mese accantoni tutte le quote.' : `Rimandati questo mese: ${ids.filter(id => !prima.includes(id)).map(nomeRimandato).join(', ')}.`);
}
function sceltaDelMese(oggi, f, p) {
  if (!dati.ricorrenze.some(r => r.fondo) && !dati.imprevisti) return '';
  const prossimo = spostaMese(meseDi(oggi), 1);
  const pieno = f.soloSpese ? scegliSoloSpese(dati, oggi, false) : dati;
  const saltato = f.soloSpese ? dati : scegliSoloSpese(dati, oggi, true);
  const completo = fabbisognoMese(pieno, oggi), soloSpese = fabbisognoMese(saltato, oggi);
  const dopoPieno = fabbisognoMese(pieno, oggi, prossimo).accantonamentoCents, dopoSalto = fabbisognoMese(saltato, oggi, prossimo).accantonamentoCents;
  const fondiCents = p.impegni.reduce((t, v) => t + v.fondoCents, 0);
  const effetto = `Il mese prossimo le quote passano da ${escapeHtml(euro(dopoPieno))} a ${escapeHtml(euro(dopoSalto))}.`;
  if (f.soloSpese) {
    return `<p class="esito" role="status"><strong>Questo mese: solo spese fisse</strong> (${escapeHtml(euro(f.speseCents))}). Nei fondi restano ${escapeHtml(euro(fondiCents))}. ${effetto}</p>
      <div class="azioni"><button class="button" type="button" data-action="scelta-mese" data-modo="accantona">Ho cambiato idea: spese + accantonamento (${escapeHtml(euro(completo.totaleCents))})</button></div>`;
  }
  if (p.daVersareCents === 0) return `${bloccoRimandati(oggi)}${completo.accantonamentoCents ? '<p class="nota-piccola">✓ Quote di questo mese accantonate.</p>' : ''}`;
  const libero = saldoAttuale(dati) === null ? null : saldoAttuale(dati) - dati.conto.sogliaCents;
  return `${bloccoRimandati(oggi)}${bloccoProposta(oggi)}<h3>Cosa fai questo mese?</h3>
    ${libero !== null && p.daVersareCents > libero ? `<p class="avviso-riga" role="note"><strong>Acqua alla gola:</strong> oggi il saldo sopra la soglia è ${escapeHtml(euro(Math.max(0, libero)))}.</p>` : ''}
    <div class="scelta-mese">
      <button class="button primario" type="button" data-action="scelta-mese" data-modo="accantona"><strong>Spese + accantonamento</strong><span>${escapeHtml(euro(completo.totaleCents))} · accantona ${escapeHtml(euro(p.daVersareCents))} ora</span></button>
      <button class="button" type="button" data-action="scelta-mese" data-modo="solo-spese"><strong>Solo spese fisse</strong><span>${escapeHtml(euro(soloSpese.totaleCents))} · il fondo resta, quote dopo più alte</span></button>
    </div>
    <p class="nota-piccola">Se scegli solo le spese fisse: ${effetto}</p>`;
}
function sceltaMese(modo) {
  const oggi = todayIso();
  if (modo === 'solo-spese') {
    commitAnnullabile(d => scegliSoloSpese(d, oggi, true), d => scegliSoloSpese(d, todayIso(), false),
      'Questo mese solo spese fisse: il fondo resta, le quote si ridistribuiscono sui mesi successivi.');
    return;
  }
  const eraSaltato = (dati.soloSpese ?? []).includes(meseDi(oggi));
  if (eraSaltato) {
    const ripristinato = scegliSoloSpese(dati, oggi, false);
    if (pianoAccantonamenti(ripristinato, oggi).daVersareCents === 0) {
      commit(d => scegliSoloSpese(d, oggi, false), { messaggio: 'Questo mese torni ad accantonare.' });
      return;
    }
  }
  const prefisso = nuovoId();
  const totale = pianoAccantonamenti(eraSaltato ? scegliSoloSpese(dati, oggi, false) : dati, oggi).daVersareCents;
  commitAnnullabile(d => accantonaQuote(eraSaltato ? scegliSoloSpese(d, oggi, false) : d, oggi, prefisso),
    d => { const senza = { ...d, movimenti: d.movimenti.filter(m => !m.id.startsWith(`${prefisso}:`)) }; return eraSaltato ? scegliSoloSpese(senza, todayIso(), true) : senza; },
    `Accantonati ${euro(totale)} nei fondi del piano.`);
}
// Storico come nello schema: per ogni mese la scelta fatta e il saldo dei fondi a fine mese.
const SCELTE = { 'in-parte': 'Accantonamento in parte (alcuni rimandati)', accantonato: 'Spese + accantonamento', 'solo-spese': 'Solo spese fisse', nessuno: 'Nessun accantonamento', 'da-fare': 'Da scegliere' };
function tabellaStorico(oggi) {
  const righe = storicoPiano(dati, oggi);
  if (righe.length < 2 && !righe.some(r => r.versatoCents || r.scelta === 'solo-spese')) return '';
  return piega('piega-storico', 'Le tue scelte, mese per mese', `
    <table class="tabella-storico"><thead><tr><th scope="col">Mese</th><th scope="col">Scelta</th><th scope="col" class="num">Versato</th><th scope="col" class="num">Nei fondi</th></tr></thead>
    <tbody>${righe.map(r => `<tr><th scope="row">${escapeHtml(nomeMese(r.mese))}</th><td>${escapeHtml(SCELTE[r.scelta])}</td><td class="num" data-etichetta="Versato">${escapeHtml(euro(r.versatoCents))}</td><td class="num" data-etichetta="Nei fondi">${escapeHtml(euro(r.saldoFondiCents))}</td></tr>`).join('')}</tbody></table>
    <p class="nota-piccola">«Nei fondi» è il totale messo da parte per gli impegni a fine mese, al netto di quanto usato per pagarli.</p>`, 'titolo-storico');
}
// ---- QR code e pagamento (fuori dall'app) ---------------------------------
function pannelloLetturaQr() {
  const foto = lettoreQrDisponibile()
    ? `<label class="button primario" for="qr-foto">${icona('qr')}<span>Fotografa il QR dell’avviso</span></label><input id="qr-foto" class="visually-hidden" type="file" accept="image/*" capture="environment">`
    : '<p class="nota-piccola">Su questo telefono l’app non legge il QR da sola: inquadralo con la fotocamera, copia il testo che compare e incollalo qui sotto.</p>';
  return `<div class="pannello-qr" role="group" aria-labelledby="titolo-qr"><h3 id="titolo-qr">Leggi un avviso di pagamento</h3>
    <p class="nota-piccola">Avvisi pagoPA (bollette, tasse, multe) e QR per bonifico. I dati restano sul telefono.</p>
    ${foto}
    <label class="campo" for="qr-testo"><span>Testo del QR</span><textarea id="qr-testo" rows="3" maxlength="1000" placeholder="PAGOPA|002|…" aria-describedby="errore-qr"></textarea></label>
    <div class="azioni"><button type="button" class="button" data-action="leggi-qr">Leggi il testo</button></div>
    <details class="avviso-manuale"><summary>Non hai il QR? Scrivi i codici dell’avviso</summary>
      <div class="riga-campi">
        <label class="campo" for="qr-avviso"><span>Codice avviso (18 cifre)</span><input id="qr-avviso" inputmode="numeric" maxlength="24" autocomplete="off"></label>
        <label class="campo" for="qr-cf"><span>Codice fiscale ente (11 cifre)</span><input id="qr-cf" inputmode="numeric" maxlength="11" autocomplete="off"></label>
      </div>
      <div class="azioni"><button type="button" class="button" data-action="usa-avviso">Usa questi codici</button></div>
    </details>
    <p class="errore" id="errore-qr" role="alert"></p>
    <div class="azioni"><button type="button" class="text-button" data-action="chiudi-qr">Chiudi</button></div>
  </div>`;
}
function datiPagamentoBozza(pagaCon) {
  const istruzioni = istruzioniPagamento(pagaCon, '');
  const doppione = scadenzaConStessoPagamento(dati, pagaCon);
  return `<div class="dati-pagamento"><div class="card-testa"><strong>${escapeHtml(istruzioni.titolo)}</strong><button type="button" class="text-button" data-action="togli-pagacon">Rimuovi</button></div>
    <p class="riga-dettaglio">${istruzioni.voci.filter(v => v.copia).map(v => `${escapeHtml(v.etichetta)} ${escapeHtml(v.mostra)}`).join(' · ')}</p>
    ${doppione ? `<p class="avviso-doppione" role="note">Attenzione: già registrato in «${escapeHtml(doppione.titolo)}».</p>` : ''}</div>`;
}
// Dal testo del QR alla bozza dell'impegno: nome e importo precompilati, la data la inserisce l'utente.
function usaQr(testo) {
  let q;
  try { q = leggiQr(testo); } catch (e) { erroreForm(e instanceof ErroreQr ? e.message : 'QR non riconosciuto.', '#errore-qr', '#qr-testo'); return; }
  const nome = q.tipo === 'pagopa' ? (bozzaImpegno.nome || 'Avviso pagoPA') : q.beneficiario.slice(0, 100);
  precompilaDaPagamento(pagaConDaQr(q), nome, q.importoCents);
}
function usaCodiciAvviso() {
  const avviso = valoreCampo('#qr-avviso').replace(/\s+/g, ''), cf = valoreCampo('#qr-cf').replace(/\s+/g, '');
  if (!codiceAvvisoValido(avviso)) { erroreForm('Codice avviso non valido: sono 18 cifre, le trovi sull’avviso sopra il QR.', '#errore-qr', '#qr-avviso'); return; }
  if (!codiceFiscaleEnteValido(cf)) { erroreForm('Codice fiscale dell’ente non valido: sono 11 cifre.', '#errore-qr', '#qr-cf'); return; }
  precompilaDaPagamento({ canale: 'pagopa', codiceAvviso: avviso, cfEnte: cf }, bozzaImpegno.nome || 'Avviso pagoPA', null);
}
function precompilaDaPagamento(pagaCon, nome, importoCents) {
  // Bollette, tasse e multe sono di solito una tantum: la cadenza resta modificabile.
  Object.assign(bozzaImpegno, { pagaCon, nome, ripete: 0, ...(importoCents ? { importo: importoPerCampo(importoCents) } : {}) });
  pannelloQr = false;
  render();
  showToast('Dati dell’avviso letti: controlla nome e importo e indica la scadenza.');
  document.querySelector('#impegno-data')?.focus();
}
async function leggiFotoQr(file) {
  try {
    const rilevatore = new window.BarcodeDetector({ formats: ['qr_code'] });
    const immagine = await createImageBitmap(file);
    const codici = await rilevatore.detect(immagine);
    immagine.close?.();
    if (!codici.length) { erroreForm('Nessun QR trovato nella foto: riprova più vicino e con più luce, oppure incolla il testo.', '#errore-qr', '#qr-testo'); return; }
    usaQr(codici[0].rawValue);
  } catch {
    erroreForm('Non riesco a leggere la foto: incolla il testo del QR o scrivi i codici dell’avviso.', '#errore-qr', '#qr-testo');
  }
}
function bottonePaga(r) {
  return r.pagaCon ? `<button type="button" class="button piccolo primario" data-action="paga" data-id="${escapeHtml(r.id)}" aria-label="Paga ${escapeHtml(r.titolo)}">Paga</button>` : '';
}
// Dati per pagare fuori dall'app (pagoPA o banca). L'app non tocca denaro né credenziali: poi si conferma con «Pagata».
function pannelloPagamento() {
  const r = dati.ricorrenze.find(x => x.id === pagamentoAperto);
  if (!r?.pagaCon) return '';
  const oggi = todayIso();
  const chiave = scadenzeAperte(dati, oggi, oggi).find(s => s.serieId === r.id)?.chiave ?? prossimaData(dati, r, oggi);
  const istr = istruzioniPagamento(r.pagaCon, euro(r.importoCents));
  return `<section class="card pagamento" aria-labelledby="titolo-paga"><h2 id="titolo-paga">Paga: ${escapeHtml(r.titolo)}</h2>
    <p class="riga-dettaglio">${escapeHtml(istr.titolo)}${chiave ? ` · scadenza ${escapeHtml(dataBreve(chiave))}` : ''}</p>
    <dl class="dati-paga">${istr.voci.map(v => `<div><dt>${escapeHtml(v.etichetta)}</dt><dd>${escapeHtml(v.mostra)}</dd>${v.copia ? `<button type="button" class="button piccolo" data-action="copia" data-valore="${escapeHtml(v.copia)}" data-etichetta="${escapeHtml(v.etichetta)}" aria-label="Copia ${escapeHtml(v.etichetta)}">Copia</button>` : ''}</div>`).join('')}</dl>
    ${istr.link ? `<a class="button primario" href="${escapeHtml(istr.link.url)}" target="_blank" rel="noopener noreferrer">${escapeHtml(istr.link.etichetta)} ↗</a>` : ''}
    <p class="nota-piccola">${escapeHtml(istr.nota)}</p>
    <p class="nota-piccola">L’app non esegue pagamenti e non vede i tuoi dati bancari: paghi sul canale ufficiale, poi conferma qui.</p>
    <div class="azioni">${chiave ? `<button type="button" class="button primario" data-action="pagata" data-id="${escapeHtml(r.id)}" data-chiave="${escapeHtml(chiave)}">Ho pagato: segna Pagata</button>` : ''}<button type="button" class="button" data-action="chiudi-pagamento">Chiudi</button></div>
  </section>`;
}
function copiaNegliAppunti(valore, etichetta) {
  const fallita = () => showToast(`Copia non riuscita: tieni premuto su ${etichetta} per copiarlo.`, true);
  if (!navigator.clipboard?.writeText) { fallita(); return; }
  navigator.clipboard.writeText(valore).then(() => showToast(`${etichetta} copiato.`), fallita);
}
function salvaImpegno() {
  const oggi = todayIso();
  const titolo = valoreCampo('#impegno-nome').trim();
  const cents = leggiImporto(valoreCampo('#impegno-importo'));
  const data = valoreCampo('#impegno-data');
  const testoGia = valoreCampo('#impegno-gia').trim();
  const gia = testoGia === '' ? 0 : leggiImporto(testoGia);
  const errore = m => erroreForm(m, '#errore-impegno', '#impegno-nome');
  if (!titolo) { errore('Scrivi cosa devi pagare, ad esempio «Assicurazione auto».'); return; }
  if (cents === null) { erroreForm('Inserisci l’importo previsto, ad esempio 650.', '#errore-impegno', '#impegno-importo'); return; }
  if (!data || data <= oggi) { erroreForm('Indica una data di scadenza futura.', '#errore-impegno', '#impegno-data'); return; }
  if (gia === null) { erroreForm('Importo già messo da parte non valido: lascia vuoto o inserisci un importo.', '#errore-impegno', '#impegno-gia'); return; }
  const categorie = dati.categorie.spesa;
  const categoria = bozzaImpegno.categoria && categorie.includes(bozzaImpegno.categoria) ? bozzaImpegno.categoria : categorie.includes('Altro') ? 'Altro' : categorie[0];
  const { pagaCon } = bozzaImpegno;
  const doppione = pagaCon ? scadenzaConStessoPagamento(dati, pagaCon) : null;
  const salva = () => commit(d => aggiungiImpegno(d, { id: nuovoId(), titolo, importoCents: cents, categoria, inizio: data, ogniMesi: bozzaImpegno.ripete, giaAccantonatoCents: gia, idAccantonato: nuovoId(), pagaCon }, oggi), {
    messaggio: `Nel piano: ${titolo} ${euro(cents)} il ${dataBreve(data)}.`, errore,
    dopo: () => { Object.assign(bozzaImpegno, nuovaBozzaImpegno()); chiudiFoglioStato(); },
  });
  if (doppione) conferma({ titolo: 'Avviso già registrato', testo: `Questo avviso è già in «${doppione.titolo}». Aggiungerlo di nuovo?`, scelte: [{ etichetta: 'Aggiungi di nuovo', valore: true }] }, salva);
  else salva();
}
function accantonaPiano(soloId = null) {
  const oggi = todayIso(), prefisso = nuovoId();
  const prima = pianoAccantonamenti(dati, oggi);
  const totale = soloId === null ? prima.daVersareCents : soloId === ID_IMPREVISTI ? prima.imprevisti?.daVersareCents ?? 0
    : prima.impegni.filter(v => v.ricorrenza.id === soloId).reduce((t, v) => t + v.daVersareCents, 0);
  commitAnnullabile(d => accantonaQuote(d, oggi, prefisso, soloId), d => ({ ...d, movimenti: d.movimenti.filter(m => !m.id.startsWith(`${prefisso}:`)) }),
    `Accantonati ${euro(totale)} nei fondi del piano.`);
}
function salta(serieId, chiave) {
  const r = dati.ricorrenze.find(x => x.id === serieId);
  if (!r) return;
  commitAnnullabile(d => saltaScadenza(d, serieId, chiave, todayIso()), d => ripristinaScadenza(d, serieId, chiave, todayIso()),
    `Saltata: ${r.titolo} del ${dataBreve(chiave)}.`);
}

// ---- Scadenze -------------------------------------------------------------
function vistaScadenze() {
  const oggi = todayIso(), costi = costoMensile(dati, oggi);
  const aperteOggi = new Set(scadenzeAperte(dati, oggi, oggi).map(s => s.serieId));
  const righe = dati.ricorrenze.map(r => ({ r, prossima: prossimaData(dati, r, oggi), arretrata: aperteOggi.has(r.id), pagamenti: dati.movimenti.some(m => m.serieId === r.id) }));
  const attive = righe.filter(x => x.prossima !== null || x.arretrata).sort((a, b) => (a.prossima ?? oggi).localeCompare(b.prossima ?? oggi));
  const concluse = righe.filter(x => x.prossima === null && !x.arretrata);
  // Abbonamenti e ricorrenze: tutta la riga si tocca e apre il foglio della serie (lì Paga, Termina, Elimina).
  const riga = ({ r, prossima, arretrata }) => `<li class="riga riga-ricorrenza">
    <button type="button" class="riga-apri" data-action="modifica-ricorrenza" data-id="${escapeHtml(r.id)}" aria-label="Modifica ${escapeHtml(r.titolo)}">
      <span class="riga-testo"><span class="riga-titolo">${escapeHtml(r.titolo)}</span>
        <span class="riga-dettaglio">${r.fondo ? 'Nel piano · ' : ''}${escapeHtml(r.categoria)} · ${escapeHtml(etichettaCadenza(r.ogniMesi))}${prossima ? ` · prossima ${escapeHtml(dataBreve(prossima))}` : ''}${arretrata ? ' · da confermare' : ''}${r.fine ? ` · fino al ${escapeHtml(dataBreve(r.fine))}` : ''}</span></span>
      <strong class="importo-${escapeHtml(r.tipo)}">${segnoTipo[r.tipo]}${escapeHtml(euro(r.importoCents))}</strong><span class="riga-freccia" aria-hidden="true">›</span>
    </button>
  </li>`;
  const q = quadro(dati, oggi, periodo), fine = escapeHtml(dataBreve(q.fine));
  const scadute = q.scadenze.filter(s => s.scaduta), future = q.scadenze.filter(s => !s.scaduta);
  // In arrivo, divise per mese: l'intestazione del mese (con il totale delle uscite) resta in alto scorrendo.
  const mesi = [];
  for (const sc of future) { const m = meseDi(sc.data); if (mesi.at(-1)?.mese !== m) mesi.push({ mese: m, voci: [] }); mesi.at(-1).voci.push(sc); }
  const perMese = mesi.map(({ mese: m, voci }) => {
    const uscite = voci.filter(v => v.tipo === 'spesa').reduce((t, v) => t + v.importoCents, 0);
    return `<h3 class="mese-gruppo"><span>${escapeHtml(nomeMese(m))}</span>${uscite ? `<span class="importo-spesa">−${escapeHtml(euro(uscite))}</span>` : ''}</h3>${righeInArrivo(voci)}`;
  }).join('');
  return `<h1 class="titolo-pagina">Scadenze e abbonamenti</h1>
  ${riepilogo('Riepilogo delle scadenze', [
    ['Uscite ricorrenti', euro(costi.usciteCents), 'in media al mese'],
    ['Entrate ricorrenti', euro(costi.entrateCents), 'in media al mese'],
    ['Da confermare', String(scadute.length), scadute.length ? 'segna Pagata o Salta' : 'tutto in ordine'],
  ])}
  <section class="card" aria-labelledby="titolo-calendario">
    <h2 id="titolo-calendario">Scadenze fino al ${fine}</h2>
    <div class="segmenti" role="group" aria-label="Periodo">${PERIODI.map(n => `<button type="button" class="segmento" data-action="periodo" data-mesi="${n}" aria-pressed="${n === periodo}">${n === 12 ? '1 anno' : `${n} ${n === 1 ? 'mese' : 'mesi'}`}</button>`).join('')}</div>
    <p class="totali">Uscite programmate <strong class="importo-spesa">${escapeHtml(euro(q.usciteCents))}</strong> · Entrate previste <strong class="importo-entrata">${escapeHtml(euro(q.entrateCents))}</strong></p>
    ${scadute.length ? `<h3 class="titolo-scadute">Da confermare (${scadute.length})</h3>${righeScadenze(scadute)}` : ''}
    ${future.length ? perMese : statoVuoto('Nessuna scadenza in arrivo in questo periodo.', periodo < 12 ? '<button class="button piccolo" type="button" data-action="periodo" data-mesi="12">Guarda tutto l’anno</button>' : '')}
  </section>
  <section class="card" aria-labelledby="titolo-attive"><h2 id="titolo-attive">Abbonamenti e ricorrenze (${attive.length})</h2>
    ${attive.length ? `<ul class="righe">${attive.map(riga).join('')}</ul>` : statoVuoto('Nessuna scadenza attiva.')}
    <div class="azioni"><button class="button primario" type="button" data-action="nuova-scadenza">+ Nuova scadenza o abbonamento</button><button class="button" type="button" data-action="nuova-entrata">+ Nuova entrata ricorrente</button></div>
  </section>
  ${concluse.length ? `<details class="card"><summary>Concluse (${concluse.length})</summary><ul class="righe">${concluse.map(riga).join('')}</ul></details>` : ''}`;
}

// ---- Report ---------------------------------------------------------------
function barreCategorie(r) {
  if (!r.categorie.length) return statoVuoto('Nessuna spesa in questo mese.');
  const massimo = r.categorie[0].cents;
  return `<ul class="barre">${r.categorie.map(c => `<li>
    <div class="barra-testa"><span>${escapeHtml(c.categoria)}</span><span class="barra-valore">${escapeHtml(euro(c.cents))} · ${escapeHtml(formatoPercento.format(c.cents / r.speseCents))}</span></div>
    <div class="barra-traccia" aria-hidden="true"><div class="barra" style="width:${Math.max(1, c.cents / massimo * 100).toFixed(1)}%"></div></div>
  </li>`).join('')}</ul>`;
}
const arrotonda = v => Math.round(v * 10) / 10;
// Barra con estremo arrotondato sul dato e base piatta sullo zero.
function percorsoBarra(x0, w0, a, b) {
  const x = arrotonda(x0), w = arrotonda(w0), y0 = arrotonda(a), y1 = arrotonda(b);
  const h = Math.abs(y1 - y0);
  if (h < 0.5) return '';
  const r = Math.min(4, h, w / 2), dir = y1 < y0 ? 1 : -1;
  return `M${x},${y0}V${arrotonda(y1 + dir * r)}Q${x},${y1} ${arrotonda(x + r)},${y1}H${arrotonda(x + w - r)}Q${arrotonda(x + w)},${y1} ${arrotonda(x + w)},${arrotonda(y1 + dir * r)}V${y0}Z`;
}
function graficoMesi(andamento) {
  const W = 320, H = 170, alto = 14, basso = 24, sinistra = 4, destra = 4;
  const valori = andamento.flatMap(m => [m.speseCents, m.saldoCents]);
  const max = Math.max(1, ...valori), min = Math.min(0, ...valori);
  const scala = (H - alto - basso) / (max - min);
  const y = v => alto + (max - v) * scala;
  const zero = y(0), gruppo = (W - sinistra - destra) / andamento.length, w = Math.min(18, gruppo / 2 - 6);
  const barre = andamento.map((m, i) => {
    const centro = sinistra + gruppo * i + gruppo / 2;
    const spese = percorsoBarra(centro - w - 1, w, zero, y(m.speseCents));
    const saldo = percorsoBarra(centro + 1, w, zero, y(m.saldoCents));
    const etichetta = `${nomeMese(m.mese)}: spese ${euro(m.speseCents)}, saldo del mese ${euro(m.saldoCents)}`;
    return `<g><title>${escapeHtml(etichetta)}</title>${spese ? `<path class="serie-spese" d="${spese}"/>` : ''}${saldo ? `<path class="serie-saldo" d="${saldo}"/>` : ''}
      <rect class="area-tocco" x="${arrotonda(centro - gruppo / 2)}" y="0" width="${arrotonda(gruppo)}" height="${H}"/>
      <text class="asse-testo${i === andamento.length - 1 ? ' corrente' : ''}" x="${arrotonda(centro)}" y="${H - 6}" text-anchor="middle">${escapeHtml(nomeMeseBreve(m.mese))}</text></g>`;
  }).join('');
  const tabella = `<details class="tabella-valori"><summary>Mostra i valori</summary><table><thead><tr><th scope="col">Mese</th><th scope="col">Spese</th><th scope="col">Saldo del mese</th></tr></thead><tbody>${andamento.map(m => `<tr><th scope="row">${escapeHtml(nomeMese(m.mese))}</th><td>${escapeHtml(euro(m.speseCents))}</td><td>${escapeHtml(euro(m.saldoCents))}</td></tr>`).join('')}</tbody></table></details>`;
  return `<div class="legenda"><span><i class="campione serie-spese"></i>Spese</span><span><i class="campione serie-saldo"></i>Saldo del mese</span></div>
  <svg class="grafico" viewBox="0 0 ${W} ${H}" role="img" aria-label="Spese e saldo del mese negli ultimi 6 mesi; i valori sono nella tabella sotto">
    <text class="asse-testo" x="${sinistra}" y="10">${escapeHtml(euro(max))}</text>
    <line class="asse-zero" x1="0" x2="${W}" y1="${arrotonda(zero)}" y2="${arrotonda(zero)}"/>${barre}
  </svg>${tabella}`;
}
function vistaReport() {
  const r = riepilogoMese(dati.movimenti, meseReport);
  const corrente = meseDi(todayIso());
  const delMese = movimentiDelMese(dati.movimenti, meseReport);
  const categorieMese = [...new Set(delMese.map(m => m.categoria))].sort((a, b) => a.localeCompare(b, 'it'));
  if (filtroCategoria !== null && !categorieMese.includes(filtroCategoria)) filtroCategoria = null;
  const elenco = filtroCategoria === null ? delMese : delMese.filter(m => m.categoria === filtroCategoria);
  const quota = r.quotaRisparmio === null ? 'nessuna entrata registrata' : `hai tenuto il ${formatoPercento.format(r.quotaRisparmio)} delle entrate`;
  return `<div class="mese-nav">
    <button class="icon-button" type="button" data-action="mese" data-delta="-1" aria-label="Mese precedente">‹</button>
    <h1 class="titolo-pagina">${escapeHtml(nomeMese(meseReport))}</h1>
    <button class="icon-button" type="button" data-action="mese" data-delta="1" aria-label="Mese successivo">›</button>
  </div>
  ${meseReport !== corrente ? '<p class="centrato"><button class="text-button" type="button" data-action="mese-corrente">Torna al mese corrente</button></p>' : ''}
  <div class="report-griglia">
    <div class="kpi">${heroScheda({
      etichetta: 'Saldo del mese', cifra: euro(r.saldoCents), negativo: r.saldoCents < 0, nota: escapeHtml(quota),
      stat: [
        ['Entrate', euro(r.entrateCents)],
        ['Spese', euro(r.speseCents)],
        ['Accantonati', euro(r.versatiCents), r.prelieviCents ? `prelevati ${euro(r.prelieviCents)}` : ''],
      ],
    })}</div>
    <section class="card" aria-labelledby="titolo-categorie"><h2 id="titolo-categorie">Spese per categoria</h2>${barreCategorie(r)}</section>
    <section class="card" aria-labelledby="titolo-andamento"><h2 id="titolo-andamento">Spese e saldo, ultimi 6 mesi</h2>${graficoMesi(andamentoMesi(dati.movimenti, meseReport))}</section>
    <section class="card" aria-labelledby="titolo-elenco"><h2 id="titolo-elenco">Movimenti del mese</h2>
      ${categorieMese.length > 1 ? `<div class="chips filtro" role="group" aria-label="Filtra per categoria"><button type="button" class="chip" data-action="filtra" data-categoria="" aria-pressed="${filtroCategoria === null}">Tutte</button>${categorieMese.map(c => `<button type="button" class="chip" data-action="filtra" data-categoria="${escapeHtml(c)}" aria-pressed="${c === filtroCategoria}">${escapeHtml(c)}</button>`).join('')}</div>` : ''}
      ${listaMovimenti(elenco, 'Nessun movimento in questo mese.')}
    </section>
  </div>`;
}

// ---- Impostazioni ---------------------------------------------------------
function vistaImpostazioni() {
  const archivio = riepilogoArchivio(dati.archivioV3);
  const titoli = { spesa: 'Spese', entrata: 'Entrate', risparmio: 'Fondi di accantonamento' };
  return `<h1 class="titolo-pagina">Impostazioni</h1>
  <section class="card" aria-labelledby="titolo-conto"><h2 id="titolo-conto">Saldo del conto</h2>
    ${dati.conto ? `<p>Saldo di riferimento ${escapeHtml(euro(dati.conto.saldoCents))} al ${escapeHtml(dataBreve(dati.conto.data))}, soglia minima ${escapeHtml(euro(dati.conto.sogliaCents))}.</p>` : '<p>Saldo non ancora impostato.</p>'}
    ${dati.conto ? `${sceltaFondi()}<p class="nota-piccola">Serve al confronto con la banca: se i fondi stanno sullo stesso conto, la banca mostra saldo e fondi insieme.</p>` : ''}
    <div class="azioni"><button class="button" type="button" data-action="correggi-saldo">${dati.conto ? 'Correggi saldo o soglia' : 'Imposta il saldo'}</button></div>
  </section>
  <section class="card" aria-labelledby="titolo-profilo"><h2 id="titolo-profilo">Profilo</h2>
    <form id="form-profilo" class="riga-form" novalidate><label class="campo" for="profilo-nome"><span>Nome (facoltativo)</span><input id="profilo-nome" maxlength="60" autocomplete="name" value="${escapeHtml(dati.profilo?.nome ?? '')}"></label><button class="button" type="submit">Salva nome</button></form>
  </section>
  <section class="card" aria-labelledby="titolo-cat"><h2 id="titolo-cat">Categorie</h2>${GRUPPI_CATEGORIE.map(g => `<h3>${titoli[g]}</h3>
    <ul class="chips">${dati.categorie[g].map(c => `<li class="chip chip-statica">${escapeHtml(c)}${dati.categorie[g].length > 1 ? `<button type="button" class="chip-x" data-action="rimuovi-categoria" data-gruppo="${g}" data-categoria="${escapeHtml(c)}" aria-label="Rimuovi ${escapeHtml(c)}">×</button>` : ''}</li>`).join('')}<li><button type="button" class="chip chip-nuova" data-action="nuova-categoria" data-gruppo="${g}">+ Aggiungi</button></li></ul>`).join('')}
    <p class="nota-piccola">Togliere una categoria non modifica movimenti e scadenze già registrati.</p>
  </section>
  ${sezionePromemoria()}
  <section class="card" aria-labelledby="titolo-backup"><h2 id="titolo-backup">Backup</h2>
    <p>I dati restano solo ${doveStannoIDati()}: esporta un backup di tanto in tanto e conservalo fuori dal telefono.</p>
    <p class="nota-piccola">${escapeHtml(testoUltimoBackup())}${archiviazione === 'permanente' ? ' Archiviazione permanente attiva: il browser non cancellerà i dati per fare spazio.' : archiviazione === 'normale' ? ' Il browser non ha concesso l’archiviazione permanente: installa l’app e fai backup regolari.' : ''}</p>
    <div class="azioni"><button class="button primario" type="button" data-action="esporta">Esporta backup JSON</button><button class="button" type="button" data-action="scegli-backup">Ripristina da backup</button></div>
    ${archivio ? `<p class="nota-piccola">Il backup comprende anche l’archivio originale del vecchio Scadenzario (${archivio.scadenze} scadenze, ${archivio.entratePreviste} entrate previste).</p>` : ''}
  </section>
  ${!nativa() && !deferredInstallPrompt && suIosNonInstallato() ? '<section class="card"><h2>Installa su iPhone o iPad</h2><p>In Safari tocca <strong>Condividi</strong> e poi <strong>Aggiungi alla schermata Home</strong>: l’app si apre a tutto schermo, funziona offline e i dati sono meglio protetti.</p></section>' : ''}
  ${!nativa() && deferredInstallPrompt ? '<section class="card"><h2>Installa</h2><p>Aggiungi Scadenzario alla schermata iniziale per usarlo anche offline.</p><button class="button" type="button" data-action="installa">Installa l’app</button></section>' : ''}
  <section class="card pericolo" aria-labelledby="titolo-reset"><h2 id="titolo-reset">Cancella tutti i dati</h2>
    <p>Elimina movimenti, scadenze, saldo e archivio da questo browser. Ti verrà chiesta una doppia conferma.</p>
    <button class="button distruttivo" type="button" data-action="cancella-tutto">Cancella tutti i dati</button>
  </section>
  <p class="nota-piccola centrato">Versione ${escapeHtml(CLIENT_SHELL)}</p>`;
}
function suIosNonInstallato() {
  const ua = String(navigator.userAgent ?? '');
  return /iPhone|iPad|iPod/.test(ua) && navigator.standalone !== true;
}
function salvaProfilo() {
  const nome = valoreCampo('#profilo-nome');
  commit(d => impostaProfilo(d, nome, todayIso()), { messaggio: nome.trim() ? 'Nome salvato.' : 'Nome rimosso.' });
}

// ---- Shell ----------------------------------------------------------------
// Ogni render sostituisce tutta la pagina: senza intervento il focus tornerebbe al body e chi usa tastiera
// o lettore di schermo ripartirebbe dall'inizio. Si ricorda il controllo attivo (id oppure i suoi data-*) e
// lo si rimette sullo stesso controllo; se non c'è più (es. riga pagata) va sul contenuto principale.
// Cambiando scheda il focus va al titolo della nuova pagina.
let vistaMostrata = null;
const valoreAttributo = v => String(v).replace(/\\/g, '\\\\').replace(/"/g, '\\"');
function focusDaRicordare() {
  const attivo = document.activeElement;
  if (!attivo || typeof attivo.closest !== 'function' || !attivo.closest('#app, .toast')) return null;
  // Il toast sparisce con il render (es. «Annulla»): si va al contenuto principale.
  if (attivo.closest('.toast')) return { selettore: null };
  if (attivo.id) return { selettore: `[id="${valoreAttributo(attivo.id)}"]` };
  const voci = Object.entries(attivo.dataset ?? {});
  if (!voci.some(([k]) => k === 'action')) return { selettore: null };
  return { selettore: voci.map(([k, v]) => `[data-${k.replace(/[A-Z]/g, c => `-${c.toLowerCase()}`)}="${valoreAttributo(v)}"]`).join('') };
}
function metti(elemento) {
  if (!elemento?.focus) return;
  if (!/^(BUTTON|INPUT|SELECT|TEXTAREA|A|SUMMARY)$/.test(elemento.tagName ?? '') && !elemento.hasAttribute?.('tabindex')) elemento.setAttribute('tabindex', '-1');
  elemento.focus({ preventScroll: true });
}
function barraAree() {
  const attiva = AREE.find(a => a.viste.includes(vista))?.id;
  const bottoni = AREE.map(a => {
    const corrente = a.id === attiva ? ' aria-current="page"' : '';
    if (a.id === 'nuovo') return `<button type="button" class="scheda scheda-nuovo" data-action="nuovo" aria-label="Nuovo movimento" aria-haspopup="dialog"><span class="nuovo-cerchio">${icona(a.icona)}</span></button>`;
    return a.voci
      ? `<button type="button" class="scheda" data-action="area" data-area="${a.id}" aria-expanded="${areaAperta === a.id}" aria-controls="sottomenu"${corrente}>${icona(a.icona)}<span>${a.etichetta}</span></button>`
      : `<button type="button" class="scheda" data-action="vista" data-vista="${a.viste[0]}"${corrente}>${icona(a.icona)}<span>${a.etichetta}</span></button>`;
  }).join('');
  const aperta = AREE.find(a => a.id === areaAperta);
  const attributi = v => Object.entries(v.dati ?? {}).map(([k, valore]) => ` data-${k}="${escapeHtml(valore)}"`).join('');
  const menu = aperta ? `<button type="button" class="sottomenu-sfondo" data-action="chiudi-area" aria-label="Chiudi il menu ${escapeHtml(aperta.etichetta)}" tabindex="-1"></button>
    <div class="sottomenu" id="sottomenu" role="group" aria-label="${escapeHtml(aperta.etichetta)}"><p class="sottomenu-titolo" aria-hidden="true">${escapeHtml(aperta.etichetta)}</p>
      <ul>${aperta.voci.map(v => `<li><button type="button" class="sottomenu-voce" data-action="${v.azione}"${attributi(v)}><span>${escapeHtml(v.testo)}</span><span aria-hidden="true">›</span></button></li>`).join('')}</ul></div>` : '';
  return `<nav class="schede" aria-label="Aree">${bottoni}</nav>${menu}`;
}
let focusSottomenu = false;
function chiudiArea({ fuoco = true } = {}) {
  const id = areaAperta;
  areaAperta = null;
  storiaTogli('area');
  render();
  if (fuoco && id) document.querySelector(`[data-action="area"][data-area="${id}"]`)?.focus();
}
function render() {
  const fuoco = focusDaRicordare(), cambioVista = vistaMostrata !== null && vistaMostrata !== vista;
  vistaMostrata = vista;
  const contenuto = { home: vistaHome, acqua: vistaAcqua, scadenze: vistaScadenze, report: vistaReport, impostazioni: vistaImpostazioni }[vista]();
  // Col foglio o una domanda aperti il resto della pagina è inerte: tastiera e lettore di schermo restano lì.
  const inerte = foglio || dialogo ? ' inert' : '';
  app.innerHTML = `<header class="testata"${inerte}><span class="marchio" aria-hidden="true">S</span><span class="nome-app">Scadenzario</span>${dati.profilo ? `<span class="profilo">${escapeHtml(dati.profilo.nome)}</span>` : ''}<button type="button" class="icon-button impostazioni" data-action="vista" data-vista="impostazioni" aria-label="Impostazioni"${vista === 'impostazioni' ? ' aria-current="page"' : ''}>${icona('impostazioni')}</button></header>
  <div class="barra-aree"${inerte}>${barraAree()}</div>
  ${dati.esempio ? `<p class="banner-esempio" role="note"${inerte}><span>Stai usando <strong>dati di esempio</strong>.</span> <button class="text-button" type="button" data-action="esci-esempio">Inizia con i tuoi dati</button></p>` : ''}
  <main class="contenuto vista-${vista}"${inerte}>${pagamentoAperto ? pannelloPagamento() : ''}${contenuto}</main>
  ${foglio ? `<div class="foglio-sfondo" data-action="chiudi-foglio" aria-hidden="true"${dialogo ? ' inert' : ''}></div><div class="foglio" role="dialog" aria-modal="true" aria-labelledby="titolo-foglio"${dialogo ? ' inert' : ''}>${foglio === 'impegno' ? foglioImpegno() : foglioMovimento()}</div>` : ''}
  ${dialogo ? finestraDialogo() : ''}`;
  document.documentElement?.classList?.toggle('con-foglio', Boolean(foglio || dialogo));
  if (foglio) document.querySelector('.chips-riga [aria-pressed="true"]')?.scrollIntoView?.({ block: 'nearest', inline: 'nearest' });
  if (dialogo && focusDialogo) metti(document.querySelector('#dialogo-campo') ?? document.querySelector(dialogo.distruttivo ? '#dialogo-annulla' : '#dialogo-scelta-0'));
  else if (foglio && focusImporto) document.querySelector(foglio === 'impegno' ? '#impegno-nome' : '#importo')?.focus();
  else if (fuocoForzato !== null) metti((fuocoForzato && document.querySelector(fuocoForzato)) || document.querySelector('main.contenuto'));
  else if (foglio && fuoco && !fuoco.selettore) metti(document.querySelector('#titolo-foglio'));
  else if (cambioVista) metti(document.querySelector('main.contenuto h1') ?? document.querySelector('main.contenuto'));
  else if (fuoco) metti((fuoco.selettore && document.querySelector(fuoco.selettore)) || document.querySelector('main.contenuto'));
  if (focusSottomenu) document.querySelector('.sottomenu-voce')?.focus();
  focusImporto = false; focusSottomenu = false; focusDialogo = false; fuocoForzato = null;
}
class ErroreOrologio extends Error {
  constructor(ultima) { super('Orologio del dispositivo indietro'); this.ultima = ultima; }
}
let avvisoOrologio = false;
function renderFatalError(error) {
  const orologio = error instanceof ErroreOrologio;
  const spiegazione = orologio
    ? `<p>Questo dispositivo segna il <strong>${escapeHtml(dataBreve(dataOrologio()))}</strong>, ma i dati salvati arrivano al <strong>${escapeHtml(dataBreve(error.ultima))}</strong>: la data del dispositivo sembra indietro.</p><p>Controlla data, ora e fuso orario nelle impostazioni del dispositivo, poi riapri l’app.</p>`
    : `<p>${escapeHtml(error.message)}.</p>`;
  app.innerHTML = `<main class="contenuto"><section class="card"><h1>Non riesco ad aprire i dati</h1>${spiegazione}<p>I dati salvati non sono stati modificati.</p>
    <div class="azioni"><button class="button primario" type="button" data-action="esporta-grezzi">Esporta i dati salvati</button>${orologio ? '' : '<button class="button" type="button" data-action="scegli-backup">Ripristina da backup</button>'}</div>
    <p class="nota-piccola">«Esporta i dati salvati» scarica una copia di quello che c’è in questo browser, così com’è${orologio ? '' : '. «Ripristina da backup» sostituisce questi dati: usalo solo con un backup più recente'}.</p></section></main>`;
}
// Copia dei dati salvati così come sono, anche se non si riescono ad aprire: nulla viene modificato.
function esportaGrezzi() {
  let testo = null;
  try { testo = localStorage.getItem(CHIAVE_ARCHIVIO); } catch { /* storage non leggibile */ }
  if (testo === null) { showToast('Nessun dato salvato in questo browser.', true); return; }
  let contenuto;
  try { const grezzo = JSON.parse(testo); contenuto = oggettoSemplice(grezzo) ? { app: 'Scadenzario', esportatoIl: new Date().toISOString(), ...grezzo } : { app: 'Scadenzario', testoOriginale: testo }; }
  catch { contenuto = { app: 'Scadenzario', testoOriginale: testo }; }
  scarica(`scadenzario-dati-salvati-${dataOrologio()}.json`, contenuto);
  showToast('Copia dei dati salvati esportata.');
}
const oggettoSemplice = v => v !== null && typeof v === 'object' && !Array.isArray(v);
function vai(destinazione) {
  if (destinazione === 'registra') { apriFoglio(); return; }
  if (destinazione !== vista) storiaAggiungi({ vista: destinazione });
  vista = destinazione;
  render();
  window.scrollTo?.(0, 0);
}
// ---- App per iPhone e Android (Capacitor) -----------------------------------
// Lo stesso codice gira come PWA e dentro l'app nativa. Nell'app Capacitor espone i plugin nativi in
// window.Capacitor.Plugins: nessun import, nessun bundler. Nel browser queste funzioni non fanno nulla.
function nativa() { return window.Capacitor?.isNativePlatform?.() === true; }
function pluginNativo(nome) { return nativa() ? window.Capacitor?.Plugins?.[nome] ?? null : null; }
function doveStannoIDati() { return nativa() ? 'su questo telefono' : 'in questo browser'; }
// Vibrazione leggera quando un movimento o un pagamento è salvato (solo app nativa).
function vibra() { pluginNativo('Haptics')?.impact?.({ style: 'LIGHT' })?.catch?.(() => {}); }
// Promemoria: si ricalcolano dopo ogni modifica e a ogni apertura; quelli vecchi si tolgono sempre.
let timerPromemoria = null, promemoriaInCorso = Promise.resolve();
function programmaPromemoria() {
  if (!pluginNativo('LocalNotifications')) return;
  clearTimeout(timerPromemoria);
  timerPromemoria = setTimeout(() => { promemoriaInCorso = promemoriaInCorso.then(aggiornaPromemoria); }, 400);
}
function adessoLocale() {
  const t = new Date(), due = n => String(n).padStart(2, '0');
  return `${t.getFullYear()}-${due(t.getMonth() + 1)}-${due(t.getDate())}T${due(t.getHours())}:${due(t.getMinutes())}`;
}
async function aggiornaPromemoria() {
  const notifiche = pluginNativo('LocalNotifications');
  if (!notifiche) return;
  try {
    const { notifications: inAttesa = [] } = await notifiche.getPending();
    if (inAttesa.length) await notifiche.cancel({ notifications: inAttesa.map(n => ({ id: n.id })) });
    if (!dati.promemoria || (await notifiche.checkPermissions()).display !== 'granted') return;
    const elenco = promemoriaDaProgrammare(dati, todayIso(), adessoLocale());
    if (elenco.length) await notifiche.schedule({ notifications: elenco.map(v => ({ id: v.id, title: v.titolo, body: v.testo, schedule: { at: new Date(v.quando) }, extra: { vista: v.vista } })) });
  } catch (error) {
    console.warn('Promemoria non aggiornati:', error?.message ?? error);
  }
}
async function attivaPromemoria(attivi) {
  const notifiche = pluginNativo('LocalNotifications');
  if (!notifiche) return;
  if (attivi) {
    let permesso = 'denied';
    try { permesso = (await notifiche.requestPermissions()).display; } catch { /* permesso non chiesto */ }
    if (permesso !== 'granted') { showToast('Le notifiche sono bloccate: attivale per Scadenzario nelle impostazioni del telefono.', true); return; }
  }
  commit(d => impostaPromemoria(d, attivi, todayIso()), { messaggio: attivi ? `Promemoria attivi: ti avviso il giorno prima di ogni pagamento, alle ${ORA_PROMEMORIA_SCADENZE}.` : 'Promemoria spenti.' });
}
function avviaApp() {
  const notifiche = pluginNativo('LocalNotifications');
  // Tocco su un promemoria: si apre la pagina giusta (Scadenze o Acqua alla gola).
  notifiche?.addListener?.('localNotificationActionPerformed', evento => {
    const destinazione = evento?.notification?.extra?.vista;
    if (VISTE.includes(destinazione)) { areaAperta = null; if (foglio) { resetBozza(); chiudiFoglioStato(); } vai(destinazione); }
  });
  programmaPromemoria();
  // Ritorno all'app (anche il giorno dopo): data, quadro e promemoria si aggiornano.
  document.addEventListener('visibilitychange', () => { if (!document.hidden) { render(); programmaPromemoria(); } });
}
function sezionePromemoria() {
  if (!pluginNativo('LocalNotifications')) return '';
  return `<section class="card" aria-labelledby="titolo-promemoria"><h2 id="titolo-promemoria">Promemoria</h2>
    <button type="button" class="chip chip-larga" data-action="promemoria" aria-pressed="${dati.promemoria === true}">Avvisami il giorno prima di ogni pagamento (alle ${ORA_PROMEMORIA_SCADENZE})</button>
    <p class="nota-piccola">Un avviso per giorno, con quanto pagare; e la sera dello stipendio, se il mese ha ancora qualcosa da mettere da parte. Le notifiche sono calcolate su questo telefono: nessun dato esce dall'app.</p></section>`;
}
// ---- Tasto Indietro (Android) e gesto di ritorno ---------------------------
// Ogni pagina, sottomenu o foglio aperto è un passo nella cronologia: Indietro chiude prima il foglio
// o il sottomenu, poi torna alla pagina precedente; dalla prima pagina esce dall'app come di consueto.
// Un sottomenu o un foglio sostituisce il proprio passo quando porta altrove, così non restano passi vuoti.
let popDaIgnorare = 0;
function storiaAggiungi(passo) {
  const h = window.history;
  if (!h?.pushState) return;
  try {
    const stato = { scadenzario: true, ...passo, vista: passo.vista ?? vista };
    if (h.state?.area || (h.state?.foglio && !passo.foglio)) h.replaceState(stato, ''); else h.pushState(stato, '');
  } catch { /* cronologia non disponibile: Indietro esce dall'app */ }
}
function storiaTogli(tipo) {
  const h = window.history;
  if (!h?.state?.[tipo]) return;
  try { popDaIgnorare++; h.back(); } catch { popDaIgnorare--; }
}
function suIndietro(event) {
  if (popDaIgnorare > 0) { popDaIgnorare--; return; }
  if (dialogo) {
    // La domanda non ha un passo suo: Indietro la chiude e rimette il passo che il browser ha tolto.
    try { window.history?.pushState?.({ scadenzario: true, vista, ...(foglio ? { foglio: true } : {}) }, ''); } catch { /* cronologia non disponibile */ }
    rispondiDialogo(null);
    return;
  }
  if (foglio) { chiudiFoglio(); return; }
  if (areaAperta) { chiudiArea(); return; }
  const destinazione = VISTE.includes(event.state?.vista) ? event.state.vista : 'home';
  if (destinazione === vista) return;
  if (bozza.modificaId !== null || bozza.modificaRicorrenzaId !== null) resetBozza();
  vista = destinazione;
  render();
  window.scrollTo?.(0, 0);
}

function handleClick(event) {
  const button = event.target.closest?.('[data-action]');
  if (!button) return;
  const { action, id, tipo, categoria, gruppo, chiave, vista: destinazione, delta, mesi } = button.dataset;
  if (action === 'dialogo-annulla') { rispondiDialogo(null); return; }
  if (action === 'dialogo-scelta') {
    // Con un campo la scelta principale è l'invio del modulo (anche con Invio sulla tastiera).
    if (dialogo?.campo && button.dataset.indice === '0') return;
    const scelta = dialogo?.scelte[Number(button.dataset.indice)];
    if (scelta) rispondiDialogo(scelta.valore);
    return;
  }
  if (action === 'area') {
    const area = AREE.find(a => a.id === button.dataset.area && a.voci);
    if (!area || areaAperta === area.id) { chiudiArea(); return; }
    if (!areaAperta) storiaAggiungi({ area: true });
    areaAperta = area.id; focusSottomenu = true; render();
    return;
  }
  if (action === 'chiudi-area') { chiudiArea(); return; }
  // Qualsiasi voce o altra azione chiude il sottomenu (il render dell'azione lo toglie).
  areaAperta = null;
  switch (action) {
    case 'nuovo':
      // Nuovo movimento: sempre una spesa di oggi (il caso più frequente); l'ultima categoria resta proposta.
      resetBozza({ tieniTipo: false }); apriFoglio();
      break;
    case 'chiudi-foglio': chiudiFoglio(); break;
    case 'data-rapida': bozza.data = button.dataset.giorni === '1' ? ieri(todayIso()) : todayIso(); render(); break;
    case 'piu-opzioni': piuOpzioni = true; fuocoForzato = '[id="nota"]'; render(); break;
    case 'sezione':
      if (VISTE.includes(destinazione)) {
        if (bozza.modificaId !== null || bozza.modificaRicorrenzaId !== null) resetBozza();
        vai(destinazione);
        const titolo = /^titolo-[a-z-]+$/.test(button.dataset.sezione ?? '') ? document.querySelector(`#${button.dataset.sezione}`) : null;
        if (titolo) { titolo.scrollIntoView?.({ block: 'start' }); metti(titolo); }
      }
      break;
    case 'vista':
      if (destinazione === 'registra') apriFoglio();
      else if (VISTE.includes(destinazione)) {
        if (bozza.modificaId !== null || bozza.modificaRicorrenzaId !== null) resetBozza();
        vai(destinazione);
      }
      break;
    case 'tipo':
      if (TIPI.includes(tipo)) { bozza.tipo = tipo; if (!TIPI_RICORRENZA.includes(tipo)) bozza.ripete = 0; focusImporto = !bozza.importo; render(); }
      break;
    case 'categoria':
      bozza.categoria[gruppoCategoria(bozza.tipo)] = categoria; focusImporto = !bozza.importo; render();
      break;
    case 'ripete':
      bozza.ripete = CADENZE.some(([n]) => n === Number(mesi)) ? Number(mesi) : 0; render();
      break;
    case 'prima-pagata': bozza.primaPagata = !bozza.primaPagata; render(); break;
    case 'nel-piano': bozza.nelPiano = !bozza.nelPiano; render(); break;
    case 'nuova-spesa-futura': apriFoglio('impegno'); break;
    case 'libera-fondo': {
      const r = dati.ricorrenze.find(x => x.id === id);
      if (r) { const idMov = nuovoId(); commitAnnullabile(d => liberaFondo(d, id, todayIso(), idMov), d => eliminaMovimento(d, idMov, todayIso()), `Rimesso nel saldo l’avanzo di ${r.titolo}.`); }
      break;
    }
    case 'nuova-categoria': nuovaCategoria(GRUPPI_CATEGORIE.includes(gruppo) ? gruppo : gruppoCategoria(bozza.tipo)); break;
    case 'rimuovi-categoria':
      if (GRUPPI_CATEGORIE.includes(gruppo)) commit(d => rimuoviCategoria(d, gruppo, categoria, todayIso()), { messaggio: 'Categoria rimossa.' });
      break;
    case 'annulla-modifica': chiudiFoglio(); break;
    case 'modifica': apriModifica(id); break;
    case 'elimina': elimina(id); break;
    case 'annulla':
      if (annullaUltima) {
        const annulla = annullaUltima;
        annullaUltima = null;
        toastElement.hidden = true;
        commit(d => annulla(d), { messaggio: 'Operazione annullata.' });
      }
      break;
    case 'periodo': if (PERIODI.includes(Number(mesi))) { periodo = Number(mesi); render(); } break;
    case 'azioni-riga': rigaAperta = rigaAperta === button.dataset.riga ? null : button.dataset.riga; render(); break;
    case 'pagata': pagamentoAperto = null; pagata(id, chiave); vibra(); break;
    case 'promemoria': attivaPromemoria(dati.promemoria !== true); break;
    case 'paga': if (dati.ricorrenze.some(r => r.id === id && r.pagaCon)) { if (foglio) { resetBozza(); chiudiFoglioStato(); } pagamentoAperto = id; render(); window.scrollTo?.(0, 0); } break;
    case 'chiudi-pagamento': pagamentoAperto = null; render(); break;
    case 'copia': copiaNegliAppunti(button.dataset.valore ?? '', button.dataset.etichetta ?? 'Il dato'); break;
    case 'apri-qr':
      // Anche dalla Home: il foglio «Nuova spesa futura» con il pannello del QR aperto.
      pannelloQr = true;
      if (foglio === 'impegno') render(); else apriFoglio('impegno');
      break;
    case 'chiudi-qr': pannelloQr = false; render(); break;
    case 'leggi-qr': usaQr(valoreCampo('#qr-testo')); break;
    case 'usa-avviso': usaCodiciAvviso(); break;
    case 'togli-pagacon': bozzaImpegno.pagaCon = null; render(); break;
    case 'rimuovi-pagacon': {
      const r = dati.ricorrenze.find(x => x.id === id);
      if (r?.pagaCon) conferma({ titolo: 'Rimuovere i dati di pagamento?', testo: `La scadenza «${r.titolo}» resta; spariscono solo i codici per pagare.`, scelte: [{ etichetta: 'Rimuovi', valore: true }], distruttivo: true },
        () => commit(d => modificaRicorrenza(d, id, { pagaCon: null }, todayIso()), { messaggio: `Dati di pagamento rimossi da ${r.titolo}.` }));
      break;
    }
    case 'salta': salta(id, chiave); break;
    case 'correggi-saldo': confronto = null; modificaConto = true; contoNegativo = (saldoInBanca(dati) ?? 0) < 0; vai('home'); document.querySelector('#saldo')?.focus(); break;
    case 'annulla-conto': modificaConto = false; contoNegativo = false; render(); break;
    case 'saldo-negativo': contoNegativo = !contoNegativo; render(); break;
    case 'fondi-sul-conto': if (['si', 'no'].includes(button.dataset.valore)) impostaSceltaFondi(button.dataset.valore === 'si'); break;
    case 'chiudi-nel-saldo': confermaGiaNelSaldo(); break;
    case 'usa-importo': usaImporto(); break;
    case 'rimanda': rimanda(); break;
    case 'pianifica-suggerita': case 'ignora-suggerita': if (chiave) pianificaSuggerita(chiave, action === 'ignora-suggerita'); break;
    case 'annulla-rimando': rimanda(true); break;
    case 'apri-imprevisti': formImprevisti = true; render(); document.querySelector('#imp-obiettivo')?.focus(); break;
    case 'annulla-imprevisti': formImprevisti = false; render(); break;
    case 'togli-imprevisti': {
      const prima = dati.imprevisti;
      if (prima) commitAnnullabile(d => togliImprevisti(d, todayIso()), d => ({ ...d, imprevisti: prima }), `Il fondo imprevisti non riceve più quote: i ${euro(fondoDiNome(prima.fondo))} restano nel fondo.`);
      break;
    }
    case 'importo-scadenza': case 'importo-serie': if (button.dataset.chiave) importoScadenza(id, button.dataset.chiave, button.dataset.action === 'importo-serie'); break;
    case 'quote-costanti': if (['si', 'no'].includes(button.dataset.valore)) commit(d => impostaQuoteCostanti(d, button.dataset.valore === 'si', todayIso()), { messaggio: button.dataset.valore === 'si' ? 'Cifra costante: una sola quota al mese per tutti gli impegni.' : 'Quote per scadenza.' }); break;
    case 'accantona':
      resetBozza({ tieniTipo: false }); bozza.tipo = 'risparmio'; vai('registra');
      break;
    case 'registra-tipo':
      if (['spesa', 'entrata'].includes(tipo)) { resetBozza({ tieniTipo: false }); bozza.tipo = tipo; vai('registra'); }
      break;
    case 'nuova-scadenza':
    case 'nuova-entrata':
      resetBozza({ tieniTipo: false }); bozza.tipo = action === 'nuova-entrata' ? 'entrata' : 'spesa'; bozza.ripete = 1; bozza.primaPagata = false; vai('registra');
      break;
    case 'mese-acqua': {
      const prossimo = spostaMese(meseAcqua, Number(delta) < 0 ? -1 : 1), n = mesiTra(meseDi(todayIso()), prossimo);
      if (n >= 0 && n < MESI_FABBISOGNO) { meseAcqua = prossimo; render(); }
      break;
    }
    case 'scelta-mese': if (['accantona', 'solo-spese'].includes(button.dataset.modo)) sceltaMese(button.dataset.modo); break;
    case 'mese-acqua-corrente': meseAcqua = meseDi(todayIso()); render(); break;
    case 'accantona-piano': accantonaPiano(); break;
    case 'accantona-impegno': accantonaPiano(id); break;
    case 'prepara-impegno': {
      const r = dati.ricorrenze.find(x => x.id === id);
      if (r) commit(d => preparaImpegno(d, id, todayIso()), { messaggio: `Nel piano: ${r.titolo}. Quota calcolata qui sotto.` });
      break;
    }
    case 'togli-impegno': {
      const r = dati.ricorrenze.find(x => x.id === id);
      if (!r) break;
      const nelFondo = fondoDi(dati, id);
      const togli = libera => {
        const idPrelievo = libera ? nuovoId() : null;
        return commit(d => togliImpegno(d, id, todayIso(), idPrelievo), { messaggio: `Tolto dal piano: ${r.titolo}.${libera ? ` ${euro(nelFondo)} tornati nel saldo.` : nelFondo > 0 ? ` ${euro(nelFondo)} restano nel fondo.` : ''}`, dopo: chiudiSerieInModifica });
      };
      // Con denaro nel fondo si sceglie esplicitamente: rimetterlo nel saldo oppure lasciarlo nel fondo.
      conferma({ titolo: `Togliere «${r.titolo}» dal piano?`, testo: 'Resta una scadenza normale, senza quota da accantonare.', scelte: [{ etichetta: 'Togli dal piano', valore: true }] }, () => {
        if (nelFondo <= 0) return togli(false);
        chiedi({ titolo: `Cosa fare dei ${euro(nelFondo)} messi da parte?`, scelte: [{ etichetta: 'Rimettili nel saldo', valore: 'libera' }, { etichetta: 'Lasciali nel fondo', valore: 'tieni' }], annulla: 'Non togliere' },
          scelta => { if (scelta) togli(scelta === 'libera'); });
      });
      break;
    }
    case 'ripete-impegno': if (CADENZE_IMPEGNO.some(([n]) => n === Number(mesi))) { bozzaImpegno.ripete = Number(mesi); render(); } break;
    case 'categoria-impegno': bozzaImpegno.categoria = categoria; render(); break;
    case 'confronta-banca': confronto = { fase: 'inserisci' }; modificaConto = false; contoNegativo = (saldoAttuale(dati) ?? 0) < 0; vai('home'); document.querySelector('#banca')?.focus(); break;
    case 'annulla-confronto': confronto = null; contoNegativo = false; render(); break;
    case 'allinea': if (['conferma', 'differenza', 'saldo'].includes(button.dataset.modo)) allinea(button.dataset.modo); break;
    case 'modifica-ricorrenza': apriModificaRicorrenza(id); break;
    case 'termina-ricorrenza': {
      const r = dati.ricorrenze.find(x => x.id === id);
      if (r) conferma({ titolo: `Terminare «${r.titolo}»?`, testo: 'Le scadenze future spariscono; pagamenti e storico restano.', scelte: [{ etichetta: 'Termina', valore: true }], distruttivo: true },
        () => commit(d => terminaRicorrenza(d, id, todayIso()), { messaggio: `Terminata: ${r.titolo}.`, dopo: chiudiSerieInModifica }));
      break;
    }
    case 'elimina-ricorrenza': {
      const r = dati.ricorrenze.find(x => x.id === id);
      if (r) commitAnnullabile(d => eliminaRicorrenza(d, id, todayIso()), d => aggiungiRicorrenza(d, r, todayIso()), `Eliminata: ${r.titolo}.`, chiudiSerieInModifica);
      break;
    }
    case 'mese': meseReport = spostaMese(meseReport, Number(delta) < 0 ? -1 : 1); render(); break;
    case 'mese-corrente': meseReport = meseDi(todayIso()); render(); break;
    case 'filtra': filtroCategoria = categoria ? categoria : null; render(); break;
    case 'esporta': exportBackup(); break;
    case 'carica-esempio': caricaEsempio(); break;
    case 'esci-esempio': esciEsempio(); break;
    case 'scegli-backup': backupFileInput?.click(); break;
    case 'cancella-tutto': cancellaTutto(); break;
    case 'installa':
      if (deferredInstallPrompt) { deferredInstallPrompt.prompt(); deferredInstallPrompt = null; render(); }
      break;
    case 'esporta-conflitto': exportConflictDraft(); break;
    case 'esporta-grezzi': esportaGrezzi(); break;
    case 'ricarica':
      conferma({ titolo: 'Ricaricare i dati più recenti?', testo: 'I campi non salvati andranno persi.', scelte: [{ etichetta: 'Ricarica', valore: true }] }, () => window.location.reload());
      break;
    case 'applica-aggiornamento':
      reloadApproved = true;
      if (updateRegistration?.waiting) updateRegistration.waiting.postMessage({ type: 'ACTIVATE_SHELL' });
      else window.location.reload();
      break;
    default: break;
  }
}
function handleSubmit(event) {
  event.preventDefault();
  if (event.target.id === 'form-dialogo') { if (dialogo?.campo) rispondiDialogo(valoreCampo('#dialogo-campo')); return; }
  if (event.target.id === 'form-movimento') salvaMovimento();
  else if (event.target.id === 'form-conto') salvaConto();
  else if (event.target.id === 'form-banca') salvaBanca();
  else if (event.target.id === 'form-impegno') salvaImpegno();
  else if (event.target.id === 'form-imprevisti') salvaImprevisti();
  else if (event.target.id === 'form-profilo') salvaProfilo();
}
function handleInput(event) {
  const id = event.target?.id;
  if (id === 'dialogo-campo' && dialogo?.campo) dialogo.campo.valore = event.target.value;
  else if (id === 'importo') bozza.importo = event.target.value;
  else if (id === 'data') bozza.data = event.target.value || null;
  else if (id === 'nota') bozza.nota = event.target.value;
  else if (id === 'fine') bozza.fine = event.target.value;
  else if (id === 'aumento') bozza.aumento = event.target.value;
  else if (id === 'impegno-nome') bozzaImpegno.nome = event.target.value;
  else if (id === 'impegno-importo') bozzaImpegno.importo = event.target.value;
  else if (id === 'impegno-data') bozzaImpegno.data = event.target.value;
  else if (id === 'impegno-gia') bozzaImpegno.gia = event.target.value;
}

function showUpdateReady(registration = updateRegistration) {
  updateRegistration = registration;
  updateNotice.hidden = false;
  updateNotice.innerHTML = '<strong>Nuova versione pronta.</strong> I dati non cambiano. <button class="text-button" type="button" data-action="applica-aggiornamento">Aggiorna ora</button>';
}
function registerServiceWorker() {
  if (nativa() || !('serviceWorker' in navigator) || !window.isSecureContext) return;
  // Alla prima installazione il worker prende il controllo senza versione precedente: non è un aggiornamento.
  let hadController = Boolean(navigator.serviceWorker.controller);
  navigator.serviceWorker.addEventListener('controllerchange', () => {
    if (reloadApproved) window.location.reload(); else if (hadController) showUpdateReady();
    hadController = true;
  });
  navigator.serviceWorker.addEventListener('message', event => {
    if (event.data?.type === 'SCADENZARIO_SHELL_READY' && event.data.shell !== CLIENT_SHELL) showUpdateReady();
  });
  navigator.serviceWorker.register('./service-worker.js', { updateViaCache: 'none' }).then(registration => {
    updateRegistration = registration;
    if (registration.waiting) showUpdateReady(registration);
    registration.addEventListener('updatefound', () => {
      const worker = registration.installing;
      worker?.addEventListener('statechange', () => { if (worker.state === 'installed' && navigator.serviceWorker.controller) showUpdateReady(registration); });
    });
  }).catch(error => {
    console.warn('Service worker non registrato:', error.message);
  });
}

document.addEventListener('click', handleClick);
document.addEventListener('keydown', event => {
  if (event.key !== 'Escape') return;
  if (dialogo) { event.preventDefault?.(); rispondiDialogo(null); } else if (foglio) { event.preventDefault?.(); chiudiFoglio(); } else if (areaAperta) { event.preventDefault?.(); chiudiArea(); }
});
window.addEventListener('popstate', suIndietro);
// Tastiera virtuale su iPhone: la pagina non si accorcia, quindi il foglio si alza di quanto la tastiera copre
// (su Android lo fa il browser, con interactive-widget=resizes-content nel viewport).
function aggiornaTastiera() {
  const vv = window.visualViewport;
  if (!vv) return;
  const coperto = Math.max(0, Math.round(window.innerHeight - vv.height - vv.offsetTop));
  document.documentElement?.style?.setProperty('--tastiera', `${coperto}px`);
}
window.visualViewport?.addEventListener('resize', aggiornaTastiera);
window.visualViewport?.addEventListener('scroll', aggiornaTastiera);
// <details> non fa bubbling di «toggle»: si ascolta in cattura, così l'apertura resta dopo un ridisegno.
document.addEventListener('toggle', event => {
  const id = event.target?.id ?? '';
  if (id === 'dettagli-saldo') dettagliSaldoAperti = event.target.open;
  else if (id.startsWith('piega-')) { if (event.target.open) piegheAperte.add(id); else piegheAperte.delete(id); }
}, true);
document.addEventListener('submit', handleSubmit);
document.addEventListener('input', handleInput);
document.addEventListener('change', event => { const file = event.target?.id === 'qr-foto' ? event.target.files?.[0] : null; if (file) leggiFotoQr(file); });
backupFileInput?.addEventListener('change', () => { const file = backupFileInput.files?.[0]; if (file) restoreBackup(file); });
window.addEventListener('beforeinstallprompt', event => {
  event.preventDefault();
  deferredInstallPrompt = event;
  if (vista === 'impostazioni') render();
});
window.addEventListener('appinstalled', () => { deferredInstallPrompt = null; showToast('Scadenzario è stato installato.'); });
window.addEventListener('storage', event => {
  if (event.key !== CHIAVE_ARCHIVIO && event.key !== null) return;
  try {
    if (localStorage.getItem(CHIAVE_ARCHIVIO) !== archivio.firma) showStorageProblem('I dati sono cambiati in un’altra scheda. Salvataggi bloccati: ricarica per vedere i dati aggiornati.', true);
  } catch (error) { showStorageProblem(`Archivio non leggibile: ${error.message}`); }
});

// Scorciatoie dell'app installata (manifest): ./?vista=acqua apre direttamente quella scheda.
function vistaIniziale() {
  try {
    const richiesta = new URLSearchParams(window.location?.search ?? '').get('vista');
    if (VISTE.includes(richiesta)) vista = richiesta;
    else if (richiesta === 'registra') { foglio = 'movimento'; focusImporto = true; }
  } catch { /* indirizzo non leggibile: si resta sulla Home */ }
}
try {
  vistaIniziale();
  loadSavedState();
  try { window.history?.replaceState?.({ scadenzario: true, vista }, ''); if (foglio) window.history?.pushState?.({ scadenzario: true, vista, foglio: true }, ''); } catch { /* senza cronologia */ }
  render();
  if (avvisoOrologio) showToast(`La data di questo dispositivo è indietro rispetto ai dati: l’app usa il ${dataBreve(todayIso())} finché il calendario non lo raggiunge.`);
} catch (error) {
  renderFatalError(error);
}
registerServiceWorker();
avviaApp();
