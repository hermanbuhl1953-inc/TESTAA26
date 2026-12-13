// Dati di pagamento di una scadenza e istruzioni per pagarla FUORI dall'app.
// L'app non esegue pagamenti: non tocca denaro né credenziali. Prepara i dati, li fa copiare con un tocco
// e apre il canale ufficiale (pagoPA checkout o app della banca); poi l'utente conferma con «Pagata».
// Un pagamento dentro l'app richiederebbe un prestatore di servizi di pagamento (PSP) con contratto,
// requisiti PSD2 e antiriciclaggio: il punto di estensione è `istruzioniPagamento`, che oggi restituisce
// solo canali esterni.
import { codiceAvvisoValido, codiceFiscaleEnteValido, ibanValido, normalizzaIban } from './qr.js';

export const CHECKOUT_PAGOPA = 'https://checkout.pagopa.it/';
export const CANALI_PAGAMENTO = ['pagopa', 'bonifico'];

// pagaCon di una ricorrenza: { canale: 'pagopa', codiceAvviso, cfEnte } oppure
// { canale: 'bonifico', iban, beneficiario, causale? }.
export function pagaConValido(p) {
  if (!p || typeof p !== 'object' || Array.isArray(p)) return false;
  if (p.canale === 'pagopa') {
    return Object.keys(p).every(k => ['canale', 'codiceAvviso', 'cfEnte'].includes(k)) && codiceAvvisoValido(p.codiceAvviso) && codiceFiscaleEnteValido(p.cfEnte);
  }
  if (p.canale === 'bonifico') {
    return Object.keys(p).every(k => ['canale', 'iban', 'beneficiario', 'causale'].includes(k)) && ibanValido(p.iban) && p.iban === normalizzaIban(p.iban)
      && typeof p.beneficiario === 'string' && p.beneficiario.trim().length > 0 && p.beneficiario.length <= 70
      && (p.causale === undefined || typeof p.causale === 'string' && p.causale.length <= 140);
  }
  return false;
}
// Dal QR letto (qr.js) ai dati da salvare sulla scadenza.
export function pagaConDaQr(q) {
  if (q.tipo === 'pagopa') return { canale: 'pagopa', codiceAvviso: q.codiceAvviso, cfEnte: q.cfEnte };
  const p = { canale: 'bonifico', iban: q.iban, beneficiario: q.beneficiario };
  if (q.causale) p.causale = q.causale;
  return p;
}
// Raggruppa il codice in blocchi da 4 per leggerlo e dettarlo meglio (la copia resta senza spazi).
const aBlocchi = testo => testo.replace(/(.{4})(?=.)/g, '$1 ');
export function istruzioniPagamento(pagaCon, importoEuro) {
  if (pagaCon.canale === 'pagopa') {
    return {
      titolo: 'Avviso pagoPA',
      voci: [
        { etichetta: 'Codice avviso', mostra: aBlocchi(pagaCon.codiceAvviso), copia: pagaCon.codiceAvviso },
        { etichetta: 'Codice fiscale ente', mostra: pagaCon.cfEnte, copia: pagaCon.cfEnte },
        { etichetta: 'Importo', mostra: importoEuro, copia: null },
      ],
      link: { url: CHECKOUT_PAGOPA, etichetta: 'Apri pagoPA (sito ufficiale)' },
      nota: 'Puoi pagare anche dall’app della tua banca, da app IO o in tabaccheria: inquadra il QR dell’avviso o inserisci codice avviso e codice fiscale ente.',
    };
  }
  return {
    titolo: 'Bonifico',
    voci: [
      { etichetta: 'Beneficiario', mostra: pagaCon.beneficiario, copia: pagaCon.beneficiario },
      { etichetta: 'IBAN', mostra: aBlocchi(pagaCon.iban), copia: pagaCon.iban },
      ...(pagaCon.causale ? [{ etichetta: 'Causale', mostra: pagaCon.causale, copia: pagaCon.causale }] : []),
      { etichetta: 'Importo', mostra: importoEuro, copia: null },
    ],
    link: null,
    nota: 'Apri l’app della tua banca e incolla i dati: molte app leggono anche il QR della bolletta.',
  };
}
