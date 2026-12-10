# Scadenzario

PWA per tenere sotto controllo saldo del conto, scadenze, abbonamenti, uscite ed entrate, e per capire quanto si può accantonare. Funziona offline e salva i dati solo nel browser (localStorage). HTML, CSS e JavaScript vanilla, nessuna dipendenza.

## Avvio

```bash
npm run build   # rigenera app.js, runtime, index.html e service-worker.js
npm start       # http://127.0.0.1:4173
npm test        # test di modello, migrazione, interfaccia e service worker
```

Il service worker si attiva solo in HTTPS o su localhost.

## Viste

- **Home**: saldo disponibile; quanto puoi accantonare senza scendere sotto la soglia minima; saldo previsto e punto più basso; totale nei fondi. Sotto, le scadenze programmate (per default 3 mesi; 1, 3, 6 o 12 mesi) con **Pagata/Incassata** e **Salta**. Le scadute non confermate stanno in "Da confermare".
- **Registra**: spesa, entrata o accantonamento (anche le entrate possono ripetersi: pulsante «+ Nuova entrata ricorrente» in Home e Scadenze) (versa o preleva da un fondo). Si ripete: mai, ogni 1, 2, 3, 6 o 12 mesi. Con una data futura e "Mai" diventa una scadenza programmata. Invio con Enter. Sotto, gli ultimi 10 movimenti del mese: tocca per modificare, × per eliminare (con Annulla).
- **Acqua alla gola**: le spese grosse che sai che arriveranno (assicurazioni, tasse, bollo…). Per ognuna: importo, data, ogni quanto si ripete, quanto hai già da parte. L'app calcola la **quota del mese** per arrivarci coperto, la registra con un tocco («Accantona X € ora») nel fondo dell'impegno, segnala gli impegni urgenti, mostra i **mesi pesanti** dei prossimi 12 mesi, verifica che il piano a regime stia nel margine tra entrate e uscite ricorrenti e propone le scadenze grosse o rare non ancora pianificate («Metti nel piano»).
- **Scadenze**: abbonamenti e ricorrenze attive con prossima data e costo medio mensile; modifica (nome, importo, categoria, fine), termina, elimina.
- **Report**: mese con frecce. Entrate, Spese e **Saldo del mese** (entrate + prelievi − spese − accantonamenti). Spese per categoria, grafico SVG di 6 mesi, movimenti filtrabili.
- **Impostazioni** (icona ⚙): saldo e soglia, nome profilo, categorie e fondi, backup JSON, cancellazione con doppia conferma.

## Regole del saldo

