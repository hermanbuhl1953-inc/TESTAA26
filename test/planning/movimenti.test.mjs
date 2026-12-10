// Modello v4: migrazione da v1/v2/v3 senza perdita di dati, validazione e report mensile.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { migrate } from '../../planning.js';
import {
  SCHEMA_MOVIMENTI, datiVuoti, migraDati, validaDati, aggiungiMovimento, modificaMovimento, eliminaMovimento,
  aggiungiCategoria, rimuoviCategoria, impostaProfilo, leggiImporto, importoPerCampo, riepilogoMese, andamentoMesi,
  movimentiDelMese, spostaMese, nomeMese, riepilogoArchivio,
} from '../../movimenti.js';

const oggi = '2026-11-18';
const backupV3 = JSON.parse(await readFile(new URL('./fixtures/backup-v3.json', import.meta.url), 'utf8'));
const mov = (extra = {}) => ({ id: 'a', tipo: 'spesa', importoCents: 1250, categoria: 'Casa', data: '2026-11-10', ...extra });

test('backup v3 (fixture): pagamenti e incassi effettivi diventano movimenti, il resto resta in archivio identico', () => {
  const input = JSON.parse(JSON.stringify(backupV3));
  const d = migraDati(input, oggi);
  assert.deepEqual(input, backupV3, 'l’input non viene modificato');
  assert.equal(d.schemaVersion, SCHEMA_MOVIMENTI);
  assert.deepEqual(d.profilo, { nome: 'Famiglia Rossi' });
  assert.deepEqual(d.movimenti.map(m => [m.id, m.tipo, m.importoCents, m.data, m.categoria]), [
    ['v3:bolletta@2026-08-31', 'spesa', 7950, '2026-08-30', 'Casa'],
    ['v3:bolletta@2026-09-30', 'spesa', 8120, '2026-10-02', 'Casa'],
    ['v3:in:stipendio@2026-10-27', 'entrata', 182345, '2026-10-27', 'Altro'],
    ['v3:bolletta@2026-10-31', 'spesa', 9000, '2026-10-31', 'Casa'],
    ['v3:f24@2026-11-16', 'spesa', 45012, '2026-11-16', 'Fisco'],
  ]);
  // Titolo dell'istantanea conservato per le rate pagate prima del cambio tariffa.
  assert.match(d.movimenti[0].nota, /^Bolletta luce <img/);
  assert.equal(d.movimenti[3].nota, 'Bolletta luce nuova tariffa');
  assert.ok(d.categorie.spesa.includes('Fisco'), 'categoria vecchia aggiunta ai chip');
  // Archivio: scadenze, previsioni, completamenti storici, saldo e riserva invariati.
  const atteso = migrate(backupV3, oggi);
  assert.deepEqual(d.archivioV3.deadlines, atteso.deadlines);
  assert.deepEqual(d.archivioV3.planner, atteso.planner);
  assert.deepEqual(d.archivioV3.profile, backupV3.profile);
  assert.deepEqual(d.archivioV3.notifiedKeys, backupV3.notifiedKeys);
  assert.deepEqual(riepilogoArchivio(d.archivioV3), { scadenze: 4, entratePreviste: 1 });
});

test('migrazione idempotente: un v4 riletto è identico, id deterministici senza doppioni', () => {
  const d = migraDati(backupV3, oggi);
  const backup = { app: 'Scadenzario', esportatoIl: 'x', storageRevision: 7, ...d };
  assert.deepEqual(migraDati(JSON.parse(JSON.stringify(backup)), oggi), d);
  assert.deepEqual(migraDati(backupV3, oggi).movimenti.map(m => m.id), d.movimenti.map(m => m.id));
});

test('migrazione v1 e v2: nessun movimento inventato da completamenti senza importo', () => {
  const v1 = { schemaVersion: 1, profile: { name: 'Anna', type: 'single' }, deadlines: [{ id: 'x', title: 'Tari', category: 'casa', dueDate: '2026-03-01', recurrenceMonths: 0, amountCents: 5000, reminderDays: [], completed: true, archived: false }] };
  const d1 = migraDati(v1, oggi);
  assert.equal(d1.movimenti.length, 0);
  assert.equal(d1.archivioV3.deadlines[0].overrides['2026-03-01'].legacyCompleted, true);
  assert.deepEqual(d1.profilo, { nome: 'Anna' });
  const v2 = { schemaVersion: 2, deadlines: [], planner: { ready: false, openingBalanceCents: 0, reserveCents: 0, balanceDate: null, sameDayActualsIncluded: null, incomes: [] } };
  const d2 = migraDati(v2, oggi);
  assert.equal(d2.profilo, null); assert.equal(d2.movimenti.length, 0); assert.ok(d2.archivioV3);
});

test('migrazione rifiuta versioni future, backup corrotti e archivio v3 alterato', () => {
  assert.throws(() => migraDati({ schemaVersion: 5 }, oggi), /Versione/);
  assert.throws(() => migraDati(null, oggi), /leggibili/);
  const corrotto = JSON.parse(JSON.stringify(backupV3));
  corrotto.planner.balanceDate = '<img src=x onerror=1>';
  assert.throws(() => migraDati(corrotto, oggi));
  const d = migraDati(backupV3, oggi);
  const alterato = JSON.parse(JSON.stringify(d));
  alterato.archivioV3.deadlines.push(alterato.archivioV3.deadlines[0]);
  assert.throws(() => migraDati(alterato, oggi), /duplicata/);
});

