// Modello puro: movimenti, ricorrenze e fondi. Importi interi in centesimi, date civili ISO.
// Il saldo che conta è quello dei risparmi (i fondi): il conto in banca non entra nei calcoli. `conto` resta
// solo per i dati delle versioni precedenti, dove la sua data segna da quando le scadenze vanno confermate.
// Nessun accesso al browser. Le occorrenze delle ricorrenze sono generate dal motore collaudato di planning.js.
// I nomi interni non devono coincidere con quelli di planning.js: il bundle concatena i due moduli.
import { validDate, shiftMonth, migrate, occurrences, validateSeries } from './planning.js';
import { pagaConValido } from './pagamenti.js';

export const SCHEMA_MOVIMENTI = 5;
// risparmio = versamento in un fondo di accantonamento; prelievo = uscita dal fondo (per pagare o ritirare).
export const TIPI = ['spesa', 'entrata', 'risparmio', 'prelievo'];
export const TIPI_RICORRENZA = ['spesa', 'entrata'];
export const GRUPPI_CATEGORIE = ['spesa', 'entrata', 'risparmio'];
export const ETICHETTE_TIPO = { spesa: 'Spesa', entrata: 'Entrata', risparmio: 'Accantonamento', prelievo: 'Prelievo dal fondo' };
export const CADENZE = [[0, 'Mai'], [1, 'Ogni mese'], [2, 'Ogni 2 mesi'], [3, 'Ogni 3 mesi'], [6, 'Ogni 6 mesi'], [12, 'Ogni anno']];
export const PERIODI = [1, 3, 6, 12];
export const CATEGORIE_PREDEFINITE = Object.freeze({
  spesa: ['Casa', 'Bollette', 'Abbonamenti', 'Spesa alimentare', 'Trasporti', 'Salute', 'Svago', 'Altro'],
  entrata: ['Stipendio', 'Altro'],
  risparmio: ['Fondo emergenze', 'Vacanze', 'Investimenti'],
});
const LIMITE_CENTS = 1000000000000;
const MAX_ELEMENTI = 100000;
const MAX_CATEGORIE = 50;
// Campi dei dati v5 oltre a quelli sempre presenti. Unica fonte per validaDati e migraDati: un campo
// aggiunto qui viene sia accettato sia conservato alla riapertura e al ripristino di un backup.
export const CAMPI_FACOLTATIVI = Object.freeze(['soloSpese', 'esempio', 'quoteCostanti', 'imprevisti', 'rimandati', 'ignorati', 'promemoria', 'avvio']);
const CAMPI_DATI = Object.freeze(['schemaVersion', 'profilo', 'categorie', 'conto', 'movimenti', 'ricorrenze', 'archivioV3', ...CAMPI_FACOLTATIVI]);
// Categorie del vecchio Scadenzario (chiavi v1–v3) verso le etichette nuove.
const CATEGORIE_V3 = {
  auto: 'Trasporti', casa: 'Casa', fisco: 'Fisco', documenti: 'Documenti', salute: 'Salute', famiglia: 'Famiglia',
  banca: 'Banca e rate', assicurazioni: 'Assicurazioni', abbonamenti: 'Abbonamenti', lavoro: 'Lavoro', altro: 'Altro',
};

function verifica(ok, messaggio) { if (!ok) throw new Error(messaggio); }
function centsValidi(n) { return Number.isSafeInteger(n) && n > 0 && n <= LIMITE_CENTS; }
function centsConSegno(n) { return Number.isSafeInteger(n) && Math.abs(n) <= LIMITE_CENTS; }
function oggetto(v) { return v !== null && typeof v === 'object' && !Array.isArray(v); }
function testo(v, max) { return typeof v === 'string' && v.trim().length > 0 && v.length <= max; }
function copia(v) { return JSON.parse(JSON.stringify(v)); }
function stessoNome(a, b) { return a.toLocaleLowerCase('it') === b.toLocaleLowerCase('it'); }
function somma(a, b) {
  const s = a + b;
  verifica(Number.isSafeInteger(s), 'Totale oltre la precisione disponibile.');
  return s;
}
export function gruppoCategoria(tipo) { return tipo === 'prelievo' ? 'risparmio' : tipo; }
export function categorieIniziali() { return copia(CATEGORIE_PREDEFINITE); }
export function datiVuoti() {
  return { schemaVersion: SCHEMA_MOVIMENTI, profilo: null, categorie: categorieIniziali(), conto: null, movimenti: [], ricorrenze: [], archivioV3: null };
}

// ---- Ricorrenze ------------------------------------------------------------
// Traduzione verso il formato serie di planning.js (cassa = data di scadenza).
export function serieDi(r) {
  const s = { id: r.id, title: r.titolo, dueDate: r.inizio, recurrenceMonths: r.ogniMesi, amountCents: r.importoCents,
    cashMode: 'same', cashDate: null, endDate: r.fine, count: null, overrides: {} };
  if (r.regolaMensile) s.monthlyRule = r.regolaMensile;
  if (r.mesiEsclusi) s.excludedMonths = r.mesiEsclusi;
  return s;
}
// Date delle occorrenze comprese tra da e a (inclusi).
// Il motore genera sempre dalla prima scadenza: per non ripetere il lavoro a ogni calcolo, le date di una
// ricorrenza restano in cache. La chiave sono i soli campi che decidono le date (non l'oggetto), così una
// ricorrenza modificata non può mai leggere date vecchie.
const cacheDate = new Map();
const LIMITE_CACHE_DATE = 1000;
function firmaDate(r) { return JSON.stringify([r.inizio, r.ogniMesi, r.fine, r.regolaMensile ?? null, r.mesiEsclusi ?? null]); }
function primoIndice(elenco, da) {
  let basso = 0, alto = elenco.length;
  while (basso < alto) { const medio = (basso + alto) >> 1; if (elenco[medio] < da) basso = medio + 1; else alto = medio; }
  return basso;
}
export function dateRicorrenza(r, da, a) {
  if (a < da || a < r.inizio) return [];
  const firma = firmaDate(r);
  let voce = cacheDate.get(firma);
  if (!voce || voce.fino < a) {
    voce = { fino: a, date: occurrences([serieDi(r)], a).map(o => o.key) };
    if (cacheDate.size >= LIMITE_CACHE_DATE) cacheDate.clear();
    cacheDate.set(firma, voce);
  }
  const risultato = [];
  for (let i = primoIndice(voce.date, da); i < voce.date.length && voce.date[i] <= a; i += 1) risultato.push(voce.date[i]);
  return risultato;
}
// Importo di una scadenza: quello scritto per la singola scadenza, altrimenti l'importo della serie.
// Con un aumento annuo l'importo vale alla scadenza aumentoDal e cresce di aumentoAnnuo% per ogni anno intero
// dopo, arrotondato per eccesso (stima prudente).
export const AUMENTO_MASSIMO = 30;
export function importoOccorrenza(r, chiave) {
  if (r.importi?.[chiave] !== undefined) return r.importi[chiave];
  if (!r.aumentoAnnuo || chiave <= r.aumentoDal) return r.importoCents;
  const anni = Math.floor(mesiTra(meseDi(r.aumentoDal), meseDi(chiave)) / 12);
  return Math.min(LIMITE_CENTS, Math.ceil(r.importoCents * (1 + r.aumentoAnnuo / 100) ** anni - 1e-9));
}
export function etichettaCadenza(mesi) {
  return CADENZE.find(([n]) => n === mesi)?.[1] ?? `Ogni ${mesi} mesi`;
}
export function validaRicorrenza(r) {
  verifica(oggetto(r) && Object.keys(r).every(k => ['id', 'tipo', 'titolo', 'importoCents', 'categoria', 'inizio', 'ogniMesi', 'fine', 'saltate', 'importi', 'regolaMensile', 'mesiEsclusi', 'fondo', 'pianoDal', 'pagaCon', 'aumentoAnnuo', 'aumentoDal'].includes(k)), 'Scadenza non valida.');
  // aumentoAnnuo: percentuale intera di aumento ogni anno (solo spese ricorrenti); aumentoDal: scadenza a cui vale importoCents.
  verifica(r.aumentoAnnuo === undefined && r.aumentoDal === undefined || Number.isInteger(r.aumentoAnnuo) && r.aumentoAnnuo >= 1 && r.aumentoAnnuo <= AUMENTO_MASSIMO
    && validDate(r.aumentoDal) && r.tipo === 'spesa' && r.ogniMesi > 0, `Aumento annuo: da 1 a ${AUMENTO_MASSIMO}%, solo per spese che si ripetono.`);
  // pagaCon: dati per pagare fuori dall'app (avviso pagoPA o bonifico), solo per le spese.
  verifica(r.pagaCon === undefined || r.tipo === 'spesa' && pagaConValido(r.pagaCon), 'Dati di pagamento della scadenza non validi.');
  // pianoDal: giorno in cui la spesa è entrata nel piano di accantonamento (serve a misurare il ritardo).
  verifica(r.pianoDal === undefined || r.fondo !== undefined && validDate(r.pianoDal), 'Data di inizio del piano non valida.');
  verifica(r.fondo === undefined || r.tipo === 'spesa' && testo(r.fondo, 40), 'Fondo dell’impegno non valido.');
  verifica(testo(r.id, 200), 'Scadenza senza identificativo.');
  verifica(TIPI_RICORRENZA.includes(r.tipo), 'Una scadenza può essere solo una spesa o un’entrata.');
  verifica(testo(r.titolo, 100), 'Nome della scadenza: da 1 a 100 caratteri.');
  verifica(centsValidi(r.importoCents), 'Importo della scadenza non valido.');
  verifica(testo(r.categoria, 40), 'Categoria della scadenza non valida.');
  verifica(validDate(r.inizio), 'Data della scadenza non valida.');
  verifica(Number.isInteger(r.ogniMesi) && r.ogniMesi >= 0 && r.ogniMesi <= 120, 'Cadenza non valida.');
  verifica(r.fine === null || validDate(r.fine) && r.fine >= r.inizio, 'Data di fine non valida: deve seguire la prima scadenza.');
  verifica(Array.isArray(r.saltate) && r.saltate.every(validDate) && new Set(r.saltate).size === r.saltate.length, 'Scadenze saltate non valide.');
  verifica(r.importi === undefined || oggetto(r.importi) && Object.entries(r.importi).every(([k, v]) => validDate(k) && centsValidi(v)), 'Importi delle singole scadenze non validi.');
  validateSeries(serieDi(r));
}

