# Scadenzario

App mobile (PWA installabile) che risponde a una domanda: **quanto devo mettere da parte questo mese per avere i soldi pronti alle spese certe?** Inserisci una volta le spese future sicure, ripetitive (assicurazione, bollo, abbonamenti annuali) o una tantum (TARI, caldaia, tasse), e l'app calcola la quota di ogni mese, la registra con un tocco e ti dice se sei in linea o in ritardo. Tiene anche il saldo vero del conto e le scadenze in arrivo.

**Regola del prodotto:** le spese di tutti i giorni (benzina, spesa, svago) **non entrano mai** nella cifra da accantonare. Pesano solo sul saldo reale.

Funziona offline e tiene i dati solo sul dispositivo. HTML, CSS e JavaScript vanilla: nessuna dipendenza nel sito, nessun server applicativo, nessun tracciamento. Le app per iPhone e Android sono lo stesso sito dentro Capacitor (vedi «App per iPhone e Android»).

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
| `npm run check` | Controlla la sintassi di tutti i file JavaScript (escluso `_archivio/`), i nomi duplicati tra i moduli del bundle e che i selettori ridefiniti in `styles.css` non aumentino (`DOPPIONI_CSS_MASSIMI` in `scripts/check.mjs`, da abbassare quando se ne tolgono). |
| `npm test` | Test di modello, archivio locale, interfaccia, migrazioni, service worker e build (Node test runner). |
| `npm run verify` | Le tre cose sopra in ordine: è il controllo da fare prima di ogni commit. |
| `npm start` | Server statico locale: serve solo i file pubblici, mai sorgenti o cartelle nascoste. |
| `npm run build:pages` | Crea `site/` per GitHub Pages. |
| `npm run app:sync` | Crea `www/` (il sito pubblico) e lo copia nei progetti nativi `android/` e `ios/` con i plugin. Va eseguito dopo ogni `npm run build`. |
| `npm run app:android` / `npm run app:ios` | Apre il progetto in Android Studio o in Xcode. |

La CI (`.github/workflows/pages.yml`) esegue controllo e test su ogni pull request e su `main`; pubblica su GitHub Pages solo da `main` e solo se la variabile `PUBLISH_GITHUB_PAGES` vale `true`.

## Architettura

```
Sorgenti (si modificano)                 Generati da npm run build (non modificare)
─────────────────────────                 ─────────────────────────────────────────
planning.js     motore ricorrenze, v1–v3  ┐
qr.js           lettura QR pagoPA / SEPA   │
pagamenti.js    dati di pagamento          │
movimenti.js    modello puro v5            │  app.js  e  assets/shell/runtime-<hash>.js
archivio.js     salvataggio locale         ├─▶ (bundle unico, stesso contenuto)
esempio.js      dati di prova              │
app-source.js   interfaccia                ┘
styles.css                                 ─▶ index.html: CSS e bundle in linea + CSP con hash
index.template.html                        ─▶
scripts/service-worker.template.js        ─▶ service-worker.js con l'elenco sigillato dei file (sha256)
```

- **`movimenti.js`**: tutto il dominio (conto, movimenti, ricorrenze, fondi, proiezione, piano «Acqua alla gola», report, validazione, migrazioni). Funzioni pure: ricevono i dati e restituiscono una copia nuova validata.
- **`scripts/moduli.mjs`**: elenco unico, in ordine, dei moduli inclusi nel bundle; lo usano sia la build sia i test.
- **`qr.js`**: legge il testo di un QR code (avviso pagoPA, bonifico SEPA/EPC) e controlla codice avviso, codice fiscale dell'ente e IBAN. Non usa la rete.
- **`pagamenti.js`**: valida i dati di pagamento salvati su una scadenza (`pagaCon`) e prepara le istruzioni per pagare fuori dall'app.
- **`archivio.js`**: unico punto che legge e scrive `localStorage`. Scrive solo dentro un Web Lock esclusivo e solo se nessun'altra scheda ha salvato nel frattempo; tiene la revisione e il promemoria del backup.
- **`app-source.js`**: viste (Home, Acqua alla gola, Scadenze, Report, Impostazioni) e il foglio «Nuovo movimento», eventi e service worker. Ogni modifica passa da `commit()`: calcola i dati nuovi, li valida, li salva; se qualcosa fallisce non cambia nulla, né in memoria né nel browser.
- **Service worker**: installa una release solo se tutti i file corrispondono agli hash; non aggiorna mai la cache file per file; il passaggio alla nuova versione avviene con il consenso dell'utente.
- `planning.js`, `movimenti.js` e `styles.css` sono pubblicati anche come file separati e `app.js` resta disponibile per compatibilità con installazioni di versioni molto vecchie.