test('validazione movimenti: centesimi interi positivi, date civili, campi noti, id unici', () => {
  const d = datiVuoti();
  assert.doesNotThrow(() => aggiungiMovimento(d, mov(), oggi));
  for (const bad of [mov({ importoCents: 0 }), mov({ importoCents: 12.5 }), mov({ importoCents: -100 }), mov({ importoCents: 1e13 }),
    mov({ data: '2026-02-30' }), mov({ tipo: 'boh' }), mov({ categoria: ' ' }), mov({ nota: 'x'.repeat(201) }), mov({ extra: 1 })]) {
    assert.throws(() => aggiungiMovimento(d, bad, oggi));
  }
  const uno = aggiungiMovimento(d, mov(), oggi);
  assert.throws(() => aggiungiMovimento(uno, mov(), oggi), /duplicato/);
  assert.equal(d.movimenti.length, 0, 'le operazioni non mutano l’originale');
  assert.throws(() => validaDati({ ...d, extra: true }, oggi), /non supportato/);
});

test('modifica ed eliminazione di un movimento', () => {
  let d = aggiungiMovimento(datiVuoti(), mov(), oggi);
  d = modificaMovimento(d, mov({ importoCents: 999, nota: 'pane' }), oggi);
  assert.equal(d.movimenti[0].importoCents, 999);
  assert.throws(() => modificaMovimento(d, mov({ id: 'zzz' }), oggi), /non trovato/);
  d = eliminaMovimento(d, 'a', oggi);
  assert.equal(d.movimenti.length, 0);
});

test('categorie: personalizzate ammesse, niente duplicati, almeno una per tipo, movimenti conservati', () => {
  let d = aggiungiCategoria(datiVuoti(), 'spesa', '  Regali  ', oggi);
  assert.ok(d.categorie.spesa.includes('Regali'));
  assert.throws(() => aggiungiCategoria(d, 'spesa', 'regali', oggi), /già presente/);
  d = aggiungiMovimento(d, mov({ categoria: 'Regali' }), oggi);
  d = rimuoviCategoria(d, 'spesa', 'Regali', oggi);
  assert.equal(d.movimenti[0].categoria, 'Regali');
  d = rimuoviCategoria(d, 'risparmio', 'Fondo', oggi);
  assert.throws(() => rimuoviCategoria(d, 'risparmio', 'Investimenti', oggi), /almeno una/);
  assert.deepEqual(impostaProfilo(d, '  ', oggi).profilo, null);
  assert.deepEqual(impostaProfilo(d, 'Luca', oggi).profilo, { nome: 'Luca' });
});

test('lettura importi italiani in centesimi interi', () => {
  const casi = { '12': 1200, '12,5': 1250, '12,50': 1250, '12.50': 1250, '0,01': 1, '1.234,56': 123456, '1.234': 123400, '1 234,00 €': 123400, '€ 7': 700 };
  for (const [testo, cents] of Object.entries(casi)) assert.equal(leggiImporto(testo), cents, testo);
  for (const testo of ['', '0', '0,00', '-5', '12,345', 'abc', '1,2,3', '12.3.4', '1e3']) assert.equal(leggiImporto(testo), null, testo);
  assert.equal(importoPerCampo(123405), '1234,05');
});

test('report mese: entrate, spese, risparmio (versati + liberi), tasso e categorie ordinate', () => {
  const movimenti = [
    mov({ id: '1', tipo: 'entrata', importoCents: 200000, categoria: 'Stipendio' }),
    mov({ id: '2', importoCents: 50000, categoria: 'Casa' }),
    mov({ id: '3', importoCents: 30000, categoria: 'Spesa alimentare' }),
    mov({ id: '4', importoCents: 20000, categoria: 'Casa', data: '2026-11-30' }),
    mov({ id: '5', tipo: 'risparmio', importoCents: 40000, categoria: 'Fondo' }),
    mov({ id: '6', importoCents: 99999, data: '2026-10-31' }),
  ];
  const r = riepilogoMese(movimenti, '2026-11');
  assert.equal(r.entrateCents, 200000); assert.equal(r.speseCents, 100000); assert.equal(r.versatiCents, 40000);
  assert.equal(r.risparmioCents, 100000); assert.equal(r.liberoCents, 60000); assert.equal(r.tassoRisparmio, 0.5);
  assert.deepEqual(r.categorie, [{ categoria: 'Casa', cents: 70000 }, { categoria: 'Spesa alimentare', cents: 30000 }]);
  assert.equal(riepilogoMese(movimenti, '2026-09').tassoRisparmio, null);
  assert.deepEqual(movimentiDelMese(movimenti, '2026-11', 'Casa').map(m => m.id), ['4', '2']);
  const sei = andamentoMesi(movimenti, '2026-11');
  assert.deepEqual(sei.map(m => m.mese), ['2026-06', '2026-07', '2026-08', '2026-09', '2026-10', '2026-11']);
  assert.deepEqual(sei.at(-2), { mese: '2026-10', speseCents: 99999, risparmioCents: -99999 });
});

test('mesi: confine d’anno e nomi in italiano', () => {
  assert.equal(spostaMese('2026-01', -1), '2025-12');
  assert.equal(spostaMese('2026-12', 1), '2027-01');
  assert.equal(nomeMese('2026-12'), 'Dicembre 2026');
});