// ---- Validazione -----------------------------------------------------------
export function validaMovimento(m, oggi) {
  verifica(oggetto(m) && Object.keys(m).every(k => ['id', 'tipo', 'importoCents', 'categoria', 'data', 'nota', 'serieId', 'chiave'].includes(k)), 'Movimento non valido.');
  verifica(testo(m.id, 200), 'Movimento senza identificativo.');
  verifica(TIPI.includes(m.tipo), 'Tipo di movimento non valido.');
  verifica(centsValidi(m.importoCents), 'Importo non valido: deve essere maggiore di zero e sotto il limite.');
  verifica(testo(m.categoria, 40), 'Categoria non valida (massimo 40 caratteri).');
  verifica(validDate(m.data), 'Data non valida.');
  verifica(m.data <= oggi, 'Un movimento non può avere una data futura: per le uscite future usa una scadenza.');
  verifica(m.nota === undefined || typeof m.nota === 'string' && m.nota.length <= 200, 'Nota troppo lunga (massimo 200 caratteri).');
  verifica((m.serieId === undefined) === (m.chiave === undefined), 'Collegamento alla scadenza incompleto.');
  verifica(m.serieId === undefined || testo(m.serieId, 200) && validDate(m.chiave), 'Collegamento alla scadenza non valido.');
}
export function validaCategorie(c) {
  verifica(oggetto(c) && Object.keys(c).length === GRUPPI_CATEGORIE.length && GRUPPI_CATEGORIE.every(t => Array.isArray(c[t])), 'Categorie non valide.');
  for (const gruppo of GRUPPI_CATEGORIE) {
    const nomi = c[gruppo];
    verifica(nomi.length >= 1 && nomi.length <= MAX_CATEGORIE && nomi.every(n => testo(n, 40)), `Categorie: da 1 a ${MAX_CATEGORIE} nomi per gruppo, massimo 40 caratteri.`);
    verifica(new Set(nomi.map(n => n.toLocaleLowerCase('it'))).size === nomi.length, 'Categorie duplicate.');
  }
}
function validaConto(c, oggi) {
  if (c === null) return;
  const chiavi = ['saldoCents', 'data', 'sogliaCents', 'inclusi', 'verificato'];
  verifica(oggetto(c) && chiavi.every(k => Object.hasOwn(c, k)) && Object.keys(c).every(k => chiavi.includes(k) || k === 'fondiSulConto'), 'Saldo del conto non valido.');
  // Facoltativo: true se i soldi accantonati restano sullo stesso conto (la banca mostra saldo + fondi).
  verifica(c.fondiSulConto === undefined || typeof c.fondiSulConto === 'boolean', 'Indicazione sul conto dei fondi non valida.');
  verifica(centsConSegno(c.saldoCents), 'Saldo non valido o oltre il limite.');
  verifica(validDate(c.data) && c.data <= oggi, 'Data del saldo non valida: non può essere futura.');
  verifica(Number.isSafeInteger(c.sogliaCents) && c.sogliaCents >= 0 && c.sogliaCents <= LIMITE_CENTS, 'Soglia minima non valida.');
  verifica(Array.isArray(c.inclusi) && c.inclusi.every(id => testo(id, 200)) && new Set(c.inclusi).size === c.inclusi.length, 'Elenco movimenti inclusi nel saldo non valido.');
  verifica(validDate(c.verificato) && c.verificato >= c.data && c.verificato <= oggi, 'Data dell’ultimo controllo con la banca non valida.');
}
export function validaDati(d, oggi) {
  verifica(oggetto(d) && d.schemaVersion === SCHEMA_MOVIMENTI, 'Versione dati non supportata.');
  verifica(Object.keys(d).every(k => CAMPI_DATI.includes(k)), 'Campo dati non supportato.');
  // Facoltativo: suggerimenti di spese ricorrenti scartati dall'utente («Non si ripete»).
  verifica(d.ignorati === undefined || Array.isArray(d.ignorati) && d.ignorati.length > 0 && d.ignorati.length <= MAX_ELEMENTI
    && d.ignorati.every(k => testo(k, 300)) && new Set(d.ignorati).size === d.ignorati.length, 'Elenco dei suggerimenti ignorati non valido.');
  // Facoltativo: impegni (o il fondo imprevisti) rimandati in un mese, { AAAA-MM: [id] }.
  verifica(d.rimandati === undefined || oggetto(d.rimandati) && Object.entries(d.rimandati).every(([m, ids]) => /^\d{4}-(0[1-9]|1[0-2])$/.test(m) && m <= oggi.slice(0, 7)
    && Array.isArray(ids) && ids.length > 0 && ids.every(id => testo(id, 200)) && new Set(ids).size === ids.length), 'Elenco degli impegni rimandati non valido.');
  // Facoltativo: fondo imprevisti senza scadenza, con obiettivo e versamento mensile.
  verifica(d.imprevisti === undefined || oggetto(d.imprevisti) && Object.keys(d.imprevisti).length === 3 && testo(d.imprevisti.fondo, 40)
    && centsValidi(d.imprevisti.obiettivoCents) && centsValidi(d.imprevisti.mensileCents) && d.imprevisti.mensileCents <= d.imprevisti.obiettivoCents, 'Fondo imprevisti non valido.');
  // Facoltativo: true se il piano usa una sola cifra mensile costante per tutti gli impegni.
  // Assente: scelta non ancora fatta (per scadenza); false: «per scadenza» scelto esplicitamente.
  verifica(d.quoteCostanti === undefined || typeof d.quoteCostanti === 'boolean', 'Modo delle quote non valido.');
  verifica(d.promemoria === undefined || d.promemoria === true, 'Scelta dei promemoria non valida.');
  // Facoltativo: giorno in cui si è iniziato a usare l'app senza saldo del conto (vedi inizioAperte).
  verifica(d.avvio === undefined || validDate(d.avvio) && d.avvio <= oggi, 'Data di inizio non valida: non può essere futura.');
  verifica(d.esempio === undefined || d.esempio === true, 'Indicatore dei dati di esempio non valido.');
  // Facoltativo: mesi (AAAA-MM) in cui si è scelto di pagare solo le spese fisse, senza accantonare.
  verifica(d.soloSpese === undefined || Array.isArray(d.soloSpese) && d.soloSpese.length <= MAX_ELEMENTI && new Set(d.soloSpese).size === d.soloSpese.length
    && d.soloSpese.every(m => typeof m === 'string' && /^\d{4}-(0[1-9]|1[0-2])$/.test(m) && m <= oggi.slice(0, 7)), 'Elenco dei mesi «solo spese fisse» non valido.');
  verifica(d.profilo === null || oggetto(d.profilo) && Object.keys(d.profilo).length === 1 && testo(d.profilo.nome, 60), 'Profilo non valido.');
  validaCategorie(d.categorie);
  validaConto(d.conto, oggi);
  verifica(Array.isArray(d.ricorrenze) && d.ricorrenze.length <= MAX_ELEMENTI, 'Elenco scadenze non valido.');
  const ricorrenze = new Map();
  for (const r of d.ricorrenze) {
    validaRicorrenza(r);
    verifica(!ricorrenze.has(r.id), `Scadenza duplicata: ${r.id}`);
    ricorrenze.set(r.id, r);
  }
  const fondiImpegni = d.ricorrenze.filter(r => r.fondo).map(r => r.fondo.toLocaleLowerCase('it'));
  verifica(new Set(fondiImpegni).size === fondiImpegni.length, 'Due impegni non possono usare lo stesso fondo.');
  verifica(!d.imprevisti || !fondiImpegni.includes(d.imprevisti.fondo.toLocaleLowerCase('it')), 'Il fondo imprevisti non può essere il fondo di un impegno.');
  verifica(Array.isArray(d.movimenti) && d.movimenti.length <= MAX_ELEMENTI, 'Elenco movimenti non valido.');
  const ids = new Set(), collegati = new Set(), fondi = new Map();
  for (const m of d.movimenti) {
    validaMovimento(m, oggi);
    verifica(!ids.has(m.id), `Movimento duplicato: ${m.id}`);
    ids.add(m.id);
    if (m.serieId !== undefined) {
      const r = ricorrenze.get(m.serieId);
      verifica(r && r.tipo === m.tipo && dateRicorrenza(r, m.chiave, m.chiave).length === 1, 'Pagamento collegato a una scadenza inesistente o fuori dalle sue date.');
      const chiave = `${m.serieId}@${m.chiave}`;
      verifica(!collegati.has(chiave), 'La stessa scadenza risulta pagata due volte.');
      collegati.add(chiave);
    }
    if (m.tipo === 'risparmio' || m.tipo === 'prelievo') fondi.set(m.categoria, somma(fondi.get(m.categoria) ?? 0, m.tipo === 'risparmio' ? m.importoCents : -m.importoCents));
  }
  for (const [fondo, cents] of fondi) verifica(cents >= 0, `Il fondo «${fondo}» andrebbe sotto zero: preleva al massimo quanto accantonato.`);
  // L'archivio del vecchio formato resta verificato con il motore originale.
  if (d.archivioV3 !== null) {
    verifica(oggetto(d.archivioV3), 'Archivio precedente non valido.');
    migrate(d.archivioV3, oggi);
  }
}

// ---- Migrazione ------------------------------------------------------------
// v1–v3: i pagamenti e gli incassi effettivi diventano movimenti.
function movimentiDaV3(v3) {
  const risultato = [];
  const daSerie = (serie, tipo) => {
    for (const s of serie) {
      for (const [chiave, o] of Object.entries(s.overrides)) {
        if (!o.actual) continue;
        const istantanea = s.snapshots?.[chiave] ?? {};
        const titolo = String(o.title ?? istantanea.title ?? istantanea.name ?? s.title ?? s.name ?? '').trim();
        const m = {
          id: `v3:${tipo === 'entrata' ? 'in:' : ''}${s.id}@${chiave}`.slice(0, 200), tipo, importoCents: o.actual.amountCents,
          categoria: tipo === 'entrata' ? 'Altro' : CATEGORIE_V3[o.category ?? istantanea.category ?? s.category] ?? 'Altro', data: o.actual.date,
        };
        if (titolo) m.nota = titolo.slice(0, 200);
        risultato.push(m);
      }
    }
  };
  daSerie(v3.deadlines, 'spesa');
  daSerie(v3.planner.incomes, 'entrata');
  return risultato.sort((a, b) => a.data.localeCompare(b.data) || a.id.localeCompare(b.id));
}
// Le scadenze e le entrate previste del vecchio archivio tornano attive come ricorrenze.
// Restano solo nell'archivio: serie archiviate, promemoria senza importo, date spostate a mano e rate congelate da cambi di regola.
function ricorrenzeDaArchivio(archivio) {
  const risultato = [];
  const daSerie = (serie, tipo) => {
    for (const s of serie) {
      if (s.archived || !s.amountCents) continue;
      let fine = s.endDate;
      if (s.count !== null) {
        const { snapshots, ...base } = s;
        const ultima = occurrences([{ ...base, overrides: {} }], '9998-12-31').at(-1)?.key ?? s.dueDate;
        fine = fine && fine < ultima ? fine : ultima;
      }
      const saltate = [], importi = {};
      for (const [chiave, o] of Object.entries(s.overrides)) {
        if (o.actual) continue;
        if (o.cancelled || o.legacyCompleted || o.done) saltate.push(chiave);
        else if (centsValidi(o.amountCents) && o.amountCents !== s.amountCents) importi[chiave] = o.amountCents;
      }
      const r = {
        id: `v3:${tipo === 'entrata' ? 'in:' : ''}${s.id}`.slice(0, 200), tipo,
        titolo: String(s.title ?? s.name).trim().slice(0, 100),
        importoCents: s.amountCents, categoria: tipo === 'entrata' ? 'Altro' : CATEGORIE_V3[s.category] ?? 'Altro',
        inizio: s.dueDate, ogniMesi: s.recurrenceMonths, fine, saltate: saltate.sort(),
      };
      if (Object.keys(importi).length) r.importi = importi;
      if (s.monthlyRule) r.regolaMensile = s.monthlyRule;
      if (s.excludedMonths?.length) r.mesiEsclusi = s.excludedMonths;
      try { validaRicorrenza(r); risultato.push(r); } catch { /* resta nell'archivio */ }
    }
  };
  daSerie(archivio.deadlines, 'spesa');
  daSerie(archivio.planner.incomes, 'entrata');
  return risultato;
}
// Collega i pagamenti migrati (id "v3:<serie>@<data>") alla ricorrenza ricreata.
function collegaPagamentiV3(movimenti, ricorrenze) {
  const perId = new Map(ricorrenze.map(r => [r.id, r]));
  const usati = new Set();
  for (const m of movimenti) {
    if (!m.id.startsWith('v3:') || m.serieId !== undefined || m.id.at(-11) !== '@') continue;
    const serieId = m.id.slice(0, -11), chiave = m.id.slice(-10), r = perId.get(serieId);
    if (!r || r.tipo !== m.tipo || usati.has(m.id.slice(0, -11) + chiave) || !validDate(chiave) || dateRicorrenza(r, chiave, chiave).length !== 1) continue;
    usati.add(serieId + chiave);
    m.serieId = serieId;
    m.chiave = chiave;
  }
}
function categorieConMovimenti(categorie, elementi) {
  for (const e of elementi) {
    const elenco = categorie[gruppoCategoria(e.tipo)];
    if (!elenco.some(n => stessoNome(n, e.categoria)) && elenco.length < MAX_CATEGORIE) elenco.push(e.categoria);
  }
}
// v4 → v5: aggiunge conto e ricorrenze, riattiva il vecchio archivio, sposta i movimenti futuri tra le scadenze.
function daV4(d4, oggi) {
  const d = datiVuoti();
  d.profilo = d4.profilo;
  d.categorie = { spesa: d4.categorie.spesa, entrata: d4.categorie.entrata, risparmio: d4.categorie.risparmio };
  d.archivioV3 = d4.archivioV3;
  d.movimenti = [];
  for (const m of d4.movimenti) {
    if (m.data <= oggi) d.movimenti.push({ ...m });
    else if (m.tipo === 'risparmio') d.movimenti.push({ ...m, data: oggi });
    else d.ricorrenze.push({ id: `futuro:${m.id}`.slice(0, 200), tipo: m.tipo, titolo: (m.nota || m.categoria).slice(0, 100), importoCents: m.importoCents, categoria: m.categoria, inizio: m.data, ogniMesi: 0, fine: null, saltate: [] });
  }
  if (d.archivioV3) {
    d.ricorrenze.push(...ricorrenzeDaArchivio(d.archivioV3));
    collegaPagamentiV3(d.movimenti, d.ricorrenze);
    const p = d.archivioV3.planner;
    if (p.ready && p.balanceDate <= oggi) {
      d.conto = { saldoCents: p.openingBalanceCents, data: p.balanceDate, sogliaCents: p.reserveCents,
        inclusi: p.sameDayActualsIncluded ? d.movimenti.filter(m => m.data === p.balanceDate).map(m => m.id) : [], verificato: p.balanceDate };
    }
  }
  categorieConMovimenti(d.categorie, [...d.movimenti, ...d.ricorrenze]);
  return d;
}
function validaV4(g) {
  verifica(Object.keys(g).every(k => ['schemaVersion', 'profilo', 'categorie', 'movimenti', 'archivioV3', 'app', 'esportatoIl', 'storageRevision', 'conflictDraft', 'sourceRevision'].includes(k)), 'Campo dati v4 non supportato.');
  verifica(g.profilo === null || g.profilo === undefined || oggetto(g.profilo) && testo(g.profilo.nome, 60), 'Profilo non valido.');
  verifica(oggetto(g.categorie) && ['spesa', 'risparmio', 'entrata'].every(t => Array.isArray(g.categorie[t]) && g.categorie[t].every(n => testo(n, 40))), 'Categorie v4 non valide.');
  verifica(Array.isArray(g.movimenti) && g.movimenti.length <= MAX_ELEMENTI, 'Elenco movimenti non valido.');
  const ids = new Set();
  for (const m of g.movimenti) {
    validaMovimento(m, '9998-12-31');
    verifica(m.serieId === undefined && ['spesa', 'risparmio', 'entrata'].includes(m.tipo) && !ids.has(m.id), 'Movimento v4 non valido o duplicato.');
    ids.add(m.id);
  }
  verifica(g.archivioV3 === null || g.archivioV3 === undefined || oggetto(g.archivioV3), 'Archivio precedente non valido.');
}
// Accetta dati locali o backup v1–v5; non modifica l'input.
export function migraDati(grezzo, oggi) {
  verifica(oggetto(grezzo), 'Dati non leggibili.');
  let d;
  if (grezzo.schemaVersion === SCHEMA_MOVIMENTI) {
    d = copia({ schemaVersion: SCHEMA_MOVIMENTI, profilo: grezzo.profilo ?? null, categorie: grezzo.categorie, conto: grezzo.conto ?? null,
      movimenti: grezzo.movimenti, ricorrenze: grezzo.ricorrenze, archivioV3: grezzo.archivioV3 ?? null,
      ...Object.fromEntries(CAMPI_FACOLTATIVI.filter(k => grezzo[k] !== undefined).map(k => [k, grezzo[k]])) });
    // Dati v5 salvati prima del confronto con la banca: l'ultimo controllo è la data del saldo.
    if (oggetto(d.conto) && d.conto.verificato === undefined) d.conto.verificato = d.conto.data;
  } else if (grezzo.schemaVersion === 4) {
    validaV4(grezzo);
    const g = copia(grezzo);
    if (g.archivioV3) migrate(g.archivioV3, oggi);
    d = daV4({ profilo: g.profilo ?? null, categorie: g.categorie, movimenti: g.movimenti, archivioV3: g.archivioV3 ?? null }, oggi);
  } else {
    verifica([1, 2, 3].includes(grezzo.schemaVersion), 'Versione dati non supportata.');
    const v3 = migrate(grezzo, oggi);
    const archivio = { schemaVersion: v3.schemaVersion, profile: v3.profile ?? null, deadlines: v3.deadlines, planner: v3.planner,
      migrationNotice: v3.migrationNotice ?? '', notificationsEnabled: v3.notificationsEnabled === true,
      notifiedKeys: Array.isArray(v3.notifiedKeys) ? v3.notifiedKeys.filter(k => typeof k === 'string').slice(-500) : [] };
    const nome = typeof v3.profile?.name === 'string' ? v3.profile.name.trim().slice(0, 60) : '';
    const v4 = { profilo: nome ? { nome } : null, categorie: { spesa: ['Casa', 'Spesa alimentare', 'Trasporti', 'Salute', 'Svago', 'Altro'], risparmio: ['Fondo', 'Investimenti'], entrata: ['Stipendio', 'Altro'] },
      movimenti: movimentiDaV3(v3), archivioV3: archivio };
    d = daV4(v4, oggi);
    d.categorie = categorieIniziali();
    categorieConMovimenti(d.categorie, [...d.movimenti, ...d.ricorrenze]);
  }
  validaDati(d, oggi);
  return d;
}
// Data più recente scritta in dati v5 non ancora validati (movimenti, saldo, controllo con la banca, mesi
// scelti). Dati salvati non hanno date future: se questa supera il calendario del dispositivo, l'orologio
// è indietro (fuso orario, data cambiata a mano). null se non c'è o se i dati non sono v5.
export function ultimaDataNeiDati(grezzo) {
  if (!oggetto(grezzo) || grezzo.schemaVersion !== SCHEMA_MOVIMENTI) return null;
  const date = [grezzo.conto?.data, grezzo.conto?.verificato];
  for (const m of Array.isArray(grezzo.movimenti) ? grezzo.movimenti : []) date.push(m?.data);
  const mesi = [...(Array.isArray(grezzo.soloSpese) ? grezzo.soloSpese : []), ...(oggetto(grezzo.rimandati) ? Object.keys(grezzo.rimandati) : [])];
  for (const mese of mesi) if (typeof mese === 'string') date.push(`${mese}-01`);
  return date.filter(validDate).sort().at(-1) ?? null;
}
export function riepilogoArchivio(archivio) {
  if (!archivio) return null;
  return { scadenze: archivio.deadlines.length, entratePreviste: archivio.planner.incomes.length };
}