## Funzioni

- **Aspetto comune**: ogni scheda apre con un titolo grande e un riquadro sfumato con le cifre più importanti (in Scadenze e Acqua alla gola un **riepilogo compatto**: tre cifre su una riga, così sul telefono il primo schermo arriva già al contenuto); gli approfondimenti sono in sezioni **chiuse** che si aprono con un tocco e restano aperte ai ridisegni; sotto, card chiare con angoli morbidi e pulsanti a pillola. Tema chiaro e scuro dal sistema, controlli di almeno 44 px, stati sempre con testo e simbolo. Ogni tocco ridisegna la pagina ma il **focus resta sul controllo usato** (stesso id o stessi `data-*`); se il controllo sparisce, per esempio una riga segnata Pagata, va al contenuto principale; cambiando scheda va al titolo della nuova pagina. Tastiera e lettore di schermo non ripartono mai dall'inizio. I messaggi con «Annulla» restano 10 secondi e il tempo si ferma mentre il messaggio ha il focus o il puntatore sopra.
- **Navigazione a macro aree**: la barra (in basso su telefono, a pillola in alto su desktop) ha **Home**, **Scadenze**, il **«+»** al centro, **Risparmio**, **Movimenti**; le Impostazioni sono nell'ingranaggio in alto. Home si apre subito; le altre mostrano un **sottomenu** solo quando le tocchi (foglio dal basso su telefono, riquadro sotto la barra su desktop): Movimenti → report del mese, tutti i movimenti, accantona; Risparmio → quanto mettere da parte, spese certe nel piano, fondo imprevisti, nuova spesa futura; Scadenze → prossimi pagamenti, abbonamenti e ricorrenze, nuova scadenza, nuova entrata ricorrente. Le voci portano alla scheda e direttamente alla sezione (focus sul titolo). Il sottomenu si chiude con lo stesso bottone, toccando fuori, con Esc o scegliendo una voce; l'area della scheda aperta resta evidenziata. Le scorciatoie del manifest (`?vista=`) funzionano come prima.
- **Home** (quadro veloce, si registra e si modifica nelle schede dedicate): appena si apre l'app, nel primo schermo del telefono ci sono il **saldo disponibile** e i due **dati chiave**, toccabili: **da mettere da parte questo mese** (oppure «✓ Fatto», o l'invito a programmare le spese certe; porta a Risparmio) e la **prossima scadenza** con importo, nome e fra quanti giorni (prima quelle scadute da confermare; porta a Scadenze). Il promemoria del controllo con la banca compare solo quando serve. Poi quattro **azioni rapide**: Spesa, Entrata, Accantona, Banca (confronto). In «**Dettagli del saldo**», chiuso per non affollare lo schermo: da quale saldo parte il calcolo, l'ultimo controllo con la banca e tre cifre: quanto puoi accantonare senza scendere sotto la soglia minima, saldo previsto fra 3 mesi (con il punto più basso; il periodo scelto in Scadenze non lo cambia), totale nei fondi. Poi **questo mese**: quanto accantonare (con «Accantona ora»), anello della quota già versata, promemoria dello stipendio, eventuale ritardo e una riga che dice se le entrate del mese bastano (✓ / !). Poi i **prossimi pagamenti**: quelli da confermare (Pagata/Salta) e i primi 5 in arrivo con Pagata/Incassata; «Tutte le scadenze» apre la scheda Scadenze. Infine le prossime 3 **spese certe** con barra di copertura e stato (✓ coperta, in linea, ! in ritardo) e il fondo imprevisti; senza spese pianificate, l'invito «+ Spesa futura». Su schermi larghi saldo in alto a tutta larghezza e card su due colonne.
- **«+» e foglio «Nuovo movimento»** (pensato per il telefono): il «+» al centro della barra apre da qualsiasi pagina un foglio dal basso sopra la pagina, che resta sotto. In vista solo l'essenziale: Spesa / Entrata / Accantona (versa o preleva da un fondo), l'importo con la tastiera numerica già aperta, le categorie su una riga che scorre di lato in **ordine d'uso** (le più usate negli ultimi 90 giorni per prime, la prima già scelta), la data con **Oggi · Ieri** o il calendario, e **Salva** sempre visibile in fondo, anche con la tastiera aperta. Una spesa normale: **+ → cifre → (categoria) → Salva**. In «Più opzioni»: nota, si ripete (mai, ogni 1, 2, 3, 6 o 12 mesi; anche le entrate), ultima scadenza, prima già pagata, piano. Con una data futura e "Mai" diventa una scadenza programmata. Una spesa futura o che si ripete ogni 2 mesi o più entra **nel piano di accantonamento** (opzione attiva per impostazione predefinita, disattivabile); le mensili (affitto, bollette) no, si pagano col mese. Dopo il salvataggio il foglio si chiude e si torna dov'eri; tipo e categoria restano proposti. Si chiude anche con ×, toccando fuori, con Esc o con Indietro. **Modifica**: si tocca la riga di un movimento (Report) o di una scadenza e si apre lo stesso foglio già compilato; **Elimina** sta nel foglio (con Annulla, che rimette anche l'eventuale prelievo dal fondo e l'inclusione nel saldo), non più come × sulle righe. Su desktop il foglio è una finestra al centro. `?vista=registra` (scorciatoia del manifest) apre il foglio.
- **Comportamento da app sul telefono**: Indietro (tasto o gesto) chiude prima il foglio o il sottomenu, poi torna alla pagina precedente; dalla prima pagina esce. Campi a 16 px (niente zoom automatico di iPhone), testata sotto l'orologio e la fotocamera nell'app installata, niente riquadro grigio al tocco, nessuna attesa del doppio tocco. Mentre scrivi in un campo della pagina la barra in basso sparisce; con la tastiera aperta il foglio sale sopra la tastiera (iPhone: misura del `visualViewport`; Android: `interactive-widget=resizes-content`). Nell'app installata la pagina non rimbalza.
- **Acqua alla gola**: pensata per rispondere subito a «quanto metto da parte questo mese?». In alto il riepilogo (pronti nei fondi con la copertura in %, quanto manca, impegni attivi e il prossimo), poi **quanto versare questo mese**, poi **i tuoi impegni**: le spese grosse che sai che arriveranno (assicurazioni, tasse, bollo…), ognuna con importo, data, cadenza, barra del fondo e, se serve, «Accantona X €» (la quota del mese, registrata con un tocco nel fondo dell'impegno). Si tocca il nome per aprire il foglio dell'impegno: lì modifica (anche la data, finché non è pagato), dati di pagamento, **Togli dal piano** (chiede cosa fare del denaro nel fondo: rimetterlo nel saldo o lasciarlo nel fondo), Termina o Elimina. **+ Nuova spesa futura** (o «Da QR code») apre un foglio dal basso: cosa, importo, quando scade, cadenza, categoria, già messo da parte. Seguono fondo imprevisti, scadenze grosse o rare da preparare («Metti nel piano»), l'avanzo da rimettere nel saldo; chiuse in fondo: **come mettere da parte** (per scadenza o cifra costante), **mesi pesanti** dei prossimi 12 mesi, **le tue scelte** mese per mese e **come funziona**. Una spesa una tantum si pianifica solo con data da oggi in poi.
- **Scadenze**: riepilogo in una riga (uscite e entrate ricorrenti medie al mese, quante da confermare), poi il calendario (per default 3 mesi; 1, 3, 6 o 12 mesi con un selettore a segmenti) con i totali di uscite ed entrate: prima le **da confermare** con Pagata/Incassata e Salta, poi quelle in arrivo **divise per mese**, con l'intestazione del mese (e il totale delle sue uscite) che resta in alto mentre scorri. Ogni riga in arrivo è su una sola riga (data, nome, importo); **⋯** apre Pagata/Incassata, Paga, Salta e Modifica (i pagamenti dei prossimi giorni si confermano già dalla Home). Sotto, **abbonamenti e ricorrenze** con prossima data e importo: si tocca la riga e si apre il foglio della serie per modificarla (nome, importo, categoria, fine, importo di una sola scadenza), **Termina** (se già iniziata) o **Elimina** (se mai iniziata, con Annulla).
- **Report**: mese con frecce. In un riquadro in evidenza il **Saldo del mese**, con Entrate, Spese e Accantonati (entrate + prelievi − spese − accantonamenti). Spese per categoria, grafico SVG di 6 mesi, movimenti filtrabili.
- **Impostazioni** (icona ⚙): saldo e soglia, nome profilo, categorie e fondi, backup JSON con data dell'ultimo backup, istruzioni di installazione (anche iPhone), cancellazione con doppia conferma.
- **Da QR code** (Home e Acqua alla gola, apre il foglio «Nuova spesa futura»): legge un avviso pagoPA (bollette, tasse, multe) o un QR per bonifico SEPA e precompila nome, importo e dati di pagamento; la data di scadenza la inserisce l'utente, perché il QR pagoPA non la contiene. Se lo stesso avviso è già registrato, l'app lo segnala e chiede conferma. Senza QR si possono scrivere codice avviso e codice fiscale dell'ente.
- **Paga**: sulle scadenze con dati di pagamento (Home, Acqua alla gola, «⋯» in Scadenze, foglio della serie) apre un pannello con i codici da copiare con un tocco, il link al sito ufficiale pagoPA e «Ho pagato: segna Pagata». I dati si vedono e si rimuovono anche da «Modifica».
- **Grafica**: icone nella barra delle aree, card principale in evidenza con la quota del mese e un anello che mostra quanto è già messo da parte, badge di stato (coperta, in linea, in ritardo). Layout pensato per schermi da 360 px in su, con tema chiaro e scuro.
- **Primo avvio**: benvenuto in 3 passi con il saldo del conto, «Prova con dati di esempio» (rimovibili con «Inizia con i tuoi dati») e «Ripristina un backup».

### Regole del saldo e del piano

- **Cosa conta per l'accantonamento**: solo le spese certe pianificate (impegni con fondo). Le spese correnti registrate senza scadenza non cambiano né la quota né le «spese del mese» programmate. Le spese certe molto lontane (anche oltre 2 anni) restano nel piano con la loro quota.
- **Copertura e ritardo**: copertura = quanto c'è nel fondo ÷ importo. Ritardo = quanto avresti dovuto avere a quote costanti (dal mese dopo la scadenza precedente, o dal mese in cui la spesa è entrata nel piano) meno quanto hai davvero. Le quote dei mesi successivi lo recuperano automaticamente.

- Il saldo inserito vale a fine giornata. I movimenti già registrati quel giorno sono considerati inclusi; quelli successivi lo aggiornano.
- Una scadenza di un **impegno** che cade entro la data del saldo inserito (dal giorno in cui è entrata nel piano) è già compresa nel saldo: quando imposti il saldo o confronti con la banca diventa pagata alla sua data, con prelievo dal fondo come «Pagata», senza cambiare il saldo. Così il fondo non resta pieno e il ciclo successivo non risulta coperto per errore. I dati delle versioni precedenti in questa situazione compaiono in Acqua alla gola («Già pagate secondo il saldo», con «Segna pagate con il fondo», annullabile).
- Una scadenza cambia il saldo solo quando la confermi con Pagata. Il pagamento è collegato alla scadenza e si può correggere (importo e data) toccandolo.
- Nella proiezione le scadute non confermate contano oggi; nello stesso giorno le uscite precedono le entrate (stima prudente).
- Quota accantonabile = punto più basso previsto nel periodo − soglia minima.
- Un accantonamento toglie dal saldo disponibile e aumenta il suo fondo; un prelievo fa il contrario e non può superare il fondo.
- **Impegni (Acqua alla gola)**: quota = (importo − già nel fondo) ÷ mesi rimasti, contando sia il mese corrente sia quello della scadenza (180 € da gennaio a settembre = 9 quote da 20 €), arrotondata per eccesso al centesimo; quanto versi questo mese conta per la quota del mese. Nei mesi successivi la quota si ricalcola da quanto c'è davvero nel fondo: un versamento in più abbassa in modo uniforme le rate seguenti invece di accorciare il piano. Dopo il pagamento riparte il ciclo successivo. Con **Pagata** l'importo esce prima dal fondo (prelievo automatico, annullabile insieme al pagamento) e solo il resto dal saldo. Nella proiezione della Home le quote future sostituiscono la spesa grossa, quindi la quota accantonabile tiene già conto del piano.
- **Importi che crescono**: se correggi il pagamento di una scadenza che si ripete con un importo diverso dal previsto, l'app propone «Usa per le prossime»: l'importo pagato vale dalla scadenza successiva (quelle precedenti ancora da confermare tengono il loro importo; annullabile). In «Modifica» di una spesa che si ripete puoi indicare un **aumento annuo previsto** (1–30%): l'importo scritto vale per la prossima scadenza e quelle successive crescono di quella percentuale per ogni anno intero, arrotondate per eccesso. Nella stessa «Modifica» l'elenco **Prossime scadenze** permette di cambiare l'importo **solo per una scadenza** (es. il rinnovo del 2028 già comunicato) con «Cambia», e di tornare all'importo della serie con «Ripristina»: vale anche sopra l'aumento annuo. Quote, mesi pesanti e proiezione ne tengono conto.
- **Quote nel giorno dello stipendio**: le quote dei mesi a venire sono previste il giorno dell'entrata mensile più grande (lo stipendio) invece del giorno 1, ma mai dopo la scadenza dello stesso mese; nel mese corrente non prima di oggi (una scadenza passata e non pagata si copre subito). Senza entrate mensili resta il giorno 1. In Home il promemoria dice quando arriva l'incasso («accantona dopo l'incasso») e, dopo, «Incasso «…» arrivato: da accantonare».
- **Fondo imprevisti** (Acqua alla gola): una riserva senza scadenza nel fondo «Fondo emergenze» (se c'era già denaro, conta). Obiettivo suggerito: 3 mesi di spese (fisse in media mensile + media delle spese di tutti i giorni). Ogni mese si versa il mensile scelto, dopo le quote degli impegni, finché il fondo arriva all'obiettivo; se lo usi (prelievo dal foglio «+», Accantona → Preleva) le quote riprendono. Entra nella quota del mese, in «Accantona», nella proiezione e nello storico. «Non alimentare più» lascia il denaro nel fondo. Dato salvato: `imprevisti: { fondo, obiettivoCents, mensileCents }`.
- **Mese stretto: cosa rimandare**: quando le entrate (meno le spese di tutti i giorni) coprono le spese del mese ma non tutte le quote, l'app propone cosa rimandare a dopo: prima il fondo imprevisti, poi gli impegni con la scadenza più lontana, mai quelli in scadenza questo mese o il prossimo; si ferma appena basta e mostra di quanto salgono le quote dal mese dopo. «Rimanda questi» toglie la quota di questo mese solo a quegli impegni (il fondo resta, le quote si ridistribuiscono); «Ho cambiato idea» la ripristina. Se rimandare non basta resta «Solo spese fisse». Dato salvato: `rimandati: { AAAA-MM: [id] }` (`imprevisti` per il fondo imprevisti).
- **Spese che si ripetono, dai movimenti** («Da preparare»): spese da almeno 100 € registrate senza scadenza con la stessa categoria e nota, importo simile (±15%) e 11–13 mesi (o 5–7) tra le ultime due: l'app propone «Metti nel piano» con l'ultimo importo e la prossima data prevista, oppure «Non si ripete» (dato salvato: `ignorati`). Non propone spese già coperte da una scadenza né quelle frequenti (es. la spesa alimentare).
- **Cifra costante** (Acqua alla gola, «Come mettere da parte», con almeno 2 impegni): invece di una quota per impegno, una sola cifra al mese per tutti, la più bassa che copre in tempo ogni scadenza dei prossimi 36 mesi (per ogni mese di scadenza: quanto manca ai fondi fino a lì ÷ mesi rimasti, inclusi; si prende il massimo). La cifra va prima alla scadenza più vicina e si ricalcola ogni mese, quindi non scende mai sotto la media a regime e non ha i picchi dei mesi vicini a una scadenza. In questo modo il ritardo «a quote costanti» del singolo impegno non si mostra. **È il modo predefinito per chi non ha ancora impegni**: al primo impegno, se non c'è una scelta salvata, diventa «Cifra costante»; chi aveva già impegni resta «Per scadenza». Dato salvato: `quoteCostanti` (true = cifra costante, false = per scadenza scelto, assente = nessuna scelta).
- **Quanto versare nel mese** (Acqua alla gola, mese corrente e i prossimi 11 con ‹ ›): totale = **spese del mese** (scadenze di spesa fuori piano che cadono nel mese, più le scadute non confermate dopo il saldo inserito nel mese corrente) + **accantonamento** (quote degli impegni). Nel mese corrente mostra quanto è già pagato/accantonato e quanto resta; i mesi futuri presuppongono il piano rispettato. Il calcolo si rifà a ogni apertura in base ai mesi rimasti e a quanto è davvero nei fondi. Le **entrate** ricorrenti del mese servono solo al verdetto: *Fattibile* se, tolta la media delle **spese di tutti i giorni** (spese registrate senza scadenza, compreso «Non registrato», negli ultimi 3 mesi completi; il primo mese, di solito parziale, conta solo se è l'unico; escluse quelle già previste: che corrispondono a una scadenza per nome, o se grosse per categoria e importo simile, o riconosciute come ricorrenti dai movimenti, così una spesa messa nel piano non pesa due volte), coprono il totale, altrimenti *Non fattibile* con la cifra mancante. Né le entrate né le spese di tutti i giorni cambiano mai l'importo da versare.
- **Scelta del mese**: nel mese corrente scegli «Spese + accantonamento» (accantona le quote) oppure «Solo spese fisse». Con «solo spese» questo mese non si accantona nulla, quanto già nei fondi resta e le quote si ridistribuiscono sui mesi rimasti (l'app mostra prima di quanto salgono); la scelta si annulla o si cambia («Ho cambiato idea»). Se un impegno scade proprio nel mese saltato, la parte non coperta dal fondo diventa spesa del mese. La tabella «Le tue scelte» riporta, mese per mese, la scelta, il versato e il totale nei fondi. Dato salvato: campo facoltativo `soloSpese` (mesi AAAA-MM), incluso nel backup.
- **Confronta con la banca** (Home, azione rapida «Banca»): inserisci il saldo *disponibile* della banca. Se non coincide, l'app mostra la differenza e le scadenze ancora da confermare, poi puoi registrare la differenza come «Non registrato» (visibile nel Report) oppure ripartire da un nuovo saldo. Dopo 7 giorni senza controllo compare un promemoria. Se nei fondi c'è denaro, l'app chiede prima **dove stanno i soldi accantonati**: «sullo stesso conto» (la banca mostra saldo + fondi, quindi il confronto, «Imposta come nuovo saldo» e «Correggi il saldo» usano la cifra della banca comprensiva dei fondi e il disponibile è banca − fondi) oppure «su un altro conto» (la banca mostra solo il disponibile). La scelta si cambia anche in Impostazioni.

## QR code e pagamenti

**Cosa fa oggi l'app (senza servizi esterni)**
- Legge il **testo** di due formati: avviso pagoPA `PAGOPA|002|<codice avviso 18 cifre>|<CF ente 11 cifre>|<importo in centesimi>` e QR bancario EPC (`BCD`, bonifico SEPA). Controlla codice avviso, codice fiscale dell'ente (cifra di controllo) e IBAN (mod 97). Tutto in `qr.js`, senza rete.
- **Lettura dalla foto**: dove il browser offre `BarcodeDetector` (Chrome su Android) compare «Fotografa il QR dell'avviso». Su iPhone/Safari l'API non esiste: si inquadra il QR con la fotocamera, si copia il testo e lo si incolla, oppure si scrivono i codici a mano. Per leggere il QR anche su iPhone servirebbe una libreria di decodifica (ad esempio ZXing o jsQR) copiata nel progetto: è una nuova dipendenza, quindi non è inclusa.
- **Pagamento fuori dall'app**: l'app non esegue pagamenti, non tocca denaro e non chiede credenziali. Mostra i dati da copiare, apre `https://checkout.pagopa.it/` (o rimanda all'app della banca per il bonifico) e dopo il pagamento si conferma con «Ho pagato». Se la scadenza è nel piano, l'importo esce prima dal fondo.

**Cosa richiederebbe un pagamento dentro l'app**
- Un contratto con un prestatore di servizi di pagamento (PSP) aderente a pagoPA o un'integrazione PISP (PSD2), con requisiti di autorizzazione, antiriciclaggio e sicurezza (SCA), più un backend. Il punto di estensione è `istruzioniPagamento` in `pagamenti.js`, che oggi restituisce solo canali esterni.

## Dati, privacy e sicurezza

- I dati stanno solo nel browser (chiave `scadenzario.pwa.v5`), nessuna richiesta di rete con dati dell'utente. Dopo il primo salvataggio l'app chiede al browser l'**archiviazione permanente**.
- **Backup**: esportazione JSON completa; il ripristino accetta backup v1–v5, li valida (limite 5 MB), rifiuta file non riconosciuti o malevoli e chiede conferma mostrando cosa contengono. In Home compare un **promemoria** se non c'è un backup recente delle ultime modifiche (dopo 5 salvataggi, poi ogni 14 giorni). Dove il browser offre «Salva con nome» (Chrome, Edge) il backup risulta fatto solo se il file è stato scritto: annullando la finestra il promemoria resta. Altrove il download non dice se è riuscito e il backup si considera fatto.
- **Orologio del dispositivo indietro** (viaggio verso ovest, data corretta a mano): i dati salvati non hanno mai date future, quindi se arrivano a una data successiva al calendario del dispositivo l'orologio è indietro. Fino a 2 giorni l'app usa come «oggi» la data più recente dei dati, lo dice con un messaggio e continua normalmente finché il calendario la raggiunge; vale anche per il ripristino di un backup. Oltre i 2 giorni non indovina: spiega di controllare data, ora e fuso orario e permette di **esportare i dati salvati** così come sono, senza proporre un ripristino che li sovrascriverebbe. «Esporta i dati salvati» compare in ogni schermata «Non riesco ad aprire i dati».
- **Prestazioni**: le date delle ricorrenze sono in cache (chiave: inizio, cadenza, fine, regola mensile, mesi esclusi, mai l'oggetto), perché il motore le genera sempre dalla prima scadenza. Con 3 anni di movimenti e 12 impegni i calcoli della Home scendono da circa 120 ms a circa 10 ms per ogni tocco.
- **Migrazione**: al primo avvio vengono convertiti i dati `v4`, `v3` o `v1`; le chiavi vecchie restano intatte per il rollback finché non si cancella tutto.
- Formato: `{ schemaVersion: 5, profilo, categorie, conto, movimenti[], ricorrenze[], archivioV3, soloSpese?, quoteCostanti?, imprevisti?, rimandati?, ignorati?, esempio? }`. Importi sempre in centesimi interi. I campi facoltativi sono elencati una sola volta in `CAMPI_FACOLTATIVI` (movimenti.js): la validazione li accetta e la riapertura o il ripristino di un backup li conservano tutti. `conto.fondiSulConto` (facoltativo, booleano) dice se i fondi stanno sullo stesso conto della banca; assente = scelta non ancora fatta (comportamento come «su un altro conto»). Una ricorrenza di spesa che si ripete può avere `aumentoAnnuo` (intero 1–30) con `aumentoDal` (la scadenza a cui vale `importoCents`). Una ricorrenza di spesa può avere il campo facoltativo `pagaCon` (`{canale:'pagopa', codiceAvviso, cfEnte}` oppure `{canale:'bonifico', iban, beneficiario, causale?}`): sono solo dati per pagare, mai credenziali.
- Protezioni: `escapeHtml` su ogni valore mostrato (anche il testo letto dai QR), Content Security Policy (solo lo script della build, nessuna risorsa esterna, niente form verso l'esterno), blocco dei salvataggi se un'altra scheda modifica i dati, rollback completo se il salvataggio fallisce (es. memoria piena).

## App per iPhone e Android

Le app sono il sito dentro un involucro nativo [Capacitor](https://capacitorjs.com) 9: stesso codice, stessi dati locali, nessun server. Il sito nel browser resta identico; le funzioni native si accendono solo se c'è `window.Capacitor` (`nativa()` in `app-source.js`).

**Cosa cambia nell'app nativa**

- **Promemoria delle scadenze** (`promemoria.js`, plugin Local Notifications): in Impostazioni → «Avvisami il giorno prima di ogni pagamento». Una notifica alle 09:00 del giorno prima per ogni giorno con spese non pagate (raggruppate), nei prossimi 60 giorni, più un avviso alle 18:00 del giorno dello stipendio se c'è ancora da accantonare. Le notifiche si riprogrammano a ogni salvataggio e quando l'app torna in primo piano; toccandone una si apre la schermata giusta. La scelta è salvata nel campo facoltativo `promemoria: true`. Se il permesso è negato l'app lo dice e non insiste.
- **Vibrazione leggera** (Haptics) quando si salva o si segna una spesa pagata.
- **Backup**: il file viene scritto nella cache dell'app e passato al foglio **Condividi** del sistema (File, Drive, mail…). Il backup risulta fatto solo se si sceglie una destinazione.
- Niente service worker né istruzioni di installazione; i testi dicono «su questo telefono».
- Android: il permesso `SCHEDULE_EXACT_ALARM` è tolto di proposito nel manifest (Google Play lo limita alle sveglie e ai calendari); un promemoria può arrivare con qualche minuto di ritardo.

**Requisiti**: Android Studio con Android SDK (per Android), un Mac con Xcode 16 o successivo (per iPhone; le dipendenze iOS usano Swift Package Manager, niente CocoaPods). Questo repository non compila le app da solo.

**Flusso di lavoro**

```bash
npm run verify     # sito verde
npm run app:sync   # copia il sito e i plugin nei progetti nativi
npm run app:android   # oppure app:ios, poi Run o Archive dall'IDE
```

**Prima della pubblicazione**

- Cambiare `appId` in `capacitor.config.json` (oggi `com.scadenzario.app`, segnaposto) con un identificativo proprio, **prima** del primo caricamento: dopo non si può più cambiare. Va cambiato anche nei progetti nativi (`npx cap sync` non lo riscrive dopo la creazione).
- Icone e schermata d'avvio: le immagini sorgente sono in `resources/` (generate da `icons/icon.svg`); si applicano ai progetti con `npx @capacitor/assets generate --assetPath resources`.
- Account: Google Play Console (Android) e Apple Developer Program (iPhone); firma dell'app da Android Studio e Xcode.
- Scheda dello store: descriverla come «promemoria e pianificazione», non come app di pagamento. L'app non vende né incassa nulla e non esegue pagamenti (apre il sito pagoPA o rimanda all'app della banca), quindi non rientra nelle regole sui pagamenti in-app. La foto del QR usa il selettore di file del sistema: non serve il permesso della fotocamera.
- Privacy: i dati restano sul dispositivo e non c'è raccolta (App Store: «Data Not Collected»; Google Play: sezione Sicurezza dei dati senza dati raccolti). Serve comunque un'informativa privacy pubblicata a un URL.
- Screenshot per le schede degli store.

## Rilascio

1. `npm run verify` deve essere verde.
2. Commit dei sorgenti **e** dei file generati (il sito è statico e viene servito così com'è).
3. Merge su `main`: la CI ripete i test e pubblica.

## Archivio

`_archivio/` contiene il codice tolto con la semplificazione (bonus e radar con OpenAI, Flutter, vecchia interfaccia, documenti). Non fa parte del prodotto: non entra nella build, nel sito, nei controlli né nei test. Dettagli in [`_archivio/README.md`](_archivio/README.md).
