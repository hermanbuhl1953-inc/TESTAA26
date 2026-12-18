// Promemoria (notifiche locali dell'app per iPhone e Android): calcolo puro, nessun accesso al dispositivo.
// L'interfaccia li programma con il plugin nativo; qui si decide solo cosa avvisare e quando.
import { scadenzeAperte, pianoAccantonamenti, fondoDi, euro } from './movimenti.js';

// Quanti giorni avanti si programmano: l'elenco si ricalcola a ogni apertura dell'app e a ogni modifica.
export const GIORNI_PROMEMORIA = 60;
// iPhone tiene al massimo 64 notifiche in attesa per app: ne restano libere per sicurezza.
export const MASSIMO_PROMEMORIA = 60;
export const ORA_PROMEMORIA_SCADENZE = '09:00';
export const ORA_PROMEMORIA_ACCANTONA = '18:00';

const isoUtc = iso => Date.UTC(Number(iso.slice(0, 4)), Number(iso.slice(5, 7)) - 1, Number(iso.slice(8, 10)));
function spostaGiorniIso(iso, giorni) { return new Date(isoUtc(iso) + giorni * 864e5).toISOString().slice(0, 10); }

// Un avviso per giorno di pagamento, la mattina prima: «Domani: Luce 80,00 €» oppure «Domani 3 pagamenti».
// Per una spesa da preparare l'avviso dice anche quanto c'è nel suo fondo. Più il versamento del mese,
// la sera dell'incasso dello stipendio, se non è ancora fatto. Il conto in banca non serve.
// adesso: 'YYYY-MM-DDTHH:MM' locale; si programmano solo avvisi futuri.
// Risultato: [{ id, titolo, testo, quando: 'YYYY-MM-DDTHH:MM', vista }], in ordine di tempo.
function nelFondo(d, s) {
  const r = d.ricorrenze.find(x => x.id === s.serieId);
  return r?.fondo ? ` · nel fondo ${euro(Math.min(fondoDi(d, r.id), s.importoCents))}` : '';
}
export function promemoriaDaProgrammare(d, oggi, adesso) {
  const elenco = [];
  const perGiorno = new Map();
  for (const s of scadenzeAperte(d, oggi, spostaGiorniIso(oggi, GIORNI_PROMEMORIA))) {
    if (s.tipo !== 'spesa' || s.scaduta) continue;
    perGiorno.set(s.data, [...(perGiorno.get(s.data) ?? []), s]);
  }
  for (const [data, voci] of perGiorno) {
    const totale = voci.reduce((t, v) => t + v.importoCents, 0);
    const uno = voci.length === 1;
    elenco.push({
      id: Number(data.replaceAll('-', '')),
      titolo: uno ? `Domani: ${voci[0].titolo}` : `Domani ${voci.length} pagamenti`,
      testo: uno ? `${euro(totale)}${nelFondo(d, voci[0])} · quando l’hai pagata, segna «Pagata» nell’app.` : `${euro(totale)} in tutto: ${voci.map(v => v.titolo).join(', ')}.`,
      quando: `${spostaGiorniIso(data, -1)}T${ORA_PROMEMORIA_SCADENZE}`,
      vista: 'scadenze',
    });
  }
  const p = pianoAccantonamenti(d, oggi);
  if (p.daVersareCents > 0 && !p.soloSpese && p.stipendio && !p.stipendio.arrivato) {
    elenco.push({
      id: Number(`9${oggi.slice(0, 7).replace('-', '')}`),
      titolo: 'Da versare nel fondo questo mese',
      testo: `${euro(p.daVersareCents)}: con l’incasso di «${p.stipendio.titolo}» puoi metterli da parte. Nell’app tocca «Versa» sul Fondo.`,
      quando: `${p.stipendio.data}T${ORA_PROMEMORIA_ACCANTONA}`,
      vista: 'home',
    });
  }
  return elenco.filter(v => v.quando > adesso).sort((a, b) => a.quando.localeCompare(b.quando)).slice(0, MASSIMO_PROMEMORIA);
}