// ---- Operazioni: restituiscono sempre una copia nuova e validata ------------
function conValidazione(d, oggi, cambia) {
  const next = copia(d);
  cambia(next);
  // Senza saldo del conto il punto di partenza è il primo giorno in cui si inserisce qualcosa.
  if (next.conto === null && next.avvio === undefined && (next.ricorrenze.length > 0 || next.movimenti.length > 0)) next.avvio = oggi;
  validaDati(next, oggi);
  return next;
}
function trovaRicorrenza(d, id) {
  const r = d.ricorrenze.find(x => x.id === id);
  verifica(r, 'Scadenza non trovata: forse è stata eliminata.');
  return r;
}
export function aggiungiMovimento(d, m, oggi) { return conValidazione(d, oggi, next => { next.movimenti.push(copia(m)); }); }
export function modificaMovimento(d, m, oggi) {
  return conValidazione(d, oggi, next => {
    const i = next.movimenti.findIndex(x => x.id === m.id);
    verifica(i >= 0, 'Movimento non trovato: forse è stato eliminato.');
    const { serieId, chiave } = next.movimenti[i];
    next.movimenti[i] = copia(m);
    // Il collegamento alla scadenza pagata resta, salvo cambio di tipo.
    if (serieId !== undefined && m.tipo === next.movimenti[i].tipo && next.movimenti[i].serieId === undefined) Object.assign(next.movimenti[i], { serieId, chiave });
    if (next.conto && next.movimenti[i].data !== next.conto.data) next.conto.inclusi = next.conto.inclusi.filter(id => id !== m.id);
    // Pagamento di un impegno corretto: il prelievo dal fondo segue il nuovo importo (fino a quanto c'è nel fondo).
    const j = next.movimenti.findIndex(x => x.id === `${m.id}${SUFFISSO_FONDO}`);
    if (j >= 0) {
      const p = next.movimenti[j];
      const disponibile = saldoFondo(next.movimenti, p.categoria) + p.importoCents;
      const usa = next.movimenti[i].tipo === 'spesa' ? Math.min(disponibile, next.movimenti[i].importoCents) : 0;
      if (usa > 0) Object.assign(p, { importoCents: usa, data: next.movimenti[i].data }); else next.movimenti.splice(j, 1);
    }
  });
}
export function eliminaMovimento(d, id, oggi) {
  return conValidazione(d, oggi, next => {
    const i = next.movimenti.findIndex(x => x.id === id);
    verifica(i >= 0, 'Movimento non trovato.');
    next.movimenti.splice(i, 1);
    // Il pagamento di un impegno porta con sé il prelievo dal fondo che lo copriva.
    next.movimenti = next.movimenti.filter(m => m.id !== `${id}${SUFFISSO_FONDO}`);
    if (next.conto) next.conto.inclusi = next.conto.inclusi.filter(x => x !== id && x !== `${id}${SUFFISSO_FONDO}`);
  });
}
// Annulla di eliminaMovimento: rimette il movimento, l'eventuale prelievo dal fondo che lo copriva e,
// se il saldo di riferimento è lo stesso, la loro inclusione nel saldo. `prima` sono i dati prima dell'eliminazione.
export function ripristinaEliminato(d, prima, id, oggi) {
  const ids = [id, `${id}${SUFFISSO_FONDO}`];
  const rimossi = prima.movimenti.filter(m => ids.includes(m.id));
  verifica(rimossi.length > 0, 'Movimento non trovato.');
  return conValidazione(d, oggi, next => {
    verifica(!next.movimenti.some(m => ids.includes(m.id)), 'Movimento già presente.');
    next.movimenti.push(...copia(rimossi));
    if (next.conto && prima.conto && next.conto.data === prima.conto.data) {
      for (const x of ids) if (prima.conto.inclusi.includes(x) && !next.conto.inclusi.includes(x)) next.conto.inclusi.push(x);
    }
  });
}
export function aggiungiRicorrenza(d, r, oggi) { return conValidazione(d, oggi, next => { next.ricorrenze.push(copia(r)); }); }
// Si modificano nome, importo, categoria e fine; per cambiare date o cadenza si termina e se ne crea una nuova.
export function modificaRicorrenza(d, id, campi, oggi) {
  verifica(Object.keys(campi).every(k => ['titolo', 'importoCents', 'categoria', 'fine', 'inizio', 'pagaCon', 'aumentoAnnuo'].includes(k)), 'Modifica scadenza non supportata.');
  return conValidazione(d, oggi, next => {
    const r = trovaRicorrenza(next, id);
    // Spostare la data è possibile solo se nessuna scadenza è stata già pagata o saltata (le chiavi dipendono dalla data).
    if (campi.inizio !== undefined && campi.inizio !== r.inizio) {
      verifica(!next.movimenti.some(m => m.serieId === id) && r.saltate.length === 0, 'Questa scadenza ha già pagamenti o date saltate: per cambiarle data terminala e creane una nuova.');
      verifica(validDate(campi.inizio) && campi.inizio >= oggi, 'La nuova data deve essere da oggi in poi.');
      if (r.fine !== null && r.fine < campi.inizio) r.fine = null;
    }
    const { pagaCon, aumentoAnnuo, ...altri } = campi;
    Object.assign(r, copia(altri));
    if (pagaCon === null) delete r.pagaCon; else if (pagaCon !== undefined) r.pagaCon = copia(pagaCon);
    // Aumento annuo: l'importo scritto vale per la prossima scadenza, le successive crescono da lì.
    if (aumentoAnnuo === null || aumentoAnnuo === 0) { delete r.aumentoAnnuo; delete r.aumentoDal; }
    else if (aumentoAnnuo !== undefined) r.aumentoAnnuo = aumentoAnnuo;
    if (r.aumentoAnnuo && (aumentoAnnuo !== undefined || campi.importoCents !== undefined)) r.aumentoDal = prossimaData(next, r, oggi) ?? r.inizio;
  });
}
// Importo di una sola scadenza (es. il rinnovo del 2028 già noto): il resto della serie non cambia.
// cents null: la scadenza torna all'importo della serie.
export function impostaImportoScadenza(d, id, chiave, cents, oggi) {
  return conValidazione(d, oggi, next => {
    const r = trovaRicorrenza(next, id);
    verifica(dateRicorrenza(r, chiave, chiave).length === 1, 'Scadenza non trovata.');
    verifica(!next.movimenti.some(m => m.serieId === id && m.chiave === chiave), 'Scadenza già pagata: correggi l’importo del pagamento.');
    verifica(!r.saltate.includes(chiave), 'Scadenza saltata: ripristinala prima.');
    const importi = { ...r.importi };
    if (cents === null) delete importi[chiave]; else { verifica(centsValidi(cents), 'Importo non valido.'); importi[chiave] = cents; }
    if (Object.keys(importi).length) r.importi = importi; else delete r.importi;
  });
}
// Prossime scadenze da pagare di una serie, con l'importo previsto e se è un importo proprio.
export function prossimeScadenze(d, r, oggi, quante = 6) {
  const pagate = new Set(d.movimenti.filter(m => m.serieId === r.id).map(m => m.chiave));
  const fine = shiftMonth(oggi, Math.max(12, r.ogniMesi * quante));
  return dateRicorrenza(r, oggi, r.fine && r.fine < fine ? r.fine : fine).filter(k => !r.saltate.includes(k) && !pagate.has(k)).slice(0, quante)
    .map(chiave => ({ chiave, importoCents: importoOccorrenza(r, chiave), proprio: r.importi?.[chiave] !== undefined }));
}
// Pagamento di una scadenza ricorrente con importo diverso dal previsto: proposta di usarlo per le prossime.
// null se non serve (non collegato, una tantum, stesso importo o nessuna scadenza dopo).
export function propostaNuovoImporto(d, idMovimento, oggi) {
  const m = d.movimenti.find(x => x.id === idMovimento);
  const r = m?.serieId !== undefined ? d.ricorrenze.find(x => x.id === m.serieId) : null;
  if (!r || r.ogniMesi === 0) return null;
  const previsto = importoOccorrenza(r, m.chiave);
  if (m.importoCents === previsto) return null;
  const prossima = prossimaData(d, r, m.chiave > oggi ? m.chiave : oggi);
  if (!prossima || prossima <= m.chiave) return null;
  const dopo = importoOccorrenza(usaImportoPagato(d, idMovimento, oggi).ricorrenze.find(x => x.id === r.id), prossima);
  if (dopo === importoOccorrenza(r, prossima)) return null;
  return { serieId: r.id, titolo: r.titolo, previstoCents: previsto, pagatoCents: m.importoCents, prossima, prossimoCents: importoOccorrenza(r, prossima), nuovoCents: dopo };
}
// L'importo pagato diventa quello della serie dalla scadenza pagata in poi (con l'aumento annuo, se c'è).
// Le scadenze precedenti ancora da confermare tengono il loro importo; quelle con un importo proprio restano.
export function usaImportoPagato(d, idMovimento, oggi) {
  return conValidazione(d, oggi, next => {
    const m = next.movimenti.find(x => x.id === idMovimento);
    verifica(m && m.serieId !== undefined, 'Pagamento non collegato a una scadenza.');
    const r = trovaRicorrenza(next, m.serieId);
    verifica(r.ogniMesi > 0, 'Solo per le scadenze che si ripetono.');
    const pagate = new Set(next.movimenti.filter(x => x.serieId === r.id).map(x => x.chiave));
    const da = inizioAperte(next, oggi);
    const importi = { ...r.importi };
    for (const chiave of da < m.chiave ? dateRicorrenza(r, da, m.chiave) : []) {
      if (chiave < m.chiave && !pagate.has(chiave) && !r.saltate.includes(chiave) && importi[chiave] === undefined) importi[chiave] = importoOccorrenza(r, chiave);
    }
    if (Object.keys(importi).length) r.importi = importi;
    r.importoCents = m.importoCents;
    if (r.aumentoAnnuo) r.aumentoDal = m.chiave;
  });
}
// Termina dopo oggi: le occorrenze passate restano (pagate o da confermare), le future spariscono.
export function terminaRicorrenza(d, id, oggi) {
  return conValidazione(d, oggi, next => {
    const r = trovaRicorrenza(next, id);
    verifica(r.inizio <= oggi, 'La prima scadenza è futura: eliminala invece di terminarla.');
    // Le scadenze già pagate in anticipo restano dentro la ricorrenza.
    const ultimaPagata = next.movimenti.filter(m => m.serieId === id).map(m => m.chiave).sort().at(-1) ?? oggi;
    const termine = ultimaPagata > oggi ? ultimaPagata : oggi;
    r.fine = r.fine !== null && r.fine < termine ? r.fine : termine;
  });
}
export function eliminaRicorrenza(d, id, oggi) {
  verifica(!d.movimenti.some(m => m.serieId === id), 'Questa scadenza ha pagamenti registrati: terminala invece di eliminarla.');
  return conValidazione(d, oggi, next => { next.ricorrenze = next.ricorrenze.filter(r => r.id !== trovaRicorrenza(next, id).id); });
}
export function saltaScadenza(d, id, chiave, oggi) {
  return conValidazione(d, oggi, next => {
    const r = trovaRicorrenza(next, id);
    verifica(dateRicorrenza(r, chiave, chiave).length === 1, 'Scadenza non trovata.');
    verifica(!next.movimenti.some(m => m.serieId === id && m.chiave === chiave), 'Scadenza già pagata: elimina prima il pagamento.');
    if (!r.saltate.includes(chiave)) r.saltate = [...r.saltate, chiave].sort();
  });
}
export function ripristinaScadenza(d, id, chiave, oggi) {
  return conValidazione(d, oggi, next => { const r = trovaRicorrenza(next, id); r.saltate = r.saltate.filter(k => k !== chiave); });
}
// Conferma del pagamento: per default con l'importo previsto e alla data di scadenza (o oggi se in anticipo).
export function pagamentoDaScadenza(d, id, chiave, oggi, idMovimento) {
  const r = trovaRicorrenza(d, id);
  return { id: idMovimento, tipo: r.tipo, importoCents: importoOccorrenza(r, chiave), categoria: r.categoria, data: chiave <= oggi ? chiave : oggi, nota: r.titolo, serieId: r.id, chiave };
}
// Il saldo del conto vale a fine giornata: i movimenti già registrati con quella data sono considerati inclusi.
// Le scadenze degli impegni comprese nel nuovo saldo diventano pagate (con il fondo), vedi chiudiNelSaldo.
// daBanca: saldoCents è la cifra della banca; se i fondi stanno sullo stesso conto, il disponibile è banca − fondi.
export function impostaConto(d, { saldoCents, data, sogliaCents, daBanca = false }, oggi) {
  return conValidazione(d, oggi, next => {
    chiudiNelSaldo(next, data);
    const fondiSulConto = next.conto?.fondiSulConto;
    const saldo = daBanca && fondiSulConto ? saldoCents - totaleFondi(next.movimenti) : saldoCents;
    next.conto = { saldoCents: saldo, data, sogliaCents, inclusi: next.movimenti.filter(m => m.data === data).map(m => m.id), verificato: data,
      ...(fondiSulConto === undefined ? {} : { fondiSulConto }) };
  });
}
// Dove stanno i soldi accantonati: true = sullo stesso conto (la banca li mostra nel saldo), false = altrove.
export function impostaFondiSulConto(d, valore, oggi) {
  verifica(typeof valore === 'boolean', 'Scelta non valida.');
  return conValidazione(d, oggi, next => {
    verifica(next.conto, 'Imposta prima il saldo del conto.');
    next.conto.fondiSulConto = valore;
  });
}
export function totaleFondi(movimenti) { return fondi(movimenti).reduce((t, f) => somma(t, f.cents), 0); }
// Saldo che la banca dovrebbe mostrare: il disponibile, più i fondi se restano sullo stesso conto.
export function saldoInBanca(d) {
  const saldo = saldoAttuale(d);
  return saldo === null || !d.conto.fondiSulConto ? saldo : somma(saldo, totaleFondi(d.movimenti));
}
// Scadenze di impegni che cadono entro `data` (dal giorno in cui sono entrate nel piano), non pagate né saltate.
// Un saldo inserito dopo la scadenza la comprende già: va chiusa usando il fondo, altrimenti il fondo resta
// pieno e il ciclo successivo risulta coperto senza esserlo.
export function scadenzeNelSaldo(d, data) {
  const pagate = new Set(d.movimenti.filter(m => m.serieId !== undefined).map(m => `${m.serieId}@${m.chiave}`));
  const risultato = [];
  for (const r of d.ricorrenze) {
    if (!r.fondo || !r.pianoDal || r.pianoDal > data) continue;
    for (const chiave of dateRicorrenza(r, r.pianoDal, data)) {
      if (!r.saltate.includes(chiave) && !pagate.has(`${r.id}@${chiave}`)) risultato.push({ serieId: r.id, chiave, titolo: r.titolo, importoCents: importoOccorrenza(r, chiave) });
    }
  }
  return risultato.sort((a, b) => a.chiave.localeCompare(b.chiave) || a.titolo.localeCompare(b.titolo, 'it'));
}
export function idNelSaldo(serieId, chiave) { return `nelsaldo:${chiave}:${serieId}`.slice(0, 190); }
// Registra come pagate (alla loro data, quindi già comprese nel saldo) le scadenze di scadenzeNelSaldo,
// prelevando dal fondo come «Pagata». Restituisce quanto è uscito da ogni fondo.
function chiudiNelSaldo(next, data) {
  const chiuse = [];
  for (const s of scadenzeNelSaldo(next, data)) {
    const r = trovaRicorrenza(next, s.serieId), id = idNelSaldo(s.serieId, s.chiave);
    next.movimenti.push({ ...pagamentoDaScadenza(next, s.serieId, s.chiave, s.chiave, id), nota: `${r.titolo} (compresa nel saldo)`.slice(0, 200) });
    const usa = Math.min(saldoFondo(next.movimenti, r.fondo), s.importoCents);
    if (usa > 0) next.movimenti.push({ id: `${id}${SUFFISSO_FONDO}`, tipo: 'prelievo', importoCents: usa, categoria: r.fondo, data: s.chiave, nota: `Usato per ${r.titolo}`.slice(0, 200) });
    // Movimenti del giorno del saldo: già compresi.
    if (next.conto && s.chiave === next.conto.data) next.conto.inclusi.push(id, ...(usa > 0 ? [`${id}${SUFFISSO_FONDO}`] : []));
    chiuse.push({ ...s, dalFondoCents: usa });
  }
  return chiuse;
}
// Per i dati in cui una scadenza è finita nel saldo senza usare il fondo (versioni precedenti).
export function chiudiScadenzeNelSaldo(d, oggi) {
  verifica(d.conto, 'Imposta prima il saldo del conto.');
  return conValidazione(d, oggi, next => { verifica(chiudiNelSaldo(next, next.conto.data).length > 0, 'Nessuna scadenza da chiudere.'); });
}
// Confronto con il saldo che si vede in banca (meglio il "disponibile").
// differenzaCents > 0: in banca c'è di più; < 0: in banca c'è di meno (di solito spese non registrate).
// Se i fondi stanno sullo stesso conto, il saldo nell'app comprende i fondi.
export const CATEGORIA_DIFFERENZA = 'Non registrato';
export function confrontaConBanca(d, bancaCents, oggi) {
  verifica(d.conto, 'Imposta prima il saldo del conto.');
  verifica(centsConSegno(bancaCents), 'Saldo della banca non valido.');
  const nelSaldo = scadenzeNelSaldo(d, d.conto.data);
  const chiuso = nelSaldo.length ? conValidazione(d, oggi, next => { chiudiNelSaldo(next, next.conto.data); }) : d;
  const appCents = saldoInBanca(chiuso);
  return { appCents, bancaCents, differenzaCents: bancaCents - appCents, daConfermare: scadenzeAperte(d, oggi, oggi),
    fondiSulConto: d.conto.fondiSulConto ?? null, fondiCents: totaleFondi(chiuso.movimenti), nelSaldo };
}
// modo: 'conferma' (coincide), 'differenza' (registra un movimento "Non registrato" pari alla differenza),
// 'saldo' (riparte dal saldo della banca, senza movimento). In tutti i casi aggiorna la data del controllo.
export function allineaConBanca(d, bancaCents, modo, oggi, idMovimento) {
  const { differenzaCents } = confrontaConBanca(d, bancaCents, oggi);
  if (modo === 'saldo') return impostaConto(d, { saldoCents: bancaCents, data: oggi, sogliaCents: d.conto.sogliaCents, daBanca: true }, oggi);
  verifica(modo === 'conferma' ? differenzaCents === 0 : modo === 'differenza' && differenzaCents !== 0, 'Allineamento non valido.');
  return conValidazione(d, oggi, next => {
    chiudiNelSaldo(next, next.conto.data);
    if (modo === 'differenza') {
      next.movimenti.push({ id: idMovimento, tipo: differenzaCents < 0 ? 'spesa' : 'entrata', importoCents: Math.abs(differenzaCents),
        categoria: CATEGORIA_DIFFERENZA, data: oggi, nota: 'Differenza con il saldo della banca' });
      // Se il saldo di riferimento è di oggi, il movimento deve contare: non va tra gli inclusi.
      next.conto.inclusi = next.conto.inclusi.filter(id => id !== idMovimento);
    }
    next.conto.verificato = oggi;
  });
}
export function giorniTra(da, a) {
  return Math.round((Date.UTC(Number(a.slice(0, 4)), Number(a.slice(5, 7)) - 1, Number(a.slice(8, 10))) - Date.UTC(Number(da.slice(0, 4)), Number(da.slice(5, 7)) - 1, Number(da.slice(8, 10)))) / 86400000);
}
export function impostaSoglia(d, sogliaCents, oggi) {
  verifica(d.conto, 'Imposta prima il saldo del conto.');
  return conValidazione(d, oggi, next => { next.conto.sogliaCents = sogliaCents; });
}
export function aggiungiCategoria(d, gruppo, nome, oggi) {
  verifica(GRUPPI_CATEGORIE.includes(gruppo), 'Gruppo di categorie non valido.');
  const pulito = String(nome ?? '').trim().replace(/\s+/g, ' ');
  verifica(testo(pulito, 40), 'Nome categoria: da 1 a 40 caratteri.');
  verifica(!d.categorie[gruppo].some(n => stessoNome(n, pulito)), 'Categoria già presente.');
  return conValidazione(d, oggi, next => { next.categorie[gruppo].push(pulito); });
}
// Movimenti e scadenze mantengono la loro categoria anche se viene tolta dall'elenco.
export function rimuoviCategoria(d, gruppo, nome, oggi) {
  verifica(GRUPPI_CATEGORIE.includes(gruppo) && d.categorie[gruppo].includes(nome), 'Categoria non trovata.');
  verifica(d.categorie[gruppo].length > 1, 'Serve almeno una categoria.');
  return conValidazione(d, oggi, next => { next.categorie[gruppo] = next.categorie[gruppo].filter(n => n !== nome); });
}
export function impostaProfilo(d, nome, oggi) {
  const pulito = String(nome ?? '').trim();
  verifica(pulito.length <= 60, 'Nome profilo: massimo 60 caratteri.');
  return conValidazione(d, oggi, next => { next.profilo = pulito ? { nome: pulito } : null; });
}

