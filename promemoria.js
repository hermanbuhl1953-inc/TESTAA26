// Promemoria (notifiche locali dell'app per iPhone e Android): calcolo puro, nessun accesso al dispositivo.
// L'interfaccia li programma con il plugin nativo; qui si decide solo cosa avvisare e quando.
import { scadenzeAperte, pianoAccantonamenti, fondoDi, totaleFondi, euro } from './movimenti.js';

// Quanti giorni avanti si programmano: l'elenco si ricalcola a ogni apertura dell'app e a ogni modifica.
export const GIORNI_PROMEMORIA = 60;
// iPhone tiene al massimo 64 notifiche in attesa per app: ne restano libere per sicurezza.
export const MASSIMO_PROMEMORIA = 60;
export const ORA_PROMEMORIA_SCADENZE = '09:00';
export const ORA_PROMEMORIA_ACCANTONA = '18:00';

// Bottoni sotto la notifica. Aprono l'app (foreground): i dati stanno lì, e il messaggio ha «Annulla».
// Con più pagamenti nello stesso giorno niente bottoni: si sceglie nell'app.
const bottone = (id, title) => ({ id, title, foreground: true });
export const AZIONI_PROMEMORIA = [
  { id: 'pagamento', actions: [bottone('pagata', 'Pagata')] },
  { id: 'pagamento-dati', actions: [bottone('paga', 'Paga'), bottone('pagata', 'Pagata')] },
  { id: 'versamento', actions: [bottone('versa', 'Versa')] },
];

const isoUtc = iso => Date.UTC(Number(iso.slice(0, 4)), Number(iso.slice(5, 7)) - 1, Number(iso.slice(8, 10)));
function spostaGiorniIso(iso, giorni) { return new Date(isoUtc(iso) + giorni * 864e5).toISOString().slice(0, 10); }

// Un avviso per giorno di pagamento, la mattina prima: «Domani: Luce 80,00 €» oppure «Domani 3 pagamenti».
// Per una spesa da preparare l'avviso dice anche quanto c'è nel suo fondo. Più il versamento del mese,
// la sera dell'incasso dello stipendio, se non è ancora fatto. Il conto in banca non serve.
// adesso: 'YYYY-MM-DDTHH:MM' locale; si programmano solo avvisi futuri.
// Risultato: [{ id, titolo, testo, quando: 'YYYY-MM-DDTHH:MM', vista, azioni?, extra? }], in ordine di tempo.
// azioni: gruppo di bottoni (AZIONI_PROMEMORIA); extra: a cosa si riferiscono, da ricontrollare al tocco.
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
      testo: uno ? `${euro(totale)}${nelFondo(d, voci[0])} · quando l’hai pagata tocca «Pagata».` : `${euro(totale)} in tutto: ${voci.map(v => v.titolo).join(', ')}.`,
      quando: `${spostaGiorniIso(data, -1)}T${ORA_PROMEMORIA_SCADENZE}`,
      vista: 'scadenze',
      ...(uno ? { azioni: d.ricorrenze.find(r => r.id === voci[0].serieId)?.pagaCon ? 'pagamento-dati' : 'pagamento', extra: { id: voci[0].serieId, chiave: voci[0].chiave } } : {}),
    });
  }
  const p = pianoAccantonamenti(d, oggi);
  if (p.daVersareCents > 0 && !p.soloSpese && p.stipendio && !p.stipendio.arrivato) {
    elenco.push({
      id: Number(`9${oggi.slice(0, 7).replace('-', '')}`),
      titolo: 'Da versare nel fondo questo mese',
      testo: `${euro(p.daVersareCents)}: con l’incasso di «${p.stipendio.titolo}» puoi metterli da parte. Tocca «Versa».`,
      quando: `${p.stipendio.data}T${ORA_PROMEMORIA_ACCANTONA}`,
      vista: 'home', azioni: 'versamento', extra: { mese: oggi.slice(0, 7) },
    });
  }
  return elenco.filter(v => v.quando > adesso).sort((a, b) => a.quando.localeCompare(b.quando)).slice(0, MASSIMO_PROMEMORIA);
}

// Widget nella schermata Home di Android: testi già pronti, il widget sceglie solo in base alla data di oggi
// (la prima spesa non passata; la riga del mese solo nel suo mese). null = app vuota.
const giornoBreve = new Intl.DateTimeFormat('it-IT', { day: 'numeric', month: 'short', timeZone: 'UTC' });
export function datiRiquadro(d, oggi) {
  if (!d.movimenti.length && !d.ricorrenze.length) return null;
  const p = pianoAccantonamenti(d, oggi);
  return {
    totale: euro(totaleFondi(d.movimenti)),
    mese: oggi.slice(0, 7),
    versa: p.soloSpese ? 'Questo mese salti' : p.daVersareCents > 0 ? `Da versare ${euro(p.daVersareCents)}` : p.versatoMeseCents > 0 ? '✓ Mese fatto' : '',
    prossime: scadenzeAperte(d, oggi, spostaGiorniIso(oggi, GIORNI_PROMEMORIA)).filter(s => s.tipo === 'spesa' && !s.scaduta).slice(0, 20)
      .map(s => ({ data: s.data, testo: `${giornoBreve.format(isoUtc(s.data))} · ${s.titolo} ${euro(s.importoCents)}` })),
  };
}
