# Scadenzario

PWA per registrare spese, entrate e risparmi in pochi secondi e vedere il report del mese. Funziona offline e salva i dati solo nel browser (localStorage). HTML, CSS e JavaScript vanilla, nessuna dipendenza.

## Avvio

```bash
npm run build   # rigenera app.js, runtime, index.html e service-worker.js
npm start       # http://127.0.0.1:4173
npm test        # test di modello, migrazione, interfaccia e service worker
```

Il service worker si attiva solo in HTTPS o su localhost.

## Viste

- **Registra**: importo in primo piano, tipo (spesa, risparmio, entrata), categoria a chip, data di oggi preselezionata, nota facoltativa. Invio con Enter. Sotto ci sono gli ultimi 10 movimenti del mese: un tocco sulla riga per modificarla, × per eliminarla (con Annulla).
- **Report**: mese con frecce. Entrate, Spese e Risparmio con la percentuale sulle entrate. Spese per categoria, grafico SVG degli ultimi 6 mesi (spese e risparmio) e movimenti filtrabili per categoria.
- **Impostazioni**: nome profilo, categorie, backup JSON (esporta e ripristina), cancellazione dei dati con doppia conferma.

**Risparmio = entrate − spese.** Comprende i risparmi *versati* (movimenti di tipo risparmio) e quelli *liberi* (il resto), mostrati separatamente.

## File

| File | Ruolo |
|---|---|
| `movimenti.js` | Modello puro v4: validazione, migrazione, report. |
| `planning.js` | Motore della versione precedente: valida i dati v1–v3 durante la migrazione. |
| `app-source.js` | Interfaccia e salvataggio. Da qui si modifica l'app. |
| `index.html`, `styles.css` | Shell e stile (tema chiaro e scuro dal sistema). |
| `scripts/build-shell.mjs` | Genera `app.js`, `assets/shell/runtime-*.js`, `index.html` autosufficiente e `service-worker.js` con gli hash della release. |
| `scripts/service-worker.template.js` | Sorgente del worker: cache sigillata `scadenzario-shell-v16`. |
| `scripts/build-pages.mjs` | Crea `site/` per GitHub Pages. |

`app.js`, `service-worker.js` e lo script incorporato in `index.html` sono generati: non modificarli a mano.

## Dati

- Chiave `scadenzario.pwa.v4`: `{ schemaVersion: 4, profilo, categorie, movimenti[], archivioV3 }`.
- Movimento: `{ id, tipo: "spesa" | "risparmio" | "entrata", importoCents, categoria, data, nota? }`. Gli importi sono centesimi interi.
- **Migrazione**: al primo avvio i dati `scadenzario.pwa.v3` (o `v1`) vengono convertiti. I pagamenti e gli incassi effettivi diventano movimenti. Scadenze, previsioni, ricorrenze, saldo e riserva restano invariati in `archivioV3` e nel backup. Le chiavi vecchie non vengono toccate.
- Il ripristino accetta backup v1, v2, v3 e v4, li valida e chiede conferma prima di sostituire i dati.
- Protezioni: `escapeHtml` su ogni valore mostrato, Web Lock per le scritture, blocco dei salvataggi se un'altra scheda modifica i dati, rollback completo se il salvataggio fallisce.

## Archivio

Il codice tolto con la semplificazione (bonus e radar, monitoraggio fonti con OpenAI, Flutter, vecchia interfaccia e i suoi test) è in [`_archivio/`](_archivio/README.md).
