// Archivio locale isolato dall'interfaccia: storage e Web Lock finti, nessun DOM.
import test from 'node:test';
import assert from 'node:assert/strict';
import { creaArchivio, CHIAVE_ARCHIVIO, CHIAVI_PRECEDENTI, NOME_BLOCCO, CHIAVE_ULTIMO_BACKUP, promemoriaBackup } from '../../archivio.js';

const memoria = (iniziale = {}) => {
  const m = new Map(Object.entries(iniziale));
  return { m, getItem: k => m.get(k) ?? null, setItem: (k, v) => m.set(k, v), removeItem: k => m.delete(k) };
};
const blocchi = () => { const nomi = []; return { nomi, request(nome, opzioni, azione) { nomi.push([nome, opzioni.mode]); return azione(); } }; };

test('archivio: vuoto, primo salvataggio con revisione 1 dentro il blocco esclusivo', () => {
  const storage = memoria(), locks = blocchi();
  const a = creaArchivio({ storage, locks, schema: 5 });
  assert.deepEqual(a.carica(), { grezzo: null, chiave: null });
  assert.throws(() => a.scrivi({ schemaVersion: 5 }), /senza blocco/);
  a.conBlocco(() => a.scrivi({ schemaVersion: 5 }));
  assert.deepEqual(locks.nomi, [[NOME_BLOCCO, 'exclusive']]);
  assert.deepEqual(JSON.parse(storage.getItem(CHIAVE_ARCHIVIO)), { schemaVersion: 5, storageRevision: 1 });
  a.conBlocco(() => a.scrivi({ schemaVersion: 5, x: 1 }));
  assert.equal(a.revisione, 2);
});

test('archivio: un salvataggio di un’altra scheda blocca la scrittura senza sovrascrivere', () => {
  const storage = memoria({ [CHIAVE_ARCHIVIO]: JSON.stringify({ schemaVersion: 5, storageRevision: 3 }) });
  const a = creaArchivio({ storage, locks: blocchi(), schema: 5 });
  assert.equal(a.carica().grezzo.storageRevision, 3);
  assert.equal(a.inConflitto(), false);
  const altra = JSON.stringify({ schemaVersion: 5, storageRevision: 4, altra: true });
  storage.setItem(CHIAVE_ARCHIVIO, altra);
  assert.equal(a.inConflitto(), true);
  assert.throws(() => a.conBlocco(() => a.scrivi({ schemaVersion: 5 })), /altra scheda/);
  assert.equal(storage.getItem(CHIAVE_ARCHIVIO), altra);
  // Dopo un blocco esplicito nessuna scrittura è possibile anche se i valori coincidono.
  const b = creaArchivio({ storage, locks: blocchi(), schema: 5 });
  b.carica(); b.blocca();
  assert.equal(b.bloccato, true);
  assert.throws(() => b.conBlocco(() => b.scrivi({ schemaVersion: 5 })), /altra scheda/);
});

test('archivio: senza Web Lock nessuna scrittura; archivio corrotto o di versione sconosciuta rifiutato', () => {
  const a = creaArchivio({ storage: memoria(), locks: undefined, schema: 5 });
  assert.throws(() => a.conBlocco(() => {}), e => e.codice === 'blocco-assente');
  for (const testo of [JSON.stringify({ schemaVersion: 5 }), JSON.stringify({ schemaVersion: 9, storageRevision: 1 }), JSON.stringify({ schemaVersion: 5, storageRevision: 0 })]) {
    assert.throws(() => creaArchivio({ storage: memoria({ [CHIAVE_ARCHIVIO]: testo }), locks: blocchi(), schema: 5 }).carica(), e => e.codice === 'archivio-non-valido');
  }
  assert.throws(() => creaArchivio({ storage: memoria({ [CHIAVE_ARCHIVIO]: '{non json' }), locks: blocchi(), schema: 5 }).carica(), SyntaxError);
  assert.throws(() => creaArchivio({ storage: memoria({ 'scadenzario.pwa.v3': '{"schemaVersion":7}' }), locks: blocchi(), schema: 5 }).carica(), e => e.codice === 'precedente-non-valido');
});

test('archivio: versioni precedenti lette in ordine (v4 prima di v3 e v1), rimosse solo su richiesta', () => {
  assert.deepEqual([...CHIAVI_PRECEDENTI], ['scadenzario.pwa.v4', 'scadenzario.pwa.v3', 'scadenzario.pwa.v1']);
  const storage = memoria({ 'scadenzario.pwa.v1': '{"schemaVersion":1}', 'scadenzario.pwa.v3': '{"schemaVersion":3}' });
  const a = creaArchivio({ storage, locks: blocchi(), schema: 5 });
  assert.deepEqual(a.carica(), { grezzo: { schemaVersion: 3 }, chiave: 'scadenzario.pwa.v3' });
  a.conBlocco(() => a.scrivi({ schemaVersion: 5 }));
  assert.equal(storage.m.size, 3, 'le chiavi precedenti restano per il rollback');
  assert.throws(() => a.rimuoviPrecedenti(), /senza blocco/);
  a.conBlocco(() => a.rimuoviPrecedenti());
  assert.deepEqual([...storage.m.keys()], [CHIAVE_ARCHIVIO]);
});

test('promemoria backup: dopo alcune modifiche, poi ogni 14 giorni solo se ci sono modifiche nuove', () => {
  assert.equal(promemoriaBackup(null, 4, '2026-12-13'), null, 'appena iniziato: nessun promemoria');
  assert.deepEqual(promemoriaBackup(null, 5, '2026-12-13'), { mai: true });
  const ultimo = { data: '2026-11-20', revisione: 9 };
  assert.equal(promemoriaBackup(ultimo, 9, '2026-12-13'), null, 'nessuna modifica dopo il backup');
  assert.deepEqual(promemoriaBackup(ultimo, 10, '2026-12-13'), { giorni: 23 });
  assert.equal(promemoriaBackup({ data: '2026-12-01', revisione: 9 }, 30, '2026-12-13'), null, 'meno di 14 giorni');
  // Lettura robusta: valori corrotti ignorati, segnaBackup registra la revisione corrente.
  const storage = memoria({ [CHIAVE_ULTIMO_BACKUP]: '{rotto' });
  const a = creaArchivio({ storage, locks: blocchi(), schema: 5 });
  assert.equal(a.ultimoBackup(), null);
  a.conBlocco(() => a.scrivi({ schemaVersion: 5 }));
  assert.equal(a.segnaBackup('2026-12-13'), true);
  assert.deepEqual(a.ultimoBackup(), { data: '2026-12-13', revisione: 1 });
  a.dimenticaBackup();
  assert.equal(a.ultimoBackup(), null);
});
