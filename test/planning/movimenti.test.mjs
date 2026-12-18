// Modello v5: conto, movimenti, scadenze ricorrenti e fondi.
// Cambio intenzionale rispetto alla v4: le scadenze, le entrate previste, il saldo e la riserva del vecchio
// archivio tornano attivi (ricorrenze e conto) invece di restare solo nel backup.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { migrate, occurrences } from '../../planning.js';
import { datiEsempio } from '../../esempio.js';
import {
  SCHEMA_MOVIMENTI, datiVuoti, migraDati, validaDati, aggiungiMovimento, modificaMovimento, eliminaMovimento,
  aggiungiCategoria, rimuoviCategoria, impostaProfilo, leggiImporto, leggiImportoConSegno, importoPerCampo, riepilogoMese, andamentoMesi,
  movimentiDelMese, spostaMese, nomeMese, riepilogoArchivio, aggiungiRicorrenza, modificaRicorrenza, terminaRicorrenza, eliminaRicorrenza,
  saltaScadenza, ripristinaScadenza, pagamentoDaScadenza, impostaConto, saldoAttuale, fondi, scadenzeAperte, quadro, costoMensile,
  prossimaData, dateRicorrenza, confrontaConBanca, allineaConBanca, giorniTra, CATEGORIA_DIFFERENZA,
  aggiungiImpegno, preparaImpegno, togliImpegno, accantonaQuote, pagaScadenza, pianoAccantonamenti, simulaImpegno, mesiTra, fabbisognoMese, MESI_FABBISOGNO, scegliSoloSpese, meseSoloSpese, storicoPiano, liberaFondo, fondoDi, speseCorrentiMedie, impostaQuoteCostanti, simulaCostante, importoOccorrenza, propostaNuovoImporto, usaImportoPagato, impostaImportoScadenza, prossimeScadenze, calendarioQuote, suggerimentoImprevisti, impostaImprevisti, togliImprevisti, simulaImprevisti, propostaRimando, rimandaImpegni, speseRicorrentiNonPianificate, ignoraSuggerimento, chiaveSuggerimento,
  inizioAperte, riepilogoRisparmi, impostaFondiSulConto, saldoInBanca, totaleFondi, scadenzeNelSaldo, chiudiScadenzeNelSaldo, idNelSaldo, CAMPI_FACOLTATIVI, ripristinaEliminato, impostaPromemoria, serieDi, ultimaDataNeiDati,
} from '../../movimenti.js';

const oggi = '2026-11-18';
const backupV3 = JSON.parse(await readFile(new URL('./fixtures/backup-v3.json', import.meta.url), 'utf8'));
const mov = (extra = {}) => ({ id: 'a', tipo: 'spesa', importoCents: 1250, categoria: 'Casa', data: '2026-11-10', ...extra });
const ric = (extra = {}) => ({ id: 'netflix', tipo: 'spesa', titolo: 'Netflix', importoCents: 1399, categoria: 'Abbonamenti', inizio: '2026-11-20', ogniMesi: 1, fine: null, saltate: [], ...extra });
// I test del piano verificano il modo «per scadenza»: lo dichiarano esplicitamente (il default per i nuovi è la cifra costante).
const perScadenza = d => ({ ...d, quoteCostanti: false });
const conConto = (saldoCents = 100000, extra = {}) => perScadenza(impostaConto(datiVuoti(), { saldoCents, data: '2026-11-15', sogliaCents: 20000, ...extra }, oggi));

test('backup v3 (fixture): pagamenti, scadenze, entrate previste, saldo e riserva tornano attivi senza perdite', () => {
  const input = JSON.parse(JSON.stringify(backupV3));
  const d = migraDati(input, oggi);
  assert.deepEqual(input, backupV3, 'l’input non viene modificato');
  assert.equal(d.schemaVersion, SCHEMA_MOVIMENTI);
  assert.deepEqual(d.profilo, { nome: 'Famiglia Rossi' });
  assert.deepEqual(d.movimenti.map(m => [m.id, m.tipo, m.importoCents, m.data, m.categoria, m.serieId, m.chiave]), [
    ['v3:bolletta@2026-08-31', 'spesa', 7950, '2026-08-30', 'Casa', 'v3:bolletta', '2026-08-31'],
    ['v3:bolletta@2026-09-30', 'spesa', 8120, '2026-10-02', 'Casa', 'v3:bolletta', '2026-09-30'],
    ['v3:in:stipendio@2026-10-27', 'entrata', 182345, '2026-10-27', 'Altro', 'v3:in:stipendio', '2026-10-27'],
    ['v3:bolletta@2026-10-31', 'spesa', 9000, '2026-10-31', 'Casa', 'v3:bolletta', '2026-10-31'],
    ['v3:f24@2026-11-16', 'spesa', 45012, '2026-11-16', 'Fisco', 'v3:f24', '2026-11-16'],
  ]);
  assert.match(d.movimenti[0].nota, /^Bolletta luce <img/, 'titolo dell’istantanea conservato');
  assert.deepEqual(d.ricorrenze.map(r => [r.id, r.tipo, r.importoCents, r.inizio, r.ogniMesi, r.fine, r.saltate]), [
    ['v3:bolletta', 'spesa', 9000, '2026-08-31', 1, null, []],
    ['v3:bollo', 'spesa', 21000, '2026-04-30', 12, null, ['2026-04-30']],
    ['v3:assicurazione', 'spesa', 32000, '2027-02-15', 0, null, []],
    ['v3:f24', 'spesa', 45000, '2026-11-16', 0, null, []],
    ['v3:in:stipendio', 'entrata', 180000, '2026-10-27', 1, null, []],
  ]);
  assert.equal(d.ricorrenze[0].categoria, 'Casa'); assert.equal(d.ricorrenze[1].categoria, 'Trasporti');
  assert.deepEqual(d.conto, { saldoCents: -12050, data: '2026-10-01', sogliaCents: 50000, inclusi: [], verificato: '2026-10-01' });
  // L'archivio resta identico nel backup.
  const atteso = migrate(backupV3, oggi);
  assert.deepEqual(d.archivioV3.deadlines, atteso.deadlines);
  assert.deepEqual(d.archivioV3.planner, atteso.planner);
  assert.deepEqual(riepilogoArchivio(d.archivioV3), { scadenze: 4, entratePreviste: 1 });
});

test('fixture v3: saldo attuale e quadro a 3 mesi calcolati come il vecchio motore', () => {
  const d = migraDati(backupV3, oggi);
  // −120,50 al 1/10, poi solo i movimenti successivi: −81,20 −90,00 +1823,45 −450,12.
  assert.equal(saldoAttuale(d), -12050 - 8120 - 9000 + 182345 - 45012);
  const q = quadro(d, oggi, 3);
  assert.equal(q.fine, '2027-02-18');
  assert.deepEqual(q.scadenze.map(s => [s.serieId, s.data, s.importoCents, s.scaduta]), [
    ['v3:in:stipendio', '2026-11-27', 180000, false], ['v3:bolletta', '2026-11-30', 9000, false],
    ['v3:in:stipendio', '2026-12-27', 180000, false], ['v3:bolletta', '2026-12-31', 9000, false],
    ['v3:in:stipendio', '2027-01-27', 180000, false], ['v3:bolletta', '2027-01-31', 9000, false],
    ['v3:assicurazione', '2027-02-15', 32000, false],
  ]);
  assert.equal(q.usciteCents, 59000); assert.equal(q.entrateCents, 540000);
  assert.equal(q.minimoCents, 108163); assert.equal(q.minimoData, oggi);
  assert.equal(q.accantonabileCents, 108163 - 50000);
  assert.equal(q.saldoFineCents, 108163 + 540000 - 59000);
});

test('migrazione idempotente e passaggio v4 → v5 (con movimenti futuri spostati tra le scadenze)', () => {
  const d = migraDati(backupV3, oggi);
  assert.deepEqual(migraDati(JSON.parse(JSON.stringify({ app: 'Scadenzario', esportatoIl: 'x', storageRevision: 7, ...d })), oggi), d);
  const v4 = { schemaVersion: 4, profilo: null, categorie: { spesa: ['Casa'], risparmio: ['Fondo'], entrata: ['Stipendio'] }, archivioV3: null,
    movimenti: [mov(), mov({ id: 'f', data: '2026-12-24', nota: 'Regali' }), mov({ id: 'r', tipo: 'risparmio', categoria: 'Fondo', data: '2026-12-01' })] };
  const d5 = migraDati(v4, oggi);
  assert.deepEqual(d5.movimenti.map(m => [m.id, m.data]), [['a', '2026-11-10'], ['r', oggi]]);
  assert.deepEqual(d5.ricorrenze.map(r => [r.id, r.titolo, r.inizio, r.ogniMesi]), [['futuro:f', 'Regali', '2026-12-24', 0]]);
  assert.equal(d5.conto, null);
  // Dati v4 già convertiti da un v3 (con archivio): stesse scadenze e collegamenti del passaggio diretto.
  const v4DaV3 = { schemaVersion: 4, profilo: d.profilo, categorie: { spesa: ['Casa', 'Fisco'], risparmio: ['Fondo'], entrata: ['Altro'] },
    movimenti: d.movimenti.map(({ serieId, chiave, ...m }) => m), archivioV3: d.archivioV3 };
  const conv = migraDati(v4DaV3, oggi);
  assert.deepEqual(conv.ricorrenze, d.ricorrenze); assert.deepEqual(conv.movimenti, d.movimenti); assert.deepEqual(conv.conto, d.conto);
});

test('migrazione v1 e v2: nessun movimento inventato, completamenti storici diventano scadenze saltate', () => {
  const v1 = { schemaVersion: 1, profile: { name: 'Anna', type: 'single' }, deadlines: [{ id: 'x', title: 'Tari', category: 'casa', dueDate: '2026-03-01', recurrenceMonths: 12, amountCents: 5000, reminderDays: [], completed: true, archived: false }] };
  const d1 = migraDati(v1, oggi);
  assert.equal(d1.movimenti.length, 0);
  assert.deepEqual(d1.ricorrenze[0].saltate, ['2026-03-01']);
  assert.equal(d1.conto, null);
  assert.deepEqual(d1.profilo, { nome: 'Anna' });
  const v2 = { schemaVersion: 2, deadlines: [], planner: { ready: false, openingBalanceCents: 0, reserveCents: 0, balanceDate: null, sameDayActualsIncluded: null, incomes: [] } };
  assert.equal(migraDati(v2, oggi).ricorrenze.length, 0);
});

test('migrazione rifiuta versioni future, backup corrotti e archivio v3 alterato', () => {
  assert.throws(() => migraDati({ schemaVersion: 6 }, oggi), /Versione/);
  assert.throws(() => migraDati(null, oggi), /leggibili/);
  const corrotto = JSON.parse(JSON.stringify(backupV3));
  corrotto.planner.balanceDate = '<img src=x onerror=1>';
  assert.throws(() => migraDati(corrotto, oggi));
  const d = migraDati(backupV3, oggi);
  const alterato = JSON.parse(JSON.stringify(d));
  alterato.archivioV3.deadlines.push(alterato.archivioV3.deadlines[0]);
  assert.throws(() => migraDati(alterato, oggi), /duplicata/);
  const doppio = JSON.parse(JSON.stringify(d));
  doppio.movimenti.push({ ...doppio.movimenti[0], id: 'copia' });
  assert.throws(() => migraDati(doppio, oggi), /pagata due volte/);
});

test('validazione movimenti: centesimi interi positivi, niente date future, campi noti, id unici', () => {
  const d = datiVuoti();
  assert.doesNotThrow(() => aggiungiMovimento(d, mov(), oggi));
  for (const bad of [mov({ importoCents: 0 }), mov({ importoCents: 12.5 }), mov({ importoCents: -100 }), mov({ importoCents: 1e13 }),
    mov({ data: '2026-02-30' }), mov({ data: '2026-11-19' }), mov({ tipo: 'boh' }), mov({ categoria: ' ' }), mov({ nota: 'x'.repeat(201) }),
    mov({ extra: 1 }), mov({ serieId: 'x' }), mov({ serieId: 'inesistente', chiave: '2026-11-10' })]) {
    assert.throws(() => aggiungiMovimento(d, bad, oggi));
  }
  const uno = aggiungiMovimento(d, mov(), oggi);
  assert.throws(() => aggiungiMovimento(uno, mov(), oggi), /duplicato/);
  assert.equal(d.movimenti.length, 0, 'le operazioni non mutano l’originale');
  assert.throws(() => validaDati({ ...d, extra: true }, oggi), /non supportato/);
});

test('saldo del conto: vale a fine giornata, i movimenti già registrati quel giorno sono inclusi', () => {
  let d = aggiungiMovimento(datiVuoti(), mov({ id: 'prima', data: '2026-11-15' }), oggi);
  d = impostaConto(d, { saldoCents: 100000, data: '2026-11-15', sogliaCents: 0 }, oggi);
  assert.deepEqual(d.conto.inclusi, ['prima']);
  assert.equal(saldoAttuale(d), 100000);
  d = aggiungiMovimento(d, mov({ id: 'dopo', data: '2026-11-15', importoCents: 500 }), oggi);
  d = aggiungiMovimento(d, mov({ id: 'vecchio', data: '2026-11-01', importoCents: 700 }), oggi);
  d = aggiungiMovimento(d, mov({ id: 'stip', tipo: 'entrata', categoria: 'Stipendio', data: oggi, importoCents: 200000 }), oggi);
  assert.equal(saldoAttuale(d), 100000 - 500 + 200000, 'conta lo stesso giorno se registrato dopo, non i movimenti precedenti');
  assert.equal(saldoAttuale(datiVuoti()), null);
  assert.throws(() => impostaConto(datiVuoti(), { saldoCents: 1, data: '2026-11-19', sogliaCents: 0 }, oggi), /futura/);
  assert.equal(saldoAttuale(impostaConto(datiVuoti(), { saldoCents: -5000, data: oggi, sogliaCents: 0 }, oggi)), -5000);
});

test('fondi: accantonare toglie dal saldo e somma al fondo, prelevare oltre il fondo non è ammesso', () => {
  let d = conConto();
  d = aggiungiMovimento(d, mov({ id: 'v1', tipo: 'risparmio', categoria: 'Vacanze', importoCents: 30000, data: oggi }), oggi);
  d = aggiungiMovimento(d, mov({ id: 'v2', tipo: 'risparmio', categoria: 'Fondo emergenze', importoCents: 10000, data: oggi }), oggi);
  d = aggiungiMovimento(d, mov({ id: 'p1', tipo: 'prelievo', categoria: 'Vacanze', importoCents: 5000, data: oggi }), oggi);
  assert.equal(saldoAttuale(d), 100000 - 30000 - 10000 + 5000);
  assert.deepEqual(fondi(d.movimenti), [{ nome: 'Vacanze', cents: 25000 }, { nome: 'Fondo emergenze', cents: 10000 }]);
  assert.equal(quadro(d, oggi).accantonatoCents, 35000);
  assert.throws(() => aggiungiMovimento(d, mov({ id: 'p2', tipo: 'prelievo', categoria: 'Vacanze', importoCents: 25001, data: oggi }), oggi), /sotto zero/);
});

