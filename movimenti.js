// Modello puro: conto, movimenti, ricorrenze e fondi. Importi interi in centesimi, date civili ISO.
// Nessun accesso al browser. Le occorrenze delle ricorrenze sono generate dal motore collaudato di planning.js.
// I nomi interni non devono coincidere con quelli di planning.js: il bundle concatena i due moduli.
import { validDate, shiftMonth, migrate, occurrences, validateSeries } from './planning.js';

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
  verifica(oggetto(r) && Object.keys(r).every(k => ['id', 'tipo', 'titolo', 'importoCents', 'categoria', 'inizio', 'ogniMesi', 'fine', 'saltate', 'importi', 'regolaMensile', 'mesiEsclusi'].includes(k)), 'Scadenza non valida.');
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
  verifica(Object.keys(d).every(k => ['schemaVersion', 'profilo', 'categorie', 'conto', 'movimenti', 'ricorrenze', 'archivioV3'].includes(k)), 'Campo dati non supportato.');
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
      movimenti: grezzo.movimenti, ricorrenze: grezzo.ricorrenze, archivioV3: grezzo.archivioV3 ?? null });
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
  });
}
export function eliminaMovimento(d, id, oggi) {
  return conValidazione(d, oggi, next => {
    const i = next.movimenti.findIndex(x => x.id === id);
    verifica(i >= 0, 'Movimento non trovato.');
    next.movimenti.splice(i, 1);
    if (next.conto) next.conto.inclusi = next.conto.inclusi.filter(x => x !== id);
  });
}
export function aggiungiRicorrenza(d, r, oggi) { return conValidazione(d, oggi, next => { next.ricorrenze.push(copia(r)); }); }
// Si modificano nome, importo, categoria e fine; per cambiare date o cadenza si termina e se ne crea una nuova.
export function modificaRicorrenza(d, id, campi, oggi) {
  verifica(Object.keys(campi).every(k => ['titolo', 'importoCents', 'categoria', 'fine'].includes(k)), 'Modifica scadenza non supportata.');
  return conValidazione(d, oggi, next => { Object.assign(trovaRicorrenza(next, id), copia(campi)); });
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
  verifica(PERIODI.includes(mesi), 'Periodo non valido.');
  const fine = shiftMonth(oggi, mesi);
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
  const eventi = scadenze.map(s => ({ data: s.scaduta ? oggi : s.data, cents: s.tipo === 'spesa' ? -s.importoCents : s.importoCents }))
    .sort((a, b) => a.data.localeCompare(b.data) || a.cents - b.cents);
  const soglia = d.conto.sogliaCents;
  let corrente = saldo, minimoCents = saldo, minimoData = oggi, sottoSogliaData = saldo < soglia ? oggi : null;
  for (const e of eventi) {
    corrente = somma(corrente, e.cents);
    if (corrente < minimoCents) { minimoCents = corrente; minimoData = e.data; }
    if (sottoSogliaData === null && corrente < soglia) sottoSogliaData = e.data;
  }
  return { ...base, saldoFineCents: corrente, minimoCents, minimoData, sogliaCents: soglia, sottoSogliaData, accantonabileCents: Math.max(0, minimoCents - soglia) };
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
// Prossima scadenza da pagare (né saltata né già pagata) da oggi in poi.
export function prossimaData(d, r, oggi) {
  const fine = r.fine ?? shiftMonth(oggi, Math.max(12, r.ogniMesi * 2));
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
