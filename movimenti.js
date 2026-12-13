// Modello puro: conto, movimenti, ricorrenze e fondi. Importi interi in centesimi, date civili ISO.
// Nessun accesso al browser. Le occorrenze delle ricorrenze sono generate dal motore collaudato di planning.js.
// I nomi interni non devono coincidere con quelli di planning.js: il bundle concatena i due moduli.
import { validDate, shiftMonth, migrate, occurrences, validateSeries } from './planning.js';
import { pagaConValido } from './pagamenti.js';

export const SCHEMA_MOVIMENTI = 5;
// risparmio = versamento in un fondo di accantonamento; prelievo = ritorno dal fondo al saldo.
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
export function dateRicorrenza(r, da, a) {
  if (a < da || a < r.inizio) return [];
  return occurrences([serieDi(r)], a, da).map(o => o.key).filter(k => k >= da && k <= a);
}
export function importoOccorrenza(r, chiave) { return r.importi?.[chiave] ?? r.importoCents; }
export function etichettaCadenza(mesi) {
  return CADENZE.find(([n]) => n === mesi)?.[1] ?? `Ogni ${mesi} mesi`;
}
export function validaRicorrenza(r) {
  verifica(oggetto(r) && Object.keys(r).every(k => ['id', 'tipo', 'titolo', 'importoCents', 'categoria', 'inizio', 'ogniMesi', 'fine', 'saltate', 'importi', 'regolaMensile', 'mesiEsclusi', 'fondo', 'pianoDal', 'pagaCon'].includes(k)), 'Scadenza non valida.');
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
  verifica(oggetto(c) && Object.keys(c).length === 5 && ['saldoCents', 'data', 'sogliaCents', 'inclusi', 'verificato'].every(k => Object.hasOwn(c, k)), 'Saldo del conto non valido.');
  verifica(centsConSegno(c.saldoCents), 'Saldo non valido o oltre il limite.');
  verifica(validDate(c.data) && c.data <= oggi, 'Data del saldo non valida: non può essere futura.');
  verifica(Number.isSafeInteger(c.sogliaCents) && c.sogliaCents >= 0 && c.sogliaCents <= LIMITE_CENTS, 'Soglia minima non valida.');
  verifica(Array.isArray(c.inclusi) && c.inclusi.every(id => testo(id, 200)) && new Set(c.inclusi).size === c.inclusi.length, 'Elenco movimenti inclusi nel saldo non valido.');
  verifica(validDate(c.verificato) && c.verificato >= c.data && c.verificato <= oggi, 'Data dell’ultimo controllo con la banca non valida.');
}
export function validaDati(d, oggi) {
  verifica(oggetto(d) && d.schemaVersion === SCHEMA_MOVIMENTI, 'Versione dati non supportata.');
  verifica(Object.keys(d).every(k => ['schemaVersion', 'profilo', 'categorie', 'conto', 'movimenti', 'ricorrenze', 'archivioV3', 'soloSpese', 'esempio'].includes(k)), 'Campo dati non supportato.');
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
      movimenti: grezzo.movimenti, ricorrenze: grezzo.ricorrenze, archivioV3: grezzo.archivioV3 ?? null, ...(grezzo.soloSpese === undefined ? {} : { soloSpese: grezzo.soloSpese }), ...(grezzo.esempio === undefined ? {} : { esempio: grezzo.esempio }) });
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
export function riepilogoArchivio(archivio) {
  if (!archivio) return null;
  return { scadenze: archivio.deadlines.length, entratePreviste: archivio.planner.incomes.length };
}

