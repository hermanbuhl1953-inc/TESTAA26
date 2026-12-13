# Scadenzario

PWA per avere sempre il **saldo vero del conto**, le **scadenze e gli abbonamenti** in arrivo e un **piano per arrivare coperti alle spese grosse** (assicurazioni, tasse, bollo). Funziona offline e tiene i dati solo sul dispositivo. HTML, CSS e JavaScript vanilla: nessuna dipendenza, nessun server applicativo, nessun tracciamento.

## Avvio rapido

Requisiti: Node.js 20 o successivo (solo per build, test e server locale).

```bash
npm run verify   # build + controllo sintassi + tutti i test
npm start        # http://127.0.0.1:4173
```

Il service worker (offline e installazione) si attiva solo in HTTPS o su localhost. Dopo un aggiornamento l'app mostra «Aggiorna ora».

## Comandi

| Comando | Cosa fa |
|---|---|
| `npm run build` | Genera `index.html`, `app.js`, `assets/shell/runtime-*.js`, `assets/shell/release.json` e `service-worker.js`. Va eseguito dopo ogni modifica ai sorgenti. |
| `npm run check` | Controlla la sintassi di tutti i file JavaScript (escluso `_archivio/`). |
| `npm test` | Test di modello, archivio locale, interfaccia, migrazioni, service worker e build (Node test runner). |
| `npm run verify` | Le tre cose sopra in ordine: è il controllo da fare prima di ogni commit. |
| `npm start` | Server statico locale: serve solo i file pubblici, mai sorgenti o cartelle nascoste. |
| `npm run build:pages` | Crea `site/` per GitHub Pages. |

La CI (`.github/workflows/pages.yml`) esegue controllo e test su ogni pull request e su `main`; pubblica su GitHub Pages solo da `main` e solo se la variabile `PUBLISH_GITHUB_PAGES` vale `true`.

## Architettura

```
Sorgenti (si modificano)                 Generati da npm run build (non modificare)
─────────────────────────                 ─────────────────────────────────────────
planning.js     motore ricorrenze, v1–v3  ┐
movimenti.js    modello puro v5            │  app.js  e  assets/shell/runtime-<hash>.js
archivio.js     salvataggio locale         ├─▶ (bundle unico, stesso contenuto)
esempio.js      dati di prova              │
app-source.js   interfaccia                ┘
styles.css                                 ─▶ index.html: CSS e bundle in linea + CSP con hash
index.template.html                        ─▶
scripts/service-worker.template.js        ─▶ service-worker.js con l'elenco sigillato dei file (sha256)
```

- **`movimenti.js`**: tutto il dominio (conto, movimenti, ricorrenze, fondi, proiezione, piano «Acqua alla gola», report, validazione, migrazioni). Funzioni pure: ricevono i dati e restituiscono una copia nuova validata.
- **`archivio.js`**: unico punto che legge e scrive `localStorage`. Scrive solo dentro un Web Lock esclusivo e solo se nessun'altra scheda ha salvato nel frattempo; tiene la revisione e il promemoria del backup.
- **`app-source.js`**: viste (Home, Registra, Acqua alla gola, Scadenze, Report, Impostazioni), eventi e service worker. Ogni modifica passa da `commit()`: calcola i dati nuovi, li valida, li salva; se qualcosa fallisce non cambia nulla, né in memoria né nel browser.
- **Service worker**: installa una release solo se tutti i file corrispondono agli hash; non aggiorna mai la cache file per file; il passaggio alla nuova versione avviene con il consenso dell'utente.
- `planning.js`, `movimenti.js` e `styles.css` sono pubblicati anche come file separati e `app.js` resta disponibile per compatibilità con installazioni di versioni molto vecchie.

## Funzioni

- **Home**: saldo disponibile; quanto puoi accantonare senza scendere sotto la soglia minima; saldo previsto e punto più basso; totale nei fondi. Sotto, le scadenze programmate (per default 3 mesi; 1, 3, 6 o 12 mesi) con **Pagata/Incassata** e **Salta**. Le scadute non confermate stanno in "Da confermare".
- **Registra**: spesa, entrata o accantonamento (anche le entrate possono ripetersi: pulsante «+ Nuova entrata ricorrente» in Home e Scadenze) (versa o preleva da un fondo). Si ripete: mai, ogni 1, 2, 3, 6 o 12 mesi. Con una data futura e "Mai" diventa una scadenza programmata. Invio con Enter. Sotto, gli ultimi 10 movimenti del mese: tocca per modificare, × per eliminare (con Annulla).
- **Acqua alla gola**: le spese grosse che sai che arriveranno (assicurazioni, tasse, bollo…). Per ognuna: importo, data, ogni quanto si ripete, quanto hai già da parte. L'app calcola la **quota del mese** per arrivarci coperto, la registra con un tocco («Accantona X € ora») nel fondo dell'impegno, segnala gli impegni urgenti, mostra i **mesi pesanti** dei prossimi 12 mesi, propone le scadenze grosse o rare non ancora pianificate («Metti nel piano»).
- **Scadenze**: abbonamenti e ricorrenze attive con prossima data e costo medio mensile; modifica (nome, importo, categoria, fine), termina, elimina.
- **Report**: mese con frecce. Entrate, Spese e **Saldo del mese** (entrate + prelievi − spese − accantonamenti). Spese per categoria, grafico SVG di 6 mesi, movimenti filtrabili.
- **Impostazioni** (icona ⚙): saldo e soglia, nome profilo, categorie e fondi, backup JSON con data dell'ultimo backup, istruzioni di installazione (anche iPhone), cancellazione con doppia conferma.
- **Primo avvio**: benvenuto in 3 passi con il saldo del conto, «Prova con dati di esempio» (rimovibili con «Inizia con i tuoi dati») e «Ripristina un backup».