test('ricorrenze: occorrenze mensili, pagamento collegato, salto, scaduta e una tantum', () => {
  let d = conConto();
  d = aggiungiRicorrenza(d, ric({ inizio: '2026-10-31' }), oggi);
  d = aggiungiRicorrenza(d, ric({ id: 'tari', titolo: 'TARI', importoCents: 12000, categoria: 'Casa', inizio: '2026-12-16', ogniMesi: 0 }), oggi);
  assert.deepEqual(dateRicorrenza(d.ricorrenze[0], '2026-11-01', '2027-03-31'), ['2026-11-30', '2026-12-31', '2027-01-31', '2027-02-28', '2027-03-31']);
  // Dal giorno dopo il saldo (15/11): nessuna scaduta; la rata di ottobre è già compresa nel saldo.
  let aperte = scadenzeAperte(d, oggi, '2027-01-31');
  assert.deepEqual(aperte.map(s => [s.serieId, s.data]), [['netflix', '2026-11-30'], ['tari', '2026-12-16'], ['netflix', '2026-12-31'], ['netflix', '2027-01-31']]);
  const pagamento = pagamentoDaScadenza(d, 'netflix', '2026-11-30', oggi, 'pag1');
  assert.deepEqual(pagamento, { id: 'pag1', tipo: 'spesa', importoCents: 1399, categoria: 'Abbonamenti', data: oggi, nota: 'Netflix', serieId: 'netflix', chiave: '2026-11-30' });
  d = aggiungiMovimento(d, pagamento, oggi);
  assert.throws(() => aggiungiMovimento(d, { ...pagamento, id: 'pag2' }, oggi), /due volte/);
  assert.throws(() => saltaScadenza(d, 'netflix', '2026-11-30', oggi), /già pagata/);
  d = saltaScadenza(d, 'netflix', '2026-12-31', oggi);
  aperte = scadenzeAperte(d, oggi, '2027-01-31');
  assert.deepEqual(aperte.map(s => s.data), ['2026-12-16', '2027-01-31']);
  d = ripristinaScadenza(d, 'netflix', '2026-12-31', oggi);
  assert.equal(scadenzeAperte(d, oggi, '2027-01-31').length, 3);
  // Scadenza passata non confermata dopo la data del saldo: risulta scaduta.
  d = aggiungiRicorrenza(d, ric({ id: 'gas', titolo: 'Gas', importoCents: 6000, categoria: 'Bollette', inizio: '2026-11-17', ogniMesi: 2 }), oggi);
  assert.deepEqual(scadenzeAperte(d, oggi, oggi).map(s => [s.serieId, s.scaduta]), [['gas', true]]);
  assert.equal(pagamentoDaScadenza(d, 'gas', '2026-11-17', oggi, 'x').data, '2026-11-17', 'scaduta: data di scadenza');
});

test('quadro: proiezione prudente, punto minimo, soglia e quota accantonabile', () => {
  let d = conConto(100000);
  d = aggiungiRicorrenza(d, ric({ id: 'affitto', titolo: 'Affitto', importoCents: 70000, categoria: 'Casa', inizio: '2026-12-01' }), oggi);
  d = aggiungiRicorrenza(d, ric({ id: 'stip', tipo: 'entrata', titolo: 'Stipendio', importoCents: 150000, categoria: 'Stipendio', inizio: '2026-12-01' }), oggi);
  d = aggiungiRicorrenza(d, ric({ id: 'gas', titolo: 'Gas', importoCents: 5000, categoria: 'Bollette', inizio: '2026-11-17', ogniMesi: 0 }), oggi);
  const q = quadro(d, oggi, 1);
  assert.equal(q.fine, '2026-12-18');
  // Scaduta conta oggi (−50), poi il 1/12 l'uscita precede l'entrata: 100000 − 5000 − 70000 = 25000 è il minimo.
  assert.equal(q.scaduteCents, 5000);
  assert.equal(q.minimoCents, 25000); assert.equal(q.minimoData, '2026-12-01');
  assert.equal(q.accantonabileCents, 5000, 'minimo 250 € − soglia 200 €');
  assert.equal(q.saldoFineCents, 175000);
  assert.equal(q.sottoSogliaData, null);
  const stretto = impostaConto(d, { saldoCents: 60000, data: '2026-11-15', sogliaCents: 20000 }, oggi);
  const q2 = quadro(stretto, oggi, 1);
  assert.equal(q2.minimoCents, -15000); assert.equal(q2.sottoSogliaData, '2026-12-01'); assert.equal(q2.accantonabileCents, 0);
  assert.equal(quadro(datiVuoti(), oggi).saldoCents, null);
  assert.throws(() => quadro(d, oggi, 4), /Periodo/);
});

test('ricorrenze: modifica, termine, eliminazione, costo mensile e prossima data', () => {
  let d = conConto();
  d = aggiungiRicorrenza(d, ric({ inizio: '2026-10-20' }), oggi);
  d = aggiungiRicorrenza(d, ric({ id: 'assic', titolo: 'Assicurazione', importoCents: 60000, inizio: '2027-03-01', ogniMesi: 12 }), oggi);
  assert.deepEqual(costoMensile(d, oggi), { usciteCents: 1399 + 5000, entrateCents: 0 });
  assert.equal(prossimaData(d, d.ricorrenze[0], oggi), '2026-11-20');
  d = modificaRicorrenza(d, 'netflix', { importoCents: 1599 }, oggi);
  assert.equal(d.ricorrenze[0].importoCents, 1599);
  // Cambio intenzionale: la data si può spostare (solo in avanti da oggi e senza pagamenti né date saltate).
  assert.throws(() => modificaRicorrenza(d, 'netflix', { inizio: '2026-01-01' }, oggi), /da oggi in poi/);
  assert.throws(() => modificaRicorrenza(d, 'netflix', { tipo: 'entrata' }, oggi), /non supportata/);
  d = aggiungiMovimento(d, pagamentoDaScadenza(d, 'netflix', '2026-11-20', oggi, 'p'), oggi);
  assert.throws(() => modificaRicorrenza(d, 'netflix', { inizio: '2026-12-01' }, oggi), /già pagamenti/);
  assert.throws(() => eliminaRicorrenza(d, 'netflix', oggi), /terminala/);
  assert.equal(prossimaData(d, d.ricorrenze[0], oggi), '2026-12-20', 'la rata già pagata viene saltata');
  d = terminaRicorrenza(d, 'netflix', oggi);
  assert.equal(d.ricorrenze[0].fine, '2026-11-20', 'non orfana il pagamento anticipato del 20/11');
  assert.equal(prossimaData(d, d.ricorrenze[0], oggi), null);
  assert.throws(() => terminaRicorrenza(d, 'assic', oggi), /eliminala/);
  d = eliminaRicorrenza(d, 'assic', oggi);
  assert.equal(d.ricorrenze.length, 1);
});

test('modifica ed eliminazione di un movimento mantengono collegamenti e saldo coerenti', () => {
  let d = conConto();
  d = aggiungiRicorrenza(d, ric({ inizio: '2026-11-16' }), oggi);
  d = aggiungiMovimento(d, pagamentoDaScadenza(d, 'netflix', '2026-11-16', oggi, 'p'), oggi);
  d = modificaMovimento(d, { id: 'p', tipo: 'spesa', importoCents: 1499, categoria: 'Abbonamenti', data: '2026-11-17' }, oggi);
  assert.equal(d.movimenti[0].serieId, 'netflix', 'il collegamento resta');
  assert.throws(() => modificaMovimento(d, mov({ id: 'zzz' }), oggi), /non trovato/);
  d = eliminaMovimento(d, 'p', oggi);
  assert.deepEqual(scadenzeAperte(d, oggi, oggi).map(s => s.data), ['2026-11-16'], 'eliminato il pagamento la scadenza torna aperta');
});

test('categorie: personalizzate ammesse, niente duplicati, almeno una per gruppo', () => {
  let d = aggiungiCategoria(datiVuoti(), 'spesa', '  Regali  ', oggi);
  assert.ok(d.categorie.spesa.includes('Regali'));
  assert.throws(() => aggiungiCategoria(d, 'spesa', 'regali', oggi), /già presente/);
  d = aggiungiMovimento(d, mov({ categoria: 'Regali' }), oggi);
  d = rimuoviCategoria(d, 'spesa', 'Regali', oggi);
  assert.equal(d.movimenti[0].categoria, 'Regali');
  d = rimuoviCategoria(rimuoviCategoria(d, 'risparmio', 'Vacanze', oggi), 'risparmio', 'Investimenti', oggi);
  assert.throws(() => rimuoviCategoria(d, 'risparmio', 'Fondo emergenze', oggi), /almeno una/);
  assert.deepEqual(impostaProfilo(d, '  ', oggi).profilo, null);
  assert.deepEqual(impostaProfilo(d, 'Luca', oggi).profilo, { nome: 'Luca' });
});

test('lettura importi italiani in centesimi interi, anche con segno per il saldo', () => {
  const casi = { '12': 1200, '12,5': 1250, '12,50': 1250, '12.50': 1250, '0,01': 1, '1.234,56': 123456, '1.234': 123400, '1 234,00 €': 123400, '€ 7': 700 };
  for (const [testo, cents] of Object.entries(casi)) assert.equal(leggiImporto(testo), cents, testo);
  for (const testo of ['', '0', '0,00', '-5', '12,345', 'abc', '1,2,3', '12.3.4', '1e3']) assert.equal(leggiImporto(testo), null, testo);
  assert.equal(leggiImportoConSegno('-120,50'), -12050); assert.equal(leggiImportoConSegno('−3'), -300);
  assert.equal(leggiImportoConSegno('0'), 0); assert.equal(leggiImportoConSegno('0,00'), 0); assert.equal(leggiImportoConSegno('x'), null);
  assert.equal(importoPerCampo(123405), '1234,05'); assert.equal(importoPerCampo(-12050), '-120,50');
});

test('report mese: entrate, spese, saldo del mese (dopo accantonamenti e prelievi), quota e categorie', () => {
  const movimenti = [
    mov({ id: '1', tipo: 'entrata', importoCents: 200000, categoria: 'Stipendio' }),
    mov({ id: '2', importoCents: 50000, categoria: 'Casa' }),
    mov({ id: '3', importoCents: 30000, categoria: 'Spesa alimentare' }),
    mov({ id: '4', importoCents: 20000, categoria: 'Casa', data: '2026-11-30' }),
    mov({ id: '5', tipo: 'risparmio', importoCents: 40000, categoria: 'Fondo emergenze' }),
    mov({ id: '7', tipo: 'prelievo', importoCents: 10000, categoria: 'Fondo emergenze' }),
    mov({ id: '6', importoCents: 99999, data: '2026-10-31' }),
  ];
  const r = riepilogoMese(movimenti, '2026-11');
  assert.equal(r.entrateCents, 200000); assert.equal(r.speseCents, 100000); assert.equal(r.versatiCents, 40000); assert.equal(r.prelieviCents, 10000);
  assert.equal(r.saldoCents, 200000 + 10000 - 100000 - 40000); assert.equal(r.quotaRisparmio, 0.5);
  assert.deepEqual(r.categorie, [{ categoria: 'Casa', cents: 70000 }, { categoria: 'Spesa alimentare', cents: 30000 }]);
  assert.equal(riepilogoMese(movimenti, '2026-09').quotaRisparmio, null);
  assert.deepEqual(movimentiDelMese(movimenti, '2026-11', 'Casa').map(m => m.id), ['4', '2']);
  const sei = andamentoMesi(movimenti, '2026-11');
  assert.deepEqual(sei.map(m => m.mese), ['2026-06', '2026-07', '2026-08', '2026-09', '2026-10', '2026-11']);
  assert.deepEqual(sei.at(-2), { mese: '2026-10', speseCents: 99999, saldoCents: -99999 });
});

test('confronto con la banca: differenza, scadenze da confermare, tre modi di allineare', () => {
  let d = conConto(100000);
  d = aggiungiMovimento(d, mov({ id: 'caffe', importoCents: 250, data: '2026-11-16' }), oggi);
  d = aggiungiRicorrenza(d, ric({ id: 'gas', titolo: 'Gas', importoCents: 6000, categoria: 'Bollette', inizio: '2026-11-17', ogniMesi: 2 }), oggi);
  const c = confrontaConBanca(d, 90000, oggi);
  assert.equal(c.appCents, 99750); assert.equal(c.differenzaCents, -9750);
  assert.deepEqual(c.daConfermare.map(s => s.serieId), ['gas'], 'prima di registrare la differenza si vedono le scadute');
  // Registrare la differenza: il saldo dell'app coincide con la banca e la spesa resta visibile nel Report.
  const conDifferenza = allineaConBanca(d, 90000, 'differenza', oggi, 'diff1');
  assert.equal(saldoAttuale(conDifferenza), 90000);
  assert.deepEqual(conDifferenza.movimenti.at(-1), { id: 'diff1', tipo: 'spesa', importoCents: 9750, categoria: CATEGORIA_DIFFERENZA, data: oggi, nota: 'Differenza con il saldo della banca' });
  assert.equal(conDifferenza.conto.verificato, oggi);
  assert.equal(conDifferenza.conto.data, '2026-11-15', 'il saldo di riferimento non cambia');
  assert.equal(saldoAttuale(allineaConBanca(d, 100500, 'differenza', oggi, 'diff2')), 100500, 'in banca di più: entrata non registrata');
  // Nuovo saldo: riparte da oggi, i movimenti di oggi già registrati sono inclusi.
  const nuovo = allineaConBanca(d, 90000, 'saldo', oggi);
  assert.deepEqual([nuovo.conto.saldoCents, nuovo.conto.data, nuovo.conto.sogliaCents, nuovo.conto.verificato], [90000, oggi, 20000, oggi]);
  assert.equal(saldoAttuale(nuovo), 90000);
  assert.equal(allineaConBanca(d, 99750, 'conferma', oggi).conto.verificato, oggi);
  assert.throws(() => allineaConBanca(d, 90000, 'conferma', oggi), /non valido/);
  assert.throws(() => allineaConBanca(d, 99750, 'differenza', oggi, 'x'), /non valido/);
  assert.throws(() => confrontaConBanca(datiVuoti(), 1, oggi), /Imposta prima/);
  // Saldo di riferimento impostato oggi: la differenza registrata oggi conta comunque.
  const diOggi = impostaConto(datiVuoti(), { saldoCents: 5000, data: oggi, sogliaCents: 0 }, oggi);
  assert.equal(saldoAttuale(allineaConBanca(diOggi, 4000, 'differenza', oggi, 'd')), 4000);
  assert.equal(giorniTra('2026-11-01', oggi), 17); assert.equal(giorniTra('2026-03-28', '2026-03-30'), 2, 'cambio ora legale');
});