- Il saldo inserito vale a fine giornata. I movimenti già registrati quel giorno sono considerati inclusi; quelli successivi lo aggiornano.
- Una scadenza cambia il saldo solo quando la confermi con Pagata. Il pagamento è collegato alla scadenza e si può correggere (importo e data) toccandolo.
- Nella proiezione le scadute non confermate contano oggi; nello stesso giorno le uscite precedono le entrate (stima prudente).
- Quota accantonabile = punto più basso previsto nel periodo − soglia minima.
- Un accantonamento toglie dal saldo disponibile e aumenta il suo fondo; un prelievo fa il contrario e non può superare il fondo.
- **Impegni (Acqua alla gola)**: quota = (importo − già nel fondo) ÷ mesi rimasti, contando sia il mese corrente sia quello della scadenza (180 € da gennaio a settembre = 9 quote da 20 €), arrotondata per eccesso al centesimo; quanto versi questo mese conta per la quota del mese. Dopo il pagamento riparte il ciclo successivo. Con **Pagata** l'importo esce prima dal fondo (prelievo automatico, annullabile insieme al pagamento) e solo il resto dal saldo. Nella proiezione della Home le quote future sostituiscono la spesa grossa, quindi la quota accantonabile tiene già conto del piano.
- **Quanto versare nel mese** (Acqua alla gola, mese corrente e i prossimi 11 con ‹ ›): totale = **spese del mese** (scadenze di spesa fuori piano che cadono nel mese, più le scadute non confermate dopo il saldo inserito nel mese corrente) + **accantonamento** (quote degli impegni). Nel mese corrente mostra quanto è già pagato/accantonato e quanto resta; i mesi futuri presuppongono il piano rispettato. Il calcolo si rifà a ogni apertura in base ai mesi rimasti e a quanto è davvero nei fondi. Le **entrate** ricorrenti del mese servono solo al verdetto: *Fattibile* se coprono il totale, altrimenti *Non fattibile* con la cifra mancante; non cambiano mai l'importo da versare.
- **Scelta del mese**: nel mese corrente scegli «Spese + accantonamento» (accantona le quote) oppure «Solo spese fisse». Con «solo spese» questo mese non si accantona nulla, quanto già nei fondi resta e le quote si ridistribuiscono sui mesi rimasti (l'app mostra prima di quanto salgono); la scelta si annulla o si cambia («Ho cambiato idea»). Se un impegno scade proprio nel mese saltato, la parte non coperta dal fondo diventa spesa del mese. La tabella «Le tue scelte» riporta, mese per mese, la scelta, il versato e il totale nei fondi. Dato salvato: campo facoltativo `soloSpese` (mesi AAAA-MM), incluso nel backup.
- **Confronta con la banca** (Home): inserisci il saldo *disponibile* della banca. Se non coincide, l'app mostra la differenza e le scadenze ancora da confermare, poi puoi registrare la differenza come «Non registrato» (visibile nel Report) oppure ripartire da un nuovo saldo. Dopo 7 giorni senza controllo compare un promemoria.

## File

| File | Ruolo |
|---|---|
| `movimenti.js` | Modello puro v5: conto, movimenti, ricorrenze, fondi, quadro del saldo, migrazione, report. |
| `planning.js` | Motore delle ricorrenze (fine mese, bisestili, regole) e validatore dei dati v1–v3. |
| `app-source.js` | Interfaccia e salvataggio. Da qui si modifica l'app. |
| `index.html`, `styles.css` | Shell e stile (tema chiaro e scuro dal sistema). |
| `scripts/build-shell.mjs` | Genera `app.js`, `assets/shell/runtime-*.js`, `index.html` autosufficiente e `service-worker.js` con gli hash della release. |
| `scripts/service-worker.template.js` | Sorgente del worker: cache sigillata `scadenzario-shell-v17`. |
| `scripts/build-pages.mjs` | Crea `site/` per GitHub Pages. |

`app.js`, `service-worker.js` e lo script incorporato in `index.html` sono generati: non modificarli a mano.

## Dati

- Chiave `scadenzario.pwa.v5`: `{ schemaVersion: 5, profilo, categorie {spesa, entrata, risparmio}, conto, movimenti[], ricorrenze[], archivioV3 }`.
- Conto: `{ saldoCents, data, sogliaCents, inclusi[], verificato }`. Movimento: `{ id, tipo: spesa|entrata|risparmio|prelievo, importoCents, categoria, data, nota?, serieId?, chiave? }`. Ricorrenza: `{ id, tipo: spesa|entrata, titolo, importoCents, categoria, inizio, ogniMesi, fine, saltate[] }`. Importi in centesimi interi.
- **Migrazione**: al primo avvio vengono convertiti i dati `v4`, `v3` o `v1`. Dal vecchio Scadenzario tornano attivi pagamenti effettivi, scadenze, entrate previste, saldo e riserva (che diventa la soglia). Restano solo nell'archivio originale `archivioV3`, incluso nel backup: serie archiviate, promemoria senza importo e date spostate a mano. Le chiavi vecchie non vengono toccate.
- Il ripristino accetta backup v1–v5, li valida e chiede conferma prima di sostituire i dati.
- Protezioni: `escapeHtml` su ogni valore mostrato, Web Lock per le scritture, blocco dei salvataggi se un'altra scheda modifica i dati, rollback completo se il salvataggio fallisce.

## Archivio

Il codice tolto con la semplificazione (bonus e radar, monitoraggio fonti con OpenAI, Flutter, vecchia interfaccia e i suoi test) è in [`_archivio/`](_archivio/README.md).
