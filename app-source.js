import { SCHEMA_MOVIMENTI, TIPI, ETICHETTE_TIPO, datiVuoti, migraDati, validaDati, aggiungiMovimento, modificaMovimento, eliminaMovimento, aggiungiCategoria, rimuoviCategoria, impostaProfilo, leggiImporto, importoPerCampo, euro, meseDi, spostaMese, nomeMese, nomeMeseBreve, riepilogoMese, andamentoMesi, movimentiDelMese, riepilogoArchivio } from './movimenti.js';

// Interfaccia a tre viste: Registra, Report, Impostazioni.
// Regola: ogni valore inserito dall'utente o letto dai dati passa da escapeHtml prima di innerHTML.

// Il bootstrap della shell sostituisce il body, non i metadati in head.
function syncThemeColorMetadata() {
  if (!document.head) return;
  document.querySelectorAll('meta[name="theme-color"]').forEach(meta => meta.remove());
  for (const [scheme, content] of [['light', '#f6f5f1'], ['dark', '#121a22']]) {
    const meta = document.createElement('meta');
    meta.name = 'theme-color';
    meta.media = `(prefers-color-scheme: ${scheme})`;
    meta.content = content;
    document.head.append(meta);
  }
}
syncThemeColorMetadata();

const STORAGE_KEY = 'scadenzario.pwa.v4';
// Le chiavi precedenti restano intatte dopo la migrazione: servono per il rollback.
const LEGACY_KEYS = ['scadenzario.pwa.v3', 'scadenzario.pwa.v1'];
// Stesso lock della versione precedente: migrazione e vecchie schede aperte restano serializzate.
const STORAGE_LOCK = 'scadenzario.pwa.v3.writer';
const CLIENT_SHELL = typeof SHELL_ID === 'string' ? SHELL_ID : 'source-test';
const VISTE = [['registra', 'Registra'], ['report', 'Report'], ['impostazioni', 'Impostazioni']];
const LIMITE_BACKUP = 5 * 1024 * 1024;

let dati = datiVuoti();
let storageBaseline = null;
let storageRevision = 0;
let insideStorageLock = 0;
let storageBlocked = false;
let vista = 'registra';
let meseReport = meseDi(todayIso());
let filtroCategoria = null;
let ultimoEliminato = null;
let salvataggioInCorso = false;
let focusImporto = true;
let importSession = 0;
let updateRegistration = null;
let reloadApproved = false;
let deferredInstallPrompt = null;
let toastTimer = null;
const bozza = { tipo: 'spesa', categoria: { spesa: null, risparmio: null, entrata: null }, importo: '', data: null, nota: '', modificaId: null };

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

