// Lettura dei QR di pagamento (pagoPA, bonifico SEPA «EPC») e istruzioni di pagamento esterne.
import test from 'node:test';
import assert from 'node:assert/strict';
import { leggiQr, ibanValido, codiceFiscaleEnteValido, codiceAvvisoValido, ErroreQr } from '../../qr.js';
import { pagaConValido, pagaConDaQr, istruzioniPagamento, CHECKOUT_PAGOPA } from '../../pagamenti.js';
import { datiVuoti, impostaConto, aggiungiImpegno, aggiungiRicorrenza, modificaRicorrenza, validaDati, migraDati, scadenzaConStessoPagamento } from '../../movimenti.js';

const CF = '80001234568', IBAN = 'IT60X0542811101000000123456', AVVISO = '301000000000123456';

test('QR pagoPA: codice avviso, ente e importo in centesimi; la scadenza non c’è', () => {
  assert.deepEqual(leggiQr(`PAGOPA|002|${AVVISO}|${CF}|12345`), { tipo: 'pagopa', codiceAvviso: AVVISO, cfEnte: CF, importoCents: 12345 });
  assert.deepEqual(leggiQr(`﻿  PAGOPA|002|${AVVISO}|${CF}|9\n`).importoCents, 9, 'spazi, a capo e BOM tollerati');
  for (const [testo, messaggio] of [
    [`PAGOPA|001|${AVVISO}|${CF}|100`, /Versione/],
    [`PAGOPA|002|12345|${CF}|100`, /Codice avviso/],
    [`PAGOPA|002|${AVVISO}|80001234567|100`, /fiscale/],
    [`PAGOPA|002|${AVVISO}|${CF}|0`, /Importo/],
    [`PAGOPA|002|${AVVISO}|${CF}|12,50`, /Importo/],
    [`PAGOPA|002|${AVVISO}|${CF}`, /5 campi/],
    ['https://esempio.it/paga', /non riconosciuto/],
    ['', /vuoto/],
  ]) assert.throws(() => leggiQr(testo), e => e instanceof ErroreQr && messaggio.test(e.message), testo);
});

test('QR bonifico SEPA (EPC): beneficiario, IBAN controllato, importo e causale', () => {
  const epc = ['BCD', '002', '1', 'SCT', '', 'Acqua Spa', 'IT60 X054 2811 1010 0000 0123 456', 'EUR48.5', '', '', 'Bolletta 3/2026'].join('\n');
  assert.deepEqual(leggiQr(epc), { tipo: 'bonifico', iban: IBAN, beneficiario: 'Acqua Spa', importoCents: 4850, causale: 'Bolletta 3/2026', bic: '' });
  assert.equal(leggiQr(['BCD', '001', '1', 'SCT', 'BPMOIT22', 'Ente', IBAN, '', '', 'RF18539007547034', ''].join('\r\n')).importoCents, null, 'importo facoltativo');
  assert.throws(() => leggiQr(['BCD', '002', '1', 'SCT', '', 'Ente', 'IT60X0542811101000000123457', 'EUR1'].join('\n')), /IBAN/);
  assert.throws(() => leggiQr(['BCD', '001', '1', 'SCT', '', 'Ente', IBAN].join('\n')), /BIC/);
  assert.throws(() => leggiQr(['BCD', '002', '1', 'INST', '', 'Ente', IBAN].join('\n')), /SEPA/);
  assert.throws(() => leggiQr(['BCD', '002', '1', 'SCT', '', 'Ente', IBAN, 'USD5'].join('\n')), /Importo/);
});

test('controlli: IBAN modulo 97, codice fiscale ente, codice avviso', () => {
  assert.equal(ibanValido(IBAN), true); assert.equal(ibanValido('DE89370400440532013000'), true);
  assert.equal(ibanValido('IT60X054281110100000012345'), false, 'IBAN italiano di lunghezza errata');
  assert.equal(codiceFiscaleEnteValido(CF), true); assert.equal(codiceFiscaleEnteValido('8000123456'), false);
  assert.equal(codiceAvvisoValido(AVVISO), true); assert.equal(codiceAvvisoValido('901000000000123456'), false);
});