test('dati v5 salvati prima del controllo banca: verificato = data del saldo', () => {
  const vecchio = JSON.parse(JSON.stringify(conConto()));
  delete vecchio.conto.verificato;
  assert.equal(migraDati(vecchio, oggi).conto.verificato, '2026-11-15');
  assert.throws(() => validaDati({ ...conConto(), conto: { ...conConto().conto, verificato: '2026-11-19' } }, oggi), /controllo/);
});

const impegno = (extra = {}) => ({ id: 'rca', titolo: 'Assicurazione auto', importoCents: 60000, categoria: 'Trasporti', inizio: '2027-03-15', ogniMesi: 12, ...extra });

test('acqua alla gola: quota mensile = (importo − fondo) / mesi rimasti, stabile dopo il versamento', () => {
  let d = aggiungiImpegno(conConto(500000), impegno(), oggi);
  assert.equal(d.ricorrenze[0].fondo, 'Assicurazione auto');
  assert.ok(d.categorie.risparmio.includes('Assicurazione auto'), 'il fondo compare tra i fondi');
  assert.equal(mesiTra('2026-11', '2027-03'), 4);
  let piano = pianoAccantonamenti(d, oggi);
  const [v] = piano.impegni;
  // Cambio intenzionale (schema dell'utente): conta anche il mese della scadenza.
  // Da novembre a marzo compresi = 5 quote da 120 €.
  assert.deepEqual([v.prossima, v.mesi, v.quotaCents, v.daVersareCents, v.stato], ['2027-03-15', 5, 12000, 12000, 'da-versare']);
  assert.equal(piano.quotaMeseCents, 12000); assert.equal(piano.regimeCents, 5000, 'a regime 600 € / 12 mesi');
  d = accantonaQuote(d, oggi, 'q1');
  assert.deepEqual(d.movimenti.at(-1), { id: 'q1:rca', tipo: 'risparmio', importoCents: 12000, categoria: 'Assicurazione auto', data: oggi, nota: 'Quota per Assicurazione auto' });
  piano = pianoAccantonamenti(d, oggi);
  assert.deepEqual([piano.impegni[0].quotaCents, piano.impegni[0].daVersareCents, piano.impegni[0].stato, piano.versatoMeseCents], [12000, 0, 'in-linea', 12000]);
  assert.throws(() => accantonaQuote(d, oggi, 'q2'), /in linea/);
  assert.equal(saldoAttuale(d), 500000 - 12000);
});

test('acqua alla gola: già da parte, arrotondamento per eccesso, scadenza nel mese = urgente', () => {
  let d = aggiungiImpegno(conConto(500000), impegno({ giaAccantonatoCents: 10000, idAccantonato: 'gia' }), oggi);
  // Il "già da parte" di oggi conta come contributo del mese: quota 120 €, ne mancano 20 questo mese.
  // Totale identico (100 + 20 + 4 × 120 = 600) e quota stabile nei mesi successivi.
  assert.deepEqual([pianoAccantonamenti(d, oggi).impegni[0].quotaCents, pianoAccantonamenti(d, oggi).impegni[0].daVersareCents], [12000, 2000]);
  d = aggiungiImpegno(d, { id: 'imu', titolo: 'IMU', importoCents: 100000, categoria: 'Casa', inizio: '2026-12-16', ogniMesi: 6 }, oggi);
  d = aggiungiImpegno(d, { id: 'tari', titolo: 'TARI', importoCents: 10000, categoria: 'Casa', inizio: '2027-02-28', ogniMesi: 0 }, oggi);
  const piano = pianoAccantonamenti(d, oggi);
  const perId = Object.fromEntries(piano.impegni.map(v => [v.ricorrenza.id, v]));
  assert.deepEqual([perId.imu.mesi, perId.imu.quotaCents, perId.imu.stato], [2, 50000, 'urgente'], 'IMU il 16 dicembre: novembre e dicembre, urgente');
  assert.equal(perId.tari.quotaCents, 2500, '100 € in 4 mesi (nov–feb): 25 €');
  assert.deepEqual(piano.impegni.map(v => v.ricorrenza.id), ['imu', 'tari', 'rca'], 'ordinati per scadenza');
  assert.deepEqual(piano.mesiPesanti.find(m => m.mese === '2027-06'), { mese: '2027-06', cents: 100000, voci: ['IMU'] });
  assert.equal(piano.mesiPesanti.find(m => m.mese === '2027-03').cents, 60000);
  assert.equal(piano.mesiPesanti.length, 12);
});

test('acqua alla gola: pagare un impegno usa il fondo, il saldo disponibile non subisce il colpo', () => {
  let d = aggiungiImpegno(conConto(500000), impegno({ inizio: '2026-11-17', giaAccantonatoCents: 50000, idAccantonato: 'gia' }), oggi);
  assert.equal(saldoAttuale(d), 450000);
  d = pagaScadenza(d, 'rca', '2026-11-17', oggi, 'pag');
  // Spesa 600 €, prelievo 500 € dal fondo: il disponibile scende solo dei 100 € mancanti.
  assert.deepEqual(d.movimenti.slice(-2).map(m => [m.id, m.tipo, m.importoCents]), [['pag', 'spesa', 60000], ['pag:fondo', 'prelievo', 50000]]);
  assert.equal(saldoAttuale(d), 450000 - 60000 + 50000);
  assert.equal(fondi(d.movimenti).length, 0, 'fondo svuotato');
  // Il ciclo successivo riparte dal mese dopo il pagamento: dicembre 2026 → novembre 2027, 12 quote.
  const prossimo = pianoAccantonamenti(d, oggi).impegni[0];
  assert.deepEqual([prossimo.prossima, prossimo.mesi, prossimo.quotaCents], ['2027-11-17', 12, 5000]);
  // Eliminare il pagamento elimina anche il prelievo collegato.
  const annullato = eliminaMovimento(d, 'pag', oggi);
  assert.equal(annullato.movimenti.some(m => m.id === 'pag:fondo'), false);
  assert.equal(saldoAttuale(annullato), 450000);
  // Pagare una scadenza normale non preleva nulla.
  const normale = aggiungiRicorrenza(conConto(), ric({ inizio: '2026-11-17' }), oggi);
  assert.equal(pagaScadenza(normale, 'netflix', '2026-11-17', oggi, 'n').movimenti.length, 1);
});

test('acqua alla gola: la proiezione toglie le quote mese per mese e conta solo la parte non coperta', () => {
  const d = aggiungiImpegno(conConto(100000, { sogliaCents: 0 }), impegno({ importoCents: 40000, inizio: '2027-01-20', ogniMesi: 0 }), oggi);
  const { eventi } = simulaImpegno(d, d.ricorrenze[0], oggi, '2027-02-18');
  // Nov (oggi), dic e gen (giorno 1): tre quote (133,34 + 133,33 + 133,33: ogni mese si ricalcola da quanto manca);
  // il 20/1 la spesa è tutta coperta dal fondo.
  assert.deepEqual(eventi.map(e => [e.data, e.cents]), [[oggi, -13334], ['2026-12-01', -13333], ['2027-01-01', -13333], ['2027-01-20', 0]]);
  const q = quadro(d, oggi, 3);
  assert.equal(q.quoteCents, 40000);
  assert.equal(q.saldoFineCents, 60000); assert.equal(q.minimoCents, 60000);
  assert.equal(q.usciteCents, 40000, 'la spesa resta tra le uscite programmate');
  assert.equal(q.accantonabileCents, 60000, 'quanto resta libero oltre al piano');
});

test('acqua alla gola: candidati, preparazione e rimozione di un impegno, fondi unici', () => {
  let d = conConto();
  d = aggiungiRicorrenza(d, ric({ id: 'bollo', titolo: 'Bollo auto', importoCents: 21000, categoria: 'Trasporti', inizio: '2027-04-30', ogniMesi: 12 }), oggi);
  d = aggiungiRicorrenza(d, ric(), oggi);
  assert.deepEqual(pianoAccantonamenti(d, oggi).candidati.map(r => r.id), ['bollo'], 'Netflix (mensile, 13,99 €) non è una spesa grossa');
  d = preparaImpegno(d, 'bollo', oggi);
  assert.equal(d.ricorrenze[0].fondo, 'Bollo auto');
  assert.equal(pianoAccantonamenti(d, oggi).candidati.length, 0);
  assert.throws(() => preparaImpegno(d, 'netflix', oggi) && preparaImpegno(preparaImpegno(d, 'netflix', oggi), 'netflix', oggi), /non ancora preparata/);
  d = aggiungiImpegno(d, impegno({ id: 'bollo2', titolo: 'Bollo auto' }), oggi);
  assert.equal(d.ricorrenze.at(-1).fondo, 'Bollo auto 2', 'nome del fondo reso unico');
  assert.throws(() => validaDati({ ...d, ricorrenze: d.ricorrenze.map(r => r.id === 'bollo2' ? { ...r, fondo: 'bollo auto' } : r) }, oggi), /stesso fondo/);
  d = togliImpegno(d, 'bollo', oggi);
  assert.equal(d.ricorrenze[0].fondo, undefined);
  assert.throws(() => validaDati({ ...d, ricorrenze: [{ ...ric(), tipo: 'entrata', fondo: 'X' }] }, oggi), /Fondo/);
});

test('acqua alla gola: margine ricorrente per capire se il piano è sostenibile', () => {
  let d = aggiungiImpegno(conConto(), impegno(), oggi);
  assert.equal(pianoAccantonamenti(d, oggi).margineCents, null, 'senza entrate ricorrenti non si stima');
  d = aggiungiRicorrenza(d, ric({ id: 'stip', tipo: 'entrata', titolo: 'Stipendio', importoCents: 150000, categoria: 'Stipendio', inizio: '2026-11-27' }), oggi);
  d = aggiungiRicorrenza(d, ric({ id: 'affitto', titolo: 'Affitto', importoCents: 140000, categoria: 'Casa', inizio: '2026-12-01' }), oggi);
  assert.equal(pianoAccantonamenti(d, oggi).margineCents, 10000, 'gli impegni non contano nelle uscite ricorrenti');
});

test('mesi: confine d’anno e nomi in italiano', () => {
  assert.equal(spostaMese('2026-01', -1), '2025-12');
  assert.equal(spostaMese('2026-12', 1), '2027-01');
  assert.equal(nomeMese('2026-12'), 'Dicembre 2026');
});

// ---- Quanto versare nel mese: spese del mese + quote, entrate solo per la fattibilità ----
// Scenario: oggi 18/11/2026, affitto 800 €/mese il 5, assicurazione 600 € il 15/04/2027 (impegno, 6 quote nov–apr).
function scenarioVersamento({ stipendioCents = 180000, conStipendio = true } = {}) {
  let d = perScadenza(impostaConto(datiVuoti(), { saldoCents: 300000, data: '2026-11-01', sogliaCents: 0 }, oggi));
  d = aggiungiRicorrenza(d, ric({ id: 'affitto', titolo: 'Affitto', importoCents: 80000, categoria: 'Casa', inizio: '2026-11-05' }), oggi);
  if (conStipendio) d = aggiungiRicorrenza(d, ric({ id: 'stip', tipo: 'entrata', titolo: 'Stipendio', importoCents: stipendioCents, categoria: 'Stipendio', inizio: '2026-11-27' }), oggi);
  return aggiungiImpegno(d, { id: 'ass', titolo: 'Assicurazione', importoCents: 60000, categoria: 'Trasporti', inizio: '2027-04-15', ogniMesi: 12 }, oggi);
}

test('quanto versare: spese mensili + quota per la spesa futura tra 6 mesi, con dettaglio', () => {
  const f = fabbisognoMese(scenarioVersamento(), oggi);
  assert.equal(f.mese, '2026-11'); assert.equal(f.corrente, true);
  // L'affitto del 5/11 è dopo il saldo inserito (1/11) e non è confermato: scaduto, da pagare ora.
  assert.deepEqual(f.spese.map(v => [v.titolo, v.importoCents, v.scaduta, v.pagata]), [['Affitto', 80000, true, false]]);
  assert.deepEqual(f.accantonamenti.map(v => [v.titolo, v.quotaCents, v.rateRimaste, v.prossima]), [['Assicurazione', 10000, 6, '2027-04-15']]);
  assert.equal(f.speseCents, 80000); assert.equal(f.accantonamentoCents, 10000); assert.equal(f.totaleCents, 90000);
  assert.equal(f.restaCents, 90000);
  // Pagato l'affitto e accantonata la quota: totale invariato, resta zero.
  let d = pagaScadenza(scenarioVersamento(), 'affitto', '2026-11-05', oggi, 'p1');
  d = accantonaQuote(d, oggi, 'q');
  const dopo = fabbisognoMese(d, oggi);
  assert.equal(dopo.totaleCents, 90000); assert.equal(dopo.spesePagateCents, 80000); assert.equal(dopo.accantonatoCents, 10000); assert.equal(dopo.restaCents, 0);
  // Mese fuori intervallo rifiutato.
  assert.throws(() => fabbisognoMese(d, oggi, '2026-10'), /quello corrente/);
  assert.throws(() => fabbisognoMese(d, oggi, spostaMese('2026-11', MESI_FABBISOGNO)), /quello corrente/);
});

test('quanto versare: ricalcolo mese per mese su mesi rimasti e accantonato effettivo', () => {
  // Mese futuro scelto: presuppone il piano rispettato. Aprile: ultima quota, poi si paga dal fondo.
  const d0 = scenarioVersamento();
  assert.equal(fabbisognoMese(d0, oggi, '2027-01').accantonamentoCents, 10000);
  assert.equal(fabbisognoMese(d0, oggi, '2027-01').accantonamenti[0].rateRimaste, 4);
  const aprile = fabbisognoMese(d0, oggi, '2027-04');
  assert.equal(aprile.accantonamentoCents, 10000); assert.equal(aprile.accantonamenti[0].rateRimaste, 1); assert.equal(aprile.speseCents, 80000);
  // Maggio: ricomincia il ciclo per aprile 2028, 12 quote da 50 €.
  assert.equal(fabbisognoMese(d0, oggi, '2027-05').accantonamenti[0].quotaCents, 5000);
  // Passa a dicembre dopo aver versato a novembre: quota invariata (500 € in 5 mesi).
  const versato = accantonaQuote(d0, oggi, 'q');
  assert.equal(fabbisognoMese(versato, '2026-12-03').accantonamentoCents, 10000);
  assert.equal(fabbisognoMese(versato, '2026-12-03').accantonamenti[0].rateRimaste, 5);
  // Passa a dicembre senza aver versato: la quota sale (600 € in 5 mesi).
  assert.equal(fabbisognoMese(d0, '2026-12-03').accantonamentoCents, 12000);
  // Accantonamento parziale (250 € già da parte): (600 − 250) / 5.
  const parziale = aggiungiMovimento(d0, { id: 'g', tipo: 'risparmio', importoCents: 25000, categoria: 'Assicurazione', data: '2026-11-10' }, oggi);
  assert.equal(fabbisognoMese(parziale, '2026-12-03').accantonamentoCents, 7000);
});

