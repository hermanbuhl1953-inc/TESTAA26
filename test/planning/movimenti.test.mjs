// Modello v5: conto, movimenti, scadenze ricorrenti e fondi.
// Cambio intenzionale rispetto alla v4: le scadenze, le entrate previste, il saldo e la riserva del vecchio
// archivio tornano attivi (ricorrenze e conto) invece di restare solo nel backup.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { migrate } from '../../planning.js';
import {
  SCHEMA_MOVIMENTI, datiVuoti, migraDati, validaDati, aggiungiMovimento, modificaMovimento, eliminaMovimento,
  aggiungiCategoria, rimuoviCategoria, impostaProfilo, leggiImporto, leggiImportoConSegno, importoPerCampo, riepilogoMese, andamentoMesi,
  movimentiDelMese, spostaMese, nomeMese, riepilogoArchivio, aggiungiRicorrenza, modificaRicorrenza, terminaRicorrenza, eliminaRicorrenza,
  saltaScadenza, ripristinaScadenza, pagamentoDaScadenza, impostaConto, saldoAttuale, fondi, scadenzeAperte, quadro, costoMensile,
  prossimaData, dateRicorrenza, confrontaConBanca, allineaConBanca, giorniTra, CATEGORIA_DIFFERENZA,
} from '../../movimenti.js';

const oggi = '2026-11-18';
const backupV3 = JSON.parse(await readFile(new URL('./fixtures/backup-v3.json', import.meta.url), 'utf8'));
const mov = (extra = {}) => ({ id: 'a', tipo: 'spesa', importoCents: 1250, categoria: 'Casa', data: '2026-11-10', ...extra });
const ric = (extra = {}) => ({ id: 'netflix', tipo: 'spesa', titolo: 'Netflix', importoCents: 1399, categoria: 'Abbonamenti', inizio: '2026-11-20', ogniMesi: 1, fine: null, saltate: [], ...extra });
const conConto = (saldoCents = 100000, extra = {}) => impostaConto(datiVuoti(), { saldoCents, data: '2026-11-15', sogliaCents: 20000, ...extra }, oggi);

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
  assert.throws(() => modificaRicorrenza(d, 'netflix', { inizio: '2026-01-01' }, oggi), /non supportata/);
  d = aggiungiMovimento(d, pagamentoDaScadenza(d, 'netflix', '2026-11-20', oggi, 'p'), oggi);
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

test('mesi: confine d’anno e nomi in italiano', () => {
  assert.equal(spostaMese('2026-01', -1), '2025-12');
  assert.equal(spostaMese('2026-12', 1), '2027-01');
  assert.equal(nomeMese('2026-12'), 'Dicembre 2026');
});