// ---- Importi e date --------------------------------------------------------
// Importi: "12", "12,5", "12,50", "12.50", "1.234,50", "1 234,50 €". Solo positivi.
export function leggiImporto(input) {
  const valore = String(input ?? '').trim().replace(/[€\s]/g, '');
  if (!valore) return null;
  let interi, decimali = '';
  const virgola = valore.split(',');
  if (virgola.length > 2) return null;
  if (virgola.length === 2) {
    [interi, decimali] = virgola;
    if (/^\d{1,3}(\.\d{3})+$/.test(interi)) interi = interi.replace(/\./g, '');
  } else {
    const punti = valore.split('.');
    if (punti.length === 2 && /^\d{1,2}$/.test(punti[1])) [interi, decimali] = punti;
    else if (punti.length > 1 && /^\d{1,3}(\.\d{3})+$/.test(valore)) interi = valore.replace(/\./g, '');
    else interi = valore;
  }
  if (!/^\d+$/.test(interi) || !/^\d{0,2}$/.test(decimali)) return null;
  const cents = Number(interi) * 100 + Number(decimali.padEnd(2, '0'));
  return centsValidi(cents) ? cents : null;
}
// Saldo del conto: ammette lo zero e il segno meno.
export function leggiImportoConSegno(input) {
  const valore = String(input ?? '').trim().replace(/^[−–]/, '-');
  const negativo = valore.startsWith('-');
  const corpo = negativo ? valore.slice(1) : valore;
  if (/^[0\s€.,]+$/.test(corpo) && /0/.test(corpo)) return 0;
  const cents = leggiImporto(corpo);
  return cents === null ? null : negativo ? -cents : cents;
}
export function importoPerCampo(cents) {
  const a = Math.abs(cents);
  return `${cents < 0 ? '-' : ''}${Math.floor(a / 100)},${String(a % 100).padStart(2, '0')}`;
}
const formatoEuro = new Intl.NumberFormat('it-IT', { style: 'currency', currency: 'EUR' });
export function euro(cents) { return formatoEuro.format(cents / 100); }
export function meseDi(data) { return data.slice(0, 7); }
export function spostaMese(mese, delta) { return shiftMonth(`${mese}-01`, delta).slice(0, 7); }
const formatoMese = new Intl.DateTimeFormat('it-IT', { month: 'long', year: 'numeric', timeZone: 'UTC' });
const formatoMeseBreve = new Intl.DateTimeFormat('it-IT', { month: 'short', timeZone: 'UTC' });
const dataUtc = mese => new Date(Date.UTC(Number(mese.slice(0, 4)), Number(mese.slice(5, 7)) - 1, 1));
export function nomeMese(mese) { const t = formatoMese.format(dataUtc(mese)); return t.charAt(0).toUpperCase() + t.slice(1); }
export function nomeMeseBreve(mese) { return formatoMeseBreve.format(dataUtc(mese)).replace('.', ''); }
function giornoDopo(data) {
  const t = new Date(Date.UTC(Number(data.slice(0, 4)), Number(data.slice(5, 7)) - 1, Number(data.slice(8, 10)) + 1));
  return t.toISOString().slice(0, 10);
}