// ---- Operazioni: restituiscono sempre una copia nuova e validata ------------
function conValidazione(d, oggi, cambia) {
  const next = copia(d);
  cambia(next);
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
export function aggiungiRicorrenza(d, r, oggi) { return conValidazione(d, oggi, next => { next.ricorrenze.push(copia(r)); }); }
// Si modificano nome, importo, categoria e fine; per cambiare date o cadenza si termina e se ne crea una nuova.
export function modificaRicorrenza(d, id, campi, oggi) {
  verifica(Object.keys(campi).every(k => ['titolo', 'importoCents', 'categoria', 'fine', 'inizio', 'pagaCon'].includes(k)), 'Modifica scadenza non supportata.');
  return conValidazione(d, oggi, next => {
    const r = trovaRicorrenza(next, id);
    // Spostare la data è possibile solo se nessuna scadenza è stata già pagata o saltata (le chiavi dipendono dalla data).
    if (campi.inizio !== undefined && campi.inizio !== r.inizio) {
      verifica(!next.movimenti.some(m => m.serieId === id) && r.saltate.length === 0, 'Questa scadenza ha già pagamenti o date saltate: per cambiarle data terminala e creane una nuova.');
      verifica(validDate(campi.inizio) && campi.inizio >= oggi, 'La nuova data deve essere da oggi in poi.');
      if (r.fine !== null && r.fine < campi.inizio) r.fine = null;
    }
    const { pagaCon, ...altri } = campi;
    Object.assign(r, copia(altri));
    if (pagaCon === null) delete r.pagaCon; else if (pagaCon !== undefined) r.pagaCon = copia(pagaCon);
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
export function impostaConto(d, { saldoCents, data, sogliaCents }, oggi) {
  return conValidazione(d, oggi, next => {
    next.conto = { saldoCents, data, sogliaCents, inclusi: next.movimenti.filter(m => m.data === data).map(m => m.id), verificato: data };
  });
}
// Confronto con il saldo che si vede in banca (meglio il "disponibile").
// differenzaCents > 0: in banca c'è di più; < 0: in banca c'è di meno (di solito spese non registrate).
export const CATEGORIA_DIFFERENZA = 'Non registrato';
export function confrontaConBanca(d, bancaCents, oggi) {
  verifica(d.conto, 'Imposta prima il saldo del conto.');
  verifica(centsConSegno(bancaCents), 'Saldo della banca non valido.');
  const appCents = saldoAttuale(d);
  return { appCents, bancaCents, differenzaCents: bancaCents - appCents, daConfermare: scadenzeAperte(d, oggi, oggi) };
}
// modo: 'conferma' (coincide), 'differenza' (registra un movimento "Non registrato" pari alla differenza),
// 'saldo' (riparte dal saldo della banca, senza movimento). In tutti i casi aggiorna la data del controllo.
export function allineaConBanca(d, bancaCents, modo, oggi, idMovimento) {
  const { differenzaCents } = confrontaConBanca(d, bancaCents, oggi);
  if (modo === 'saldo') return impostaConto(d, { saldoCents: bancaCents, data: oggi, sogliaCents: d.conto.sogliaCents }, oggi);
  verifica(modo === 'conferma' ? differenzaCents === 0 : modo === 'differenza' && differenzaCents !== 0, 'Allineamento non valido.');
  return conValidazione(d, oggi, next => {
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
// Scadenze da confermare: dal giorno successivo al saldo (o da oggi, senza saldo) fino a fine.
// Le date precedenti al saldo sono già comprese nel saldo inserito.
export function scadenzeAperte(d, oggi, fine) {
  const da = d.conto ? giornoDopo(d.conto.data) : oggi;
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
  for (const r of d.ricorrenze.filter(x => x.fondo)) {
    for (const e of simulaImpegno(d, r, oggi, fine).eventi) {
      eventi.push(e);
      if (e.quota) quoteCents = somma(quoteCents, -e.cents);
    }
  }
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
function aperteDi(d, r, oggi, fine) {
  const da = d.conto ? giornoDopo(d.conto.data) : oggi;
  const pagate = new Set(d.movimenti.filter(m => m.serieId === r.id).map(m => m.chiave));
  return dateRicorrenza(r, da < oggi ? da : oggi, fine).filter(k => !r.saltate.includes(k) && !pagate.has(k));
}
// Simulazione per cicli: per ogni scadenza la quota è (importo − fondo a inizio ciclo) / mesi rimasti,
// arrotondata al centesimo per eccesso. Il mese della scadenza conta come mese di quota (es. 180 € da
// gennaio a settembre = 9 quote da 20 €). Il mese corrente tiene conto di quanto già versato.
// Se nel mese corrente si è scelto «solo spese fisse», da questo mese non si accantona altro:
// il fondo resta e le quote si ridistribuiscono sui mesi successivi.
// Le quote dei mesi successivi sono previste il giorno 1 del mese.
export function simulaImpegno(d, r, oggi, fine) {
  const eventi = [], cicli = [];
  const meseOggi = meseDi(oggi);
  let fondo = saldoFondo(d.movimenti, r.fondo);
  const versatoOra = versatoNelMese(d.movimenti, r.fondo, meseOggi);
  // Si riparte dal mese prossimo se questo mese è «solo spese fisse» o se l'impegno è già stato pagato
  // questo mese (non si ricomincia ad accantonare nello stesso mese in cui si è pagata la spesa grossa).
  const salta = meseSoloSpese(d, meseOggi) || d.movimenti.some(m => m.serieId === r.id && meseDi(m.chiave) === meseOggi);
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
      const data = corrente ? oggi : `${spostaMese(mese, i)}-01`;
      if (data > fine || data > chiave && !corrente) break;
      const versa = Math.min(corrente ? Math.max(0, quota - versatoOra) : quota, mancano);
      if (corrente) ciclo.daVersareOraCents = versa;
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
  const soloSpese = meseSoloSpese(d, meseOggi);
  for (const r of d.ricorrenze.filter(x => x.fondo)) {
    const { cicli } = simulaImpegno(d, r, oggi, orizzonteDi(r, oggi));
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
    const inizioCiclo = ciclo ? meseInizioCiclo(d, r, ciclo.chiave) : null;
    if (inizioCiclo && ciclo.chiave >= oggi) {
      const totali = mesiTra(inizioCiclo, meseDi(ciclo.chiave)) + 1, passati = Math.min(totali, Math.max(0, mesiTra(inizioCiclo, meseOggi)));
      voce.attesoCents = Math.floor(voce.importoCents * passati / totali);
      voce.ritardoCents = Math.max(0, voce.attesoCents - fondoCents);
    } else if (ciclo && ciclo.chiave < oggi) {
      voce.attesoCents = voce.importoCents; voce.ritardoCents = voce.mancanoCents;
    } else { voce.attesoCents = null; voce.ritardoCents = null; }
    // Impegno concluso (una tantum pagata) con denaro rimasto nel fondo: da restituire al saldo.
    voce.avanzoCents = ciclo ? 0 : fondoCents;
    voce.stato = !ciclo ? 'concluso' : voce.mancanoCents === 0 ? 'coperto' : ciclo.chiave < oggi || mesiTra(meseOggi, meseDi(ciclo.chiave)) <= 1 ? 'urgente'
      : soloSpese ? 'rimandato' : voce.daVersareCents === 0 ? 'in-linea' : 'da-versare';
    impegni.push(voce);
    if (ciclo) {
      quotaMeseCents = somma(quotaMeseCents, voce.quotaMeseCents);
      versatoMeseCents = somma(versatoMeseCents, Math.min(versato, voce.quotaMeseCents));
      daVersareCents = somma(daVersareCents, voce.daVersareCents);
    }
    if (r.ogniMesi > 0 && (r.fine === null || r.fine >= oggi)) regimeCents = somma(regimeCents, Math.ceil(r.importoCents / r.ogniMesi));
  }
  impegni.sort((a, b) => (a.prossima ?? '9999').localeCompare(b.prossima ?? '9999'));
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
  return { impegni, quotaMeseCents, versatoMeseCents, daVersareCents, regimeCents, margineCents, mesiPesanti, candidati, soloSpese };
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
  //    dei mesi precedenti (dopo il saldo inserito), che vanno pagate adesso.
  const da = corrente && d.conto && giornoDopo(d.conto.data) < inizio ? giornoDopo(d.conto.data) : inizio;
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
  for (const r of d.ricorrenze.filter(x => x.fondo)) {
    // Orizzonte lungo: la scadenza che la quota del mese prepara può cadere molto dopo il mese scelto.
    const { eventi, cicli } = simulaImpegno(d, r, oggi, orizzonteDi(r, fine));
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
  const speseCents = spese.reduce((t, v) => somma(t, v.importoCents), 0);
  const spesePagateCents = spese.filter(v => v.pagata).reduce((t, v) => somma(t, v.importoCents), 0);
  const accantonamentoCents = accantonamenti.reduce((t, v) => somma(t, v.quotaCents), 0);
  const accantonatoCents = accantonamenti.reduce((t, v) => somma(t, v.versatoCents), 0);
  const totaleCents = somma(speseCents, accantonamentoCents);
  // 3. Fattibilità: entrate ricorrenti previste nel mese (incassate o no) contro il totale da versare.
  const conEntrate = d.ricorrenze.some(r => r.tipo === 'entrata');
  let entrateCents = 0;
  for (const r of d.ricorrenze.filter(x => x.tipo === 'entrata')) {
    for (const chiave of dateRicorrenza(r, inizio, fine)) {
      if (r.saltate.includes(chiave)) continue;
      entrateCents = somma(entrateCents, pagamenti.get(`${r.id}@${chiave}`)?.importoCents ?? importoOccorrenza(r, chiave));
    }
  }
  const fattibilita = !conEntrate
    ? { stato: 'senza-entrate', entrateCents: null, scartoCents: null }
    : { stato: entrateCents >= totaleCents ? 'fattibile' : entrateCents >= speseCents ? 'solo-spese' : 'non-fattibile', entrateCents, scartoCents: entrateCents - totaleCents };
  return {
    mese, corrente, soloSpese: corrente && meseSoloSpese(d, mese), spese, accantonamenti, speseCents, spesePagateCents, accantonamentoCents, accantonatoCents, totaleCents,
    restaCents: Math.max(0, totaleCents - spesePagateCents - accantonatoCents), fattibilita,
  };
}
function nomeFondoLibero(d, titolo) {
  const base = titolo.trim().slice(0, 34);
  const usati = new Set([...d.ricorrenze.filter(r => r.fondo).map(r => r.fondo), ...d.categorie.risparmio].map(n => n.toLocaleLowerCase('it')));
  if (!d.ricorrenze.some(r => r.fondo && stessoNome(r.fondo, base))) return base;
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
  const voci = piano.impegni.filter(v => v.daVersareCents > 0 && (soloId === null || v.ricorrenza.id === soloId));
  verifica(voci.length > 0, 'Niente da accantonare questo mese: sei in linea con il piano.');
  return conValidazione(d, oggi, next => {
    for (const v of voci) next.movimenti.push({ id: `${prefissoId}:${v.ricorrenza.id}`.slice(0, 200), tipo: 'risparmio', importoCents: v.daVersareCents, categoria: v.ricorrenza.fondo, data: oggi, nota: `Quota per ${v.ricorrenza.titolo}`.slice(0, 200) });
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
  const fondi = new Set(d.ricorrenze.filter(r => r.fondo).map(r => r.fondo));
  const movimenti = d.movimenti.filter(m => fondi.has(m.categoria) && (m.tipo === 'risparmio' || m.tipo === 'prelievo'));
  if (!fondi.size) return [];
  const meseOggi = meseDi(oggi);
  const primo = [...movimenti.map(m => meseDi(m.data)), ...(d.soloSpese ?? []), meseOggi].sort()[0];
  const da = mesiTra(primo, meseOggi) >= n ? spostaMese(meseOggi, 1 - n) : primo;
  let saldo = movimenti.filter(m => meseDi(m.data) < da).reduce((t, m) => somma(t, m.tipo === 'risparmio' ? m.importoCents : -m.importoCents), 0);
  const righe = [];
  for (let mese = da; mese <= meseOggi; mese = spostaMese(mese, 1)) {
    const delMese = movimenti.filter(m => meseDi(m.data) === mese);
    const versatoCents = delMese.filter(m => m.tipo === 'risparmio').reduce((t, m) => somma(t, m.importoCents), 0);
    const prelevatoCents = delMese.filter(m => m.tipo === 'prelievo').reduce((t, m) => somma(t, m.importoCents), 0);
    saldo = somma(saldo, versatoCents - prelevatoCents);
    const scelta = meseSoloSpese(d, mese) ? 'solo-spese' : versatoCents > 0 ? 'accantonato' : mese === meseOggi ? 'da-fare' : 'nessuno';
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
