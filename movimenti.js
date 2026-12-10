// Modello puro dei movimenti: importi interi in centesimi, date civili ISO, nessun accesso al browser.
// I nomi interni non devono coincidere con quelli di planning.js: il bundle concatena i due moduli.
import { validDate, shiftMonth, migrate } from './planning.js';

export const SCHEMA_MOVIMENTI = 4;
export const TIPI = ['spesa', 'risparmio', 'entrata'];
export const ETICHETTE_TIPO = { spesa: 'Spesa', risparmio: 'Risparmio', entrata: 'Entrata' };
export const CATEGORIE_PREDEFINITE = Object.freeze({
  spesa: ['Casa', 'Spesa alimentare', 'Trasporti', 'Salute', 'Svago', 'Altro'],
  risparmio: ['Fondo', 'Investimenti'],
  entrata: ['Stipendio', 'Altro'],
});
const LIMITE_CENTS = 1000000000000;
const MAX_MOVIMENTI = 100000;
const MAX_CATEGORIE = 50;
// Categorie del vecchio Scadenzario (chiavi v1–v3) verso le etichette nuove.
const CATEGORIE_V3 = {
  auto: 'Trasporti', casa: 'Casa', fisco: 'Fisco', documenti: 'Documenti', salute: 'Salute', famiglia: 'Famiglia',
  banca: 'Banca e rate', assicurazioni: 'Assicurazioni', abbonamenti: 'Abbonamenti', lavoro: 'Lavoro', altro: 'Altro',
};

function verifica(ok, messaggio) { if (!ok) throw new Error(messaggio); }
function centsValidi(n) { return Number.isSafeInteger(n) && n > 0 && n <= LIMITE_CENTS; }
function oggetto(v) { return v !== null && typeof v === 'object' && !Array.isArray(v); }
function testo(v, max) { return typeof v === 'string' && v.trim().length > 0 && v.length <= max; }
function copia(v) { return JSON.parse(JSON.stringify(v)); }

export function categorieIniziali() { return copia(CATEGORIE_PREDEFINITE); }
export function datiVuoti() {
  return { schemaVersion: SCHEMA_MOVIMENTI, profilo: null, categorie: categorieIniziali(), movimenti: [], archivioV3: null };
}

export function validaMovimento(m) {
  verifica(oggetto(m) && Object.keys(m).every(k => ['id', 'tipo', 'importoCents', 'categoria', 'data', 'nota'].includes(k)), 'Movimento non valido.');
  verifica(testo(m.id, 200), 'Movimento senza identificativo.');
  verifica(TIPI.includes(m.tipo), 'Tipo di movimento non valido.');
  verifica(centsValidi(m.importoCents), 'Importo non valido: deve essere maggiore di zero e sotto il limite.');
  verifica(testo(m.categoria, 40), 'Categoria non valida (massimo 40 caratteri).');
  verifica(validDate(m.data), 'Data non valida.');
  verifica(m.nota === undefined || typeof m.nota === 'string' && m.nota.length <= 200, 'Nota troppo lunga (massimo 200 caratteri).');
}

export function validaCategorie(c) {
  verifica(oggetto(c) && Object.keys(c).length === TIPI.length && TIPI.every(t => Array.isArray(c[t])), 'Categorie non valide.');
  for (const tipo of TIPI) {
    const nomi = c[tipo];
    verifica(nomi.length >= 1 && nomi.length <= MAX_CATEGORIE && nomi.every(n => testo(n, 40)), `Categorie ${tipo}: da 1 a ${MAX_CATEGORIE} nomi, massimo 40 caratteri.`);
    verifica(new Set(nomi.map(n => n.toLocaleLowerCase('it'))).size === nomi.length, `Categorie ${tipo} duplicate.`);
  }
}

export function validaDati(d, oggi) {
  verifica(oggetto(d) && d.schemaVersion === SCHEMA_MOVIMENTI, 'Versione dati non supportata.');
  verifica(Object.keys(d).every(k => ['schemaVersion', 'profilo', 'categorie', 'movimenti', 'archivioV3'].includes(k)), 'Campo dati non supportato.');
  verifica(d.profilo === null || oggetto(d.profilo) && Object.keys(d.profilo).length === 1 && testo(d.profilo.nome, 60), 'Profilo non valido.');
  validaCategorie(d.categorie);
  verifica(Array.isArray(d.movimenti) && d.movimenti.length <= MAX_MOVIMENTI, 'Elenco movimenti non valido.');
  const ids = new Set();
  for (const m of d.movimenti) {
    validaMovimento(m);
    verifica(!ids.has(m.id), `Movimento duplicato: ${m.id}`);
    ids.add(m.id);
  }
  // L'archivio del vecchio formato resta verificato con il motore originale.
  if (d.archivioV3 !== null) {
    verifica(oggetto(d.archivioV3), 'Archivio precedente non valido.');
    migrate(d.archivioV3, oggi);
  }
}