### Regole del saldo e del piano

- Il saldo inserito vale a fine giornata. I movimenti già registrati quel giorno sono considerati inclusi; quelli successivi lo aggiornano.
- Una scadenza cambia il saldo solo quando la confermi con Pagata. Il pagamento è collegato alla scadenza e si può correggere (importo e data) toccandolo.
- Nella proiezione le scadute non confermate contano oggi; nello stesso giorno le uscite precedono le entrate (stima prudente).
- Quota accantonabile = punto più basso previsto nel periodo − soglia minima.
- Un accantonamento toglie dal saldo disponibile e aumenta il suo fondo; un prelievo fa il contrario e non può superare il fondo.
- **Impegni (Acqua alla gola)**: quota = (importo − già nel fondo) ÷ mesi rimasti, contando sia il mese corrente sia quello della scadenza (180 € da gennaio a settembre = 9 quote da 20 €), arrotondata per eccesso al centesimo; quanto versi questo mese conta per la quota del mese. Dopo il pagamento riparte il ciclo successivo. Con **Pagata** l'importo esce prima dal fondo (prelievo automatico, annullabile insieme al pagamento) e solo il resto dal saldo. Nella proiezione della Home le quote future sostituiscono la spesa grossa, quindi la quota accantonabile tiene già conto del piano.
- **Quanto versare nel mese** (Acqua alla gola, mese corrente e i prossimi 11 con ‹ ›): totale = **spese del mese** (scadenze di spesa fuori piano che cadono nel mese, più le scadute non confermate dopo il saldo inserito nel mese corrente) + **accantonamento** (quote degli impegni). Nel mese corrente mostra quanto è già pagato/accantonato e quanto resta; i mesi futuri presuppongono il piano rispettato. Il calcolo si rifà a ogni apertura in base ai mesi rimasti e a quanto è davvero nei fondi. Le **entrate** ricorrenti del mese servono solo al verdetto: *Fattibile* se coprono il totale, altrimenti *Non fattibile* con la cifra mancante; non cambiano mai l'importo da versare.
- **Scelta del mese**: nel mese corrente scegli «Spese + accantonamento» (accantona le quote) oppure «Solo spese fisse». Con «solo spese» questo mese non si accantona nulla, quanto già nei fondi resta e le quote si ridistribuiscono sui mesi rimasti (l'app mostra prima di quanto salgono); la scelta si annulla o si cambia («Ho cambiato idea»). Se un impegno scade proprio nel mese saltato, la parte non coperta dal fondo diventa spesa del mese. La tabella «Le tue scelte» riporta, mese per mese, la scelta, il versato e il totale nei fondi. Dato salvato: campo facoltativo `soloSpese` (mesi AAAA-MM), incluso nel backup.
- **Confronta con la banca** (Home): inserisci il saldo *disponibile* della banca. Se non coincide, l'app mostra la differenza e le scadenze ancora da confermare, poi puoi registrare la differenza come «Non registrato» (visibile nel Report) oppure ripartire da un nuovo saldo. Dopo 7 giorni senza controllo compare un promemoria.

## Dati, privacy e sicurezza

- I dati stanno solo nel browser (chiave `scadenzario.pwa.v5`), nessuna richiesta di rete con dati dell'utente. Dopo il primo salvataggio l'app chiede al browser l'**archiviazione permanente**.
- **Backup**: esportazione JSON completa; il ripristino accetta backup v1–v5, li valida (limite 5 MB), rifiuta file non riconosciuti o malevoli e chiede conferma mostrando cosa contengono. In Home compare un **promemoria** se non c'è un backup recente delle ultime modifiche (dopo 5 salvataggi, poi ogni 14 giorni).
- **Migrazione**: al primo avvio vengono convertiti i dati `v4`, `v3` o `v1`; le chiavi vecchie restano intatte per il rollback finché non si cancella tutto.
- Formato: `{ schemaVersion: 5, profilo, categorie, conto, movimenti[], ricorrenze[], archivioV3, soloSpese?, esempio? }`. Importi sempre in centesimi interi.
- Protezioni: `escapeHtml` su ogni valore mostrato, Content Security Policy (solo lo script della build, nessuna risorsa esterna, niente form verso l'esterno), blocco dei salvataggi se un'altra scheda modifica i dati, rollback completo se il salvataggio fallisce (es. memoria piena).

## Rilascio

1. `npm run verify` deve essere verde.
2. Commit dei sorgenti **e** dei file generati (il sito è statico e viene servito così com'è).
3. Merge su `main`: la CI ripete i test e pubblica.

## Archivio

`_archivio/` contiene il codice tolto con la semplificazione (bonus e radar con OpenAI, Flutter, vecchia interfaccia, documenti). Non fa parte del prodotto: non entra nella build, nel sito, nei controlli né nei test. Dettagli in [`_archivio/README.md`](_archivio/README.md).