// ---- Saldo, fondi e scadenze ------------------------------------------------
const segnoSaldo = { spesa: -1, risparmio: -1, entrata: 1, prelievo: 1 };
function contaNelSaldo(conto, m) { return m.data > conto.data || m.data === conto.data && !conto.inclusi.includes(m.id); }
export function saldoAttuale(d) {
  if (!d.conto) return null;
  let saldo = d.conto.saldoCents;
  for (const m of d.movimenti) if (contaNelSaldo(d.conto, m)) saldo = somma(saldo, segnoSaldo[m.tipo] * m.importoCents);
  return saldo;
}
export function fondi(movimenti) {
  const perFondo = new Map();
  for (const m of movimenti) {
    if (m.tipo !== 'risparmio' && m.tipo !== 'prelievo') continue;
    perFondo.set(m.categoria, somma(perFondo.get(m.categoria) ?? 0, m.tipo === 'risparmio' ? m.importoCents : -m.importoCents));
  }
  return [...perFondo].filter(([, cents]) => cents > 0).map(([nome, cents]) => ({ nome, cents })).sort((a, b) => b.cents - a.cents || a.nome.localeCompare(b.nome, 'it'));
}
// Da quando una scadenza non pagata resta «da confermare»: dal giorno in cui si è iniziato (`avvio`).
// Dati delle versioni precedenti: dal giorno dopo il saldo inserito, che comprendeva le date fino a lì.
// Senza né l'uno né l'altro (app vuota): da oggi.
export function inizioAperte(d, oggi) {
  if (d.conto) return giornoDopo(d.conto.data);
  return d.avvio ?? oggi;
}
// Scadenze da confermare: da inizioAperte fino a fine.
export function scadenzeAperte(d, oggi, fine) {
  const da = inizioAperte(d, oggi);
  const pagate = new Set(d.movimenti.filter(m => m.serieId !== undefined).map(m => `${m.serieId}@${m.chiave}`));
  const risultato = [];
  for (const r of d.ricorrenze) {
    for (const chiave of dateRicorrenza(r, da, fine)) {
      if (r.saltate.includes(chiave) || pagate.has(`${r.id}@${chiave}`)) continue;
      risultato.push({ serieId: r.id, chiave, data: chiave, tipo: r.tipo, titolo: r.titolo, categoria: r.categoria, importoCents: importoOccorrenza(r, chiave), scaduta: chiave < oggi, ricorrente: r.ogniMesi > 0 });
    }
  }
  return risultato.sort((a, b) => a.data.localeCompare(b.data) || (a.tipo === b.tipo ? 0 : a.tipo === 'spesa' ? -1 : 1) || a.titolo.localeCompare(b.titolo, 'it'));
}
// Quadro della Home: saldo, fondi e proiezione con le scadenze programmate.
// Le scadute non confermate contano oggi (stima prudente); a parità di giorno le uscite precedono le entrate.
export function quadro(d, oggi, mesi = 3) {
  return quadroFino(d, oggi, shiftMonth(oggi, mesi), mesi);
}
function quadroFino(d, oggi, fine, mesi) {
  verifica(mesi === null || PERIODI.includes(mesi), 'Periodo non valido.');
  const scadenze = scadenzeAperte(d, oggi, fine);
  const saldo = saldoAttuale(d);
  const elencoFondi = fondi(d.movimenti);
  const accantonatoCents = elencoFondi.reduce((t, f) => somma(t, f.cents), 0);
  let usciteCents = 0, entrateCents = 0, scaduteCents = 0;
  for (const s of scadenze) {
    if (s.tipo === 'spesa') usciteCents = somma(usciteCents, s.importoCents); else entrateCents = somma(entrateCents, s.importoCents);
    if (s.scaduta && s.tipo === 'spesa') scaduteCents = somma(scaduteCents, s.importoCents);
  }
  const base = { oggi, fine, mesi, scadenze, saldoCents: saldo, fondi: elencoFondi, accantonatoCents, usciteCents, entrateCents, scaduteCents };
  if (saldo === null) return { ...base, saldoFineCents: null, minimoCents: null, minimoData: null, accantonabileCents: null, sottoSogliaData: null, sogliaCents: null };
  // Gli impegni seguono il piano: quote mensili tolte dal disponibile, spesa coperta dal fondo.
  const impegni = new Set(d.ricorrenze.filter(r => r.fondo).map(r => r.id));
  const eventi = scadenze.filter(s => !impegni.has(s.serieId)).map(s => ({ data: s.scaduta ? oggi : s.data, cents: s.tipo === 'spesa' ? -s.importoCents : s.importoCents }));
  let quoteCents = 0;
  const sim = simulatore(d, oggi, fine);
  for (const r of d.ricorrenze.filter(x => x.fondo)) {
    for (const e of sim.di(r).eventi) {
      eventi.push(e);
      if (e.quota) quoteCents = somma(quoteCents, -e.cents);
    }
  }
  for (const e of simulaImprevisti(d, oggi, fine)?.eventi ?? []) { eventi.push(e); quoteCents = somma(quoteCents, -e.cents); }
  eventi.sort((a, b) => a.data.localeCompare(b.data) || a.cents - b.cents);
  const soglia = d.conto.sogliaCents;
  let corrente = saldo, minimoCents = saldo, minimoData = oggi, sottoSogliaData = saldo < soglia ? oggi : null;
  for (const e of eventi) {
    corrente = somma(corrente, e.cents);
    if (corrente < minimoCents) { minimoCents = corrente; minimoData = e.data; }
    if (sottoSogliaData === null && corrente < soglia) sottoSogliaData = e.data;
  }
  return { ...base, quoteCents, saldoFineCents: corrente, minimoCents, minimoData, sogliaCents: soglia, sottoSogliaData, accantonabileCents: Math.max(0, minimoCents - soglia) };
}
// Costo mensile medio delle ricorrenze attive (le una tantum sono escluse).
export function costoMensile(d, oggi) {
  let usciteCents = 0, entrateCents = 0;
  for (const r of d.ricorrenze) {
    if (r.ogniMesi === 0 || r.fine !== null && r.fine < oggi) continue;
    const mensile = Math.round(r.importoCents / r.ogniMesi);
    if (r.tipo === 'spesa') usciteCents = somma(usciteCents, mensile); else entrateCents = somma(entrateCents, mensile);
  }
  return { usciteCents, entrateCents };
}
// ---- Acqua alla gola: piano di accantonamento per le spese grosse ------------
// Un impegno è una scadenza di spesa con un fondo dedicato. Ogni mese si accantona una quota
// nel fondo; quando la spesa arriva si paga dal fondo e il saldo disponibile non subisce il colpo.
export const SUFFISSO_FONDO = ':fondo';
export const SOGLIA_SPESA_GROSSA = 10000;
// Orizzonte di calcolo per una ricorrenza: almeno `mesi` mesi da oggi (o due cicli), e comunque fino
// alla sua prima data. Così una spesa certa lontana (es. fra 3 anni) resta nel piano.
export function orizzonteDi(r, oggi, mesi = 24) {
  const base = shiftMonth(oggi, Math.max(mesi, r.ogniMesi * 2));
  return r.inizio > base ? r.inizio : base;
}
export function mesiTra(meseA, meseB) {
  return (Number(meseB.slice(0, 4)) - Number(meseA.slice(0, 4))) * 12 + Number(meseB.slice(5, 7)) - Number(meseA.slice(5, 7));
}
function saldoFondo(movimenti, fondo) {
  let cents = 0;
  for (const m of movimenti) if (m.categoria === fondo && (m.tipo === 'risparmio' || m.tipo === 'prelievo')) cents = somma(cents, m.tipo === 'risparmio' ? m.importoCents : -m.importoCents);
  return cents;
}
function versatoNelMese(movimenti, fondo, mese) {
  let cents = 0;
  for (const m of movimenti) if (m.categoria === fondo && m.tipo === 'risparmio' && meseDi(m.data) === mese) cents = somma(cents, m.importoCents);
  return cents;
}
export function meseSoloSpese(d, mese) { return (d.soloSpese ?? []).includes(mese); }
export function impegnoRimandato(d, id, mese) { return (d.rimandati?.[mese] ?? []).includes(id); }
function aperteDi(d, r, oggi, fine) {
  const da = inizioAperte(d, oggi);
  const pagate = new Set(d.movimenti.filter(m => m.serieId === r.id).map(m => m.chiave));
  return dateRicorrenza(r, da < oggi ? da : oggi, fine).filter(k => !r.saltate.includes(k) && !pagate.has(k));
}
// Giorno della quota nel mese: quello dell'entrata mensile più grande (lo stipendio), se c'è; altrimenti il 1°.
// Restituisce una funzione mese → { data, serieId } (serieId null senza stipendio), con cache.
export function calendarioQuote(d) {
  const cache = new Map();
  return mese => {
    if (!cache.has(mese)) {
      let migliore = null;
      for (const r of d.ricorrenze) {
        if (r.tipo !== 'entrata' || r.ogniMesi !== 1) continue;
        for (const k of dateRicorrenza(r, `${mese}-01`, ultimoGiorno(mese))) {
          const c = importoOccorrenza(r, k);
          if (!r.saltate.includes(k) && (!migliore || c > migliore.c || c === migliore.c && k < migliore.data)) migliore = { data: k, c, serieId: r.id };
        }
      }
      cache.set(mese, migliore ? { data: migliore.data, serieId: migliore.serieId } : { data: `${mese}-01`, serieId: null });
    }
    return cache.get(mese);
  };
}
// Data della quota di un mese per una scadenza: il giorno della quota (mai prima di oggi nel mese corrente),
// ma non dopo la scadenza dello stesso mese (la quota deve arrivare prima del pagamento).
function dataQuota(giorno, mese, oggi, chiave) {
  if (mese === meseDi(oggi) && chiave < oggi) return oggi; // scaduta e non pagata: si versa subito
  const base = giorno(mese).data;
  const data = mese === meseDi(oggi) && base < oggi ? oggi : base;
  return chiave >= oggi && data > chiave ? chiave : data;
}
// Simulazione per cicli: per ogni scadenza la quota è (importo − fondo a inizio ciclo) / mesi rimasti,
// arrotondata al centesimo per eccesso. Il mese della scadenza conta come mese di quota (es. 180 € da
// gennaio a settembre = 9 quote da 20 €). Il mese corrente tiene conto di quanto già versato.
// Se nel mese corrente si è scelto «solo spese fisse», da questo mese non si accantona altro:
// il fondo resta e le quote si ridistribuiscono sui mesi successivi.
// Le quote sono previste il giorno dello stipendio (entrata mensile più grande) o, senza, il giorno 1 del mese.
export function simulaImpegno(d, r, oggi, fine, giorno = calendarioQuote(d)) {
  const eventi = [], cicli = [];
  const meseOggi = meseDi(oggi);
  let fondo = saldoFondo(d.movimenti, r.fondo);
  const versatoOra = versatoNelMese(d.movimenti, r.fondo, meseOggi);
  // Si riparte dal mese prossimo se questo mese è «solo spese fisse» o se l'impegno è già stato pagato
  // questo mese (non si ricomincia ad accantonare nello stesso mese in cui si è pagata la spesa grossa).
  // Lo stesso se l'impegno è stato rimandato questo mese: il fondo resta e le quote si ridistribuiscono.
  const salta = meseSoloSpese(d, meseOggi) || impegnoRimandato(d, r.id, meseOggi) || d.movimenti.some(m => m.serieId === r.id && meseDi(m.chiave) === meseOggi);
  let mese = salta ? spostaMese(meseOggi, 1) : meseOggi, primo = true;
  for (const chiave of aperteDi(d, r, oggi, fine)) {
    const importo = importoOccorrenza(r, chiave);
    // Scadenza (o scaduta) prima del primo mese utile: nessuna quota, si paga con quel che c'è nel fondo.
    const mesi = mesiTra(mese, meseDi(chiave)) + 1;
    // Base del ciclo: fondo a inizio mese (mai negativa, anche dopo un prelievo per un pagamento del mese).
    const base = Math.max(0, primo && !salta ? fondo - versatoOra : fondo);
    const quota = mesi < 1 ? 0 : Math.ceil(Math.max(0, importo - base) / mesi);
    const ciclo = { chiave, importoCents: importo, mesi: Math.max(1, mesi), quotaCents: quota, fondoInizialeCents: fondo, daVersareOraCents: 0,
      quotaOraCents: primo ? (salta ? versatoOra : quota) : 0 };
    for (let i = 0; i < mesi; i += 1) {
      const mancano = Math.max(0, importo - fondo);
      const corrente = primo && i === 0 && !salta;
      const data = dataQuota(giorno, spostaMese(mese, i), oggi, chiave);
      if (data > fine) break;
      // Mesi successivi: la quota si ricalcola da quanto c'è davvero nel fondo, così un versamento in più
      // abbassa le rate seguenti invece di accorciare il piano (in linea col piano non cambia nulla).
      const versa = corrente ? Math.min(Math.max(0, quota - versatoOra), mancano) : Math.ceil(mancano / (mesi - i));
      if (corrente) {
        ciclo.daVersareOraCents = versa;
        // Quota dei mesi a venire, dopo il versamento di questo mese.
        if (mesi > 1) ciclo.quotaCents = Math.ceil(Math.max(0, importo - fondo - versa) / (mesi - 1));
      }
      if (versa > 0) { eventi.push({ data, cents: -versa, quota: true, serieId: r.id }); fondo += versa; }
    }
    const coperto = Math.min(Math.max(fondo, 0), importo);
    if (chiave <= fine) eventi.push({ data: chiave < oggi ? oggi : chiave, cents: 0 - (importo - coperto), serieId: r.id });
    ciclo.copertoCents = coperto;
    cicli.push(ciclo);
    fondo -= coperto;
    mese = spostaMese(meseDi(chiave), 1);
    primo = false;
  }
  return { eventi, cicli };
}
// ---- Quote costanti: una sola cifra mensile per tutti gli impegni ------------------------
// Ogni mese la cifra è la più bassa che copre in tempo tutte le scadenze dei prossimi anni:
// max, su ogni mese di scadenza t, di (quanto manca ai fondi per le scadenze fino a t) ÷ (mesi da qui a t, inclusi).
// La cifra va prima alla scadenza più vicina. Si ricalcola ogni mese, come le quote per scadenza.
// Scadenze già passate e non pagate: nessuna quota, si pagano con quel che c'è nel fondo.
export const MESI_LIVELLAMENTO = 36;
export function quoteCostanti(d) { return d.quoteCostanti === true; }
function mancanzeFondo(fondo, scadenze) {
  // Per ogni scadenza (in ordine) quanto il fondo non copre.
  let resta = Math.max(0, fondo);
  return scadenze.map(sc => { const manca = Math.max(0, sc.importo - resta); resta = Math.max(0, resta - sc.importo); return manca; });
}
function cifraCostante(stato, mese, fondoDi) {
  const perMese = new Map();
  for (const s of stato) {
    mancanzeFondo(fondoDi(s), s.scadenze).forEach((manca, i) => {
      const m = meseDi(s.scadenze[i].chiave);
      perMese.set(m, somma(perMese.get(m) ?? 0, manca));
    });
  }
  let cumulato = 0, cifra = 0;
  for (const m of [...perMese.keys()].sort()) {
    cumulato = somma(cumulato, perMese.get(m));
    cifra = Math.max(cifra, Math.ceil(cumulato / (mesiTra(mese, m) + 1)));
  }
  return cifra;
}
function ripartisci(stato, cifra, esclusi = new Set()) {
  // Alla scadenza più vicina prima; restituisce quanto va a ciascun impegno (non agli esclusi).
  const voci = stato.flatMap((s, j) => esclusi.has(s.r.id) ? [] : mancanzeFondo(s.fondo, s.scadenze).map((manca, i) => ({ j, chiave: s.scadenze[i].chiave, manca })));
  voci.sort((a, b) => a.chiave.localeCompare(b.chiave) || a.j - b.j);
  const quote = stato.map(() => 0);
  let resta = cifra;
  for (const v of voci) {
    if (resta <= 0) break;
    const q = Math.min(resta, v.manca);
    quote[v.j] += q; resta -= q;
  }
  return quote;
}
// Stessa forma di simulaImpegno per ogni impegno ({ eventi, cicli } per id), più la cifra di ogni mese.
export function simulaCostante(d, oggi, fine) {
  const meseOggi = meseDi(oggi);
  const impegni = d.ricorrenze.filter(r => r.fondo);
  const orizzonte = [shiftMonth(oggi, MESI_LIVELLAMENTO), fine, ...impegni.map(r => r.inizio)].sort().at(-1);
  const stato = impegni.map(r => ({ r, fondo: saldoFondo(d.movimenti, r.fondo), versatoOra: versatoNelMese(d.movimenti, r.fondo, meseOggi), eventi: [], cicli: [],
    scadenze: aperteDi(d, r, oggi, orizzonte).map(chiave => ({ chiave, importo: importoOccorrenza(r, chiave) })), inizioCiclo: null, quotaOra: 0, daVersareOra: 0, quotaDopo: null }));
  const paga = (s, data) => {
    const { chiave, importo } = s.scadenze.shift();
    const coperto = Math.min(Math.max(s.fondo, 0), importo);
    if (data <= fine) s.eventi.push({ data, cents: 0 - (importo - coperto), serieId: s.r.id });
    s.cicli.push({ chiave, importoCents: importo, mesi: Math.max(1, mesiTra(s.inizioCiclo ?? meseDi(chiave), meseDi(chiave)) + 1), quotaCents: 0, fondoInizialeCents: s.fondo,
      daVersareOraCents: s.cicli.length ? 0 : s.daVersareOra, quotaOraCents: s.cicli.length ? 0 : s.quotaOra, copertoCents: coperto });
    s.fondo -= coperto;
    s.inizioCiclo = null;
  };
  for (const s of stato) while (s.scadenze.length && s.scadenze[0].chiave < oggi) paga(s, oggi);
  const cifre = new Map(), giorno = calendarioQuote(d);
  const soloSpese = meseSoloSpese(d, meseOggi);
  for (let mese = meseOggi; mese <= meseDi(orizzonte) && stato.some(s => s.scadenze.length); mese = spostaMese(mese, 1)) {
    const corrente = mese === meseOggi;
    if (!(corrente && soloSpese)) {
      // Nel mese corrente la cifra si calcola dai fondi di inizio mese; si versa quanto manca.
      const cifra = cifraCostante(stato, mese, s => corrente ? Math.max(0, s.fondo - s.versatoOra) : s.fondo);
      cifre.set(mese, cifra);
      const versato = corrente ? stato.reduce((t, s) => somma(t, s.versatoOra), 0) : 0;
      // Impegni rimandati questo mese: la loro parte non si versa, la cifra dei mesi dopo sale.
      const quote = ripartisci(stato, Math.max(0, cifra - versato), corrente ? new Set(d.rimandati?.[mese] ?? []) : undefined);
      stato.forEach((s, j) => {
        if (s.scadenze.length && s.inizioCiclo === null) s.inizioCiclo = mese;
        if (corrente) { s.daVersareOra = quote[j]; s.quotaOra = s.versatoOra + quote[j]; }
        else if (s.quotaDopo === null && s.scadenze.length) s.quotaDopo = quote[j];
        if (quote[j] > 0) {
          const data = dataQuota(giorno, mese, oggi, s.scadenze[0] && meseDi(s.scadenze[0].chiave) === mese ? s.scadenze[0].chiave : '9999-12-31');
          if (data <= fine) s.eventi.push({ data, cents: -quote[j], quota: true, serieId: s.r.id });
          s.fondo += quote[j];
        }
      });
    } else {
      cifre.set(mese, 0);
      for (const s of stato) s.quotaOra = s.versatoOra;
    }
    for (const s of stato) while (s.scadenze.length && meseDi(s.scadenze[0].chiave) === mese) paga(s, s.scadenze[0].chiave);
  }
  // Quota mostrata per il primo ciclo: quella del mese corrente, o del primo mese utile se questo si salta.
  for (const s of stato) if (s.cicli[0] && s.cicli[0].chiave >= oggi) s.cicli[0].quotaCents = soloSpese ? (s.quotaDopo ?? 0) : s.quotaOra;
  return { perImpegno: new Map(stato.map(s => [s.r.id, { eventi: s.eventi, cicli: s.cicli }])), cifre };
}
// Simulazione di un impegno secondo il modo scelto (per scadenza o cifra costante).
function simulatore(d, oggi, fine) {
  const giorno = calendarioQuote(d);
  if (!quoteCostanti(d)) return { di: (r, fineImpegno = fine) => simulaImpegno(d, r, oggi, fineImpegno, giorno), cifre: null };
  const piano = simulaCostante(d, oggi, fine);
  return { di: r => piano.perImpegno.get(r.id), cifre: piano.cifre };
}
// Promemoria delle scadenze nell'app per telefono: true se attivi, campo assente se spenti.
export function impostaPromemoria(d, attivi, oggi) {
  verifica(typeof attivi === 'boolean', 'Scelta non valida.');
  return conValidazione(d, oggi, next => { if (attivi) next.promemoria = true; else delete next.promemoria; });
}
export function impostaQuoteCostanti(d, attiva, oggi) {
  verifica(typeof attiva === 'boolean', 'Scelta non valida.');
  return conValidazione(d, oggi, next => { next.quoteCostanti = attiva; });
}
// Chi non ha ancora impegni (e non ha mai scelto) parte con la cifra costante; chi ne ha già resta com'è.
function modoPerIlPrimoImpegno(next) {
  if (next.quoteCostanti === undefined && !next.ricorrenze.some(r => r.fondo)) next.quoteCostanti = true;
}
// ---- Fondo imprevisti: senza scadenza, si alimenta dopo gli impegni -----------------------
// Ogni mese si versa il mensile scelto finché il fondo arriva all'obiettivo; se lo usi, le quote riprendono.
export const FONDO_IMPREVISTI = 'Fondo emergenze';
export const MESI_IMPREVISTI = 3;
export const ID_IMPREVISTI = 'imprevisti';
// Obiettivo suggerito: MESI_IMPREVISTI mesi di spese (fisse in media mensile + di tutti i giorni, se note).
export function suggerimentoImprevisti(d, oggi) {
  const fisse = costoMensile(d, oggi).usciteCents, correnti = speseCorrentiMedie(d, oggi)?.mediaCents ?? 0;
  const mensili = somma(fisse, correnti);
  const obiettivoCents = mensili > 0 ? mensili * MESI_IMPREVISTI : null;
  return { mesi: MESI_IMPREVISTI, speseMensiliCents: mensili, obiettivoCents, mensileCents: obiettivoCents ? Math.ceil(obiettivoCents / 12) : null };
}
export function impostaImprevisti(d, { obiettivoCents, mensileCents }, oggi) {
  verifica(centsValidi(obiettivoCents) && centsValidi(mensileCents), 'Obiettivo e versamento mensile devono essere maggiori di zero.');
  verifica(mensileCents <= obiettivoCents, 'Il versamento mensile non può superare l’obiettivo.');
  return conValidazione(d, oggi, next => {
    const fondo = next.imprevisti?.fondo ?? FONDO_IMPREVISTI;
    next.imprevisti = { fondo, obiettivoCents, mensileCents };
    aggiungiFondoAllElenco(next, fondo);
  });
}
// Il fondo resta (tra i fondi, prelevabile da Registra): smette solo di ricevere quote.
export function togliImprevisti(d, oggi) { return conValidazione(d, oggi, next => { delete next.imprevisti; }); }
export function simulaImprevisti(d, oggi, fine, giorno = calendarioQuote(d)) {
  const imp = d.imprevisti;
  if (!imp) return null;
  const meseOggi = meseDi(oggi);
  let fondo = saldoFondo(d.movimenti, imp.fondo);
  const versatoOra = versatoNelMese(d.movimenti, imp.fondo, meseOggi);
  const salta = meseSoloSpese(d, meseOggi) || impegnoRimandato(d, ID_IMPREVISTI, meseOggi);
  // Quota del mese corrente calcolata dal fondo di inizio mese.
  const quotaOraCents = salta ? versatoOra : Math.max(versatoOra, Math.min(imp.mensileCents, Math.max(0, imp.obiettivoCents - Math.max(0, fondo - versatoOra))));
  const daVersareOraCents = salta ? 0 : Math.max(0, Math.min(quotaOraCents - versatoOra, imp.obiettivoCents - fondo));
  const eventi = [];
  for (let mese = meseOggi, i = 0; i < 1200; mese = spostaMese(mese, 1), i += 1) {
    const corrente = mese === meseOggi;
    const versa = corrente ? daVersareOraCents : Math.min(imp.mensileCents, Math.max(0, imp.obiettivoCents - fondo));
    const data = dataQuota(giorno, mese, oggi, '9999-12-31');
    if (data > fine || !corrente && versa === 0) break;
    if (versa > 0) { eventi.push({ data, cents: -versa, quota: true, serieId: ID_IMPREVISTI }); fondo += versa; }
  }
  const fondoCents = saldoFondo(d.movimenti, imp.fondo);
  return { eventi, fondo: imp.fondo, fondoCents, obiettivoCents: imp.obiettivoCents, mensileCents: imp.mensileCents, versatoMeseCents: versatoOra, quotaMeseCents: quotaOraCents,
    daVersareCents: daVersareOraCents, coperturaPercento: Math.min(100, Math.floor(fondoCents / imp.obiettivoCents * 100)), rimandato: !meseSoloSpese(d, meseOggi) && impegnoRimandato(d, ID_IMPREVISTI, meseOggi) };
}
// Primo mese di quota del ciclo che termina con `chiave`: il mese dopo la scadenza precedente
// (ricorrenti) oppure il mese in cui la spesa è entrata nel piano. null se non si può sapere.
function meseInizioCiclo(d, r, chiave) {
  const dal = r.pianoDal ? meseDi(r.pianoDal) : null;
  if (r.ogniMesi > 0) {
    const precedente = spostaMese(meseDi(chiave), -r.ogniMesi);
    if (meseDi(r.inizio) <= precedente) { // c'è stata una scadenza precedente: il ciclo parte dal mese dopo
      const da = spostaMese(precedente, 1);
      return dal && dal > da ? dal : da;
    }
  }
  return dal && dal <= meseDi(chiave) ? dal : null;
}
// Piano del mese per la vista "Acqua alla gola".
export function pianoAccantonamenti(d, oggi) {
  const meseOggi = meseDi(oggi);
  const impegni = [];
  let quotaMeseCents = 0, versatoMeseCents = 0, daVersareCents = 0, regimeCents = 0;
  const soloSpese = meseSoloSpese(d, meseOggi), costanti = quoteCostanti(d);
  const sim = simulatore(d, oggi, shiftMonth(oggi, MESI_LIVELLAMENTO));
  for (const r of d.ricorrenze.filter(x => x.fondo)) {
    const { cicli } = sim.di(r, orizzonteDi(r, oggi));
    const fondoCents = saldoFondo(d.movimenti, r.fondo);
    const versato = versatoNelMese(d.movimenti, r.fondo, meseOggi);
    const ciclo = cicli[0] ?? null;
    // quotaCents: quota del ciclo (quella dei mesi a venire); quotaMeseCents: quota di questo mese
    // (uguale, salvo «solo spese fisse»: allora vale quanto già versato nel mese).
    const voce = { ricorrenza: r, fondoCents, versatoMeseCents: versato, prossima: ciclo?.chiave ?? null, importoCents: ciclo?.importoCents ?? r.importoCents,
      mesi: ciclo?.mesi ?? null, quotaCents: ciclo?.quotaCents ?? 0, quotaMeseCents: ciclo?.quotaOraCents ?? 0, daVersareCents: ciclo?.daVersareOraCents ?? 0 };
    voce.mancanoCents = ciclo ? Math.max(0, voce.importoCents - fondoCents) : 0;
    voce.coperturaPercento = ciclo ? Math.min(100, Math.floor(fondoCents / Math.max(1, voce.importoCents) * 100)) : null;
    // Ritardo rispetto a un piano a quote costanti iniziato con il ciclo: atteso = importo × mesi passati / mesi del ciclo.
    // Con la cifra costante le quote dei singoli impegni non sono costanti: il ritardo non si misura così.
    const inizioCiclo = ciclo && !costanti ? meseInizioCiclo(d, r, ciclo.chiave) : null;
    if (costanti && ciclo && ciclo.chiave >= oggi) { voce.attesoCents = null; voce.ritardoCents = null; }
    else if (inizioCiclo && ciclo.chiave >= oggi) {
      const totali = mesiTra(inizioCiclo, meseDi(ciclo.chiave)) + 1, passati = Math.min(totali, Math.max(0, mesiTra(inizioCiclo, meseOggi)));
      voce.attesoCents = Math.floor(voce.importoCents * passati / totali);
      voce.ritardoCents = Math.max(0, voce.attesoCents - fondoCents);
    } else if (ciclo && ciclo.chiave < oggi) {
      voce.attesoCents = voce.importoCents; voce.ritardoCents = voce.mancanoCents;
    } else { voce.attesoCents = null; voce.ritardoCents = null; }
    // Impegno concluso (una tantum pagata) con denaro rimasto nel fondo: da restituire al saldo.
    voce.avanzoCents = ciclo ? 0 : fondoCents;
    voce.stato = !ciclo ? 'concluso' : voce.mancanoCents === 0 ? 'coperto' : ciclo.chiave < oggi || mesiTra(meseOggi, meseDi(ciclo.chiave)) <= 1 ? 'urgente'
      : soloSpese || impegnoRimandato(d, r.id, meseOggi) ? 'rimandato' : voce.daVersareCents === 0 ? 'in-linea' : 'da-versare';
    impegni.push(voce);
    if (ciclo) {
      quotaMeseCents = somma(quotaMeseCents, voce.quotaMeseCents);
      versatoMeseCents = somma(versatoMeseCents, Math.min(versato, voce.quotaMeseCents));
      daVersareCents = somma(daVersareCents, voce.daVersareCents);
    }
    if (r.ogniMesi > 0 && (r.fine === null || r.fine >= oggi)) regimeCents = somma(regimeCents, Math.ceil(r.importoCents / r.ogniMesi));
  }
  impegni.sort((a, b) => (a.prossima ?? '9999').localeCompare(b.prossima ?? '9999'));
  // Fondo imprevisti: dopo gli impegni, entra nei totali del mese.
  const imprevisti = simulaImprevisti(d, oggi, oggi);
  if (imprevisti) {
    quotaMeseCents = somma(quotaMeseCents, imprevisti.quotaMeseCents);
    versatoMeseCents = somma(versatoMeseCents, Math.min(imprevisti.versatoMeseCents, imprevisti.quotaMeseCents));
    daVersareCents = somma(daVersareCents, imprevisti.daVersareCents);
  }
  // Margine ricorrente: entrate ricorrenti meno uscite ricorrenti che non sono impegni (media mensile).
  let entrate = 0, uscite = 0;
  for (const r of d.ricorrenze) {
    if (r.ogniMesi === 0 || r.fine !== null && r.fine < oggi || r.fondo) continue;
    if (r.tipo === 'entrata') entrate = somma(entrate, Math.round(r.importoCents / r.ogniMesi)); else uscite = somma(uscite, Math.round(r.importoCents / r.ogniMesi));
  }
  const margineCents = entrate > 0 ? entrate - uscite : null;
  // Mesi pesanti: impegni in scadenza nei prossimi 12 mesi, mese per mese.
  const mesiPesanti = Array.from({ length: 12 }, (_, i) => ({ mese: spostaMese(meseOggi, i), cents: 0, voci: [] }));
  for (const r of d.ricorrenze.filter(x => x.fondo)) {
    for (const chiave of aperteDi(d, r, oggi, shiftMonth(`${meseOggi}-01`, 12))) {
      const i = mesiTra(meseOggi, meseDi(chiave));
      if (i < 0 || i > 11) continue;
      mesiPesanti[i].cents = somma(mesiPesanti[i].cents, importoOccorrenza(r, chiave));
      mesiPesanti[i].voci.push(r.titolo);
    }
  }
  // Candidati: scadenze di spesa grosse o poco frequenti non ancora preparate.
  const candidati = d.ricorrenze.filter(r => r.tipo === 'spesa' && !r.fondo && r.importoCents >= SOGLIA_SPESA_GROSSA && (r.ogniMesi === 0 || r.ogniMesi >= 3) && prossimaData(d, r, oggi) !== null);
  // Scadenze comprese nel saldo senza aver usato il fondo (dati di versioni precedenti): da chiudere.
  const nelSaldo = d.conto ? scadenzeNelSaldo(d, d.conto.data) : [];
  // Cifra costante: quella di questo mese e del prossimo (null se il piano è per scadenza).
  const cifre = sim.cifre;
  // Stipendio del mese (entrata mensile più grande): le quote si versano dopo l'incasso.
  const g = calendarioQuote(d)(meseOggi);
  const stipendio = g.serieId === null ? null
    : { data: g.data, arrivato: g.data <= oggi || d.movimenti.some(m => m.serieId === g.serieId && m.chiave === g.data), titolo: trovaRicorrenza(d, g.serieId).titolo };
  return { impegni, imprevisti, quotaMeseCents, versatoMeseCents, daVersareCents, regimeCents, margineCents, mesiPesanti, candidati, soloSpese, nelSaldo, stipendio,
    quoteCostanti: costanti, cifraMeseCents: cifre ? cifre.get(meseOggi) ?? 0 : null, cifraProssimaCents: cifre ? cifre.get(spostaMese(meseOggi, 1)) ?? 0 : null };
}
// ---- Il saldo dei risparmi ----------------------------------------------------------------------
// Un solo saldo: quanto è messo da parte in tutti i fondi. Lo cambiano solo versamenti, prelievi e i
// pagamenti delle spese scelte; spese ed entrate normali non lo toccano. Per ogni spesa scelta c'è una
// barra (fondo ÷ importo della prossima scadenza); la somma degli importi è il totale da risparmiare.
export function riepilogoRisparmi(d, oggi) {
  const attivi = pianoAccantonamenti(d, oggi).impegni.filter(v => v.prossima !== null);
  let obiettivoCents = 0, copertoCents = 0, mancaCents = 0;
  for (const v of attivi) {
    obiettivoCents = somma(obiettivoCents, v.importoCents);
    copertoCents = somma(copertoCents, Math.min(v.fondoCents, v.importoCents));
    mancaCents = somma(mancaCents, v.mancanoCents);
  }
  return {
    messoDaParteCents: totaleFondi(d.movimenti), obiettivoCents, mancaCents,
    coperturaPercento: obiettivoCents ? Math.min(100, Math.floor(copertoCents / obiettivoCents * 100)) : null,
    spese: attivi.map(v => ({ id: v.ricorrenza.id, titolo: v.ricorrenza.titolo, prossima: v.prossima, importoCents: v.importoCents, fondoCents: v.fondoCents, mancanoCents: v.mancanoCents, coperturaPercento: v.coperturaPercento, stato: v.stato })),
  };
}