// Solo i pagamenti e gli incassi effettivi diventano movimenti: previsioni, ricorrenze future,
// completamenti senza importo, saldo e riserva restano intatti in archivioV3.
function movimentiDaV3(v3) {
  const risultato = [];
  const daSerie = (serie, tipo) => {
    for (const s of serie) {
      for (const [chiave, o] of Object.entries(s.overrides)) {
        if (!o.actual) continue;
        const istantanea = s.snapshots?.[chiave] ?? {};
        const titolo = String(o.title ?? istantanea.title ?? istantanea.name ?? s.title ?? s.name ?? '').trim();
        const chiaveCategoria = o.category ?? istantanea.category ?? s.category;
        const m = {
          id: `v3:${tipo === 'entrata' ? 'in:' : ''}${s.id}@${chiave}`.slice(0, 200),
          tipo,
          importoCents: o.actual.amountCents,
          categoria: tipo === 'entrata' ? 'Altro' : CATEGORIE_V3[chiaveCategoria] ?? 'Altro',
          data: o.actual.date,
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

// Accetta dati locali o backup v1, v2, v3 e v4; non modifica l'input.
export function migraDati(grezzo, oggi) {
  verifica(oggetto(grezzo), 'Dati non leggibili.');
  if (grezzo.schemaVersion === SCHEMA_MOVIMENTI) {
    const d = copia({ schemaVersion: SCHEMA_MOVIMENTI, profilo: grezzo.profilo ?? null, categorie: grezzo.categorie, movimenti: grezzo.movimenti, archivioV3: grezzo.archivioV3 ?? null });
    validaDati(d, oggi);
    return d;
  }
  verifica([1, 2, 3].includes(grezzo.schemaVersion), 'Versione dati non supportata.');
  const v3 = migrate(grezzo, oggi);
  const archivio = { schemaVersion: v3.schemaVersion, profile: v3.profile ?? null, deadlines: v3.deadlines, planner: v3.planner,
    migrationNotice: v3.migrationNotice ?? '', notificationsEnabled: v3.notificationsEnabled === true,
    notifiedKeys: Array.isArray(v3.notifiedKeys) ? v3.notifiedKeys.filter(k => typeof k === 'string').slice(-500) : [] };
  const d = datiVuoti();
  const nome = typeof v3.profile?.name === 'string' ? v3.profile.name.trim().slice(0, 60) : '';
  d.profilo = nome ? { nome } : null;
  d.movimenti = movimentiDaV3(v3);
  for (const m of d.movimenti) {
    const elenco = d.categorie[m.tipo];
    if (!elenco.some(n => n.toLocaleLowerCase('it') === m.categoria.toLocaleLowerCase('it')) && elenco.length < MAX_CATEGORIE) elenco.push(m.categoria);
  }
  d.archivioV3 = archivio;
  validaDati(d, oggi);
  return d;
}

export function riepilogoArchivio(archivio) {
  if (!archivio) return null;
  return { scadenze: archivio.deadlines.length, entratePreviste: archivio.planner.incomes.length };
}

// Operazioni: restituiscono sempre una copia nuova e validata.
export function aggiungiMovimento(d, m, oggi) {
  const next = copia(d);
  next.movimenti.push(copia(m));
  validaDati(next, oggi);
  return next;
}
export function modificaMovimento(d, m, oggi) {
  const next = copia(d);
  const i = next.movimenti.findIndex(x => x.id === m.id);
  verifica(i >= 0, 'Movimento non trovato: forse è stato eliminato.');
  next.movimenti[i] = copia(m);
  validaDati(next, oggi);
  return next;
}
export function eliminaMovimento(d, id, oggi) {
  const next = copia(d);
  const i = next.movimenti.findIndex(x => x.id === id);
  verifica(i >= 0, 'Movimento non trovato.');
  next.movimenti.splice(i, 1);
  validaDati(next, oggi);
  return next;
}
export function aggiungiCategoria(d, tipo, nome, oggi) {
  verifica(TIPI.includes(tipo), 'Tipo non valido.');
  const pulito = String(nome ?? '').trim().replace(/\s+/g, ' ');
  verifica(testo(pulito, 40), 'Nome categoria: da 1 a 40 caratteri.');
  verifica(!d.categorie[tipo].some(n => n.toLocaleLowerCase('it') === pulito.toLocaleLowerCase('it')), 'Categoria già presente.');
  const next = copia(d);
  next.categorie[tipo].push(pulito);
  validaDati(next, oggi);
  return next;
}
// I movimenti già registrati mantengono la loro categoria anche se viene tolta dall'elenco.
export function rimuoviCategoria(d, tipo, nome, oggi) {
  verifica(TIPI.includes(tipo) && d.categorie[tipo].includes(nome), 'Categoria non trovata.');
  verifica(d.categorie[tipo].length > 1, 'Serve almeno una categoria.');
  const next = copia(d);
  next.categorie[tipo] = next.categorie[tipo].filter(n => n !== nome);
  validaDati(next, oggi);
  return next;
}
export function impostaProfilo(d, nome, oggi) {
  const pulito = String(nome ?? '').trim();
  verifica(pulito.length <= 60, 'Nome profilo: massimo 60 caratteri.');
  const next = copia(d);
  next.profilo = pulito ? { nome: pulito } : null;
  validaDati(next, oggi);
  return next;
}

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
export function importoPerCampo(cents) {
  return `${Math.floor(cents / 100)},${String(cents % 100).padStart(2, '0')}`;
}
const formatoEuro = new Intl.NumberFormat('it-IT', { style: 'currency', currency: 'EUR' });
export function euro(cents) { return formatoEuro.format(cents / 100); }

// Mesi come "AAAA-MM".
export function meseDi(data) { return data.slice(0, 7); }
export function spostaMese(mese, delta) { return shiftMonth(`${mese}-01`, delta).slice(0, 7); }
const formatoMese = new Intl.DateTimeFormat('it-IT', { month: 'long', year: 'numeric', timeZone: 'UTC' });
const formatoMeseBreve = new Intl.DateTimeFormat('it-IT', { month: 'short', timeZone: 'UTC' });
const dataUtc = mese => new Date(Date.UTC(Number(mese.slice(0, 4)), Number(mese.slice(5, 7)) - 1, 1));
export function nomeMese(mese) { const t = formatoMese.format(dataUtc(mese)); return t.charAt(0).toUpperCase() + t.slice(1); }
export function nomeMeseBreve(mese) { return formatoMeseBreve.format(dataUtc(mese)).replace('.', ''); }

function somma(a, b) {
  const s = a + b;
  verifica(Number.isSafeInteger(s), 'Totale oltre la precisione disponibile.');
  return s;
}
export function movimentiDelMese(movimenti, mese, categoria = null) {
  return movimenti
    .filter(m => meseDi(m.data) === mese && (categoria === null || m.categoria === categoria))
    .sort((a, b) => b.data.localeCompare(a.data) || b.id.localeCompare(a.id));
}
// Risparmio = entrate − spese: comprende i versamenti (risparmio "versato") e ciò che resta "libero".
export function riepilogoMese(movimenti, mese) {
  let entrateCents = 0, speseCents = 0, versatiCents = 0;
  const perCategoria = new Map();
  for (const m of movimenti) {
    if (meseDi(m.data) !== mese) continue;
    if (m.tipo === 'entrata') entrateCents = somma(entrateCents, m.importoCents);
    else if (m.tipo === 'risparmio') versatiCents = somma(versatiCents, m.importoCents);
    else {
      speseCents = somma(speseCents, m.importoCents);
      perCategoria.set(m.categoria, somma(perCategoria.get(m.categoria) ?? 0, m.importoCents));
    }
  }
  const risparmioCents = entrateCents - speseCents;
  return {
    mese, entrateCents, speseCents, versatiCents, risparmioCents,
    liberoCents: risparmioCents - versatiCents,
    tassoRisparmio: entrateCents > 0 ? risparmioCents / entrateCents : null,
    categorie: [...perCategoria].map(([categoria, cents]) => ({ categoria, cents }))
      .sort((a, b) => b.cents - a.cents || a.categoria.localeCompare(b.categoria, 'it')),
  };
}
export function andamentoMesi(movimenti, meseFinale, quanti = 6) {
  return Array.from({ length: quanti }, (_, i) => {
    const r = riepilogoMese(movimenti, spostaMese(meseFinale, i - quanti + 1));
    return { mese: r.mese, speseCents: r.speseCents, risparmioCents: r.risparmioCents };
  });
}