test('quanto versare: impegno nel mese non coperto dal fondo diventa spesa del mese; scadenza grossa fuori piano conta intera', () => {
  let d = scenarioVersamento();
  d = aggiungiImpegno(d, { id: 'tari', titolo: 'TARI', importoCents: 20000, categoria: 'Casa', inizio: '2026-11-30', ogniMesi: 0 }, oggi);
  d = aggiungiRicorrenza(d, ric({ id: 'bollo', titolo: 'Bollo', importoCents: 25000, categoria: 'Trasporti', inizio: '2026-11-25', ogniMesi: 12 }), oggi);
  const f = fabbisognoMese(d, oggi);
  // TARI questo mese: la quota (200 €) è già l'intero importo; non è doppiata tra le spese.
  assert.deepEqual(f.accantonamenti.map(v => [v.titolo, v.quotaCents]), [['TARI', 20000], ['Assicurazione', 10000]]);
  assert.deepEqual(f.spese.map(v => v.titolo), ['Affitto', 'Bollo']);
  assert.equal(f.totaleCents, 80000 + 25000 + 20000 + 10000);
  // A dicembre, TARI scaduta e non pagata con il fondo vuoto: niente quota, la parte non coperta è una spesa del mese.
  const dic = fabbisognoMese(d, '2026-12-03');
  assert.equal(dic.accantonamenti.some(v => v.titolo === 'TARI'), false);
  const scoperta = dic.spese.find(v => v.scoperto);
  assert.deepEqual([scoperta.titolo, scoperta.importoCents, scoperta.scaduta], ['TARI (non coperta dal fondo)', 20000, true]);
  // Pagata in parte dal fondo (50 €): i restanti 150 € escono dal saldo, nulla resta da versare per TARI.
  let p = aggiungiMovimento(d, { id: 'g', tipo: 'risparmio', importoCents: 5000, categoria: 'TARI', data: '2026-11-10' }, oggi);
  p = pagaScadenza(p, 'tari', '2026-11-30', '2026-11-30', 'pt');
  assert.equal(fabbisognoMese(p, '2026-12-03').accantonamenti.some(v => v.titolo === 'TARI'), false);
});

test('fattibilità: le entrate non cambiano il versamento necessario, solo il verdetto', () => {
  const ricco = fabbisognoMese(scenarioVersamento({ stipendioCents: 200000 }), oggi, '2026-12');
  const povero = fabbisognoMese(scenarioVersamento({ stipendioCents: 50000 }), oggi, '2026-12');
  const senza = fabbisognoMese(scenarioVersamento({ conStipendio: false }), oggi, '2026-12');
  for (const f of [povero, senza]) {
    assert.equal(f.totaleCents, ricco.totaleCents); assert.equal(f.speseCents, ricco.speseCents); assert.equal(f.accantonamentoCents, ricco.accantonamentoCents);
  }
  assert.equal(ricco.totaleCents, 90000);
  const senzaStorico = { speseCorrentiCents: null, mesiSpeseCorrenti: null };
  assert.deepEqual(ricco.fattibilita, { stato: 'fattibile', entrateCents: 200000, ...senzaStorico, scartoCents: 110000 });
  assert.deepEqual(povero.fattibilita, { stato: 'non-fattibile', entrateCents: 50000, ...senzaStorico, scartoCents: -40000 });
  assert.deepEqual(senza.fattibilita, { stato: 'senza-entrate', entrateCents: null, ...senzaStorico, scartoCents: null });
  // Esattamente uguale: fattibile.
  assert.equal(fabbisognoMese(scenarioVersamento({ stipendioCents: 90000 }), oggi, '2026-12').fattibilita.stato, 'fattibile');
});

// Schema dell'utente: spese fisse 500 €/mese; bollo 180 € a settembre (gen–set = 9 quote da 20 €) e
// assicurazione 400 € a ottobre (gen–ott = 10 quote da 40 €). Ogni mese si sceglie: solo spese fisse
// oppure spese + accantonamento. Saltare un mese conserva il fondo e alza le quote successive.
test('scelta del mese: spese + accantonamento oppure solo spese fisse, fondo conservato e quote ricalcolate', () => {
  const gen = '2027-01-10', feb = '2027-02-10', mar = '2027-03-10', apr = '2027-04-10';
  let d = perScadenza(impostaConto(datiVuoti(), { saldoCents: 300000, data: '2027-01-01', sogliaCents: 0 }, gen));
  d = aggiungiRicorrenza(d, ric({ id: 'fisse', titolo: 'Affitto e bollette', importoCents: 50000, categoria: 'Casa', inizio: '2027-01-02' }), gen);
  d = aggiungiImpegno(d, { id: 'bollo', titolo: 'Bollo', importoCents: 18000, categoria: 'Trasporti', inizio: '2027-09-15', ogniMesi: 12 }, gen);
  d = aggiungiImpegno(d, { id: 'ass', titolo: 'Assicurazione', importoCents: 40000, categoria: 'Trasporti', inizio: '2027-10-15', ogniMesi: 12 }, gen);
  const paga = (dati, chiave, oggiMese) => pagaScadenza(dati, 'fisse', chiave, oggiMese, `p${chiave}`);
  // Gennaio: 500 oppure 500 + 20 + 40 = 560.
  let f = fabbisognoMese(d, gen);
  assert.deepEqual([f.speseCents, f.accantonamentoCents, f.totaleCents], [50000, 6000, 56000]);
  assert.deepEqual(f.accantonamenti.map(v => [v.titolo, v.quotaCents, v.rateRimaste]), [['Bollo', 2000, 9], ['Assicurazione', 4000, 10]]);
  d = accantonaQuote(paga(d, '2027-01-02', gen), gen, 'q-gen');
  // Febbraio: stesse quote, si accantona di nuovo.
  d = paga(d, '2027-02-02', feb);
  assert.equal(fabbisognoMese(d, feb).accantonamentoCents, 6000);
  d = accantonaQuote(d, feb, 'q-feb');
  // Marzo: solo spese fisse. Totale 500, nessuna quota da versare, il fondo (120) resta intatto.
  d = paga(d, '2027-03-02', mar);
  d = scegliSoloSpese(d, mar, true);
  assert.equal(meseSoloSpese(d, '2027-03'), true);
  f = fabbisognoMese(d, mar);
  assert.deepEqual([f.soloSpese, f.speseCents, f.accantonamentoCents, f.totaleCents, f.restaCents], [true, 50000, 0, 50000, 0]);
  assert.equal(pianoAccantonamenti(d, mar).daVersareCents, 0);
  assert.throws(() => accantonaQuote(d, mar, 'q-mar'), /in linea/);
  // Le quote successive salgono: bollo (180 − 40) / 6 (apr–set), assicurazione (400 − 80) / 7 (apr–ott).
  const aprile = fabbisognoMese(d, mar, '2027-04');
  assert.deepEqual(aprile.accantonamenti.map(v => [v.titolo, v.quotaCents]), [['Bollo', Math.ceil(14000 / 6)], ['Assicurazione', Math.ceil(32000 / 7)]]);
  // Annullare la scelta riporta le quote di marzo.
  assert.equal(fabbisognoMese(scegliSoloSpese(d, mar, false), mar).accantonamentoCents, Math.ceil(14000 / 7) + Math.ceil(32000 / 8));
  assert.equal(scegliSoloSpese(d, mar, false).soloSpese, undefined, 'campo tolto quando non serve più');
  // Aprile: si torna ad accantonare con le quote ricalcolate.
  d = paga(d, '2027-04-02', apr);
  assert.equal(fabbisognoMese(d, apr).accantonamentoCents, Math.ceil(14000 / 6) + Math.ceil(32000 / 7));
  d = accantonaQuote(d, apr, 'q-apr');
  // Storico come nello schema: scelta e saldo dei fondi a fine mese.
  assert.deepEqual(storicoPiano(d, apr).map(r => [r.mese, r.scelta, r.saldoFondiCents]), [
    ['2027-01', 'accantonato', 6000], ['2027-02', 'accantonato', 12000], ['2027-03', 'solo-spese', 12000],
    ['2027-04', 'accantonato', 12000 + Math.ceil(14000 / 6) + Math.ceil(32000 / 7)],
  ]);
  // Fattibilità a tre livelli: entrate che coprono solo le spese fisse suggeriscono «solo spese».
  const conStip = c => aggiungiRicorrenza(d, ric({ id: 'stip', tipo: 'entrata', titolo: 'Stipendio', importoCents: c, categoria: 'Stipendio', inizio: '2027-05-27' }), apr);
  assert.equal(fabbisognoMese(conStip(60000), apr, '2027-05').fattibilita.stato, 'fattibile');
  assert.equal(fabbisognoMese(conStip(52000), apr, '2027-05').fattibilita.stato, 'solo-spese');
  assert.equal(fabbisognoMese(conStip(40000), apr, '2027-05').fattibilita.stato, 'non-fattibile');
  // Dati: mesi futuri o malformati rifiutati; backup v5 con la scelta ripristinato senza perdite.
  assert.throws(() => validaDati({ ...d, soloSpese: ['2027-05'] }, apr), /solo spese/);
  assert.throws(() => validaDati({ ...d, soloSpese: ['2027-3'] }, apr), /solo spese/);
  assert.deepEqual(migraDati(JSON.parse(JSON.stringify(d)), apr).soloSpese, ['2027-03']);
});

test('dati di esempio: validi per ogni giorno dell’anno, nessuna scadenza da confermare, piano fattibile', () => {
  for (let i = 0; i < 366; i += 1) {
    const oggiProva = new Date(Date.UTC(2027, 0, 1 + i)).toISOString().slice(0, 10);
    const d = datiEsempio(oggiProva);
    validaDati(d, oggiProva);
    assert.equal(d.esempio, true);
    assert.equal(scadenzeAperte(d, oggiProva, oggiProva).length, 0, oggiProva);
    assert.equal(fabbisognoMese(d, oggiProva).fattibilita.stato, 'fattibile', oggiProva);
  }
  const d = datiEsempio(oggi);
  assert.deepEqual(migraDati(JSON.parse(JSON.stringify(d)), oggi).esempio, true, 'il backup conserva l’indicatore');
  assert.throws(() => validaDati({ ...d, esempio: false }, oggi), /esempio/);
});

// ---- Motore per spese future certe: orizzonte, ritardo, avanzi, correzioni ----
test('spese certe lontane: una spesa fra 3 anni resta nel piano con la sua quota', () => {
  const d = aggiungiImpegno(conConto(), { id: 'auto', titolo: 'Auto nuova', importoCents: 900000, categoria: 'Trasporti', inizio: '2029-06-30', ogniMesi: 0 }, oggi);
  const [v] = pianoAccantonamenti(d, oggi).impegni;
  // Da novembre 2026 a giugno 2029 compresi: 32 quote.
  assert.deepEqual([v.stato, v.prossima, v.mesi, v.quotaCents], ['da-versare', '2029-06-30', 32, Math.ceil(900000 / 32)]);
  assert.equal(fabbisognoMese(d, oggi).accantonamentoCents, Math.ceil(900000 / 32));
  assert.equal(prossimaData(d, d.ricorrenze[0], oggi), '2029-06-30');
});

test('spese quotidiane (benzina, svago, spesa) non cambiano mai la quota da accantonare', () => {
  let d = aggiungiImpegno(conConto(500000), impegno(), oggi);
  const prima = fabbisognoMese(d, oggi);
  for (const [id, categoria, cents] of [['b', 'Trasporti', 7000], ['s', 'Svago', 25000], ['a', 'Spesa alimentare', 18000], ['x', 'Altro', 400000]]) {
    d = aggiungiMovimento(d, { id, tipo: 'spesa', importoCents: cents, categoria, data: oggi }, oggi);
  }
  const dopo = fabbisognoMese(d, oggi);
  assert.equal(dopo.accantonamentoCents, prima.accantonamentoCents);
  assert.equal(dopo.speseCents, prima.speseCents, 'le spese correnti non sono «spese del mese» programmate');
  assert.equal(pianoAccantonamenti(d, oggi).impegni[0].quotaCents, prima.accantonamenti[0].quotaCents);
  assert.equal(saldoAttuale(d), 500000 - 450000, 'pesano solo sul saldo reale');
});

test('ritardo: rispetto a quote costanti dall’ingresso nel piano; il mese saltato si vede come ritardo', () => {
  // Bollo 180 € a settembre, nel piano da gennaio: 9 quote da 20 €.
  const gen = '2027-01-10';
  let d = perScadenza(impostaConto(datiVuoti(), { saldoCents: 300000, data: '2027-01-01', sogliaCents: 0 }, gen));
  d = aggiungiImpegno(d, { id: 'bollo', titolo: 'Bollo', importoCents: 18000, categoria: 'Trasporti', inizio: '2027-09-15', ogniMesi: 12 }, gen);
  assert.equal(d.ricorrenze[0].pianoDal, gen);
  let v = pianoAccantonamenti(d, gen).impegni[0];
  assert.deepEqual([v.attesoCents, v.ritardoCents, v.coperturaPercento], [0, 0, 0], 'appena creato: nessun ritardo');
  d = accantonaQuote(d, gen, 'q1');
  // Marzo senza aver versato a febbraio: attesi 2 × 20 = 40, nel fondo 20 → ritardo 20.
  v = pianoAccantonamenti(d, '2027-03-05').impegni[0];
  assert.deepEqual([v.attesoCents, v.ritardoCents, v.coperturaPercento], [4000, 2000, 11]);
  // Ricorrente: dal secondo ciclo il ritardo si misura dal mese dopo la scadenza precedente.
  let r = aggiungiImpegno(conConto(), { id: 'ass', titolo: 'Ass', importoCents: 120000, categoria: 'Trasporti', inizio: '2026-06-15', ogniMesi: 12 }, oggi);
  r = { ...r, ricorrenze: r.ricorrenze.map(x => { const { pianoDal, ...resto } = x; return resto; }) };
  v = pianoAccantonamenti(r, oggi).impegni[0];
  // Ciclo lug 2026 – giu 2027 (12 mesi), a novembre ne sono passati 4: attesi 400 €.
  assert.deepEqual([v.prossima, v.attesoCents, v.ritardoCents], ['2027-06-15', 40000, 40000]);
  // Prima scadenza senza data di ingresso nel piano (dati precedenti): ritardo non stimabile.
  const vecchio = { ...aggiungiImpegno(conConto(), impegno(), oggi) };
  vecchio.ricorrenze = vecchio.ricorrenze.map(x => { const { pianoDal, ...resto } = x; return resto; });
  assert.equal(pianoAccantonamenti(vecchio, oggi).impegni[0].ritardoCents, null);
  assert.throws(() => validaDati({ ...vecchio, ricorrenze: [{ ...ric(), pianoDal: oggi }] }, oggi), /inizio del piano/);
});