test('pagamenti: dati salvabili validati, istruzioni solo verso canali esterni', () => {
  const pagopa = pagaConDaQr(leggiQr(`PAGOPA|002|${AVVISO}|${CF}|100`));
  assert.deepEqual(pagopa, { canale: 'pagopa', codiceAvviso: AVVISO, cfEnte: CF });
  assert.equal(pagaConValido(pagopa), true);
  assert.equal(pagaConValido({ ...pagopa, extra: 1 }), false);
  assert.equal(pagaConValido({ canale: 'bonifico', iban: 'it60x0542811101000000123456', beneficiario: 'X' }), false, 'IBAN da normalizzare');
  assert.equal(pagaConValido({ canale: 'carta', numero: '4111' }), false, 'nessun dato di carta');
  const i = istruzioniPagamento(pagopa, '1,00 €');
  assert.equal(i.link.url, CHECKOUT_PAGOPA);
  assert.match(CHECKOUT_PAGOPA, /^https:\/\/checkout\.pagopa\.it\/$/);
  assert.deepEqual(i.voci[0], { etichetta: 'Codice avviso', mostra: '3010 0000 0000 1234 56', copia: AVVISO });
  const b = istruzioniPagamento({ canale: 'bonifico', iban: IBAN, beneficiario: 'Acqua Spa', causale: 'Bolletta' }, '48,50 €');
  assert.equal(b.link, null);
  assert.deepEqual(b.voci.map(v => v.etichetta), ['Beneficiario', 'IBAN', 'Causale', 'Importo']);
});

test('modello: dati di pagamento su una scadenza di spesa, validati, modificabili e conservati nel backup', () => {
  const oggi = '2026-12-13';
  const pagaCon = { canale: 'pagopa', codiceAvviso: AVVISO, cfEnte: CF };
  let d = impostaConto(datiVuoti(), { saldoCents: 100000, data: oggi, sogliaCents: 0 }, oggi);
  d = aggiungiImpegno(d, { id: 'multa', titolo: 'Multa', importoCents: 4200, categoria: 'Trasporti', inizio: '2027-01-20', ogniMesi: 0, pagaCon }, oggi);
  assert.deepEqual(d.ricorrenze[0].pagaCon, pagaCon);
  assert.equal(scadenzaConStessoPagamento(d, pagaCon).id, 'multa');
  assert.equal(scadenzaConStessoPagamento(d, { ...pagaCon, codiceAvviso: '301000000000999999' }), null);
  assert.deepEqual(migraDati(JSON.parse(JSON.stringify(d)), oggi).ricorrenze[0].pagaCon, pagaCon);
  const bonifico = { canale: 'bonifico', iban: IBAN, beneficiario: 'Acqua Spa', causale: 'Fattura 12' };
  d = modificaRicorrenza(d, 'multa', { pagaCon: bonifico }, oggi);
  assert.deepEqual(d.ricorrenze[0].pagaCon, bonifico);
  d = modificaRicorrenza(d, 'multa', { pagaCon: null }, oggi);
  assert.equal(d.ricorrenze[0].pagaCon, undefined);
  assert.throws(() => modificaRicorrenza(d, 'multa', { pagaCon: { canale: 'pagopa', codiceAvviso: '1', cfEnte: CF } }, oggi), /pagamento/);
  const entrata = aggiungiRicorrenza(d, { id: 'e', tipo: 'entrata', titolo: 'X', importoCents: 1, categoria: 'Altro', inizio: oggi, ogniMesi: 1, fine: null, saltate: [] }, oggi);
  assert.throws(() => validaDati({ ...entrata, ricorrenze: entrata.ricorrenze.map(r => r.id === 'e' ? { ...r, pagaCon } : r) }, oggi), /pagamento/);
});