// ---- Quanto versare nel mese: spese del mese + quote per le scadenze future ----
// Mese selezionabile: dal mese corrente fino a 11 mesi dopo. Il calcolo dipende solo da scadenze,
// fondi e movimenti: le entrate servono SOLO al controllo di fattibilità e non cambiano gli importi.
export const MESI_FABBISOGNO = 12;
function ultimoGiorno(mese) {
  return new Date(Date.UTC(Number(mese.slice(0, 4)), Number(mese.slice(5, 7)), 0)).toISOString().slice(0, 10);
}
export function fabbisognoMese(d, oggi, mese = meseDi(oggi)) {
  const meseOggi = meseDi(oggi);
  const distanza = /^\d{4}-(0[1-9]|1[0-2])$/.test(mese) ? mesiTra(meseOggi, mese) : -1;
  verifica(distanza >= 0 && distanza < MESI_FABBISOGNO, 'Scegli un mese tra quello corrente e i prossimi 11.');
  const corrente = distanza === 0, inizio = `${mese}-01`, fine = ultimoGiorno(mese);
  const pagamenti = new Map(d.movimenti.filter(m => m.serieId !== undefined).map(m => [`${m.serieId}@${m.chiave}`, m]));
  const nelSaldo = chiave => d.conto !== null && chiave <= d.conto.data;
  // 1. Spese del mese: scadenze di spesa fuori dal piano. Nel mese corrente anche le scadute non confermate
  //    dei mesi precedenti (da inizioAperte), che vanno pagate adesso.
  const aperteDa = inizioAperte(d, oggi);
  const da = corrente && aperteDa < inizio ? aperteDa : inizio;
  const spese = [];
  for (const r of d.ricorrenze.filter(x => x.tipo === 'spesa' && !x.fondo)) {
    for (const chiave of dateRicorrenza(r, da, fine)) {
      if (r.saltate.includes(chiave)) continue;
      const pagamento = pagamenti.get(`${r.id}@${chiave}`);
      const pagata = pagamento !== undefined || nelSaldo(chiave);
      if (pagata && chiave < inizio) continue; // dei mesi precedenti restano solo le scadute da pagare
      spese.push({ serieId: r.id, titolo: r.titolo, chiave, importoCents: pagamento?.importoCents ?? importoOccorrenza(r, chiave), pagata, scaduta: !pagata && chiave < oggi, mensile: r.ogniMesi === 1, scoperto: false });
    }
  }
  // 2. Quote per le scadenze future (impegni). Mese corrente: dal piano, con quanto già versato.
  //    Mesi successivi: dalla simulazione che presuppone il piano rispettato nei mesi precedenti.
  const piano = corrente ? pianoAccantonamenti(d, oggi) : null;
  const accantonamenti = [];
  const sim = simulatore(d, oggi, fine);
  for (const r of d.ricorrenze.filter(x => x.fondo)) {
    // Orizzonte lungo: la scadenza che la quota del mese prepara può cadere molto dopo il mese scelto.
    const { eventi, cicli } = sim.di(r, orizzonteDi(r, fine));
    // Parte di un impegno in scadenza nel mese che il fondo non copre: è una spesa del mese.
    for (const e of eventi) {
      if (e.quota || e.cents >= 0 || meseDi(e.data) !== mese) continue;
      const ciclo = cicli.find(c => (c.chiave < oggi ? oggi : c.chiave) === e.data);
      spese.push({ serieId: r.id, titolo: `${r.titolo} (non coperta dal fondo)`, chiave: ciclo?.chiave ?? e.data, importoCents: -e.cents, pagata: false, scaduta: (ciclo?.chiave ?? e.data) < oggi, mensile: false, scoperto: true });
    }
    let voce;
    if (corrente) {
      const v = piano.impegni.find(x => x.ricorrenza.id === r.id);
      // Scaduta nei mesi passati: niente quota, la parte non coperta dal fondo è già tra le spese del mese.
      if (!v || v.stato === 'concluso' || v.prossima < inizio) continue;
      voce = { quotaCents: v.quotaMeseCents, versatoCents: Math.min(v.versatoMeseCents, v.quotaMeseCents), prossima: v.prossima, importoCents: v.importoCents };
    } else {
      const quota = eventi.filter(e => e.quota && meseDi(e.data) === mese).reduce((t, e) => somma(t, -e.cents), 0);
      const ciclo = cicli.find(c => c.chiave >= inizio);
      if (!ciclo) continue;
      voce = { quotaCents: quota, versatoCents: 0, prossima: ciclo.chiave, importoCents: ciclo.importoCents };
    }
    accantonamenti.push({ serieId: r.id, titolo: r.titolo, fondo: r.fondo, ...voce, rateRimaste: Math.max(1, mesiTra(mese, meseDi(voce.prossima)) + 1) });
  }
  spese.sort((a, b) => a.chiave.localeCompare(b.chiave) || a.titolo.localeCompare(b.titolo, 'it'));
  accantonamenti.sort((a, b) => a.prossima.localeCompare(b.prossima));
  // Fondo imprevisti in coda: senza scadenza, si alimenta dopo gli impegni.
  if (d.imprevisti) {
    const imp = corrente ? piano.imprevisti : null;
    const quota = corrente ? imp.quotaMeseCents : (simulaImprevisti(d, oggi, fine)?.eventi ?? []).filter(e => meseDi(e.data) === mese).reduce((t, e) => somma(t, -e.cents), 0);
    if (quota > 0 || corrente && imp.versatoMeseCents > 0) accantonamenti.push({ serieId: ID_IMPREVISTI, titolo: 'Fondo imprevisti', fondo: d.imprevisti.fondo, imprevisti: true, quotaCents: quota,
      versatoCents: corrente ? Math.min(imp.versatoMeseCents, quota) : 0, prossima: null, importoCents: d.imprevisti.obiettivoCents, rateRimaste: null });
  }
  const speseCents = spese.reduce((t, v) => somma(t, v.importoCents), 0);
  const spesePagateCents = spese.filter(v => v.pagata).reduce((t, v) => somma(t, v.importoCents), 0);
  const accantonamentoCents = accantonamenti.reduce((t, v) => somma(t, v.quotaCents), 0);
  const accantonatoCents = accantonamenti.reduce((t, v) => somma(t, v.versatoCents), 0);
  const totaleCents = somma(speseCents, accantonamentoCents);
  // 3. Fattibilità: entrate ricorrenti previste nel mese (incassate o no), meno la media delle spese di tutti
  //    i giorni, contro il totale da versare. Le spese di tutti i giorni pesano solo sul verdetto, mai sulla quota.
  const conEntrate = d.ricorrenze.some(r => r.tipo === 'entrata');
  let entrateCents = 0;
  for (const r of d.ricorrenze.filter(x => x.tipo === 'entrata')) {
    for (const chiave of dateRicorrenza(r, inizio, fine)) {
      if (r.saltate.includes(chiave)) continue;
      entrateCents = somma(entrateCents, pagamenti.get(`${r.id}@${chiave}`)?.importoCents ?? importoOccorrenza(r, chiave));
    }
  }
  const correnti = speseCorrentiMedie(d, oggi);
  const disponibili = entrateCents - (correnti?.mediaCents ?? 0);
  const fattibilita = !conEntrate
    ? { stato: 'senza-entrate', entrateCents: null, speseCorrentiCents: null, mesiSpeseCorrenti: null, scartoCents: null }
    : { stato: disponibili >= totaleCents ? 'fattibile' : disponibili >= speseCents ? 'solo-spese' : 'non-fattibile', entrateCents,
      speseCorrentiCents: correnti?.mediaCents ?? null, mesiSpeseCorrenti: correnti?.mesi ?? null, scartoCents: disponibili - totaleCents };
  return {
    mese, corrente, soloSpese: corrente && meseSoloSpese(d, mese), spese, accantonamenti, speseCents, spesePagateCents, accantonamentoCents, accantonatoCents, totaleCents,
    restaCents: Math.max(0, totaleCents - spesePagateCents - accantonatoCents), fattibilita,
  };
}
// Media mensile delle spese di tutti i giorni: spese registrate senza scadenza (compreso «Non registrato»)
// negli ultimi mesi completi. Il primo mese con movimenti, di solito parziale, si usa solo se è l'unico.
// null senza almeno un mese completo di movimenti.
export const MESI_SPESE_CORRENTI = 3;
// Spesa registrata a mano già prevista altrove, quindi non «di tutti i giorni»: corrisponde a una scadenza
// (stesso nome, oppure se grossa stessa categoria e importo simile) o a una spesa riconosciuta come ricorrente
// dai movimenti. Senza questo filtro, una spesa messa nel piano peserebbe due volte: con la sua quota e nella media.
// Gli imprevisti veri (multa, guasto) e le spese segnate «Non si ripete» restano nella media.
function giaPrevista(d, oggi) {
  const suggerite = new Set(ricorrentiDaMovimenti(d, oggi).map(v => v.chiave));
  const scadenze = d.ricorrenze.filter(r => r.tipo === 'spesa');
  return m => suggerite.has(chiaveSuggerimento(m.categoria, m.nota ?? ''))
    || scadenze.some(r => m.nota?.trim() && stessoNome(r.titolo, m.nota.trim()) || m.importoCents >= SOGLIA_SPESA_GROSSA && r.categoria === m.categoria && simili(r.importoCents, m.importoCents));
}
export function speseCorrentiMedie(d, oggi) {
  const meseOggi = meseDi(oggi);
  const primo = d.movimenti.map(m => meseDi(m.data)).sort()[0];
  if (!primo || primo >= meseOggi) return null;
  const dopoIlPrimo = spostaMese(primo, 1);
  const da = [spostaMese(meseOggi, -MESI_SPESE_CORRENTI), dopoIlPrimo < meseOggi ? dopoIlPrimo : primo].sort().at(-1);
  let totale = 0;
  const prevista = giaPrevista(d, oggi);
  for (const m of d.movimenti) {
    if (m.tipo === 'spesa' && m.serieId === undefined && meseDi(m.data) >= da && meseDi(m.data) < meseOggi && !prevista(m)) totale = somma(totale, m.importoCents);
  }
  const mesi = mesiTra(da, meseOggi);
  return { mediaCents: Math.round(totale / mesi), mesi };
}
function nomeFondoLibero(d, titolo) {
  const base = titolo.trim().slice(0, 34);
  const usati = new Set([...d.ricorrenze.filter(r => r.fondo).map(r => r.fondo), ...d.categorie.risparmio].map(n => n.toLocaleLowerCase('it')));
  if (!d.ricorrenze.some(r => r.fondo && stessoNome(r.fondo, base)) && !(d.imprevisti && stessoNome(d.imprevisti.fondo, base))) return base;
  for (let n = 2; ; n += 1) if (!usati.has(`${base} ${n}`.toLocaleLowerCase('it'))) return `${base} ${n}`;
}
function aggiungiFondoAllElenco(next, fondo) {
  if (!next.categorie.risparmio.some(n => stessoNome(n, fondo)) && next.categorie.risparmio.length < MAX_CATEGORIE) next.categorie.risparmio.push(fondo);
}
// Nuovo impegno: una scadenza di spesa con il suo fondo. giaAccantonatoCents registra subito quanto è già da parte.
export function aggiungiImpegno(d, { id, titolo, importoCents, categoria, inizio, ogniMesi, giaAccantonatoCents = 0, idAccantonato, pagaCon }, oggi) {
  // Una spesa una tantum nel piano ha senso solo da oggi in poi (le ricorrenti possono essere iniziate prima).
  verifica(ogniMesi > 0 || validDate(inizio) && inizio >= oggi, 'Una spesa una tantum da pianificare deve avere una data da oggi in poi.');
  return conValidazione(d, oggi, next => {
    modoPerIlPrimoImpegno(next);
    const fondo = nomeFondoLibero(next, titolo);
    next.ricorrenze.push({ id, tipo: 'spesa', titolo: titolo.trim(), importoCents, categoria, inizio, ogniMesi, fine: null, saltate: [], fondo, pianoDal: oggi, ...(pagaCon ? { pagaCon: copia(pagaCon) } : {}) });
    aggiungiFondoAllElenco(next, fondo);
    if (giaAccantonatoCents > 0) next.movimenti.push({ id: idAccantonato, tipo: 'risparmio', importoCents: giaAccantonatoCents, categoria: fondo, data: oggi, nota: `Già da parte per ${titolo.trim()}`.slice(0, 200) });
  });
}
// Una scadenza esistente diventa un impegno con fondo dedicato.
export function preparaImpegno(d, id, oggi) {
  return conValidazione(d, oggi, next => {
    const r = trovaRicorrenza(next, id);
    verifica(r.tipo === 'spesa' && !r.fondo, 'Solo una scadenza di spesa non ancora preparata può diventare un impegno.');
    modoPerIlPrimoImpegno(next);
    r.fondo = nomeFondoLibero(next, r.titolo);
    r.pianoDal = oggi;
    aggiungiFondoAllElenco(next, r.fondo);
  });
}
// Torna una scadenza normale. Con idPrelievo quanto c'è nel fondo torna nel saldo; senza, resta nel fondo
// (visibile tra i fondi e prelevabile da Registra).
export function togliImpegno(d, id, oggi, idPrelievo = null) {
  return conValidazione(d, oggi, next => {
    const r = trovaRicorrenza(next, id);
    verifica(r.fondo, 'Non è un impegno.');
    const cents = saldoFondo(next.movimenti, r.fondo);
    if (idPrelievo && cents > 0) next.movimenti.push({ id: idPrelievo, tipo: 'prelievo', importoCents: cents, categoria: r.fondo, data: oggi, nota: `Tolto dal piano: ${r.titolo}`.slice(0, 200) });
    delete r.fondo; delete r.pianoDal;
  });
}
// Quanto c'è nel fondo di un impegno (per chiedere all'utente cosa farne prima di toglierlo dal piano).
export function fondoDi(d, id) { const r = trovaRicorrenza(d, id); return r.fondo ? saldoFondo(d.movimenti, r.fondo) : 0; }
// Rimette nel saldo quanto resta nel fondo di un impegno concluso (o tolto dal piano).
export function liberaFondo(d, id, oggi, idMovimento) {
  const r = trovaRicorrenza(d, id);
  verifica(r.fondo, 'Non è un impegno.');
  const cents = saldoFondo(d.movimenti, r.fondo);
  verifica(cents > 0, 'Nel fondo non c’è niente da rimettere nel saldo.');
  return conValidazione(d, oggi, next => {
    next.movimenti.push({ id: idMovimento, tipo: 'prelievo', importoCents: cents, categoria: r.fondo, data: oggi, nota: `Avanzo di ${r.titolo}`.slice(0, 200) });
  });
}
// Accantona in un tocco le quote ancora da versare questo mese (tutte, o solo un impegno).
export function accantonaQuote(d, oggi, prefissoId, soloId = null) {
  const piano = pianoAccantonamenti(d, oggi);
  const voci = piano.impegni.filter(v => v.daVersareCents > 0 && (soloId === null || v.ricorrenza.id === soloId))
    .map(v => ({ id: v.ricorrenza.id, cents: v.daVersareCents, fondo: v.ricorrenza.fondo, titolo: v.ricorrenza.titolo }));
  if (piano.imprevisti?.daVersareCents > 0 && (soloId === null || soloId === ID_IMPREVISTI)) voci.push({ id: ID_IMPREVISTI, cents: piano.imprevisti.daVersareCents, fondo: piano.imprevisti.fondo, titolo: 'fondo imprevisti' });
  verifica(voci.length > 0, 'Niente da accantonare questo mese: sei in linea con il piano.');
  return conValidazione(d, oggi, next => {
    for (const v of voci) next.movimenti.push({ id: `${prefissoId}:${v.id}`.slice(0, 200), tipo: 'risparmio', importoCents: v.cents, categoria: v.fondo, data: oggi, nota: `Quota per ${v.titolo}`.slice(0, 200) });
  });
}
// ---- Spese ricorrenti non pianificate, dai movimenti -----------------------------------
// Spese registrate a mano (almeno SOGLIA_SPESA_GROSSA, non «Non registrato») con la stessa categoria e nota,
// importo simile (±15%) e 11–13 mesi (o 5–7) tra le ultime due, senza altre in mezzo: probabilmente torneranno. Escluse quelle già coperte
// da una scadenza (stesso nome, o stessa categoria e importo simile) e quelle ignorate. Prossima data: l'ultima
// più la cadenza, fino a oggi o dopo.
const SIMILE = 0.15;
function simili(a, b) { return Math.abs(a - b) <= SIMILE * Math.max(a, b); }
export function chiaveSuggerimento(categoria, nota) { return `${categoria}|${nota.trim().toLocaleLowerCase('it')}`.slice(0, 300); }
export function speseRicorrentiNonPianificate(d, oggi) { return ricorrentiDaMovimenti(d, oggi).slice(0, 5); }
function ricorrentiDaMovimenti(d, oggi) {
  const gruppi = new Map();
  for (const m of d.movimenti) {
    if (m.tipo !== 'spesa' || m.serieId !== undefined || m.importoCents < SOGLIA_SPESA_GROSSA || m.categoria === CATEGORIA_DIFFERENZA) continue;
    const chiave = chiaveSuggerimento(m.categoria, m.nota ?? '');
    gruppi.set(chiave, [...(gruppi.get(chiave) ?? []), m]);
  }
  const risultato = [];
  for (const [chiave, elenco] of gruppi) {
    if ((d.ignorati ?? []).includes(chiave)) continue;
    elenco.sort((a, b) => a.data.localeCompare(b.data));
    // Solo le ultime due del gruppo, consecutive: una spesa frequente (es. la spesa alimentare) non sembra annuale.
    if (elenco.length < 2) continue;
    const [precedente, ultimoMov] = elenco.slice(-2);
    const distanza = mesiTra(meseDi(precedente.data), meseDi(ultimoMov.data));
    const cadenza = distanza >= 11 && distanza <= 13 ? 12 : distanza >= 5 && distanza <= 7 ? 6 : 0;
    const trovato = cadenza && simili(precedente.importoCents, ultimoMov.importoCents) ? { ultimo: ultimoMov, ogniMesi: cadenza } : null;
    if (!trovato) continue;
    const { ultimo, ogniMesi } = trovato;
    const titolo = (ultimo.nota?.trim() || ultimo.categoria).slice(0, 100);
    const coperta = d.ricorrenze.some(r => r.tipo === 'spesa' && (stessoNome(r.titolo, titolo) || r.categoria === ultimo.categoria && simili(r.importoCents, ultimo.importoCents) && (r.ogniMesi === ogniMesi || r.ogniMesi === 0 && r.inizio >= oggi)));
    if (coperta) continue;
    let prossima = shiftMonth(ultimo.data, ogniMesi);
    while (prossima < oggi) prossima = shiftMonth(prossima, ogniMesi);
    risultato.push({ chiave, titolo, categoria: ultimo.categoria, importoCents: ultimo.importoCents, ogniMesi, ultima: ultimo.data, prossima });
  }
  return risultato.sort((a, b) => a.prossima.localeCompare(b.prossima) || a.titolo.localeCompare(b.titolo, 'it'));
}
export function ignoraSuggerimento(d, chiave, oggi) {
  verifica(testo(chiave, 300), 'Suggerimento non valido.');
  return conValidazione(d, oggi, next => { if (!(next.ignorati ?? []).includes(chiave)) next.ignorati = [...(next.ignorati ?? []), chiave]; });
}
// ---- Mese non fattibile: cosa rimandare -------------------------------------------------
// Quando le entrate (meno le spese di tutti i giorni) coprono le spese del mese ma non tutte le quote,
// propone cosa rimandare: prima il fondo imprevisti, poi gli impegni con la scadenza più lontana. Mai quelli
// in scadenza questo mese o il prossimo. Si ferma appena basta. null se non serve o se non basta (allora
// resta la scelta «solo spese fisse»).
export function propostaRimando(d, oggi) {
  const f = fabbisognoMese(d, oggi);
  if (f.soloSpese || f.fattibilita.stato !== 'solo-spese') return null;
  const meseOggi = meseDi(oggi), prossimo = spostaMese(meseOggi, 1);
  const candidati = f.accantonamenti.filter(v => v.quotaCents > v.versatoCents && (v.imprevisti || meseDi(v.prossima) > prossimo))
    .sort((a, b) => Number(Boolean(b.imprevisti)) - Number(Boolean(a.imprevisti)) || (b.prossima ?? '').localeCompare(a.prossima ?? ''));
  const manca = -f.fattibilita.scartoCents, scelti = [];
  let risparmio = 0;
  for (const v of candidati) {
    if (risparmio >= manca) break;
    scelti.push(v); risparmio = somma(risparmio, v.quotaCents - v.versatoCents);
  }
  if (risparmio < manca) return null;
  const ids = [...(d.rimandati?.[meseOggi] ?? []), ...scelti.map(v => v.serieId)];
  const dopo = rimandaImpegni(d, oggi, ids);
  const quotaProssimo = (dati, id) => fabbisognoMese(dati, oggi, prossimo).accantonamenti.find(v => v.serieId === id)?.quotaCents ?? 0;
  return { ids, mancaCents: manca, risparmioCents: risparmio, fattibile: fabbisognoMese(dopo, oggi).fattibilita.stato === 'fattibile',
    voci: scelti.map(v => ({ serieId: v.serieId, titolo: v.titolo, oraCents: v.quotaCents - v.versatoCents, primaCents: quotaProssimo(d, v.serieId), dopoCents: quotaProssimo(dopo, v.serieId) })) };
}
// Impegni (o fondo imprevisti) rimandati nel mese corrente: niente quota questo mese, il fondo resta,
// le quote seguenti si ridistribuiscono. ids vuoto: annulla il rimando.
export function rimandaImpegni(d, oggi, ids) {
  const mese = meseDi(oggi);
  return conValidazione(d, oggi, next => {
    for (const id of ids) verifica(id === ID_IMPREVISTI ? next.imprevisti : next.ricorrenze.some(r => r.id === id && r.fondo), 'Si possono rimandare solo impegni del piano o il fondo imprevisti.');
    const rimandati = { ...next.rimandati };
    if (ids.length) rimandati[mese] = [...new Set(ids)]; else delete rimandati[mese];
    if (Object.keys(rimandati).length) next.rimandati = rimandati; else delete next.rimandati;
  });
}
// Scelta del mese corrente: «solo spese fisse» (niente accantonamento, il fondo resta com'è e le quote
// successive aumentano) oppure di nuovo «spese + accantonamento».
export function scegliSoloSpese(d, oggi, attiva) {
  const mese = meseDi(oggi);
  return conValidazione(d, oggi, next => {
    const altri = (next.soloSpese ?? []).filter(m => m !== mese);
    if (attiva) next.soloSpese = [...altri, mese].sort(); else if (altri.length) next.soloSpese = altri; else delete next.soloSpese;
  });
}
// Storico del piano: per ogni mese quanto è entrato nei fondi degli impegni, quanto ne è uscito,
// il saldo dei fondi a fine mese e la scelta fatta.
export function storicoPiano(d, oggi, n = 12) {
  const fondi = new Set([...d.ricorrenze.filter(r => r.fondo).map(r => r.fondo), ...(d.imprevisti ? [d.imprevisti.fondo] : [])]);
  const movimenti = d.movimenti.filter(m => fondi.has(m.categoria) && (m.tipo === 'risparmio' || m.tipo === 'prelievo'));
  if (!fondi.size) return [];
  const meseOggi = meseDi(oggi);
  const primo = [...movimenti.map(m => meseDi(m.data)), ...(d.soloSpese ?? []), ...Object.keys(d.rimandati ?? {}), meseOggi].sort()[0];
  const da = mesiTra(primo, meseOggi) >= n ? spostaMese(meseOggi, 1 - n) : primo;
  let saldo = movimenti.filter(m => meseDi(m.data) < da).reduce((t, m) => somma(t, m.tipo === 'risparmio' ? m.importoCents : -m.importoCents), 0);
  const righe = [];
  for (let mese = da; mese <= meseOggi; mese = spostaMese(mese, 1)) {
    const delMese = movimenti.filter(m => meseDi(m.data) === mese);
    const versatoCents = delMese.filter(m => m.tipo === 'risparmio').reduce((t, m) => somma(t, m.importoCents), 0);
    const prelevatoCents = delMese.filter(m => m.tipo === 'prelievo').reduce((t, m) => somma(t, m.importoCents), 0);
    saldo = somma(saldo, versatoCents - prelevatoCents);
    const scelta = meseSoloSpese(d, mese) ? 'solo-spese' : d.rimandati?.[mese] ? 'in-parte' : versatoCents > 0 ? 'accantonato' : mese === meseOggi ? 'da-fare' : 'nessuno';
    righe.push({ mese, scelta, versatoCents, prelevatoCents, saldoFondiCents: saldo });
  }
  return righe;
}
// Conferma del pagamento di qualsiasi scadenza; per un impegno preleva dal fondo quanto serve (fino al disponibile nel fondo).
export function pagaScadenza(d, id, chiave, oggi, idMovimento) {
  const pagamento = pagamentoDaScadenza(d, id, chiave, oggi, idMovimento);
  const r = trovaRicorrenza(d, id);
  return conValidazione(d, oggi, next => {
    next.movimenti.push(pagamento);
    if (!r.fondo) return;
    const disponibile = saldoFondo(next.movimenti, r.fondo);
    const usa = Math.min(disponibile, pagamento.importoCents);
    if (usa > 0) next.movimenti.push({ id: `${idMovimento}${SUFFISSO_FONDO}`, tipo: 'prelievo', importoCents: usa, categoria: r.fondo, data: pagamento.data, nota: `Usato per ${r.titolo}`.slice(0, 200) });
  });
}