test('una tantum pagata con avanzo: resta visibile e si rimette nel saldo con un tocco', () => {
  let d = aggiungiImpegno(conConto(100000), { id: 'tari', titolo: 'TARI', importoCents: 20000, categoria: 'Casa', inizio: '2026-11-20', ogniMesi: 0, giaAccantonatoCents: 25000, idAccantonato: 'g' }, oggi);
  d = pagaScadenza(d, 'tari', '2026-11-20', oggi, 'p');
  const v = pianoAccantonamenti(d, oggi).impegni[0];
  assert.deepEqual([v.stato, v.avanzoCents], ['concluso', 5000]);
  const saldoPrima = saldoAttuale(d);
  d = liberaFondo(d, 'tari', oggi, 'lib');
  assert.equal(saldoAttuale(d), saldoPrima + 5000);
  assert.equal(pianoAccantonamenti(d, oggi).impegni[0].avanzoCents, 0);
  assert.throws(() => liberaFondo(d, 'tari', oggi, 'lib2'), /niente/);
});

test('correzioni: data di una spesa saltuaria spostabile; pagamento corretto aggiorna il prelievo dal fondo', () => {
  let d = aggiungiImpegno(conConto(100000), { id: 'imu', titolo: 'IMU', importoCents: 50000, categoria: 'Casa', inizio: '2027-06-16', ogniMesi: 0 }, oggi);
  d = modificaRicorrenza(d, 'imu', { inizio: '2027-07-31' }, oggi);
  assert.equal(pianoAccantonamenti(d, oggi).impegni[0].prossima, '2027-07-31');
  // Pagamento da 600 con 600 nel fondo, corretto a 450: il prelievo scende a 450 e 150 restano nel fondo.
  let p = aggiungiImpegno(conConto(100000), { id: 'ass', titolo: 'Ass', importoCents: 60000, categoria: 'Trasporti', inizio: '2026-11-17', ogniMesi: 12, giaAccantonatoCents: 60000, idAccantonato: 'g' }, oggi);
  p = pagaScadenza(p, 'ass', '2026-11-17', oggi, 'pag');
  const pagamento = p.movimenti.find(m => m.id === 'pag');
  p = modificaMovimento(p, { ...pagamento, importoCents: 45000 }, oggi);
  assert.equal(p.movimenti.find(m => m.id === 'pag:fondo').importoCents, 45000);
  assert.deepEqual(fondi(p.movimenti), [{ nome: 'Ass', cents: 15000 }]);
  // Corretto a 700: il fondo copre fino a 600, il resto esce dal saldo.
  p = modificaMovimento(p, { ...pagamento, importoCents: 70000 }, oggi);
  assert.equal(p.movimenti.find(m => m.id === 'pag:fondo').importoCents, 60000);
  assert.deepEqual(fondi(p.movimenti), []);
});

test('limiti chiusi: una tantum con data passata rifiutata; togliere dal piano può rimettere il fondo nel saldo', () => {
  assert.throws(() => aggiungiImpegno(conConto(), { id: 'x', titolo: 'Vecchia', importoCents: 1000, categoria: 'Casa', inizio: '2026-11-17', ogniMesi: 0 }, oggi), /da oggi in poi/);
  assert.equal(aggiungiImpegno(conConto(), { id: 'x', titolo: 'Oggi', importoCents: 1000, categoria: 'Casa', inizio: oggi, ogniMesi: 0 }, oggi).ricorrenze.length, 1);
  assert.equal(aggiungiImpegno(conConto(), impegno({ inizio: '2026-03-15' }), oggi).ricorrenze.length, 1, 'ricorrente iniziata in passato: ammessa');
  const d = aggiungiImpegno(conConto(100000), impegno({ giaAccantonatoCents: 20000, idAccantonato: 'g' }), oggi);
  assert.equal(fondoDi(d, 'rca'), 20000);
  const resta = togliImpegno(d, 'rca', oggi);
  assert.deepEqual(fondi(resta.movimenti), [{ nome: 'Assicurazione auto', cents: 20000 }]);
  assert.equal(saldoAttuale(resta), 80000);
  const libero = togliImpegno(d, 'rca', oggi, 'lib');
  assert.deepEqual(fondi(libero.movimenti), []);
  assert.equal(saldoAttuale(libero), 100000);
  assert.equal(libero.ricorrenze[0].fondo, undefined); assert.equal(libero.ricorrenze[0].pianoDal, undefined);
});

// Fix audit 1: i fondi possono restare sullo stesso conto della banca.
test('fondi sullo stesso conto: il confronto con la banca e il nuovo saldo li comprendono', () => {
  let d = aggiungiMovimento(conConto(100000), mov({ id: 'q', tipo: 'risparmio', importoCents: 8000, categoria: 'Auto', data: '2026-11-16' }), oggi);
  assert.equal(saldoAttuale(d), 92000);
  assert.equal(d.conto.fondiSulConto, undefined, 'dati esistenti: scelta non ancora fatta');
  assert.equal(confrontaConBanca(d, 100000, oggi).differenzaCents, 8000, 'senza scelta: comportamento precedente (fondi altrove)');
  d = impostaFondiSulConto(d, true, oggi);
  const c = confrontaConBanca(d, 100000, oggi);
  assert.deepEqual([c.appCents, c.differenzaCents, c.fondiCents, c.fondiSulConto], [100000, 0, 8000, true], 'la banca mostra saldo + fondi: coincide');
  assert.equal(saldoInBanca(d), 100000);
  assert.equal(allineaConBanca(d, 100000, 'conferma', oggi).conto.verificato, oggi);
  const nuovo = allineaConBanca(d, 90000, 'saldo', oggi);
  assert.deepEqual([nuovo.conto.saldoCents, saldoAttuale(nuovo), nuovo.conto.fondiSulConto], [82000, 82000, true], 'nuovo saldo = banca − fondi; la scelta resta');
  const corretto = impostaConto(d, { saldoCents: 95000, data: oggi, sogliaCents: 0, daBanca: true }, oggi);
  assert.equal(saldoAttuale(corretto), 87000, 'Correggi il saldo: la cifra della banca comprende i fondi');
  assert.equal(saldoAttuale(impostaConto(d, { saldoCents: 95000, data: oggi, sogliaCents: 0 }, oggi)), 95000, 'senza daBanca: saldo disponibile così com’è');
  const altrove = impostaFondiSulConto(d, false, oggi);
  assert.equal(confrontaConBanca(altrove, 92000, oggi).differenzaCents, 0, 'fondi su un altro conto: la banca mostra solo il disponibile');
  assert.equal(totaleFondi(d.movimenti), 8000);
  assert.throws(() => impostaFondiSulConto(datiVuoti(), true, oggi), /Imposta prima/);
  assert.throws(() => validaDati({ ...d, conto: { ...d.conto, fondiSulConto: 'si' } }, oggi), /fondi non valida/);
  assert.throws(() => validaDati({ ...d, conto: { ...d.conto, altro: 1 } }, oggi), /Saldo del conto non valido/);
});

// Fix audit 2: una scadenza di un impegno compresa nel saldo inserito deve usare il fondo.
test('impegno pagato fuori dall’app e compreso nel nuovo saldo: il fondo viene usato e il ciclo dopo riparte', () => {
  let d = impostaConto(datiVuoti(), { saldoCents: 100000, data: '2026-10-01', sogliaCents: 0 }, '2026-10-01');
  d = aggiungiImpegno(d, { id: 'rata', titolo: 'Rata', importoCents: 12000, categoria: 'Altro', inizio: '2026-11-10', ogniMesi: 12, giaAccantonatoCents: 6000, idAccantonato: 'g' }, '2026-10-01');
  d = aggiungiMovimento(d, mov({ id: 'q2', tipo: 'risparmio', importoCents: 6000, categoria: 'Rata', data: '2026-11-01' }), oggi);
  assert.deepEqual(scadenzeNelSaldo(d, '2026-11-15').map(s => [s.serieId, s.chiave, s.importoCents]), [['rata', '2026-11-10', 12000]]);
  assert.deepEqual(scadenzeNelSaldo(d, '2026-11-09'), [], 'prima della scadenza: niente');
  const nuovo = impostaConto(d, { saldoCents: 70000, data: '2026-11-15', sogliaCents: 0 }, oggi);
  const id = idNelSaldo('rata', '2026-11-10');
  const pagamento = nuovo.movimenti.find(m => m.id === id), prelievo = nuovo.movimenti.find(m => m.id === `${id}:fondo`);
  assert.deepEqual([pagamento.tipo, pagamento.importoCents, pagamento.data, pagamento.serieId, pagamento.chiave], ['spesa', 12000, '2026-11-10', 'rata', '2026-11-10']);
  assert.deepEqual([prelievo.tipo, prelievo.importoCents, prelievo.categoria], ['prelievo', 12000, 'Rata']);
  assert.equal(saldoAttuale(nuovo), 70000, 'pagamento e prelievo sono prima del saldo: lo lasciano com’è');
  assert.equal(fondoDi(nuovo, 'rata'), 0);
  const v = pianoAccantonamenti(nuovo, oggi).impegni[0];
  assert.equal(v.prossima, '2027-11-10');
  assert.notEqual(v.stato, 'coperto', 'il ciclo dopo non risulta più coperto');
  assert.ok(v.quotaCents > 0);
  assert.deepEqual(pianoAccantonamenti(nuovo, oggi).nelSaldo, []);
  // Una seconda impostazione del saldo non chiude due volte.
  assert.equal(impostaConto(nuovo, { saldoCents: 70000, data: oggi, sogliaCents: 0 }, oggi).movimenti.length, nuovo.movimenti.length);
});

test('scadenze già nel saldo da versioni precedenti: segnalate, chiuse con il fondo, confronto con la banca coerente', () => {
  let d = impostaConto(datiVuoti(), { saldoCents: 100000, data: '2026-10-01', sogliaCents: 0 }, '2026-10-01');
  d = aggiungiImpegno(d, { id: 'rata', titolo: 'Rata', importoCents: 12000, categoria: 'Altro', inizio: '2026-11-15', ogniMesi: 12, giaAccantonatoCents: 12000, idAccantonato: 'g' }, '2026-10-01');
  // Stato prodotto dalla versione precedente: saldo spostato oltre la scadenza senza chiuderla.
  const vecchio = { ...d, conto: { ...d.conto, saldoCents: 70000, data: '2026-11-15', verificato: '2026-11-15', inclusi: [], fondiSulConto: true } };
  validaDati(vecchio, oggi);
  const piano = pianoAccantonamenti(vecchio, oggi);
  assert.deepEqual(piano.nelSaldo.map(s => s.chiave), ['2026-11-15']);
  assert.equal(piano.impegni[0].stato, 'coperto', 'prima della correzione: coperto senza esserlo');
  const c = confrontaConBanca(vecchio, 70000, oggi);
  assert.equal(c.differenzaCents, 0, 'il confronto considera già il fondo usato');
  assert.equal(c.nelSaldo.length, 1);
  const chiuso = chiudiScadenzeNelSaldo(vecchio, oggi);
  assert.equal(fondoDi(chiuso, 'rata'), 0);
  assert.equal(saldoAttuale(chiuso), 70000);
  const id = idNelSaldo('rata', '2026-11-15');
  assert.ok(chiuso.conto.inclusi.includes(id) && chiuso.conto.inclusi.includes(`${id}:fondo`), 'movimenti del giorno del saldo: già compresi');
  assert.throws(() => chiudiScadenzeNelSaldo(chiuso, oggi), /Nessuna scadenza/);
  const allineato = allineaConBanca(vecchio, 70000, 'conferma', oggi);
  assert.equal(fondoDi(allineato, 'rata'), 0, 'anche confermando il confronto la scadenza viene chiusa');
  // Scadenze prima dell'ingresso nel piano non toccano il fondo.
  let r = impostaConto(datiVuoti(), { saldoCents: 100000, data: '2026-09-01', sogliaCents: 0 }, '2026-09-01');
  r = aggiungiImpegno(r, { id: 'ass', titolo: 'Assicurazione', importoCents: 50000, categoria: 'Altro', inizio: '2025-11-05', ogniMesi: 12 }, '2026-11-10');
  assert.deepEqual(scadenzeNelSaldo(r, oggi), [], 'la rata del 5 novembre precede pianoDal');
});

// Fix audit 5: le spese di tutti i giorni pesano sul verdetto (mai sulla quota).
test('fattibilità: la media delle spese di tutti i giorni riduce le entrate solo nel verdetto', () => {
  const base = scenarioVersamento({ stipendioCents: 120000 });
  assert.equal(fabbisognoMese(base, oggi, '2026-12').fattibilita.stato, 'fattibile', 'senza storico: come prima');
  let d = base;
  // Agosto (primo mese, parziale: escluso), settembre 400 €, ottobre 300 + 100 «Non registrato», novembre (in corso: escluso).
  const spese = [['ago', '2026-08-28', 90000], ['set', '2026-09-10', 40000], ['ott', '2026-10-05', 30000], ['nr', '2026-10-20', 10000], ['nov', '2026-11-02', 99900]];
  for (const [id, data, importoCents] of spese) d = aggiungiMovimento(d, mov({ id, data, importoCents, categoria: id === 'nr' ? 'Non registrato' : 'Spesa' }), oggi);
  d = pagaScadenza(d, 'affitto', '2026-11-05', oggi, 'pag-escluso');
  assert.deepEqual(speseCorrentiMedie(d, oggi), { mediaCents: 40000, mesi: 2 }, 'settembre e ottobre: agosto parziale e novembre in corso esclusi');
  const f = fabbisognoMese(d, oggi, '2026-12');
  assert.equal(f.totaleCents, fabbisognoMese(base, oggi, '2026-12').totaleCents, 'la cifra da versare non cambia');
  assert.deepEqual(f.fattibilita, { stato: 'solo-spese', entrateCents: 120000, speseCorrentiCents: 40000, mesiSpeseCorrenti: 2, scartoCents: -10000 });
  // Un solo mese di movimenti (in corso): nessuna media.
  assert.equal(speseCorrentiMedie(aggiungiMovimento(datiVuoti(), mov({ data: '2026-11-02' }), oggi), oggi), null);
  // Solo il primo mese completo: si usa quello.
  assert.deepEqual(speseCorrentiMedie(aggiungiMovimento(datiVuoti(), mov({ data: '2026-10-02', importoCents: 5000 }), oggi), oggi), { mediaCents: 5000, mesi: 1 });
});

