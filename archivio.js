// Archivio locale dei dati: localStorage protetto da un Web Lock esclusivo e da un controllo di revisione.
// Regole (invariate rispetto alle versioni precedenti):
// - si scrive solo dentro il blocco esclusivo condiviso da tutte le schede;
// - prima di scrivere si confronta l'intero valore salvato con quello letto (baseline): se un'altra scheda
//   ha salvato nel frattempo, la scrittura è rifiutata e nulla viene sovrascritto;
// - ogni salvataggio incrementa storageRevision;
// - le chiavi delle versioni precedenti restano intatte (rollback) finché l'utente non cancella tutto.
// Il modulo non conosce l'interfaccia: storage e locks sono iniettati, i messaggi li decide chi lo usa.
export const CHIAVE_ARCHIVIO = 'scadenzario.pwa.v5';
export const CHIAVI_PRECEDENTI = Object.freeze(['scadenzario.pwa.v4', 'scadenzario.pwa.v3', 'scadenzario.pwa.v1']);
export const NOME_BLOCCO = 'scadenzario.pwa.v3.writer';
// Promemoria del backup: data e revisione dell'ultima esportazione (fuori dai dati, non serve nel backup).
export const CHIAVE_ULTIMO_BACKUP = 'scadenzario.pwa.ultimo-backup';
export const GIORNI_PROMEMORIA_BACKUP = 14;
export const REVISIONI_PRIMA_DEL_PROMEMORIA = 5;
const giorni = (da, a) => Math.round((Date.UTC(+a.slice(0, 4), +a.slice(5, 7) - 1, +a.slice(8, 10)) - Date.UTC(+da.slice(0, 4), +da.slice(5, 7) - 1, +da.slice(8, 10))) / 86400000);
// Serve un backup? Solo se ci sono modifiche dopo l'ultimo e sono passati abbastanza giorni (o non ce n'è mai stato uno).
// Restituisce null oppure { mai: true } / { giorni: n }.
export function promemoriaBackup(ultimo, revisione, oggi) {
  if (revisione < REVISIONI_PRIMA_DEL_PROMEMORIA) return null;
  if (!ultimo) return { mai: true };
  if (revisione <= ultimo.revisione) return null;
  const n = giorni(ultimo.data, oggi);
  return n >= GIORNI_PROMEMORIA_BACKUP ? { giorni: n } : null;
}

export class ErroreArchivio extends Error {
  constructor(messaggio, codice) { super(messaggio); this.name = 'ErroreArchivio'; this.codice = codice; }
}

export function creaArchivio({ storage, locks, schema }) {
  let baseline = null;
  let revisione = 0;
  let dentroBlocco = 0;
  let bloccato = false;
  return {
    get revisione() { return revisione; },
    // Impronta dello stato letto: serve a capire se i dati sono cambiati durante un'operazione asincrona.
    get firma() { return baseline; },
    get bloccato() { return bloccato; },
    blocca() { bloccato = true; },
    inConflitto() { return bloccato || storage.getItem(CHIAVE_ARCHIVIO) !== baseline; },
    // Esegue azione() dentro il blocco esclusivo. Può restituire una Promise (Web Lock asincrono).
    conBlocco(azione) {
      if (!locks?.request) throw new ErroreArchivio('questo browser non offre il blocco sicuro tra schede. Usa un browser aggiornato in HTTPS o localhost.', 'blocco-assente');
      return locks.request(NOME_BLOCCO, { mode: 'exclusive' }, () => {
        dentroBlocco += 1;
        try { return azione(); } finally { dentroBlocco -= 1; }
      });
    },
    // Lettura all'avvio. Restituisce i dati grezzi da migrare e la chiave da cui provengono (null se vuoto).
    carica() {
      const attuale = storage.getItem(CHIAVE_ARCHIVIO);
      baseline = attuale;
      if (attuale !== null) {
        const grezzo = JSON.parse(attuale);
        if (!grezzo || typeof grezzo !== 'object' || grezzo.schemaVersion !== schema || !Number.isSafeInteger(grezzo.storageRevision) || grezzo.storageRevision < 1) {
          throw new ErroreArchivio('Archivio locale non valido. Nessun dato è stato modificato: puoi ripristinare un backup', 'archivio-non-valido');
        }
        revisione = grezzo.storageRevision;
        return { grezzo, chiave: CHIAVE_ARCHIVIO };
      }
      for (const chiave of CHIAVI_PRECEDENTI) {
        const testo = storage.getItem(chiave);
        if (testo === null) continue;
        const grezzo = JSON.parse(testo);
        if (![1, 2, 3, 4].includes(grezzo?.schemaVersion)) throw new ErroreArchivio('Dati della versione precedente non riconosciuti. Nessun dato è stato modificato', 'precedente-non-valido');
        return { grezzo, chiave };
      }
      return { grezzo: null, chiave: null };
    },
    // Scrittura: solo dentro il blocco e solo se nessun'altra scheda ha salvato dopo la lettura.
    scrivi(dati) {
      if (!dentroBlocco) throw new ErroreArchivio('Scrittura senza blocco esclusivo non consentita.', 'fuori-blocco');
      if (this.inConflitto()) throw new ErroreArchivio('Dati aggiornati in un’altra scheda. Ricarica prima di salvare.', 'conflitto');
      const prossima = revisione + 1;
      if (!Number.isSafeInteger(prossima)) throw new ErroreArchivio('Revisione dati oltre il limite.', 'revisione');
      const testo = JSON.stringify({ ...dati, storageRevision: prossima });
      storage.setItem(CHIAVE_ARCHIVIO, testo);
      baseline = testo;
      revisione = prossima;
    },
    ultimoBackup() {
      try {
        const v = JSON.parse(storage.getItem(CHIAVE_ULTIMO_BACKUP));
        return v && /^\d{4}-\d{2}-\d{2}$/.test(v.data) && Number.isSafeInteger(v.revisione) ? v : null;
      } catch { return null; }
    },
    // revisioneEsportata: quella dei dati scritti nel file (di default la corrente).
    segnaBackup(data, revisioneEsportata = revisione) {
      try { storage.setItem(CHIAVE_ULTIMO_BACKUP, JSON.stringify({ data, revisione: revisioneEsportata })); return true; } catch { return false; }
    },
    dimenticaBackup() { storage.removeItem(CHIAVE_ULTIMO_BACKUP); },
    rimuoviPrecedenti() {
      if (!dentroBlocco) throw new ErroreArchivio('Cancellazione senza blocco esclusivo non consentita.', 'fuori-blocco');
      for (const chiave of CHIAVI_PRECEDENTI) storage.removeItem(chiave);
    },
  };
}
