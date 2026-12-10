# Archivio

Codice tolto dalla PWA con la semplificazione (dicembre 2026). Nulla è stato cancellato: è stato solo spostato qui, e la storia git resta completa.

- `bonus-radar/`: vista Bonus e agevolazioni, radar, catalogo `assets/catalog/`, backend di monitoraggio fonti (OpenAI), coda staging, motore di eleggibilità TypeScript (`src/`), schema Prisma, dati di import, server con API, test collegati e la vecchia GitHub Action con il controllo giornaliero delle fonti (`pages-con-monitoraggio-fonti.yml`).
- `flutter/`: prototipo Flutter, mai usato dalla PWA.
- `vecchia-ui/`: test della vecchia interfaccia (`test/ui/`) e anteprima statica.
- `documenti/`: note tecniche e verifiche della versione precedente.

Per riattivare il monitoraggio fonti servono di nuovo le dipendenze `openai`, `pdf-parse` e `zod`, più il segreto `OPENAI_API_KEY`.