// Fix audit 3: un versamento oltre la quota abbassa le rate seguenti invece di accorciare il piano.
test('versamento in più: le quote dei mesi successivi scendono in modo uniforme', () => {
  let d = aggiungiImpegno(conConto(300000, { sogliaCents: 0 }), impegno({ importoCents: 60000, inizio: '2027-05-10', ogniMesi: 12 }), oggi);
  const prima = pianoAccantonamenti(d, oggi).impegni[0];
  assert.equal(prima.quotaCents, 8572, '600 € in 7 quote');
  d = accantonaQuote(d, oggi, 'q');
  d = aggiungiMovimento(d, mov({ id: 'extra', tipo: 'risparmio', importoCents: 20000, categoria: d.ricorrenze[0].fondo, data: oggi }), oggi);
  const dopo = pianoAccantonamenti(d, oggi).impegni[0];
  assert.equal(dopo.quotaCents, 5238, 'restano 314,28 € in 6 quote');
  const mesi = ['2026-12', '2027-01', '2027-02', '2027-03', '2027-04', '2027-05'].map(m => fabbisognoMese(d, oggi, m).accantonamentoCents);
  assert.ok(mesi.every(q => q >= 5237 && q <= 5238), `quote uniformi: ${mesi}`);
  assert.equal(mesi.reduce((t, q) => t + q, 0), 60000 - 8572 - 20000);
});

// Fix audit 4: cifra costante per tutti gli impegni.
function scenarioTreImpegni() {
  let d = conConto(500000, { sogliaCents: 0 });
  d = aggiungiImpegno(d, impegno({ id: 'bollo', titolo: 'Bollo', importoCents: 30000, inizio: '2027-02-05', ogniMesi: 12 }), oggi);
  d = aggiungiImpegno(d, impegno({ id: 'ass', titolo: 'Assicurazione', importoCents: 60000, inizio: '2027-06-10', ogniMesi: 12 }), oggi);
  return aggiungiImpegno(d, impegno({ id: 'tari', titolo: 'TARI', importoCents: 40000, inizio: '2027-11-30', ogniMesi: 12 }), oggi);
}
test('cifra costante: totale mensile stabile, ogni scadenza coperta in tempo, mai sotto la media a regime', () => {
  const perScadenza = scenarioTreImpegni();
  const d = impostaQuoteCostanti(perScadenza, true, oggi);
  assert.equal(d.quoteCostanti, true);
  const mesi = Array.from({ length: 12 }, (_, i) => spostaMese('2026-11', i));
  const variabile = mesi.map(m => fabbisognoMese(perScadenza, oggi, m).accantonamentoCents);
  const costante = mesi.map(m => fabbisognoMese(d, oggi, m).accantonamentoCents);
  const escursione = a => Math.max(...a) - Math.min(...a);
  assert.ok(escursione(costante) < escursione(variabile) / 3, `più stabile: ${costante} contro ${variabile}`);
  const regime = pianoAccantonamenti(d, oggi).regimeCents;
  assert.ok(costante.every(q => q >= regime - 12), 'mai sotto la media a regime (salvo arrotondamenti)');
  // Prima della scadenza che decide la cifra (giugno) la cifra non cambia, salvo un centesimo.
  assert.ok(escursione(costante.slice(0, 8)) <= 1, `${costante.slice(0, 8)}`);
  // Nessuna scadenza dei prossimi 3 anni resta scoperta.
  const { perImpegno, cifre } = simulaCostante(d, oggi, '2029-12-31');
  for (const { cicli, eventi } of perImpegno.values()) {
    assert.ok(cicli.length >= 3);
    assert.ok(cicli.every(c => c.copertoCents === c.importoCents), 'tutte coperte dal fondo');
    assert.ok(eventi.filter(e => !e.quota).every(e => e.cents === 0));
  }
  assert.equal(cifre.get('2026-11'), costante[0]);
  // Piano e Home: stessa cifra, va prima alla scadenza più vicina, niente ritardo «a quote costanti».
  const p = pianoAccantonamenti(d, oggi);
  assert.deepEqual([p.quoteCostanti, p.cifraMeseCents, p.quotaMeseCents, p.daVersareCents], [true, costante[0], costante[0], costante[0]]);
  const bollo = p.impegni.find(v => v.ricorrenza.id === 'bollo');
  assert.ok(bollo.daVersareCents > 0 && bollo.ritardoCents === null);
  assert.equal(p.impegni.reduce((t, v) => t + v.daVersareCents, 0), costante[0]);
  // Accantona: la cifra del mese è fatta, quella del mese prossimo non sale.
  const fatto = accantonaQuote(d, oggi, 'q');
  const dopo = pianoAccantonamenti(fatto, oggi);
  assert.deepEqual([dopo.daVersareCents, dopo.versatoMeseCents, dopo.cifraProssimaCents], [0, costante[0], p.cifraProssimaCents]);
  // La proiezione della Home usa le stesse quote.
  assert.equal(quadro(d, oggi, 3).quoteCents, costante.slice(0, 4).reduce((t, q) => t + q, 0));
  // Si torna al modo per scadenza.
  assert.equal(impostaQuoteCostanti(d, false, oggi).quoteCostanti, false, 'scelta esplicita: resta salvata');
  assert.throws(() => validaDati({ ...d, quoteCostanti: 'si' }, oggi), /Modo delle quote/);
});
test('cifra costante: mese «solo spese fisse» e scadenza passata non pagata', () => {
  const d = impostaQuoteCostanti(scenarioTreImpegni(), true, oggi);
  const saltato = scegliSoloSpese(d, oggi, true);
  const p = pianoAccantonamenti(saltato, oggi);
  assert.deepEqual([p.cifraMeseCents, p.daVersareCents], [0, 0]);
  assert.ok(p.cifraProssimaCents > pianoAccantonamenti(d, oggi).cifraProssimaCents, 'saltare un mese alza la cifra dopo');
  // Scadenza già passata e non pagata: niente quota, la parte non coperta è spesa del mese.
  let r = impostaConto(datiVuoti(), { saldoCents: 100000, data: '2026-11-01', sogliaCents: 0 }, '2026-11-01');
  r = aggiungiImpegno(r, impegno({ id: 'rata', titolo: 'Rata', importoCents: 12000, inizio: '2026-11-10', ogniMesi: 12, giaAccantonatoCents: 2000, idAccantonato: 'g' }), '2026-11-01');
  r = impostaQuoteCostanti(r, true, oggi);
  const f = fabbisognoMese(r, oggi);
  assert.deepEqual(f.spese.filter(v => v.scoperto).map(v => [v.chiave, v.importoCents]), [['2026-11-10', 10000]]);
  assert.equal(pianoAccantonamenti(r, oggi).impegni[0].stato, 'urgente');
});

// Sviluppo 4: importi che crescono.
test('aumento annuo: le scadenze successive crescono, il piano ne tiene conto, si toglie', () => {
  let d = aggiungiImpegno(conConto(300000, { sogliaCents: 0 }), impegno(), oggi);
  d = modificaRicorrenza(d, 'rca', { aumentoAnnuo: 5 }, oggi);
  const r = d.ricorrenze[0];
  assert.deepEqual([r.aumentoAnnuo, r.aumentoDal], [5, '2027-03-15'], 'l’importo vale per la prossima scadenza');
  assert.deepEqual(['2027-03-15', '2028-03-15', '2029-03-15'].map(k => importoOccorrenza(r, k)), [60000, 63000, 66150]);
  const { cicli } = simulaImpegno(d, r, oggi, '2029-04-01');
  assert.deepEqual(cicli.map(c => c.importoCents), [60000, 63000, 66150]);
  assert.equal(cicli[1].quotaCents, 5250, '630 € in 12 quote');
  // Cambiando l'importo, l'aumento riparte dalla prossima scadenza.
  const corretto = modificaRicorrenza(d, 'rca', { importoCents: 62000 }, oggi).ricorrenze[0];
  assert.deepEqual([importoOccorrenza(corretto, '2027-03-15'), importoOccorrenza(corretto, '2028-03-15')], [62000, 65100]);
  const senza = modificaRicorrenza(d, 'rca', { aumentoAnnuo: null }, oggi).ricorrenze[0];
  assert.deepEqual([senza.aumentoAnnuo, senza.aumentoDal, importoOccorrenza(senza, '2028-03-15')], [undefined, undefined, 60000]);
  assert.throws(() => modificaRicorrenza(d, 'rca', { aumentoAnnuo: 31 }, oggi), /Aumento annuo/);
  const entrata = aggiungiRicorrenza(conConto(), ric({ id: 'st', tipo: 'entrata', titolo: 'Stipendio', categoria: 'Stipendio' }), oggi);
  assert.throws(() => modificaRicorrenza(entrata, 'st', { aumentoAnnuo: 3 }, oggi), /solo per spese che si ripetono/);
  const unaTantum = aggiungiImpegno(conConto(), impegno({ id: 'u', ogniMesi: 0 }), oggi);
  assert.throws(() => modificaRicorrenza(unaTantum, 'u', { aumentoAnnuo: 3 }, oggi), /solo per spese che si ripetono/);
});

test('pagato più del previsto: proposta di usare l’importo per le prossime scadenze', () => {
  // Mensile già iniziata: il 20/10 è nel saldo, si paga in anticipo il 20/11 e si corregge l'importo.
  let d = aggiungiRicorrenza(conConto(), ric({ inizio: '2026-10-20' }), oggi);
  d = pagaScadenza(d, 'netflix', '2026-11-20', oggi, 'p1');
  assert.equal(propostaNuovoImporto(d, 'p1', oggi), null, 'stesso importo: niente proposta');
  d = modificaMovimento(d, { ...d.movimenti[0], importoCents: 1599 }, oggi);
  assert.deepEqual(propostaNuovoImporto(d, 'p1', oggi), { serieId: 'netflix', titolo: 'Netflix', previstoCents: 1399, pagatoCents: 1599, prossima: '2026-12-20', prossimoCents: 1399, nuovoCents: 1599 });
  const nuovo = usaImportoPagato(d, 'p1', oggi);
  assert.equal(importoOccorrenza(nuovo.ricorrenze[0], '2026-12-20'), 1599);
  assert.equal(propostaNuovoImporto(nuovo, 'p1', oggi), null, 'già usato');
  // Una scadenza precedente ancora da confermare tiene il suo importo.
  let e = aggiungiRicorrenza(conConto(), ric({ inizio: '2026-11-16' }), oggi);
  e = pagaScadenza(e, 'netflix', '2026-12-16', oggi, 'p2');
  e = usaImportoPagato(modificaMovimento(e, { ...e.movimenti[0], importoCents: 1599 }, oggi), 'p2', oggi);
  assert.deepEqual(['2026-11-16', '2027-01-16'].map(k => importoOccorrenza(e.ricorrenze[0], k)), [1399, 1599]);
  // Una tantum o movimento non collegato: nessuna proposta.
  const sciolto = aggiungiMovimento(conConto(), mov({ id: 'x' }), oggi);
  assert.equal(propostaNuovoImporto(sciolto, 'x', oggi), null);
  assert.throws(() => usaImportoPagato(sciolto, 'x', oggi), /non collegato/);
});

test('pagato più del previsto con aumento annuo: l’aumento riparte dall’importo pagato', () => {
  const marzo = '2027-03-20';
  let d = aggiungiImpegno(conConto(300000, { sogliaCents: 0 }), impegno({ giaAccantonatoCents: 60000, idAccantonato: 'g' }), oggi);
  d = modificaRicorrenza(d, 'rca', { aumentoAnnuo: 5 }, oggi);
  d = pagaScadenza(d, 'rca', '2027-03-15', marzo, 'p');
  d = modificaMovimento(d, { ...d.movimenti.find(m => m.id === 'p'), importoCents: 65000 }, marzo);
  const proposta = propostaNuovoImporto(d, 'p', marzo);
  assert.deepEqual([proposta.prossima, proposta.prossimoCents, proposta.nuovoCents], ['2028-03-15', 63000, 68250]);
  const r = usaImportoPagato(d, 'p', marzo).ricorrenze[0];
  assert.deepEqual([r.importoCents, r.aumentoDal, importoOccorrenza(r, '2028-03-15')], [65000, '2027-03-15', 68250]);
});

test('importo solo per una scadenza: il resto della serie non cambia, il piano lo usa, si ripristina', () => {
  let d = aggiungiImpegno(conConto(300000, { sogliaCents: 0 }), impegno(), oggi);
  d = impostaImportoScadenza(d, 'rca', '2028-03-15', 65000, oggi);
  const r = d.ricorrenze[0];
  assert.deepEqual(['2027-03-15', '2028-03-15', '2029-03-15'].map(k => importoOccorrenza(r, k)), [60000, 65000, 60000]);
  assert.deepEqual(prossimeScadenze(d, r, oggi, 3), [
    { chiave: '2027-03-15', importoCents: 60000, proprio: false }, { chiave: '2028-03-15', importoCents: 65000, proprio: true }, { chiave: '2029-03-15', importoCents: 60000, proprio: false }]);
  assert.equal(simulaImpegno(d, r, oggi, '2028-04-01').cicli[1].importoCents, 65000);
  // Prevale anche sull'aumento annuo.
  const conAumento = modificaRicorrenza(d, 'rca', { aumentoAnnuo: 5 }, oggi).ricorrenze[0];
  assert.deepEqual(['2028-03-15', '2029-03-15'].map(k => importoOccorrenza(conAumento, k)), [65000, 66150]);
  const ripristinato = impostaImportoScadenza(d, 'rca', '2028-03-15', null, oggi);
  assert.equal(ripristinato.ricorrenze[0].importi, undefined);
  assert.throws(() => impostaImportoScadenza(d, 'rca', '2028-03-16', 1000, oggi), /non trovata/);
  assert.throws(() => impostaImportoScadenza(d, 'rca', '2027-03-15', 0, oggi), /non valido/);
  const pagata = pagaScadenza(d, 'rca', '2027-03-15', '2027-03-20', 'p');
  assert.throws(() => impostaImportoScadenza(pagata, 'rca', '2027-03-15', 1000, '2027-03-20'), /già pagata/);
  const saltata = saltaScadenza(d, 'rca', '2027-03-15', oggi);
  assert.throws(() => impostaImportoScadenza(saltata, 'rca', '2027-03-15', 1000, oggi), /saltata/);
});

