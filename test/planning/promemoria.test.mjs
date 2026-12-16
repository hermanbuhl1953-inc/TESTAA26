import test from 'node:test';
import assert from 'node:assert/strict';
import { promemoriaDaProgrammare, MASSIMO_PROMEMORIA } from '../../promemoria.js';
import { datiVuoti, impostaConto, aggiungiRicorrenza, aggiungiImpegno, aggiungiMovimento } from '../../movimenti.js';

const oggi = '2026-11-18', adesso = '2026-11-18T12:00';
const conConto = () => impostaConto(datiVuoti(), { saldoCents: 200000, data: oggi, sogliaCents: 0 }, oggi);
const ric = campi => ({ tipo: 'spesa', categoria: 'Bollette', ogniMesi: 1, fine: null, saltate: [], ...campi });

test('promemoria: senza saldo nessun avviso', () => {
  assert.deepEqual(promemoriaDaProgrammare(datiVuoti(), oggi, adesso), []);
});

test('promemoria: la mattina prima, uno per giorno; spese dello stesso giorno insieme, entrate escluse', () => {
  let d = conConto();
  d = aggiungiRicorrenza(d, ric({ id: 'luce', titolo: 'Luce', importoCents: 8000, inizio: '2026-11-25' }), oggi);
  d = aggiungiRicorrenza(d, ric({ id: 'gas', titolo: 'Gas', importoCents: 6000, inizio: '2026-11-25', ogniMesi: 2 }), oggi);
  d = aggiungiRicorrenza(d, ric({ id: 'tel', titolo: 'Telefono', importoCents: 1500, inizio: '2026-11-19' }), oggi);
  d = aggiungiRicorrenza(d, ric({ id: 'stip', tipo: 'entrata', titolo: 'Stipendio', categoria: 'Stipendio', importoCents: 150000, inizio: '2026-11-27' }), oggi);
  const elenco = promemoriaDaProgrammare(d, oggi, adesso);
  const [primo, secondo] = elenco;
  // Telefono il 19: avviso oggi alle 9, già passato a mezzogiorno → non si programma.
  assert.equal(elenco.some(v => v.titolo.includes('Telefono') && v.quando === '2026-11-18T09:00'), false);
  assert.deepEqual(primo, { id: 20261125, titolo: 'Domani 2 pagamenti', testo: '140,00 € in tutto: Gas, Luce.', quando: '2026-11-24T09:00', vista: 'scadenze' });
  assert.deepEqual({ ...secondo, testo: undefined }, { id: 20261219, titolo: 'Domani: Telefono', testo: undefined, quando: '2026-12-18T09:00', vista: 'scadenze' });
  assert.match(secondo.testo, /^15,00\s€ · quando l’hai pagata, segna «Pagata» nell’app\.$/);
  assert.ok(elenco.every(v => !/Stipendio/.test(v.titolo)), 'le entrate non hanno promemoria di pagamento');
  assert.ok(elenco.every(v => v.quando <= '2027-01-17T09:00'), 'al massimo 60 giorni avanti');
  // Pagata: sparisce.
  const pagata = aggiungiMovimento(d, { id: 'p', tipo: 'spesa', importoCents: 8000, categoria: 'Bollette', data: oggi, serieId: 'luce', chiave: '2026-11-25' }, oggi);
  assert.equal(promemoriaDaProgrammare(pagata, oggi, adesso)[0].titolo, 'Domani: Gas');
});

test('promemoria: accantonamento la sera dello stipendio se il mese non è fatto', () => {
  let d = conConto();
  d = aggiungiRicorrenza(d, ric({ id: 'stip', tipo: 'entrata', titolo: 'Stipendio', categoria: 'Stipendio', importoCents: 150000, inizio: '2026-11-27' }), oggi);
  d = aggiungiImpegno(d, { id: 'bollo', titolo: 'Bollo', importoCents: 30000, categoria: 'Trasporti', inizio: '2027-01-27', ogniMesi: 12 }, oggi);
  const accantona = promemoriaDaProgrammare(d, oggi, adesso).find(v => v.vista === 'acqua');
  assert.equal(accantona.id, 9202611); assert.equal(accantona.quando, '2026-11-27T18:00');
  assert.match(accantona.testo, /con l’incasso di «Stipendio» puoi accantonare/);
  // Dopo la sera dello stipendio non si riprogramma.
  assert.equal(promemoriaDaProgrammare(d, oggi, '2026-11-27T18:00').some(v => v.vista === 'acqua'), false);
});

test('promemoria: al massimo 60 in attesa (limite di iPhone: 64)', () => {
  // Spese su giorni diversi per 2 mesi interi (una al giorno).
  let e = conConto();
  for (let g = 0; g < 70; g++) { const data = new Date(Date.UTC(2026, 10, 19 + g)).toISOString().slice(0, 10); e = aggiungiRicorrenza(e, ric({ id: `g${g}`, titolo: `G${g}`, importoCents: 100, inizio: data, ogniMesi: 0 }), oggi); }
  // Alle 8 anche l'avviso di oggi alle 9 è ancora da programmare: 60 giorni, 60 avvisi, poi il limite.
  assert.equal(promemoriaDaProgrammare(e, oggi, '2026-11-18T08:00').length, MASSIMO_PROMEMORIA);
});
