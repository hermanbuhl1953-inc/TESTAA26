import test from 'node:test';
import assert from 'node:assert/strict';
import { promemoriaDaProgrammare, MASSIMO_PROMEMORIA, AZIONI_PROMEMORIA, datiRiquadro } from '../../promemoria.js';
import { datiVuoti, impostaConto, aggiungiRicorrenza, aggiungiImpegno, aggiungiMovimento } from '../../movimenti.js';

const oggi = '2026-11-18', adesso = '2026-11-18T12:00';
// Dallo Step 21 non c'è più il saldo del conto: i promemoria partono dai dati vuoti.
const iniziali = () => datiVuoti();
const ric = campi => ({ tipo: 'spesa', categoria: 'Bollette', ogniMesi: 1, fine: null, saltate: [], ...campi });

test('promemoria: senza scadenze nessun avviso; il saldo del conto non serve', () => {
  assert.deepEqual(promemoriaDaProgrammare(datiVuoti(), oggi, adesso), []);
  const senzaConto = aggiungiRicorrenza(datiVuoti(), ric({ id: 'luce', titolo: 'Luce', importoCents: 8000, inizio: '2026-11-25' }), oggi);
  assert.equal(senzaConto.conto, null);
  assert.equal(promemoriaDaProgrammare(senzaConto, oggi, adesso)[0].titolo, 'Domani: Luce');
  // Anche i dati delle versioni con il conto continuano ad avere i promemoria.
  const conConto = aggiungiRicorrenza(impostaConto(datiVuoti(), { saldoCents: 200000, data: oggi, sogliaCents: 0 }, oggi), ric({ id: 'luce', titolo: 'Luce', importoCents: 8000, inizio: '2026-11-25' }), oggi);
  assert.equal(promemoriaDaProgrammare(conConto, oggi, adesso)[0].titolo, 'Domani: Luce');
});

test('promemoria: per una spesa da preparare dice quanto c’è nel suo fondo', () => {
  const d = aggiungiImpegno(datiVuoti(), { id: 'bollo', titolo: 'Bollo', importoCents: 30000, categoria: 'Trasporti', inizio: '2026-12-10', ogniMesi: 12, giaAccantonatoCents: 12000, idAccantonato: 'g' }, oggi);
  const avviso = promemoriaDaProgrammare(d, oggi, adesso).find(v => v.titolo === 'Domani: Bollo');
  assert.match(avviso.testo, /^300,00\s€ · nel fondo 120,00\s€ · quando l’hai pagata tocca «Pagata»\.$/);
});

test('promemoria: la mattina prima, uno per giorno; spese dello stesso giorno insieme, entrate escluse', () => {
  let d = iniziali();
  d = aggiungiRicorrenza(d, ric({ id: 'luce', titolo: 'Luce', importoCents: 8000, inizio: '2026-11-25' }), oggi);
  d = aggiungiRicorrenza(d, ric({ id: 'gas', titolo: 'Gas', importoCents: 6000, inizio: '2026-11-25', ogniMesi: 2 }), oggi);
  d = aggiungiRicorrenza(d, ric({ id: 'tel', titolo: 'Telefono', importoCents: 1500, inizio: '2026-11-19' }), oggi);
  d = aggiungiRicorrenza(d, ric({ id: 'stip', tipo: 'entrata', titolo: 'Stipendio', categoria: 'Stipendio', importoCents: 150000, inizio: '2026-11-27' }), oggi);
  const elenco = promemoriaDaProgrammare(d, oggi, adesso);
  const [primo, secondo] = elenco;
  // Telefono il 19: avviso oggi alle 9, già passato a mezzogiorno → non si programma.
  assert.equal(elenco.some(v => v.titolo.includes('Telefono') && v.quando === '2026-11-18T09:00'), false);
  assert.deepEqual(primo, { id: 20261125, titolo: 'Domani 2 pagamenti', testo: '140,00 € in tutto: Gas, Luce.', quando: '2026-11-24T09:00', vista: 'scadenze' });
  assert.deepEqual({ ...secondo, testo: undefined }, { id: 20261219, titolo: 'Domani: Telefono', testo: undefined, quando: '2026-12-18T09:00', vista: 'scadenze', azioni: 'pagamento', extra: { id: 'tel', chiave: '2026-12-19' } });
  assert.match(secondo.testo, /^15,00\s€ · quando l’hai pagata tocca «Pagata»\.$/);
  assert.ok(elenco.every(v => !/Stipendio/.test(v.titolo)), 'le entrate non hanno promemoria di pagamento');
  assert.ok(elenco.every(v => v.quando <= '2027-01-17T09:00'), 'al massimo 60 giorni avanti');
  // Pagata: sparisce.
  const pagata = aggiungiMovimento(d, { id: 'p', tipo: 'spesa', importoCents: 8000, categoria: 'Bollette', data: oggi, serieId: 'luce', chiave: '2026-11-25' }, oggi);
  assert.equal(promemoriaDaProgrammare(pagata, oggi, adesso)[0].titolo, 'Domani: Gas');
});