// Scadenza già registrata con lo stesso avviso pagoPA (o stesso IBAN e causale): evita i doppioni da QR.
export function scadenzaConStessoPagamento(d, pagaCon) {
  return d.ricorrenze.find(r => r.pagaCon && r.pagaCon.canale === pagaCon.canale && (pagaCon.canale === 'pagopa'
    ? r.pagaCon.codiceAvviso === pagaCon.codiceAvviso
    : r.pagaCon.iban === pagaCon.iban && (r.pagaCon.causale ?? '') === (pagaCon.causale ?? '') && (pagaCon.causale ?? '') !== '')) ?? null;
}
// Prossima scadenza da pagare (né saltata né già pagata) da oggi in poi.
export function prossimaData(d, r, oggi) {
  const fine = r.fine ?? orizzonteDi(r, oggi, 12);
  const pagate = new Set(d.movimenti.filter(m => m.serieId === r.id).map(m => m.chiave));
  return dateRicorrenza(r, oggi, fine).find(k => !r.saltate.includes(k) && !pagate.has(k)) ?? null;
}

// ---- Report del mese (solo movimenti registrati) ----------------------------
export function movimentiDelMese(movimenti, mese, categoria = null) {
  return movimenti
    .filter(m => meseDi(m.data) === mese && (categoria === null || m.categoria === categoria))
    .sort((a, b) => b.data.localeCompare(a.data) || b.id.localeCompare(a.id));
}
// Saldo del mese = entrate + prelievi − spese − accantonamenti: la variazione del saldo disponibile.
export function riepilogoMese(movimenti, mese) {
  let entrateCents = 0, speseCents = 0, versatiCents = 0, prelieviCents = 0;
  const perCategoria = new Map();
  for (const m of movimenti) {
    if (meseDi(m.data) !== mese) continue;
    if (m.tipo === 'entrata') entrateCents = somma(entrateCents, m.importoCents);
    else if (m.tipo === 'risparmio') versatiCents = somma(versatiCents, m.importoCents);
    else if (m.tipo === 'prelievo') prelieviCents = somma(prelieviCents, m.importoCents);
    else {
      speseCents = somma(speseCents, m.importoCents);
      perCategoria.set(m.categoria, somma(perCategoria.get(m.categoria) ?? 0, m.importoCents));
    }
  }
  return {
    mese, entrateCents, speseCents, versatiCents, prelieviCents,
    saldoCents: entrateCents + prelieviCents - speseCents - versatiCents,
    quotaRisparmio: entrateCents > 0 ? (entrateCents - speseCents) / entrateCents : null,
    categorie: [...perCategoria].map(([categoria, cents]) => ({ categoria, cents }))
      .sort((a, b) => b.cents - a.cents || a.categoria.localeCompare(b.categoria, 'it')),
  };
}
export function andamentoMesi(movimenti, meseFinale, quanti = 6) {
  return Array.from({ length: quanti }, (_, i) => {
    const r = riepilogoMese(movimenti, spostaMese(meseFinale, i - quanti + 1));
    return { mese: r.mese, speseCents: r.speseCents, saldoCents: r.saldoCents };
  });
}
