// Lettura del contenuto di un QR code di pagamento. Solo testo: la decodifica dell'immagine la fa il browser
// (BarcodeDetector) oppure la fotocamera del telefono, da cui l'utente copia il testo.
// Formati riconosciuti:
// - avviso pagoPA: PAGOPA|002|<codice avviso, 18 cifre>|<codice fiscale ente, 11 cifre>|<importo in centesimi>
//   (specifica: docs.pagopa.it, Avviso di pagamento, allegato 2, «Codice QR»). La scadenza NON è nel QR.
// - bonifico SEPA (QR «EPC», standard European Payments Council): BCD / versione / codifica / SCT / BIC /
//   beneficiario / IBAN / EUR importo / scopo / riferimento / causale. Anche qui niente scadenza.

export class ErroreQr extends Error {
  constructor(messaggio) { super(messaggio); this.name = 'ErroreQr'; }
}
const rifiutaQr = messaggio => { throw new ErroreQr(messaggio); };

// IBAN: lettere e cifre, 15–34 caratteri, controllo modulo 97 (ISO 13616).
export function normalizzaIban(valore) { return String(valore ?? '').replace(/\s+/g, '').toUpperCase(); }
export function ibanValido(valore) {
  const iban = normalizzaIban(valore);
  if (!/^[A-Z]{2}\d{2}[A-Z0-9]{11,30}$/.test(iban)) return false;
  if (iban.startsWith('IT') && iban.length !== 27) return false;
  const numerico = (iban.slice(4) + iban.slice(0, 4)).replace(/[A-Z]/g, c => String(c.charCodeAt(0) - 55));
  let resto = 0;
  for (const cifra of numerico) resto = (resto * 10 + Number(cifra)) % 97;
  return resto === 1;
}
// Codice fiscale numerico di un ente (11 cifre, stesso controllo della partita IVA).
export function codiceFiscaleEnteValido(valore) {
  const cf = String(valore ?? '');
  if (!/^\d{11}$/.test(cf)) return false;
  let somma = 0;
  for (let i = 0; i < 10; i += 1) {
    let n = Number(cf[i]);
    if (i % 2 === 1) { n *= 2; if (n > 9) n -= 9; }
    somma += n;
  }
  return (10 - somma % 10) % 10 === Number(cf[10]);
}
export function codiceAvvisoValido(valore) { return /^[0-3]\d{17}$/.test(String(valore ?? '')); }

function leggiPagoPa(testo) {
  const parti = testo.split('|');
  if (parti.length !== 5 || parti[0] !== 'PAGOPA') rifiutaQr('QR pagoPA incompleto: servono 5 campi separati da «|».');
  const [, versione, codiceAvviso, cfEnte, importo] = parti;
  if (versione !== '002') rifiutaQr(`Versione del QR pagoPA non supportata (${versione}).`);
  if (!codiceAvvisoValido(codiceAvviso)) rifiutaQr('Codice avviso non valido: devono essere 18 cifre.');
  if (!codiceFiscaleEnteValido(cfEnte)) rifiutaQr('Codice fiscale dell’ente non valido.');
  if (!/^\d{1,11}$/.test(importo) || Number(importo) <= 0) rifiutaQr('Importo del QR pagoPA non valido.');
  return { tipo: 'pagopa', codiceAvviso, cfEnte, importoCents: Number(importo) };
}

function leggiEpc(testo) {
  const righe = testo.split(/\r?\n/);
  const [, versione, codifica, identificativo, bic = '', beneficiario = '', ibanGrezzo = '', importo = '', , riferimento = '', causaleLibera = ''] = righe;
  if (!['001', '002'].includes(versione)) rifiutaQr('Versione del QR bancario non supportata.');
  if (!/^[1-8]$/.test(codifica ?? '')) rifiutaQr('Codifica del QR bancario non valida.');
  if (identificativo !== 'SCT') rifiutaQr('Il QR bancario non è un bonifico SEPA.');
  if (versione === '001' && !bic.trim()) rifiutaQr('Nel QR bancario versione 001 manca il BIC.');
  const nome = beneficiario.trim();
  if (!nome || nome.length > 70) rifiutaQr('Beneficiario del bonifico mancante o troppo lungo.');
  const iban = normalizzaIban(ibanGrezzo);
  if (!ibanValido(iban)) rifiutaQr('IBAN del bonifico non valido.');
  let importoCents = null;
  if (importo.trim()) {
    const m = importo.trim().match(/^EUR(\d{1,9})(?:\.(\d{1,2}))?$/);
    if (!m) rifiutaQr('Importo del bonifico non valido (atteso EUR seguito dalla cifra).');
    importoCents = Number(m[1]) * 100 + Number((m[2] ?? '0').padEnd(2, '0'));
    if (importoCents <= 0) rifiutaQr('Importo del bonifico non valido.');
  }
  const causale = (riferimento.trim() || causaleLibera.trim()).slice(0, 140);
  return { tipo: 'bonifico', iban, beneficiario: nome, importoCents, causale, bic: bic.trim() };
}

// Testo del QR → dati strutturati. Errore leggibile se il formato non è riconosciuto.
export function leggiQr(valore) {
  const testo = String(valore ?? '').replace(/^﻿/, '').trim();
  if (!testo) rifiutaQr('Il QR è vuoto.');
  if (testo.length > 1000) rifiutaQr('Contenuto del QR troppo lungo.');
  if (testo.startsWith('PAGOPA|')) return leggiPagoPa(testo);
  if (/^BCD\r?\n/.test(testo)) return leggiEpc(testo);
  rifiutaQr('QR non riconosciuto: sono supportati gli avvisi pagoPA e i QR per bonifico SEPA.');
}