test('promemoria: versamento la sera dello stipendio se il mese non è fatto', () => {
  let d = iniziali();
  d = aggiungiRicorrenza(d, ric({ id: 'stip', tipo: 'entrata', titolo: 'Stipendio', categoria: 'Stipendio', importoCents: 150000, inizio: '2026-11-27' }), oggi);
  d = aggiungiImpegno(d, { id: 'bollo', titolo: 'Bollo', importoCents: 30000, categoria: 'Trasporti', inizio: '2027-01-27', ogniMesi: 12 }, oggi);
  const accantona = promemoriaDaProgrammare(d, oggi, adesso).find(v => v.vista === 'home');
  assert.equal(accantona.id, 9202611); assert.equal(accantona.quando, '2026-11-27T18:00');
  assert.match(accantona.testo, /con l’incasso di «Stipendio» puoi metterli da parte\. Tocca «Versa»\./);
  assert.equal(accantona.titolo, 'Da versare nel fondo questo mese');
  // Dopo la sera dello stipendio non si riprogramma.
  assert.equal(promemoriaDaProgrammare(d, oggi, '2026-11-27T18:00').some(v => v.vista === 'home'), false);
});

test('promemoria: al massimo 60 in attesa (limite di iPhone: 64)', () => {
  // Spese su giorni diversi per 2 mesi interi (una al giorno).
  let e = iniziali();
  for (let g = 0; g < 70; g++) { const data = new Date(Date.UTC(2026, 10, 19 + g)).toISOString().slice(0, 10); e = aggiungiRicorrenza(e, ric({ id: `g${g}`, titolo: `G${g}`, importoCents: 100, inizio: data, ogniMesi: 0 }), oggi); }
  // Alle 8 anche l'avviso di oggi alle 9 è ancora da programmare: 60 giorni, 60 avvisi, poi il limite.
  assert.equal(promemoriaDaProgrammare(e, oggi, '2026-11-18T08:00').length, MASSIMO_PROMEMORIA);
});

test('promemoria: bottoni «Paga» solo con i dati per pagare, «Versa» per il mese; ogni gruppo usato esiste', () => {
  let d = aggiungiRicorrenza(iniziali(), ric({ id: 'stip', tipo: 'entrata', titolo: 'Stipendio', categoria: 'Stipendio', importoCents: 150000, inizio: '2026-11-27' }), oggi);
  d = aggiungiImpegno(d, { id: 'multa', titolo: 'Multa', importoCents: 12000, categoria: 'Altro', inizio: '2026-12-10', ogniMesi: 0, pagaCon: { canale: 'bonifico', iban: 'IT60X0542811101000000123456', beneficiario: 'Comune' } }, oggi);
  const elenco = promemoriaDaProgrammare(d, oggi, adesso), di = titolo => elenco.find(v => v.titolo.includes(titolo));
  assert.equal(di('Multa').azioni, 'pagamento-dati');
  assert.deepEqual(di('Da versare').extra, { mese: '2026-11' });
  const gruppi = Object.fromEntries(AZIONI_PROMEMORIA.map(g => [g.id, g.actions.map(a => a.id)]));
  assert.deepEqual(gruppi[di('Multa').azioni], ['paga', 'pagata']);
  assert.deepEqual(gruppi[di('Da versare').azioni], ['versa']);
  assert.ok(AZIONI_PROMEMORIA.every(g => g.actions.every(a => a.foreground)), 'su iPhone l’app si apre: i dati si salvano lì');
});

test('widget: messo da parte, mese e prossime spese in ordine; entrate e scadute escluse; app vuota senza cifre', () => {
  assert.equal(datiRiquadro(datiVuoti(), oggi), null);
  let d = aggiungiRicorrenza(iniziali(), ric({ id: 'stip', tipo: 'entrata', titolo: 'Stipendio', categoria: 'Stipendio', importoCents: 150000, inizio: '2026-11-20' }), oggi);
  d = aggiungiRicorrenza(d, ric({ id: 'luce', titolo: 'Luce', importoCents: 8000, inizio: '2026-11-25' }), oggi);
  d = aggiungiImpegno(d, { id: 'bollo', titolo: 'Bollo', importoCents: 30000, categoria: 'Trasporti', inizio: '2027-01-10', ogniMesi: 12, giaAccantonatoCents: 6000, idAccantonato: 'g' }, oggi);
  const r = datiRiquadro(d, oggi), piano = t => t.replace(/\s/g, ' ');
  assert.equal(piano(r.totale), '60,00 €'); assert.equal(r.mese, '2026-11');
  assert.match(piano(r.versa), /^Da versare \d+,\d\d €$/);
  assert.deepEqual(r.prossime.map(p => p.data), ['2026-11-25', '2026-12-25', '2027-01-10']);
  assert.equal(piano(r.prossime[0].testo), '25 nov · Luce 80,00 €');
  assert.equal(datiRiquadro(d, '2026-12-01').prossime[0].data, '2026-12-25', 'la bolletta di novembre, scaduta, non è più la prossima');
});