// Sviluppo 6: le quote si versano il giorno dello stipendio.
test('quote nel giorno dello stipendio: proiezione, scadenza prima dello stipendio, cifra costante, promemoria', () => {
  let d = aggiungiRicorrenza(conConto(100000, { sogliaCents: 0 }), ric({ id: 'st', tipo: 'entrata', titolo: 'Stipendio', importoCents: 150000, categoria: 'Stipendio', inizio: '2026-10-27' }), oggi);
  d = aggiungiRicorrenza(d, ric({ id: 'extra', tipo: 'entrata', titolo: 'Affitto box', importoCents: 10000, categoria: 'Altro', inizio: '2026-10-03' }), oggi);
  d = aggiungiImpegno(d, impegno({ id: 'bollo', titolo: 'Bollo', importoCents: 30000, inizio: '2027-01-05' }), oggi);
  const giorno = calendarioQuote(d);
  assert.deepEqual(giorno('2026-12'), { data: '2026-12-27', serieId: 'st' }, 'l’entrata mensile più grande');
  const { eventi } = simulaImpegno(d, d.ricorrenze.find(r => r.id === 'bollo'), oggi, '2027-02-01');
  // Novembre e dicembre il 27; a gennaio la scadenza (5) viene prima dello stipendio: la quota si anticipa al 5.
  assert.deepEqual(eventi.map(e => [e.data, e.cents]), [['2026-11-27', -10000], ['2026-12-27', -10000], ['2027-01-05', -10000], ['2027-01-05', 0]]);
  const q = quadro(d, oggi, 3);
  assert.equal(q.minimoData, '2026-11-27', 'il saldo scende quando arriva lo stipendio e si accantona, non oggi');
  const costante = simulaCostante(impostaQuoteCostanti(d, true, oggi), oggi, '2027-02-01').perImpegno.get('bollo').eventi;
  assert.deepEqual(costante.filter(e => e.quota).map(e => e.data), ['2026-11-27', '2026-12-27', '2027-01-05']);
  assert.deepEqual(pianoAccantonamenti(d, oggi).stipendio, { data: '2026-11-27', arrivato: false, titolo: 'Stipendio' });
  assert.equal(pianoAccantonamenti(d, '2026-11-28').stipendio.arrivato, true);
  const incassato = pagaScadenza(d, 'st', '2026-11-27', oggi, 'inc');
  assert.equal(pianoAccantonamenti(incassato, oggi).stipendio.arrivato, true, 'incassato in anticipo');
  // Senza entrate mensili: giorno 1, nessun promemoria.
  const senza = aggiungiImpegno(conConto(), impegno({ id: 'bollo', inizio: '2027-01-05' }), oggi);
  assert.deepEqual(simulaImpegno(senza, senza.ricorrenze[0], oggi, '2027-02-01').eventi.map(e => e.data), [oggi, '2026-12-01', '2027-01-01', '2027-01-05']);
  assert.equal(pianoAccantonamenti(senza, oggi).stipendio, null);
  // Scadenza già passata e non pagata nel mese: la quota resta oggi.
  const scaduta = aggiungiImpegno(aggiungiRicorrenza(impostaConto(datiVuoti(), { saldoCents: 100000, data: '2026-11-01', sogliaCents: 0 }, '2026-11-01'),
    ric({ id: 'st', tipo: 'entrata', titolo: 'Stipendio', importoCents: 150000, categoria: 'Stipendio', inizio: '2026-11-27' }), '2026-11-01'),
    impegno({ id: 'c', inizio: '2026-11-10', ogniMesi: 0 }), '2026-11-01');
  assert.deepEqual(simulaImpegno(scaduta, scaduta.ricorrenze[1], oggi, '2026-12-31').eventi.map(e => e.data), [oggi, oggi]);
});

// Sviluppo 7: fondo imprevisti.
test('fondo imprevisti: obiettivo suggerito, quote fino all’obiettivo, riprende dopo un prelievo, nei totali del piano', () => {
  let d = aggiungiRicorrenza(conConto(500000, { sogliaCents: 0 }), ric({ id: 'affitto', titolo: 'Affitto', importoCents: 80000, categoria: 'Casa', inizio: '2026-12-05' }), oggi);
  assert.deepEqual(suggerimentoImprevisti(d, oggi), { mesi: 3, speseMensiliCents: 80000, obiettivoCents: 240000, mensileCents: 20000 });
  assert.equal(pianoAccantonamenti(d, oggi).imprevisti, null);
  d = impostaImprevisti(d, { obiettivoCents: 240000, mensileCents: 20000 }, oggi);
  assert.deepEqual(d.imprevisti, { fondo: 'Fondo emergenze', obiettivoCents: 240000, mensileCents: 20000 });
  let p = pianoAccantonamenti(d, oggi);
  assert.deepEqual([p.imprevisti.quotaMeseCents, p.imprevisti.daVersareCents, p.daVersareCents, p.quotaMeseCents], [20000, 20000, 20000, 20000]);
  assert.equal(fabbisognoMese(d, oggi, '2026-12').accantonamenti.find(v => v.imprevisti).quotaCents, 20000);
  assert.equal(quadro(d, oggi, 3).quoteCents, 80000, 'nov, dic, gen, feb');
  d = accantonaQuote(d, oggi, 'q');
  p = pianoAccantonamenti(d, oggi);
  assert.deepEqual([p.imprevisti.fondoCents, p.imprevisti.daVersareCents, p.daVersareCents], [20000, 0, 0]);
  // Vicino all'obiettivo: solo quanto manca; raggiunto: niente quote.
  const quasi = aggiungiMovimento(d, mov({ id: 'v', tipo: 'risparmio', importoCents: 210000, categoria: 'Fondo emergenze', data: '2026-10-01' }), oggi);
  assert.deepEqual(simulaImprevisti(quasi, oggi, '2027-06-30').eventi.map(e => -e.cents), [10000], 'mancano 100 €: una quota a dicembre');
  const pieno = aggiungiMovimento(quasi, mov({ id: 'v2', tipo: 'risparmio', importoCents: 10000, categoria: 'Fondo emergenze', data: '2026-10-02' }), oggi);
  assert.deepEqual(simulaImprevisti(pieno, oggi, '2027-06-30').eventi, []);
  // Usato per un imprevisto: le quote riprendono.
  const usato = aggiungiMovimento(pieno, mov({ id: 'pr', tipo: 'prelievo', importoCents: 50000, categoria: 'Fondo emergenze', data: oggi }), oggi);
  assert.deepEqual(simulaImprevisti(usato, oggi, '2027-06-30').eventi.map(e => -e.cents), [20000, 20000, 10000]);
  // Mese «solo spese fisse»: niente quota.
  assert.equal(pianoAccantonamenti(scegliSoloSpese(impostaImprevisti(conConto(), { obiettivoCents: 100000, mensileCents: 10000 }, oggi), oggi, true), oggi).imprevisti.daVersareCents, 0);
  // Disattivato: il fondo resta tra i fondi.
  const tolto = togliImprevisti(d, oggi);
  assert.equal(tolto.imprevisti, undefined);
  assert.deepEqual(fondi(tolto.movimenti).find(f => f.nome === 'Fondo emergenze'), { nome: 'Fondo emergenze', cents: 20000 });
  assert.throws(() => impostaImprevisti(d, { obiettivoCents: 10000, mensileCents: 20000 }, oggi), /non può superare/);
  // Un impegno con lo stesso nome usa un fondo diverso.
  const omonimo = aggiungiImpegno(d, impegno({ id: 'fe', titolo: 'Fondo emergenze' }), oggi);
  assert.equal(omonimo.ricorrenze.find(r => r.id === 'fe').fondo, 'Fondo emergenze 2');
  assert.deepEqual(storicoPiano(d, oggi).at(-1).versatoCents, 20000);
});

// Sviluppo 5: mese non fattibile, cosa rimandare.
function scenarioStretto(affittoCents = 85000) {
  let d = conConto(100000, { sogliaCents: 0 });
  d = aggiungiRicorrenza(d, ric({ id: 'st', tipo: 'entrata', titolo: 'Stipendio', importoCents: 100000, categoria: 'Stipendio', inizio: '2026-11-27' }), oggi);
  d = aggiungiRicorrenza(d, ric({ id: 'aff', titolo: 'Affitto', importoCents: affittoCents, categoria: 'Casa', inizio: '2026-11-28' }), oggi);
  d = aggiungiImpegno(d, impegno({ id: 'bollo', titolo: 'Bollo', importoCents: 30000, inizio: '2026-12-20' }), oggi);
  d = aggiungiImpegno(d, impegno({ id: 'ass', titolo: 'Assicurazione', importoCents: 60000, inizio: '2027-10-10' }), oggi);
  return impostaImprevisti(d, { obiettivoCents: 200000, mensileCents: 5000 }, oggi);
}
test('mese non fattibile: propone di rimandare prima gli imprevisti, poi la scadenza più lontana, mai quelle vicine', () => {
  const d = scenarioStretto();
  // Spese 850 + bollo 150 + assicurazione 50 + imprevisti 50 = 1100 contro 1000 di entrate: mancano 100.
  assert.equal(fabbisognoMese(d, oggi).fattibilita.stato, 'solo-spese');
  const p = propostaRimando(d, oggi);
  assert.deepEqual([p.ids, p.mancaCents, p.risparmioCents, p.fattibile], [['imprevisti', 'ass'], 10000, 10000, true]);
  assert.deepEqual(p.voci.map(v => [v.titolo, v.oraCents, v.primaCents, v.dopoCents]), [['Fondo imprevisti', 5000, 5000, 5000], ['Assicurazione', 5000, 5000, 5455]]);
  const r = rimandaImpegni(d, oggi, p.ids);
  assert.deepEqual(r.rimandati, { '2026-11': ['imprevisti', 'ass'] });
  assert.equal(fabbisognoMese(r, oggi).fattibilita.stato, 'fattibile');
  const piano = pianoAccantonamenti(r, oggi);
  assert.deepEqual(piano.impegni.map(v => [v.ricorrenza.id, v.stato, v.daVersareCents]), [['bollo', 'urgente', 15000], ['ass', 'rimandato', 0]]);
  assert.deepEqual([piano.imprevisti.rimandato, piano.imprevisti.daVersareCents, piano.daVersareCents], [true, 0, 15000]);
  assert.equal(accantonaQuote(r, oggi, 'q').movimenti.filter(m => m.tipo === 'risparmio').length, 1, 'si accantona solo il bollo');
  assert.equal(storicoPiano(r, oggi).at(-1).scelta, 'in-parte');
  assert.equal(propostaRimando(r, oggi), null, 'già fattibile');
  // Annullare il rimando.
  assert.equal(rimandaImpegni(r, oggi, []).rimandati, undefined);
  // Il mese prossimo il rimando non vale più.
  assert.equal(pianoAccantonamenti(r, '2026-12-02').impegni.find(v => v.ricorrenza.id === 'ass').stato !== 'rimandato', true);
  // Se rimandare tutto il rimandabile non basta: nessuna proposta (resta «solo spese fisse»).
  assert.equal(propostaRimando(scenarioStretto(92000), oggi), null);
  // Fattibile o non fattibile nemmeno per le spese: nessuna proposta.
  assert.equal(propostaRimando(scenarioStretto(70000), oggi), null);
  assert.equal(propostaRimando(scenarioStretto(120000), oggi), null);
  assert.throws(() => rimandaImpegni(d, oggi, ['aff']), /solo impegni del piano/);
  assert.throws(() => validaDati({ ...r, rimandati: { '2027-01': ['ass'] } }, oggi), /rimandati non valido/);
});
test('rimando con la cifra costante: la parte dell’impegno rimandato non si versa', () => {
  const d = impostaQuoteCostanti(scenarioStretto(), true, oggi);
  const prima = pianoAccantonamenti(d, oggi);
  const r = rimandaImpegni(d, oggi, ['ass']);
  const dopo = pianoAccantonamenti(r, oggi);
  assert.equal(dopo.impegni.find(v => v.ricorrenza.id === 'ass').daVersareCents, 0);
  assert.ok(dopo.daVersareCents <= prima.daVersareCents);
});

// Sviluppo 8: spese che dai movimenti sembrano ripetersi.
test('spese ricorrenti non pianificate: annuali e semestrali dai movimenti, escluse le frequenti, le piccole, le pianificate e le ignorate', () => {
  let d = conConto(300000);
  const spese = [
    ['c1', '2025-10-03', 45000, 'Casa', 'Caldaia'], ['c2', '2026-10-10', 48000, 'Casa', 'Caldaia'],        // annuale, prossima ott 2027
    ['g1', '2026-03-05', 20000, 'Salute', 'Dentista'], ['g2', '2026-09-08', 21000, 'Salute', 'Dentista'],  // semestrale, prossima mar 2027
    ['p1', '2025-11-02', 30000, 'Svago', 'Palestra'], ['p2', '2026-11-04', 60000, 'Svago', 'Palestra'],    // importo troppo diverso
    ['x1', '2025-11-10', 5000, 'Trasporti', 'Revisione'], ['x2', '2026-11-12', 5000, 'Trasporti', 'Revisione'], // sotto 100 €
    ['nr1', '2025-11-01', 20000, 'Non registrato', ''], ['nr2', '2026-11-01', 20000, 'Non registrato', ''],
    ['u1', '2026-06-01', 25000, 'Altro', 'Multa'], // una sola volta: nessun suggerimento (e nessun errore)
  ];
  // Spesa alimentare da 120 € ogni mese: le ultime due sono a un mese di distanza.
  for (let i = 0; i < 13; i += 1) spese.push([`s${i}`, `${spostaMese('2025-11', i)}-15`, 12000, 'Spesa alimentare', '']);
  for (const [id, data, importoCents, categoria, nota] of spese) d = aggiungiMovimento(d, mov({ id, data, importoCents, categoria, ...(nota ? { nota } : {}) }), oggi);
  const s1 = speseRicorrentiNonPianificate(d, oggi);
  assert.deepEqual(s1.map(v => [v.titolo, v.ogniMesi, v.importoCents, v.ultima, v.prossima]), [
    ['Dentista', 6, 21000, '2026-09-08', '2027-03-08'], ['Caldaia', 12, 48000, '2026-10-10', '2027-10-10']]);
  assert.equal(s1[1].chiave, chiaveSuggerimento('Casa', 'Caldaia'));
  // Messa nel piano (o già coperta da una scadenza con lo stesso nome): non si propone più.
  const pianificata = aggiungiImpegno(d, impegno({ id: 'cal', titolo: 'Caldaia', categoria: 'Casa', importoCents: 48000, inizio: '2027-10-10' }), oggi);
  assert.deepEqual(speseRicorrentiNonPianificate(pianificata, oggi).map(v => v.titolo), ['Dentista']);
  // Ignorata: non si propone più.
  const ignorata = ignoraSuggerimento(d, s1[0].chiave, oggi);
  assert.deepEqual(ignorata.ignorati, [chiaveSuggerimento('Salute', 'Dentista')]);
  assert.deepEqual(speseRicorrentiNonPianificate(ignorata, oggi).map(v => v.titolo), ['Caldaia']);
  assert.deepEqual(ignoraSuggerimento(ignorata, s1[0].chiave, oggi).ignorati.length, 1, 'niente doppioni');
  assert.throws(() => validaDati({ ...d, ignorati: [] }, oggi), /ignorati non valido/);
  // Data passata: si sposta in avanti di una cadenza alla volta fino a oggi o dopo.
  const vecchia = aggiungiMovimento(aggiungiMovimento(conConto(), mov({ id: 'v1', data: '2024-05-01', importoCents: 30000, categoria: 'Casa', nota: 'Tende' }), oggi),
    mov({ id: 'v2', data: '2025-05-03', importoCents: 30000, categoria: 'Casa', nota: 'Tende' }), oggi);
  assert.equal(speseRicorrentiNonPianificate(vecchia, oggi)[0].prossima, '2027-05-03');
});

