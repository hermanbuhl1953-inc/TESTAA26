// Dati di esempio per provare l'app senza inserire nulla. Costruiti con le stesse funzioni del modello,
// quindi sempre validi; le date sono relative a oggi. Il campo esempio: true li distingue dai dati reali.
import { datiVuoti, impostaConto, aggiungiRicorrenza, aggiungiImpegno, aggiungiMovimento, pagaScadenza, scadenzeAperte, spostaMese, meseDi } from './movimenti.js';

function giornoDelMese(mese, giorno) {
  const ultimo = new Date(Date.UTC(Number(mese.slice(0, 4)), Number(mese.slice(5, 7)), 0)).getUTCDate();
  return `${mese}-${String(Math.min(giorno, ultimo)).padStart(2, '0')}`;
}

export function datiEsempio(oggi) {
  const mese = meseDi(oggi);
  // Saldo di riferimento a fine del mese scorso: le scadenze del mese corrente fino a oggi risultano pagate.
  const fineMeseScorso = giornoDelMese(spostaMese(mese, -1), 31);
  let d = impostaConto(datiVuoti(), { saldoCents: 245000, data: fineMeseScorso, sogliaCents: 30000 }, oggi);
  const ricorrenza = (id, tipo, titolo, importoCents, categoria, inizio, ogniMesi) =>
    ({ id: `esempio-${id}`, tipo, titolo, importoCents, categoria, inizio, ogniMesi, fine: null, saltate: [] });
  for (const r of [
    ricorrenza('stipendio', 'entrata', 'Stipendio', 185000, 'Stipendio', giornoDelMese(mese, 27), 1),
    ricorrenza('affitto', 'spesa', 'Affitto', 75000, 'Casa', giornoDelMese(mese, 5), 1),
    ricorrenza('luce-gas', 'spesa', 'Luce e gas', 9000, 'Bollette', giornoDelMese(mese, 15), 2),
    ricorrenza('telefono', 'spesa', 'Telefono e internet', 2990, 'Bollette', giornoDelMese(mese, 10), 1),
    ricorrenza('streaming', 'spesa', 'Streaming', 1399, 'Abbonamenti', giornoDelMese(mese, 3), 1),
    ricorrenza('palestra', 'spesa', 'Palestra', 3900, 'Svago', giornoDelMese(mese, 1), 1),
  ]) d = aggiungiRicorrenza(d, r, oggi);
  // Spese grosse in arrivo, pianificate in «Acqua alla gola».
  d = aggiungiImpegno(d, { id: 'esempio-assicurazione', titolo: 'Assicurazione auto', importoCents: 62000, categoria: 'Trasporti',
    inizio: giornoDelMese(spostaMese(mese, 5), 20), ogniMesi: 12, giaAccantonatoCents: 15000, idAccantonato: 'esempio-gia-assicurazione' }, oggi);
  d = aggiungiImpegno(d, { id: 'esempio-bollo', titolo: 'Bollo auto', importoCents: 21000, categoria: 'Trasporti',
    inizio: giornoDelMese(spostaMese(mese, 8), 30), ogniMesi: 12 }, oggi);
  d = aggiungiImpegno(d, { id: 'esempio-tari', titolo: 'TARI', importoCents: 28000, categoria: 'Casa',
    inizio: giornoDelMese(spostaMese(mese, 3), 16), ogniMesi: 0 }, oggi);
  // Scadenze del mese già passate: confermate come pagate o incassate.
  for (const s of scadenzeAperte(d, oggi, oggi)) d = pagaScadenza(d, s.serieId, s.chiave, oggi, `esempio-pag-${s.serieId}-${s.chiave}`);
  // Qualche spesa quotidiana del mese.
  const spese = [['spesa-1', 6430, 'Spesa alimentare', 2, 'Supermercato'], ['benzina', 4000, 'Trasporti', 4, 'Benzina'],
    ['spesa-2', 3815, 'Spesa alimentare', 9, 'Supermercato'], ['cena', 4600, 'Svago', 12, 'Pizzeria con amici']];
  for (const [id, importoCents, categoria, giorno, nota] of spese) {
    const data = giornoDelMese(mese, giorno);
    if (data <= oggi) d = aggiungiMovimento(d, { id: `esempio-${id}`, tipo: 'spesa', importoCents, categoria, data, nota }, oggi);
  }
  return { ...d, esempio: true };
}