function todayIso() {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}
function escapeHtml(value) {
  return String(value ?? '').replace(/[&<>"']/g, character => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[character]);
}
const formatoPercento = new Intl.NumberFormat('it-IT', { style: 'percent', maximumFractionDigits: 0 });
const formatoGiorno = new Intl.DateTimeFormat('it-IT', { day: 'numeric', month: 'short', timeZone: 'UTC' });
function dataBreve(iso) { return formatoGiorno.format(new Date(Date.UTC(Number(iso.slice(0, 4)), Number(iso.slice(5, 7)) - 1, Number(iso.slice(8, 10))))); }
function nuovoId() {
  if (typeof globalThis.crypto?.randomUUID === 'function') return globalThis.crypto.randomUUID();
  return `m-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`;
}

function showToast(message, isError = false, azione = null) {
  clearTimeout(toastTimer);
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
  toastTimer = setTimeout(() => { toastElement.hidden = true; }, azione ? 6000 : 3000);
}
function showStorageProblem(message, conflict = false) {
  storageBlocked = true;
  storageNotice.hidden = false;
  storageNotice.innerHTML = `<strong>${escapeHtml(message)}</strong> <button class="text-button" type="button" data-action="esporta-conflitto">Esporta copia locale</button> <button class="text-button" type="button" data-action="ricarica">Ricarica</button>`;
  if (conflict) showToast(message, true);
}

// ---- Archivio locale ------------------------------------------------------
function withStorageLock(action) {
  if (!navigator.locks?.request) {
    showStorageProblem('Salvataggi bloccati: questo browser non offre il blocco sicuro tra schede. Usa un browser aggiornato in HTTPS o localhost.');
    return false;
  }
  try {
    const result = navigator.locks.request(STORAGE_LOCK, { mode: 'exclusive' }, () => {
      insideStorageLock += 1;
      try { return action(); } finally { insideStorageLock -= 1; }
    });
    return result?.then ? result.catch(error => { showStorageProblem(`Salvataggio bloccato: ${error.message}`); return false; }) : result;
  } catch (error) { showStorageProblem(`Salvataggio bloccato: ${error.message}`); return false; }
}
// Soltanto dentro il Web Lock: confronto dell'intero valore salvato più revisione.
function persist() {
  if (!insideStorageLock) throw new Error('Scrittura senza blocco esclusivo non consentita.');
  if (storageBlocked || localStorage.getItem(STORAGE_KEY) !== storageBaseline) throw new Error('Dati aggiornati in un’altra scheda. Ricarica prima di salvare.');
  const revision = storageRevision + 1;
  if (!Number.isSafeInteger(revision)) throw new Error('Revisione dati oltre il limite.');
  const raw = JSON.stringify({ ...dati, storageRevision: revision });
  localStorage.setItem(STORAGE_KEY, raw);
  storageBaseline = raw;
  storageRevision = revision;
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
      if (storageBlocked || localStorage.getItem(STORAGE_KEY) !== storageBaseline) {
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
    dopo();
    render();
    if (messaggio) showToast(messaggio, false, azione);
  });
}
function loadSavedState() {
  const current = localStorage.getItem(STORAGE_KEY);
  storageBaseline = current;
  if (current !== null) {
    const parsed = JSON.parse(current);
    if (!parsed || typeof parsed !== 'object' || parsed.schemaVersion !== SCHEMA_MOVIMENTI || !Number.isSafeInteger(parsed.storageRevision) || parsed.storageRevision < 1) {
      throw new Error('Archivio locale non valido. Nessun dato è stato modificato: puoi ripristinare un backup');
    }
    dati = migraDati(parsed, todayIso());
    storageRevision = parsed.storageRevision;
    return;
  }
  for (const key of LEGACY_KEYS) {
    const raw = localStorage.getItem(key);
    if (raw === null) continue;
    const parsed = JSON.parse(raw);
    if (![1, 2, 3].includes(parsed?.schemaVersion)) throw new Error('Dati della versione precedente non riconosciuti. Nessun dato è stato modificato');
    const migrati = migraDati(parsed, todayIso());
    dati = migrati;
    const esito = withStorageLock(() => {
      if (localStorage.getItem(STORAGE_KEY) !== null) {
        showStorageProblem('Un’altra scheda ha già convertito i dati. Ricarica la pagina: nulla è stato sovrascritto.');
        return false;
      }
      try { dati = migrati; persist(); return true; }
      catch (error) { showStorageProblem(`Conversione non salvata: ${error.message}. I dati precedenti sono intatti.`); return false; }
    });
    afterSave(esito, ok => {
      if (!ok) return;
      render();
      showToast(`Dati precedenti convertiti: ${migrati.movimenti.length} movimenti. Scadenze e previsioni restano nel backup.`);
    });
    return;
  }
}

// ---- Backup ---------------------------------------------------------------
function scarica(nome, contenuto) {
  const url = URL.createObjectURL(new Blob([JSON.stringify(contenuto, null, 2)], { type: 'application/json' }));
  const anchor = document.createElement('a');
  anchor.href = url;
  anchor.download = nome;
  document.body.append(anchor);
  anchor.click();
  anchor.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
function exportBackup() {
  scarica(`scadenzario-backup-${todayIso()}.json`, { app: 'Scadenzario', esportatoIl: new Date().toISOString(), ...dati });
  showToast('Backup JSON esportato.');
}
function exportConflictDraft() {
  scarica(`scadenzario-copia-locale-${todayIso()}.json`, { app: 'Scadenzario', conflictDraft: true, sourceRevision: storageRevision, esportatoIl: new Date().toISOString(), ...dati });
}
async function restoreBackup(file) {
  const session = ++importSession, expected = storageBaseline;
  try {
    if (file.size > LIMITE_BACKUP) throw new Error('backup oltre il limite di 5 MB.');
    const text = await file.text();
    if (session !== importSession) return;
    if (storageBaseline !== expected) throw new Error('i dati sono cambiati durante la lettura. Riprova.');
    const parsed = JSON.parse(text);
    if (parsed?.conflictDraft === true) throw new Error('è una copia di conflitto: confrontala a mano, non può sostituire i dati.');
    if (parsed?.app !== 'Scadenzario') throw new Error('non è un backup Scadenzario.');
    const nuovi = migraDati(parsed, todayIso());
    const archivio = riepilogoArchivio(nuovi.archivioV3);
    if (!window.confirm(`Il backup contiene ${nuovi.movimenti.length} movimenti${archivio ? ` e l’archivio di ${archivio.scadenze} scadenze` : ''}. Sostituire tutti i dati di questo browser?`)) return;
    await commit(() => nuovi, {
      messaggio: 'Backup ripristinato.',
      guardia: () => session === importSession && storageBaseline === expected,
      dopo: () => { resetBozza(); vista = 'report'; meseReport = meseDi(todayIso()); filtroCategoria = null; },
    });
  } catch (error) {
    if (session === importSession) showToast(`Backup non importato: ${error.message}`, true);
  } finally {
    if (session === importSession && backupFileInput) backupFileInput.value = '';
  }
}
function cancellaTutto() {
  if (!window.confirm('Cancellare tutti i movimenti, le categorie e l’archivio da questo browser? Esporta prima un backup se ti serve.')) return;
  if (window.prompt('Per confermare scrivi CANCELLA') !== 'CANCELLA') { showToast('Cancellazione annullata: nessun dato è stato eliminato.'); return; }
  const esito = withStorageLock(() => {
    const precedenti = dati;
    try {
      if (storageBlocked || localStorage.getItem(STORAGE_KEY) !== storageBaseline) { showStorageProblem('Un’altra scheda ha salvato dati più recenti. Cancellazione bloccata.', true); return false; }
      dati = datiVuoti();
      persist();
      for (const key of LEGACY_KEYS) localStorage.removeItem(key);
      return true;
    } catch (error) { dati = precedenti; showToast(`Cancellazione non riuscita: ${error.message}`, true); return false; }
  });
  afterSave(esito, ok => {
    if (!ok) return;
    resetBozza(); vista = 'registra'; focusImporto = true; render(); showToast('Tutti i dati sono stati cancellati.');
  });
}

// ---- Registra -------------------------------------------------------------
function resetBozza() {
  bozza.importo = ''; bozza.data = null; bozza.nota = ''; bozza.modificaId = null;
}
function categoriaScelta(tipo) {
  const elenco = dati.categorie[tipo];
  const scelta = bozza.categoria[tipo];
  if (scelta && (elenco.includes(scelta) || bozza.modificaId !== null)) return scelta;
  return elenco[0];
}
function valoreCampo(selector) { return String(document.querySelector(selector)?.value ?? ''); }
function erroreForm(message) {
  const node = document.querySelector('#errore-movimento');
  if (node) node.textContent = message;
  document.querySelector('#importo')?.focus();
}
function salvaMovimento() {
  if (salvataggioInCorso) return;
  const cents = leggiImporto(valoreCampo('#importo'));
  if (cents === null) { erroreForm('Inserisci un importo maggiore di zero, ad esempio 12,50.'); return; }
  const tipo = bozza.tipo, categoria = categoriaScelta(tipo);
  const nota = valoreCampo('#nota').trim();
  const modifica = bozza.modificaId !== null;
  const movimento = { id: modifica ? bozza.modificaId : nuovoId(), tipo, importoCents: cents, categoria, data: valoreCampo('#data') || todayIso() };
  if (nota) movimento.nota = nota;
  salvataggioInCorso = true;
  const esito = commit(d => (modifica ? modificaMovimento : aggiungiMovimento)(d, movimento, todayIso()), {
    messaggio: `${modifica ? 'Aggiornato' : 'Salvato'}: ${ETICHETTE_TIPO[tipo]} ${euro(cents)} · ${categoria}`,
    dopo: () => { resetBozza(); bozza.categoria[tipo] = categoria; vista = 'registra'; focusImporto = true; },
    errore: erroreForm,
  });
  afterSave(esito, () => { salvataggioInCorso = false; });
}
function apriModifica(id) {
  const m = dati.movimenti.find(x => x.id === id);
  if (!m) return;
  Object.assign(bozza, { tipo: m.tipo, importo: importoPerCampo(m.importoCents), data: m.data, nota: m.nota ?? '', modificaId: m.id });
  bozza.categoria[m.tipo] = m.categoria;
  vista = 'registra';
  focusImporto = true;
  render();
  window.scrollTo?.(0, 0);
}
function elimina(id) {
  const m = dati.movimenti.find(x => x.id === id);
  if (!m) return;
  commit(d => eliminaMovimento(d, id, todayIso()), {
    messaggio: `Eliminato: ${ETICHETTE_TIPO[m.tipo]} ${euro(m.importoCents)}`,
    azione: { action: 'ripristina', label: 'Annulla' },
    dopo: () => { ultimoEliminato = m; if (bozza.modificaId === id) resetBozza(); },
  });
}
function nuovaCategoria(tipo) {
  const nome = window.prompt(`Nome della nuova categoria (${ETICHETTE_TIPO[tipo].toLowerCase()})`);
  if (nome === null || !nome.trim()) return;
  commit(d => aggiungiCategoria(d, tipo, nome, todayIso()), {
    messaggio: 'Categoria aggiunta.',
    dopo: () => { bozza.categoria[tipo] = nome.trim().replace(/\s+/g, ' '); },
  });
}

function listaMovimenti(elenco, vuoto) {
  if (!elenco.length) return `<p class="vuoto">${escapeHtml(vuoto)}</p>`;
  const segno = { spesa: '−', entrata: '+', risparmio: '' };
  return `<ul class="movimenti">${elenco.map(m => `<li class="movimento">
    <button type="button" class="mov-apri" data-action="modifica" data-id="${escapeHtml(m.id)}" aria-label="Modifica: ${escapeHtml(ETICHETTE_TIPO[m.tipo])} ${escapeHtml(m.categoria)} ${escapeHtml(euro(m.importoCents))}">
      <span class="mov-testo"><span class="mov-cat">${escapeHtml(m.categoria)}</span><span class="mov-dettaglio">${escapeHtml(dataBreve(m.data))}${m.tipo !== 'spesa' ? ` · ${escapeHtml(ETICHETTE_TIPO[m.tipo])}` : ''}${m.nota ? ` · ${escapeHtml(m.nota)}` : ''}</span></span>
      <strong class="mov-importo mov-${escapeHtml(m.tipo)}">${segno[m.tipo]}${escapeHtml(euro(m.importoCents))}</strong>
    </button>
    <button type="button" class="icon-button mov-elimina" data-action="elimina" data-id="${escapeHtml(m.id)}" aria-label="Elimina ${escapeHtml(m.categoria)} ${escapeHtml(euro(m.importoCents))}">×</button>
  </li>`).join('')}</ul>`;
}

function vistaRegistra() {
  const oggi = todayIso(), mese = meseDi(oggi);
  const tipo = bozza.tipo, scelta = categoriaScelta(tipo);
  const categorie = dati.categorie[tipo].includes(scelta) ? dati.categorie[tipo] : [...dati.categorie[tipo], scelta];
  const inModifica = bozza.modificaId !== null;
  const recenti = movimentiDelMese(dati.movimenti, mese).slice(0, 10);
  return `<h1 class="visually-hidden">Registra un movimento</h1>
  <form id="form-movimento" class="card registra" novalidate autocomplete="off">
    <div class="tipo-toggle" role="group" aria-label="Tipo di movimento">${TIPI.map(t => `<button type="button" class="tipo tipo-${t}" data-action="tipo" data-tipo="${t}" aria-pressed="${t === tipo}">${ETICHETTE_TIPO[t]}</button>`).join('')}</div>
    <label class="campo-importo" for="importo"><span>Importo in €</span>
      <input id="importo" name="importo" inputmode="decimal" enterkeyhint="done" placeholder="0,00" value="${escapeHtml(bozza.importo)}" aria-describedby="errore-movimento" required></label>
    <fieldset class="chips"><legend>Categoria</legend>${categorie.map(c => `<button type="button" class="chip" data-action="categoria" data-categoria="${escapeHtml(c)}" aria-pressed="${c === scelta}">${escapeHtml(c)}</button>`).join('')}<button type="button" class="chip chip-nuova" data-action="nuova-categoria" data-tipo="${tipo}">+ Nuova</button></fieldset>
    <div class="riga-campi">
      <label class="campo" for="data"><span>Data</span><input id="data" name="data" type="date" value="${escapeHtml(bozza.data ?? oggi)}" required></label>
      <label class="campo" for="nota"><span>Nota (facoltativa)</span><input id="nota" name="nota" maxlength="200" enterkeyhint="done" value="${escapeHtml(bozza.nota)}"></label>
    </div>
    <p class="errore" id="errore-movimento" role="alert"></p>
    <div class="azioni"><button class="button primario" type="submit">${inModifica ? 'Aggiorna movimento' : 'Salva'}</button>${inModifica ? '<button class="button" type="button" data-action="annulla-modifica">Annulla modifica</button>' : ''}</div>
  </form>
  <section class="card" aria-labelledby="titolo-recenti"><h2 id="titolo-recenti">Ultimi movimenti · ${escapeHtml(nomeMese(mese))}</h2>${listaMovimenti(recenti, 'Nessun movimento questo mese.')}</section>`;
}

// ---- Report ---------------------------------------------------------------
function barreCategorie(r) {
  if (!r.categorie.length) return '<p class="vuoto">Nessuna spesa in questo mese.</p>';
  const massimo = r.categorie[0].cents;
  return `<ul class="barre">${r.categorie.map(c => `<li>
    <div class="barra-testa"><span>${escapeHtml(c.categoria)}</span><span class="barra-valore">${escapeHtml(euro(c.cents))} · ${escapeHtml(formatoPercento.format(c.cents / r.speseCents))}</span></div>
    <div class="barra-traccia" aria-hidden="true"><div class="barra" style="width:${Math.max(1, c.cents / massimo * 100).toFixed(1)}%"></div></div>
  </li>`).join('')}</ul>`;
}
// Barra con estremo arrotondato sul dato e base piatta sullo zero.
const arrotonda = v => Math.round(v * 10) / 10;
function percorsoBarra(x0, w0, a, b) {
  const x = arrotonda(x0), w = arrotonda(w0), y0 = arrotonda(a), y1 = arrotonda(b);
  const h = Math.abs(y1 - y0);
  if (h < 0.5) return '';
  const r = Math.min(4, h, w / 2), su = y1 < y0, dir = su ? 1 : -1;
  return `M${x},${y0}V${arrotonda(y1 + dir * r)}Q${x},${y1} ${arrotonda(x + r)},${y1}H${arrotonda(x + w - r)}Q${arrotonda(x + w)},${y1} ${arrotonda(x + w)},${arrotonda(y1 + dir * r)}V${y0}Z`;
}
function graficoMesi(andamento) {
  const W = 320, H = 170, alto = 14, basso = 24, sinistra = 4, destra = 4;
  const valori = andamento.flatMap(m => [m.speseCents, m.risparmioCents]);
  const max = Math.max(1, ...valori), min = Math.min(0, ...valori);
  const scala = (H - alto - basso) / (max - min);
  const y = v => alto + (max - v) * scala;
  const zero = y(0), gruppo = (W - sinistra - destra) / andamento.length, w = Math.min(18, gruppo / 2 - 6);
  const barre = andamento.map((m, i) => {
    const centro = sinistra + gruppo * i + gruppo / 2;
    const spese = percorsoBarra(centro - w - 1, w, zero, y(m.speseCents));
    const risp = percorsoBarra(centro + 1, w, zero, y(m.risparmioCents));
    const etichetta = `${nomeMese(m.mese)}: spese ${euro(m.speseCents)}, risparmio ${euro(m.risparmioCents)}`;
    return `<g><title>${escapeHtml(etichetta)}</title>${spese ? `<path class="serie-spese" d="${spese}"/>` : ''}${risp ? `<path class="serie-risparmio" d="${risp}"/>` : ''}
      <rect class="area-tocco" x="${(centro - gruppo / 2).toFixed(1)}" y="0" width="${gruppo.toFixed(1)}" height="${H}"/>
      <text class="asse-testo${i === andamento.length - 1 ? ' corrente' : ''}" x="${centro.toFixed(1)}" y="${H - 6}" text-anchor="middle">${escapeHtml(nomeMeseBreve(m.mese))}</text></g>`;
  }).join('');
  const tabella = `<details class="tabella-valori"><summary>Mostra i valori</summary><table><thead><tr><th scope="col">Mese</th><th scope="col">Spese</th><th scope="col">Risparmio</th></tr></thead><tbody>${andamento.map(m => `<tr><th scope="row">${escapeHtml(nomeMese(m.mese))}</th><td>${escapeHtml(euro(m.speseCents))}</td><td>${escapeHtml(euro(m.risparmioCents))}</td></tr>`).join('')}</tbody></table></details>`;
  return `<div class="legenda"><span><i class="campione serie-spese"></i>Spese</span><span><i class="campione serie-risparmio"></i>Risparmio</span></div>
  <svg class="grafico" viewBox="0 0 ${W} ${H}" role="img" aria-label="Spese e risparmio degli ultimi 6 mesi; i valori sono nella tabella sotto">
    <text class="asse-testo" x="${sinistra}" y="10">${escapeHtml(euro(max))}</text>
    <line class="asse-zero" x1="0" x2="${W}" y1="${zero.toFixed(1)}" y2="${zero.toFixed(1)}"/>${barre}
  </svg>${tabella}`;
}
function vistaReport() {
  const r = riepilogoMese(dati.movimenti, meseReport);
  const corrente = meseDi(todayIso());
  const delMese = movimentiDelMese(dati.movimenti, meseReport);
  const categorieMese = [...new Set(delMese.map(m => m.categoria))].sort((a, b) => a.localeCompare(b, 'it'));
  if (filtroCategoria !== null && !categorieMese.includes(filtroCategoria)) filtroCategoria = null;
  const elenco = filtroCategoria === null ? delMese : delMese.filter(m => m.categoria === filtroCategoria);
  const tasso = r.tassoRisparmio === null ? 'nessuna entrata registrata' : `${formatoPercento.format(r.tassoRisparmio)} delle entrate`;
  return `<div class="mese-nav">
    <button class="icon-button" type="button" data-action="mese" data-delta="-1" aria-label="Mese precedente">‹</button>
    <h1>${escapeHtml(nomeMese(meseReport))}</h1>
    <button class="icon-button" type="button" data-action="mese" data-delta="1" aria-label="Mese successivo">›</button>
  </div>
  ${meseReport !== corrente ? '<p class="centrato"><button class="text-button" type="button" data-action="mese-corrente">Torna al mese corrente</button></p>' : ''}
  <div class="report-griglia">
    <section class="card kpi" aria-label="Totali del mese">
      <div class="kpi-voce"><span>Entrate</span><strong>${escapeHtml(euro(r.entrateCents))}</strong></div>
      <div class="kpi-voce"><span>Spese</span><strong>${escapeHtml(euro(r.speseCents))}</strong></div>
      <div class="kpi-voce kpi-risparmio${r.risparmioCents < 0 ? ' negativo' : ''}"><span>Risparmio</span><strong>${escapeHtml(euro(r.risparmioCents))}</strong>
        <small>${escapeHtml(tasso)} · versati ${escapeHtml(euro(r.versatiCents))} · liberi ${escapeHtml(euro(r.liberoCents))}</small></div>
    </section>
    <section class="card" aria-labelledby="titolo-categorie"><h2 id="titolo-categorie">Spese per categoria</h2>${barreCategorie(r)}</section>
    <section class="card" aria-labelledby="titolo-andamento"><h2 id="titolo-andamento">Spese e risparmio, ultimi 6 mesi</h2>${graficoMesi(andamentoMesi(dati.movimenti, meseReport))}</section>
    <section class="card" aria-labelledby="titolo-elenco"><h2 id="titolo-elenco">Movimenti del mese</h2>
      ${categorieMese.length > 1 ? `<div class="chips filtro" role="group" aria-label="Filtra per categoria"><button type="button" class="chip" data-action="filtra" data-categoria="" aria-pressed="${filtroCategoria === null}">Tutte</button>${categorieMese.map(c => `<button type="button" class="chip" data-action="filtra" data-categoria="${escapeHtml(c)}" aria-pressed="${c === filtroCategoria}">${escapeHtml(c)}</button>`).join('')}</div>` : ''}
      ${listaMovimenti(elenco, 'Nessun movimento in questo mese.')}
    </section>
  </div>`;
}

// ---- Impostazioni ---------------------------------------------------------
function vistaImpostazioni() {
  const archivio = riepilogoArchivio(dati.archivioV3);
  const titoli = { spesa: 'Spese', risparmio: 'Risparmi', entrata: 'Entrate' };
  return `<h1>Impostazioni</h1>
  <section class="card" aria-labelledby="titolo-profilo"><h2 id="titolo-profilo">Profilo</h2>
    <form id="form-profilo" class="riga-form" novalidate><label class="campo" for="profilo-nome"><span>Nome (facoltativo)</span><input id="profilo-nome" maxlength="60" autocomplete="name" value="${escapeHtml(dati.profilo?.nome ?? '')}"></label><button class="button" type="submit">Salva nome</button></form>
  </section>
  <section class="card" aria-labelledby="titolo-cat"><h2 id="titolo-cat">Categorie</h2>${TIPI.map(t => `<h3>${titoli[t]}</h3>
    <ul class="chips">${dati.categorie[t].map(c => `<li class="chip chip-statica">${escapeHtml(c)}${dati.categorie[t].length > 1 ? `<button type="button" class="chip-x" data-action="rimuovi-categoria" data-tipo="${t}" data-categoria="${escapeHtml(c)}" aria-label="Rimuovi ${escapeHtml(c)}">×</button>` : ''}</li>`).join('')}<li><button type="button" class="chip chip-nuova" data-action="nuova-categoria" data-tipo="${t}">+ Aggiungi</button></li></ul>`).join('')}
    <p class="nota-piccola">Togliere una categoria non modifica i movimenti già registrati.</p>
  </section>
  <section class="card" aria-labelledby="titolo-backup"><h2 id="titolo-backup">Backup</h2>
    <p>I dati restano solo in questo browser: esporta un backup di tanto in tanto.</p>
    <div class="azioni"><button class="button primario" type="button" data-action="esporta">Esporta backup JSON</button><button class="button" type="button" data-action="scegli-backup">Ripristina da backup</button></div>
    ${archivio ? `<p class="nota-piccola">Il backup comprende anche l’archivio del vecchio Scadenzario: ${archivio.scadenze} scadenze e ${archivio.entratePreviste} entrate previste.</p>` : ''}
  </section>
  ${deferredInstallPrompt ? '<section class="card"><h2>Installa</h2><p>Aggiungi Scadenzario alla schermata iniziale per usarlo anche offline.</p><button class="button" type="button" data-action="installa">Installa l’app</button></section>' : ''}
  <section class="card pericolo" aria-labelledby="titolo-reset"><h2 id="titolo-reset">Cancella tutti i dati</h2>
    <p>Elimina movimenti, categorie e archivio da questo browser. Ti verrà chiesta una doppia conferma.</p>
    <button class="button distruttivo" type="button" data-action="cancella-tutto">Cancella tutti i dati</button>
  </section>
  <p class="nota-piccola centrato">Versione ${escapeHtml(CLIENT_SHELL)}</p>`;
}
function salvaProfilo() {
  const nome = valoreCampo('#profilo-nome');
  commit(d => impostaProfilo(d, nome, todayIso()), { messaggio: nome.trim() ? 'Nome salvato.' : 'Nome rimosso.' });
}

// ---- Shell ----------------------------------------------------------------
function render() {
  const contenuto = vista === 'report' ? vistaReport() : vista === 'impostazioni' ? vistaImpostazioni() : vistaRegistra();
  app.innerHTML = `<header class="testata"><span class="marchio" aria-hidden="true">S</span><span class="nome-app">Scadenzario</span>${dati.profilo ? `<span class="profilo">${escapeHtml(dati.profilo.nome)}</span>` : ''}</header>
  <nav class="schede" aria-label="Viste">${VISTE.map(([id, etichetta]) => `<button type="button" class="scheda" data-action="vista" data-vista="${id}"${id === vista ? ' aria-current="page"' : ''}>${etichetta}</button>`).join('')}</nav>
  <main class="contenuto vista-${vista}">${contenuto}</main>`;
  if (focusImporto && vista === 'registra') document.querySelector('#importo')?.focus();
  focusImporto = false;
}
function renderFatalError(error) {
  app.innerHTML = `<main class="contenuto"><section class="card"><h1>Non riesco ad aprire i dati</h1><p>${escapeHtml(error.message)}.</p><p>I dati salvati non sono stati modificati.</p><button class="button primario" type="button" data-action="scegli-backup">Ripristina da backup</button></section></main>`;
}

function handleClick(event) {
  const button = event.target.closest?.('[data-action]');
  if (!button) return;
  const { action, id, tipo, categoria, vista: destinazione, delta } = button.dataset;
  switch (action) {
    case 'vista':
      if (VISTE.some(([v]) => v === destinazione)) { vista = destinazione; focusImporto = destinazione === 'registra'; render(); }
      break;
    case 'tipo':
      if (TIPI.includes(tipo)) { bozza.tipo = tipo; focusImporto = !bozza.importo; render(); }
      break;
    case 'categoria':
      bozza.categoria[bozza.tipo] = categoria; focusImporto = !bozza.importo; render();
      break;
    case 'nuova-categoria': nuovaCategoria(TIPI.includes(tipo) ? tipo : bozza.tipo); break;
    case 'rimuovi-categoria':
      if (TIPI.includes(tipo)) commit(d => rimuoviCategoria(d, tipo, categoria, todayIso()), { messaggio: 'Categoria rimossa.' });
      break;
    case 'annulla-modifica': resetBozza(); focusImporto = true; render(); break;
    case 'modifica': apriModifica(id); break;
    case 'elimina': elimina(id); break;
    case 'ripristina':
      if (ultimoEliminato) {
        const m = ultimoEliminato;
        ultimoEliminato = null;
        toastElement.hidden = true;
        commit(d => aggiungiMovimento(d, m, todayIso()), { messaggio: 'Movimento ripristinato.' });
      }
      break;
    case 'mese': meseReport = spostaMese(meseReport, Number(delta) < 0 ? -1 : 1); render(); break;
    case 'mese-corrente': meseReport = meseDi(todayIso()); render(); break;
    case 'filtra': filtroCategoria = categoria ? categoria : null; render(); break;
    case 'esporta': exportBackup(); break;
    case 'scegli-backup': backupFileInput?.click(); break;
    case 'cancella-tutto': cancellaTutto(); break;
    case 'installa':
      if (deferredInstallPrompt) { deferredInstallPrompt.prompt(); deferredInstallPrompt = null; render(); }
      break;
    case 'esporta-conflitto': exportConflictDraft(); break;
    case 'ricarica':
      if (window.confirm('Ricaricare i dati più recenti? I campi non salvati andranno persi.')) window.location.reload();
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
  if (event.target.id === 'form-movimento') salvaMovimento();
  else if (event.target.id === 'form-profilo') salvaProfilo();
}
function handleInput(event) {
  const id = event.target?.id;
  if (id === 'importo') bozza.importo = event.target.value;
  else if (id === 'data') bozza.data = event.target.value || null;
  else if (id === 'nota') bozza.nota = event.target.value;
}

function showUpdateReady(registration = updateRegistration) {
  updateRegistration = registration;
  updateNotice.hidden = false;
  updateNotice.innerHTML = '<strong>Nuova versione pronta.</strong> I dati non cambiano. <button class="text-button" type="button" data-action="applica-aggiornamento">Aggiorna ora</button>';
}
function registerServiceWorker() {
  if (!('serviceWorker' in navigator) || !window.isSecureContext) return;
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
document.addEventListener('submit', handleSubmit);
document.addEventListener('input', handleInput);
backupFileInput?.addEventListener('change', () => { const file = backupFileInput.files?.[0]; if (file) restoreBackup(file); });
window.addEventListener('beforeinstallprompt', event => {
  event.preventDefault();
  deferredInstallPrompt = event;
  if (vista === 'impostazioni') render();
});
window.addEventListener('appinstalled', () => { deferredInstallPrompt = null; showToast('Scadenzario è stato installato.'); });
window.addEventListener('storage', event => {
  if (event.key !== STORAGE_KEY && event.key !== null) return;
  try {
    if (localStorage.getItem(STORAGE_KEY) !== storageBaseline) showStorageProblem('I dati sono cambiati in un’altra scheda. Salvataggi bloccati: ricarica per vedere i dati aggiornati.', true);
  } catch (error) { showStorageProblem(`Archivio non leggibile: ${error.message}`); }
});

try {
  loadSavedState();
  render();
} catch (error) {
  renderFatalError(error);
}
registerServiceWorker();