// Cifra costante predefinita per chi non ha ancora impegni.
test('modo delle quote: cifra costante dal primo impegno, chi ha già impegni o ha scelto resta com’è', () => {
  const vuoto = impostaConto(datiVuoti(), { saldoCents: 100000, data: '2026-11-15', sogliaCents: 0 }, oggi);
  assert.equal(aggiungiImpegno(vuoto, impegno(), oggi).quoteCostanti, true, 'primo impegno: cifra costante');
  const daScadenza = aggiungiRicorrenza(vuoto, ric({ id: 'bollo', titolo: 'Bollo', importoCents: 20000, ogniMesi: 12, inizio: '2027-02-01' }), oggi);
  assert.equal(preparaImpegno(daScadenza, 'bollo', oggi).quoteCostanti, true, 'anche mettendo nel piano una scadenza');
  // Utente esistente con impegni e nessuna scelta salvata: resta «per scadenza».
  const esistente = { ...aggiungiImpegno(vuoto, impegno(), oggi) };
  delete esistente.quoteCostanti;
  assert.equal(aggiungiImpegno(esistente, impegno({ id: 'altro', titolo: 'Altro' }), oggi).quoteCostanti, undefined);
  // Scelta esplicita «per scadenza»: resta anche ripartendo da zero impegni.
  assert.equal(aggiungiImpegno({ ...vuoto, quoteCostanti: false }, impegno(), oggi).quoteCostanti, false);
});

// Correzione A: nella media delle spese di tutti i giorni non entrano le spese già previste.
test('spese di tutti i giorni: escluse quelle nel piano o riconosciute come ricorrenti, restano gli imprevisti veri', () => {
  let d = conConto(300000);
  for (const [id, data, importoCents, categoria, nota] of [
    ['c0', '2025-10-03', 45000, 'Casa', 'Caldaia'], ['c1', '2026-10-10', 48000, 'Casa', 'Caldaia'],
    ['s1', '2026-09-10', 40000, 'Spesa alimentare', ''], ['s2', '2026-10-10', 40000, 'Spesa alimentare', ''], ['m', '2026-10-20', 15000, 'Altro', 'Multa'],
  ]) d = aggiungiMovimento(d, mov({ id, data, importoCents, categoria, ...(nota ? { nota } : {}) }), oggi);
  // Agosto, settembre, ottobre: spesa 400 + 400 e multa 150; la caldaia (riconosciuta annuale) non conta.
  assert.deepEqual(speseCorrentiMedie(d, oggi), { mediaCents: 31667, mesi: 3 });
  // Messa nel piano: non pesa due volte (quota + media).
  const pianificata = aggiungiImpegno(d, impegno({ id: 'cal', titolo: 'Caldaia', categoria: 'Casa', importoCents: 48000, inizio: '2027-10-10' }), oggi);
  assert.equal(speseCorrentiMedie(pianificata, oggi).mediaCents, 31667);
  // Segnata «Non si ripete»: è un imprevisto, torna nella media.
  assert.equal(speseCorrentiMedie(ignoraSuggerimento(d, chiaveSuggerimento('Casa', 'Caldaia'), oggi), oggi).mediaCents, 47667);
  // Una spesa grossa nella stessa categoria e con importo simile a una scadenza (registrata a mano invece di «Pagata»): esclusa.
  let e = aggiungiRicorrenza(conConto(), ric({ id: 'ass', titolo: 'Assicurazione', importoCents: 60000, categoria: 'Trasporti', ogniMesi: 12, inizio: '2027-09-01' }), oggi);
  e = aggiungiMovimento(aggiungiMovimento(e, mov({ id: 'a1', data: '2026-08-01', importoCents: 1000, categoria: 'Altro' }), oggi), mov({ id: 'a2', data: '2026-09-05', importoCents: 58000, categoria: 'Trasporti' }), oggi);
  assert.deepEqual(speseCorrentiMedie(e, oggi), { mediaCents: 0, mesi: 2 });
});

// Regressione: alla riapertura e al ripristino di un backup migraDati perdeva i campi facoltativi del v5.
test('dati v5: ogni campo facoltativo resta uguale alla riapertura e nel backup', () => {
  let d = impostaConto(datiVuoti(), { saldoCents: 100000, data: '2026-11-15', sogliaCents: 0 }, oggi);
  d = aggiungiImpegno(d, { id: 'bollo', titolo: 'Bollo', importoCents: 30000, categoria: 'Trasporti', inizio: '2027-03-10', ogniMesi: 12 }, oggi);
  d = impostaImprevisti(d, { obiettivoCents: 300000, mensileCents: 10000 }, oggi);
  d = { ...d, soloSpese: ['2026-10'], esempio: true, quoteCostanti: false, rimandati: { '2026-11': ['bollo'] }, ignorati: ['Casa|caldaia'], avvio: '2026-11-01' };
  d = impostaPromemoria(d, true, oggi);
  d = impostaFondiSulConto(d, true, oggi);
  assert.deepEqual([...CAMPI_FACOLTATIVI].sort(), ['avvio', 'esempio', 'ignorati', 'imprevisti', 'promemoria', 'quoteCostanti', 'rimandati', 'soloSpese'], 'un campo nuovo va aggiunto anche qui sopra');
  for (const campo of CAMPI_FACOLTATIVI) assert.notEqual(d[campo], undefined, `fixture senza ${campo}`);
  validaDati(d, oggi);
  const salvato = JSON.parse(JSON.stringify({ ...d, storageRevision: 7 }));
  assert.deepEqual(migraDati(salvato, oggi), d, 'riapertura');
  const backup = JSON.parse(JSON.stringify({ app: 'Scadenzario', esportatoIl: '2026-11-18T10:00:00.000Z', ...d }));
  assert.deepEqual(migraDati(backup, oggi), d, 'ripristino del backup');
  assert.throws(() => validaDati({ ...d, sconosciuto: 1 }, oggi), /Campo dati non supportato/);
});

// Regressione: «Annulla» dopo l'eliminazione di un pagamento del piano rimetteva il pagamento senza il prelievo dal fondo.
test('annullare l’eliminazione rimette pagamento, prelievo dal fondo e inclusione nel saldo', () => {
  let d = impostaConto(datiVuoti(), { saldoCents: 100000, data: '2026-11-01', sogliaCents: 0 }, oggi);
  d = aggiungiImpegno(d, { id: 'bollo', titolo: 'Bollo', importoCents: 30000, categoria: 'Trasporti', inizio: '2026-11-10', ogniMesi: 12, giaAccantonatoCents: 30000, idAccantonato: 'acc' }, oggi);
  d = pagaScadenza(d, 'bollo', '2026-11-10', oggi, 'pag');
  const pagato = { saldo: saldoAttuale(d), fondo: fondoDi(d, 'bollo') };
  assert.deepEqual(pagato, { saldo: 70000, fondo: 0 });
  const eliminato = eliminaMovimento(d, 'pag', oggi);
  assert.deepEqual({ saldo: saldoAttuale(eliminato), fondo: fondoDi(eliminato, 'bollo') }, { saldo: 70000, fondo: 30000 });
  const ripristinato = ripristinaEliminato(eliminato, d, 'pag', oggi);
  assert.deepEqual({ saldo: saldoAttuale(ripristinato), fondo: fondoDi(ripristinato, 'bollo') }, pagato);
  assert.deepEqual(ripristinato.movimenti.map(m => m.id).sort(), d.movimenti.map(m => m.id).sort());
  assert.throws(() => ripristinaEliminato(ripristinato, d, 'pag', oggi), /già presente/);
  // Movimento compreso nel saldo di riferimento (stesso giorno): torna compreso, il saldo non cambia.
  let c = aggiungiMovimento(datiVuoti(), mov({ id: 'caffe', data: oggi, importoCents: 150 }), oggi);
  c = impostaConto(c, { saldoCents: 5000, data: oggi, sogliaCents: 0 }, oggi);
  assert.deepEqual(c.conto.inclusi, ['caffe']);
  const senza = eliminaMovimento(c, 'caffe', oggi);
  const conCaffe = ripristinaEliminato(senza, c, 'caffe', oggi);
  assert.deepEqual(conCaffe.conto.inclusi, ['caffe']);
  assert.equal(saldoAttuale(conCaffe), 5000);
});

// Le date delle ricorrenze sono in cache: devono restare identiche al motore, in qualsiasi ordine di richiesta
// e anche dopo una modifica della stessa ricorrenza (la cache dipende dai campi, non dall'oggetto).
test('date delle ricorrenze in cache: uguali al motore, anche dopo una modifica', () => {
  const motore = (r, da, a) => a < da || a < r.inizio ? [] : occurrences([serieDi(r)], a, da).map(o => o.key).filter(k => k >= da && k <= a);
  const serie = [
    ric({ id: 'm', inizio: '2024-01-31', ogniMesi: 1 }),
    ric({ id: 'a', inizio: '2023-02-28', ogniMesi: 12, fine: '2031-02-28' }),
    ric({ id: 'u', inizio: '2027-05-10', ogniMesi: 0 }),
    ric({ id: 'g', inizio: '2024-03-01', ogniMesi: 1, regolaMensile: { kind: 'weekday', ordinal: -1, weekday: 5 }, mesiEsclusi: [8] }),
    ric({ id: 'b', inizio: '2025-01-15', ogniMesi: 2, regolaMensile: { kind: 'day', day: 31 } }),
  ];
  const intervalli = [['2026-11-18', '2026-12-31'], ['2024-01-01', '2030-12-31'], ['2026-01-01', '2026-01-31'], ['2027-05-10', '2027-05-10'], ['2026-12-01', '2026-11-30'], ['2020-01-01', '2024-02-29']];
  for (const r of serie) for (const [da, a] of intervalli) assert.deepEqual(dateRicorrenza(r, da, a), motore(r, da, a), `${r.id} ${da}…${a}`);
  const r = ric({ id: 'x', inizio: '2026-01-10', ogniMesi: 1 });
  assert.equal(dateRicorrenza(r, '2026-01-01', '2026-12-31').length, 12);
  r.fine = '2026-03-10';
  assert.deepEqual(dateRicorrenza(r, '2026-01-01', '2026-12-31'), ['2026-01-10', '2026-02-10', '2026-03-10'], 'stesso oggetto modificato: niente date vecchie');
  const copia = dateRicorrenza(r, '2026-01-01', '2026-12-31');
  copia.push('2099-01-01');
  assert.equal(dateRicorrenza(r, '2026-01-01', '2026-12-31').length, 3, 'il risultato è una copia');
});

test('ultima data nei dati: movimenti, saldo, controllo banca e mesi scelti; null se non v5', () => {
  let d = impostaConto(datiVuoti(), { saldoCents: 1000, data: '2026-11-10', sogliaCents: 0 }, oggi);
  assert.equal(ultimaDataNeiDati(d), '2026-11-10');
  d = aggiungiMovimento(d, mov({ id: 'x', data: oggi }), oggi);
  assert.equal(ultimaDataNeiDati(d), oggi);
  assert.equal(ultimaDataNeiDati({ ...d, rimandati: { '2026-12': ['a'] } }), '2026-12-01');
  assert.equal(ultimaDataNeiDati({ schemaVersion: 4, movimenti: [mov({ data: '2030-01-01' })] }), null);
  assert.equal(ultimaDataNeiDati({ schemaVersion: 5, movimenti: 'x', conto: { data: '<b>' } }), null);
  assert.equal(ultimaDataNeiDati(null), null);
});

test('senza saldo del conto: la partenza è il primo giorno in cui si inserisce qualcosa, da lì le scadenze non pagate restano da confermare', () => {
  assert.equal(inizioAperte(datiVuoti(), oggi), oggi, 'app vuota: da oggi');
  let d = aggiungiRicorrenza(datiVuoti(), ric({ id: 'affitto', titolo: 'Affitto', importoCents: 75000, categoria: 'Casa', inizio: '2026-10-01' }), '2026-11-01');
  assert.equal(d.avvio, '2026-11-01');
  assert.equal(d.conto, null);
  // Dopo, la partenza non si sposta più.
  d = aggiungiMovimento(d, mov({ id: 'pane', data: '2026-11-10' }), oggi);
  assert.equal(d.avvio, '2026-11-01');
  const aperte = scadenzeAperte(d, oggi, '2026-12-31').map(s => [s.chiave, s.scaduta]);
  assert.deepEqual(aperte, [['2026-11-01', true], ['2026-12-01', false]], 'ottobre è prima dell’inizio, novembre resta da confermare');
  // Con il saldo del conto (dati delle versioni precedenti) la partenza resta il giorno dopo il saldo e avvio non si aggiunge.
  const legacy = aggiungiRicorrenza(conConto(), ric({ id: 'affitto', titolo: 'Affitto', importoCents: 75000, categoria: 'Casa', inizio: '2026-10-01' }), oggi);
  assert.equal(legacy.avvio, undefined);
  assert.equal(inizioAperte(legacy, oggi), '2026-11-16');
  assert.throws(() => validaDati({ ...d, avvio: '2026-12-01' }, oggi), /Data di inizio non valida/);
});

test('saldo dei risparmi: solo i fondi contano, spese ed entrate normali non lo toccano; ogni spesa scelta ha la sua barra', () => {
  let d = aggiungiImpegno(datiVuoti(), { id: 'bollo', titolo: 'Bollo', importoCents: 30000, categoria: 'Trasporti', inizio: '2027-03-10', ogniMesi: 12, giaAccantonatoCents: 10000, idAccantonato: 'acc' }, oggi);
  d = aggiungiImpegno(d, { id: 'tari', titolo: 'TARI', importoCents: 12000, categoria: 'Casa', inizio: '2027-01-31', ogniMesi: 0 }, oggi);
  d = aggiungiMovimento(d, mov({ id: 'vac', tipo: 'risparmio', categoria: 'Vacanze', importoCents: 5000, data: '2026-11-10' }), oggi);
  const prima = riepilogoRisparmi(d, oggi);
  assert.deepEqual({ ...prima, spese: undefined }, { messoDaParteCents: 15000, obiettivoCents: 42000, mancaCents: 32000, coperturaPercento: 23, spese: undefined });
  assert.deepEqual(prima.spese.map(v => [v.id, v.fondoCents, v.importoCents, v.coperturaPercento]), [['tari', 0, 12000, 0], ['bollo', 10000, 30000, 33]], 'la più vicina per prima');
  d = aggiungiMovimento(d, mov({ id: 'spesa', importoCents: 9000, data: '2026-11-17' }), oggi);
  d = aggiungiMovimento(d, mov({ id: 'stip', tipo: 'entrata', categoria: 'Stipendio', importoCents: 180000, data: '2026-11-17' }), oggi);
  assert.equal(riepilogoRisparmi(d, oggi).messoDaParteCents, 15000, 'spese ed entrate non toccano i risparmi');
  assert.equal(riepilogoRisparmi(datiVuoti(), oggi).coperturaPercento, null);
});
