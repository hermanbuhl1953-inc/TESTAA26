// Generato: modificare planning.js, qr.js, pagamenti.js, movimenti.js, archivio.js, esempio.js, promemoria.js, app-source.js, index.template.html e styles.css.
const SHELL_ID = "4277b7ce6fcd064e7a9f";
if (typeof document !== 'undefined' && document.head) {
  document.querySelectorAll('link[rel="stylesheet"], style[data-scadenzario-shell]').forEach(node => node.remove());
  const style = document.createElement('style');
  style.dataset.scadenzarioShell = SHELL_ID;
  style.textContent = "/* Scadenzario: stile unico, pensato prima per il telefono (360–430 px, una mano, verticale).\n   Ordine: 1. variabili (chiaro/scuro) · 2. base · 3. struttura · 4. componenti · 5. schermate · 6. schermi larghi · 7. movimento.\n   Regole della casa:\n   - colori, spazi, raggi, dimensioni del testo e ombre del tema stanno nelle variabili\n     (eccezione: le trasparenze bianche sopra il riquadro scuro, che non cambiano col tema);\n   - un selettore si definisce una sola volta per contesto (il controllo è in scripts/check.mjs);\n   - i controlli toccabili sono alti almeno 44 px;\n   - uno stato non si comunica mai solo col colore (c'è sempre un testo o un simbolo);\n   - testo mai sotto i 12 px. */\n\n/* ---- 1. Variabili ---------------------------------------------------------------------------------- */\n:root {\n  color-scheme: light;\n  /* Superfici */\n  --pagina: #f2f3f7;\n  --superficie: #ffffff;\n  --tenue: #eef1f5;\n  --linea: #dfe3e8;\n  --bordo-campo: #7b8794;\n  --velo: rgb(8 16 26 / .45);\n  /* Testo e marca */\n  --testo: #14202c;\n  --testo-2: #56636f;\n  --primario: #0a2540;\n  --su-primario: #ffffff;\n  --fuoco: #2f6fb3;\n  /* Stati: sempre insieme a testo o simbolo */\n  --ok: #17613f;          --ok-sfondo: #e3f3ea;\n  --info: #1f4f8a;        --info-sfondo: #e8eef6;\n  --attenzione: #7a4a00;  --attenzione-sfondo: #fdf0d9;\n  --errore: #a8261b;      --errore-sfondo: #fbe9e7;  --su-errore: #ffffff;\n  /* Importi e grafici */\n  --spesa: #a8331f;\n  --entrata: #17613f;\n  --risparmio: #1f5fae;\n  --serie-spese: #f47230;\n  --serie-saldo: #257de0;\n  --traccia: #e7eaee;\n  /* Riquadro in evidenza (hero) */\n  --hero-da: #0a2540;\n  --hero-a: #0f5560;\n  --su-hero: #ffffff;\n  --su-hero-2: #d4e6ee;\n  --hero-velo: rgb(255 255 255 / .14);\n  --hero-linea: rgb(255 255 255 / .28);\n  --hero-negativo: #ffd1cc;\n  /* Spazi (multipli di 4 px) */\n  --s-1: .25rem; --s-2: .5rem; --s-3: .75rem; --s-4: 1rem; --s-5: 1.25rem; --s-6: 1.5rem;\n  --margine: var(--s-4);\n  /* Testo */\n  --t-xs: .78rem;   /* didascalie, badge, etichette della barra: minimo 12 px */\n  --t-s: .875rem;   /* dettagli, note */\n  --t-m: 1rem;      /* testo e campi (16 px: iPhone non ingrandisce) */\n  --t-l: 1.0625rem; /* titoli delle card */\n  --t-xl: 1.375rem; /* cifre secondarie */\n  --t-2xl: 1.875rem;/* titolo della pagina */\n  --t-cifra: 2.5rem;/* cifra principale */\n  /* Raggi */\n  --r-xs: 4px; --r-s: 10px; --r-m: 14px; --r-l: 20px; --r-xl: 24px; --r-pillola: 999px;\n  /* Ombre */\n  --ombra-1: 0 1px 2px rgb(16 32 48 / .05);\n  --ombra-2: 0 1px 3px rgb(16 32 48 / .18);\n  --ombra-3: 0 -10px 30px rgb(16 32 48 / .25);\n  --ombra-toast: 0 8px 24px rgb(8 16 26 / .25);\n  /* Tocco e barre */\n  --tocco: 44px;\n  --tocco-comodo: 48px;\n  --barra: 60px;\n  /* Zone sicure: notch, isola dinamica, barra dei gesti. Capacitor su Android può passarle come variabili. */\n  --sa-alto: var(--safe-area-inset-top, env(safe-area-inset-top, 0px));\n  --sa-basso: var(--safe-area-inset-bottom, env(safe-area-inset-bottom, 0px));\n  --sa-sinistra: var(--safe-area-inset-left, env(safe-area-inset-left, 0px));\n  --sa-destra: var(--safe-area-inset-right, env(safe-area-inset-right, 0px));\n  /* Movimento */\n  --curva: cubic-bezier(.2, .8, .2, 1);\n\n  /* Telefono: niente riquadro grigio al tocco, niente attesa del doppio tocco per lo zoom. */\n  -webkit-tap-highlight-color: transparent;\n  touch-action: manipulation;\n  font-family: system-ui, -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;\n  font-size: 16px;\n  line-height: 1.45;\n  color: var(--testo);\n  background: var(--pagina);\n}\n@media (prefers-color-scheme: dark) {\n  :root {\n    color-scheme: dark;\n    --pagina: #0d131a;\n    --superficie: #18222d;\n    --tenue: #24303c;\n    --linea: #2e3b48;\n    --bordo-campo: #8593a1;\n    --velo: rgb(0 0 0 / .55);\n    --testo: #eef2f6;\n    --testo-2: #a6b2bd;\n    --primario: #9cc7ff;\n    --su-primario: #0b1622;\n    --fuoco: #9cc7ff;\n    --ok: #7fd6a6;          --ok-sfondo: #183427;\n    --info: #a9c9f5;        --info-sfondo: #1e2f45;\n    --attenzione: #ffd08a;  --attenzione-sfondo: #3a2c14;\n    --errore: #ff9a8f;      --errore-sfondo: #3a1f1c;  --su-errore: #2a0f0c;\n    --spesa: #ff9a85;\n    --entrata: #7fd6a6;\n    --risparmio: #8fbcff;\n    --serie-spese: #e76624;\n    --serie-saldo: #338ced;\n    --traccia: #2a3642;\n    --hero-da: #173a5e;\n    --hero-a: #11545c;\n    --su-hero-2: #c3d8e2;\n    --ombra-1: 0 1px 2px rgb(0 0 0 / .4);\n    --ombra-2: 0 1px 3px rgb(0 0 0 / .5);\n  }\n}\n\n/* ---- 2. Base --------------------------------------------------------------------------------------- */\n* { box-sizing: border-box; }\nhtml { margin: 0; }\nbody { margin: 0; min-height: 100vh; background: var(--pagina); -webkit-font-smoothing: antialiased; }\np { margin: 0; }\nh1 { margin: 0; font-size: 1.35rem; letter-spacing: -.01em; }\nh2 { margin: 0 0 var(--s-3); font-size: var(--t-m); font-weight: 650; letter-spacing: -.01em; }\nh3 { margin: var(--s-3) 0 .4rem; font-size: var(--t-s); color: var(--testo-2); font-weight: 600; }\nbutton, input { font: inherit; color: inherit; }\n:focus-visible { outline: 3px solid var(--fuoco); outline-offset: 2px; }\n/* Focus spostato dal codice su titoli e contenuto (cambio scheda, riga sparita): non sono controlli, niente anello. */\nh1[tabindex=\"-1\"]:focus, main[tabindex=\"-1\"]:focus { outline: none; }\n[hidden] { display: none !important; }\n.visually-hidden { position: absolute; width: 1px; height: 1px; overflow: hidden; clip: rect(0 0 0 0); white-space: nowrap; }\n.centrato { text-align: center; }\n.nota-piccola { color: var(--testo-2); font-size: var(--t-s); }\n.negativo { color: var(--spesa); }\n.importo-spesa, .importo-risparmio { color: var(--spesa); }\n.importo-entrata, .importo-prelievo { color: var(--entrata); }\n.errore { color: var(--errore); font-weight: 600; }\n.errore:empty { display: none; }\n@media (display-mode: standalone) { body { overscroll-behavior-y: none; } }\nhtml.con-foglio body { overflow: hidden; }\n\n/* ---- 3. Struttura: testata, contenuto, barra delle aree, sottomenu ---------------------------------- */\n/* Lo spazio in fondo lascia vedere l'ultima riga sopra la barra; con un messaggio aperto anche sopra il messaggio. */\n.app { max-width: 1120px; margin: 0 auto; padding-bottom: calc(var(--barra) + var(--s-4) + var(--sa-basso)); }\nbody:has(> .toast:not([hidden])) .app { padding-bottom: calc(var(--barra) + 6rem + var(--sa-basso)); }\n/* La testata scende sotto l'orologio, il notch e l'isola dinamica (app iPhone, Android a tutto schermo, PWA installata). */\n.testata { display: flex; align-items: center; gap: .6rem; padding: calc(var(--sa-alto) + var(--s-3)) calc(var(--sa-destra) + var(--margine)) var(--s-2) calc(var(--sa-sinistra) + var(--margine)); }\n.marchio { display: grid; place-items: center; width: 28px; height: 28px; border-radius: 8px; background: linear-gradient(135deg, var(--hero-da), var(--hero-a)); color: var(--su-hero); font-size: var(--t-s); font-weight: 700; }\n.nome-app { font-size: var(--t-l); font-weight: 700; letter-spacing: -.01em; }\n.profilo { margin-left: auto; max-width: 40%; overflow: hidden; color: var(--testo-2); font-size: var(--t-s); text-overflow: ellipsis; white-space: nowrap; }\n.testata .impostazioni { margin-left: auto; display: grid; place-items: center; }\n.profilo + .impostazioni { margin-left: 0; }\n.testata .impostazioni .icona { width: 22px; height: 22px; fill: none; stroke: currentColor; stroke-width: 1.8; stroke-linecap: round; stroke-linejoin: round; }\n.testata .impostazioni[aria-current=\"page\"] { background: var(--primario); color: var(--su-primario); }\n.contenuto { display: grid; gap: var(--s-4); padding: 0 calc(var(--sa-destra) + var(--margine)) var(--s-4) calc(var(--sa-sinistra) + var(--margine)); }\n.titolo-pagina { margin-top: var(--s-1); font-size: var(--t-2xl); font-weight: 700; letter-spacing: -.025em; line-height: 1.15; }\n.banner-esempio { display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: 0 var(--s-3); max-width: 720px; margin: var(--s-2) var(--margine); padding: .55rem .9rem; border-radius: var(--r-m); background: var(--info-sfondo); color: var(--info); font-size: var(--t-s); }\n/* Barra delle aree: in basso sul telefono (traslucida, sopra la barra dei gesti), pillola in alto da 900 px. */\n.schede { position: fixed; z-index: 7; left: 0; right: 0; bottom: 0; display: grid; grid-template-columns: repeat(5, 1fr); padding: 0 var(--sa-destra) var(--sa-basso) var(--sa-sinistra); border-top: 1px solid var(--linea); background: color-mix(in srgb, var(--superficie) 84%, transparent); -webkit-backdrop-filter: saturate(1.8) blur(20px); backdrop-filter: saturate(1.8) blur(20px); }\n.scheda { display: grid; justify-items: center; align-content: center; gap: 2px; min-width: 0; min-height: var(--barra); padding: 0 2px; border: 0; background: none; color: var(--testo-2); font-size: var(--t-xs); font-weight: 500; line-height: 1.15; cursor: pointer; }\n.scheda .icona { width: 24px; height: 24px; fill: none; stroke: currentColor; stroke-width: 1.8; stroke-linecap: round; stroke-linejoin: round; }\n.scheda[aria-current=\"page\"] { color: var(--primario); font-weight: 700; }\n.scheda[aria-current=\"page\"] .icona { width: 52px; height: 28px; padding: 2px 14px; border-radius: var(--r-pillola); background: var(--info-sfondo); }\n.scheda[aria-expanded=\"true\"] { color: var(--primario); }\n.scheda-nuovo { align-content: center; }\n.nuovo-cerchio { display: grid; place-items: center; width: 52px; height: 52px; margin-top: -14px; border-radius: 50%; background: var(--primario); color: var(--su-primario); box-shadow: 0 4px 14px rgb(10 37 64 / .3); }\n.scheda-nuovo .icona { width: 26px; height: 26px; stroke-width: 2.4; }\n.scheda-nuovo:active .nuovo-cerchio { filter: brightness(1.15); }\n/* Sottomenu delle aree: foglio dal basso sopra la barra (telefono), riquadro sotto la pillola (desktop). */\n.sottomenu-sfondo { position: fixed; inset: 0; z-index: 6; padding: 0; border: 0; background: rgb(8 16 26 / .38); cursor: default; }\n.sottomenu { position: fixed; z-index: 8; left: 0; right: 0; bottom: calc(var(--barra) + var(--sa-basso)); padding: .6rem var(--s-3) var(--s-3); border-radius: var(--r-l) var(--r-l) 0 0; background: var(--superficie); box-shadow: 0 -8px 24px rgb(16 32 48 / .18); }\n.sottomenu-titolo { margin: .1rem .4rem .4rem; color: var(--testo-2); font-size: var(--t-xs); font-weight: 700; letter-spacing: .04em; text-transform: uppercase; }\n.sottomenu ul { display: grid; margin: 0; padding: 0; list-style: none; }\n.sottomenu-voce { display: flex; align-items: center; justify-content: space-between; gap: var(--s-3); width: 100%; min-height: 52px; padding: 0 .6rem; border: 0; border-radius: 12px; background: none; color: var(--testo); font: inherit; font-weight: 600; text-align: left; cursor: pointer; }\n.sottomenu-voce:hover { background: var(--tenue); }\n.sottomenu li + li .sottomenu-voce { border-top: 1px solid var(--linea); border-radius: 0; }\n/* Scrivendo in un campo della pagina la barra sparisce: lo spazio serve alla tastiera. */\n@media (max-width: 899px) {\n  .app:has(main input:focus, main textarea:focus, main select:focus) .barra-aree { display: none; }\n}\n\n/* ---- 4. Componenti ---------------------------------------------------------------------------------- */\n/* Card e sezioni che si aprono */\n.card { min-width: 0; padding: 1.15rem 1.2rem; border: 1px solid transparent; border-radius: var(--r-l); background: var(--superficie); box-shadow: var(--ombra-1); }\n.card > h2 { font-size: var(--t-l); }\n.card-testa { display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: var(--s-2); }\n.card-testa h2 { margin: 0; }\ndetails.card > summary { display: flex; align-items: center; min-height: var(--tocco); font-weight: 600; cursor: pointer; }\n.piega > summary { justify-content: space-between; gap: var(--s-2); list-style: none; }\n.piega > summary::-webkit-details-marker { display: none; }\n.piega > summary h2 { margin: 0; font-size: var(--t-m); }\n.piega > summary::after { content: '›'; color: var(--testo-2); font-size: 1.3rem; transform: rotate(90deg); }\n.piega[open] > summary { margin-bottom: var(--s-2); }\n.piega[open] > summary::after { transform: rotate(-90deg); }\n\n/* Pulsanti: pieni e colorati, mai solo bordo; il principale è scuro, il distruttivo rosso. */\n.button { display: inline-flex; align-items: center; justify-content: center; gap: .4rem; min-height: var(--tocco-comodo); padding: 0 1.1rem; border: 1px solid transparent; border-radius: var(--r-pillola); background: var(--info-sfondo); color: var(--info); font-weight: 600; text-decoration: none; cursor: pointer; }\n.button.primario { border-color: var(--primario); background: var(--primario); color: var(--su-primario); }\n.button.distruttivo { background: var(--errore-sfondo); color: var(--errore); }\n.button.distruttivo-pieno { border-color: var(--errore); background: var(--errore); color: var(--su-errore); }\n.button.piccolo { min-height: var(--tocco); padding: 0 .8rem; font-size: var(--t-s); }\n.button .icona { flex: none; width: 1.2rem; height: 1.2rem; fill: none; stroke: currentColor; stroke-width: 1.8; stroke-linecap: round; stroke-linejoin: round; }\n/* Link d'azione: sottolineati (riconoscibili anche senza colore); l'area di tocco si allarga oltre il testo. */\n.text-button { position: relative; min-height: var(--tocco); padding: 0 var(--s-2); border: 0; background: none; color: var(--fuoco); font-weight: 600; text-decoration: underline; text-decoration-thickness: 1px; text-underline-offset: 3px; cursor: pointer; }\n.text-button::after { content: ''; position: absolute; inset: -6px -4px; }\n.icon-button { min-width: var(--tocco); min-height: var(--tocco); border: 0; border-radius: 50%; background: var(--superficie); color: var(--testo); font-size: 1.3rem; line-height: 1; cursor: pointer; }\n.icon-button[disabled] { opacity: .35; cursor: default; }\n.azioni { display: flex; flex-wrap: wrap; gap: .6rem; margin-top: var(--s-3); }\n.azioni .button { flex: 1 1 auto; }\n.azioni.secondarie { margin-top: var(--s-4); padding-top: var(--s-4); border-top: 1px solid var(--linea); }\n\n/* Campi */\n.campo { display: grid; gap: .3rem; min-width: 0; color: var(--testo-2); font-size: var(--t-s); }\n.campo input { width: 100%; min-height: var(--tocco-comodo); padding: 0 var(--s-3); border: 1px solid var(--bordo-campo); border-radius: 12px; background: var(--superficie); color: var(--testo); font-size: var(--t-m); }\n.campo textarea { width: 100%; padding: .6rem .7rem; border: 1px solid var(--bordo-campo); border-radius: 12px; background: var(--superficie); color: var(--testo); font: inherit; font-family: ui-monospace, SFMono-Regular, Menlo, monospace; font-size: var(--t-m); resize: vertical; }\n.riga-campi { display: grid; gap: var(--s-3); }\n.riga-form { display: grid; gap: .6rem; }\n.campo-importo { display: grid; gap: .3rem; color: var(--testo-2); font-size: var(--t-s); text-align: center; }\n.campo-importo input { width: 100%; min-height: 88px; padding: 0 var(--s-4); border: 2px solid transparent; border-radius: var(--r-l); background: var(--tenue); color: var(--testo); font-size: 2.7rem; font-weight: 700; font-variant-numeric: tabular-nums; letter-spacing: -.02em; text-align: center; }\n.campo-importo input:focus { border-color: var(--fuoco); background: var(--superficie); outline: none; box-shadow: 0 0 0 4px color-mix(in srgb, var(--fuoco) 22%, transparent); }\n\n/* Scelte: chip, segmenti, tipo del movimento */\n.chips { display: flex; flex-wrap: wrap; gap: var(--s-2); margin: 0; padding: 0; border: 0; list-style: none; }\n.chips legend { margin-bottom: .4rem; padding: 0; color: var(--testo-2); font-size: var(--t-s); }\n.chip { min-height: var(--tocco); padding: 0 .95rem; border: 1px solid var(--linea); border-radius: var(--r-pillola); background: var(--superficie); font-weight: 500; cursor: pointer; }\n.chip[aria-pressed=\"true\"] { border-color: var(--primario); background: var(--primario); color: var(--su-primario); box-shadow: var(--ombra-1); }\n.chip[aria-pressed=\"true\"]::before { content: '✓ '; }\n.chip-nuova { border-style: dashed; color: var(--testo-2); }\n.chip-larga { justify-self: start; border-radius: var(--r-m); text-align: left; }\n.chip-statica { display: inline-flex; align-items: center; gap: .1rem; padding-right: 0; cursor: default; }\n.chip-x { min-width: var(--tocco); min-height: var(--tocco); border: 0; background: none; color: var(--testo-2); font-size: 1.2rem; cursor: pointer; }\n.chip-data { display: inline-flex; align-items: center; padding: 0 .55rem; }\n.chip-data input { min-height: 42px; border: 0; background: none; color: inherit; font-size: var(--t-m); font-weight: 600; }\n.chip-data.scelta { border-color: var(--primario); background: var(--primario); color: var(--su-primario); }\n/* Categorie su una riga che scorre di lato: le più usate sono le prime.\n   Un fieldset non si stringe sotto il contenuto (min-inline-size: min-content): senza questo allarga il foglio. */\n.chips-riga { flex-wrap: nowrap; min-width: 0; min-inline-size: 0; margin: 0 -1.1rem; padding: 0 1.1rem 2px; overflow-x: auto; scroll-padding-inline: 1.1rem; scrollbar-width: none; }\n.chips-riga::-webkit-scrollbar { display: none; }\n.chips-riga .chip { flex: none; }\n.segmenti { display: grid; grid-template-columns: repeat(4, 1fr); gap: 3px; margin: var(--s-2) 0; padding: 3px; border-radius: 12px; background: var(--tenue); }\n.segmento { min-height: var(--tocco); border: 0; border-radius: 9px; background: none; color: var(--testo-2); font-size: var(--t-s); font-weight: 600; cursor: pointer; }\n.segmento[aria-pressed=\"true\"] { background: var(--superficie); color: var(--testo); box-shadow: var(--ombra-2); }\n.registra { display: grid; gap: var(--s-4); }\n.registra .azioni { margin-top: 0; }\n.tipo-toggle { display: grid; grid-template-columns: repeat(3, 1fr); gap: 4px; padding: 5px; border-radius: var(--r-pillola); background: var(--tenue); }\n.tipo { min-height: var(--tocco-comodo); border: 0; border-radius: var(--r-pillola); background: none; color: var(--testo-2); font-weight: 600; cursor: pointer; }\n.tipo[aria-pressed=\"true\"] { background: var(--superficie); box-shadow: var(--ombra-2); }\n.tipo-spesa[aria-pressed=\"true\"] { color: var(--spesa); }\n.tipo-risparmio[aria-pressed=\"true\"] { color: var(--risparmio); }\n.tipo-entrata[aria-pressed=\"true\"] { color: var(--entrata); }\n.tipo-fisso { color: var(--testo-2); font-weight: 700; }\n\n/* Stato: badge, esiti, avvisi in riga (testo + simbolo, il colore rinforza soltanto) */\n.badge { display: inline-block; padding: .1rem var(--s-2); border-radius: var(--r-pillola); font-size: var(--t-xs); font-weight: 600; white-space: normal; }\n.badge-ok { background: var(--ok-sfondo); color: var(--ok); }\n.badge-ritardo { background: var(--attenzione-sfondo); color: var(--attenzione); }\n.badge-linea { background: var(--info-sfondo); color: var(--info); }\n.esito { margin: var(--s-3) 0 0; padding: .6rem var(--s-3); border: 1px solid var(--linea); border-radius: var(--r-s); }\n.esito-ok::before { content: \"✓ \"; font-weight: 700; }\n.esito-ko { border: 2px solid var(--serie-spese); }\n.esito-ko::before { content: \"! \"; font-weight: 700; }\n.avviso-riga { padding: .6rem .8rem; border-radius: var(--r-m); background: var(--attenzione-sfondo); color: var(--attenzione); font-size: var(--t-s); line-height: 1.35; }\n/* Link dentro una frase: alto 44 px ma senza allargare la riga (margini negativi). */\n.avviso-riga .text-button, .banner-esempio .text-button { display: inline-flex; align-items: center; min-height: var(--tocco); margin-block: -12px; padding: 0 .15rem; color: inherit; vertical-align: middle; }\n/* Stato vuoto: frase al centro e, se c'è, il passo successivo. */\n.vuoto { display: grid; justify-items: center; gap: var(--s-3); padding: var(--s-5) var(--s-4); border-radius: var(--r-m); background: var(--tenue); color: var(--testo-2); text-align: center; }\n\n/* Barre di avanzamento e anello */\n.barre { display: grid; gap: .7rem; margin: 0; padding: 0; list-style: none; }\n.barra-testa { display: flex; justify-content: space-between; gap: var(--s-2); font-size: var(--t-s); }\n.barra-valore { color: var(--testo-2); font-variant-numeric: tabular-nums; white-space: nowrap; }\n.barra-traccia { height: 8px; margin-top: var(--s-1); border-radius: var(--r-pillola); background: var(--traccia); }\n.barra { height: 100%; border-radius: var(--r-pillola); background: var(--serie-spese); }\n.barra-fondo { background: var(--serie-saldo); }\n.anello { --p: 0; flex: none; display: grid; place-items: center; width: 84px; height: 84px; border-radius: 50%; background: conic-gradient(var(--su-hero) calc(var(--p) * 1%), rgb(255 255 255 / .22) 0); }\n.anello span { display: grid; place-items: center; gap: 0; width: 68px; height: 68px; border-radius: 50%; background: var(--hero-a); font-size: .95rem; font-weight: 700; line-height: 1.05; text-align: center; }\n.anello small { color: var(--su-hero-2); font-size: .75rem; font-weight: 600; }\n\n/* Righe: movimenti, scadenze, ricorrenze (data · titolo e dettaglio · importo · azioni) */\n.righe { margin: 0; padding: 0; list-style: none; }\n.riga { display: flex; align-items: center; gap: var(--s-2); min-height: 56px; padding: .3rem 0; border-top: 1px solid var(--linea); }\n.riga:first-child { border-top: 0; }\n.riga-apri { flex: 1; display: flex; align-items: center; gap: var(--s-3); min-width: 0; min-height: 56px; padding: var(--s-2) 0; border: 0; background: none; text-align: left; cursor: pointer; }\n.riga-apri:active { background: var(--tenue); }\n.riga-testo { flex: 1; display: grid; min-width: 0; }\n.riga-titolo { overflow: hidden; font-weight: 500; text-overflow: ellipsis; white-space: nowrap; }\n.riga-dettaglio { overflow: hidden; color: var(--testo-2); font-size: var(--t-s); text-overflow: ellipsis; white-space: nowrap; }\n.riga strong { font-variant-numeric: tabular-nums; white-space: nowrap; }\n.riga-freccia { color: var(--testo-2); font-size: 1.2rem; line-height: 1; }\n.riga-data { min-width: 3.6rem; color: var(--testo-2); font-size: var(--t-s); font-weight: 600; }\n.riga-azioni { display: flex; gap: .4rem; }\n.riga-scadenza, .riga-ricorrenza { flex-wrap: wrap; padding: var(--s-2) 0; }\n.riga-scadenza .riga-azioni, .riga-ricorrenza .riga-azioni { flex-basis: 100%; justify-content: flex-end; }\n.riga.scaduta .riga-data, .riga.scaduta .riga-dettaglio { color: var(--attenzione); font-weight: 700; }\n.titolo-scadute { color: var(--attenzione); }\n.data-pillola { display: inline-grid; place-items: center; min-width: 3.8rem; padding: .3rem .4rem; border-radius: var(--r-s); background: var(--info-sfondo); color: var(--info); font-size: var(--t-xs); text-align: center; }\n.riga-prossima { flex-wrap: wrap; gap: .6rem; padding: .35rem 0; }\n.riga-prossima .button.piccolo { flex: none; }\n.riga-prossima .altro { flex: none; border-color: transparent; color: var(--testo-2); font-size: 1.2rem; }\n.righe-prossime .riga-testo { flex: 1; min-width: 0; }\n.riga-extra { flex-basis: 100%; flex-wrap: wrap; justify-content: flex-end; padding-bottom: .3rem; }\n/* Mese delle scadenze in arrivo: resta in alto (sotto il notch) mentre scorri il suo elenco. */\n.mese-gruppo { position: sticky; top: var(--sa-alto); z-index: 1; display: flex; justify-content: space-between; gap: var(--s-2); margin: .6rem -.4rem 0; padding: .45rem .4rem; border-bottom: 1px solid var(--linea); background: var(--superficie); color: var(--testo); font-size: var(--t-s); }\n.mese-gruppo .importo-spesa { font-variant-numeric: tabular-nums; }\n.mese-nav { display: flex; align-items: center; justify-content: space-between; gap: var(--s-2); }\n.mese-nav h1 { text-align: center; }\n.mese-nav h2 { flex: 1; min-width: 0; margin: 0; text-align: center; }\n.mese-nav .titolo-pagina { flex: 1; min-width: 0; text-align: center; }\n.mese-nav .icon-button { background: var(--tenue); }\n.mese-nav .icon-button:disabled { opacity: .4; }\n\n/* Tabelle: sul telefono ogni riga diventa una scheda (niente scorrimento laterale). */\n.tabella-storico { width: 100%; border-collapse: collapse; font-size: var(--t-s); }\n.tabella-storico th, .tabella-storico td { padding: .4rem .3rem; border-bottom: 1px solid var(--linea); text-align: left; }\n.tabella-storico .num { font-variant-numeric: tabular-nums; text-align: right; white-space: nowrap; }\n@media (max-width: 519px) {\n  .tabella-storico thead { position: absolute; width: 1px; height: 1px; overflow: hidden; clip: rect(0 0 0 0); }\n  .tabella-storico tr { display: grid; grid-template-columns: 1fr 1fr; gap: .15rem var(--s-3); padding: .6rem 0; border-bottom: 1px solid var(--linea); }\n  .tabella-storico th, .tabella-storico td { padding: 0; border: 0; }\n  .tabella-storico tbody th { grid-column: 1 / -1; }\n  .tabella-storico td:not(.num) { grid-column: 1 / -1; color: var(--testo-2); }\n  .tabella-storico .num { text-align: left; }\n  .tabella-storico .num::before { content: attr(data-etichetta) \" \"; color: var(--testo-2); font-variant-numeric: normal; }\n}\n.tabella-valori { margin-top: var(--s-2); font-size: var(--t-s); }\n.tabella-valori summary { display: flex; align-items: center; min-height: var(--tocco); color: var(--primario); font-weight: 600; cursor: pointer; }\n.tabella-valori table { width: 100%; border-collapse: collapse; font-variant-numeric: tabular-nums; }\n.tabella-valori th, .tabella-valori td { padding: .35rem var(--s-1); border-top: 1px solid var(--linea); text-align: right; }\n.tabella-valori th[scope=\"row\"], .tabella-valori thead th:first-child { font-weight: 500; text-align: left; }\n\n/* Fogli dal basso: «+», nuova spesa futura, serie in modifica */\n.foglio-sfondo { position: fixed; inset: 0; z-index: 20; background: var(--velo); }\n.foglio { position: fixed; z-index: 21; left: 0; right: 0; bottom: var(--tastiera, 0px); display: flex; flex-direction: column;\n  max-height: calc(100dvh - var(--tastiera, 0px) - max(12px, var(--sa-alto))); border-radius: 22px 22px 0 0; background: var(--superficie); color: var(--testo); box-shadow: var(--ombra-3); }\n.foglio::before { content: ''; flex: none; align-self: center; width: 38px; height: 5px; margin-top: 7px; border-radius: 3px; background: var(--linea); }\n.foglio-form { flex: 1; display: flex; flex-direction: column; gap: 0; min-height: 0; }\n.foglio-testa { display: flex; align-items: center; justify-content: space-between; gap: var(--s-2); padding: .55rem .7rem .2rem 1.1rem; }\n.foglio-testa h2 { margin: 0; font-size: 1.1rem; }\n.foglio-chiudi { border-color: transparent; color: var(--testo-2); }\n/* Colonna flessibile e figli che non si comprimono: con il foglio lungo scorre il corpo, non si schiaccia la riga delle categorie. */\n.foglio-corpo { display: flex; flex-direction: column; gap: .85rem; min-height: 0; padding: .3rem 1.1rem .8rem; overflow-x: hidden; overflow-y: auto; overscroll-behavior: contain; }\n.foglio-corpo > * { flex: none; }\n.foglio-piede { display: flex; gap: .6rem; padding: .6rem 1.1rem calc(.6rem + var(--sa-basso)); border-top: 1px solid var(--linea); }\n.foglio-piede .button.primario { flex: 1; }\n.foglio .campo-importo input { min-height: 72px; }\n.piu-opzioni { align-self: flex-start; padding-left: 0; text-decoration: none; }\n/* Domande dell'app (al posto delle finestre del browser): sopra tutto, anche sopra un foglio aperto. */\n.dialogo-sfondo { position: fixed; inset: 0; z-index: 30; background: var(--velo); }\n.dialogo { position: fixed; z-index: 31; left: 0; right: 0; bottom: var(--tastiera, 0px); display: grid; gap: var(--s-3);\n  max-height: calc(100dvh - var(--tastiera, 0px) - max(12px, var(--sa-alto))); margin: 0; padding: var(--s-5) calc(var(--margine) + var(--sa-destra)) calc(var(--s-4) + var(--sa-basso)) calc(var(--margine) + var(--sa-sinistra));\n  overflow-y: auto; border-radius: 22px 22px 0 0; background: var(--superficie); color: var(--testo); box-shadow: var(--ombra-3); }\n.dialogo h2 { margin: 0; font-size: var(--t-xl); line-height: 1.25; }\n.dialogo p { color: var(--testo-2); }\n.dialogo-azioni { display: grid; gap: var(--s-2); margin-top: var(--s-2); }\n\n/* Messaggi: in basso sopra la barra (con «Annulla»), avviso fisso in alto sotto il notch */\n.toast { position: fixed; z-index: 7; left: var(--margine); right: var(--margine); bottom: calc(var(--barra) + var(--s-2) + var(--sa-basso)); display: flex; align-items: center; justify-content: space-between; gap: var(--s-3); max-width: 560px; margin: 0 auto; padding: .55rem .55rem .55rem var(--s-4); border-radius: var(--r-m); background: var(--testo); color: var(--pagina); font-size: var(--t-s); font-weight: 500; line-height: 1.35; box-shadow: var(--ombra-toast); }\n.toast.errore { background: var(--errore); color: var(--su-errore); }\n.toast-azione { min-height: var(--tocco); padding: 0 .9rem; border: 1px solid currentColor; border-radius: var(--r-s); background: none; color: inherit; font-weight: 700; cursor: pointer; }\n.avviso { position: fixed; z-index: 6; top: calc(var(--sa-alto) + var(--s-2)); left: var(--s-2); right: var(--s-2); max-width: 640px; margin: 0 auto; padding: var(--s-3) var(--s-4); border: 1px solid var(--linea); border-radius: var(--r-m); background: var(--superficie); box-shadow: var(--ombra-toast); }\n.avviso-errore { border-color: var(--errore); background: var(--errore-sfondo); }\n\n/* Avvio: lo scheletro della Home al posto della pagina vuota */\n.avvio { display: grid; gap: var(--s-4); padding: calc(var(--sa-alto) + 4rem) var(--margine) 0; }\n.scheletro { height: 96px; border-radius: var(--r-l); background: var(--superficie); box-shadow: var(--ombra-1); }\n.scheletro-hero { height: 220px; border-radius: var(--r-xl); background: linear-gradient(140deg, var(--hero-da), var(--hero-a)); opacity: .85; }\n\n/* ---- 5. Schermate ---------------------------------------------------------------------------------- */\n/* Riquadro in evidenza (hero): Home, Acqua alla gola, Scadenze */\n.hero { display: grid; grid-template-columns: minmax(0, 1fr); gap: .6rem; background: linear-gradient(140deg, var(--hero-da), var(--hero-a)); color: var(--su-hero); }\n.hero h3 { color: var(--su-hero-2); }\n.hero .nota-piccola, .hero .riga-dettaglio, .hero .barra-valore { color: var(--su-hero-2); }\n.hero .barra-traccia { background: rgb(255 255 255 / .2); }\n.hero .barra-fondo { background: var(--su-hero); }\n.hero .button { border-color: transparent; background: var(--hero-velo); color: var(--su-hero); }\n.hero .button.primario { border-color: var(--su-hero); background: var(--su-hero); color: var(--hero-da); }\n.hero .avviso-riga { background: var(--hero-velo); color: var(--su-hero); }\n.hero .badge-ok, .hero .badge-linea, .hero .badge-ritardo { background: rgb(255 255 255 / .16); color: var(--su-hero); }\n.hero .hero-cifra.negativo { color: var(--hero-negativo); }\n.hero :focus-visible { outline-color: var(--su-hero); }\n.hero-testa { display: flex; align-items: center; justify-content: space-between; gap: var(--s-4); }\n.hero-etichetta { margin: 0; color: var(--su-hero-2); font-size: .95rem; font-weight: 600; }\n.hero-cifra { font-size: var(--t-cifra); font-weight: 700; font-variant-numeric: tabular-nums; letter-spacing: -.02em; line-height: 1.05; }\n.hero-stat { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: var(--s-2); margin-top: .4rem; }\n.hero-stat > div { display: grid; align-content: start; gap: .15rem; min-width: 0; padding: .65rem .7rem; border-radius: var(--r-m); background: rgb(255 255 255 / .1); }\n.hero-stat span { color: var(--su-hero-2); font-size: var(--t-xs); line-height: 1.2; }\n.hero-stat strong { font-size: 1.05rem; font-variant-numeric: tabular-nums; overflow-wrap: anywhere; }\n.hero-stat small { color: var(--su-hero-2); font-size: var(--t-xs); line-height: 1.25; overflow-wrap: anywhere; }\n.hero-scheda { padding: 1.3rem var(--s-5) 1.1rem; border-radius: var(--r-xl); }\n.hero-scheda .hero-stat { margin-top: .1rem; }\n/* Riepilogo compatto: tre cifre in una riga, così sul telefono il primo schermo arriva al contenuto. */\n.hero-compatta { padding: .55rem; border-radius: 18px; }\n.hero-compatta .hero-stat { gap: .4rem; margin-top: 0; }\n.hero-compatta .hero-stat > div { padding: var(--s-2) .55rem; }\n@media (max-width: 420px) {\n  .titolo-pagina { font-size: 1.6rem; }\n  .hero-stat { grid-template-columns: 1fr 1fr; }\n  .hero-stat > div:first-child { grid-column: 1 / -1; }\n  .hero-compatta .hero-stat { grid-template-columns: repeat(3, minmax(0, 1fr)); }\n  .hero-compatta .hero-stat > div:first-child { grid-column: auto; }\n  .hero-compatta .hero-stat strong { font-size: .95rem; }\n}\n\n/* Home: saldo, dati chiave toccabili, azioni rapide, questo mese */\n.saldo-card { display: grid; grid-template-columns: minmax(0, 1fr); gap: var(--s-2); }\n.saldo-card h3 { margin: .9rem 0 .3rem; font-size: .95rem; }\n.etichetta { color: var(--testo-2); font-size: .95rem; font-weight: 600; }\n.saldo-grande { font-size: var(--t-cifra); font-weight: 800; font-variant-numeric: tabular-nums; line-height: 1.1; }\n.saldo-hero { gap: var(--s-2); padding: 1.4rem var(--s-5) 1.1rem; border-radius: var(--r-xl); }\n.saldo-hero h1.hero-etichetta { font-size: .95rem; }\n.saldo-hero .saldo-grande { margin: 0; color: var(--su-hero); font-size: 2.6rem; font-weight: 700; letter-spacing: -.02em; }\n.saldo-hero .saldo-grande.negativo { color: var(--hero-negativo); }\n.saldo-hero .text-button { color: var(--su-hero); }\n.saldo-hero :focus-visible { outline-color: var(--su-hero); }\n.cifre { display: grid; gap: var(--s-3); }\n.cifre > div { display: grid; }\n.cifre span { color: var(--testo-2); font-size: var(--t-s); }\n.cifre strong { font-size: var(--t-xl); font-variant-numeric: tabular-nums; }\n.cifre small { color: var(--testo-2); font-size: var(--t-xs); }\n.cifre .evidenza { color: var(--risparmio); }\n.dati-chiave { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: var(--s-2); }\n.chiave { display: grid; align-content: start; gap: .2rem; min-width: 0; min-height: 96px; padding: .8rem .85rem; border: 1px solid var(--hero-linea); border-radius: 16px; background: var(--hero-velo); color: var(--su-hero); font: inherit; text-align: left; cursor: pointer; }\n.chiave:hover { background: rgb(255 255 255 / .22); }\n.chiave-etichetta { color: var(--su-hero-2); font-size: var(--t-xs); font-weight: 600; line-height: 1.2; }\n.chiave-cifra { font-size: var(--t-xl); font-weight: 700; font-variant-numeric: tabular-nums; line-height: 1.1; overflow-wrap: anywhere; }\n.chiave small { color: var(--su-hero-2); font-size: var(--t-xs); line-height: 1.25; overflow-wrap: anywhere; }\n.chiave-attenzione { border-color: transparent; background: var(--attenzione-sfondo); color: var(--attenzione); }\n.chiave-attenzione:hover { background: var(--attenzione-sfondo); filter: brightness(1.04); }\n.chiave-attenzione .chiave-etichetta, .chiave-attenzione small { color: var(--attenzione); }\n.chiave-attenzione:focus-visible { outline-color: var(--attenzione); }\n.azioni-rapide { display: grid; grid-template-columns: repeat(4, 1fr); gap: var(--s-1); margin-top: .6rem; }\n.rapida { display: grid; justify-items: center; gap: .3rem; min-height: var(--tocco); padding: .2rem 0; border: 0; background: none; color: var(--su-hero); font-size: var(--t-xs); font-weight: 600; cursor: pointer; }\n.rapida-cerchio { display: grid; place-items: center; width: 48px; height: 48px; border: 1px solid rgb(255 255 255 / .3); border-radius: 50%; background: rgb(255 255 255 / .16); }\n.rapida:hover .rapida-cerchio { background: rgb(255 255 255 / .26); }\n.rapida .icona { width: 22px; height: 22px; fill: none; stroke: currentColor; stroke-width: 1.9; stroke-linecap: round; stroke-linejoin: round; }\n.dettagli-saldo { padding-top: .2rem; border-top: 1px solid rgb(255 255 255 / .2); }\n.dettagli-saldo > summary { display: flex; align-items: center; min-height: var(--tocco); color: var(--su-hero-2); font-size: var(--t-s); font-weight: 600; cursor: pointer; }\n.dettagli-saldo[open] > summary { margin-bottom: .3rem; }\n.mese-home { display: grid; grid-template-columns: minmax(0, 1fr); gap: .6rem; }\n.mese-home .hero-etichetta { margin: 0; color: var(--testo-2); }\n.mese-home .hero-cifra { font-size: 2.2rem; }\n.mese-home .anello { background: conic-gradient(var(--primario) calc(var(--p) * 1%), var(--info-sfondo) 0); }\n.mese-home .anello span { background: var(--superficie); color: var(--testo); font-size: .82rem; }\n.mese-home .anello small { color: var(--testo-2); }\n.mese-home .azioni { margin-top: .2rem; }\n.accantona-home h3 { margin: var(--s-4) 0 .4rem; font-size: .95rem; }\n.accantona-home .barre .riga-dettaglio { margin: .2rem 0 0; }\n.totali { margin-bottom: var(--s-1); color: var(--testo-2); font-size: var(--t-s); }\n.form-conto { display: grid; gap: var(--s-3); }\n.form-conto .azioni { margin-top: 0; }\n.passi { display: grid; gap: .35rem; margin: var(--s-3) 0 var(--s-4); padding-left: 1.3rem; }\n\n/* Acqua alla gola: impegni con fondo e barra di copertura, quanto versare, scelta del mese */\n.impegni { display: grid; grid-template-columns: minmax(0, 1fr); gap: .9rem; margin: 0; padding: 0; list-style: none; }\n.impegno { padding: .95rem var(--s-4); border: 1px solid var(--linea); border-radius: 18px; background: var(--superficie); }\n.impegno-urgente { border-width: 2px; border-color: var(--serie-spese); }\n.impegno-urgente .stato { font-weight: 700; }\n.impegno-urgente .stato::before { content: \"! \"; }\n.impegno-coperto .stato::before { content: \"✓ \"; }\n.impegno-testa { display: flex; align-items: center; gap: var(--s-2); width: 100%; min-height: var(--tocco); padding: 0; border: 0; background: none; color: inherit; font: inherit; font-variant-numeric: tabular-nums; text-align: left; cursor: pointer; }\n.impegno-testa .riga-titolo { flex: 1; min-width: 0; }\n.impegno-testa strong { font-size: 1.1rem; }\n/* Il dettaglio lungo di un impegno va a capo: prima allargava la pagina a 480px sul telefono. */\n.impegno .riga-dettaglio { white-space: normal; }\n.impegno .riga-azioni { display: flex; flex-wrap: wrap; gap: var(--s-2); margin-top: var(--s-2); }\n.impegno .barra-traccia { margin: var(--s-2) 0 .2rem; }\n.dettaglio-voci { display: grid; gap: .35rem; margin: 0; padding: 0; list-style: none; }\n.dettaglio-voci li { display: flex; justify-content: space-between; gap: var(--s-3); font-variant-numeric: tabular-nums; }\n.dettaglio-voci li > span { min-width: 0; }\n.dettaglio-voci strong { white-space: nowrap; }\n.dettaglio-voci .riga-dettaglio { white-space: normal; }\n.scelta-mese { display: grid; gap: var(--s-2); margin-top: var(--s-2); }\n.scelta-mese .button { display: grid; justify-items: start; gap: .15rem; min-height: 56px; padding: var(--s-2) .9rem; text-align: left; }\n.scelta-mese .button span { font-size: var(--t-s); font-weight: 400; }\n\n/* Report */\n.report-griglia { display: grid; gap: var(--s-4); }\n.filtro { margin-bottom: var(--s-2); }\n.legenda { display: flex; gap: var(--s-4); margin-bottom: .4rem; color: var(--testo-2); font-size: var(--t-s); }\n.legenda span { display: inline-flex; align-items: center; gap: .35rem; }\n.campione { display: inline-block; width: 12px; height: 12px; border-radius: 3px; }\n.campione.serie-spese { background: var(--serie-spese); }\n.campione.serie-saldo { background: var(--serie-saldo); }\n.grafico { display: block; width: 100%; height: auto; }\n.grafico path.serie-spese { fill: var(--serie-spese); }\n.grafico path.serie-saldo { fill: var(--serie-saldo); }\n.grafico .asse-zero { stroke: var(--bordo-campo); stroke-width: 1; }\n.grafico .asse-testo { fill: var(--testo-2); font-size: 11px; } /* unità del disegno, scala con il grafico */\n.grafico .asse-testo.corrente { fill: var(--testo); font-weight: 700; }\n.grafico .area-tocco { fill: transparent; }\n\n/* Impostazioni */\n.vista-impostazioni { width: 100%; max-width: 760px; margin: 0 auto; }\n.pericolo { border: 1px solid var(--errore); box-shadow: none; }\n.pericolo p { margin-bottom: var(--s-3); }\n\n/* QR code e pagamento */\n.pannello-qr { display: grid; gap: .6rem; margin: var(--s-3) 0; padding: .9rem; border-radius: 12px; background: var(--info-sfondo); }\n.pannello-qr h3 { margin: 0; color: inherit; font-size: var(--t-m); }\n.pannello-qr .button.primario { justify-self: start; }\n.avviso-manuale summary { display: flex; align-items: center; min-height: var(--tocco); color: var(--primario); font-weight: 600; cursor: pointer; }\n.dati-pagamento { display: grid; gap: .3rem; padding: var(--s-3) .9rem; border: 1px dashed var(--bordo-campo); border-radius: 12px; }\n.dati-pagamento .riga-dettaglio { white-space: normal; overflow-wrap: anywhere; }\n.dati-pagamento .text-button { justify-self: start; }\n.avviso-doppione { margin: 0; color: var(--errore); font-size: var(--t-s); font-weight: 600; }\n.pagamento { display: grid; gap: var(--s-2); margin-bottom: var(--s-4); border: 2px solid var(--primario); }\n.pagamento h2 { margin: 0; }\n.pagamento > a.button { justify-self: stretch; }\n.dati-paga { display: grid; gap: var(--s-2); margin: 0; }\n.dati-paga > div { display: grid; grid-template-columns: minmax(0, 1fr) auto; grid-template-areas: \"dt bt\" \"dd bt\"; align-items: center; column-gap: var(--s-3); padding: .55rem 0; border-bottom: 1px solid var(--linea); }\n.dati-paga dt { grid-area: dt; color: var(--testo-2); font-size: var(--t-xs); }\n.dati-paga dd { grid-area: dd; margin: 0; font-size: 1.05rem; font-weight: 700; font-variant-numeric: tabular-nums; overflow-wrap: anywhere; }\n.dati-paga .button { grid-area: bt; }\n\n/* ---- 6. Schermi larghi ------------------------------------------------------------------------------ */\n@media (min-width: 600px) {\n  .scelta-mese { grid-template-columns: 1fr 1fr; }\n  .dialogo-azioni { display: flex; flex-direction: row-reverse; flex-wrap: wrap; }\n}\n@media (min-width: 640px) {\n  .riga-campi { grid-template-columns: 180px 1fr; }\n  .riga-campi .campo:nth-child(3) { grid-column: 1 / -1; max-width: 240px; }\n  .riga-form { grid-template-columns: 1fr auto; align-items: end; }\n  .cifre { grid-template-columns: repeat(3, 1fr); }\n  .riga-scadenza, .riga-ricorrenza { flex-wrap: nowrap; }\n  .riga-scadenza .riga-azioni, .riga-ricorrenza .riga-azioni { flex-basis: auto; }\n}\n@media (min-width: 752px) {\n  .banner-esempio { margin: var(--s-2) auto; }\n}\n@media (min-width: 900px) {\n  :root { --margine: var(--s-6); }\n  .app { padding-bottom: var(--s-4); }\n  .testata { padding-top: calc(var(--sa-alto) + var(--s-4)); }\n  .contenuto { padding-bottom: var(--s-6); }\n  .titolo-pagina { font-size: 1.9rem; }\n  .schede { position: relative; display: flex; gap: var(--s-1); max-width: 720px; margin: 0 auto var(--s-4); padding: 4px; border: 1px solid var(--linea); border-radius: 12px; }\n  .scheda { flex: 1; display: flex; align-items: center; justify-content: center; gap: .4rem; min-height: var(--tocco); border-radius: 9px; font-size: .92rem; }\n  .scheda .icona { width: 20px; height: 20px; }\n  .scheda[aria-current=\"page\"] { background: var(--primario); color: var(--su-primario); }\n  .scheda[aria-current=\"page\"] .icona { width: 20px; height: 20px; padding: 0; background: none; }\n  .scheda[aria-expanded=\"true\"] { background: var(--tenue); }\n  .scheda-nuovo { flex: 0 0 auto; padding: 0 .4rem; }\n  .nuovo-cerchio { width: 38px; height: 38px; margin-top: 0; box-shadow: none; }\n  .scheda-nuovo .icona { width: 20px; height: 20px; }\n  .sottomenu-sfondo { background: transparent; }\n  .sottomenu { position: relative; inset: auto; max-width: 720px; margin: -.6rem auto var(--s-4); border: 1px solid var(--linea); border-radius: var(--r-m); box-shadow: 0 8px 24px rgb(16 32 48 / .12); }\n  .sottomenu ul { grid-template-columns: repeat(2, minmax(0, 1fr)); column-gap: var(--s-2); }\n  .sottomenu li + li .sottomenu-voce { border-top: 0; border-radius: 12px; }\n  .foglio { left: 50%; right: auto; bottom: auto; top: 8vh; width: min(560px, 92vw); max-height: 84vh; border-radius: var(--r-l); transform: translateX(-50%); }\n  .dialogo { left: 50%; right: auto; bottom: auto; top: 20vh; width: min(440px, 92vw); max-height: 70vh; padding: var(--s-6); border-radius: var(--r-l); transform: translateX(-50%); }\n  .foglio::before { display: none; }\n  .toast { bottom: var(--s-6); }\n  .vista-home { grid-template-columns: minmax(0, 1fr) minmax(0, 1fr); align-items: start; }\n  .vista-home > .saldo-hero, .vista-home > .promemoria-backup, .vista-home > .saldo-card, .vista-home > .benvenuto { grid-column: 1 / -1; }\n  .vista-home .hero-stat { grid-template-columns: repeat(3, minmax(0, 1fr)); }\n  .vista-home .saldo-card .cifre { grid-template-columns: 1fr; }\n  .azioni-rapide { max-width: 420px; }\n  .saldo-hero .saldo-grande { font-size: 3.3rem; }\n  .report-griglia { grid-template-columns: 1fr 1fr; align-items: start; }\n  .report-griglia .kpi { grid-column: 1 / -1; }\n}\n\n/* ---- 7. Movimento: risposta al tocco e fogli che salgono (spento con «Riduci movimento») ------------- */\n@media (prefers-reduced-motion: no-preference) {\n  .button, .chip, .chiave, .rapida-cerchio, .tipo, .segmento, .icon-button, .nuovo-cerchio { transition: transform .12s ease, background-color .15s ease; }\n  .button:active, .chip:active, .chiave:active, .tipo:active, .segmento:active, .icon-button:active { transform: scale(.96); }\n  .rapida:active .rapida-cerchio, .scheda-nuovo:active .nuovo-cerchio { transform: scale(.92); }\n  .foglio-sfondo, .sottomenu-sfondo, .dialogo-sfondo { animation: dissolvenza .2s ease; }\n  .toast { animation: entra-dal-basso .22s var(--curva); }\n  .scheletro { animation: pulsa 1.2s ease-in-out infinite alternate; }\n  @media (max-width: 899px) { .foglio, .sottomenu, .dialogo { animation: sale-dal-basso .28s var(--curva); } }\n}\n@keyframes dissolvenza { from { opacity: 0; } }\n@keyframes sale-dal-basso { from { transform: translateY(100%); } }\n@keyframes entra-dal-basso { from { opacity: 0; transform: translateY(12px); } }\n@keyframes pulsa { from { opacity: .55; } }\n";
  document.head.append(style);
  document.body.innerHTML = "\n  <div id=\"app\" class=\"app\"><div class=\"avvio\" role=\"status\"><span class=\"visually-hidden\">Avvio di Scadenzario…</span><div class=\"scheletro scheletro-hero\" aria-hidden=\"true\"></div><div class=\"scheletro\" aria-hidden=\"true\"></div><div class=\"scheletro\" aria-hidden=\"true\"></div></div></div>\n  <input id=\"backup-file\" class=\"visually-hidden\" type=\"file\" accept=\"application/json,.json\" tabindex=\"-1\" aria-hidden=\"true\">\n";
  document.documentElement.dataset.scadenzarioShell = SHELL_ID;
}
// Motore puro: date civili ISO, importi interi in centesimi, nessun accesso al browser.
const SCHEMA_VERSION = 3;
function validDate(value) {
  if (typeof value !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const [y, m, d] = value.split('-').map(Number);
  return y >= 1900 && y <= 9998 && m >= 1 && m <= 12 && d >= 1 && d <= daysInMonth(y, m);
}
function daysInMonth(y, m) { return [31, y % 4 === 0 && (y % 100 !== 0 || y % 400 === 0) ? 29 : 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31][m - 1]; }
function shiftMonth(anchor, offset) {
  if (!validDate(anchor) || !Number.isInteger(offset)) throw new Error('Data o intervallo non valido.');
  const [y, m, d] = anchor.split('-').map(Number);
  const total = y * 12 + m - 1 + offset;
  const year = Math.floor(total / 12), month = total % 12 + 1;
  const result = `${year}-${String(month).padStart(2, '0')}-${String(Math.min(d, daysInMonth(year, month))).padStart(2, '0')}`;
  if (!validDate(result)) throw new Error('Data oltre il limite 1900–9998.');
  return result;
}
function emptyPlanner() { return { ready: false, openingBalanceCents: 0, reserveCents: 0, balanceDate: null, sameDayActualsIncluded: null, incomes: [] }; }
function money(n, signed = false) { return Number.isSafeInteger(n) && Math.abs(n) <= 1000000000000 && (signed || n >= 0); }
function assert(ok, message) { if (!ok) throw new Error(message); }
function validateSeries(s) {
  assert(s && typeof s.id === 'string' && s.id.length > 0 && s.id.length <= 150 && typeof (s.title ?? s.name) === 'string' && (s.title ?? s.name).trim().length > 0, 'Serie priva di identificativo o titolo.');
  assert(validDate(s.dueDate) && Number.isInteger(s.recurrenceMonths) && s.recurrenceMonths >= 0 && s.recurrenceMonths <= 120, 'Data o ricorrenza non valida.');
  assert(money(s.amountCents), 'Importo non valido o oltre il limite.');
  assert(['same', 'date', 'unknown'].includes(s.cashMode), 'Specifica la data di cassa.');
  assert(s.cashMode !== 'date' || validDate(s.cashDate), 'Data di cassa non valida.');
  assert(s.endDate === null || validDate(s.endDate) && s.endDate >= s.dueDate, 'Termine per data non valido.');
  assert(s.count === null || Number.isInteger(s.count) && s.count >= 1 && s.count <= 1200, 'Numero occorrenze: da 1 a 1200.');
  validateRule(s);
  assert(s.overrides && typeof s.overrides === 'object' && !Array.isArray(s.overrides), 'Eccezioni non valide.');
  assert(s.snapshots === undefined || s.snapshots && typeof s.snapshots === 'object' && !Array.isArray(s.snapshots), 'Istantanee non valide.');
  for (const [key, snapshot] of Object.entries(s.snapshots ?? {})) {
    assert(validDate(key) && Object.hasOwn(s.overrides, key), 'Istantanea senza eccezione collegata.');
    validateSnapshot(snapshot);
  }
  const overrideKeys = Object.keys(s.overrides);
  const lastKey = overrideKeys.filter(validDate).sort().at(-1);
  const scheduledKeys = new Set(lastKey ? [...scheduled(s, lastKey)].map(o => o.key) : []);
  for (const [key, o] of Object.entries(s.overrides)) {
    assert(validDate(key) && (Object.hasOwn(s.snapshots ?? {}, key) || scheduledKeys.has(key)), 'Identificativo occorrenza non valido.');
    assert(o && typeof o === 'object' && !Array.isArray(o), 'Eccezione non valida.');
    assert(Object.keys(o).every(k => ['amountCents', 'dueDate', 'cashMode', 'cashDate', 'legacyCompleted', 'actual', 'done', 'title', 'category', 'notes', 'reminderDays', 'cancelled'].includes(k)), 'Campo eccezione non supportato.');
    assert(o.title === undefined || typeof o.title === 'string' && o.title.trim().length > 0 && o.title.length <= 100, 'Titolo occorrenza non valido.');
    assert(o.category === undefined || typeof o.category === 'string', 'Categoria occorrenza non valida.');
    assert(o.notes === undefined || typeof o.notes === 'string' && o.notes.length <= 500, 'Note occorrenza non valide.');
    assert(o.reminderDays === undefined || Array.isArray(o.reminderDays) && o.reminderDays.every(d => Number.isInteger(d) && d >= 0 && d <= 365), 'Promemoria occorrenza non validi.');
    assert(o.amountCents === undefined || money(o.amountCents), 'Importo occorrenza non valido.');
    assert(o.dueDate === undefined || validDate(o.dueDate), 'Scadenza occorrenza non valida.');
    assert(o.cashMode === undefined || ['same', 'date', 'unknown'].includes(o.cashMode), 'Modalità cassa non valida.');
    assert(o.cashDate === undefined || o.cashDate === null || validDate(o.cashDate), 'Data cassa occorrenza non valida.');
    assert(o.cashMode !== 'date' || validDate(o.cashDate), 'Indica la data di cassa della singola occorrenza.');
    assert(o.legacyCompleted === undefined || typeof o.legacyCompleted === 'boolean', 'Stato storico non valido.');
    assert(o.done === undefined || typeof o.done === 'boolean' && (!o.done || (o.amountCents ?? s.snapshots?.[key]?.amountCents ?? s.amountCents) === 0 && !o.actual), 'Solo promemoria senza importo possono essere completati senza movimento.');
    assert(o.cancelled === undefined || typeof o.cancelled === 'boolean', 'Annullamento non valido.');
    assert(!o.cancelled || !o.actual && !o.legacyCompleted && !o.done, 'Non puoi annullare una occorrenza già completata: lo storico resta visibile.');
    if (o.actual != null) assert(o.actual && typeof o.actual === 'object' && !Array.isArray(o.actual) && Object.keys(o.actual).every(k => ['date', 'amountCents'].includes(k)) && validDate(o.actual.date) && money(o.actual.amountCents) && o.actual.amountCents > 0, 'Effettivo: data e importo positivo richiesti.');
  }
}
function validateRule(s) {
  const rule = s.monthlyRule;
  assert(rule === undefined || rule === null || rule && typeof rule === 'object' && !Array.isArray(rule), 'Regola mensile non valida.');
  if (rule != null) {
    assert(s.recurrenceMonths > 0, 'La regola richiede una ricorrenza.');
    if (rule.kind === 'day') assert(Object.keys(rule).length === 2 && Number.isInteger(rule.day) && rule.day >= 1 && rule.day <= 31, 'Giorno fisso: da 1 a 31.');
    else assert(rule.kind === 'weekday' && Object.keys(rule).length === 3 && Number.isInteger(rule.ordinal) && [-1, 1, 2, 3, 4, 5].includes(rule.ordinal) && Number.isInteger(rule.weekday) && rule.weekday >= 0 && rule.weekday <= 6, 'Giorno della settimana o posizione non valido.');
  }
  const excluded = s.excludedMonths;
  assert(excluded === undefined || Array.isArray(excluded) && excluded.length < 12 && excluded.every(m => Number.isInteger(m) && m >= 1 && m <= 12) && new Set(excluded).size === excluded.length, 'Mesi esclusi: scegli mesi distinti da 1 a 12, non tutti.');
  assert(!excluded?.length || s.recurrenceMonths > 0, 'I mesi esclusi richiedono una ricorrenza.');
  assert(!excluded?.length || Array.from({ length: 12 }, (_, i) => (Number(s.dueDate.slice(5, 7)) - 1 + i * s.recurrenceMonths) % 12 + 1).some(m => !excluded.includes(m)), 'I mesi esclusi eliminano tutte le ricorrenze della serie.');
}
const snapshotFields = ['title', 'name', 'category', 'notes', 'reminderDays', 'amountCents', 'dueDate', 'cashMode', 'cashDate'];
function validateSnapshot(o) {
  assert(o && typeof o === 'object' && !Array.isArray(o) && Object.keys(o).every(k => snapshotFields.includes(k)), 'Campo istantanea non supportato.');
  assert(validDate(o.dueDate) && money(o.amountCents) && ['same', 'date', 'unknown'].includes(o.cashMode), 'Istantanea non valida.');
  assert(o.cashDate === null || validDate(o.cashDate), 'Data cassa istantanea non valida.');
  assert(o.cashMode !== 'date' || validDate(o.cashDate), 'Data cassa istantanea obbligatoria.');
  assert(o.cashMode !== 'same' || o.cashDate === o.dueDate, 'Cassa istantanea incoerente.');
  assert(o.cashMode !== 'unknown' || o.cashDate === null, 'Cassa sconosciuta incoerente.');
  assert(typeof (o.title ?? o.name) === 'string' && (o.title ?? o.name).trim().length > 0, 'Titolo istantanea richiesto.');
  for (const field of ['title', 'name', 'category', 'notes']) assert(o[field] === undefined || typeof o[field] === 'string' && o[field].length <= (field === 'notes' ? 500 : 100), 'Testo istantanea non valido.');
  assert(o.reminderDays === undefined || Array.isArray(o.reminderDays) && o.reminderDays.every(d => Number.isInteger(d) && d >= 0 && d <= 365), 'Promemoria istantanea non validi.');
}
function monthOffset(anchor, key) {
  return (Number(key.slice(0, 4)) - Number(anchor.slice(0, 4))) * 12 + Number(key.slice(5, 7)) - Number(anchor.slice(5, 7));
}
function ruleDate(s, month, offset) {
  const rule = s.monthlyRule;
  if (!rule) return shiftMonth(s.dueDate, offset);
  const [year, number] = month.split('-').map(Number), last = daysInMonth(year, number);
  let day;
  if (rule.kind === 'day') day = Math.min(rule.day, last);
  else if (rule.ordinal === -1) day = last - (new Date(Date.UTC(year, number - 1, last)).getUTCDay() - rule.weekday + 7) % 7;
  else day = 1 + (rule.weekday - new Date(Date.UTC(year, number - 1, 1)).getUTCDay() + 7) % 7 + (rule.ordinal - 1) * 7;
  return day > last ? null : `${month.slice(0, 8)}${String(day).padStart(2, '0')}`;
}
// Il conteggio precede i tombstone: un annullamento non allunga la serie.
// Mesi esclusi e quinti giorni assenti, invece, non consumano il limite.
function* scheduled(s, until, includeCash = false) {
  const protectedMonths = new Set(Object.keys(s.snapshots ?? {}).map(key => key.slice(0, 7)));
  let count = 0;
  for (let step = 0; ; step += 1) {
    if (s.count !== null && count >= s.count) break;
    const offset = step * s.recurrenceMonths;
    const year = Number(s.dueDate.slice(0, 4)) + Math.floor((Number(s.dueDate.slice(5, 7)) - 1 + offset) / 12);
    if (year > 9998) break;
    const month = shiftMonth(s.dueDate.slice(0, 8) + '01', offset);
    const cash = includeCash && s.cashMode === 'date' ? shiftCashDate(s.cashDate, offset) : null;
    if (month.slice(0, 7) > until.slice(0, 7) && (!cash || cash > until)) break;
    if (s.endDate && month > s.endDate) break;
    const key = s.recurrenceMonths ? ruleDate(s, month, offset) : s.dueDate;
    if (key && key >= s.dueDate && (!s.endDate || key <= s.endDate) && !(s.excludedMonths ?? []).includes(Number(month.slice(5, 7)))) {
      count += 1;
      // Una data nuova nello stesso mese non deve ricreare la rata già protetta.
      if ((!protectedMonths.has(key.slice(0, 7)) || Object.hasOwn(s.snapshots, key)) && (key <= until || cash && cash <= until)) yield { key, offset };
    }
    if (!s.recurrenceMonths) break;
    assert(step < 100000, 'Serie oltre il limite di calcolo.');
  }
}
function isOccurrenceDate(s, key) {
  if (!validDate(key)) return false;
  if (Object.hasOwn(s.snapshots ?? {}, key)) return true;
  return [...scheduled(s, key)].some(o => o.key === key);
}
function occurrences(series, endDate, fromDate = '1900-01-01') {
  assert(validDate(endDate) && validDate(fromDate), 'Intervallo non valido.');
  const result = [];
  for (const s of series) {
    const items = new Map();
    for (const { key, offset } of scheduled(s, endDate, true)) {
      if (key >= fromDate || s.overrides[key]) items.set(key, materialize(s, key, offset));
    }
    for (const key of Object.keys(s.overrides)) {
      if (items.has(key)) continue;
      const o = materialize(s, key, monthOffset(s.dueDate, key));
      if (o.actual || o.dueDate <= endDate || o.cashDate && o.cashDate <= endDate) items.set(key, o);
    }
    result.push(...[...items.values()].sort((a, b) => a.key.localeCompare(b.key)));
  }
  return result;
}
// Le eccezioni sono congelate prima di cambiare regola: nessuna riassegnazione
// di pagamenti o spostamenti alle nuove date generate.
function updateSeries(series, changes) {
  validateSeries(series);
  assert(changes && Object.keys(changes).every(k => ['title', 'name', 'category', 'notes', 'reminderDays', 'amountCents', 'dueDate', 'cashMode', 'cashDate', 'recurrenceMonths', 'endDate', 'count', 'monthlyRule', 'excludedMonths', 'updatedAt'].includes(k)), 'Modifica serie non supportata.');
  const snapshots = { ...series.snapshots };
  for (const key of Object.keys(series.overrides)) {
    if (snapshots[key]) continue;
    const occurrence = materialize(series, key, monthOffset(series.dueDate, key));
    snapshots[key] = Object.fromEntries(snapshotFields.filter(k => occurrence[k] !== undefined).map(k => [k, occurrence[k]]));
  }
  const next = { ...series, ...changes, overrides: { ...series.overrides }, snapshots };
  assert(!(next.endDate && next.count) || series.endDate === next.endDate && series.count === next.count, 'Scegli un solo termine per la nuova regola.');
  validateSeries(next);
  return next;
}
function getOccurrence(series, key) {
  return isOccurrenceDate(series, key) ? materialize(series, key, monthOffset(series.dueDate, key)) : null;
}
function setOccurrenceCancelled(series, key, cancelled) {
  assert(typeof cancelled === 'boolean' && isOccurrenceDate(series, key), 'Occorrenza o annullamento non valido.');
  const o = materialize(series, key, monthOffset(series.dueDate, key));
  assert(!cancelled || !o.completed, 'Occorrenza già completata: non può essere annullata o nascosta.');
  const next = { ...series, overrides: { ...series.overrides, [key]: { ...series.overrides[key], cancelled } } };
  validateSeries(next);
  return next;
}
function shiftCashDate(anchor, offset) {
  const [year, month] = anchor.split('-').map(Number);
  if (year + Math.floor((month - 1 + offset) / 12) > 9998) return null;
  return shiftMonth(anchor, offset);
}
function materialize(s, key, offset) {
  const base = s.snapshots?.[key] ?? s;
  const o = s.overrides[key] || {};
  const dueDate = o.dueDate ?? (s.snapshots?.[key] ? base.dueDate : key), cashMode = o.cashMode ?? base.cashMode;
  const cashDate = cashMode === 'same' ? dueDate : cashMode === 'date' ? (o.cashDate ?? (s.snapshots?.[key] ? base.cashDate : shiftCashDate(s.cashDate, offset))) : null;
  return { ...s, ...base, ...o, seriesId: s.id, key, id: `${s.id}@${key}`, dueDate, cashDate, actual: o.actual ?? null, cancelled: o.cancelled === true, completed: Boolean(o.actual || o.legacyCompleted || o.done), amountCents: o.amountCents ?? base.amountCents };
}
function validatePlanner(p, today) {
  assert(p && typeof p.ready === 'boolean' && money(p.openingBalanceCents, true) && money(p.reserveCents) && Array.isArray(p.incomes), 'Planning non valido.');
  assert(p.balanceDate === null || validDate(p.balanceDate), 'Data del saldo non valida: usa null o una data civile ISO.');
  if (p.ready) assert(validDate(p.balanceDate) && p.balanceDate <= today && typeof p.sameDayActualsIncluded === 'boolean', 'Saldo: data non futura e inclusione effettivi del giorno obbligatorie.');
  const ids = new Set();
  for (const s of p.incomes) { validateSeries(s); assert(Object.values(s.overrides).every(o => !o.actual || o.actual.date <= today), 'Incasso effettivo futuro non ammesso.'); assert(!ids.has(s.id), 'Entrata duplicata.'); ids.add(s.id); }
}
function migrate(raw, today) {
  assert(raw && [1, 2, SCHEMA_VERSION].includes(raw.schemaVersion) && Array.isArray(raw.deadlines), 'Versione dati non supportata.');
  const data = JSON.parse(JSON.stringify(raw));
  if (data.schemaVersion === 1) {
    data.planner = emptyPlanner();
    data.deadlines = data.deadlines.map(s => ({ ...s, cashMode: 'unknown', cashDate: null, endDate: null, count: null, overrides: s.completed ? { [s.dueDate]: { legacyCompleted: true } } : {}, completed: false }));
    data.migrationNotice = 'Dati precedenti migrati: date di cassa non note; completamenti storici senza data/importo effettivi. Le ricorrenze già avanzate dalla vecchia app non sono ricostruibili: verifica ancora e storico.';
  }
  data.schemaVersion = SCHEMA_VERSION;
  validatePlanner(data.planner, today);
  const ids = new Set();
  for (const s of data.deadlines) { validateSeries(s); assert(Object.values(s.overrides).every(o => !o.actual || o.actual.date <= today), 'Pagamento effettivo futuro non ammesso.'); assert(!ids.has(s.id), 'Scadenza duplicata.'); ids.add(s.id); }
  return data;
}
function project(planner, deadlines, today, endDate) {
  validatePlanner(planner, today);
  deadlines.forEach(validateSeries);
  assert(validDate(today) && validDate(endDate) && endDate >= today, 'Orizzonte di proiezione non valido.');
  assert(planner.ready, 'Imposta prima il saldo.');
  const warnings = [], events = [];
  const all = [...occurrences(deadlines, endDate).map(o => ({ ...o, sign: -1 })), ...occurrences(planner.incomes, endDate).map(o => ({ ...o, sign: 1 }))];
  for (const o of all) {
    const label = `${o.title ?? o.name} (${o.key})`;
    if (o.actual) {
      assert(o.actual.date <= today, 'Un effettivo non può avere data futura.');
      if (o.actual.date > endDate) continue;
      if (o.actual.date > planner.balanceDate || o.actual.date === planner.balanceDate && !planner.sameDayActualsIncluded) events.push({ date: o.actual.date, amountCents: o.sign * o.actual.amountCents, label, actual: true });
      continue;
    }
    if (o.done || o.cancelled) continue;
    if (o.legacyCompleted) { warnings.push(`${label}: completamento storico senza data/importo effettivi; riconciliare.`); continue; }
    if (o.archived) continue;
    if (!o.amountCents) warnings.push(`${label}: importo mancante.`);
    if (!o.cashDate) { warnings.push(`${label}: data di cassa sconosciuta.`); continue; }
    if (o.cashDate < today) { warnings.push(`${label}: previsione arretrata non saldata, esclusa; riprogramma la cassa o registra l’effettivo.`); continue; }
    if (o.cashDate <= endDate) events.push({ date: o.cashDate, amountCents: o.sign * o.amountCents, label, actual: false });
  }
  // Senza orari: uscite prima delle entrate dello stesso giorno, stima prudenziale.
  events.sort((a, b) => a.date.localeCompare(b.date) || a.amountCents - b.amountCents);
  let balance = planner.openingBalanceCents, minimum = balance, minimumDate = planner.balanceDate;
  let firstCriticalDate = balance < planner.reserveCents ? planner.balanceDate : null;
  const rows = [];
  for (const event of events) {
    balance += event.amountCents;
    assert(Number.isSafeInteger(balance), 'Totale oltre la precisione disponibile.');
    rows.push({ ...event, balanceCents: balance });
    if (balance < minimum) { minimum = balance; minimumDate = event.date; }
    if (!firstCriticalDate && balance < planner.reserveCents) firstCriticalDate = event.date;
  }
  const months = [];
  let monthBalance = planner.openingBalanceCents, rowIndex = 0;
  for (let month = today.slice(0, 8) + '01'; month <= endDate; month = shiftMonth(month, 1)) {
    while (rowIndex < rows.length && rows[rowIndex].date < month) monthBalance = rows[rowIndex++].balanceCents;
    const [year, number] = month.split('-').map(Number);
    const last = `${month.slice(0, 8)}${daysInMonth(year, number)}`;
    const until = last < endDate ? last : endDate;
    let incomeCents = 0, expensesCents = 0, minimumCents = monthBalance;
    while (rowIndex < rows.length && rows[rowIndex].date <= until) {
      const row = rows[rowIndex++];
      if (row.amountCents > 0) incomeCents += row.amountCents; else expensesCents -= row.amountCents;
      monthBalance = row.balanceCents;
      minimumCents = Math.min(minimumCents, monthBalance);
    }
    months.push({ month, until, incomeCents, expensesCents, endingBalanceCents: monthBalance, minimumCents });
    if (until === endDate) break;
  }
  return { rows, months, warnings, endingBalanceCents: balance, minimumCents: minimum, minimumDate, firstCriticalDate, marginCents: minimum - planner.reserveCents, deficitCents: Math.max(0, -minimum) };
}
// Reporting per data di cassa: non ricostruisce saldi e non modifica la proiezione.
function cashReport(planner, deadlines, fromDate, toDate, today) {
  validatePlanner(planner, today);
  deadlines.forEach(validateSeries);
  assert(validDate(fromDate) && validDate(toDate) && fromDate <= toDate && validDate(today), 'Intervallo report non valido.');
  const rows = [];
  let unplacedLegacy = 0, missingAmount = 0, unknownDate = 0;
  const all = [...occurrences(deadlines, toDate).map(o => ({ ...o, sign: -1 })), ...occurrences(planner.incomes, toDate).map(o => ({ ...o, sign: 1 }))];
  for (const o of all) {
    if (o.actual) assert(o.actual.date <= today, 'Un effettivo non può avere data futura.');
    if (!o.actual && o.legacyCompleted) { unplacedLegacy += 1; continue; }
    if (!o.actual && (o.done || o.archived || o.cancelled)) continue;
    const date = o.actual ? o.actual.date : o.cashDate;
    if (!date) { unknownDate += 1; continue; }
    if (date < fromDate || date > toDate) continue;
    const amount = o.actual ? o.actual.amountCents : o.amountCents;
    if (!amount) { missingAmount += 1; continue; }
    rows.push({ id: o.id, date, label: `${o.title ?? o.name} (${o.key})`, amountCents: o.sign * amount, actual: Boolean(o.actual) });
  }
  rows.sort((a, b) => a.date.localeCompare(b.date) || a.amountCents - b.amountCents);
  const totals = { incomeActualCents: 0, expenseActualCents: 0, incomeForecastCents: 0, expenseForecastCents: 0 };
  for (const row of rows) {
    const field = `${row.amountCents > 0 ? 'income' : 'expense'}${row.actual ? 'Actual' : 'Forecast'}Cents`;
    totals[field] += Math.abs(row.amountCents);
    assert(Number.isSafeInteger(totals[field]), 'Totale oltre la precisione disponibile.');
  }
  return { ...totals, rows, unplacedLegacy, missingAmount, unknownDate };
}
function setOccurrenceActual(series, key, actual, today) {
  assert(isOccurrenceDate(series, key), 'Occorrenza non trovata.');
  assert(!series.overrides[key]?.cancelled, 'Ripristina prima la occorrenza annullata.');
  assert(actual === null || validDate(actual.date) && actual.date <= today && money(actual.amountCents) && actual.amountCents > 0, 'Effettivo: data non futura e importo positivo obbligatori.');
  const next = { ...series, overrides: { ...series.overrides, [key]: { ...series.overrides[key], actual, legacyCompleted: false, done: false } } };
  validateSeries(next);
  return next;
}

// Lettura del contenuto di un QR code di pagamento. Solo testo: la decodifica dell'immagine la fa il browser
// (BarcodeDetector) oppure la fotocamera del telefono, da cui l'utente copia il testo.
// Formati riconosciuti:
// - avviso pagoPA: PAGOPA|002|<codice avviso, 18 cifre>|<codice fiscale ente, 11 cifre>|<importo in centesimi>
//   (specifica: docs.pagopa.it, Avviso di pagamento, allegato 2, «Codice QR»). La scadenza NON è nel QR.
// - bonifico SEPA (QR «EPC», standard European Payments Council): BCD / versione / codifica / SCT / BIC /
//   beneficiario / IBAN / EUR importo / scopo / riferimento / causale. Anche qui niente scadenza.

class ErroreQr extends Error {
  constructor(messaggio) { super(messaggio); this.name = 'ErroreQr'; }
}
const rifiutaQr = messaggio => { throw new ErroreQr(messaggio); };

// IBAN: lettere e cifre, 15–34 caratteri, controllo modulo 97 (ISO 13616).
function normalizzaIban(valore) { return String(valore ?? '').replace(/\s+/g, '').toUpperCase(); }
function ibanValido(valore) {
  const iban = normalizzaIban(valore);
  if (!/^[A-Z]{2}\d{2}[A-Z0-9]{11,30}$/.test(iban)) return false;
  if (iban.startsWith('IT') && iban.length !== 27) return false;
  const numerico = (iban.slice(4) + iban.slice(0, 4)).replace(/[A-Z]/g, c => String(c.charCodeAt(0) - 55));
  let resto = 0;
  for (const cifra of numerico) resto = (resto * 10 + Number(cifra)) % 97;
  return resto === 1;
}
// Codice fiscale numerico di un ente (11 cifre, stesso controllo della partita IVA).
function codiceFiscaleEnteValido(valore) {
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
function codiceAvvisoValido(valore) { return /^[0-3]\d{17}$/.test(String(valore ?? '')); }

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
function leggiQr(valore) {
  const testo = String(valore ?? '').replace(/^﻿/, '').trim();
  if (!testo) rifiutaQr('Il QR è vuoto.');
  if (testo.length > 1000) rifiutaQr('Contenuto del QR troppo lungo.');
  if (testo.startsWith('PAGOPA|')) return leggiPagoPa(testo);
  if (/^BCD\r?\n/.test(testo)) return leggiEpc(testo);
  rifiutaQr('QR non riconosciuto: sono supportati gli avvisi pagoPA e i QR per bonifico SEPA.');
}

// Dati di pagamento di una scadenza e istruzioni per pagarla FUORI dall'app.
// L'app non esegue pagamenti: non tocca denaro né credenziali. Prepara i dati, li fa copiare con un tocco
// e apre il canale ufficiale (pagoPA checkout o app della banca); poi l'utente conferma con «Pagata».
// Un pagamento dentro l'app richiederebbe un prestatore di servizi di pagamento (PSP) con contratto,
// requisiti PSD2 e antiriciclaggio: il punto di estensione è `istruzioniPagamento`, che oggi restituisce
// solo canali esterni.

const CHECKOUT_PAGOPA = 'https://checkout.pagopa.it/';
const CANALI_PAGAMENTO = ['pagopa', 'bonifico'];

// pagaCon di una ricorrenza: { canale: 'pagopa', codiceAvviso, cfEnte } oppure
// { canale: 'bonifico', iban, beneficiario, causale? }.
function pagaConValido(p) {
  if (!p || typeof p !== 'object' || Array.isArray(p)) return false;
  if (p.canale === 'pagopa') {
    return Object.keys(p).every(k => ['canale', 'codiceAvviso', 'cfEnte'].includes(k)) && codiceAvvisoValido(p.codiceAvviso) && codiceFiscaleEnteValido(p.cfEnte);
  }
  if (p.canale === 'bonifico') {
    return Object.keys(p).every(k => ['canale', 'iban', 'beneficiario', 'causale'].includes(k)) && ibanValido(p.iban) && p.iban === normalizzaIban(p.iban)
      && typeof p.beneficiario === 'string' && p.beneficiario.trim().length > 0 && p.beneficiario.length <= 70
      && (p.causale === undefined || typeof p.causale === 'string' && p.causale.length <= 140);
  }
  return false;
}
// Dal QR letto (qr.js) ai dati da salvare sulla scadenza.
function pagaConDaQr(q) {
  if (q.tipo === 'pagopa') return { canale: 'pagopa', codiceAvviso: q.codiceAvviso, cfEnte: q.cfEnte };
  const p = { canale: 'bonifico', iban: q.iban, beneficiario: q.beneficiario };
  if (q.causale) p.causale = q.causale;
  return p;
}
// Raggruppa il codice in blocchi da 4 per leggerlo e dettarlo meglio (la copia resta senza spazi).
const aBlocchi = testo => testo.replace(/(.{4})(?=.)/g, '$1 ');
function istruzioniPagamento(pagaCon, importoEuro) {
  if (pagaCon.canale === 'pagopa') {
    return {
      titolo: 'Avviso pagoPA',
      voci: [
        { etichetta: 'Codice avviso', mostra: aBlocchi(pagaCon.codiceAvviso), copia: pagaCon.codiceAvviso },
        { etichetta: 'Codice fiscale ente', mostra: pagaCon.cfEnte, copia: pagaCon.cfEnte },
        { etichetta: 'Importo', mostra: importoEuro, copia: null },
      ],
      link: { url: CHECKOUT_PAGOPA, etichetta: 'Apri pagoPA (sito ufficiale)' },
      nota: 'Puoi pagare anche dall’app della tua banca, da app IO o in tabaccheria: inquadra il QR dell’avviso o inserisci codice avviso e codice fiscale ente.',
    };
  }
  return {
    titolo: 'Bonifico',
    voci: [
      { etichetta: 'Beneficiario', mostra: pagaCon.beneficiario, copia: pagaCon.beneficiario },
      { etichetta: 'IBAN', mostra: aBlocchi(pagaCon.iban), copia: pagaCon.iban },
      ...(pagaCon.causale ? [{ etichetta: 'Causale', mostra: pagaCon.causale, copia: pagaCon.causale }] : []),
      { etichetta: 'Importo', mostra: importoEuro, copia: null },
    ],
    link: null,
    nota: 'Apri l’app della tua banca e incolla i dati: molte app leggono anche il QR della bolletta.',
  };
}

// Modello puro: movimenti, ricorrenze e fondi. Importi interi in centesimi, date civili ISO.
// Il saldo che conta è quello dei risparmi (i fondi): il conto in banca non entra nei calcoli. `conto` resta
// solo per i dati delle versioni precedenti, dove la sua data segna da quando le scadenze vanno confermate.
// Nessun accesso al browser. Le occorrenze delle ricorrenze sono generate dal motore collaudato di planning.js.
// I nomi interni non devono coincidere con quelli di planning.js: il bundle concatena i due moduli.

const SCHEMA_MOVIMENTI = 5;
// risparmio = versamento in un fondo di accantonamento; prelievo = uscita dal fondo (per pagare o ritirare).
const TIPI = ['spesa', 'entrata', 'risparmio', 'prelievo'];
const TIPI_RICORRENZA = ['spesa', 'entrata'];
const GRUPPI_CATEGORIE = ['spesa', 'entrata', 'risparmio'];
const ETICHETTE_TIPO = { spesa: 'Spesa', entrata: 'Entrata', risparmio: 'Accantonamento', prelievo: 'Prelievo dal fondo' };
const CADENZE = [[0, 'Mai'], [1, 'Ogni mese'], [2, 'Ogni 2 mesi'], [3, 'Ogni 3 mesi'], [6, 'Ogni 6 mesi'], [12, 'Ogni anno']];
const PERIODI = [1, 3, 6, 12];
const CATEGORIE_PREDEFINITE = Object.freeze({
  spesa: ['Casa', 'Bollette', 'Abbonamenti', 'Spesa alimentare', 'Trasporti', 'Salute', 'Svago', 'Altro'],
  entrata: ['Stipendio', 'Altro'],
  risparmio: ['Fondo emergenze', 'Vacanze', 'Investimenti'],
});
const LIMITE_CENTS = 1000000000000;
const MAX_ELEMENTI = 100000;
const MAX_CATEGORIE = 50;
// Campi dei dati v5 oltre a quelli sempre presenti. Unica fonte per validaDati e migraDati: un campo
// aggiunto qui viene sia accettato sia conservato alla riapertura e al ripristino di un backup.
const CAMPI_FACOLTATIVI = Object.freeze(['soloSpese', 'esempio', 'quoteCostanti', 'imprevisti', 'rimandati', 'ignorati', 'promemoria', 'avvio']);
const CAMPI_DATI = Object.freeze(['schemaVersion', 'profilo', 'categorie', 'conto', 'movimenti', 'ricorrenze', 'archivioV3', ...CAMPI_FACOLTATIVI]);
// Categorie del vecchio Scadenzario (chiavi v1–v3) verso le etichette nuove.
const CATEGORIE_V3 = {
  auto: 'Trasporti', casa: 'Casa', fisco: 'Fisco', documenti: 'Documenti', salute: 'Salute', famiglia: 'Famiglia',
  banca: 'Banca e rate', assicurazioni: 'Assicurazioni', abbonamenti: 'Abbonamenti', lavoro: 'Lavoro', altro: 'Altro',
};

function verifica(ok, messaggio) { if (!ok) throw new Error(messaggio); }
function centsValidi(n) { return Number.isSafeInteger(n) && n > 0 && n <= LIMITE_CENTS; }
function centsConSegno(n) { return Number.isSafeInteger(n) && Math.abs(n) <= LIMITE_CENTS; }
function oggetto(v) { return v !== null && typeof v === 'object' && !Array.isArray(v); }
function testo(v, max) { return typeof v === 'string' && v.trim().length > 0 && v.length <= max; }
function copia(v) { return JSON.parse(JSON.stringify(v)); }
function stessoNome(a, b) { return a.toLocaleLowerCase('it') === b.toLocaleLowerCase('it'); }
function somma(a, b) {
  const s = a + b;
  verifica(Number.isSafeInteger(s), 'Totale oltre la precisione disponibile.');
  return s;
}
function gruppoCategoria(tipo) { return tipo === 'prelievo' ? 'risparmio' : tipo; }
function categorieIniziali() { return copia(CATEGORIE_PREDEFINITE); }
function datiVuoti() {
  return { schemaVersion: SCHEMA_MOVIMENTI, profilo: null, categorie: categorieIniziali(), conto: null, movimenti: [], ricorrenze: [], archivioV3: null };
}

// ---- Ricorrenze ------------------------------------------------------------
// Traduzione verso il formato serie di planning.js (cassa = data di scadenza).
function serieDi(r) {
  const s = { id: r.id, title: r.titolo, dueDate: r.inizio, recurrenceMonths: r.ogniMesi, amountCents: r.importoCents,
    cashMode: 'same', cashDate: null, endDate: r.fine, count: null, overrides: {} };
  if (r.regolaMensile) s.monthlyRule = r.regolaMensile;
  if (r.mesiEsclusi) s.excludedMonths = r.mesiEsclusi;
  return s;
}
// Date delle occorrenze comprese tra da e a (inclusi).
// Il motore genera sempre dalla prima scadenza: per non ripetere il lavoro a ogni calcolo, le date di una
// ricorrenza restano in cache. La chiave sono i soli campi che decidono le date (non l'oggetto), così una
// ricorrenza modificata non può mai leggere date vecchie.
const cacheDate = new Map();
const LIMITE_CACHE_DATE = 1000;
function firmaDate(r) { return JSON.stringify([r.inizio, r.ogniMesi, r.fine, r.regolaMensile ?? null, r.mesiEsclusi ?? null]); }
function primoIndice(elenco, da) {
  let basso = 0, alto = elenco.length;
  while (basso < alto) { const medio = (basso + alto) >> 1; if (elenco[medio] < da) basso = medio + 1; else alto = medio; }
  return basso;
}
function dateRicorrenza(r, da, a) {
  if (a < da || a < r.inizio) return [];
  const firma = firmaDate(r);
  let voce = cacheDate.get(firma);
  if (!voce || voce.fino < a) {
    voce = { fino: a, date: occurrences([serieDi(r)], a).map(o => o.key) };
    if (cacheDate.size >= LIMITE_CACHE_DATE) cacheDate.clear();
    cacheDate.set(firma, voce);
  }
  const risultato = [];
  for (let i = primoIndice(voce.date, da); i < voce.date.length && voce.date[i] <= a; i += 1) risultato.push(voce.date[i]);
  return risultato;
}
// Importo di una scadenza: quello scritto per la singola scadenza, altrimenti l'importo della serie.
// Con un aumento annuo l'importo vale alla scadenza aumentoDal e cresce di aumentoAnnuo% per ogni anno intero
// dopo, arrotondato per eccesso (stima prudente).
const AUMENTO_MASSIMO = 30;
function importoOccorrenza(r, chiave) {
  if (r.importi?.[chiave] !== undefined) return r.importi[chiave];
  if (!r.aumentoAnnuo || chiave <= r.aumentoDal) return r.importoCents;
  const anni = Math.floor(mesiTra(meseDi(r.aumentoDal), meseDi(chiave)) / 12);
  return Math.min(LIMITE_CENTS, Math.ceil(r.importoCents * (1 + r.aumentoAnnuo / 100) ** anni - 1e-9));
}
function etichettaCadenza(mesi) {
  return CADENZE.find(([n]) => n === mesi)?.[1] ?? `Ogni ${mesi} mesi`;
}
function validaRicorrenza(r) {
  verifica(oggetto(r) && Object.keys(r).every(k => ['id', 'tipo', 'titolo', 'importoCents', 'categoria', 'inizio', 'ogniMesi', 'fine', 'saltate', 'importi', 'regolaMensile', 'mesiEsclusi', 'fondo', 'pianoDal', 'pagaCon', 'aumentoAnnuo', 'aumentoDal'].includes(k)), 'Scadenza non valida.');
  // aumentoAnnuo: percentuale intera di aumento ogni anno (solo spese ricorrenti); aumentoDal: scadenza a cui vale importoCents.
  verifica(r.aumentoAnnuo === undefined && r.aumentoDal === undefined || Number.isInteger(r.aumentoAnnuo) && r.aumentoAnnuo >= 1 && r.aumentoAnnuo <= AUMENTO_MASSIMO
    && validDate(r.aumentoDal) && r.tipo === 'spesa' && r.ogniMesi > 0, `Aumento annuo: da 1 a ${AUMENTO_MASSIMO}%, solo per spese che si ripetono.`);
  // pagaCon: dati per pagare fuori dall'app (avviso pagoPA o bonifico), solo per le spese.
  verifica(r.pagaCon === undefined || r.tipo === 'spesa' && pagaConValido(r.pagaCon), 'Dati di pagamento della scadenza non validi.');
  // pianoDal: giorno in cui la spesa è entrata nel piano di accantonamento (serve a misurare il ritardo).
  verifica(r.pianoDal === undefined || r.fondo !== undefined && validDate(r.pianoDal), 'Data di inizio del piano non valida.');
  verifica(r.fondo === undefined || r.tipo === 'spesa' && testo(r.fondo, 40), 'Fondo dell’impegno non valido.');
  verifica(testo(r.id, 200), 'Scadenza senza identificativo.');
  verifica(TIPI_RICORRENZA.includes(r.tipo), 'Una scadenza può essere solo una spesa o un’entrata.');
  verifica(testo(r.titolo, 100), 'Nome della scadenza: da 1 a 100 caratteri.');
  verifica(centsValidi(r.importoCents), 'Importo della scadenza non valido.');
  verifica(testo(r.categoria, 40), 'Categoria della scadenza non valida.');
  verifica(validDate(r.inizio), 'Data della scadenza non valida.');
  verifica(Number.isInteger(r.ogniMesi) && r.ogniMesi >= 0 && r.ogniMesi <= 120, 'Cadenza non valida.');
  verifica(r.fine === null || validDate(r.fine) && r.fine >= r.inizio, 'Data di fine non valida: deve seguire la prima scadenza.');
  verifica(Array.isArray(r.saltate) && r.saltate.every(validDate) && new Set(r.saltate).size === r.saltate.length, 'Scadenze saltate non valide.');
  verifica(r.importi === undefined || oggetto(r.importi) && Object.entries(r.importi).every(([k, v]) => validDate(k) && centsValidi(v)), 'Importi delle singole scadenze non validi.');
  validateSeries(serieDi(r));
}

// ---- Validazione -----------------------------------------------------------
function validaMovimento(m, oggi) {
  verifica(oggetto(m) && Object.keys(m).every(k => ['id', 'tipo', 'importoCents', 'categoria', 'data', 'nota', 'serieId', 'chiave'].includes(k)), 'Movimento non valido.');
  verifica(testo(m.id, 200), 'Movimento senza identificativo.');
  verifica(TIPI.includes(m.tipo), 'Tipo di movimento non valido.');
  verifica(centsValidi(m.importoCents), 'Importo non valido: deve essere maggiore di zero e sotto il limite.');
  verifica(testo(m.categoria, 40), 'Categoria non valida (massimo 40 caratteri).');
  verifica(validDate(m.data), 'Data non valida.');
  verifica(m.data <= oggi, 'Un movimento non può avere una data futura: per le uscite future usa una scadenza.');
  verifica(m.nota === undefined || typeof m.nota === 'string' && m.nota.length <= 200, 'Nota troppo lunga (massimo 200 caratteri).');
  verifica((m.serieId === undefined) === (m.chiave === undefined), 'Collegamento alla scadenza incompleto.');
  verifica(m.serieId === undefined || testo(m.serieId, 200) && validDate(m.chiave), 'Collegamento alla scadenza non valido.');
}
function validaCategorie(c) {
  verifica(oggetto(c) && Object.keys(c).length === GRUPPI_CATEGORIE.length && GRUPPI_CATEGORIE.every(t => Array.isArray(c[t])), 'Categorie non valide.');
  for (const gruppo of GRUPPI_CATEGORIE) {
    const nomi = c[gruppo];
    verifica(nomi.length >= 1 && nomi.length <= MAX_CATEGORIE && nomi.every(n => testo(n, 40)), `Categorie: da 1 a ${MAX_CATEGORIE} nomi per gruppo, massimo 40 caratteri.`);
    verifica(new Set(nomi.map(n => n.toLocaleLowerCase('it'))).size === nomi.length, 'Categorie duplicate.');
  }
}
function validaConto(c, oggi) {
  if (c === null) return;
  const chiavi = ['saldoCents', 'data', 'sogliaCents', 'inclusi', 'verificato'];
  verifica(oggetto(c) && chiavi.every(k => Object.hasOwn(c, k)) && Object.keys(c).every(k => chiavi.includes(k) || k === 'fondiSulConto'), 'Saldo del conto non valido.');
  // Facoltativo: true se i soldi accantonati restano sullo stesso conto (la banca mostra saldo + fondi).
  verifica(c.fondiSulConto === undefined || typeof c.fondiSulConto === 'boolean', 'Indicazione sul conto dei fondi non valida.');
  verifica(centsConSegno(c.saldoCents), 'Saldo non valido o oltre il limite.');
  verifica(validDate(c.data) && c.data <= oggi, 'Data del saldo non valida: non può essere futura.');
  verifica(Number.isSafeInteger(c.sogliaCents) && c.sogliaCents >= 0 && c.sogliaCents <= LIMITE_CENTS, 'Soglia minima non valida.');
  verifica(Array.isArray(c.inclusi) && c.inclusi.every(id => testo(id, 200)) && new Set(c.inclusi).size === c.inclusi.length, 'Elenco movimenti inclusi nel saldo non valido.');
  verifica(validDate(c.verificato) && c.verificato >= c.data && c.verificato <= oggi, 'Data dell’ultimo controllo con la banca non valida.');
}
function validaDati(d, oggi) {
  verifica(oggetto(d) && d.schemaVersion === SCHEMA_MOVIMENTI, 'Versione dati non supportata.');
  verifica(Object.keys(d).every(k => CAMPI_DATI.includes(k)), 'Campo dati non supportato.');
  // Facoltativo: suggerimenti di spese ricorrenti scartati dall'utente («Non si ripete»).
  verifica(d.ignorati === undefined || Array.isArray(d.ignorati) && d.ignorati.length > 0 && d.ignorati.length <= MAX_ELEMENTI
    && d.ignorati.every(k => testo(k, 300)) && new Set(d.ignorati).size === d.ignorati.length, 'Elenco dei suggerimenti ignorati non valido.');
  // Facoltativo: impegni (o il fondo imprevisti) rimandati in un mese, { AAAA-MM: [id] }.
  verifica(d.rimandati === undefined || oggetto(d.rimandati) && Object.entries(d.rimandati).every(([m, ids]) => /^\d{4}-(0[1-9]|1[0-2])$/.test(m) && m <= oggi.slice(0, 7)
    && Array.isArray(ids) && ids.length > 0 && ids.every(id => testo(id, 200)) && new Set(ids).size === ids.length), 'Elenco degli impegni rimandati non valido.');
  // Facoltativo: fondo imprevisti senza scadenza, con obiettivo e versamento mensile.
  verifica(d.imprevisti === undefined || oggetto(d.imprevisti) && Object.keys(d.imprevisti).length === 3 && testo(d.imprevisti.fondo, 40)
    && centsValidi(d.imprevisti.obiettivoCents) && centsValidi(d.imprevisti.mensileCents) && d.imprevisti.mensileCents <= d.imprevisti.obiettivoCents, 'Fondo imprevisti non valido.');
  // Facoltativo: true se il piano usa una sola cifra mensile costante per tutti gli impegni.
  // Assente: scelta non ancora fatta (per scadenza); false: «per scadenza» scelto esplicitamente.
  verifica(d.quoteCostanti === undefined || typeof d.quoteCostanti === 'boolean', 'Modo delle quote non valido.');
  verifica(d.promemoria === undefined || d.promemoria === true, 'Scelta dei promemoria non valida.');
  // Facoltativo: giorno in cui si è iniziato a usare l'app senza saldo del conto (vedi inizioAperte).
  verifica(d.avvio === undefined || validDate(d.avvio) && d.avvio <= oggi, 'Data di inizio non valida: non può essere futura.');
  verifica(d.esempio === undefined || d.esempio === true, 'Indicatore dei dati di esempio non valido.');
  // Facoltativo: mesi (AAAA-MM) in cui si è scelto di pagare solo le spese fisse, senza accantonare.
  verifica(d.soloSpese === undefined || Array.isArray(d.soloSpese) && d.soloSpese.length <= MAX_ELEMENTI && new Set(d.soloSpese).size === d.soloSpese.length
    && d.soloSpese.every(m => typeof m === 'string' && /^\d{4}-(0[1-9]|1[0-2])$/.test(m) && m <= oggi.slice(0, 7)), 'Elenco dei mesi «solo spese fisse» non valido.');
  verifica(d.profilo === null || oggetto(d.profilo) && Object.keys(d.profilo).length === 1 && testo(d.profilo.nome, 60), 'Profilo non valido.');
  validaCategorie(d.categorie);
  validaConto(d.conto, oggi);
  verifica(Array.isArray(d.ricorrenze) && d.ricorrenze.length <= MAX_ELEMENTI, 'Elenco scadenze non valido.');
  const ricorrenze = new Map();
  for (const r of d.ricorrenze) {
    validaRicorrenza(r);
    verifica(!ricorrenze.has(r.id), `Scadenza duplicata: ${r.id}`);
    ricorrenze.set(r.id, r);
  }
  const fondiImpegni = d.ricorrenze.filter(r => r.fondo).map(r => r.fondo.toLocaleLowerCase('it'));
  verifica(new Set(fondiImpegni).size === fondiImpegni.length, 'Due impegni non possono usare lo stesso fondo.');
  verifica(!d.imprevisti || !fondiImpegni.includes(d.imprevisti.fondo.toLocaleLowerCase('it')), 'Il fondo imprevisti non può essere il fondo di un impegno.');
  verifica(Array.isArray(d.movimenti) && d.movimenti.length <= MAX_ELEMENTI, 'Elenco movimenti non valido.');
  const ids = new Set(), collegati = new Set(), fondi = new Map();
  for (const m of d.movimenti) {
    validaMovimento(m, oggi);
    verifica(!ids.has(m.id), `Movimento duplicato: ${m.id}`);
    ids.add(m.id);
    if (m.serieId !== undefined) {
      const r = ricorrenze.get(m.serieId);
      verifica(r && r.tipo === m.tipo && dateRicorrenza(r, m.chiave, m.chiave).length === 1, 'Pagamento collegato a una scadenza inesistente o fuori dalle sue date.');
      const chiave = `${m.serieId}@${m.chiave}`;
      verifica(!collegati.has(chiave), 'La stessa scadenza risulta pagata due volte.');
      collegati.add(chiave);
    }
    if (m.tipo === 'risparmio' || m.tipo === 'prelievo') fondi.set(m.categoria, somma(fondi.get(m.categoria) ?? 0, m.tipo === 'risparmio' ? m.importoCents : -m.importoCents));
  }
  for (const [fondo, cents] of fondi) verifica(cents >= 0, `Il fondo «${fondo}» andrebbe sotto zero: preleva al massimo quanto accantonato.`);
  // L'archivio del vecchio formato resta verificato con il motore originale.
  if (d.archivioV3 !== null) {
    verifica(oggetto(d.archivioV3), 'Archivio precedente non valido.');
    migrate(d.archivioV3, oggi);
  }
}

// ---- Migrazione ------------------------------------------------------------
// v1–v3: i pagamenti e gli incassi effettivi diventano movimenti.
function movimentiDaV3(v3) {
  const risultato = [];
  const daSerie = (serie, tipo) => {
    for (const s of serie) {
      for (const [chiave, o] of Object.entries(s.overrides)) {
        if (!o.actual) continue;
        const istantanea = s.snapshots?.[chiave] ?? {};
        const titolo = String(o.title ?? istantanea.title ?? istantanea.name ?? s.title ?? s.name ?? '').trim();
        const m = {
          id: `v3:${tipo === 'entrata' ? 'in:' : ''}${s.id}@${chiave}`.slice(0, 200), tipo, importoCents: o.actual.amountCents,
          categoria: tipo === 'entrata' ? 'Altro' : CATEGORIE_V3[o.category ?? istantanea.category ?? s.category] ?? 'Altro', data: o.actual.date,
        };
        if (titolo) m.nota = titolo.slice(0, 200);
        risultato.push(m);
      }
    }
  };
  daSerie(v3.deadlines, 'spesa');
  daSerie(v3.planner.incomes, 'entrata');
  return risultato.sort((a, b) => a.data.localeCompare(b.data) || a.id.localeCompare(b.id));
}
// Le scadenze e le entrate previste del vecchio archivio tornano attive come ricorrenze.
// Restano solo nell'archivio: serie archiviate, promemoria senza importo, date spostate a mano e rate congelate da cambi di regola.
function ricorrenzeDaArchivio(archivio) {
  const risultato = [];
  const daSerie = (serie, tipo) => {
    for (const s of serie) {
      if (s.archived || !s.amountCents) continue;
      let fine = s.endDate;
      if (s.count !== null) {
        const { snapshots, ...base } = s;
        const ultima = occurrences([{ ...base, overrides: {} }], '9998-12-31').at(-1)?.key ?? s.dueDate;
        fine = fine && fine < ultima ? fine : ultima;
      }
      const saltate = [], importi = {};
      for (const [chiave, o] of Object.entries(s.overrides)) {
        if (o.actual) continue;
        if (o.cancelled || o.legacyCompleted || o.done) saltate.push(chiave);
        else if (centsValidi(o.amountCents) && o.amountCents !== s.amountCents) importi[chiave] = o.amountCents;
      }
      const r = {
        id: `v3:${tipo === 'entrata' ? 'in:' : ''}${s.id}`.slice(0, 200), tipo,
        titolo: String(s.title ?? s.name).trim().slice(0, 100),
        importoCents: s.amountCents, categoria: tipo === 'entrata' ? 'Altro' : CATEGORIE_V3[s.category] ?? 'Altro',
        inizio: s.dueDate, ogniMesi: s.recurrenceMonths, fine, saltate: saltate.sort(),
      };
      if (Object.keys(importi).length) r.importi = importi;
      if (s.monthlyRule) r.regolaMensile = s.monthlyRule;
      if (s.excludedMonths?.length) r.mesiEsclusi = s.excludedMonths;
      try { validaRicorrenza(r); risultato.push(r); } catch { /* resta nell'archivio */ }
    }
  };
  daSerie(archivio.deadlines, 'spesa');
  daSerie(archivio.planner.incomes, 'entrata');
  return risultato;
}
// Collega i pagamenti migrati (id "v3:<serie>@<data>") alla ricorrenza ricreata.
function collegaPagamentiV3(movimenti, ricorrenze) {
  const perId = new Map(ricorrenze.map(r => [r.id, r]));
  const usati = new Set();
  for (const m of movimenti) {
    if (!m.id.startsWith('v3:') || m.serieId !== undefined || m.id.at(-11) !== '@') continue;
    const serieId = m.id.slice(0, -11), chiave = m.id.slice(-10), r = perId.get(serieId);
    if (!r || r.tipo !== m.tipo || usati.has(m.id.slice(0, -11) + chiave) || !validDate(chiave) || dateRicorrenza(r, chiave, chiave).length !== 1) continue;
    usati.add(serieId + chiave);
    m.serieId = serieId;
    m.chiave = chiave;
  }
}
function categorieConMovimenti(categorie, elementi) {
  for (const e of elementi) {
    const elenco = categorie[gruppoCategoria(e.tipo)];
    if (!elenco.some(n => stessoNome(n, e.categoria)) && elenco.length < MAX_CATEGORIE) elenco.push(e.categoria);
  }
}
// v4 → v5: aggiunge conto e ricorrenze, riattiva il vecchio archivio, sposta i movimenti futuri tra le scadenze.
function daV4(d4, oggi) {
  const d = datiVuoti();
  d.profilo = d4.profilo;
  d.categorie = { spesa: d4.categorie.spesa, entrata: d4.categorie.entrata, risparmio: d4.categorie.risparmio };
  d.archivioV3 = d4.archivioV3;
  d.movimenti = [];
  for (const m of d4.movimenti) {
    if (m.data <= oggi) d.movimenti.push({ ...m });
    else if (m.tipo === 'risparmio') d.movimenti.push({ ...m, data: oggi });
    else d.ricorrenze.push({ id: `futuro:${m.id}`.slice(0, 200), tipo: m.tipo, titolo: (m.nota || m.categoria).slice(0, 100), importoCents: m.importoCents, categoria: m.categoria, inizio: m.data, ogniMesi: 0, fine: null, saltate: [] });
  }
  if (d.archivioV3) {
    d.ricorrenze.push(...ricorrenzeDaArchivio(d.archivioV3));
    collegaPagamentiV3(d.movimenti, d.ricorrenze);
    const p = d.archivioV3.planner;
    if (p.ready && p.balanceDate <= oggi) {
      d.conto = { saldoCents: p.openingBalanceCents, data: p.balanceDate, sogliaCents: p.reserveCents,
        inclusi: p.sameDayActualsIncluded ? d.movimenti.filter(m => m.data === p.balanceDate).map(m => m.id) : [], verificato: p.balanceDate };
    }
  }
  categorieConMovimenti(d.categorie, [...d.movimenti, ...d.ricorrenze]);
  return d;
}
function validaV4(g) {
  verifica(Object.keys(g).every(k => ['schemaVersion', 'profilo', 'categorie', 'movimenti', 'archivioV3', 'app', 'esportatoIl', 'storageRevision', 'conflictDraft', 'sourceRevision'].includes(k)), 'Campo dati v4 non supportato.');
  verifica(g.profilo === null || g.profilo === undefined || oggetto(g.profilo) && testo(g.profilo.nome, 60), 'Profilo non valido.');
  verifica(oggetto(g.categorie) && ['spesa', 'risparmio', 'entrata'].every(t => Array.isArray(g.categorie[t]) && g.categorie[t].every(n => testo(n, 40))), 'Categorie v4 non valide.');
  verifica(Array.isArray(g.movimenti) && g.movimenti.length <= MAX_ELEMENTI, 'Elenco movimenti non valido.');
  const ids = new Set();
  for (const m of g.movimenti) {
    validaMovimento(m, '9998-12-31');
    verifica(m.serieId === undefined && ['spesa', 'risparmio', 'entrata'].includes(m.tipo) && !ids.has(m.id), 'Movimento v4 non valido o duplicato.');
    ids.add(m.id);
  }
  verifica(g.archivioV3 === null || g.archivioV3 === undefined || oggetto(g.archivioV3), 'Archivio precedente non valido.');
}
// Accetta dati locali o backup v1–v5; non modifica l'input.
function migraDati(grezzo, oggi) {
  verifica(oggetto(grezzo), 'Dati non leggibili.');
  let d;
  if (grezzo.schemaVersion === SCHEMA_MOVIMENTI) {
    d = copia({ schemaVersion: SCHEMA_MOVIMENTI, profilo: grezzo.profilo ?? null, categorie: grezzo.categorie, conto: grezzo.conto ?? null,
      movimenti: grezzo.movimenti, ricorrenze: grezzo.ricorrenze, archivioV3: grezzo.archivioV3 ?? null,
      ...Object.fromEntries(CAMPI_FACOLTATIVI.filter(k => grezzo[k] !== undefined).map(k => [k, grezzo[k]])) });
    // Dati v5 salvati prima del confronto con la banca: l'ultimo controllo è la data del saldo.
    if (oggetto(d.conto) && d.conto.verificato === undefined) d.conto.verificato = d.conto.data;
  } else if (grezzo.schemaVersion === 4) {
    validaV4(grezzo);
    const g = copia(grezzo);
    if (g.archivioV3) migrate(g.archivioV3, oggi);
    d = daV4({ profilo: g.profilo ?? null, categorie: g.categorie, movimenti: g.movimenti, archivioV3: g.archivioV3 ?? null }, oggi);
  } else {
    verifica([1, 2, 3].includes(grezzo.schemaVersion), 'Versione dati non supportata.');
    const v3 = migrate(grezzo, oggi);
    const archivio = { schemaVersion: v3.schemaVersion, profile: v3.profile ?? null, deadlines: v3.deadlines, planner: v3.planner,
      migrationNotice: v3.migrationNotice ?? '', notificationsEnabled: v3.notificationsEnabled === true,
      notifiedKeys: Array.isArray(v3.notifiedKeys) ? v3.notifiedKeys.filter(k => typeof k === 'string').slice(-500) : [] };
    const nome = typeof v3.profile?.name === 'string' ? v3.profile.name.trim().slice(0, 60) : '';
    const v4 = { profilo: nome ? { nome } : null, categorie: { spesa: ['Casa', 'Spesa alimentare', 'Trasporti', 'Salute', 'Svago', 'Altro'], risparmio: ['Fondo', 'Investimenti'], entrata: ['Stipendio', 'Altro'] },
      movimenti: movimentiDaV3(v3), archivioV3: archivio };
    d = daV4(v4, oggi);
    d.categorie = categorieIniziali();
    categorieConMovimenti(d.categorie, [...d.movimenti, ...d.ricorrenze]);
  }
  validaDati(d, oggi);
  return d;
}
// Data più recente scritta in dati v5 non ancora validati (movimenti, saldo, controllo con la banca, mesi
// scelti). Dati salvati non hanno date future: se questa supera il calendario del dispositivo, l'orologio
// è indietro (fuso orario, data cambiata a mano). null se non c'è o se i dati non sono v5.
function ultimaDataNeiDati(grezzo) {
  if (!oggetto(grezzo) || grezzo.schemaVersion !== SCHEMA_MOVIMENTI) return null;
  const date = [grezzo.conto?.data, grezzo.conto?.verificato];
  for (const m of Array.isArray(grezzo.movimenti) ? grezzo.movimenti : []) date.push(m?.data);
  const mesi = [...(Array.isArray(grezzo.soloSpese) ? grezzo.soloSpese : []), ...(oggetto(grezzo.rimandati) ? Object.keys(grezzo.rimandati) : [])];
  for (const mese of mesi) if (typeof mese === 'string') date.push(`${mese}-01`);
  return date.filter(validDate).sort().at(-1) ?? null;
}
function riepilogoArchivio(archivio) {
  if (!archivio) return null;
  return { scadenze: archivio.deadlines.length, entratePreviste: archivio.planner.incomes.length };
}

// ---- Operazioni: restituiscono sempre una copia nuova e validata ------------
function conValidazione(d, oggi, cambia) {
  const next = copia(d);
  cambia(next);
  // Senza saldo del conto il punto di partenza è il primo giorno in cui si inserisce qualcosa.
  if (next.conto === null && next.avvio === undefined && (next.ricorrenze.length > 0 || next.movimenti.length > 0)) next.avvio = oggi;
  validaDati(next, oggi);
  return next;
}
function trovaRicorrenza(d, id) {
  const r = d.ricorrenze.find(x => x.id === id);
  verifica(r, 'Scadenza non trovata: forse è stata eliminata.');
  return r;
}
function aggiungiMovimento(d, m, oggi) { return conValidazione(d, oggi, next => { next.movimenti.push(copia(m)); }); }
function modificaMovimento(d, m, oggi) {
  return conValidazione(d, oggi, next => {
    const i = next.movimenti.findIndex(x => x.id === m.id);
    verifica(i >= 0, 'Movimento non trovato: forse è stato eliminato.');
    const { serieId, chiave } = next.movimenti[i];
    next.movimenti[i] = copia(m);
    // Il collegamento alla scadenza pagata resta, salvo cambio di tipo.
    if (serieId !== undefined && m.tipo === next.movimenti[i].tipo && next.movimenti[i].serieId === undefined) Object.assign(next.movimenti[i], { serieId, chiave });
    if (next.conto && next.movimenti[i].data !== next.conto.data) next.conto.inclusi = next.conto.inclusi.filter(id => id !== m.id);
    // Pagamento di un impegno corretto: il prelievo dal fondo segue il nuovo importo (fino a quanto c'è nel fondo).
    const j = next.movimenti.findIndex(x => x.id === `${m.id}${SUFFISSO_FONDO}`);
    if (j >= 0) {
      const p = next.movimenti[j];
      const disponibile = saldoFondo(next.movimenti, p.categoria) + p.importoCents;
      const usa = next.movimenti[i].tipo === 'spesa' ? Math.min(disponibile, next.movimenti[i].importoCents) : 0;
      if (usa > 0) Object.assign(p, { importoCents: usa, data: next.movimenti[i].data }); else next.movimenti.splice(j, 1);
    }
  });
}
function eliminaMovimento(d, id, oggi) {
  return conValidazione(d, oggi, next => {
    const i = next.movimenti.findIndex(x => x.id === id);
    verifica(i >= 0, 'Movimento non trovato.');
    next.movimenti.splice(i, 1);
    // Il pagamento di un impegno porta con sé il prelievo dal fondo che lo copriva.
    next.movimenti = next.movimenti.filter(m => m.id !== `${id}${SUFFISSO_FONDO}`);
    if (next.conto) next.conto.inclusi = next.conto.inclusi.filter(x => x !== id && x !== `${id}${SUFFISSO_FONDO}`);
  });
}
// Annulla di eliminaMovimento: rimette il movimento, l'eventuale prelievo dal fondo che lo copriva e,
// se il saldo di riferimento è lo stesso, la loro inclusione nel saldo. `prima` sono i dati prima dell'eliminazione.
function ripristinaEliminato(d, prima, id, oggi) {
  const ids = [id, `${id}${SUFFISSO_FONDO}`];
  const rimossi = prima.movimenti.filter(m => ids.includes(m.id));
  verifica(rimossi.length > 0, 'Movimento non trovato.');
  return conValidazione(d, oggi, next => {
    verifica(!next.movimenti.some(m => ids.includes(m.id)), 'Movimento già presente.');
    next.movimenti.push(...copia(rimossi));
    if (next.conto && prima.conto && next.conto.data === prima.conto.data) {
      for (const x of ids) if (prima.conto.inclusi.includes(x) && !next.conto.inclusi.includes(x)) next.conto.inclusi.push(x);
    }
  });
}
function aggiungiRicorrenza(d, r, oggi) { return conValidazione(d, oggi, next => { next.ricorrenze.push(copia(r)); }); }
// Si modificano nome, importo, categoria e fine; per cambiare date o cadenza si termina e se ne crea una nuova.
function modificaRicorrenza(d, id, campi, oggi) {
  verifica(Object.keys(campi).every(k => ['titolo', 'importoCents', 'categoria', 'fine', 'inizio', 'pagaCon', 'aumentoAnnuo'].includes(k)), 'Modifica scadenza non supportata.');
  return conValidazione(d, oggi, next => {
    const r = trovaRicorrenza(next, id);
    // Spostare la data è possibile solo se nessuna scadenza è stata già pagata o saltata (le chiavi dipendono dalla data).
    if (campi.inizio !== undefined && campi.inizio !== r.inizio) {
      verifica(!next.movimenti.some(m => m.serieId === id) && r.saltate.length === 0, 'Questa scadenza ha già pagamenti o date saltate: per cambiarle data terminala e creane una nuova.');
      verifica(validDate(campi.inizio) && campi.inizio >= oggi, 'La nuova data deve essere da oggi in poi.');
      if (r.fine !== null && r.fine < campi.inizio) r.fine = null;
    }
    const { pagaCon, aumentoAnnuo, ...altri } = campi;
    Object.assign(r, copia(altri));
    if (pagaCon === null) delete r.pagaCon; else if (pagaCon !== undefined) r.pagaCon = copia(pagaCon);
    // Aumento annuo: l'importo scritto vale per la prossima scadenza, le successive crescono da lì.
    if (aumentoAnnuo === null || aumentoAnnuo === 0) { delete r.aumentoAnnuo; delete r.aumentoDal; }
    else if (aumentoAnnuo !== undefined) r.aumentoAnnuo = aumentoAnnuo;
    if (r.aumentoAnnuo && (aumentoAnnuo !== undefined || campi.importoCents !== undefined)) r.aumentoDal = prossimaData(next, r, oggi) ?? r.inizio;
  });
}
// Importo di una sola scadenza (es. il rinnovo del 2028 già noto): il resto della serie non cambia.
// cents null: la scadenza torna all'importo della serie.
function impostaImportoScadenza(d, id, chiave, cents, oggi) {
  return conValidazione(d, oggi, next => {
    const r = trovaRicorrenza(next, id);
    verifica(dateRicorrenza(r, chiave, chiave).length === 1, 'Scadenza non trovata.');
    verifica(!next.movimenti.some(m => m.serieId === id && m.chiave === chiave), 'Scadenza già pagata: correggi l’importo del pagamento.');
    verifica(!r.saltate.includes(chiave), 'Scadenza saltata: ripristinala prima.');
    const importi = { ...r.importi };
    if (cents === null) delete importi[chiave]; else { verifica(centsValidi(cents), 'Importo non valido.'); importi[chiave] = cents; }
    if (Object.keys(importi).length) r.importi = importi; else delete r.importi;
  });
}
// Prossime scadenze da pagare di una serie, con l'importo previsto e se è un importo proprio.
function prossimeScadenze(d, r, oggi, quante = 6) {
  const pagate = new Set(d.movimenti.filter(m => m.serieId === r.id).map(m => m.chiave));
  const fine = shiftMonth(oggi, Math.max(12, r.ogniMesi * quante));
  return dateRicorrenza(r, oggi, r.fine && r.fine < fine ? r.fine : fine).filter(k => !r.saltate.includes(k) && !pagate.has(k)).slice(0, quante)
    .map(chiave => ({ chiave, importoCents: importoOccorrenza(r, chiave), proprio: r.importi?.[chiave] !== undefined }));
}
// Pagamento di una scadenza ricorrente con importo diverso dal previsto: proposta di usarlo per le prossime.
// null se non serve (non collegato, una tantum, stesso importo o nessuna scadenza dopo).
function propostaNuovoImporto(d, idMovimento, oggi) {
  const m = d.movimenti.find(x => x.id === idMovimento);
  const r = m?.serieId !== undefined ? d.ricorrenze.find(x => x.id === m.serieId) : null;
  if (!r || r.ogniMesi === 0) return null;
  const previsto = importoOccorrenza(r, m.chiave);
  if (m.importoCents === previsto) return null;
  const prossima = prossimaData(d, r, m.chiave > oggi ? m.chiave : oggi);
  if (!prossima || prossima <= m.chiave) return null;
  const dopo = importoOccorrenza(usaImportoPagato(d, idMovimento, oggi).ricorrenze.find(x => x.id === r.id), prossima);
  if (dopo === importoOccorrenza(r, prossima)) return null;
  return { serieId: r.id, titolo: r.titolo, previstoCents: previsto, pagatoCents: m.importoCents, prossima, prossimoCents: importoOccorrenza(r, prossima), nuovoCents: dopo };
}
// L'importo pagato diventa quello della serie dalla scadenza pagata in poi (con l'aumento annuo, se c'è).
// Le scadenze precedenti ancora da confermare tengono il loro importo; quelle con un importo proprio restano.
function usaImportoPagato(d, idMovimento, oggi) {
  return conValidazione(d, oggi, next => {
    const m = next.movimenti.find(x => x.id === idMovimento);
    verifica(m && m.serieId !== undefined, 'Pagamento non collegato a una scadenza.');
    const r = trovaRicorrenza(next, m.serieId);
    verifica(r.ogniMesi > 0, 'Solo per le scadenze che si ripetono.');
    const pagate = new Set(next.movimenti.filter(x => x.serieId === r.id).map(x => x.chiave));
    const da = inizioAperte(next, oggi);
    const importi = { ...r.importi };
    for (const chiave of da < m.chiave ? dateRicorrenza(r, da, m.chiave) : []) {
      if (chiave < m.chiave && !pagate.has(chiave) && !r.saltate.includes(chiave) && importi[chiave] === undefined) importi[chiave] = importoOccorrenza(r, chiave);
    }
    if (Object.keys(importi).length) r.importi = importi;
    r.importoCents = m.importoCents;
    if (r.aumentoAnnuo) r.aumentoDal = m.chiave;
  });
}
// Termina dopo oggi: le occorrenze passate restano (pagate o da confermare), le future spariscono.
function terminaRicorrenza(d, id, oggi) {
  return conValidazione(d, oggi, next => {
    const r = trovaRicorrenza(next, id);
    verifica(r.inizio <= oggi, 'La prima scadenza è futura: eliminala invece di terminarla.');
    // Le scadenze già pagate in anticipo restano dentro la ricorrenza.
    const ultimaPagata = next.movimenti.filter(m => m.serieId === id).map(m => m.chiave).sort().at(-1) ?? oggi;
    const termine = ultimaPagata > oggi ? ultimaPagata : oggi;
    r.fine = r.fine !== null && r.fine < termine ? r.fine : termine;
  });
}
function eliminaRicorrenza(d, id, oggi) {
  verifica(!d.movimenti.some(m => m.serieId === id), 'Questa scadenza ha pagamenti registrati: terminala invece di eliminarla.');
  return conValidazione(d, oggi, next => { next.ricorrenze = next.ricorrenze.filter(r => r.id !== trovaRicorrenza(next, id).id); });
}
function saltaScadenza(d, id, chiave, oggi) {
  return conValidazione(d, oggi, next => {
    const r = trovaRicorrenza(next, id);
    verifica(dateRicorrenza(r, chiave, chiave).length === 1, 'Scadenza non trovata.');
    verifica(!next.movimenti.some(m => m.serieId === id && m.chiave === chiave), 'Scadenza già pagata: elimina prima il pagamento.');
    if (!r.saltate.includes(chiave)) r.saltate = [...r.saltate, chiave].sort();
  });
}
function ripristinaScadenza(d, id, chiave, oggi) {
  return conValidazione(d, oggi, next => { const r = trovaRicorrenza(next, id); r.saltate = r.saltate.filter(k => k !== chiave); });
}
// Conferma del pagamento: per default con l'importo previsto e alla data di scadenza (o oggi se in anticipo).
function pagamentoDaScadenza(d, id, chiave, oggi, idMovimento) {
  const r = trovaRicorrenza(d, id);
  return { id: idMovimento, tipo: r.tipo, importoCents: importoOccorrenza(r, chiave), categoria: r.categoria, data: chiave <= oggi ? chiave : oggi, nota: r.titolo, serieId: r.id, chiave };
}
// Il saldo del conto vale a fine giornata: i movimenti già registrati con quella data sono considerati inclusi.
// Le scadenze degli impegni comprese nel nuovo saldo diventano pagate (con il fondo), vedi chiudiNelSaldo.
// daBanca: saldoCents è la cifra della banca; se i fondi stanno sullo stesso conto, il disponibile è banca − fondi.
function impostaConto(d, { saldoCents, data, sogliaCents, daBanca = false }, oggi) {
  return conValidazione(d, oggi, next => {
    chiudiNelSaldo(next, data);
    const fondiSulConto = next.conto?.fondiSulConto;
    const saldo = daBanca && fondiSulConto ? saldoCents - totaleFondi(next.movimenti) : saldoCents;
    next.conto = { saldoCents: saldo, data, sogliaCents, inclusi: next.movimenti.filter(m => m.data === data).map(m => m.id), verificato: data,
      ...(fondiSulConto === undefined ? {} : { fondiSulConto }) };
  });
}
// Dove stanno i soldi accantonati: true = sullo stesso conto (la banca li mostra nel saldo), false = altrove.
function impostaFondiSulConto(d, valore, oggi) {
  verifica(typeof valore === 'boolean', 'Scelta non valida.');
  return conValidazione(d, oggi, next => {
    verifica(next.conto, 'Imposta prima il saldo del conto.');
    next.conto.fondiSulConto = valore;
  });
}
function totaleFondi(movimenti) { return fondi(movimenti).reduce((t, f) => somma(t, f.cents), 0); }
// Saldo che la banca dovrebbe mostrare: il disponibile, più i fondi se restano sullo stesso conto.
function saldoInBanca(d) {
  const saldo = saldoAttuale(d);
  return saldo === null || !d.conto.fondiSulConto ? saldo : somma(saldo, totaleFondi(d.movimenti));
}
// Scadenze di impegni che cadono entro `data` (dal giorno in cui sono entrate nel piano), non pagate né saltate.
// Un saldo inserito dopo la scadenza la comprende già: va chiusa usando il fondo, altrimenti il fondo resta
// pieno e il ciclo successivo risulta coperto senza esserlo.
function scadenzeNelSaldo(d, data) {
  const pagate = new Set(d.movimenti.filter(m => m.serieId !== undefined).map(m => `${m.serieId}@${m.chiave}`));
  const risultato = [];
  for (const r of d.ricorrenze) {
    if (!r.fondo || !r.pianoDal || r.pianoDal > data) continue;
    for (const chiave of dateRicorrenza(r, r.pianoDal, data)) {
      if (!r.saltate.includes(chiave) && !pagate.has(`${r.id}@${chiave}`)) risultato.push({ serieId: r.id, chiave, titolo: r.titolo, importoCents: importoOccorrenza(r, chiave) });
    }
  }
  return risultato.sort((a, b) => a.chiave.localeCompare(b.chiave) || a.titolo.localeCompare(b.titolo, 'it'));
}
function idNelSaldo(serieId, chiave) { return `nelsaldo:${chiave}:${serieId}`.slice(0, 190); }
// Registra come pagate (alla loro data, quindi già comprese nel saldo) le scadenze di scadenzeNelSaldo,
// prelevando dal fondo come «Pagata». Restituisce quanto è uscito da ogni fondo.
function chiudiNelSaldo(next, data) {
  const chiuse = [];
  for (const s of scadenzeNelSaldo(next, data)) {
    const r = trovaRicorrenza(next, s.serieId), id = idNelSaldo(s.serieId, s.chiave);
    next.movimenti.push({ ...pagamentoDaScadenza(next, s.serieId, s.chiave, s.chiave, id), nota: `${r.titolo} (compresa nel saldo)`.slice(0, 200) });
    const usa = Math.min(saldoFondo(next.movimenti, r.fondo), s.importoCents);
    if (usa > 0) next.movimenti.push({ id: `${id}${SUFFISSO_FONDO}`, tipo: 'prelievo', importoCents: usa, categoria: r.fondo, data: s.chiave, nota: `Usato per ${r.titolo}`.slice(0, 200) });
    // Movimenti del giorno del saldo: già compresi.
    if (next.conto && s.chiave === next.conto.data) next.conto.inclusi.push(id, ...(usa > 0 ? [`${id}${SUFFISSO_FONDO}`] : []));
    chiuse.push({ ...s, dalFondoCents: usa });
  }
  return chiuse;
}
// Per i dati in cui una scadenza è finita nel saldo senza usare il fondo (versioni precedenti).
function chiudiScadenzeNelSaldo(d, oggi) {
  verifica(d.conto, 'Imposta prima il saldo del conto.');
  return conValidazione(d, oggi, next => { verifica(chiudiNelSaldo(next, next.conto.data).length > 0, 'Nessuna scadenza da chiudere.'); });
}
// Confronto con il saldo che si vede in banca (meglio il "disponibile").
// differenzaCents > 0: in banca c'è di più; < 0: in banca c'è di meno (di solito spese non registrate).
// Se i fondi stanno sullo stesso conto, il saldo nell'app comprende i fondi.
const CATEGORIA_DIFFERENZA = 'Non registrato';
function confrontaConBanca(d, bancaCents, oggi) {
  verifica(d.conto, 'Imposta prima il saldo del conto.');
  verifica(centsConSegno(bancaCents), 'Saldo della banca non valido.');
  const nelSaldo = scadenzeNelSaldo(d, d.conto.data);
  const chiuso = nelSaldo.length ? conValidazione(d, oggi, next => { chiudiNelSaldo(next, next.conto.data); }) : d;
  const appCents = saldoInBanca(chiuso);
  return { appCents, bancaCents, differenzaCents: bancaCents - appCents, daConfermare: scadenzeAperte(d, oggi, oggi),
    fondiSulConto: d.conto.fondiSulConto ?? null, fondiCents: totaleFondi(chiuso.movimenti), nelSaldo };
}
// modo: 'conferma' (coincide), 'differenza' (registra un movimento "Non registrato" pari alla differenza),
// 'saldo' (riparte dal saldo della banca, senza movimento). In tutti i casi aggiorna la data del controllo.
function allineaConBanca(d, bancaCents, modo, oggi, idMovimento) {
  const { differenzaCents } = confrontaConBanca(d, bancaCents, oggi);
  if (modo === 'saldo') return impostaConto(d, { saldoCents: bancaCents, data: oggi, sogliaCents: d.conto.sogliaCents, daBanca: true }, oggi);
  verifica(modo === 'conferma' ? differenzaCents === 0 : modo === 'differenza' && differenzaCents !== 0, 'Allineamento non valido.');
  return conValidazione(d, oggi, next => {
    chiudiNelSaldo(next, next.conto.data);
    if (modo === 'differenza') {
      next.movimenti.push({ id: idMovimento, tipo: differenzaCents < 0 ? 'spesa' : 'entrata', importoCents: Math.abs(differenzaCents),
        categoria: CATEGORIA_DIFFERENZA, data: oggi, nota: 'Differenza con il saldo della banca' });
      // Se il saldo di riferimento è di oggi, il movimento deve contare: non va tra gli inclusi.
      next.conto.inclusi = next.conto.inclusi.filter(id => id !== idMovimento);
    }
    next.conto.verificato = oggi;
  });
}
function giorniTra(da, a) {
  return Math.round((Date.UTC(Number(a.slice(0, 4)), Number(a.slice(5, 7)) - 1, Number(a.slice(8, 10))) - Date.UTC(Number(da.slice(0, 4)), Number(da.slice(5, 7)) - 1, Number(da.slice(8, 10)))) / 86400000);
}
function impostaSoglia(d, sogliaCents, oggi) {
  verifica(d.conto, 'Imposta prima il saldo del conto.');
  return conValidazione(d, oggi, next => { next.conto.sogliaCents = sogliaCents; });
}
function aggiungiCategoria(d, gruppo, nome, oggi) {
  verifica(GRUPPI_CATEGORIE.includes(gruppo), 'Gruppo di categorie non valido.');
  const pulito = String(nome ?? '').trim().replace(/\s+/g, ' ');
  verifica(testo(pulito, 40), 'Nome categoria: da 1 a 40 caratteri.');
  verifica(!d.categorie[gruppo].some(n => stessoNome(n, pulito)), 'Categoria già presente.');
  return conValidazione(d, oggi, next => { next.categorie[gruppo].push(pulito); });
}
// Movimenti e scadenze mantengono la loro categoria anche se viene tolta dall'elenco.
function rimuoviCategoria(d, gruppo, nome, oggi) {
  verifica(GRUPPI_CATEGORIE.includes(gruppo) && d.categorie[gruppo].includes(nome), 'Categoria non trovata.');
  verifica(d.categorie[gruppo].length > 1, 'Serve almeno una categoria.');
  return conValidazione(d, oggi, next => { next.categorie[gruppo] = next.categorie[gruppo].filter(n => n !== nome); });
}
function impostaProfilo(d, nome, oggi) {
  const pulito = String(nome ?? '').trim();
  verifica(pulito.length <= 60, 'Nome profilo: massimo 60 caratteri.');
  return conValidazione(d, oggi, next => { next.profilo = pulito ? { nome: pulito } : null; });
}

// ---- Importi e date --------------------------------------------------------
// Importi: "12", "12,5", "12,50", "12.50", "1.234,50", "1 234,50 €". Solo positivi.
function leggiImporto(input) {
  const valore = String(input ?? '').trim().replace(/[€\s]/g, '');
  if (!valore) return null;
  let interi, decimali = '';
  const virgola = valore.split(',');
  if (virgola.length > 2) return null;
  if (virgola.length === 2) {
    [interi, decimali] = virgola;
    if (/^\d{1,3}(\.\d{3})+$/.test(interi)) interi = interi.replace(/\./g, '');
  } else {
    const punti = valore.split('.');
    if (punti.length === 2 && /^\d{1,2}$/.test(punti[1])) [interi, decimali] = punti;
    else if (punti.length > 1 && /^\d{1,3}(\.\d{3})+$/.test(valore)) interi = valore.replace(/\./g, '');
    else interi = valore;
  }
  if (!/^\d+$/.test(interi) || !/^\d{0,2}$/.test(decimali)) return null;
  const cents = Number(interi) * 100 + Number(decimali.padEnd(2, '0'));
  return centsValidi(cents) ? cents : null;
}
// Saldo del conto: ammette lo zero e il segno meno.
function leggiImportoConSegno(input) {
  const valore = String(input ?? '').trim().replace(/^[−–]/, '-');
  const negativo = valore.startsWith('-');
  const corpo = negativo ? valore.slice(1) : valore;
  if (/^[0\s€.,]+$/.test(corpo) && /0/.test(corpo)) return 0;
  const cents = leggiImporto(corpo);
  return cents === null ? null : negativo ? -cents : cents;
}
function importoPerCampo(cents) {
  const a = Math.abs(cents);
  return `${cents < 0 ? '-' : ''}${Math.floor(a / 100)},${String(a % 100).padStart(2, '0')}`;
}
const formatoEuro = new Intl.NumberFormat('it-IT', { style: 'currency', currency: 'EUR' });
function euro(cents) { return formatoEuro.format(cents / 100); }
function meseDi(data) { return data.slice(0, 7); }
function spostaMese(mese, delta) { return shiftMonth(`${mese}-01`, delta).slice(0, 7); }
const formatoMese = new Intl.DateTimeFormat('it-IT', { month: 'long', year: 'numeric', timeZone: 'UTC' });
const formatoMeseBreve = new Intl.DateTimeFormat('it-IT', { month: 'short', timeZone: 'UTC' });
const dataUtc = mese => new Date(Date.UTC(Number(mese.slice(0, 4)), Number(mese.slice(5, 7)) - 1, 1));
function nomeMese(mese) { const t = formatoMese.format(dataUtc(mese)); return t.charAt(0).toUpperCase() + t.slice(1); }
function nomeMeseBreve(mese) { return formatoMeseBreve.format(dataUtc(mese)).replace('.', ''); }
function giornoDopo(data) {
  const t = new Date(Date.UTC(Number(data.slice(0, 4)), Number(data.slice(5, 7)) - 1, Number(data.slice(8, 10)) + 1));
  return t.toISOString().slice(0, 10);
}

// ---- Saldo, fondi e scadenze ------------------------------------------------
const segnoSaldo = { spesa: -1, risparmio: -1, entrata: 1, prelievo: 1 };
function contaNelSaldo(conto, m) { return m.data > conto.data || m.data === conto.data && !conto.inclusi.includes(m.id); }
function saldoAttuale(d) {
  if (!d.conto) return null;
  let saldo = d.conto.saldoCents;
  for (const m of d.movimenti) if (contaNelSaldo(d.conto, m)) saldo = somma(saldo, segnoSaldo[m.tipo] * m.importoCents);
  return saldo;
}
function fondi(movimenti) {
  const perFondo = new Map();
  for (const m of movimenti) {
    if (m.tipo !== 'risparmio' && m.tipo !== 'prelievo') continue;
    perFondo.set(m.categoria, somma(perFondo.get(m.categoria) ?? 0, m.tipo === 'risparmio' ? m.importoCents : -m.importoCents));
  }
  return [...perFondo].filter(([, cents]) => cents > 0).map(([nome, cents]) => ({ nome, cents })).sort((a, b) => b.cents - a.cents || a.nome.localeCompare(b.nome, 'it'));
}
// Da quando una scadenza non pagata resta «da confermare»: dal giorno in cui si è iniziato (`avvio`).
// Dati delle versioni precedenti: dal giorno dopo il saldo inserito, che comprendeva le date fino a lì.
// Senza né l'uno né l'altro (app vuota): da oggi.
function inizioAperte(d, oggi) {
  if (d.conto) return giornoDopo(d.conto.data);
  return d.avvio ?? oggi;
}
// Scadenze da confermare: da inizioAperte fino a fine.
function scadenzeAperte(d, oggi, fine) {
  const da = inizioAperte(d, oggi);
  const pagate = new Set(d.movimenti.filter(m => m.serieId !== undefined).map(m => `${m.serieId}@${m.chiave}`));
  const risultato = [];
  for (const r of d.ricorrenze) {
    for (const chiave of dateRicorrenza(r, da, fine)) {
      if (r.saltate.includes(chiave) || pagate.has(`${r.id}@${chiave}`)) continue;
      risultato.push({ serieId: r.id, chiave, data: chiave, tipo: r.tipo, titolo: r.titolo, categoria: r.categoria, importoCents: importoOccorrenza(r, chiave), scaduta: chiave < oggi, ricorrente: r.ogniMesi > 0 });
    }
  }
  return risultato.sort((a, b) => a.data.localeCompare(b.data) || (a.tipo === b.tipo ? 0 : a.tipo === 'spesa' ? -1 : 1) || a.titolo.localeCompare(b.titolo, 'it'));
}
// Quadro della Home: saldo, fondi e proiezione con le scadenze programmate.
// Le scadute non confermate contano oggi (stima prudente); a parità di giorno le uscite precedono le entrate.
function quadro(d, oggi, mesi = 3) {
  return quadroFino(d, oggi, shiftMonth(oggi, mesi), mesi);
}
function quadroFino(d, oggi, fine, mesi) {
  verifica(mesi === null || PERIODI.includes(mesi), 'Periodo non valido.');
  const scadenze = scadenzeAperte(d, oggi, fine);
  const saldo = saldoAttuale(d);
  const elencoFondi = fondi(d.movimenti);
  const accantonatoCents = elencoFondi.reduce((t, f) => somma(t, f.cents), 0);
  let usciteCents = 0, entrateCents = 0, scaduteCents = 0;
  for (const s of scadenze) {
    if (s.tipo === 'spesa') usciteCents = somma(usciteCents, s.importoCents); else entrateCents = somma(entrateCents, s.importoCents);
    if (s.scaduta && s.tipo === 'spesa') scaduteCents = somma(scaduteCents, s.importoCents);
  }
  const base = { oggi, fine, mesi, scadenze, saldoCents: saldo, fondi: elencoFondi, accantonatoCents, usciteCents, entrateCents, scaduteCents };
  if (saldo === null) return { ...base, saldoFineCents: null, minimoCents: null, minimoData: null, accantonabileCents: null, sottoSogliaData: null, sogliaCents: null };
  // Gli impegni seguono il piano: quote mensili tolte dal disponibile, spesa coperta dal fondo.
  const impegni = new Set(d.ricorrenze.filter(r => r.fondo).map(r => r.id));
  const eventi = scadenze.filter(s => !impegni.has(s.serieId)).map(s => ({ data: s.scaduta ? oggi : s.data, cents: s.tipo === 'spesa' ? -s.importoCents : s.importoCents }));
  let quoteCents = 0;
  const sim = simulatore(d, oggi, fine);
  for (const r of d.ricorrenze.filter(x => x.fondo)) {
    for (const e of sim.di(r).eventi) {
      eventi.push(e);
      if (e.quota) quoteCents = somma(quoteCents, -e.cents);
    }
  }
  for (const e of simulaImprevisti(d, oggi, fine)?.eventi ?? []) { eventi.push(e); quoteCents = somma(quoteCents, -e.cents); }
  eventi.sort((a, b) => a.data.localeCompare(b.data) || a.cents - b.cents);
  const soglia = d.conto.sogliaCents;
  let corrente = saldo, minimoCents = saldo, minimoData = oggi, sottoSogliaData = saldo < soglia ? oggi : null;
  for (const e of eventi) {
    corrente = somma(corrente, e.cents);
    if (corrente < minimoCents) { minimoCents = corrente; minimoData = e.data; }
    if (sottoSogliaData === null && corrente < soglia) sottoSogliaData = e.data;
  }
  return { ...base, quoteCents, saldoFineCents: corrente, minimoCents, minimoData, sogliaCents: soglia, sottoSogliaData, accantonabileCents: Math.max(0, minimoCents - soglia) };
}
// Costo mensile medio delle ricorrenze attive (le una tantum sono escluse).
function costoMensile(d, oggi) {
  let usciteCents = 0, entrateCents = 0;
  for (const r of d.ricorrenze) {
    if (r.ogniMesi === 0 || r.fine !== null && r.fine < oggi) continue;
    const mensile = Math.round(r.importoCents / r.ogniMesi);
    if (r.tipo === 'spesa') usciteCents = somma(usciteCents, mensile); else entrateCents = somma(entrateCents, mensile);
  }
  return { usciteCents, entrateCents };
}
// ---- Acqua alla gola: piano di accantonamento per le spese grosse ------------
// Un impegno è una scadenza di spesa con un fondo dedicato. Ogni mese si accantona una quota
// nel fondo; quando la spesa arriva si paga dal fondo e il saldo disponibile non subisce il colpo.
const SUFFISSO_FONDO = ':fondo';
const SOGLIA_SPESA_GROSSA = 10000;
// Orizzonte di calcolo per una ricorrenza: almeno `mesi` mesi da oggi (o due cicli), e comunque fino
// alla sua prima data. Così una spesa certa lontana (es. fra 3 anni) resta nel piano.
function orizzonteDi(r, oggi, mesi = 24) {
  const base = shiftMonth(oggi, Math.max(mesi, r.ogniMesi * 2));
  return r.inizio > base ? r.inizio : base;
}
function mesiTra(meseA, meseB) {
  return (Number(meseB.slice(0, 4)) - Number(meseA.slice(0, 4))) * 12 + Number(meseB.slice(5, 7)) - Number(meseA.slice(5, 7));
}
function saldoFondo(movimenti, fondo) {
  let cents = 0;
  for (const m of movimenti) if (m.categoria === fondo && (m.tipo === 'risparmio' || m.tipo === 'prelievo')) cents = somma(cents, m.tipo === 'risparmio' ? m.importoCents : -m.importoCents);
  return cents;
}
function versatoNelMese(movimenti, fondo, mese) {
  let cents = 0;
  for (const m of movimenti) if (m.categoria === fondo && m.tipo === 'risparmio' && meseDi(m.data) === mese) cents = somma(cents, m.importoCents);
  return cents;
}
function meseSoloSpese(d, mese) { return (d.soloSpese ?? []).includes(mese); }
function impegnoRimandato(d, id, mese) { return (d.rimandati?.[mese] ?? []).includes(id); }
function aperteDi(d, r, oggi, fine) {
  const da = inizioAperte(d, oggi);
  const pagate = new Set(d.movimenti.filter(m => m.serieId === r.id).map(m => m.chiave));
  return dateRicorrenza(r, da < oggi ? da : oggi, fine).filter(k => !r.saltate.includes(k) && !pagate.has(k));
}
// Giorno della quota nel mese: quello dell'entrata mensile più grande (lo stipendio), se c'è; altrimenti il 1°.
// Restituisce una funzione mese → { data, serieId } (serieId null senza stipendio), con cache.
function calendarioQuote(d) {
  const cache = new Map();
  return mese => {
    if (!cache.has(mese)) {
      let migliore = null;
      for (const r of d.ricorrenze) {
        if (r.tipo !== 'entrata' || r.ogniMesi !== 1) continue;
        for (const k of dateRicorrenza(r, `${mese}-01`, ultimoGiorno(mese))) {
          const c = importoOccorrenza(r, k);
          if (!r.saltate.includes(k) && (!migliore || c > migliore.c || c === migliore.c && k < migliore.data)) migliore = { data: k, c, serieId: r.id };
        }
      }
      cache.set(mese, migliore ? { data: migliore.data, serieId: migliore.serieId } : { data: `${mese}-01`, serieId: null });
    }
    return cache.get(mese);
  };
}
// Data della quota di un mese per una scadenza: il giorno della quota (mai prima di oggi nel mese corrente),
// ma non dopo la scadenza dello stesso mese (la quota deve arrivare prima del pagamento).
function dataQuota(giorno, mese, oggi, chiave) {
  if (mese === meseDi(oggi) && chiave < oggi) return oggi; // scaduta e non pagata: si versa subito
  const base = giorno(mese).data;
  const data = mese === meseDi(oggi) && base < oggi ? oggi : base;
  return chiave >= oggi && data > chiave ? chiave : data;
}
// Simulazione per cicli: per ogni scadenza la quota è (importo − fondo a inizio ciclo) / mesi rimasti,
// arrotondata al centesimo per eccesso. Il mese della scadenza conta come mese di quota (es. 180 € da
// gennaio a settembre = 9 quote da 20 €). Il mese corrente tiene conto di quanto già versato.
// Se nel mese corrente si è scelto «solo spese fisse», da questo mese non si accantona altro:
// il fondo resta e le quote si ridistribuiscono sui mesi successivi.
// Le quote sono previste il giorno dello stipendio (entrata mensile più grande) o, senza, il giorno 1 del mese.
function simulaImpegno(d, r, oggi, fine, giorno = calendarioQuote(d)) {
  const eventi = [], cicli = [];
  const meseOggi = meseDi(oggi);
  let fondo = saldoFondo(d.movimenti, r.fondo);
  const versatoOra = versatoNelMese(d.movimenti, r.fondo, meseOggi);
  // Si riparte dal mese prossimo se questo mese è «solo spese fisse» o se l'impegno è già stato pagato
  // questo mese (non si ricomincia ad accantonare nello stesso mese in cui si è pagata la spesa grossa).
  // Lo stesso se l'impegno è stato rimandato questo mese: il fondo resta e le quote si ridistribuiscono.
  const salta = meseSoloSpese(d, meseOggi) || impegnoRimandato(d, r.id, meseOggi) || d.movimenti.some(m => m.serieId === r.id && meseDi(m.chiave) === meseOggi);
  let mese = salta ? spostaMese(meseOggi, 1) : meseOggi, primo = true;
  for (const chiave of aperteDi(d, r, oggi, fine)) {
    const importo = importoOccorrenza(r, chiave);
    // Scadenza (o scaduta) prima del primo mese utile: nessuna quota, si paga con quel che c'è nel fondo.
    const mesi = mesiTra(mese, meseDi(chiave)) + 1;
    // Base del ciclo: fondo a inizio mese (mai negativa, anche dopo un prelievo per un pagamento del mese).
    const base = Math.max(0, primo && !salta ? fondo - versatoOra : fondo);
    const quota = mesi < 1 ? 0 : Math.ceil(Math.max(0, importo - base) / mesi);
    const ciclo = { chiave, importoCents: importo, mesi: Math.max(1, mesi), quotaCents: quota, fondoInizialeCents: fondo, daVersareOraCents: 0,
      quotaOraCents: primo ? (salta ? versatoOra : quota) : 0 };
    for (let i = 0; i < mesi; i += 1) {
      const mancano = Math.max(0, importo - fondo);
      const corrente = primo && i === 0 && !salta;
      const data = dataQuota(giorno, spostaMese(mese, i), oggi, chiave);
      if (data > fine) break;
      // Mesi successivi: la quota si ricalcola da quanto c'è davvero nel fondo, così un versamento in più
      // abbassa le rate seguenti invece di accorciare il piano (in linea col piano non cambia nulla).
      const versa = corrente ? Math.min(Math.max(0, quota - versatoOra), mancano) : Math.ceil(mancano / (mesi - i));
      if (corrente) {
        ciclo.daVersareOraCents = versa;
        // Quota dei mesi a venire, dopo il versamento di questo mese.
        if (mesi > 1) ciclo.quotaCents = Math.ceil(Math.max(0, importo - fondo - versa) / (mesi - 1));
      }
      if (versa > 0) { eventi.push({ data, cents: -versa, quota: true, serieId: r.id }); fondo += versa; }
    }
    const coperto = Math.min(Math.max(fondo, 0), importo);
    if (chiave <= fine) eventi.push({ data: chiave < oggi ? oggi : chiave, cents: 0 - (importo - coperto), serieId: r.id });
    ciclo.copertoCents = coperto;
    cicli.push(ciclo);
    fondo -= coperto;
    mese = spostaMese(meseDi(chiave), 1);
    primo = false;
  }
  return { eventi, cicli };
}
// ---- Quote costanti: una sola cifra mensile per tutti gli impegni ------------------------
// Ogni mese la cifra è la più bassa che copre in tempo tutte le scadenze dei prossimi anni:
// max, su ogni mese di scadenza t, di (quanto manca ai fondi per le scadenze fino a t) ÷ (mesi da qui a t, inclusi).
// La cifra va prima alla scadenza più vicina. Si ricalcola ogni mese, come le quote per scadenza.
// Scadenze già passate e non pagate: nessuna quota, si pagano con quel che c'è nel fondo.
const MESI_LIVELLAMENTO = 36;
function quoteCostanti(d) { return d.quoteCostanti === true; }
function mancanzeFondo(fondo, scadenze) {
  // Per ogni scadenza (in ordine) quanto il fondo non copre.
  let resta = Math.max(0, fondo);
  return scadenze.map(sc => { const manca = Math.max(0, sc.importo - resta); resta = Math.max(0, resta - sc.importo); return manca; });
}
function cifraCostante(stato, mese, fondoDi) {
  const perMese = new Map();
  for (const s of stato) {
    mancanzeFondo(fondoDi(s), s.scadenze).forEach((manca, i) => {
      const m = meseDi(s.scadenze[i].chiave);
      perMese.set(m, somma(perMese.get(m) ?? 0, manca));
    });
  }
  let cumulato = 0, cifra = 0;
  for (const m of [...perMese.keys()].sort()) {
    cumulato = somma(cumulato, perMese.get(m));
    cifra = Math.max(cifra, Math.ceil(cumulato / (mesiTra(mese, m) + 1)));
  }
  return cifra;
}
function ripartisci(stato, cifra, esclusi = new Set()) {
  // Alla scadenza più vicina prima; restituisce quanto va a ciascun impegno (non agli esclusi).
  const voci = stato.flatMap((s, j) => esclusi.has(s.r.id) ? [] : mancanzeFondo(s.fondo, s.scadenze).map((manca, i) => ({ j, chiave: s.scadenze[i].chiave, manca })));
  voci.sort((a, b) => a.chiave.localeCompare(b.chiave) || a.j - b.j);
  const quote = stato.map(() => 0);
  let resta = cifra;
  for (const v of voci) {
    if (resta <= 0) break;
    const q = Math.min(resta, v.manca);
    quote[v.j] += q; resta -= q;
  }
  return quote;
}
// Stessa forma di simulaImpegno per ogni impegno ({ eventi, cicli } per id), più la cifra di ogni mese.
function simulaCostante(d, oggi, fine) {
  const meseOggi = meseDi(oggi);
  const impegni = d.ricorrenze.filter(r => r.fondo);
  const orizzonte = [shiftMonth(oggi, MESI_LIVELLAMENTO), fine, ...impegni.map(r => r.inizio)].sort().at(-1);
  const stato = impegni.map(r => ({ r, fondo: saldoFondo(d.movimenti, r.fondo), versatoOra: versatoNelMese(d.movimenti, r.fondo, meseOggi), eventi: [], cicli: [],
    scadenze: aperteDi(d, r, oggi, orizzonte).map(chiave => ({ chiave, importo: importoOccorrenza(r, chiave) })), inizioCiclo: null, quotaOra: 0, daVersareOra: 0, quotaDopo: null }));
  const paga = (s, data) => {
    const { chiave, importo } = s.scadenze.shift();
    const coperto = Math.min(Math.max(s.fondo, 0), importo);
    if (data <= fine) s.eventi.push({ data, cents: 0 - (importo - coperto), serieId: s.r.id });
    s.cicli.push({ chiave, importoCents: importo, mesi: Math.max(1, mesiTra(s.inizioCiclo ?? meseDi(chiave), meseDi(chiave)) + 1), quotaCents: 0, fondoInizialeCents: s.fondo,
      daVersareOraCents: s.cicli.length ? 0 : s.daVersareOra, quotaOraCents: s.cicli.length ? 0 : s.quotaOra, copertoCents: coperto });
    s.fondo -= coperto;
    s.inizioCiclo = null;
  };
  for (const s of stato) while (s.scadenze.length && s.scadenze[0].chiave < oggi) paga(s, oggi);
  const cifre = new Map(), giorno = calendarioQuote(d);
  const soloSpese = meseSoloSpese(d, meseOggi);
  for (let mese = meseOggi; mese <= meseDi(orizzonte) && stato.some(s => s.scadenze.length); mese = spostaMese(mese, 1)) {
    const corrente = mese === meseOggi;
    if (!(corrente && soloSpese)) {
      // Nel mese corrente la cifra si calcola dai fondi di inizio mese; si versa quanto manca.
      const cifra = cifraCostante(stato, mese, s => corrente ? Math.max(0, s.fondo - s.versatoOra) : s.fondo);
      cifre.set(mese, cifra);
      const versato = corrente ? stato.reduce((t, s) => somma(t, s.versatoOra), 0) : 0;
      // Impegni rimandati questo mese: la loro parte non si versa, la cifra dei mesi dopo sale.
      const quote = ripartisci(stato, Math.max(0, cifra - versato), corrente ? new Set(d.rimandati?.[mese] ?? []) : undefined);
      stato.forEach((s, j) => {
        if (s.scadenze.length && s.inizioCiclo === null) s.inizioCiclo = mese;
        if (corrente) { s.daVersareOra = quote[j]; s.quotaOra = s.versatoOra + quote[j]; }
        else if (s.quotaDopo === null && s.scadenze.length) s.quotaDopo = quote[j];
        if (quote[j] > 0) {
          const data = dataQuota(giorno, mese, oggi, s.scadenze[0] && meseDi(s.scadenze[0].chiave) === mese ? s.scadenze[0].chiave : '9999-12-31');
          if (data <= fine) s.eventi.push({ data, cents: -quote[j], quota: true, serieId: s.r.id });
          s.fondo += quote[j];
        }
      });
    } else {
      cifre.set(mese, 0);
      for (const s of stato) s.quotaOra = s.versatoOra;
    }
    for (const s of stato) while (s.scadenze.length && meseDi(s.scadenze[0].chiave) === mese) paga(s, s.scadenze[0].chiave);
  }
  // Quota mostrata per il primo ciclo: quella del mese corrente, o del primo mese utile se questo si salta.
  for (const s of stato) if (s.cicli[0] && s.cicli[0].chiave >= oggi) s.cicli[0].quotaCents = soloSpese ? (s.quotaDopo ?? 0) : s.quotaOra;
  return { perImpegno: new Map(stato.map(s => [s.r.id, { eventi: s.eventi, cicli: s.cicli }])), cifre };
}
// Simulazione di un impegno secondo il modo scelto (per scadenza o cifra costante).
function simulatore(d, oggi, fine) {
  const giorno = calendarioQuote(d);
  if (!quoteCostanti(d)) return { di: (r, fineImpegno = fine) => simulaImpegno(d, r, oggi, fineImpegno, giorno), cifre: null };
  const piano = simulaCostante(d, oggi, fine);
  return { di: r => piano.perImpegno.get(r.id), cifre: piano.cifre };
}
// Promemoria delle scadenze nell'app per telefono: true se attivi, campo assente se spenti.
function impostaPromemoria(d, attivi, oggi) {
  verifica(typeof attivi === 'boolean', 'Scelta non valida.');
  return conValidazione(d, oggi, next => { if (attivi) next.promemoria = true; else delete next.promemoria; });
}
function impostaQuoteCostanti(d, attiva, oggi) {
  verifica(typeof attiva === 'boolean', 'Scelta non valida.');
  return conValidazione(d, oggi, next => { next.quoteCostanti = attiva; });
}
// Chi non ha ancora impegni (e non ha mai scelto) parte con la cifra costante; chi ne ha già resta com'è.
function modoPerIlPrimoImpegno(next) {
  if (next.quoteCostanti === undefined && !next.ricorrenze.some(r => r.fondo)) next.quoteCostanti = true;
}
// ---- Fondo imprevisti: senza scadenza, si alimenta dopo gli impegni -----------------------
// Ogni mese si versa il mensile scelto finché il fondo arriva all'obiettivo; se lo usi, le quote riprendono.
const FONDO_IMPREVISTI = 'Fondo emergenze';
const MESI_IMPREVISTI = 3;
const ID_IMPREVISTI = 'imprevisti';
// Obiettivo suggerito: MESI_IMPREVISTI mesi di spese (fisse in media mensile + di tutti i giorni, se note).
function suggerimentoImprevisti(d, oggi) {
  const fisse = costoMensile(d, oggi).usciteCents, correnti = speseCorrentiMedie(d, oggi)?.mediaCents ?? 0;
  const mensili = somma(fisse, correnti);
  const obiettivoCents = mensili > 0 ? mensili * MESI_IMPREVISTI : null;
  return { mesi: MESI_IMPREVISTI, speseMensiliCents: mensili, obiettivoCents, mensileCents: obiettivoCents ? Math.ceil(obiettivoCents / 12) : null };
}
function impostaImprevisti(d, { obiettivoCents, mensileCents }, oggi) {
  verifica(centsValidi(obiettivoCents) && centsValidi(mensileCents), 'Obiettivo e versamento mensile devono essere maggiori di zero.');
  verifica(mensileCents <= obiettivoCents, 'Il versamento mensile non può superare l’obiettivo.');
  return conValidazione(d, oggi, next => {
    const fondo = next.imprevisti?.fondo ?? FONDO_IMPREVISTI;
    next.imprevisti = { fondo, obiettivoCents, mensileCents };
    aggiungiFondoAllElenco(next, fondo);
  });
}
// Il fondo resta (tra i fondi, prelevabile da Registra): smette solo di ricevere quote.
function togliImprevisti(d, oggi) { return conValidazione(d, oggi, next => { delete next.imprevisti; }); }
function simulaImprevisti(d, oggi, fine, giorno = calendarioQuote(d)) {
  const imp = d.imprevisti;
  if (!imp) return null;
  const meseOggi = meseDi(oggi);
  let fondo = saldoFondo(d.movimenti, imp.fondo);
  const versatoOra = versatoNelMese(d.movimenti, imp.fondo, meseOggi);
  const salta = meseSoloSpese(d, meseOggi) || impegnoRimandato(d, ID_IMPREVISTI, meseOggi);
  // Quota del mese corrente calcolata dal fondo di inizio mese.
  const quotaOraCents = salta ? versatoOra : Math.max(versatoOra, Math.min(imp.mensileCents, Math.max(0, imp.obiettivoCents - Math.max(0, fondo - versatoOra))));
  const daVersareOraCents = salta ? 0 : Math.max(0, Math.min(quotaOraCents - versatoOra, imp.obiettivoCents - fondo));
  const eventi = [];
  for (let mese = meseOggi, i = 0; i < 1200; mese = spostaMese(mese, 1), i += 1) {
    const corrente = mese === meseOggi;
    const versa = corrente ? daVersareOraCents : Math.min(imp.mensileCents, Math.max(0, imp.obiettivoCents - fondo));
    const data = dataQuota(giorno, mese, oggi, '9999-12-31');
    if (data > fine || !corrente && versa === 0) break;
    if (versa > 0) { eventi.push({ data, cents: -versa, quota: true, serieId: ID_IMPREVISTI }); fondo += versa; }
  }
  const fondoCents = saldoFondo(d.movimenti, imp.fondo);
  return { eventi, fondo: imp.fondo, fondoCents, obiettivoCents: imp.obiettivoCents, mensileCents: imp.mensileCents, versatoMeseCents: versatoOra, quotaMeseCents: quotaOraCents,
    daVersareCents: daVersareOraCents, coperturaPercento: Math.min(100, Math.floor(fondoCents / imp.obiettivoCents * 100)), rimandato: !meseSoloSpese(d, meseOggi) && impegnoRimandato(d, ID_IMPREVISTI, meseOggi) };
}
// Primo mese di quota del ciclo che termina con `chiave`: il mese dopo la scadenza precedente
// (ricorrenti) oppure il mese in cui la spesa è entrata nel piano. null se non si può sapere.
function meseInizioCiclo(d, r, chiave) {
  const dal = r.pianoDal ? meseDi(r.pianoDal) : null;
  if (r.ogniMesi > 0) {
    const precedente = spostaMese(meseDi(chiave), -r.ogniMesi);
    if (meseDi(r.inizio) <= precedente) { // c'è stata una scadenza precedente: il ciclo parte dal mese dopo
      const da = spostaMese(precedente, 1);
      return dal && dal > da ? dal : da;
    }
  }
  return dal && dal <= meseDi(chiave) ? dal : null;
}
// Piano del mese per la vista "Acqua alla gola".
function pianoAccantonamenti(d, oggi) {
  const meseOggi = meseDi(oggi);
  const impegni = [];
  let quotaMeseCents = 0, versatoMeseCents = 0, daVersareCents = 0, regimeCents = 0;
  const soloSpese = meseSoloSpese(d, meseOggi), costanti = quoteCostanti(d);
  const sim = simulatore(d, oggi, shiftMonth(oggi, MESI_LIVELLAMENTO));
  for (const r of d.ricorrenze.filter(x => x.fondo)) {
    const { cicli } = sim.di(r, orizzonteDi(r, oggi));
    const fondoCents = saldoFondo(d.movimenti, r.fondo);
    const versato = versatoNelMese(d.movimenti, r.fondo, meseOggi);
    const ciclo = cicli[0] ?? null;
    // quotaCents: quota del ciclo (quella dei mesi a venire); quotaMeseCents: quota di questo mese
    // (uguale, salvo «solo spese fisse»: allora vale quanto già versato nel mese).
    const voce = { ricorrenza: r, fondoCents, versatoMeseCents: versato, prossima: ciclo?.chiave ?? null, importoCents: ciclo?.importoCents ?? r.importoCents,
      mesi: ciclo?.mesi ?? null, quotaCents: ciclo?.quotaCents ?? 0, quotaMeseCents: ciclo?.quotaOraCents ?? 0, daVersareCents: ciclo?.daVersareOraCents ?? 0 };
    voce.mancanoCents = ciclo ? Math.max(0, voce.importoCents - fondoCents) : 0;
    voce.coperturaPercento = ciclo ? Math.min(100, Math.floor(fondoCents / Math.max(1, voce.importoCents) * 100)) : null;
    // Ritardo rispetto a un piano a quote costanti iniziato con il ciclo: atteso = importo × mesi passati / mesi del ciclo.
    // Con la cifra costante le quote dei singoli impegni non sono costanti: il ritardo non si misura così.
    const inizioCiclo = ciclo && !costanti ? meseInizioCiclo(d, r, ciclo.chiave) : null;
    if (costanti && ciclo && ciclo.chiave >= oggi) { voce.attesoCents = null; voce.ritardoCents = null; }
    else if (inizioCiclo && ciclo.chiave >= oggi) {
      const totali = mesiTra(inizioCiclo, meseDi(ciclo.chiave)) + 1, passati = Math.min(totali, Math.max(0, mesiTra(inizioCiclo, meseOggi)));
      voce.attesoCents = Math.floor(voce.importoCents * passati / totali);
      voce.ritardoCents = Math.max(0, voce.attesoCents - fondoCents);
    } else if (ciclo && ciclo.chiave < oggi) {
      voce.attesoCents = voce.importoCents; voce.ritardoCents = voce.mancanoCents;
    } else { voce.attesoCents = null; voce.ritardoCents = null; }
    // Impegno concluso (una tantum pagata) con denaro rimasto nel fondo: da restituire al saldo.
    voce.avanzoCents = ciclo ? 0 : fondoCents;
    voce.stato = !ciclo ? 'concluso' : voce.mancanoCents === 0 ? 'coperto' : ciclo.chiave < oggi || mesiTra(meseOggi, meseDi(ciclo.chiave)) <= 1 ? 'urgente'
      : soloSpese || impegnoRimandato(d, r.id, meseOggi) ? 'rimandato' : voce.daVersareCents === 0 ? 'in-linea' : 'da-versare';
    impegni.push(voce);
    if (ciclo) {
      quotaMeseCents = somma(quotaMeseCents, voce.quotaMeseCents);
      versatoMeseCents = somma(versatoMeseCents, Math.min(versato, voce.quotaMeseCents));
      daVersareCents = somma(daVersareCents, voce.daVersareCents);
    }
    if (r.ogniMesi > 0 && (r.fine === null || r.fine >= oggi)) regimeCents = somma(regimeCents, Math.ceil(r.importoCents / r.ogniMesi));
  }
  impegni.sort((a, b) => (a.prossima ?? '9999').localeCompare(b.prossima ?? '9999'));
  // Fondo imprevisti: dopo gli impegni, entra nei totali del mese.
  const imprevisti = simulaImprevisti(d, oggi, oggi);
  if (imprevisti) {
    quotaMeseCents = somma(quotaMeseCents, imprevisti.quotaMeseCents);
    versatoMeseCents = somma(versatoMeseCents, Math.min(imprevisti.versatoMeseCents, imprevisti.quotaMeseCents));
    daVersareCents = somma(daVersareCents, imprevisti.daVersareCents);
  }
  // Margine ricorrente: entrate ricorrenti meno uscite ricorrenti che non sono impegni (media mensile).
  let entrate = 0, uscite = 0;
  for (const r of d.ricorrenze) {
    if (r.ogniMesi === 0 || r.fine !== null && r.fine < oggi || r.fondo) continue;
    if (r.tipo === 'entrata') entrate = somma(entrate, Math.round(r.importoCents / r.ogniMesi)); else uscite = somma(uscite, Math.round(r.importoCents / r.ogniMesi));
  }
  const margineCents = entrate > 0 ? entrate - uscite : null;
  // Mesi pesanti: impegni in scadenza nei prossimi 12 mesi, mese per mese.
  const mesiPesanti = Array.from({ length: 12 }, (_, i) => ({ mese: spostaMese(meseOggi, i), cents: 0, voci: [] }));
  for (const r of d.ricorrenze.filter(x => x.fondo)) {
    for (const chiave of aperteDi(d, r, oggi, shiftMonth(`${meseOggi}-01`, 12))) {
      const i = mesiTra(meseOggi, meseDi(chiave));
      if (i < 0 || i > 11) continue;
      mesiPesanti[i].cents = somma(mesiPesanti[i].cents, importoOccorrenza(r, chiave));
      mesiPesanti[i].voci.push(r.titolo);
    }
  }
  // Candidati: scadenze di spesa grosse o poco frequenti non ancora preparate.
  const candidati = d.ricorrenze.filter(r => r.tipo === 'spesa' && !r.fondo && r.importoCents >= SOGLIA_SPESA_GROSSA && (r.ogniMesi === 0 || r.ogniMesi >= 3) && prossimaData(d, r, oggi) !== null);
  // Scadenze comprese nel saldo senza aver usato il fondo (dati di versioni precedenti): da chiudere.
  const nelSaldo = d.conto ? scadenzeNelSaldo(d, d.conto.data) : [];
  // Cifra costante: quella di questo mese e del prossimo (null se il piano è per scadenza).
  const cifre = sim.cifre;
  // Stipendio del mese (entrata mensile più grande): le quote si versano dopo l'incasso.
  const g = calendarioQuote(d)(meseOggi);
  const stipendio = g.serieId === null ? null
    : { data: g.data, arrivato: g.data <= oggi || d.movimenti.some(m => m.serieId === g.serieId && m.chiave === g.data), titolo: trovaRicorrenza(d, g.serieId).titolo };
  return { impegni, imprevisti, quotaMeseCents, versatoMeseCents, daVersareCents, regimeCents, margineCents, mesiPesanti, candidati, soloSpese, nelSaldo, stipendio,
    quoteCostanti: costanti, cifraMeseCents: cifre ? cifre.get(meseOggi) ?? 0 : null, cifraProssimaCents: cifre ? cifre.get(spostaMese(meseOggi, 1)) ?? 0 : null };
}
// ---- Il saldo dei risparmi ----------------------------------------------------------------------
// Un solo saldo: quanto è messo da parte in tutti i fondi. Lo cambiano solo versamenti, prelievi e i
// pagamenti delle spese scelte; spese ed entrate normali non lo toccano. Per ogni spesa scelta c'è una
// barra (fondo ÷ importo della prossima scadenza); la somma degli importi è il totale da risparmiare.
function riepilogoRisparmi(d, oggi) {
  const attivi = pianoAccantonamenti(d, oggi).impegni.filter(v => v.prossima !== null);
  let obiettivoCents = 0, copertoCents = 0, mancaCents = 0;
  for (const v of attivi) {
    obiettivoCents = somma(obiettivoCents, v.importoCents);
    copertoCents = somma(copertoCents, Math.min(v.fondoCents, v.importoCents));
    mancaCents = somma(mancaCents, v.mancanoCents);
  }
  return {
    messoDaParteCents: totaleFondi(d.movimenti), obiettivoCents, mancaCents,
    coperturaPercento: obiettivoCents ? Math.min(100, Math.floor(copertoCents / obiettivoCents * 100)) : null,
    spese: attivi.map(v => ({ id: v.ricorrenza.id, titolo: v.ricorrenza.titolo, prossima: v.prossima, importoCents: v.importoCents, fondoCents: v.fondoCents, mancanoCents: v.mancanoCents, coperturaPercento: v.coperturaPercento, stato: v.stato })),
  };
}

// ---- Quanto versare nel mese: spese del mese + quote per le scadenze future ----
// Mese selezionabile: dal mese corrente fino a 11 mesi dopo. Il calcolo dipende solo da scadenze,
// fondi e movimenti: le entrate servono SOLO al controllo di fattibilità e non cambiano gli importi.
const MESI_FABBISOGNO = 12;
function ultimoGiorno(mese) {
  return new Date(Date.UTC(Number(mese.slice(0, 4)), Number(mese.slice(5, 7)), 0)).toISOString().slice(0, 10);
}
function fabbisognoMese(d, oggi, mese = meseDi(oggi)) {
  const meseOggi = meseDi(oggi);
  const distanza = /^\d{4}-(0[1-9]|1[0-2])$/.test(mese) ? mesiTra(meseOggi, mese) : -1;
  verifica(distanza >= 0 && distanza < MESI_FABBISOGNO, 'Scegli un mese tra quello corrente e i prossimi 11.');
  const corrente = distanza === 0, inizio = `${mese}-01`, fine = ultimoGiorno(mese);
  const pagamenti = new Map(d.movimenti.filter(m => m.serieId !== undefined).map(m => [`${m.serieId}@${m.chiave}`, m]));
  const nelSaldo = chiave => d.conto !== null && chiave <= d.conto.data;
  // 1. Spese del mese: scadenze di spesa fuori dal piano. Nel mese corrente anche le scadute non confermate
  //    dei mesi precedenti (da inizioAperte), che vanno pagate adesso.
  const aperteDa = inizioAperte(d, oggi);
  const da = corrente && aperteDa < inizio ? aperteDa : inizio;
  const spese = [];
  for (const r of d.ricorrenze.filter(x => x.tipo === 'spesa' && !x.fondo)) {
    for (const chiave of dateRicorrenza(r, da, fine)) {
      if (r.saltate.includes(chiave)) continue;
      const pagamento = pagamenti.get(`${r.id}@${chiave}`);
      const pagata = pagamento !== undefined || nelSaldo(chiave);
      if (pagata && chiave < inizio) continue; // dei mesi precedenti restano solo le scadute da pagare
      spese.push({ serieId: r.id, titolo: r.titolo, chiave, importoCents: pagamento?.importoCents ?? importoOccorrenza(r, chiave), pagata, scaduta: !pagata && chiave < oggi, mensile: r.ogniMesi === 1, scoperto: false });
    }
  }
  // 2. Quote per le scadenze future (impegni). Mese corrente: dal piano, con quanto già versato.
  //    Mesi successivi: dalla simulazione che presuppone il piano rispettato nei mesi precedenti.
  const piano = corrente ? pianoAccantonamenti(d, oggi) : null;
  const accantonamenti = [];
  const sim = simulatore(d, oggi, fine);
  for (const r of d.ricorrenze.filter(x => x.fondo)) {
    // Orizzonte lungo: la scadenza che la quota del mese prepara può cadere molto dopo il mese scelto.
    const { eventi, cicli } = sim.di(r, orizzonteDi(r, fine));
    // Parte di un impegno in scadenza nel mese che il fondo non copre: è una spesa del mese.
    for (const e of eventi) {
      if (e.quota || e.cents >= 0 || meseDi(e.data) !== mese) continue;
      const ciclo = cicli.find(c => (c.chiave < oggi ? oggi : c.chiave) === e.data);
      spese.push({ serieId: r.id, titolo: `${r.titolo} (non coperta dal fondo)`, chiave: ciclo?.chiave ?? e.data, importoCents: -e.cents, pagata: false, scaduta: (ciclo?.chiave ?? e.data) < oggi, mensile: false, scoperto: true });
    }
    let voce;
    if (corrente) {
      const v = piano.impegni.find(x => x.ricorrenza.id === r.id);
      // Scaduta nei mesi passati: niente quota, la parte non coperta dal fondo è già tra le spese del mese.
      if (!v || v.stato === 'concluso' || v.prossima < inizio) continue;
      voce = { quotaCents: v.quotaMeseCents, versatoCents: Math.min(v.versatoMeseCents, v.quotaMeseCents), prossima: v.prossima, importoCents: v.importoCents };
    } else {
      const quota = eventi.filter(e => e.quota && meseDi(e.data) === mese).reduce((t, e) => somma(t, -e.cents), 0);
      const ciclo = cicli.find(c => c.chiave >= inizio);
      if (!ciclo) continue;
      voce = { quotaCents: quota, versatoCents: 0, prossima: ciclo.chiave, importoCents: ciclo.importoCents };
    }
    accantonamenti.push({ serieId: r.id, titolo: r.titolo, fondo: r.fondo, ...voce, rateRimaste: Math.max(1, mesiTra(mese, meseDi(voce.prossima)) + 1) });
  }
  spese.sort((a, b) => a.chiave.localeCompare(b.chiave) || a.titolo.localeCompare(b.titolo, 'it'));
  accantonamenti.sort((a, b) => a.prossima.localeCompare(b.prossima));
  // Fondo imprevisti in coda: senza scadenza, si alimenta dopo gli impegni.
  if (d.imprevisti) {
    const imp = corrente ? piano.imprevisti : null;
    const quota = corrente ? imp.quotaMeseCents : (simulaImprevisti(d, oggi, fine)?.eventi ?? []).filter(e => meseDi(e.data) === mese).reduce((t, e) => somma(t, -e.cents), 0);
    if (quota > 0 || corrente && imp.versatoMeseCents > 0) accantonamenti.push({ serieId: ID_IMPREVISTI, titolo: 'Fondo imprevisti', fondo: d.imprevisti.fondo, imprevisti: true, quotaCents: quota,
      versatoCents: corrente ? Math.min(imp.versatoMeseCents, quota) : 0, prossima: null, importoCents: d.imprevisti.obiettivoCents, rateRimaste: null });
  }
  const speseCents = spese.reduce((t, v) => somma(t, v.importoCents), 0);
  const spesePagateCents = spese.filter(v => v.pagata).reduce((t, v) => somma(t, v.importoCents), 0);
  const accantonamentoCents = accantonamenti.reduce((t, v) => somma(t, v.quotaCents), 0);
  const accantonatoCents = accantonamenti.reduce((t, v) => somma(t, v.versatoCents), 0);
  const totaleCents = somma(speseCents, accantonamentoCents);
  // 3. Fattibilità: entrate ricorrenti previste nel mese (incassate o no), meno la media delle spese di tutti
  //    i giorni, contro il totale da versare. Le spese di tutti i giorni pesano solo sul verdetto, mai sulla quota.
  const conEntrate = d.ricorrenze.some(r => r.tipo === 'entrata');
  let entrateCents = 0;
  for (const r of d.ricorrenze.filter(x => x.tipo === 'entrata')) {
    for (const chiave of dateRicorrenza(r, inizio, fine)) {
      if (r.saltate.includes(chiave)) continue;
      entrateCents = somma(entrateCents, pagamenti.get(`${r.id}@${chiave}`)?.importoCents ?? importoOccorrenza(r, chiave));
    }
  }
  const correnti = speseCorrentiMedie(d, oggi);
  const disponibili = entrateCents - (correnti?.mediaCents ?? 0);
  const fattibilita = !conEntrate
    ? { stato: 'senza-entrate', entrateCents: null, speseCorrentiCents: null, mesiSpeseCorrenti: null, scartoCents: null }
    : { stato: disponibili >= totaleCents ? 'fattibile' : disponibili >= speseCents ? 'solo-spese' : 'non-fattibile', entrateCents,
      speseCorrentiCents: correnti?.mediaCents ?? null, mesiSpeseCorrenti: correnti?.mesi ?? null, scartoCents: disponibili - totaleCents };
  return {
    mese, corrente, soloSpese: corrente && meseSoloSpese(d, mese), spese, accantonamenti, speseCents, spesePagateCents, accantonamentoCents, accantonatoCents, totaleCents,
    restaCents: Math.max(0, totaleCents - spesePagateCents - accantonatoCents), fattibilita,
  };
}
// Media mensile delle spese di tutti i giorni: spese registrate senza scadenza (compreso «Non registrato»)
// negli ultimi mesi completi. Il primo mese con movimenti, di solito parziale, si usa solo se è l'unico.
// null senza almeno un mese completo di movimenti.
const MESI_SPESE_CORRENTI = 3;
// Spesa registrata a mano già prevista altrove, quindi non «di tutti i giorni»: corrisponde a una scadenza
// (stesso nome, oppure se grossa stessa categoria e importo simile) o a una spesa riconosciuta come ricorrente
// dai movimenti. Senza questo filtro, una spesa messa nel piano peserebbe due volte: con la sua quota e nella media.
// Gli imprevisti veri (multa, guasto) e le spese segnate «Non si ripete» restano nella media.
function giaPrevista(d, oggi) {
  const suggerite = new Set(ricorrentiDaMovimenti(d, oggi).map(v => v.chiave));
  const scadenze = d.ricorrenze.filter(r => r.tipo === 'spesa');
  return m => suggerite.has(chiaveSuggerimento(m.categoria, m.nota ?? ''))
    || scadenze.some(r => m.nota?.trim() && stessoNome(r.titolo, m.nota.trim()) || m.importoCents >= SOGLIA_SPESA_GROSSA && r.categoria === m.categoria && simili(r.importoCents, m.importoCents));
}
function speseCorrentiMedie(d, oggi) {
  const meseOggi = meseDi(oggi);
  const primo = d.movimenti.map(m => meseDi(m.data)).sort()[0];
  if (!primo || primo >= meseOggi) return null;
  const dopoIlPrimo = spostaMese(primo, 1);
  const da = [spostaMese(meseOggi, -MESI_SPESE_CORRENTI), dopoIlPrimo < meseOggi ? dopoIlPrimo : primo].sort().at(-1);
  let totale = 0;
  const prevista = giaPrevista(d, oggi);
  for (const m of d.movimenti) {
    if (m.tipo === 'spesa' && m.serieId === undefined && meseDi(m.data) >= da && meseDi(m.data) < meseOggi && !prevista(m)) totale = somma(totale, m.importoCents);
  }
  const mesi = mesiTra(da, meseOggi);
  return { mediaCents: Math.round(totale / mesi), mesi };
}
function nomeFondoLibero(d, titolo) {
  const base = titolo.trim().slice(0, 34);
  const usati = new Set([...d.ricorrenze.filter(r => r.fondo).map(r => r.fondo), ...d.categorie.risparmio].map(n => n.toLocaleLowerCase('it')));
  if (!d.ricorrenze.some(r => r.fondo && stessoNome(r.fondo, base)) && !(d.imprevisti && stessoNome(d.imprevisti.fondo, base))) return base;
  for (let n = 2; ; n += 1) if (!usati.has(`${base} ${n}`.toLocaleLowerCase('it'))) return `${base} ${n}`;
}
function aggiungiFondoAllElenco(next, fondo) {
  if (!next.categorie.risparmio.some(n => stessoNome(n, fondo)) && next.categorie.risparmio.length < MAX_CATEGORIE) next.categorie.risparmio.push(fondo);
}
// Nuovo impegno: una scadenza di spesa con il suo fondo. giaAccantonatoCents registra subito quanto è già da parte.
function aggiungiImpegno(d, { id, titolo, importoCents, categoria, inizio, ogniMesi, giaAccantonatoCents = 0, idAccantonato, pagaCon }, oggi) {
  // Una spesa una tantum nel piano ha senso solo da oggi in poi (le ricorrenti possono essere iniziate prima).
  verifica(ogniMesi > 0 || validDate(inizio) && inizio >= oggi, 'Una spesa una tantum da pianificare deve avere una data da oggi in poi.');
  return conValidazione(d, oggi, next => {
    modoPerIlPrimoImpegno(next);
    const fondo = nomeFondoLibero(next, titolo);
    next.ricorrenze.push({ id, tipo: 'spesa', titolo: titolo.trim(), importoCents, categoria, inizio, ogniMesi, fine: null, saltate: [], fondo, pianoDal: oggi, ...(pagaCon ? { pagaCon: copia(pagaCon) } : {}) });
    aggiungiFondoAllElenco(next, fondo);
    if (giaAccantonatoCents > 0) next.movimenti.push({ id: idAccantonato, tipo: 'risparmio', importoCents: giaAccantonatoCents, categoria: fondo, data: oggi, nota: `Già da parte per ${titolo.trim()}`.slice(0, 200) });
  });
}
// Una scadenza esistente diventa un impegno con fondo dedicato.
function preparaImpegno(d, id, oggi) {
  return conValidazione(d, oggi, next => {
    const r = trovaRicorrenza(next, id);
    verifica(r.tipo === 'spesa' && !r.fondo, 'Solo una scadenza di spesa non ancora preparata può diventare un impegno.');
    modoPerIlPrimoImpegno(next);
    r.fondo = nomeFondoLibero(next, r.titolo);
    r.pianoDal = oggi;
    aggiungiFondoAllElenco(next, r.fondo);
  });
}
// Torna una scadenza normale. Con idPrelievo quanto c'è nel fondo torna nel saldo; senza, resta nel fondo
// (visibile tra i fondi e prelevabile da Registra).
function togliImpegno(d, id, oggi, idPrelievo = null) {
  return conValidazione(d, oggi, next => {
    const r = trovaRicorrenza(next, id);
    verifica(r.fondo, 'Non è un impegno.');
    const cents = saldoFondo(next.movimenti, r.fondo);
    if (idPrelievo && cents > 0) next.movimenti.push({ id: idPrelievo, tipo: 'prelievo', importoCents: cents, categoria: r.fondo, data: oggi, nota: `Tolto dal piano: ${r.titolo}`.slice(0, 200) });
    delete r.fondo; delete r.pianoDal;
  });
}
// Quanto c'è nel fondo di un impegno (per chiedere all'utente cosa farne prima di toglierlo dal piano).
function fondoDi(d, id) { const r = trovaRicorrenza(d, id); return r.fondo ? saldoFondo(d.movimenti, r.fondo) : 0; }
// Rimette nel saldo quanto resta nel fondo di un impegno concluso (o tolto dal piano).
function liberaFondo(d, id, oggi, idMovimento) {
  const r = trovaRicorrenza(d, id);
  verifica(r.fondo, 'Non è un impegno.');
  const cents = saldoFondo(d.movimenti, r.fondo);
  verifica(cents > 0, 'Nel fondo non c’è niente da rimettere nel saldo.');
  return conValidazione(d, oggi, next => {
    next.movimenti.push({ id: idMovimento, tipo: 'prelievo', importoCents: cents, categoria: r.fondo, data: oggi, nota: `Avanzo di ${r.titolo}`.slice(0, 200) });
  });
}
// Accantona in un tocco le quote ancora da versare questo mese (tutte, o solo un impegno).
function accantonaQuote(d, oggi, prefissoId, soloId = null) {
  const piano = pianoAccantonamenti(d, oggi);
  const voci = piano.impegni.filter(v => v.daVersareCents > 0 && (soloId === null || v.ricorrenza.id === soloId))
    .map(v => ({ id: v.ricorrenza.id, cents: v.daVersareCents, fondo: v.ricorrenza.fondo, titolo: v.ricorrenza.titolo }));
  if (piano.imprevisti?.daVersareCents > 0 && (soloId === null || soloId === ID_IMPREVISTI)) voci.push({ id: ID_IMPREVISTI, cents: piano.imprevisti.daVersareCents, fondo: piano.imprevisti.fondo, titolo: 'fondo imprevisti' });
  verifica(voci.length > 0, 'Niente da accantonare questo mese: sei in linea con il piano.');
  return conValidazione(d, oggi, next => {
    for (const v of voci) next.movimenti.push({ id: `${prefissoId}:${v.id}`.slice(0, 200), tipo: 'risparmio', importoCents: v.cents, categoria: v.fondo, data: oggi, nota: `Quota per ${v.titolo}`.slice(0, 200) });
  });
}
// ---- Spese ricorrenti non pianificate, dai movimenti -----------------------------------
// Spese registrate a mano (almeno SOGLIA_SPESA_GROSSA, non «Non registrato») con la stessa categoria e nota,
// importo simile (±15%) e 11–13 mesi (o 5–7) tra le ultime due, senza altre in mezzo: probabilmente torneranno. Escluse quelle già coperte
// da una scadenza (stesso nome, o stessa categoria e importo simile) e quelle ignorate. Prossima data: l'ultima
// più la cadenza, fino a oggi o dopo.
const SIMILE = 0.15;
function simili(a, b) { return Math.abs(a - b) <= SIMILE * Math.max(a, b); }
function chiaveSuggerimento(categoria, nota) { return `${categoria}|${nota.trim().toLocaleLowerCase('it')}`.slice(0, 300); }
function speseRicorrentiNonPianificate(d, oggi) { return ricorrentiDaMovimenti(d, oggi).slice(0, 5); }
function ricorrentiDaMovimenti(d, oggi) {
  const gruppi = new Map();
  for (const m of d.movimenti) {
    if (m.tipo !== 'spesa' || m.serieId !== undefined || m.importoCents < SOGLIA_SPESA_GROSSA || m.categoria === CATEGORIA_DIFFERENZA) continue;
    const chiave = chiaveSuggerimento(m.categoria, m.nota ?? '');
    gruppi.set(chiave, [...(gruppi.get(chiave) ?? []), m]);
  }
  const risultato = [];
  for (const [chiave, elenco] of gruppi) {
    if ((d.ignorati ?? []).includes(chiave)) continue;
    elenco.sort((a, b) => a.data.localeCompare(b.data));
    // Solo le ultime due del gruppo, consecutive: una spesa frequente (es. la spesa alimentare) non sembra annuale.
    if (elenco.length < 2) continue;
    const [precedente, ultimoMov] = elenco.slice(-2);
    const distanza = mesiTra(meseDi(precedente.data), meseDi(ultimoMov.data));
    const cadenza = distanza >= 11 && distanza <= 13 ? 12 : distanza >= 5 && distanza <= 7 ? 6 : 0;
    const trovato = cadenza && simili(precedente.importoCents, ultimoMov.importoCents) ? { ultimo: ultimoMov, ogniMesi: cadenza } : null;
    if (!trovato) continue;
    const { ultimo, ogniMesi } = trovato;
    const titolo = (ultimo.nota?.trim() || ultimo.categoria).slice(0, 100);
    const coperta = d.ricorrenze.some(r => r.tipo === 'spesa' && (stessoNome(r.titolo, titolo) || r.categoria === ultimo.categoria && simili(r.importoCents, ultimo.importoCents) && (r.ogniMesi === ogniMesi || r.ogniMesi === 0 && r.inizio >= oggi)));
    if (coperta) continue;
    let prossima = shiftMonth(ultimo.data, ogniMesi);
    while (prossima < oggi) prossima = shiftMonth(prossima, ogniMesi);
    risultato.push({ chiave, titolo, categoria: ultimo.categoria, importoCents: ultimo.importoCents, ogniMesi, ultima: ultimo.data, prossima });
  }
  return risultato.sort((a, b) => a.prossima.localeCompare(b.prossima) || a.titolo.localeCompare(b.titolo, 'it'));
}
function ignoraSuggerimento(d, chiave, oggi) {
  verifica(testo(chiave, 300), 'Suggerimento non valido.');
  return conValidazione(d, oggi, next => { if (!(next.ignorati ?? []).includes(chiave)) next.ignorati = [...(next.ignorati ?? []), chiave]; });
}
// ---- Mese non fattibile: cosa rimandare -------------------------------------------------
// Quando le entrate (meno le spese di tutti i giorni) coprono le spese del mese ma non tutte le quote,
// propone cosa rimandare: prima il fondo imprevisti, poi gli impegni con la scadenza più lontana. Mai quelli
// in scadenza questo mese o il prossimo. Si ferma appena basta. null se non serve o se non basta (allora
// resta la scelta «solo spese fisse»).
function propostaRimando(d, oggi) {
  const f = fabbisognoMese(d, oggi);
  if (f.soloSpese || f.fattibilita.stato !== 'solo-spese') return null;
  const meseOggi = meseDi(oggi), prossimo = spostaMese(meseOggi, 1);
  const candidati = f.accantonamenti.filter(v => v.quotaCents > v.versatoCents && (v.imprevisti || meseDi(v.prossima) > prossimo))
    .sort((a, b) => Number(Boolean(b.imprevisti)) - Number(Boolean(a.imprevisti)) || (b.prossima ?? '').localeCompare(a.prossima ?? ''));
  const manca = -f.fattibilita.scartoCents, scelti = [];
  let risparmio = 0;
  for (const v of candidati) {
    if (risparmio >= manca) break;
    scelti.push(v); risparmio = somma(risparmio, v.quotaCents - v.versatoCents);
  }
  if (risparmio < manca) return null;
  const ids = [...(d.rimandati?.[meseOggi] ?? []), ...scelti.map(v => v.serieId)];
  const dopo = rimandaImpegni(d, oggi, ids);
  const quotaProssimo = (dati, id) => fabbisognoMese(dati, oggi, prossimo).accantonamenti.find(v => v.serieId === id)?.quotaCents ?? 0;
  return { ids, mancaCents: manca, risparmioCents: risparmio, fattibile: fabbisognoMese(dopo, oggi).fattibilita.stato === 'fattibile',
    voci: scelti.map(v => ({ serieId: v.serieId, titolo: v.titolo, oraCents: v.quotaCents - v.versatoCents, primaCents: quotaProssimo(d, v.serieId), dopoCents: quotaProssimo(dopo, v.serieId) })) };
}
// Impegni (o fondo imprevisti) rimandati nel mese corrente: niente quota questo mese, il fondo resta,
// le quote seguenti si ridistribuiscono. ids vuoto: annulla il rimando.
function rimandaImpegni(d, oggi, ids) {
  const mese = meseDi(oggi);
  return conValidazione(d, oggi, next => {
    for (const id of ids) verifica(id === ID_IMPREVISTI ? next.imprevisti : next.ricorrenze.some(r => r.id === id && r.fondo), 'Si possono rimandare solo impegni del piano o il fondo imprevisti.');
    const rimandati = { ...next.rimandati };
    if (ids.length) rimandati[mese] = [...new Set(ids)]; else delete rimandati[mese];
    if (Object.keys(rimandati).length) next.rimandati = rimandati; else delete next.rimandati;
  });
}
// Scelta del mese corrente: «solo spese fisse» (niente accantonamento, il fondo resta com'è e le quote
// successive aumentano) oppure di nuovo «spese + accantonamento».
function scegliSoloSpese(d, oggi, attiva) {
  const mese = meseDi(oggi);
  return conValidazione(d, oggi, next => {
    const altri = (next.soloSpese ?? []).filter(m => m !== mese);
    if (attiva) next.soloSpese = [...altri, mese].sort(); else if (altri.length) next.soloSpese = altri; else delete next.soloSpese;
  });
}
// Storico del piano: per ogni mese quanto è entrato nei fondi degli impegni, quanto ne è uscito,
// il saldo dei fondi a fine mese e la scelta fatta.
function storicoPiano(d, oggi, n = 12) {
  const fondi = new Set([...d.ricorrenze.filter(r => r.fondo).map(r => r.fondo), ...(d.imprevisti ? [d.imprevisti.fondo] : [])]);
  const movimenti = d.movimenti.filter(m => fondi.has(m.categoria) && (m.tipo === 'risparmio' || m.tipo === 'prelievo'));
  if (!fondi.size) return [];
  const meseOggi = meseDi(oggi);
  const primo = [...movimenti.map(m => meseDi(m.data)), ...(d.soloSpese ?? []), ...Object.keys(d.rimandati ?? {}), meseOggi].sort()[0];
  const da = mesiTra(primo, meseOggi) >= n ? spostaMese(meseOggi, 1 - n) : primo;
  let saldo = movimenti.filter(m => meseDi(m.data) < da).reduce((t, m) => somma(t, m.tipo === 'risparmio' ? m.importoCents : -m.importoCents), 0);
  const righe = [];
  for (let mese = da; mese <= meseOggi; mese = spostaMese(mese, 1)) {
    const delMese = movimenti.filter(m => meseDi(m.data) === mese);
    const versatoCents = delMese.filter(m => m.tipo === 'risparmio').reduce((t, m) => somma(t, m.importoCents), 0);
    const prelevatoCents = delMese.filter(m => m.tipo === 'prelievo').reduce((t, m) => somma(t, m.importoCents), 0);
    saldo = somma(saldo, versatoCents - prelevatoCents);
    const scelta = meseSoloSpese(d, mese) ? 'solo-spese' : d.rimandati?.[mese] ? 'in-parte' : versatoCents > 0 ? 'accantonato' : mese === meseOggi ? 'da-fare' : 'nessuno';
    righe.push({ mese, scelta, versatoCents, prelevatoCents, saldoFondiCents: saldo });
  }
  return righe;
}
// Conferma del pagamento di qualsiasi scadenza; per un impegno preleva dal fondo quanto serve (fino al disponibile nel fondo).
function pagaScadenza(d, id, chiave, oggi, idMovimento) {
  const pagamento = pagamentoDaScadenza(d, id, chiave, oggi, idMovimento);
  const r = trovaRicorrenza(d, id);
  return conValidazione(d, oggi, next => {
    next.movimenti.push(pagamento);
    if (!r.fondo) return;
    const disponibile = saldoFondo(next.movimenti, r.fondo);
    const usa = Math.min(disponibile, pagamento.importoCents);
    if (usa > 0) next.movimenti.push({ id: `${idMovimento}${SUFFISSO_FONDO}`, tipo: 'prelievo', importoCents: usa, categoria: r.fondo, data: pagamento.data, nota: `Usato per ${r.titolo}`.slice(0, 200) });
  });
}

// Scadenza già registrata con lo stesso avviso pagoPA (o stesso IBAN e causale): evita i doppioni da QR.
function scadenzaConStessoPagamento(d, pagaCon) {
  return d.ricorrenze.find(r => r.pagaCon && r.pagaCon.canale === pagaCon.canale && (pagaCon.canale === 'pagopa'
    ? r.pagaCon.codiceAvviso === pagaCon.codiceAvviso
    : r.pagaCon.iban === pagaCon.iban && (r.pagaCon.causale ?? '') === (pagaCon.causale ?? '') && (pagaCon.causale ?? '') !== '')) ?? null;
}
// Prossima scadenza da pagare (né saltata né già pagata) da oggi in poi.
function prossimaData(d, r, oggi) {
  const fine = r.fine ?? orizzonteDi(r, oggi, 12);
  const pagate = new Set(d.movimenti.filter(m => m.serieId === r.id).map(m => m.chiave));
  return dateRicorrenza(r, oggi, fine).find(k => !r.saltate.includes(k) && !pagate.has(k)) ?? null;
}

// ---- Report del mese (solo movimenti registrati) ----------------------------
function movimentiDelMese(movimenti, mese, categoria = null) {
  return movimenti
    .filter(m => meseDi(m.data) === mese && (categoria === null || m.categoria === categoria))
    .sort((a, b) => b.data.localeCompare(a.data) || b.id.localeCompare(a.id));
}
// Saldo del mese = entrate + prelievi − spese − accantonamenti: la variazione del saldo disponibile.
function riepilogoMese(movimenti, mese) {
  let entrateCents = 0, speseCents = 0, versatiCents = 0, prelieviCents = 0;
  const perCategoria = new Map();
  for (const m of movimenti) {
    if (meseDi(m.data) !== mese) continue;
    if (m.tipo === 'entrata') entrateCents = somma(entrateCents, m.importoCents);
    else if (m.tipo === 'risparmio') versatiCents = somma(versatiCents, m.importoCents);
    else if (m.tipo === 'prelievo') prelieviCents = somma(prelieviCents, m.importoCents);
    else {
      speseCents = somma(speseCents, m.importoCents);
      perCategoria.set(m.categoria, somma(perCategoria.get(m.categoria) ?? 0, m.importoCents));
    }
  }
  return {
    mese, entrateCents, speseCents, versatiCents, prelieviCents,
    saldoCents: entrateCents + prelieviCents - speseCents - versatiCents,
    quotaRisparmio: entrateCents > 0 ? (entrateCents - speseCents) / entrateCents : null,
    categorie: [...perCategoria].map(([categoria, cents]) => ({ categoria, cents }))
      .sort((a, b) => b.cents - a.cents || a.categoria.localeCompare(b.categoria, 'it')),
  };
}
function andamentoMesi(movimenti, meseFinale, quanti = 6) {
  return Array.from({ length: quanti }, (_, i) => {
    const r = riepilogoMese(movimenti, spostaMese(meseFinale, i - quanti + 1));
    return { mese: r.mese, speseCents: r.speseCents, saldoCents: r.saldoCents };
  });
}

// Archivio locale dei dati: localStorage protetto da un Web Lock esclusivo e da un controllo di revisione.
// Regole (invariate rispetto alle versioni precedenti):
// - si scrive solo dentro il blocco esclusivo condiviso da tutte le schede;
// - prima di scrivere si confronta l'intero valore salvato con quello letto (baseline): se un'altra scheda
//   ha salvato nel frattempo, la scrittura è rifiutata e nulla viene sovrascritto;
// - ogni salvataggio incrementa storageRevision;
// - le chiavi delle versioni precedenti restano intatte (rollback) finché l'utente non cancella tutto.
// Il modulo non conosce l'interfaccia: storage e locks sono iniettati, i messaggi li decide chi lo usa.
const CHIAVE_ARCHIVIO = 'scadenzario.pwa.v5';
const CHIAVI_PRECEDENTI = Object.freeze(['scadenzario.pwa.v4', 'scadenzario.pwa.v3', 'scadenzario.pwa.v1']);
const NOME_BLOCCO = 'scadenzario.pwa.v3.writer';
// Promemoria del backup: data e revisione dell'ultima esportazione (fuori dai dati, non serve nel backup).
const CHIAVE_ULTIMO_BACKUP = 'scadenzario.pwa.ultimo-backup';
const GIORNI_PROMEMORIA_BACKUP = 14;
const REVISIONI_PRIMA_DEL_PROMEMORIA = 5;
const giorni = (da, a) => Math.round((Date.UTC(+a.slice(0, 4), +a.slice(5, 7) - 1, +a.slice(8, 10)) - Date.UTC(+da.slice(0, 4), +da.slice(5, 7) - 1, +da.slice(8, 10))) / 86400000);
// Serve un backup? Solo se ci sono modifiche dopo l'ultimo e sono passati abbastanza giorni (o non ce n'è mai stato uno).
// Restituisce null oppure { mai: true } / { giorni: n }.
function promemoriaBackup(ultimo, revisione, oggi) {
  if (revisione < REVISIONI_PRIMA_DEL_PROMEMORIA) return null;
  if (!ultimo) return { mai: true };
  if (revisione <= ultimo.revisione) return null;
  const n = giorni(ultimo.data, oggi);
  return n >= GIORNI_PROMEMORIA_BACKUP ? { giorni: n } : null;
}

class ErroreArchivio extends Error {
  constructor(messaggio, codice) { super(messaggio); this.name = 'ErroreArchivio'; this.codice = codice; }
}

function creaArchivio({ storage, locks, schema }) {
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

// Dati di esempio per provare l'app senza inserire nulla. Costruiti con le stesse funzioni del modello,
// quindi sempre validi; le date sono relative a oggi. Il campo esempio: true li distingue dai dati reali.

function giornoDelMese(mese, giorno) {
  const ultimo = new Date(Date.UTC(Number(mese.slice(0, 4)), Number(mese.slice(5, 7)), 0)).getUTCDate();
  return `${mese}-${String(Math.min(giorno, ultimo)).padStart(2, '0')}`;
}

function datiEsempio(oggi) {
  const mese = meseDi(oggi);
  // Saldo di riferimento a fine del mese scorso: le scadenze del mese corrente fino a oggi risultano pagate.
  const fineMeseScorso = giornoDelMese(spostaMese(mese, -1), 31);
  let d = impostaConto(datiVuoti(), { saldoCents: 245000, data: fineMeseScorso, sogliaCents: 30000 }, oggi);
  const ricorrenza = (id, tipo, titolo, importoCents, categoria, inizio, ogniMesi) =>
    ({ id: `esempio-${id}`, tipo, titolo, importoCents, categoria, inizio, ogniMesi, fine: null, saltate: [] });
  for (const r of [
    ricorrenza('stipendio', 'entrata', 'Stipendio', 185000, 'Stipendio', giornoDelMese(mese, 27), 1),
    ricorrenza('affitto', 'spesa', 'Affitto', 75000, 'Casa', giornoDelMese(mese, 5), 1),
    ricorrenza('luce-gas', 'spesa', 'Luce e gas', 9000, 'Bollette', giornoDelMese(mese, 15), 2),
    ricorrenza('telefono', 'spesa', 'Telefono e internet', 2990, 'Bollette', giornoDelMese(mese, 10), 1),
    ricorrenza('streaming', 'spesa', 'Streaming', 1399, 'Abbonamenti', giornoDelMese(mese, 3), 1),
    ricorrenza('palestra', 'spesa', 'Palestra', 3900, 'Svago', giornoDelMese(mese, 1), 1),
  ]) d = aggiungiRicorrenza(d, r, oggi);
  // Spese grosse in arrivo, pianificate in «Acqua alla gola».
  d = aggiungiImpegno(d, { id: 'esempio-assicurazione', titolo: 'Assicurazione auto', importoCents: 62000, categoria: 'Trasporti',
    inizio: giornoDelMese(spostaMese(mese, 5), 20), ogniMesi: 12, giaAccantonatoCents: 15000, idAccantonato: 'esempio-gia-assicurazione' }, oggi);
  d = aggiungiImpegno(d, { id: 'esempio-bollo', titolo: 'Bollo auto', importoCents: 21000, categoria: 'Trasporti',
    inizio: giornoDelMese(spostaMese(mese, 8), 30), ogniMesi: 12 }, oggi);
  d = aggiungiImpegno(d, { id: 'esempio-tari', titolo: 'TARI', importoCents: 28000, categoria: 'Casa',
    inizio: giornoDelMese(spostaMese(mese, 3), 16), ogniMesi: 0 }, oggi);
  // Scadenze del mese già passate: confermate come pagate o incassate.
  for (const s of scadenzeAperte(d, oggi, oggi)) d = pagaScadenza(d, s.serieId, s.chiave, oggi, `esempio-pag-${s.serieId}-${s.chiave}`);
  // Qualche spesa quotidiana del mese.
  const spese = [['spesa-1', 6430, 'Spesa alimentare', 2, 'Supermercato'], ['benzina', 4000, 'Trasporti', 4, 'Benzina'],
    ['spesa-2', 3815, 'Spesa alimentare', 9, 'Supermercato'], ['cena', 4600, 'Svago', 12, 'Pizzeria con amici']];
  for (const [id, importoCents, categoria, giorno, nota] of spese) {
    const data = giornoDelMese(mese, giorno);
    if (data <= oggi) d = aggiungiMovimento(d, { id: `esempio-${id}`, tipo: 'spesa', importoCents, categoria, data, nota }, oggi);
  }
  return { ...d, esempio: true };
}

// Promemoria (notifiche locali dell'app per iPhone e Android): calcolo puro, nessun accesso al dispositivo.
// L'interfaccia li programma con il plugin nativo; qui si decide solo cosa avvisare e quando.

// Quanti giorni avanti si programmano: l'elenco si ricalcola a ogni apertura dell'app e a ogni modifica.
const GIORNI_PROMEMORIA = 60;
// iPhone tiene al massimo 64 notifiche in attesa per app: ne restano libere per sicurezza.
const MASSIMO_PROMEMORIA = 60;
const ORA_PROMEMORIA_SCADENZE = '09:00';
const ORA_PROMEMORIA_ACCANTONA = '18:00';

const isoUtc = iso => Date.UTC(Number(iso.slice(0, 4)), Number(iso.slice(5, 7)) - 1, Number(iso.slice(8, 10)));
function spostaGiorniIso(iso, giorni) { return new Date(isoUtc(iso) + giorni * 864e5).toISOString().slice(0, 10); }

// Un avviso per giorno di pagamento, la mattina prima: «Domani: Luce 80,00 €» oppure «Domani 3 pagamenti».
// Più l'accantonamento del mese, la sera dell'incasso dello stipendio, se non è ancora fatto.
// adesso: 'YYYY-MM-DDTHH:MM' locale; si programmano solo avvisi futuri.
// Risultato: [{ id, titolo, testo, quando: 'YYYY-MM-DDTHH:MM', vista }], in ordine di tempo.
function promemoriaDaProgrammare(d, oggi, adesso) {
  if (!d.conto) return [];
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
      testo: uno ? `${euro(totale)} · quando l’hai pagata, segna «Pagata» nell’app.` : `${euro(totale)} in tutto: ${voci.map(v => v.titolo).join(', ')}.`,
      quando: `${spostaGiorniIso(data, -1)}T${ORA_PROMEMORIA_SCADENZE}`,
      vista: 'scadenze',
    });
  }
  const p = pianoAccantonamenti(d, oggi);
  if (p.daVersareCents > 0 && !p.soloSpese && p.stipendio && !p.stipendio.arrivato) {
    elenco.push({
      id: Number(`9${oggi.slice(0, 7).replace('-', '')}`),
      titolo: 'Da mettere da parte questo mese',
      testo: `${euro(p.daVersareCents)}: con l’incasso di «${p.stipendio.titolo}» puoi accantonare. Nell’app trovi «Accantona ora».`,
      quando: `${p.stipendio.data}T${ORA_PROMEMORIA_ACCANTONA}`,
      vista: 'acqua',
    });
  }
  return elenco.filter(v => v.quando > adesso).sort((a, b) => a.quando.localeCompare(b.quando)).slice(0, MASSIMO_PROMEMORIA);
}


// Interfaccia: Home (saldo e scadenze), Scadenze, Risparmio (Acqua alla gola), Movimenti (Report), Impostazioni;
// il «+» apre il foglio per registrare o modificare un movimento.
// Regola: ogni valore inserito dall'utente o letto dai dati passa da escapeHtml prima di innerHTML.

// Il bootstrap della shell sostituisce il body, non i metadati in head.
function syncThemeColorMetadata() {
  if (!document.head) return;
  document.querySelectorAll('meta[name="theme-color"]').forEach(meta => meta.remove());
  for (const [scheme, content] of [['light', '#f2f3f7'], ['dark', '#0d131a']]) {
    const meta = document.createElement('meta');
    meta.name = 'theme-color';
    meta.media = `(prefers-color-scheme: ${scheme})`;
    meta.content = content;
    document.head.append(meta);
  }
}
syncThemeColorMetadata();

// Archivio locale (archivio.js): Web Lock esclusivo, controllo tra schede, chiavi precedenti intatte.
const archivio = creaArchivio({ storage: localStorage, locks: navigator.locks, schema: SCHEMA_MOVIMENTI });
const CLIENT_SHELL = typeof SHELL_ID === 'string' ? SHELL_ID : 'source-test';
// Pagine. «registra» non è una pagina: apre il foglio «Nuovo movimento» sopra la pagina corrente
// (resta accettato in ?vista= e in data-vista per le scorciatoie e i link già esistenti).
const VISTE = ['home', 'acqua', 'scadenze', 'report', 'impostazioni'];
// Barra di navigazione: 4 macro aree. «Home» apre subito il quadro con i dati chiave; le altre aprono un
// sottomenu con le voci dell'area (pensato come foglio dal basso su telefono, come nelle app native).
// Una voce porta a una scheda, a una sua sezione (data-sezione) o avvia un'azione (es. registra una spesa).
// Al centro il «+»: apre il foglio per registrare da qualsiasi pagina, sempre sotto il pollice.
const AREE = [
  { id: 'home', etichetta: 'Home', icona: 'home', viste: ['home'] },
  { id: 'scadenze', etichetta: 'Scadenze', icona: 'scadenze', viste: ['scadenze'], voci: [
    { testo: 'Prossimi pagamenti', azione: 'sezione', dati: { vista: 'scadenze', sezione: 'titolo-calendario' } },
    { testo: 'Abbonamenti e ricorrenze', azione: 'sezione', dati: { vista: 'scadenze', sezione: 'titolo-attive' } },
    { testo: '+ Nuova scadenza o abbonamento', azione: 'nuova-scadenza' },
    { testo: '+ Nuova entrata ricorrente', azione: 'nuova-entrata' },
  ] },
  { id: 'nuovo', etichetta: 'Nuovo', icona: 'piu', viste: [] },
  { id: 'risparmio', etichetta: 'Risparmio', icona: 'acqua', viste: ['acqua'], voci: [
    { testo: 'Quanto mettere da parte questo mese', azione: 'sezione', dati: { vista: 'acqua', sezione: 'titolo-versare' } },
    { testo: 'Le spese certe nel piano', azione: 'sezione', dati: { vista: 'acqua', sezione: 'titolo-impegni' } },
    { testo: 'Fondo imprevisti', azione: 'sezione', dati: { vista: 'acqua', sezione: 'titolo-imprevisti' } },
    { testo: '+ Nuova spesa futura', azione: 'nuova-spesa-futura' },
  ] },
  { id: 'movimenti', etichetta: 'Movimenti', icona: 'report', viste: ['report'], voci: [
    { testo: 'Report del mese', azione: 'sezione', dati: { vista: 'report', sezione: 'titolo-categorie' } },
    { testo: 'Tutti i movimenti del mese', azione: 'sezione', dati: { vista: 'report', sezione: 'titolo-elenco' } },
    { testo: 'Accantona in un fondo', azione: 'accantona' },
  ] },
];
// Icone delle schede: SVG in linea (nessuna risorsa esterna), decorative: l'etichetta resta testo.
const ICONE = {
  home: '<path d="M4 11.5 12 5l8 6.5V20a1 1 0 0 1-1 1h-4.5v-6h-5v6H5a1 1 0 0 1-1-1z"/>',
  registra: '<circle cx="12" cy="12" r="8.5"/><path d="M12 8v8M8 12h8"/>',
  piu: '<path d="M12 5v14M5 12h14"/>',
  acqua: '<path d="M12 3.5c3.2 4 6 7.2 6 10.3a6 6 0 0 1-12 0c0-3.1 2.8-6.3 6-10.3z"/><path d="M8.5 14.5a3.5 3.5 0 0 0 3.5 3"/>',
  scadenze: '<rect x="4" y="5.5" width="16" height="14.5" rx="2"/><path d="M4 10h16M8.5 3.5v4M15.5 3.5v4"/>',
  report: '<path d="M5 20V11M12 20V5M19 20v-6"/>',
  uscita: '<path d="M7 17 17 7M9 7h8v8"/>',
  entrata: '<path d="M17 7 7 17M15 17H7V9"/>',
  accantona: '<ellipse cx="12" cy="7" rx="6" ry="2.5"/><path d="M6 7v5c0 1.4 2.7 2.5 6 2.5s6-1.1 6-2.5V7M6 12v5c0 1.4 2.7 2.5 6 2.5s6-1.1 6-2.5v-5"/>',
  banca: '<path d="M3.5 9.5 12 4.5l8.5 5M5 9.5h14M6.5 10v7M10 10v7M14 10v7M17.5 10v7M4 20h16"/>',
  impostazioni: '<circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.7 1.7 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-1.8-.3 1.7 1.7 0 0 0-1 1.5V21a2 2 0 1 1-4 0v-.1a1.7 1.7 0 0 0-1.1-1.5 1.7 1.7 0 0 0-1.8.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.7 1.7 0 0 0 .3-1.8 1.7 1.7 0 0 0-1.5-1H3a2 2 0 1 1 0-4h.1a1.7 1.7 0 0 0 1.5-1.1 1.7 1.7 0 0 0-.3-1.8l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.7 1.7 0 0 0 1.8.3H9a1.7 1.7 0 0 0 1-1.5V3a2 2 0 1 1 4 0v.1a1.7 1.7 0 0 0 1 1.5 1.7 1.7 0 0 0 1.8-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.7 1.7 0 0 0-.3 1.8V9a1.7 1.7 0 0 0 1.5 1H21a2 2 0 1 1 0 4h-.1a1.7 1.7 0 0 0-1.5 1z"/>',
  qr: '<rect x="4" y="4" width="6" height="6" rx="1"/><rect x="14" y="4" width="6" height="6" rx="1"/><rect x="4" y="14" width="6" height="6" rx="1"/><path d="M14 14h2v2h-2zM18 18h2v2h-2zM14 18h2M18 14h2"/>',
};
const icona = id => `<svg class="icona" viewBox="0 0 24 24" aria-hidden="true" focusable="false">${ICONE[id]}</svg>`;
const LIMITE_BACKUP = 5 * 1024 * 1024;

// Oggi minimo ricavato dai dati quando l'orologio del dispositivo è indietro (vedi allineaOrologio).
let oggiMinimo = null;
let dati = datiVuoti();
let vista = 'home';
// Area con il sottomenu aperto (id di AREE) oppure null; dettagli del saldo aperti in Home.
let areaAperta = null;
let dettagliSaldoAperti = false;
// Foglio «Nuovo movimento / Modifica»: si apre dal basso sopra la pagina corrente, che resta sotto.
let foglio = null;             // null, 'movimento' (il «+») o 'impegno' (nuova spesa futura)
let piuOpzioni = false;
let fuocoPrimaFoglio = null;   // controllo da cui si è aperto il foglio: ci torna il focus alla chiusura
let fuocoForzato = null;       // selettore da mettere a fuoco al prossimo render (oppure '' = contenuto)
let dialogo = null;            // domanda aperta (finestra dell'app al posto di confirm/prompt del browser)
let focusDialogo = false;
let periodo = 3;
let rigaAperta = null;          // scadenza in arrivo con le azioni secondarie aperte (Paga, Salta, Modifica)
let meseReport = meseDi(todayIso());
let filtroCategoria = null;
let modificaConto = false;
// Confronto con la banca: null, { fase: 'inserisci' } oppure { bancaCents }.
let confronto = null;
const GIORNI_PROMEMORIA_BANCA = 7;
const CADENZE_IMPEGNO = [[0, 'Una volta'], [12, 'Ogni anno'], [6, 'Ogni 6 mesi'], [3, 'Ogni 3 mesi']];
// Bozza del nuovo impegno: i campi sopravvivono ai re-render (chip) e possono arrivare da un QR code.
const nuovaBozzaImpegno = () => ({ ripete: 12, categoria: null, nome: '', importo: '', data: '', gia: '', pagaCon: null });
const bozzaImpegno = nuovaBozzaImpegno();
// Pannello «Da QR code» aperto nel modulo del nuovo impegno.
let pannelloQr = false;
// Scadenza di cui mostrare i dati per pagarla fuori dall'app: id della ricorrenza oppure null.
let pagamentoAperto = null;
// Lettura del QR dalla foto: solo dove il browser offre BarcodeDetector (Chrome su Android). Su iPhone si incolla il testo.
const lettoreQrDisponibile = () => typeof window.BarcodeDetector === 'function';
// Mese mostrato in «Quanto versare»: si riallinea da solo al mese corrente quando questo cambia.
let meseAcqua = meseDi(todayIso());
let contoNegativo = false;
let annullaUltima = null;
// Pagamento corretto con un importo diverso dal previsto: id del movimento da usare per le prossime scadenze.
let propostaImporto = null;
// Form del fondo imprevisti aperto (attivazione o modifica).
let formImprevisti = false;
let salvataggioInCorso = false;
let focusImporto = false;
let importSession = 0;
let updateRegistration = null;
let reloadApproved = false;
let deferredInstallPrompt = null;
let toastTimer = null;
const bozza = nuovaBozza();

const app = document.querySelector('#app');
const backupFileInput = document.querySelector('#backup-file');
const toastElement = document.createElement('div');
toastElement.className = 'toast';
toastElement.setAttribute('role', 'status');
toastElement.setAttribute('aria-live', 'polite');
toastElement.hidden = true;
const storageNotice = document.createElement('div');
storageNotice.className = 'avviso avviso-errore';
storageNotice.setAttribute('role', 'alert');
storageNotice.hidden = true;
const updateNotice = document.createElement('div');
updateNotice.className = 'avviso';
updateNotice.setAttribute('role', 'status');
updateNotice.hidden = true;
document.body.append(storageNotice, updateNotice, toastElement);

function dataOrologio() {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}
// Orologio indietro (viaggio verso ovest, data corretta a mano): i dati possono avere date di «domani».
// Entro TOLLERANZA_OROLOGIO giorni l'app usa come oggi la data più recente dei dati, finché il calendario
// non la raggiunge; oltre, non indovina e chiede di controllare data e ora del dispositivo.
const TOLLERANZA_OROLOGIO = 2;
function todayIso() {
  const orologio = dataOrologio();
  return oggiMinimo !== null && oggiMinimo > orologio ? oggiMinimo : orologio;
}
// Restituisce true se i dati sono utilizzabili con l'orologio attuale (eventualmente alzando «oggi»).
function allineaOrologio(grezzo) {
  const ultima = ultimaDataNeiDati(grezzo), orologio = dataOrologio();
  if (ultima === null || ultima <= todayIso()) return true;
  if (giorniTra(orologio, ultima) > TOLLERANZA_OROLOGIO) return false;
  oggiMinimo = ultima;
  return true;
}
function escapeHtml(value) {
  return String(value ?? '').replace(/[&<>"']/g, character => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[character]);
}
const formatoPercento = new Intl.NumberFormat('it-IT', { style: 'percent', maximumFractionDigits: 0 });
const formatoGiorno = new Intl.DateTimeFormat('it-IT', { day: 'numeric', month: 'short', timeZone: 'UTC' });
const formatoGiornoAnno = new Intl.DateTimeFormat('it-IT', { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'UTC' });
const utc = iso => new Date(Date.UTC(Number(iso.slice(0, 4)), Number(iso.slice(5, 7)) - 1, Number(iso.slice(8, 10))));
function dataBreve(iso) { return (iso.slice(0, 4) === todayIso().slice(0, 4) ? formatoGiorno : formatoGiornoAnno).format(utc(iso)); }
function nuovoId() {
  if (typeof globalThis.crypto?.randomUUID === 'function') return globalThis.crypto.randomUUID();
  return `m-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`;
}
function nuovaBozza() {
  return { tipo: 'spesa', categoria: { spesa: null, entrata: null, risparmio: null }, importo: '', data: null, nota: '', fine: '',
    ripete: 0, primaPagata: true, nelPiano: true, modificaId: null, modificaRicorrenzaId: null, aumento: '' };
}
function resetBozza({ tieniTipo = true } = {}) {
  const { tipo, categoria } = bozza;
  Object.assign(bozza, nuovaBozza());
  if (tieniTipo) Object.assign(bozza, { tipo, categoria });
}

// Con un'azione (Annulla) il messaggio resta 10 secondi e il tempo si ferma mentre ci sei sopra col dito,
// col mouse o col focus: chi legge piano o usa la tastiera fa in tempo (WCAG 2.2.1).
const DURATA_TOAST = 3000, DURATA_TOAST_AZIONE = 10000;
let durataToast = DURATA_TOAST, toastInUso = false;
function avviaTimerToast() {
  clearTimeout(toastTimer);
  if (!toastInUso) toastTimer = setTimeout(() => { toastElement.hidden = true; }, durataToast);
}
function showToast(message, isError = false, azione = null) {
  clearTimeout(toastTimer);
  toastInUso = false; // il messaggio precedente può essere sparito col focus dentro: si riparte puliti
  toastElement.textContent = message;
  toastElement.classList.toggle('errore', isError);
  if (azione) {
    const button = document.createElement('button');
    button.type = 'button';
    button.className = 'toast-azione';
    button.dataset.action = azione.action;
    button.textContent = azione.label;
    toastElement.append(button);
  }
  toastElement.hidden = false;
  durataToast = azione ? DURATA_TOAST_AZIONE : DURATA_TOAST;
  avviaTimerToast();
}
for (const [evento, inUso] of [['pointerenter', true], ['pointerleave', false], ['focusin', true], ['focusout', false]]) {
  toastElement.addEventListener(evento, () => { toastInUso = inUso; if (inUso) clearTimeout(toastTimer); else avviaTimerToast(); });
}
function showStorageProblem(message, conflict = false) {
  archivio.blocca();
  storageNotice.hidden = false;
  storageNotice.innerHTML = `<strong>${escapeHtml(message)}</strong> <button class="text-button" type="button" data-action="esporta-conflitto">Esporta copia locale</button> <button class="text-button" type="button" data-action="ricarica">Ricarica</button>`;
  if (conflict) showToast(message, true);
}

// ---- Archivio locale ------------------------------------------------------
// Esegue action() nel blocco esclusivo; se il blocco non è disponibile lo dice e non salva nulla.
function withStorageLock(action) {
  try {
    const result = archivio.conBlocco(action);
    return result?.then ? result.catch(error => { showStorageProblem(`Salvataggio bloccato: ${error.message}`); return false; }) : result;
  } catch (error) {
    showStorageProblem(error.codice === 'blocco-assente' ? `Salvataggi bloccati: ${error.message}` : `Salvataggio bloccato: ${error.message}`);
    return false;
  }
}
function persist() { archivio.scrivi(dati); }
// Archiviazione permanente: chiesta al browser dopo il primo salvataggio, così i dati non vengono
// eliminati per liberare spazio (Safari e Chrome possono svuotare lo storage dei siti poco usati).
let archiviazione = 'sconosciuta';
let archiviazioneRichiesta = false;
async function chiediArchiviazionePermanente() {
  if (archiviazioneRichiesta || !navigator.storage?.persist) return;
  archiviazioneRichiesta = true;
  try {
    archiviazione = (await navigator.storage.persisted?.()) || (await navigator.storage.persist()) ? 'permanente' : 'normale';
  } catch { archiviazione = 'normale'; }
  if (vista === 'impostazioni') render();
}
function afterSave(result, done) {
  return result?.then ? result.then(saved => { done(saved === true); return saved; }) : (done(result === true), result);
}
// cambia(dati) restituisce dati nuovi; in caso di errore nulla cambia, né in memoria né nel browser.
function commit(cambia, { messaggio = null, azione = null, dopo = () => {}, errore = null, guardia = null } = {}) {
  const esito = withStorageLock(() => {
    const precedenti = dati;
    try {
      if (guardia && !guardia()) { showToast('Operazione superata da una più recente: nessun dato è stato sostituito.', true); return false; }
      if (archivio.inConflitto()) {
        showStorageProblem('Un’altra scheda ha salvato dati più recenti. Salvataggio bloccato: nessun dato è stato sostituito.', true);
        return false;
      }
      const nuovi = cambia(dati);
      validaDati(nuovi, todayIso());
      dati = nuovi;
      persist();
      return true;
    } catch (error) {
      dati = precedenti;
      const testoErrore = `Operazione non riuscita: ${error.message}`;
      if (errore) errore(testoErrore); else showToast(testoErrore, true);
      return false;
    }
  });
  return afterSave(esito, ok => {
    if (!ok) return;
    chiediArchiviazionePermanente();
    dopo();
    render();
    if (messaggio) showToast(messaggio, false, azione);
    programmaPromemoria();
  });
}
// Operazione annullabile dal toast: annulla(dati) riporta i dati come prima.
function commitAnnullabile(cambia, annulla, messaggio, dopo = () => {}) {
  return commit(cambia, { messaggio, azione: { action: 'annulla', label: 'Annulla' }, dopo: () => { annullaUltima = annulla; dopo(); } });
}
function loadSavedState() {
  const { grezzo, chiave } = archivio.carica();
  if (grezzo === null) return;
  if (!allineaOrologio(grezzo)) throw new ErroreOrologio(ultimaDataNeiDati(grezzo));
  if (oggiMinimo !== null) avvisoOrologio = true;
  if (chiave === CHIAVE_ARCHIVIO) { dati = migraDati(grezzo, todayIso()); return; }
  // Dati di una versione precedente: conversione salvata nella chiave nuova, la vecchia resta intatta.
  const convertiti = migraDati(grezzo, todayIso());
  dati = convertiti;
  const esito = withStorageLock(() => {
    if (archivio.inConflitto()) {
      showStorageProblem('Un’altra scheda ha già convertito i dati. Ricarica la pagina: nulla è stato sovrascritto.');
      return false;
    }
    try { dati = convertiti; persist(); return true; }
    catch (error) { showStorageProblem(`Conversione non salvata: ${error.message}. I dati precedenti sono intatti.`); return false; }
  });
  afterSave(esito, ok => {
    if (!ok) return;
    render();
    showToast(`Dati precedenti convertiti: ${convertiti.movimenti.length} movimenti e ${convertiti.ricorrenze.length} scadenze.`);
  });
}

// ---- Backup ---------------------------------------------------------------
// Nell'app nativa il download del browser non esiste: il file si scrive nella cache dell'app e si apre
// il pannello «Condividi» del telefono (Salva su File, Drive, email…). true se condiviso, false se annullato.
async function salvaNelTelefono(nome, contenuto) {
  const file = pluginNativo('Filesystem'), condividi = pluginNativo('Share');
  if (!file || !condividi) { showToast('Esportazione non disponibile in questa versione dell’app.', true); return false; }
  try {
    const { uri } = await file.writeFile({ path: nome, data: JSON.stringify(contenuto, null, 2), directory: 'CACHE', encoding: 'utf8' });
    await condividi.share({ title: nome, files: [uri] });
    return true;
  } catch (error) {
    if (!/cancel/i.test(String(error?.message ?? error))) showToast(`File non salvato: ${error?.message ?? error}`, true);
    return false;
  }
}
function scarica(nome, contenuto) {
  if (nativa()) { salvaNelTelefono(nome, contenuto); return; }
  const url = URL.createObjectURL(new Blob([JSON.stringify(contenuto, null, 2)], { type: 'application/json' }));
  const anchor = document.createElement('a');
  anchor.href = url;
  anchor.download = nome;
  document.body.append(anchor);
  anchor.click();
  anchor.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
// Dove il browser offre «Salva con nome» (showSaveFilePicker) il backup risulta fatto solo se il file è stato
// scritto; annullando la finestra il promemoria resta. Altrove (es. Safari) il download non dice se è andato
// a buon fine: si considera fatto, come prima. La revisione segnata è quella dei dati esportati.
async function exportBackup() {
  const nome = `scadenzario-backup-${todayIso()}.json`, revisione = archivio.revisione, oggi = todayIso();
  const contenuto = { app: 'Scadenzario', esportatoIl: new Date().toISOString(), ...dati };
  const fatto = () => {
    archivio.segnaBackup(oggi, revisione);
    showToast('Backup esportato: conservalo fuori dal telefono (email, cloud o computer).');
    if (vista === 'home' || vista === 'impostazioni') render();
  };
  if (nativa()) {
    if (await salvaNelTelefono(nome, contenuto)) fatto(); else showToast('Backup non salvato: nessuna destinazione scelta.');
    return;
  }
  if (typeof window.showSaveFilePicker === 'function') {
    let file = null;
    try { file = await window.showSaveFilePicker({ suggestedName: nome, types: [{ description: 'Backup Scadenzario', accept: { 'application/json': ['.json'] } }] }); }
    catch (error) { if (error?.name === 'AbortError') { showToast('Backup non salvato: nessun file scelto.'); return; } }
    if (file) {
      try { const scrittura = await file.createWritable(); await scrittura.write(JSON.stringify(contenuto, null, 2)); await scrittura.close(); }
      catch (error) { showToast(`Backup non salvato: ${error.message}`, true); return; }
      fatto();
      return;
    }
  }
  scarica(nome, contenuto);
  fatto();
}
function exportConflictDraft() {
  scarica(`scadenzario-copia-locale-${todayIso()}.json`, { app: 'Scadenzario', conflictDraft: true, sourceRevision: archivio.revisione, esportatoIl: new Date().toISOString(), ...dati });
}
async function restoreBackup(file) {
  const session = ++importSession, expected = archivio.firma;
  try {
    if (file.size > LIMITE_BACKUP) throw new Error('backup oltre il limite di 5 MB.');
    const text = await file.text();
    if (session !== importSession) return;
    if (archivio.firma !== expected) throw new Error('i dati sono cambiati durante la lettura. Riprova.');
    const parsed = JSON.parse(text);
    if (parsed?.conflictDraft === true) throw new Error('è una copia di conflitto: confrontala a mano, non può sostituire i dati.');
    if (parsed?.app !== 'Scadenzario') throw new Error('non è un backup Scadenzario.');
    if (!allineaOrologio(parsed)) throw new Error(`contiene date fino al ${dataBreve(ultimaDataNeiDati(parsed))}, ma questo dispositivo segna il ${dataBreve(dataOrologio())}. Controlla data e ora del dispositivo e riprova.`);
    const nuovi = migraDati(parsed, todayIso());
    conferma({ titolo: 'Ripristinare il backup?', testo: `Contiene ${nuovi.movimenti.length} movimenti e ${nuovi.ricorrenze.length} scadenze e sostituisce tutti i dati ${doveStannoIDati()}.`, scelte: [{ etichetta: 'Sostituisci i dati', valore: true }], distruttivo: true },
      () => commit(() => nuovi, {
        messaggio: `Backup ripristinato: ${nuovi.movimenti.length} movimenti e ${nuovi.ricorrenze.length} scadenze.`,
        guardia: () => session === importSession && archivio.firma === expected,
        dopo: () => { resetBozza({ tieniTipo: false }); vista = 'home'; meseReport = meseDi(todayIso()); filtroCategoria = null; annullaUltima = null; },
      }));
  } catch (error) {
    if (session === importSession) showToast(`Backup non importato: ${error.message}`, true);
  } finally {
    if (session === importSession && backupFileInput) backupFileInput.value = '';
  }
}
function cancellaTutto() {
  conferma({ titolo: 'Cancellare tutti i dati?', testo: `Movimenti, scadenze, saldo e archivio spariscono ${doveStannoIDati()}. Esporta prima un backup se ti serve.`, scelte: [{ etichetta: 'Continua', valore: true }], distruttivo: true },
    () => chiedi({ titolo: 'Conferma la cancellazione', testo: 'Non si può annullare.', campo: { etichetta: 'Scrivi CANCELLA', maxlength: 20 }, scelte: [{ etichetta: 'Cancella tutto', valore: true }], distruttivo: true },
      testo => { if (testo !== 'CANCELLA') { showToast('Cancellazione annullata: nessun dato è stato eliminato.'); return; } cancellaDavvero(); }));
}
function cancellaDavvero() {
  const esito = withStorageLock(() => {
    const precedenti = dati;
    try {
      if (archivio.inConflitto()) { showStorageProblem('Un’altra scheda ha salvato dati più recenti. Cancellazione bloccata.', true); return false; }
      dati = datiVuoti();
      persist();
      archivio.rimuoviPrecedenti();
      archivio.dimenticaBackup();
      return true;
    } catch (error) { dati = precedenti; showToast(`Cancellazione non riuscita: ${error.message}`, true); return false; }
  });
  afterSave(esito, ok => {
    if (!ok) return;
    resetBozza({ tieniTipo: false }); annullaUltima = null; vista = 'home'; render(); showToast('Tutti i dati sono stati cancellati.');
  });
}

// ---- Registra -------------------------------------------------------------
function categoriaScelta(tipo) {
  const gruppo = gruppoCategoria(tipo), elenco = dati.categorie[gruppo];
  const scelta = bozza.categoria[gruppo];
  if (scelta && (elenco.includes(scelta) || bozza.modificaId !== null || bozza.modificaRicorrenzaId !== null)) return scelta;
  return categorieOrdinate(gruppo)[0];
}
function valoreCampo(selector) { return String(document.querySelector(selector)?.value ?? ''); }
function erroreForm(message, selector = '#errore-movimento', fuoco = '#importo') {
  const node = document.querySelector(selector);
  if (node) node.textContent = message;
  document.querySelector(fuoco)?.focus();
}
// Dopo il salvataggio il foglio si chiude e si torna dove si era; tipo e categoria restano per la prossima volta.
function dopoSalvataggio(tipo, categoria) {
  return () => { resetBozza(); bozza.tipo = tipo; bozza.categoria[gruppoCategoria(tipo)] = categoria; chiudiFoglioStato(); vibra(); };
}
function salvaMovimento() {
  if (salvataggioInCorso) return;
  const cents = leggiImporto(valoreCampo('#importo'));
  if (cents === null) { erroreForm('Inserisci un importo maggiore di zero, ad esempio 12,50.'); return; }
  const oggi = todayIso(), tipo = bozza.tipo, categoria = categoriaScelta(tipo);
  const nota = valoreCampo('#nota').trim(), data = valoreCampo('#data') || oggi;
  let cambia, messaggio;
  if (bozza.modificaRicorrenzaId !== null) {
    const id = bozza.modificaRicorrenzaId;
    const campi = { titolo: nota || categoria, importoCents: cents, categoria, fine: valoreCampo('#fine') || null };
    const originale = dati.ricorrenze.find(r => r.id === id);
    if (originale && conAumento(originale)) {
      const testo = valoreCampo('#aumento').trim().replace('%', '');
      const aumento = testo === '' ? 0 : Number(testo);
      if (!Number.isInteger(aumento) || aumento < 0 || aumento > AUMENTO_MASSIMO) { erroreForm(`Aumento annuo: un numero intero da 0 a ${AUMENTO_MASSIMO}, oppure vuoto.`, '#errore-movimento', '#aumento'); return; }
      campi.aumentoAnnuo = aumento || null;
    }
    if (originale && dataRicorrenzaModificabile(originale) && valoreCampo('#data') && data !== originale.inizio) campi.inizio = data;
    cambia = d => modificaRicorrenza(d, id, campi, oggi);
    messaggio = `Scadenza aggiornata: ${nota || categoria} ${euro(cents)}`;
  } else if (bozza.modificaId !== null) {
    const movimento = { id: bozza.modificaId, tipo, importoCents: cents, categoria, data };
    if (nota) movimento.nota = nota;
    cambia = d => modificaMovimento(d, movimento, oggi);
    messaggio = `Aggiornato: ${ETICHETTE_TIPO[tipo]} ${euro(cents)}`;
    // Pagamento di una scadenza ricorrente con un importo diverso dal previsto: proponi di usarlo per le prossime.
    let proposta = null;
    try { proposta = propostaNuovoImporto(cambia(dati), movimento.id, oggi); } catch { /* l'errore lo mostra commit */ }
    if (proposta) {
      messaggio += `. Il previsto era ${euro(proposta.previstoCents)}: usare ${euro(proposta.nuovoCents)} dalla prossima scadenza di ${proposta.titolo}?`;
      salvataggioInCorso = true;
      const esito = commit(cambia, { messaggio, azione: { action: 'usa-importo', label: 'Usa per le prossime' }, dopo: () => { dopoSalvataggio(tipo, categoria)(); propostaImporto = movimento.id; }, errore: erroreForm });
      afterSave(esito, () => { salvataggioInCorso = false; });
      return;
    }
  } else if (TIPI_RICORRENZA.includes(tipo) && (bozza.ripete > 0 || data > oggi)) {
    // Ricorrente, oppure una tantum futura: diventa una scadenza programmata, non un movimento.
    const ricorrenza = { id: nuovoId(), tipo, titolo: nota || categoria, importoCents: cents, categoria, inizio: data, ogniMesi: bozza.ripete, fine: bozza.ripete > 0 ? valoreCampo('#fine') || null : null, saltate: [] };
    const pagaSubito = bozza.ripete > 0 && bozza.primaPagata && data <= oggi;
    const idPagamento = nuovoId();
    // Spesa certa futura o non mensile: entra nel piano di accantonamento (fondo dedicato), salvo scelta contraria.
    const nelPiano = tipo === 'spesa' && bozza.ripete !== 1 && bozza.nelPiano && (bozza.ripete > 1 || data > oggi);
    cambia = d => {
      const conRicorrenza = nelPiano
        ? aggiungiImpegno(d, { id: ricorrenza.id, titolo: ricorrenza.titolo, importoCents: cents, categoria, inizio: data, ogniMesi: bozza.ripete }, oggi)
        : aggiungiRicorrenza(d, ricorrenza, oggi);
      const conFine = nelPiano && ricorrenza.fine ? modificaRicorrenza(conRicorrenza, ricorrenza.id, { fine: ricorrenza.fine }, oggi) : conRicorrenza;
      return pagaSubito ? pagaScadenza(conFine, ricorrenza.id, data, oggi, idPagamento) : conFine;
    };
    messaggio = (bozza.ripete > 0 ? `Scadenza creata: ${ricorrenza.titolo} ${euro(cents)}, ${etichettaCadenza(bozza.ripete).toLowerCase()}` : `Programmata per il ${dataBreve(data)}: ${ricorrenza.titolo} ${euro(cents)}`)
      + (nelPiano ? '. Nel piano: trovi la quota mensile in «Acqua alla gola».' : '');
  } else {
    if (data > oggi) { erroreForm('Accantonamenti e prelievi non possono avere una data futura.', '#errore-movimento', '#data'); return; }
    const movimento = { id: nuovoId(), tipo, importoCents: cents, categoria, data };
    if (nota) movimento.nota = nota;
    cambia = d => aggiungiMovimento(d, movimento, oggi);
    messaggio = `Salvato: ${ETICHETTE_TIPO[tipo]} ${euro(cents)} · ${categoria}`;
  }
  salvataggioInCorso = true;
  const esito = commit(cambia, { messaggio, dopo: dopoSalvataggio(tipo, categoria), errore: erroreForm });
  afterSave(esito, () => { salvataggioInCorso = false; });
}
// La data di una scadenza si sposta solo se non ci sono pagamenti né date saltate (stessa regola del modello).
// Prossime scadenze nella modifica di una serie: l'importo di ognuna si può cambiare solo per quella.
function listaProssime(r, oggi) {
  const prossime = prossimeScadenze(dati, r, oggi);
  if (!prossime.length) return '';
  return `<h3>Prossime scadenze</h3><ul class="righe">${prossime.map(p => `<li class="riga"><span class="riga-data">${escapeHtml(dataBreve(p.chiave))}</span>
    <span class="riga-testo"><span class="riga-dettaglio">${p.proprio ? 'importo solo per questa scadenza' : 'importo della serie'}</span></span>
    <strong class="importo-${escapeHtml(r.tipo)}">${escapeHtml(euro(p.importoCents))}</strong>
    <span class="riga-azioni"><button type="button" class="button piccolo" data-action="importo-scadenza" data-id="${escapeHtml(r.id)}" data-chiave="${escapeHtml(p.chiave)}" aria-label="Cambia l’importo solo per la scadenza del ${escapeHtml(dataBreve(p.chiave))}">Cambia</button>${p.proprio ? `<button type="button" class="button piccolo" data-action="importo-serie" data-id="${escapeHtml(r.id)}" data-chiave="${escapeHtml(p.chiave)}" aria-label="Torna all’importo della serie per la scadenza del ${escapeHtml(dataBreve(p.chiave))}">Ripristina</button>` : ''}</span></li>`).join('')}</ul>
    <p class="nota-piccola">«Cambia» vale solo per quella scadenza (es. un rinnovo già comunicato); l’importo sopra vale per le altre.</p>`;
}
function importoScadenza(id, chiave, ripristina) {
  const r = dati.ricorrenze.find(x => x.id === id), oggi = todayIso();
  if (!r) return;
  const applica = cents => commitAnnullabile(d => impostaImportoScadenza(d, id, chiave, cents, oggi), d => ({ ...d, ricorrenze: d.ricorrenze.map(x => x.id === id ? r : x) }),
    ripristina ? `Scadenza del ${dataBreve(chiave)}: torna all’importo della serie.` : `Scadenza del ${dataBreve(chiave)}: ${euro(cents)} solo per questa.`);
  if (ripristina) { applica(null); return; }
  const attuale = importoOccorrenza(r, chiave);
  chiedi({ titolo: `${r.titolo}: scadenza del ${dataBreve(chiave)}`, testo: 'Il nuovo importo vale solo per questa scadenza: le altre non cambiano.', campo: { etichetta: 'Importo in €', valore: importoPerCampo(attuale), inputmode: 'decimal' }, scelte: [{ etichetta: 'Usa questo importo', valore: true }] }, testo => {
    if (testo === null) return;
    const cents = leggiImporto(testo);
    if (cents === null) { showToast('Importo non valido: inserisci un importo maggiore di zero, ad esempio 650,00.', true); return; }
    if (cents !== attuale) applica(cents);
  });
}
function fondoDiNome(nome) { return fondi(dati.movimenti).find(f => f.nome === nome)?.cents ?? 0; }
// Spesa che dai movimenti sembra ripetersi: diventa un impegno con la prossima data e l'ultimo importo.
function pianificaSuggerita(chiave, ignora) {
  const oggi = todayIso(), v = speseRicorrentiNonPianificate(dati, oggi).find(x => x.chiave === chiave);
  if (!v) return;
  if (ignora) { commitAnnullabile(d => ignoraSuggerimento(d, chiave, oggi), d => { const { ignorati = [], ...resto } = d; const altri = ignorati.filter(k => k !== chiave); return altri.length ? { ...resto, ignorati: altri } : resto; }, `Non verrà più proposta: ${v.titolo}.`); return; }
  const id = nuovoId(), quotePrima = dati.quoteCostanti;
  // Il primo impegno può attivare la cifra costante: annullando torna anche la scelta di prima.
  const annulla = d => { const { quoteCostanti, ...senza } = eliminaRicorrenza(d, id, todayIso()); return quotePrima === undefined ? senza : { ...senza, quoteCostanti: quotePrima }; };
  commitAnnullabile(d => aggiungiImpegno(d, { id, titolo: v.titolo, importoCents: v.importoCents, categoria: v.categoria, inizio: v.prossima, ogniMesi: v.ogniMesi }, oggi),
    annulla, `Nel piano: ${v.titolo} ${euro(v.importoCents)}, ${etichettaCadenza(v.ogniMesi).toLowerCase()}, prossima il ${dataBreve(v.prossima)}. Correggi data e importo da «Modifica».`);
}
function conAumento(r) { return r.tipo === 'spesa' && r.ogniMesi > 0; }
function usaImporto() {
  const id = propostaImporto, oggi = todayIso();
  propostaImporto = null;
  const proposta = id ? propostaNuovoImporto(dati, id, oggi) : null;
  if (!proposta) return;
  const r = dati.ricorrenze.find(x => x.id === proposta.serieId);
  commitAnnullabile(d => usaImportoPagato(d, id, oggi), d => ({ ...d, ricorrenze: d.ricorrenze.map(x => x.id === r.id ? r : x) }),
    `${proposta.titolo}: dalla prossima scadenza (${dataBreve(proposta.prossima)}) ${euro(proposta.nuovoCents)}.`);
}
function dataRicorrenzaModificabile(r) { return r.saltate.length === 0 && !dati.movimenti.some(m => m.serieId === r.id); }
function apriModifica(id) {
  const m = dati.movimenti.find(x => x.id === id);
  if (!m) return;
  resetBozza({ tieniTipo: false });
  Object.assign(bozza, { tipo: m.tipo, importo: importoPerCampo(m.importoCents), data: m.data, nota: m.nota ?? '', modificaId: m.id });
  bozza.categoria[gruppoCategoria(m.tipo)] = m.categoria;
  apriFoglio();
}
function apriModificaRicorrenza(id) {
  const r = dati.ricorrenze.find(x => x.id === id);
  if (!r) return;
  resetBozza({ tieniTipo: false });
  // Con l'aumento annuo l'importo mostrato è quello della prossima scadenza.
  const importo = r.aumentoAnnuo ? importoOccorrenza(r, prossimaData(dati, r, todayIso()) ?? r.inizio) : r.importoCents;
  Object.assign(bozza, { tipo: r.tipo, importo: importoPerCampo(importo), data: r.inizio, nota: r.titolo, fine: r.fine ?? '', ripete: r.ogniMesi, modificaRicorrenzaId: r.id, aumento: r.aumentoAnnuo ? String(r.aumentoAnnuo) : '' });
  bozza.categoria[r.tipo] = r.categoria;
  apriFoglio();
}
function elimina(id) {
  const m = dati.movimenti.find(x => x.id === id);
  if (!m) return;
  const prima = dati;
  commitAnnullabile(d => eliminaMovimento(d, id, todayIso()), d => ripristinaEliminato(d, prima, id, todayIso()),
    `Eliminato: ${ETICHETTE_TIPO[m.tipo]} ${euro(m.importoCents)}`, () => { if (bozza.modificaId === id) { resetBozza(); chiudiFoglioStato(); } });
}
function nuovaCategoria(gruppo) {
  const etichette = { spesa: 'spese', entrata: 'entrate', risparmio: 'fondi di accantonamento' };
  chiedi({ titolo: 'Nuova categoria', testo: `Si aggiunge alle categorie di ${etichette[gruppo]}.`, campo: { etichetta: 'Nome', maxlength: 40 }, scelte: [{ etichetta: 'Aggiungi', valore: true }] }, nome => {
    if (nome === null || !nome.trim()) return;
    commit(d => aggiungiCategoria(d, gruppo, nome, todayIso()), {
      messaggio: 'Categoria aggiunta.',
      dopo: () => { bozza.categoria[gruppo] = nome.trim().replace(/\s+/g, ' '); },
    });
  });
}

const segnoTipo = { spesa: '−', entrata: '+', risparmio: '−', prelievo: '+' };
// Stato vuoto: una frase che dice cosa manca e, se serve, il passo successivo.
function statoVuoto(testo, azione = '') { return `<div class="vuoto"><p>${escapeHtml(testo)}</p>${azione}</div>`; }
function listaMovimenti(elenco, vuoto) {
  if (!elenco.length) return statoVuoto(vuoto, '<button class="button piccolo" type="button" data-action="nuovo">+ Registra un movimento</button>');
  return `<ul class="righe">${elenco.map(m => `<li class="riga">
    <button type="button" class="riga-apri" data-action="modifica" data-id="${escapeHtml(m.id)}" aria-label="Modifica: ${escapeHtml(ETICHETTE_TIPO[m.tipo])} ${escapeHtml(m.categoria)} ${escapeHtml(euro(m.importoCents))}">
      <span class="riga-testo"><span class="riga-titolo">${escapeHtml(m.categoria)}</span><span class="riga-dettaglio">${escapeHtml(dataBreve(m.data))}${m.tipo !== 'spesa' ? ` · ${escapeHtml(ETICHETTE_TIPO[m.tipo])}` : ''}${m.nota ? ` · ${escapeHtml(m.nota)}` : ''}</span></span>
      <strong class="importo-${escapeHtml(m.tipo)}">${segnoTipo[m.tipo]}${escapeHtml(euro(m.importoCents))}</strong><span class="riga-freccia" aria-hidden="true">›</span>
    </button>
  </li>`).join('')}</ul>`;
}
// Categorie in ordine d'uso (ultimi 90 giorni), a parità nell'ordine scelto dall'utente: le più usate
// sono le prime della riga, già sotto il pollice. La categoria proposta è la più usata, o l'ultima scelta.
const GIORNI_USO_CATEGORIE = 90;
function categorieOrdinate(gruppo) {
  const oggi = todayIso(), uso = new Map();
  for (const m of dati.movimenti) {
    if (gruppoCategoria(m.tipo) !== gruppo || m.data > oggi || giorniTra(m.data, oggi) > GIORNI_USO_CATEGORIE) continue;
    uso.set(m.categoria, (uso.get(m.categoria) ?? 0) + 1);
  }
  return dati.categorie[gruppo].map((c, i) => [c, uso.get(c) ?? 0, i]).sort((a, b) => b[1] - a[1] || a[2] - b[2]).map(([c]) => c);
}
function chips(gruppo, scelta) {
  const ordinate = categorieOrdinate(gruppo);
  const elenco = ordinate.includes(scelta) ? ordinate : [...ordinate, scelta];
  return `${elenco.map(c => `<button type="button" class="chip" data-action="categoria" data-categoria="${escapeHtml(c)}" aria-pressed="${c === scelta}">${escapeHtml(c)}</button>`).join('')}<button type="button" class="chip chip-nuova" data-action="nuova-categoria" data-gruppo="${gruppo}">+ Nuova</button>`;
}
function ieri(oggi) { return new Date(utc(oggi).getTime() - 864e5).toISOString().slice(0, 10); }
// ---- Finestre dell'app al posto di confirm/prompt del browser -------------------------------------
// Dentro l'app per telefono le finestre del browser sembrano un sito («localhost dice…») e la richiesta
// di un importo apre la tastiera sbagliata. Qui: un foglio dal basso con domanda, eventuale campo e
// scelte con un nome chiaro. La risposta riprende l'azione con `dopo(valore)`: il valore della scelta,
// il testo del campo, oppure null se si chiude (Annulla, sfondo, Esc, Indietro).
function chiedi({ titolo, testo = '', scelte = [{ etichetta: 'Conferma', valore: true }], annulla = 'Annulla', campo = null, distruttivo = false }, dopo) {
  const fuocoPrima = dialogo ? dialogo.fuocoPrima : focusDaRicordare()?.selettore ?? null;
  dialogo = { titolo, testo, scelte, annulla, campo: campo && { ...campo, valore: campo.valore ?? '' }, distruttivo, dopo, fuocoPrima };
  focusDialogo = true;
  render();
}
// Conferma semplice: l'azione parte solo con la scelta principale.
function conferma(opzioni, azione) { chiedi(opzioni, valore => { if (valore) return azione(); }); }
function rispondiDialogo(valore) {
  if (!dialogo) return undefined;
  const { dopo, fuocoPrima } = dialogo;
  dialogo = null;
  fuocoForzato = fuocoPrima ?? '';
  const esito = dopo(valore);
  if (!dialogo) render();
  return esito;
}
function finestraDialogo() {
  const d = dialogo;
  const campo = d.campo ? `<label class="campo">${escapeHtml(d.campo.etichetta)}<input id="dialogo-campo" value="${escapeHtml(d.campo.valore)}" autocomplete="off" enterkeyhint="done"${d.campo.inputmode ? ` inputmode="${d.campo.inputmode}"` : ''}${d.campo.maxlength ? ` maxlength="${d.campo.maxlength}"` : ''}></label>` : '';
  const scelte = d.scelte.map((s, i) => `<button class="button${i === 0 ? d.distruttivo ? ' primario distruttivo-pieno' : ' primario' : ''}" ${d.campo && i === 0 ? 'type="submit"' : 'type="button"'} id="dialogo-scelta-${i}" data-action="dialogo-scelta" data-indice="${i}">${escapeHtml(s.etichetta)}</button>`).join('');
  return `<div class="dialogo-sfondo" data-action="dialogo-annulla" aria-hidden="true"></div>
  <form class="dialogo" id="form-dialogo" role="alertdialog" aria-modal="true" aria-labelledby="titolo-dialogo"${d.testo ? ' aria-describedby="testo-dialogo"' : ''} novalidate>
    <h2 id="titolo-dialogo">${escapeHtml(d.titolo)}</h2>${d.testo ? `<p id="testo-dialogo">${escapeHtml(d.testo)}</p>` : ''}${campo}
    <div class="dialogo-azioni">${scelte}<button class="button" type="button" id="dialogo-annulla" data-action="dialogo-annulla">${escapeHtml(d.annulla)}</button></div>
  </form>`;
}

function apriFoglio(tipo = 'movimento') {
  if (!foglio) { fuocoPrimaFoglio = focusDaRicordare()?.selettore ?? null; storiaAggiungi({ foglio: true }); }
  foglio = tipo; areaAperta = null; piuOpzioni = false; focusImporto = true;
  render();
}
// Chiude il foglio senza ridisegnare (lo fa chi chiama, es. commit): il focus torna al controllo di partenza.
function chiudiFoglioStato() {
  if (!foglio) return;
  foglio = null; piuOpzioni = false; pannelloQr = false;
  fuocoForzato = fuocoPrimaFoglio ?? '';
  fuocoPrimaFoglio = null;
  storiaTogli('foglio');
}
// Dopo Termina, Elimina o «Togli dal piano» dal foglio della serie: il foglio si chiude.
function chiudiSerieInModifica() {
  if (bozza.modificaRicorrenzaId === null) return;
  resetBozza(); chiudiFoglioStato();
}
function chiudiFoglio() {
  if (bozza.modificaId !== null || bozza.modificaRicorrenzaId !== null) resetBozza();
  else if (foglio === 'movimento') bozza.importo = '';
  chiudiFoglioStato();
  render();
}
// Azioni sulla serie in modifica, che prima stavano su ogni riga: Termina (con pagamenti o già iniziata)
// oppure Elimina (mai iniziata). «Togli dal piano» sta nel corpo del foglio per gli impegni.
function azioniSerie(r, oggi) {
  const prossima = prossimaData(dati, r, oggi), pagamenti = dati.movimenti.some(m => m.serieId === r.id);
  if (r.inizio <= oggi || pagamenti) return prossima ? `<button type="button" class="button distruttivo" data-action="termina-ricorrenza" data-id="${escapeHtml(r.id)}">Termina</button>` : '';
  return `<button type="button" class="button distruttivo" data-action="elimina-ricorrenza" data-id="${escapeHtml(r.id)}">Elimina</button>`;
}
// Foglio del movimento: in vista l'essenziale (tipo, importo, categoria, data, Salva);
// nota, ripetizione e piano in «Più opzioni». In modifica di una scadenza è tutto aperto.
function foglioMovimento() {
  const oggi = todayIso();
  const { tipo } = bozza, gruppo = gruppoCategoria(tipo), scelta = categoriaScelta(tipo);
  const inModifica = bozza.modificaId !== null, inModificaRicorrenza = bozza.modificaRicorrenzaId !== null;
  const ricorrente = TIPI_RICORRENZA.includes(tipo) && !inModifica && (bozza.ripete > 0 || inModificaRicorrenza);
  const fondo = tipo === 'risparmio' || tipo === 'prelievo';
  const titolo = inModificaRicorrenza ? 'Modifica scadenza' : inModifica ? 'Modifica movimento' : ricorrente ? (tipo === 'entrata' ? 'Nuova entrata ricorrente' : 'Nuova scadenza') : 'Nuovo movimento';
  const toggle = inModifica || inModificaRicorrenza ? `<p class="tipo-fisso">${escapeHtml(ETICHETTE_TIPO[tipo])}</p>`
    : `<div class="tipo-toggle" role="group" aria-label="Tipo di movimento">${[['spesa', 'Spesa'], ['entrata', 'Entrata'], ['risparmio', 'Accantona']].map(([t, etichetta]) => `<button type="button" class="tipo tipo-${t}" data-action="tipo" data-tipo="${t}" aria-pressed="${t === tipo || t === 'risparmio' && fondo}">${etichetta}</button>`).join('')}</div>
      ${fondo ? `<div class="chips" role="group" aria-label="Verso del fondo"><button type="button" class="chip" data-action="tipo" data-tipo="risparmio" aria-pressed="${tipo === 'risparmio'}">Versa nel fondo</button><button type="button" class="chip" data-action="tipo" data-tipo="prelievo" aria-pressed="${tipo === 'prelievo'}">Preleva dal fondo</button></div>` : ''}`;
  const ricorrenzaInModifica = inModificaRicorrenza ? dati.ricorrenze.find(r => r.id === bozza.modificaRicorrenzaId) : null;
  const dataModificabile = Boolean(ricorrenzaInModifica) && dataRicorrenzaModificabile(ricorrenzaInModifica);
  const ripetizione = TIPI_RICORRENZA.includes(tipo) && !inModifica && !inModificaRicorrenza
    ? `<fieldset class="chips"><legend>Si ripete</legend>${CADENZE.map(([n, etichetta]) => `<button type="button" class="chip" data-action="ripete" data-mesi="${n}" aria-pressed="${n === bozza.ripete}">${etichetta}</button>`).join('')}</fieldset>`
    : inModificaRicorrenza ? `<p class="nota-piccola">${escapeHtml(etichettaCadenza(bozza.ripete))}. ${dataModificabile ? 'Puoi spostare la data finché non ci sono pagamenti.' : 'Per cambiare data o cadenza, termina questa scadenza e creane una nuova.'}</p>` : '';
  const pianoChip = tipo === 'spesa' && !inModifica && !inModificaRicorrenza && bozza.ripete !== 1
    ? `<button type="button" class="chip chip-larga" data-action="nel-piano" aria-pressed="${bozza.nelPiano}">${bozza.ripete > 1 ? 'Metti da parte una quota ogni mese per questa spesa' : 'Se la data è futura: metti da parte una quota ogni mese'}</button>` : '';
  // Data: Oggi / Ieri con un tocco, oppure il calendario del sistema.
  const data = bozza.data ?? oggi, dataIeri = ieri(oggi);
  // Oggi / Ieri servono per i movimenti; per la prima scadenza di una serie basta il calendario.
  const campoData = inModificaRicorrenza && !dataModificabile ? ''
    : ricorrente ? `<label class="campo" for="data"><span>Prima scadenza</span><input id="data" name="data" type="date" value="${escapeHtml(data)}" required></label>`
    : `<fieldset class="chips date-rapide"><legend>${ricorrente ? 'Prima scadenza' : 'Data'}</legend>
      <button type="button" class="chip" data-action="data-rapida" data-giorni="0" aria-pressed="${data === oggi}">Oggi</button>
      <button type="button" class="chip" data-action="data-rapida" data-giorni="1" aria-pressed="${data === dataIeri}">Ieri</button>
      <label class="chip chip-data${data !== oggi && data !== dataIeri ? ' scelta' : ''}" for="data"><span class="visually-hidden">Altra data</span><input id="data" name="data" type="date" value="${escapeHtml(data)}" required></label></fieldset>`;
  const altroAperto = piuOpzioni || ricorrente || inModificaRicorrenza || (inModifica && bozza.nota !== '');
  const altro = `
      <label class="campo" for="nota"><span>${ricorrente ? 'Nome (es. Netflix, affitto)' : 'Nota (facoltativa)'}</span><input id="nota" name="nota" maxlength="${ricorrente ? 100 : 200}" enterkeyhint="done" value="${escapeHtml(bozza.nota)}"></label>
      ${ripetizione}
      ${ricorrente ? `<label class="campo" for="fine"><span>Ultima scadenza (facoltativa)</span><input id="fine" name="fine" type="date" value="${escapeHtml(bozza.fine)}"></label>` : ''}
      ${ricorrenzaInModifica && conAumento(ricorrenzaInModifica) ? `<label class="campo" for="aumento"><span>Aumento annuo previsto (%, facoltativo)</span><input id="aumento" name="aumento" inputmode="numeric" maxlength="3" placeholder="es. 5" value="${escapeHtml(bozza.aumento)}"></label>` : ''}
      ${ricorrenzaInModifica ? listaProssime(ricorrenzaInModifica, oggi) : ''}
      ${ricorrenzaInModifica && conAumento(ricorrenzaInModifica) ? '<p class="nota-piccola">Con un aumento annuo l’importo sopra vale per la prossima scadenza; le successive crescono di quella percentuale ogni anno (es. assicurazione, abbonamenti). Le quote del piano ne tengono conto.</p>' : ''}
      ${ricorrente && !inModificaRicorrenza ? `<button type="button" class="chip chip-larga" data-action="prima-pagata" aria-pressed="${bozza.primaPagata}">${tipo === 'entrata' ? 'Prima entrata già incassata' : 'Prima scadenza già pagata'} (se la data è oggi o passata)</button>` : ''}
      ${pianoChip}
      ${!ricorrente && TIPI_RICORRENZA.includes(tipo) && !inModifica ? '<p class="nota-piccola">Con una data futura diventa una scadenza programmata.</p>' : ''}
      ${ricorrenzaInModifica?.pagaCon ? `<div class="dati-pagamento"><div class="card-testa"><strong>Dati per pagare: ${escapeHtml(istruzioniPagamento(ricorrenzaInModifica.pagaCon, '').titolo)}</strong>${bottonePaga(ricorrenzaInModifica)}</div>
        <p class="riga-dettaglio">${istruzioniPagamento(ricorrenzaInModifica.pagaCon, '').voci.filter(v => v.copia).map(v => `${escapeHtml(v.etichetta)} ${escapeHtml(v.mostra)}`).join(' · ')}</p>
        <button type="button" class="text-button" data-action="rimuovi-pagacon" data-id="${escapeHtml(ricorrenzaInModifica.id)}">Rimuovi i dati di pagamento</button></div>` : ''}
      ${ricorrenzaInModifica?.fondo ? `<button type="button" class="text-button" data-action="togli-impegno" data-id="${escapeHtml(ricorrenzaInModifica.id)}">Togli dal piano di accantonamento</button>` : ''}`;
  return `<form id="form-movimento" class="registra foglio-form" novalidate autocomplete="off">
    <div class="foglio-testa"><h2 id="titolo-foglio">${titolo}</h2><button type="button" class="icon-button foglio-chiudi" data-action="chiudi-foglio" aria-label="Chiudi">×</button></div>
    <div class="foglio-corpo">
      ${toggle}
      <label class="campo-importo" for="importo"><span>Importo in €</span>
        <input id="importo" name="importo" inputmode="decimal" enterkeyhint="done" placeholder="0,00" value="${escapeHtml(bozza.importo)}" aria-describedby="errore-movimento" required></label>
      <fieldset class="chips chips-riga"><legend>${fondo ? 'Fondo' : 'Categoria'}</legend>${chips(gruppo, scelta)}</fieldset>
      ${campoData}
      ${altroAperto ? altro : '<button type="button" class="text-button piu-opzioni" data-action="piu-opzioni" aria-expanded="false">Più opzioni: nota, si ripete, piano</button>'}
      <p class="errore" id="errore-movimento" role="alert"></p>
    </div>
    <div class="foglio-piede">${inModifica ? `<button class="button distruttivo" type="button" data-action="elimina" data-id="${escapeHtml(bozza.modificaId)}">Elimina</button>` : ''}${ricorrenzaInModifica ? azioniSerie(ricorrenzaInModifica, oggi) : ''}<button class="button primario" type="submit">${inModifica || inModificaRicorrenza ? 'Salva modifiche' : 'Salva'}</button></div>
  </form>`;
}

// ---- Home -----------------------------------------------------------------
// Dove stanno i soldi accantonati: decide se la banca li mostra nel saldo. Serve solo se ci sono fondi.
function serveSceltaFondi() { return dati.conto !== null && totaleFondi(dati.movimenti) > 0; }
function sceltaFondi() {
  const v = dati.conto?.fondiSulConto;
  return `<fieldset class="chips"><legend>I soldi accantonati nei fondi (${escapeHtml(euro(totaleFondi(dati.movimenti)))}) stanno</legend>
    <button type="button" class="chip" data-action="fondi-sul-conto" data-valore="si" aria-pressed="${v === true}">Sullo stesso conto</button>
    <button type="button" class="chip" data-action="fondi-sul-conto" data-valore="no" aria-pressed="${v === false}">Su un altro conto</button></fieldset>`;
}
function impostaSceltaFondi(valore) {
  // I campi già scritti restano dopo il ridisegno (il saldo solo se l'utente l'ha cambiato).
  const campi = ['#banca', '#soglia', '#saldo'].map(sel => [sel, document.querySelector(sel)]).filter(([, n]) => n && (n.id !== 'saldo' || n.value !== n.dataset.iniziale)).map(([sel, n]) => [sel, n.value]);
  const ripristina = () => { for (const [sel, v] of campi) { const n = document.querySelector(sel); if (n) n.value = v; } };
  const esito = commit(d => impostaFondiSulConto(d, valore, todayIso()));
  if (esito?.then) esito.then(ripristina); else ripristina();
}
function formConto(oggi) {
  const attuale = saldoInBanca(dati), sulConto = dati.conto?.fondiSulConto === true;
  const valore = attuale === null ? '' : importoPerCampo(Math.abs(attuale));
  return `<form id="form-conto" class="form-conto" novalidate autocomplete="off">
    ${serveSceltaFondi() ? sceltaFondi() : ''}
    <div class="riga-campi">
      <label class="campo" for="saldo"><span>${sulConto ? 'Saldo in banca oggi, fondi compresi (€)' : 'Saldo del conto oggi (€)'}</span><input id="saldo" inputmode="decimal" placeholder="es. 1.250,00" value="${escapeHtml(valore)}" data-iniziale="${escapeHtml(valore)}" aria-describedby="errore-conto" required></label>
      <label class="campo" for="soglia"><span>Soglia minima da non superare (€)</span><input id="soglia" inputmode="decimal" placeholder="0" value="${dati.conto?.sogliaCents ? escapeHtml(importoPerCampo(dati.conto.sogliaCents)) : ''}"></label>
    </div>
    <button type="button" class="chip" data-action="saldo-negativo" aria-pressed="${contoNegativo}">Conto in rosso (saldo negativo)</button>
    <input id="saldo-data" type="hidden" value="${escapeHtml(oggi)}">
    <p class="errore" id="errore-conto" role="alert"></p>
    <div class="azioni"><button class="button primario" type="submit">Salva saldo</button>${dati.conto ? '<button class="button" type="button" data-action="annulla-conto">Annulla</button>' : ''}</div>
  </form>`;
}
function salvaConto() {
  const oggi = todayIso();
  let saldo = leggiImportoConSegno(valoreCampo('#saldo'));
  if (saldo === null) { erroreForm('Inserisci il saldo del conto, ad esempio 1.250,00.', '#errore-conto', '#saldo'); return; }
  if (contoNegativo && saldo !== 0) saldo = -Math.abs(saldo);
  const testoSoglia = valoreCampo('#soglia').trim();
  const soglia = testoSoglia === '' || leggiImportoConSegno(testoSoglia) === 0 ? 0 : leggiImporto(testoSoglia);
  if (soglia === null) { erroreForm('Soglia minima non valida: lascia vuoto o inserisci un importo.', '#errore-conto', '#soglia'); return; }
  if (serveSceltaFondi() && dati.conto.fondiSulConto === undefined) { erroreForm('Indica dove stanno i soldi accantonati: sullo stesso conto o su un altro.', '#errore-conto', '#saldo'); return; }
  commit(d => impostaConto(d, { saldoCents: saldo, data: oggi, sogliaCents: soglia, daBanca: true }, oggi), {
    messaggio: `Saldo impostato: ${euro(saldo)} al ${dataBreve(oggi)}.${testoNelSaldo(scadenzeNelSaldo(dati, oggi))}`,
    dopo: () => { modificaConto = false; contoNegativo = false; },
    errore: m => erroreForm(m, '#errore-conto', '#saldo'),
  });
}
// Scadenze di impegni che il nuovo saldo comprende già: diventano pagate usando il fondo.
function testoNelSaldo(elenco) {
  return elenco.length ? ` Già comprese nel saldo e pagate con il fondo: ${elenco.map(s => `${s.titolo} del ${dataBreve(s.chiave)}`).join(', ')}.` : '';
}
function idsNelSaldo(elenco) { return new Set(elenco.flatMap(s => [idNelSaldo(s.serieId, s.chiave), `${idNelSaldo(s.serieId, s.chiave)}:fondo`])); }
function righeScadenze(elenco) {
  return `<ul class="righe">${elenco.map(s => `<li class="riga riga-scadenza${s.scaduta ? ' scaduta' : ''}">
    <span class="riga-data">${escapeHtml(dataBreve(s.data))}</span>
    <span class="riga-testo"><span class="riga-titolo">${escapeHtml(s.titolo)}</span><span class="riga-dettaglio">${s.scaduta ? 'Scaduta · ' : ''}${escapeHtml(s.categoria)}${s.ricorrente ? ' · ricorrente' : ''}</span></span>
    <strong class="importo-${escapeHtml(s.tipo)}">${segnoTipo[s.tipo]}${escapeHtml(euro(s.importoCents))}</strong>
    <span class="riga-azioni">${s.tipo === 'spesa' ? bottonePaga(dati.ricorrenze.find(r => r.id === s.serieId) ?? {}) : ''}<button type="button" class="button piccolo primario" data-action="pagata" data-id="${escapeHtml(s.serieId)}" data-chiave="${escapeHtml(s.chiave)}" aria-label="${s.tipo === 'entrata' ? 'Incassata' : 'Pagata'}: ${escapeHtml(s.titolo)} del ${escapeHtml(dataBreve(s.data))}">${s.tipo === 'entrata' ? 'Incassata' : 'Pagata'}</button><button type="button" class="button piccolo" data-action="salta" data-id="${escapeHtml(s.serieId)}" data-chiave="${escapeHtml(s.chiave)}" aria-label="Salta: ${escapeHtml(s.titolo)} del ${escapeHtml(dataBreve(s.data))}">Salta</button></span>
  </li>`).join('')}</ul>`;
}
// Righe in arrivo in Scadenze: data, nome e importo su una riga; «⋯» apre Pagata, Paga, Salta e Modifica
// (i pagamenti dei prossimi giorni si confermano già dalla Home). La data è senza anno: lo dice il mese.
function righeInArrivo(elenco) {
  return `<ul class="righe righe-prossime">${elenco.map(s => {
    const chiaveRiga = `${s.serieId}|${s.chiave}`, aperta = rigaAperta === chiaveRiga, r = dati.ricorrenze.find(x => x.id === s.serieId) ?? {};
    const etichetta = `${escapeHtml(s.titolo)} del ${escapeHtml(dataBreve(s.data))}`;
    return `<li class="riga riga-prossima${aperta ? ' aperta' : ''}">
    <span class="riga-data data-pillola">${escapeHtml(formatoGiorno.format(utc(s.data)))}</span>
    <span class="riga-testo"><span class="riga-titolo">${escapeHtml(s.titolo)}</span><span class="riga-dettaglio">${escapeHtml(s.categoria)}${s.ricorrente ? ' · ricorrente' : ''}</span></span>
    <strong class="importo-${escapeHtml(s.tipo)}">${segnoTipo[s.tipo]}${escapeHtml(euro(s.importoCents))}</strong>
    <button type="button" class="icon-button altro" data-action="azioni-riga" data-riga="${escapeHtml(chiaveRiga)}" aria-expanded="${aperta}" aria-label="Azioni: ${etichetta}">⋯</button>
    ${aperta ? `<span class="riga-azioni riga-extra"><button type="button" class="button piccolo primario" data-action="pagata" data-id="${escapeHtml(s.serieId)}" data-chiave="${escapeHtml(s.chiave)}" aria-label="${s.tipo === 'entrata' ? 'Incassata' : 'Pagata'}: ${etichetta}">${s.tipo === 'entrata' ? 'Incassata' : 'Pagata'}</button>${s.tipo === 'spesa' ? bottonePaga(r) : ''}<button type="button" class="button piccolo" data-action="salta" data-id="${escapeHtml(s.serieId)}" data-chiave="${escapeHtml(s.chiave)}" aria-label="Salta: ${etichetta}">Salta</button>${r.id ? `<button type="button" class="button piccolo" data-action="modifica-ricorrenza" data-id="${escapeHtml(r.id)}" aria-label="Modifica ${escapeHtml(s.titolo)}">Modifica</button>` : ''}</span>` : ''}
  </li>`;
  }).join('')}</ul>`;
}
// Righe compatte per la Home: data, titolo, importo e un solo pulsante (Pagata/Incassata).
function righeProssime(elenco) {
  return `<ul class="righe righe-prossime">${elenco.map(s => `<li class="riga riga-prossima">
    <span class="riga-data data-pillola">${escapeHtml(dataBreve(s.data))}</span>
    <span class="riga-testo"><span class="riga-titolo">${escapeHtml(s.titolo)}</span><span class="riga-dettaglio">${escapeHtml(s.categoria)}${s.ricorrente ? ' · ricorrente' : ''}</span></span>
    <strong class="importo-${escapeHtml(s.tipo)}">${segnoTipo[s.tipo]}${escapeHtml(euro(s.importoCents))}</strong>
    <button type="button" class="button piccolo" data-action="pagata" data-id="${escapeHtml(s.serieId)}" data-chiave="${escapeHtml(s.chiave)}" aria-label="${s.tipo === 'entrata' ? 'Incassata' : 'Pagata'}: ${escapeHtml(s.titolo)} del ${escapeHtml(dataBreve(s.data))}">${s.tipo === 'entrata' ? 'Incassata' : 'Pagata'}</button>
  </li>`).join('')}</ul>`;
}
const PROSSIME_HOME = 5;
// Riquadro in evidenza in cima a ogni scheda: una cifra chiave, un anello facoltativo e fino a tre cifre di contorno.
function heroScheda({ etichetta, cifra, negativo = false, nota = '', stat = [], anello = null, extra = '' }) {
  return `<section class="card hero hero-scheda" aria-label="${escapeHtml(etichetta)}">
    <div class="hero-testa">
      <div><p class="hero-etichetta">${escapeHtml(etichetta)}</p><p class="hero-cifra${negativo ? ' negativo' : ''}">${escapeHtml(cifra)}</p></div>
      ${anello ? `<div class="anello" style="--p:${anello.p}" role="img" aria-label="${escapeHtml(anello.etichetta)}"><span aria-hidden="true">${anello.p}%<small>${escapeHtml(anello.sotto)}</small></span></div>` : ''}
    </div>
    ${nota ? `<p class="nota-piccola">${nota}</p>` : ''}
    ${stat.length ? `<div class="hero-stat">${stat.map(([etichettaStat, valore, sotto]) => `<div><span>${escapeHtml(etichettaStat)}</span><strong>${escapeHtml(valore)}</strong>${sotto ? `<small>${escapeHtml(sotto)}</small>` : ''}</div>`).join('')}</div>` : ''}
    ${extra}
  </section>`;
}
// Home: un colpo d'occhio. Saldo in evidenza, quanto accantonare, cosa scade, come stanno le spese certe.
// Registrare e modificare restano nelle schede dedicate.
// La Home guarda sempre 3 mesi avanti: il periodo scelto in Scadenze vale solo per quel calendario.
// Riepilogo compatto in cima a Scadenze e Acqua alla gola: tre cifre su una riga, non un riquadro a tutto schermo.
function riepilogo(etichetta, voci) {
  return `<section class="card hero hero-compatta" aria-label="${escapeHtml(etichetta)}"><div class="hero-stat">${voci.map(([e, valore, sotto]) => `<div><span>${escapeHtml(e)}</span><strong>${escapeHtml(valore)}</strong>${sotto ? `<small>${escapeHtml(sotto)}</small>` : ''}</div>`).join('')}</div></section>`;
}
const MESI_HOME = 3;
function vistaHome() {
  const oggi = todayIso(), q = quadro(dati, oggi, MESI_HOME);
  let saldo;
  if (dati.conto && confronto && !modificaConto) {
    saldo = pannelloConfronto(oggi);
  } else if (primoAvvio()) {
    saldo = benvenuto(oggi);
  } else if (!dati.conto || modificaConto) {
    saldo = `<section class="card saldo-card" aria-labelledby="titolo-saldo"><h1 id="titolo-saldo">${dati.conto ? 'Correggi il saldo' : 'Saldo del conto'}</h1>
      <p class="nota-piccola">${dati.conto ? 'Inserisci il saldo che vedi oggi in banca: i movimenti già registrati oggi sono considerati inclusi.' : 'Inserisci una volta il saldo attuale del conto: da qui l’app lo aggiorna con entrate, uscite e accantonamenti.'}</p>${formConto(oggi)}</section>`;
  } else {
    saldo = null; // il riquadro principale usa anche il piano: si costruisce sotto
  }
  const p = dati.conto && !modificaConto && !confronto ? pianoAccantonamenti(dati, oggi) : null;
  if (saldo === null) saldo = heroSaldo(oggi, q, p);
  return `${saldo}
  ${rigaBackup(oggi)}
  ${p ? cardAccantonaHome(oggi, p) : ''}
  ${primoAvvio() ? '' : cardProssimiPagamenti(q)}
  ${p ? cardSpeseCerte(p) : ''}`;
}
// I due dati chiave in cima alla Home, visibili appena si apre l'app: quanto mettere da parte
// questo mese e la prossima spesa da pagare (prima quelle scadute da confermare).
function quandoScade(oggi, data) {
  const g = giorniTra(oggi, data);
  return g < 0 ? (g === -1 ? 'scaduta ieri' : `scaduta da ${-g} giorni`) : g === 0 ? 'oggi' : g === 1 ? 'domani' : `fra ${g} giorni`;
}
function datiChiave(oggi, q, p) {
  const attivi = p ? p.impegni.filter(v => v.stato !== 'concluso') : [];
  let risparmio;
  if (!p || (!attivi.length && !p.imprevisti)) {
    risparmio = `<button type="button" class="chiave" data-action="nuova-spesa-futura"><span class="chiave-etichetta">Da mettere da parte</span><strong class="chiave-cifra">—</strong><small>Programma le spese certe ›</small></button>`;
  } else if (p.soloSpese) {
    risparmio = `<button type="button" class="chiave" data-action="sezione" data-vista="acqua" data-sezione="titolo-versare"><span class="chiave-etichetta">Da mettere da parte</span><strong class="chiave-cifra">0,00 €</strong><small>questo mese solo spese fisse ›</small></button>`;
  } else if (p.daVersareCents > 0) {
    risparmio = `<button type="button" class="chiave chiave-attenzione" data-action="sezione" data-vista="acqua" data-sezione="titolo-versare"><span class="chiave-etichetta">Da mettere da parte questo mese</span><strong class="chiave-cifra">${escapeHtml(euro(p.daVersareCents))}</strong><small>${p.versatoMeseCents > 0 ? `già messi ${escapeHtml(euro(p.versatoMeseCents))} ›` : 'vedi dove ›'}</small></button>`;
  } else {
    risparmio = `<button type="button" class="chiave chiave-ok" data-action="sezione" data-vista="acqua" data-sezione="titolo-versare"><span class="chiave-etichetta">Da mettere da parte questo mese</span><strong class="chiave-cifra">✓ Fatto</strong><small>messi ${escapeHtml(euro(p.versatoMeseCents))} ›</small></button>`;
  }
  const spese = q.scadenze.filter(s => s.tipo === 'spesa');
  const prossima = spese.find(s => s.scaduta) ?? spese[0];
  const scadenza = prossima
    ? `<button type="button" class="chiave${prossima.scaduta ? ' chiave-attenzione' : ''}" data-action="vista" data-vista="scadenze"><span class="chiave-etichetta">${prossima.scaduta ? 'Da confermare' : 'Prossima scadenza'}</span><strong class="chiave-cifra">${escapeHtml(euro(prossima.importoCents))}</strong><small>${escapeHtml(prossima.titolo)} · ${escapeHtml(quandoScade(oggi, prossima.data))} ›</small></button>`
    : `<button type="button" class="chiave" data-action="vista" data-vista="scadenze"><span class="chiave-etichetta">Prossima scadenza</span><strong class="chiave-cifra">—</strong><small>nessuna fino al ${escapeHtml(dataBreve(q.fine))} ›</small></button>`;
  return `<div class="dati-chiave">${risparmio}${scadenza}</div>`;
}
function heroSaldo(oggi, q, p) {
  const fine = escapeHtml(dataBreve(q.fine));
  const avviso = q.sottoSogliaData ? `<p class="avviso-riga" role="note"><strong>! Attenzione:</strong> il saldo previsto scende sotto la soglia di ${escapeHtml(euro(q.sogliaCents))} il ${escapeHtml(dataBreve(q.sottoSogliaData))}.</p>` : '';
  const rapida = (azione, icon, testo, extra = '') => `<button type="button" class="rapida" data-action="${azione}"${extra}><span class="rapida-cerchio">${icona(icon)}</span><span>${testo}</span></button>`;
  return `<section class="card hero saldo-hero" aria-labelledby="titolo-saldo">
    <h1 id="titolo-saldo" class="hero-etichetta">Saldo disponibile</h1>
    <p class="saldo-grande hero-cifra${q.saldoCents < 0 ? ' negativo' : ''}">${escapeHtml(euro(q.saldoCents))}</p>
    ${datiChiave(oggi, q, p)}
    ${avviso}
    ${giorniTra(dati.conto.verificato, oggi) > GIORNI_PROMEMORIA_BANCA ? rigaControlloBanca(oggi) : ''}
    <nav class="azioni-rapide" aria-label="Azioni rapide">
      ${rapida('registra-tipo', 'uscita', 'Spesa', ' data-tipo="spesa"')}
      ${rapida('registra-tipo', 'entrata', 'Entrata', ' data-tipo="entrata"')}
      ${rapida('accantona', 'accantona', 'Accantona')}
      ${rapida('confronta-banca', 'banca', 'Banca')}
    </nav>
    <details class="dettagli-saldo" id="dettagli-saldo"${dettagliSaldoAperti ? ' open' : ''}><summary>Dettagli del saldo</summary>
    <p class="nota-piccola">Dal saldo del ${escapeHtml(dataBreve(dati.conto.data))} più i movimenti registrati.</p>
    ${giorniTra(dati.conto.verificato, oggi) > GIORNI_PROMEMORIA_BANCA ? '' : rigaControlloBanca(oggi)}
    <div class="hero-stat">
      <div><span>${dati.ricorrenze.some(r => r.fondo) ? 'Puoi accantonare ancora (oltre al piano)' : 'Puoi accantonare'}</span><strong>${escapeHtml(euro(q.accantonabileCents))}</strong><small>senza scendere sotto ${escapeHtml(euro(q.sogliaCents))} fino al ${fine}</small></div>
      <div><span>Saldo previsto al ${fine}</span><strong>${escapeHtml(euro(q.saldoFineCents))}</strong><small>punto più basso ${escapeHtml(euro(q.minimoCents))} il ${escapeHtml(dataBreve(q.minimoData))}</small></div>
      <div><span>Accantonato nei fondi</span><strong>${escapeHtml(euro(q.accantonatoCents))}</strong><small>${q.fondi.length ? q.fondi.map(f => `${escapeHtml(f.nome)} ${escapeHtml(euro(f.cents))}`).join(' · ') : 'nessun fondo'}</small></div>
    </div>
    </details>
  </section>`;
}
// Prossimi pagamenti: prima quelli da confermare, poi i primi in arrivo. L'elenco completo è in Scadenze.
function cardProssimiPagamenti(q) {
  const scadute = q.scadenze.filter(s => s.scaduta), future = q.scadenze.filter(s => !s.scaduta);
  const tutte = future.length > PROSSIME_HOME ? `Tutte le scadenze (${future.length})` : 'Tutte le scadenze';
  return `<section class="card" aria-labelledby="titolo-scadenze">
    <h2 id="titolo-scadenze">Prossimi pagamenti</h2>
    ${scadute.length ? `<h3 class="titolo-scadute">Da confermare (${scadute.length})</h3>${righeScadenze(scadute)}${future.length ? '<h3>In arrivo</h3>' : ''}` : ''}
    ${future.length ? righeProssime(future.slice(0, PROSSIME_HOME)) : scadute.length ? '' : statoVuoto(`Nessuna scadenza fino al ${dataBreve(q.fine)}.`)}
    <div class="azioni"><button class="button" type="button" data-action="vista" data-vista="scadenze">${tutte}</button></div>
  </section>`;
}
// ---- Primo avvio e dati di esempio --------------------------------------
function primoAvvio() {
  return !dati.conto && !dati.movimenti.length && !dati.ricorrenze.length && dati.archivioV3 === null && !modificaConto;
}
function benvenuto(oggi) {
  return `<section class="card benvenuto" aria-labelledby="titolo-benvenuto">
    <h1 id="titolo-benvenuto">Benvenuto in Scadenzario</h1>
    <p>Il saldo vero del conto, le scadenze in arrivo e un piano per non farti sorprendere dalle spese grosse. Tutto resta su questo dispositivo, anche offline.</p>
    <ol class="passi">
      <li><strong>Inserisci il saldo del conto</strong> che vedi oggi in banca.</li>
      <li><strong>Aggiungi scadenze e abbonamenti</strong>: affitto, bollette, stipendio.</li>
      <li><strong>Pianifica le spese grosse</strong> in «Acqua alla gola»: assicurazione, tasse, bollo.</li>
    </ol>
    <h2 class="etichetta">1. Saldo del conto</h2>
    ${formConto(oggi)}
    <div class="azioni secondarie">
      <button class="button" type="button" data-action="carica-esempio">Prova con dati di esempio</button>
      <button class="button" type="button" data-action="scegli-backup">Ripristina un backup</button>
    </div>
  </section>`;
}
function caricaEsempio() {
  if (!primoAvvio()) { showToast('I dati di esempio si caricano solo quando l’app è vuota.', true); return; }
  commit(() => datiEsempio(todayIso()), { messaggio: 'Dati di esempio caricati: esplora le schede. Quando vuoi, inizia con i tuoi dati.' });
}
function esciEsempio() {
  conferma({ titolo: 'Iniziare con i tuoi dati?', testo: 'I dati di esempio, e quello che hai aggiunto provando, vengono cancellati.', scelte: [{ etichetta: 'Cancella e inizia', valore: true }], distruttivo: true },
    () => commit(() => datiVuoti(), { messaggio: 'Pronto: inserisci il saldo del tuo conto per iniziare.', dopo: () => { resetBozza({ tieniTipo: false }); annullaUltima = null; vista = 'home'; } }));
}
// Promemoria backup in Home: compare solo se ci sono modifiche non salvate in un backup da un po'.
function rigaBackup(oggi) {
  if (dati.esempio) return '';
  const p = promemoriaBackup(archivio.ultimoBackup(), archivio.revisione, oggi);
  if (!p) return '';
  const testo = p.mai ? 'Non hai ancora un backup dei tuoi dati.' : `Ultimo backup ${p.giorni} giorni fa, e da allora hai fatto modifiche.`;
  return `<p class="avviso-riga promemoria-backup" role="note"><strong>Backup:</strong> ${testo} I dati stanno solo ${doveStannoIDati()}. <button class="text-button" type="button" data-action="esporta">Esporta ora</button></p>`;
}
function testoUltimoBackup() {
  const u = archivio.ultimoBackup();
  if (!u) return 'Nessun backup esportato da questo browser.';
  const n = giorniTra(u.data, todayIso());
  return `Ultimo backup: ${dataBreve(u.data)} (${n === 0 ? 'oggi' : n === 1 ? 'ieri' : `${n} giorni fa`})${archivio.revisione > u.revisione ? ', con modifiche successive' : ', nessuna modifica dopo'}.`;
}
function rigaControlloBanca(oggi) {
  const giorni = giorniTra(dati.conto.verificato, oggi);
  const quando = giorni === 0 ? 'oggi' : giorni === 1 ? 'ieri' : `${giorni} giorni fa`;
  if (giorni > GIORNI_PROMEMORIA_BANCA) return `<p class="avviso-riga" role="note"><strong>Controllo consigliato:</strong> l’ultimo confronto con la banca è di ${escapeHtml(quando)}. <button class="text-button" type="button" data-action="confronta-banca">Confronta ora</button></p>`;
  return `<p class="nota-piccola">Ultimo controllo con la banca: ${escapeHtml(quando)}.</p>`;
}
function pannelloConfronto(oggi) {
  if (confronto.fase === 'inserisci') {
    return `<section class="card saldo-card" aria-labelledby="titolo-saldo"><h1 id="titolo-saldo">Confronta con la banca</h1>
      <p class="nota-piccola">Apri l’app della banca e copia il <strong>saldo disponibile</strong> (non quello contabile). L’app ti dirà se coincide.${dati.conto.fondiSulConto && serveSceltaFondi() ? ` Al saldo dell’app si aggiungono i ${escapeHtml(euro(totaleFondi(dati.movimenti)))} accantonati, perché stanno sullo stesso conto.` : ''}</p>
      <form id="form-banca" class="form-conto" novalidate autocomplete="off">
        ${serveSceltaFondi() ? sceltaFondi() : ''}
        <label class="campo" for="banca"><span>Saldo disponibile in banca oggi (€)</span><input id="banca" inputmode="decimal" placeholder="es. 1.250,00" aria-describedby="errore-banca" required></label>
        <button type="button" class="chip" data-action="saldo-negativo" aria-pressed="${contoNegativo}">Conto in rosso (saldo negativo)</button>
        <p class="errore" id="errore-banca" role="alert"></p>
        <div class="azioni"><button class="button primario" type="submit">Confronta</button><button class="button" type="button" data-action="annulla-confronto">Annulla</button></div>
      </form></section>`;
  }
  const c = confrontaConBanca(dati, confronto.bancaCents, oggi);
  const intestazione = `<div class="cifre"><div><span>Saldo nell’app</span><strong>${escapeHtml(euro(c.appCents))}</strong>${c.fondiSulConto && c.fondiCents > 0 ? `<small>compresi ${escapeHtml(euro(c.fondiCents))} nei fondi</small>` : ''}</div><div><span>Saldo in banca</span><strong>${escapeHtml(euro(c.bancaCents))}</strong></div><div><span>Differenza</span><strong class="${c.differenzaCents < 0 ? 'negativo' : c.differenzaCents > 0 ? 'importo-entrata' : ''}">${c.differenzaCents > 0 ? '+' : ''}${escapeHtml(euro(c.differenzaCents))}</strong></div></div>`;
  if (c.differenzaCents === 0) {
    return `<section class="card saldo-card" aria-labelledby="titolo-saldo"><h1 id="titolo-saldo">Il saldo coincide con la banca</h1>${intestazione}
      ${notaNelSaldo(c.nelSaldo)}<div class="azioni"><button class="button primario" type="button" data-action="allinea" data-modo="conferma">Fatto</button></div></section>`;
  }
  const verso = c.differenzaCents < 0 ? `In banca ci sono ${euro(-c.differenzaCents)} in meno: di solito sono spese non registrate.` : `In banca ci sono ${euro(c.differenzaCents)} in più: di solito è un’entrata non registrata.`;
  return `<section class="card saldo-card" aria-labelledby="titolo-saldo"><h1 id="titolo-saldo">Il saldo non coincide</h1>${intestazione}
    <p>${escapeHtml(verso)}</p>
    ${notaNelSaldo(c.nelSaldo)}
    ${c.daConfermare.length ? `<h3 class="titolo-scadute">Prima controlla: scadenze non ancora confermate (${c.daConfermare.length})</h3>${righeScadenze(c.daConfermare)}` : ''}
    <p class="nota-piccola">Se manca un movimento che ricordi, registralo da Registra e torna qui: la differenza si aggiorna.</p>
    <div class="azioni">
      <button class="button primario" type="button" data-action="allinea" data-modo="differenza">Registra la differenza come «Non registrato»</button>
      <button class="button" type="button" data-action="allinea" data-modo="saldo">Imposta come nuovo saldo</button>
      <button class="button" type="button" data-action="annulla-confronto">Annulla</button>
    </div>
    <p class="nota-piccola">«Non registrato» resta nel Report tra le spese (o le entrate), così vedi quanto ti sfugge ogni mese. «Nuovo saldo» riparte da oggi senza aggiungere movimenti.</p>
  </section>`;
}
function notaNelSaldo(elenco) {
  return elenco.length ? `<p class="nota-piccola">Già comprese nel saldo, quindi pagate con il loro fondo: ${elenco.map(s => `${escapeHtml(s.titolo)} del ${escapeHtml(dataBreve(s.chiave))}`).join(', ')}.</p>` : '';
}
function salvaBanca() {
  let cents = leggiImportoConSegno(valoreCampo('#banca'));
  if (cents === null) { erroreForm('Inserisci il saldo che vedi in banca, ad esempio 1.250,00.', '#errore-banca', '#banca'); return; }
  if (serveSceltaFondi() && dati.conto.fondiSulConto === undefined) { erroreForm('Indica dove stanno i soldi accantonati: sullo stesso conto o su un altro.', '#errore-banca', '#banca'); return; }
  if (contoNegativo && cents !== 0) cents = -Math.abs(cents);
  confronto = { bancaCents: cents };
  contoNegativo = false;
  render();
}
function allinea(modo) {
  if (typeof confronto?.bancaCents !== 'number') return;
  const oggi = todayIso(), banca = confronto.bancaCents, id = nuovoId();
  const contoPrima = JSON.parse(JSON.stringify(dati.conto));
  // Annulla: ripristina solo il conto e toglie il movimento di differenza e le scadenze chiuse perché comprese nel saldo.
  const chiuse = idsNelSaldo(scadenzeNelSaldo(dati, modo === 'saldo' ? oggi : dati.conto.data));
  const annulla = d => ({ ...d, conto: contoPrima, movimenti: d.movimenti.filter(m => m.id !== id && !chiuse.has(m.id)) });
  const messaggi = { conferma: 'Saldo verificato con la banca.', differenza: 'Differenza registrata: il saldo ora coincide con la banca.', saldo: `Nuovo saldo: ${euro(banca)} al ${dataBreve(oggi)}.` };
  const fatto = () => { confronto = null; };
  if (modo === 'conferma') commit(d => allineaConBanca(d, banca, 'conferma', oggi), { messaggio: messaggi.conferma, dopo: fatto });
  else if (modo === 'differenza' || modo === 'saldo') commitAnnullabile(d => allineaConBanca(d, banca, modo, oggi, id), annulla, messaggi[modo], fatto);
}
function pagata(serieId, chiave) {
  const oggi = todayIso(), id = nuovoId();
  const r = dati.ricorrenze.find(x => x.id === serieId);
  if (!r) return;
  const pagamento = pagamentoDaScadenza(dati, serieId, chiave, oggi, id);
  // Anteprima pura (nessun salvataggio) per dire subito quanto esce dal fondo e quanto dal saldo.
  let dalFondo = 0;
  try { dalFondo = pagaScadenza(dati, serieId, chiave, oggi, id).movimenti.find(m => m.id === `${id}:fondo`)?.importoCents ?? 0; } catch { /* l'errore lo mostra commit */ }
  commitAnnullabile(d => pagaScadenza(d, serieId, chiave, oggi, id), d => eliminaMovimento(d, id, todayIso()),
  r.fondo
    ? `Pagata: ${r.titolo} ${euro(pagamento.importoCents)} · dal fondo ${euro(dalFondo)}, dal saldo ${euro(pagamento.importoCents - dalFondo)}.`
    : `${r.tipo === 'entrata' ? 'Incassata' : 'Pagata'}: ${r.titolo} ${euro(pagamento.importoCents)} il ${dataBreve(pagamento.data)}. Importo o data diversi? Tocca il movimento per correggerlo.`);
}

// ---- Acqua alla gola --------------------------------------------------------
// Home, «Questo mese»: quanto accantonare, a che punto sei e se le entrate bastano.
function cardAccantonaHome(oggi, p) {
  const attivi = p.impegni.filter(v => v.stato !== 'concluso');
  if (!attivi.length && !p.imprevisti) {
    return `<section class="card accantona-home" aria-labelledby="titolo-accantona">
      <h2 id="titolo-accantona">Programma le spese certe</h2>
      <p>Assicurazione, tasse, bollo, manutenzioni: inseriscile una volta e l’app ti dice quanto mettere da parte ogni mese per avere i soldi pronti.${p.candidati.length ? ` Hai già ${p.candidati.length} ${p.candidati.length === 1 ? 'scadenza grossa da preparare' : 'scadenze grosse da preparare'}.` : ''}</p>
      <div class="azioni"><button class="button primario" type="button" data-action="nuova-spesa-futura">+ Spesa futura</button><button class="button" type="button" data-action="apri-qr">${icona('qr')}<span>Da QR code</span></button></div>
    </section>`;
  }
  const ritardo = attivi.reduce((t, v) => t + (v.ritardoCents ?? 0), 0);
  const titolo = p.soloSpese ? 'Questo mese: solo spese fisse' : p.daVersareCents > 0 ? (p.stipendio?.arrivato ? `Incasso «${p.stipendio.titolo}» arrivato: da accantonare` : 'Da accantonare questo mese') : 'Accantonamento del mese fatto';
  // Promemoria: le quote si versano dopo l'incasso dello stipendio (entrata mensile più grande).
  const attesa = p.stipendio && !p.stipendio.arrivato && p.daVersareCents > 0 && !p.soloSpese ? ` Incasso «${p.stipendio.titolo}» previsto il ${dataBreve(p.stipendio.data)}: accantona dopo l’incasso.` : '';
  const cifra = p.soloSpese ? p.versatoMeseCents : p.daVersareCents > 0 ? p.daVersareCents : p.versatoMeseCents;
  // Anello: quota del mese già messa da parte (testo equivalente nell'etichetta accessibile).
  const fatto = p.quotaMeseCents > 0 ? Math.min(100, Math.round(p.versatoMeseCents / p.quotaMeseCents * 100)) : 100;
  return `<section class="card mese-home accantona-home" aria-labelledby="titolo-accantona">
    <div class="hero-testa">
      <div>
        <h2 id="titolo-accantona" class="hero-etichetta">${escapeHtml(titolo)}</h2>
        <p class="hero-cifra">${escapeHtml(euro(cifra))}</p>
      </div>
      <div class="anello" style="--p:${fatto}" role="img" aria-label="Quota del mese messa da parte al ${fatto}%"><span aria-hidden="true">${fatto}%<small>del mese</small></span></div>
    </div>
    <p class="nota-piccola">${p.quoteCostanti ? 'Cifra costante del mese' : 'Quota del mese'} ${escapeHtml(euro(p.quotaMeseCents))}, già messi da parte ${escapeHtml(euro(p.versatoMeseCents))}.${escapeHtml(attesa)} Le spese di tutti i giorni non cambiano questa cifra.</p>
    ${verdettoHome(oggi)}
    ${ritardo > 0 ? `<p class="avviso-riga" role="note"><strong>In ritardo di ${escapeHtml(euro(ritardo))}</strong> rispetto a quote costanti: le prossime quote sono un po’ più alte per recuperare.</p>` : ''}
    <div class="azioni">${p.daVersareCents > 0 && !p.soloSpese ? `<button class="button primario" type="button" data-action="accantona-piano">Accantona ${escapeHtml(euro(p.daVersareCents))} ora</button>` : ''}<button class="button" type="button" data-action="vista" data-vista="acqua">Piano completo</button></div>
  </section>`;
}
// Verdetto in una riga: le entrate del mese bastano per spese fisse e quote? Testo + simbolo.
function verdettoHome(oggi) {
  const fa = fabbisognoMese(dati, oggi).fattibilita;
  if (fa.stato === 'senza-entrate') return '';
  if (fa.stato === 'fattibile') return `<p><span class="badge badge-ok">✓ Le entrate del mese bastano · restano ${escapeHtml(euro(fa.scartoCents))}</span></p>`;
  return `<p><span class="badge badge-ritardo">! ${fa.stato === 'solo-spese' ? 'Le entrate coprono solo le spese fisse' : 'Entrate del mese non sufficienti'} · mancano ${escapeHtml(euro(-fa.scartoCents))}</span></p>`;
}
// Home, spese certe: copertura delle prossime tre e del fondo imprevisti.
function cardSpeseCerte(p) {
  const attivi = p.impegni.filter(v => v.stato !== 'concluso');
  if (!attivi.length && !p.imprevisti) return '';
  const prossimi = attivi.slice(0, 3).map(v => `<li>
      <div class="barra-testa"><span>${escapeHtml(v.ricorrenza.titolo)} <span class="riga-dettaglio">${escapeHtml(dataBreve(v.prossima))}</span></span><span class="barra-valore">${escapeHtml(euro(v.fondoCents))} / ${escapeHtml(euro(v.importoCents))}</span></div>
      <div class="barra-traccia" role="img" aria-label="Coperto al ${v.coperturaPercento}%"><div class="barra barra-fondo" style="width:${Math.max(v.coperturaPercento ? 1 : 0, v.coperturaPercento)}%"></div></div>
      <p class="riga-dettaglio">${statoCopertura(v)}</p></li>`).join('');
  return `<section class="card" aria-labelledby="titolo-spese-certe">
    ${attivi.length ? `<h2 id="titolo-spese-certe">Prossime spese certe</h2><ul class="barre">${prossimi}</ul>` : '<h2 id="titolo-spese-certe">Fondo imprevisti</h2>'}
    ${p.imprevisti ? `<p class="riga-dettaglio">Fondo imprevisti ${escapeHtml(euro(p.imprevisti.fondoCents))} su ${escapeHtml(euro(p.imprevisti.obiettivoCents))} (${p.imprevisti.coperturaPercento}%).</p>` : ''}
    <div class="azioni"><button class="button" type="button" data-action="vista" data-vista="acqua">Apri «Acqua alla gola»</button></div>
  </section>`;
}
// Stato leggibile di un impegno: coperto, in ritardo, in linea. Testo + simbolo, mai solo colore.
function statoCopertura(v) {
  const badge = (classe, testo) => `<span class="badge badge-${classe}">${testo}</span>`;
  if (v.stato === 'coperto') return badge('ok', '✓ Coperta: i soldi sono pronti.');
  if (v.ritardoCents > 0) return badge('ritardo', `! In ritardo di ${escapeHtml(euro(v.ritardoCents))} · coperta al ${v.coperturaPercento}%`);
  if (v.ritardoCents === 0) return badge('linea', `In linea · coperta al ${v.coperturaPercento}% · quota ${escapeHtml(euro(v.quotaCents))} al mese`);
  if (dati.quoteCostanti) return badge('linea', `Coperta al ${v.coperturaPercento}% · ${v.quotaCents ? `questo mese ${escapeHtml(euro(v.quotaCents))}` : 'prima le scadenze più vicine'}`);
  return badge('linea', `Coperta al ${v.coperturaPercento}% · quota ${escapeHtml(euro(v.quotaCents))} al mese`);
}
const STATI_IMPEGNO = { rimandato: 'Rimandato questo mese', coperto: 'Coperto', urgente: 'Urgente', 'in-linea': 'In linea questo mese', 'da-versare': 'Da versare questo mese', concluso: 'Concluso' };
// Dati di versioni precedenti: scadenze comprese nel saldo senza usare il fondo.
function giaNelSaldo(p) {
  if (!p.nelSaldo.length) return '';
  return `<section class="card" aria-labelledby="titolo-nel-saldo"><h2 id="titolo-nel-saldo">Già pagate secondo il saldo</h2>
    <p class="avviso-riga" role="note">Queste scadenze cadono entro il saldo del ${escapeHtml(dataBreve(dati.conto.data))}, che le comprende già, ma il loro fondo non è stato usato: il ciclo successivo risulterebbe coperto senza esserlo.</p>
    <ul class="righe">${p.nelSaldo.map(s => `<li class="riga"><span class="riga-data">${escapeHtml(dataBreve(s.chiave))}</span><span class="riga-testo"><span class="riga-titolo">${escapeHtml(s.titolo)}</span></span><strong class="importo-spesa">${escapeHtml(euro(s.importoCents))}</strong></li>`).join('')}</ul>
    <div class="azioni"><button class="button primario" type="button" data-action="chiudi-nel-saldo">Segna pagate con il fondo</button></div></section>`;
}
// Come calcolare le quote: per scadenza (ogni impegno la sua) o una cifra costante per tutti.
function sceltaQuote(p) {
  return piega('piega-quote', `Come mettere da parte: ${p.quoteCostanti ? 'cifra costante' : 'per scadenza'}`, `
    <fieldset class="chips"><legend class="visually-hidden">Modo delle quote</legend>
      <button type="button" class="chip" data-action="quote-costanti" data-valore="no" aria-pressed="${!p.quoteCostanti}">Per scadenza</button>
      <button type="button" class="chip" data-action="quote-costanti" data-valore="si" aria-pressed="${p.quoteCostanti}">Cifra costante</button></fieldset>
    <p class="nota-piccola">${p.quoteCostanti
      ? `Una sola cifra al mese per tutti gli impegni, la più bassa che li copre tutti in tempo: questo mese ${escapeHtml(euro(p.cifraMeseCents))}, il prossimo ${escapeHtml(euro(p.cifraProssimaCents))}. Va prima alla scadenza più vicina. Comoda per un bonifico automatico.`
      : 'Ogni impegno ha la sua quota fino alla scadenza: il totale cambia da un mese all’altro. Con «Cifra costante» versi sempre circa la stessa cifra.'}</p>`, 'titolo-modo-quote');
}
function confermaGiaNelSaldo() {
  const oggi = todayIso(), ids = idsNelSaldo(scadenzeNelSaldo(dati, dati.conto.data));
  commitAnnullabile(d => chiudiScadenzeNelSaldo(d, oggi),
    d => ({ ...d, movimenti: d.movimenti.filter(m => !ids.has(m.id)), conto: { ...d.conto, inclusi: d.conto.inclusi.filter(x => !ids.has(x)) } }),
    'Scadenze segnate pagate: il fondo è stato usato.');
}
function vistaAcqua() {
  const oggi = todayIso(), p = pianoAccantonamenti(dati, oggi), meseOggi = meseDi(oggi);
  const attivi = p.impegni.filter(v => v.stato !== 'concluso');
  const fra = chiave => { const n = mesiTra(meseOggi, meseDi(chiave)); return chiave < oggi ? 'scaduta' : n <= 0 ? 'questo mese' : n === 1 ? 'il mese prossimo' : `fra ${n} mesi`; };
  const mese = cardVersamento(oggi, p);
  const righeImpegni = attivi.map(v => {
    const r = v.ricorrenza, percento = Math.min(100, Math.round(v.fondoCents / v.importoCents * 100));
    return `<li class="impegno impegno-${escapeHtml(v.stato)}">
      <button type="button" class="impegno-testa" data-action="modifica-ricorrenza" data-id="${escapeHtml(r.id)}" aria-label="Modifica ${escapeHtml(r.titolo)}"><span class="riga-titolo">${escapeHtml(r.titolo)}</span><strong>${escapeHtml(euro(v.importoCents))}</strong><span class="riga-freccia" aria-hidden="true">›</span></button>
      <p class="riga-dettaglio">${escapeHtml(dataBreve(v.prossima))} · ${escapeHtml(fra(v.prossima))} · ${escapeHtml(etichettaCadenza(r.ogniMesi))} · <span class="stato">${escapeHtml(STATI_IMPEGNO[v.stato])}</span></p>
      <div class="barra-traccia" role="img" aria-label="Nel fondo ${escapeHtml(euro(v.fondoCents))} su ${escapeHtml(euro(v.importoCents))}"><div class="barra barra-fondo" style="width:${Math.max(percento ? 1 : 0, percento)}%"></div></div>
      <p class="riga-dettaglio">Nel fondo ${escapeHtml(euro(v.fondoCents))} su ${escapeHtml(euro(v.importoCents))} · ${statoCopertura(v)}</p>
      ${v.daVersareCents > 0 || r.pagaCon ? `<div class="riga-azioni">${v.daVersareCents > 0 ? `<button type="button" class="button piccolo primario" data-action="accantona-impegno" data-id="${escapeHtml(r.id)}">Accantona ${escapeHtml(euro(v.daVersareCents))}</button>` : ''}${bottonePaga(r)}</div>` : ''}
    </li>`;
  }).join('');
  const pesanti = p.mesiPesanti.filter(m => m.cents > 0);
  const massimo = Math.max(1, ...pesanti.map(m => m.cents));
  const mesiPesanti = pesanti.length ? piega('piega-pesanti', 'Mesi pesanti, prossimi 12 mesi', `
      <ul class="barre">${pesanti.map(m => `<li><div class="barra-testa"><span>${escapeHtml(nomeMese(m.mese))}</span><span class="barra-valore">${escapeHtml(euro(m.cents))}</span></div>
        <div class="barra-traccia" aria-hidden="true"><div class="barra" style="width:${Math.max(1, m.cents / massimo * 100).toFixed(1)}%"></div></div>
        <p class="riga-dettaglio">${m.voci.map(escapeHtml).join(' · ')}</p></li>`).join('')}</ul>
      <p class="nota-piccola">Con il piano, questi mesi non pesano sul saldo: li paghi con i fondi.</p>`, 'titolo-pesanti') : '';
  // Da preparare: scadenze grosse o rare non nel piano, e spese che dai movimenti sembrano ripetersi.
  const suggerite = speseRicorrentiNonPianificate(dati, oggi);
  const righeSuggerite = suggerite.map(v => `<li class="riga riga-ricorrenza"><span class="riga-testo"><span class="riga-titolo">${escapeHtml(v.titolo)}</span><span class="riga-dettaglio">Dai tuoi movimenti: ${escapeHtml(etichettaCadenza(v.ogniMesi).toLowerCase())}, l’ultima il ${escapeHtml(dataBreve(v.ultima))} · prossima verso il ${escapeHtml(dataBreve(v.prossima))}</span></span><strong class="importo-spesa">${escapeHtml(euro(v.importoCents))}</strong><span class="riga-azioni"><button type="button" class="button piccolo primario" data-action="pianifica-suggerita" data-chiave="${escapeHtml(v.chiave)}">Metti nel piano</button><button type="button" class="button piccolo" data-action="ignora-suggerita" data-chiave="${escapeHtml(v.chiave)}">Non si ripete</button></span></li>`).join('');
  const candidati = p.candidati.length || suggerite.length ? `<section class="card" aria-labelledby="titolo-candidati"><h2 id="titolo-candidati">Da preparare</h2>
      <p class="nota-piccola">Queste scadenze sono grosse o rare: mettile nel piano per non farti trovare scoperto.</p>
      <ul class="righe">${righeSuggerite}${p.candidati.map(r => `<li class="riga riga-ricorrenza"><span class="riga-testo"><span class="riga-titolo">${escapeHtml(r.titolo)}</span><span class="riga-dettaglio">${escapeHtml(etichettaCadenza(r.ogniMesi))} · prossima ${escapeHtml(dataBreve(prossimaData(dati, r, oggi)))}</span></span><strong class="importo-spesa">${escapeHtml(euro(r.importoCents))}</strong><span class="riga-azioni"><button type="button" class="button piccolo primario" data-action="prepara-impegno" data-id="${escapeHtml(r.id)}">Metti nel piano</button></span></li>`).join('')}</ul></section>` : '';
  const totale = attivi.reduce((t, v) => t + v.importoCents, 0), pronti = attivi.reduce((t, v) => t + Math.min(v.fondoCents, v.importoCents), 0);
  const copertura = totale ? Math.min(100, Math.floor(pronti / totale * 100)) : 0;
  const spiegazione = 'Le spese grosse che sai che arriveranno. Metti da parte un po’ ogni mese: quando arrivano le paghi dal fondo e il saldo non ne risente.';
  const nuovo = `<div class="azioni"><button class="button primario" type="button" data-action="nuova-spesa-futura">+ Nuova spesa futura</button><button class="button" type="button" data-action="apri-qr">${icona('qr')}<span>Da QR code</span></button></div>`;
  // Sul telefono la pagina risponde subito a «quanto metto da parte questo mese?»: riepilogo in una riga,
  // poi il mese e gli impegni; le spiegazioni e le scelte di fondo sono chiuse in fondo.
  return `<h1 class="titolo-pagina">Acqua alla gola</h1>
  ${attivi.length ? riepilogo('Spese certe', [
    ['Pronti nei fondi', euro(pronti), `coperto il ${copertura}%`],
    ['Ancora da coprire', euro(totale - pronti), `su ${euro(totale)}`],
    ['Impegni attivi', String(attivi.length), attivi[0] ? `prossimo: ${attivi[0].ricorrenza.titolo} ${dataBreve(attivi[0].prossima)}` : ''],
  ]) : `<p class="nota-piccola">${escapeHtml(spiegazione)}</p>`}
  ${giaNelSaldo(p)}
  ${mese}
  ${avanzi(p)}
  ${attivi.length ? `<section class="card" aria-labelledby="titolo-impegni"><h2 id="titolo-impegni">I tuoi impegni (${attivi.length})</h2><ul class="impegni">${righeImpegni}</ul>${nuovo}</section>` : `<section class="card"><p class="vuoto">Nessun impegno ancora. Aggiungi le spese grosse dell’anno: assicurazioni, tasse, bollo, manutenzioni, regali di Natale.</p>${nuovo}</section>`}
  ${cardImprevisti(p, oggi)}
  ${candidati}
  ${attivi.length > 1 ? sceltaQuote(p) : ''}
  ${mesiPesanti}
  ${tabellaStorico(oggi)}
  ${attivi.length ? piega('piega-come', 'Come funziona', `<p>${escapeHtml(spiegazione)}</p><p class="nota-piccola">Quando una spesa arriva, «Pagata» la prende prima dal suo fondo e solo il resto dal saldo.</p>`) : ''}`;
}
// Foglio «Nuova spesa futura»: un impegno del piano (assicurazione, tasse, bollo), anche da QR.
function foglioImpegno() {
  const categorie = dati.categorie.spesa, b = bozzaImpegno;
  const sceltaCat = b.categoria && categorie.includes(b.categoria) ? b.categoria : categorie.includes('Altro') ? 'Altro' : categorie[0];
  return `<form id="form-impegno" class="registra foglio-form" novalidate autocomplete="off">
    <div class="foglio-testa"><h2 id="titolo-foglio">Nuova spesa futura</h2><button type="button" class="icon-button foglio-chiudi" data-action="chiudi-foglio" aria-label="Chiudi">×</button></div>
    <div class="foglio-corpo">
      ${pannelloQr ? pannelloLetturaQr() : `<button type="button" class="button piccolo" data-action="apri-qr">${icona('qr')}<span>Da QR code</span></button>`}
      ${b.pagaCon ? datiPagamentoBozza(b.pagaCon) : ''}
      <label class="campo" for="impegno-nome"><span>Cosa (es. Assicurazione auto, IMU, bollo, multa)</span><input id="impegno-nome" maxlength="100" value="${escapeHtml(b.nome)}" enterkeyhint="next" required></label>
      <label class="campo" for="impegno-importo"><span>Importo previsto (€)</span><input id="impegno-importo" inputmode="decimal" placeholder="0,00" value="${escapeHtml(b.importo)}" aria-describedby="errore-impegno" required></label>
      <label class="campo" for="impegno-data"><span>Quando scade${b.pagaCon ? ' (copiala dall’avviso: il QR non la contiene)' : ''}</span><input id="impegno-data" type="date" value="${escapeHtml(b.data)}" required></label>
      <fieldset class="chips"><legend>Si ripete</legend>${CADENZE_IMPEGNO.map(([n, etichetta]) => `<button type="button" class="chip" data-action="ripete-impegno" data-mesi="${n}" aria-pressed="${n === b.ripete}">${etichetta}</button>`).join('')}</fieldset>
      <fieldset class="chips chips-riga"><legend>Categoria della spesa</legend>${categorie.map(c => `<button type="button" class="chip" data-action="categoria-impegno" data-categoria="${escapeHtml(c)}" aria-pressed="${c === sceltaCat}">${escapeHtml(c)}</button>`).join('')}</fieldset>
      <label class="campo" for="impegno-gia"><span>Già messo da parte (facoltativo, €)</span><input id="impegno-gia" inputmode="decimal" placeholder="0" value="${escapeHtml(b.gia)}"></label>
      <p class="errore" id="errore-impegno" role="alert"></p>
    </div>
    <div class="foglio-piede"><button class="button primario" type="submit">Aggiungi al piano</button></div>
  </form>`;
}
// Sezioni di approfondimento chiuse sul telefono: si aprono con un tocco e restano aperte ai ridisegni.
const piegheAperte = new Set();
function piega(id, titolo, contenuto, idTitolo = '') {
  return `<details class="card piega" id="${id}"${piegheAperte.has(id) ? ' open' : ''}><summary><h2${idTitolo ? ` id="${idTitolo}"` : ''}>${titolo}</h2></summary>${contenuto}</details>`;
}
// Fondo imprevisti: riserva senza scadenza, alimentata dopo gli impegni fino all'obiettivo.
function cardImprevisti(p, oggi) {
  const imp = p.imprevisti, sug = suggerimentoImprevisti(dati, oggi);
  const form = () => `<form id="form-imprevisti" class="registra" novalidate autocomplete="off">
      <div class="riga-campi">
        <label class="campo" for="imp-obiettivo"><span>Obiettivo (€)</span><input id="imp-obiettivo" inputmode="decimal" placeholder="es. 3.000,00" value="${escapeHtml(imp ? importoPerCampo(imp.obiettivoCents) : sug.obiettivoCents ? importoPerCampo(sug.obiettivoCents) : '')}" aria-describedby="errore-imprevisti" required></label>
        <label class="campo" for="imp-mensile"><span>Quanto versare al mese (€)</span><input id="imp-mensile" inputmode="decimal" placeholder="es. 100,00" value="${escapeHtml(imp ? importoPerCampo(imp.mensileCents) : sug.mensileCents ? importoPerCampo(sug.mensileCents) : '')}" required></label>
      </div>
      <p class="errore" id="errore-imprevisti" role="alert"></p>
      <div class="azioni"><button class="button primario" type="submit">${imp ? 'Salva' : 'Attiva il fondo imprevisti'}</button>${imp ? '<button class="button" type="button" data-action="annulla-imprevisti">Annulla</button>' : ''}</div>
    </form>`;
  const suggerito = sug.obiettivoCents ? `Suggerito: ${MESI_IMPREVISTI} mesi di spese (${escapeHtml(euro(sug.speseMensiliCents))} al mese tra fisse e di tutti i giorni) = ${escapeHtml(euro(sug.obiettivoCents))}.` : 'Scegli un obiettivo, ad esempio tre mesi di spese.';
  if (!imp) {
    return `<section class="card" aria-labelledby="titolo-imprevisti"><h2 id="titolo-imprevisti">Fondo imprevisti</h2>
      <p>Una riserva per le spese che non puoi prevedere: un guasto, il medico, una multa. Non ha scadenza: ogni mese versi una cifra, dopo le quote degli impegni, finché arrivi all’obiettivo. Se lo usi, le quote riprendono da sole.</p>
      <p class="nota-piccola">${suggerito}</p>
      ${formImprevisti ? form() : '<div class="azioni"><button class="button" type="button" data-action="apri-imprevisti">Imposta il fondo imprevisti</button></div>'}</section>`;
  }
  const stato = imp.fondoCents >= imp.obiettivoCents ? '✓ Obiettivo raggiunto: nessuna quota finché non lo usi.'
    : imp.rimandato ? 'Rimandato questo mese.' : `Questo mese ${escapeHtml(euro(imp.quotaMeseCents))}${imp.versatoMeseCents ? `, già versati ${escapeHtml(euro(imp.versatoMeseCents))}` : ''}.`;
  return `<section class="card" aria-labelledby="titolo-imprevisti"><h2 id="titolo-imprevisti">Fondo imprevisti</h2>
    <div class="barra-testa"><span>${escapeHtml(imp.fondo)}</span><span class="barra-valore">${escapeHtml(euro(imp.fondoCents))} / ${escapeHtml(euro(imp.obiettivoCents))}</span></div>
    <div class="barra-traccia" role="img" aria-label="Fondo imprevisti al ${imp.coperturaPercento}% dell’obiettivo"><div class="barra barra-fondo" style="width:${Math.max(imp.coperturaPercento ? 1 : 0, imp.coperturaPercento)}%"></div></div>
    <p class="riga-dettaglio">${escapeHtml(euro(imp.mensileCents))} al mese fino all’obiettivo · ${stato}</p>
    ${formImprevisti ? form() : `<div class="azioni">${imp.daVersareCents > 0 ? `<button type="button" class="button primario" data-action="accantona-impegno" data-id="${ID_IMPREVISTI}">Accantona ${escapeHtml(euro(imp.daVersareCents))}</button>` : ''}<button type="button" class="button" data-action="apri-imprevisti">Modifica</button><button type="button" class="button" data-action="togli-imprevisti">Non alimentare più</button></div>`}
    <p class="nota-piccola">Per usarlo: da Registra, «Accantona» → «Preleva dal fondo» ${escapeHtml(imp.fondo)}.</p></section>`;
}
function salvaImprevisti() {
  const obiettivo = leggiImporto(valoreCampo('#imp-obiettivo')), mensile = leggiImporto(valoreCampo('#imp-mensile'));
  if (obiettivo === null) { erroreForm('Inserisci l’obiettivo, ad esempio 3.000,00.', '#errore-imprevisti', '#imp-obiettivo'); return; }
  if (mensile === null) { erroreForm('Inserisci quanto versare al mese, ad esempio 100,00.', '#errore-imprevisti', '#imp-mensile'); return; }
  const oggi = todayIso(), prima = dati.imprevisti;
  commit(d => impostaImprevisti(d, { obiettivoCents: obiettivo, mensileCents: mensile }, oggi), {
    messaggio: `${prima ? 'Fondo imprevisti aggiornato' : 'Fondo imprevisti attivo'}: obiettivo ${euro(obiettivo)}, ${euro(mensile)} al mese.`,
    dopo: () => { formImprevisti = false; }, errore: m => erroreForm(m, '#errore-imprevisti', '#imp-obiettivo'),
  });
}
// Card «Quanto versare»: spese del mese + quote per le scadenze future, con la verifica sulle entrate.
// Le entrate decidono solo il verdetto di fattibilità, mai l'importo da versare.
// Spese una tantum già pagate con denaro avanzato nel fondo: si rimette nel saldo con un tocco.
function avanzi(p) {
  const voci = p.impegni.filter(v => v.stato === 'concluso' && v.avanzoCents > 0);
  if (!voci.length) return '';
  return `<section class="card" aria-labelledby="titolo-avanzi"><h2 id="titolo-avanzi">Avanzi da rimettere nel saldo</h2><ul class="righe">${voci.map(v => `<li class="riga riga-ricorrenza"><span class="riga-testo"><span class="riga-titolo">${escapeHtml(v.ricorrenza.titolo)}</span><span class="riga-dettaglio">Pagata · avanzati nel fondo</span></span><strong class="importo-entrata">${escapeHtml(euro(v.avanzoCents))}</strong><span class="riga-azioni"><button type="button" class="button piccolo primario" data-action="libera-fondo" data-id="${escapeHtml(v.ricorrenza.id)}">Rimetti nel saldo</button></span></li>`).join('')}</ul></section>`;
}
function cardVersamento(oggi, p) {
  const meseOggi = meseDi(oggi);
  const distanza = mesiTra(meseOggi, meseAcqua);
  if (distanza < 0 || distanza >= MESI_FABBISOGNO) meseAcqua = meseOggi;
  const f = fabbisognoMese(dati, oggi, meseAcqua);
  if (!f.spese.length && !f.accantonamenti.length && !dati.ricorrenze.length) return '';
  const nome = escapeHtml(nomeMese(f.mese));
  const voceSpesa = v => `<li><span>${escapeHtml(v.titolo)} <span class="riga-dettaglio">${escapeHtml(dataBreve(v.chiave))}${v.pagata ? ' · ✓ pagata' : v.scaduta ? ' · scaduta, da pagare' : ''}</span></span><strong>${escapeHtml(euro(v.importoCents))}</strong></li>`;
  const voceQuota = v => {
    const quando = v.imprevisti ? `verso l’obiettivo di ${euro(v.importoCents)}` : v.prossima < oggi
      ? `scaduta il ${dataBreve(v.prossima)}: versa e pagala dal fondo`
      : v.prossima.slice(0, 7) === f.mese
      ? (v.quotaCents ? `scade il ${dataBreve(v.prossima)}: ultima quota` : `scade il ${dataBreve(v.prossima)}: la paghi dal fondo`)
      : `per il ${dataBreve(v.prossima)} · ${v.rateRimaste === 1 ? 'ultima quota' : `${v.rateRimaste} quote rimaste`}`;
    return `<li><span>${escapeHtml(v.titolo)} <span class="riga-dettaglio">${escapeHtml(quando)}${f.corrente && v.versatoCents ? ` · già versati ${escapeHtml(euro(v.versatoCents))}` : ''}</span></span><strong>${escapeHtml(euro(v.quotaCents))}</strong></li>`;
  };
  const fa = f.fattibilita;
  // Le spese di tutti i giorni riducono le entrate solo nel verdetto: la cifra da versare non cambia.
  const entrate = fa.speseCorrentiCents ? `Entrate previste ${escapeHtml(euro(fa.entrateCents))} meno le spese di tutti i giorni (media ${fa.mesiSpeseCorrenti === 1 ? 'dell’ultimo mese' : `degli ultimi ${fa.mesiSpeseCorrenti} mesi`}) ${escapeHtml(euro(fa.speseCorrentiCents))}` : `Entrate previste ${escapeHtml(euro(fa.entrateCents))}`;
  const verdetto = fa.stato === 'senza-entrate'
    ? '<p class="nota-piccola">Aggiungi le entrate ricorrenti (es. lo stipendio) per sapere se è fattibile. <button class="text-button" type="button" data-action="nuova-entrata">+ Entrata ricorrente</button></p>'
    : fa.stato === 'fattibile'
      ? `<p class="esito esito-ok" role="status"><strong>Fattibile</strong>: ${entrate.charAt(0).toLowerCase()}${entrate.slice(1)}, ti restano ${escapeHtml(euro(fa.scartoCents))}.</p>`
      : fa.stato === 'solo-spese'
        ? `<p class="esito esito-ko" role="status"><strong>Attenzione: le entrate coprono solo le spese fisse</strong>. ${entrate}, per accantonare tutto mancano ${escapeHtml(euro(-fa.scartoCents))}. Puoi scegliere «Solo spese fisse» e recuperare nei mesi successivi.</p>`
        : `<p class="esito esito-ko" role="status"><strong>Attenzione: non fattibile con le entrate attuali</strong>. ${entrate}, mancano ${escapeHtml(euro(-fa.scartoCents))}. Rivedi gli importi, sposta una scadenza o usa i risparmi.</p>`;
  const avanzamento = f.corrente
    ? `<p class="nota-piccola">Già fatto: pagati ${escapeHtml(euro(f.spesePagateCents))}, accantonati ${escapeHtml(euro(f.accantonatoCents))}. <strong>Resta ${escapeHtml(euro(f.restaCents))}</strong>.</p>`
    : '<p class="nota-piccola">Previsione: presuppone che nei mesi precedenti tu segua il piano.</p>';
  const azione = f.corrente ? sceltaDelMese(oggi, f, p) : '';
  return `<section class="card saldo-card" aria-labelledby="titolo-versare">
    <div class="mese-nav">
      <button class="icon-button" type="button" data-action="mese-acqua" data-delta="-1" aria-label="Mese precedente" ${distanza <= 0 ? 'disabled' : ''}>‹</button>
      <h2 id="titolo-versare">Quanto versare a ${nome}</h2>
      <button class="icon-button" type="button" data-action="mese-acqua" data-delta="1" aria-label="Mese successivo" ${distanza >= MESI_FABBISOGNO - 1 ? 'disabled' : ''}>›</button>
    </div>
    <p class="saldo-grande"><span class="visually-hidden">Totale da versare: </span>${escapeHtml(euro(f.totaleCents))}</p>
    <div class="cifre">
      <div><span>Spese del mese</span><strong>${escapeHtml(euro(f.speseCents))}</strong></div>
      <div><span>Accantonamento per le scadenze future</span><strong class="importo-entrata">${escapeHtml(euro(f.accantonamentoCents))}</strong></div>
    </div>
    ${f.spese.length ? `<h3>Spese del mese</h3><ul class="dettaglio-voci">${f.spese.map(voceSpesa).join('')}</ul>` : ''}
    ${f.accantonamenti.length ? `<h3>Da mettere da parte</h3><ul class="dettaglio-voci">${f.accantonamenti.map(voceQuota).join('')}</ul>
      <p class="nota-piccola">Queste quote vanno nei fondi: quando arriva la scadenza la paghi dal fondo e il saldo resta coperto.</p>` : ''}
    ${avanzamento}
    ${verdetto}
    ${azione}
    ${meseAcqua !== meseOggi ? '<p class="centrato"><button class="text-button" type="button" data-action="mese-acqua-corrente">Torna al mese corrente</button></p>' : ''}
  </section>`;
}
// Scelta del mese corrente: «Spese + accantonamento» oppure «Solo spese fisse». Mostra prima della scelta
// quanto salirebbero le quote del mese prossimo, così la decisione è informata.
// Impegni rimandati questo mese e, se il mese non è fattibile, la proposta di cosa rimandare.
function nomeRimandato(id) { return id === ID_IMPREVISTI ? 'Fondo imprevisti' : dati.ricorrenze.find(r => r.id === id)?.titolo ?? id; }
function bloccoRimandati(oggi) {
  const rimandati = dati.rimandati?.[meseDi(oggi)] ?? [];
  return rimandati.length ? `<p class="esito" role="status"><strong>Rimandati questo mese:</strong> ${rimandati.map(id => escapeHtml(nomeRimandato(id))).join(', ')}. Il loro fondo resta, le quote dei mesi dopo salgono un po’.</p>
    <div class="azioni"><button class="button" type="button" data-action="annulla-rimando">Ho cambiato idea: non rimandare</button></div>` : '';
}
function bloccoProposta(oggi) {
  const proposta = propostaRimando(dati, oggi);
  if (!proposta) return '';
  const effetto = v => v.serieId === ID_IMPREVISTI ? 'nessuna scadenza: riprende il mese prossimo'
    : v.dopoCents > v.primaCents ? `dal mese prossimo ${euro(v.dopoCents)} invece di ${euro(v.primaCents)}` : 'la quota dopo non cambia';
  return `<h3>Per farcela questo mese</h3>
    <p>Puoi rimandare a dopo:</p>
    <ul class="dettaglio-voci">${proposta.voci.map(v => `<li><span>${escapeHtml(v.titolo)} <span class="riga-dettaglio">${escapeHtml(effetto(v))}</span></span><strong>${escapeHtml(euro(v.oraCents))}</strong></li>`).join('')}</ul>
    <p class="nota-piccola">Questo mese versi ${escapeHtml(euro(proposta.risparmioCents))} in meno${proposta.fattibile ? ' e il mese diventa fattibile' : ''}. Prima il fondo imprevisti, poi le scadenze più lontane; quelle di questo mese e del prossimo non si toccano.</p>
    <div class="azioni"><button class="button primario" type="button" data-action="rimanda">Rimanda questi</button></div>`;
}
function rimanda(annulla = false) {
  const oggi = todayIso(), prima = dati.rimandati?.[meseDi(oggi)] ?? [];
  const ids = annulla ? [] : propostaRimando(dati, oggi)?.ids;
  if (!ids) return;
  commitAnnullabile(d => rimandaImpegni(d, oggi, ids), d => rimandaImpegni(d, todayIso(), prima),
    annulla ? 'Non rimandi più: questo mese accantoni tutte le quote.' : `Rimandati questo mese: ${ids.filter(id => !prima.includes(id)).map(nomeRimandato).join(', ')}.`);
}
function sceltaDelMese(oggi, f, p) {
  if (!dati.ricorrenze.some(r => r.fondo) && !dati.imprevisti) return '';
  const prossimo = spostaMese(meseDi(oggi), 1);
  const pieno = f.soloSpese ? scegliSoloSpese(dati, oggi, false) : dati;
  const saltato = f.soloSpese ? dati : scegliSoloSpese(dati, oggi, true);
  const completo = fabbisognoMese(pieno, oggi), soloSpese = fabbisognoMese(saltato, oggi);
  const dopoPieno = fabbisognoMese(pieno, oggi, prossimo).accantonamentoCents, dopoSalto = fabbisognoMese(saltato, oggi, prossimo).accantonamentoCents;
  const fondiCents = p.impegni.reduce((t, v) => t + v.fondoCents, 0);
  const effetto = `Il mese prossimo le quote passano da ${escapeHtml(euro(dopoPieno))} a ${escapeHtml(euro(dopoSalto))}.`;
  if (f.soloSpese) {
    return `<p class="esito" role="status"><strong>Questo mese: solo spese fisse</strong> (${escapeHtml(euro(f.speseCents))}). Nei fondi restano ${escapeHtml(euro(fondiCents))}. ${effetto}</p>
      <div class="azioni"><button class="button" type="button" data-action="scelta-mese" data-modo="accantona">Ho cambiato idea: spese + accantonamento (${escapeHtml(euro(completo.totaleCents))})</button></div>`;
  }
  if (p.daVersareCents === 0) return `${bloccoRimandati(oggi)}${completo.accantonamentoCents ? '<p class="nota-piccola">✓ Quote di questo mese accantonate.</p>' : ''}`;
  const libero = saldoAttuale(dati) === null ? null : saldoAttuale(dati) - dati.conto.sogliaCents;
  return `${bloccoRimandati(oggi)}${bloccoProposta(oggi)}<h3>Cosa fai questo mese?</h3>
    ${libero !== null && p.daVersareCents > libero ? `<p class="avviso-riga" role="note"><strong>Acqua alla gola:</strong> oggi il saldo sopra la soglia è ${escapeHtml(euro(Math.max(0, libero)))}.</p>` : ''}
    <div class="scelta-mese">
      <button class="button primario" type="button" data-action="scelta-mese" data-modo="accantona"><strong>Spese + accantonamento</strong><span>${escapeHtml(euro(completo.totaleCents))} · accantona ${escapeHtml(euro(p.daVersareCents))} ora</span></button>
      <button class="button" type="button" data-action="scelta-mese" data-modo="solo-spese"><strong>Solo spese fisse</strong><span>${escapeHtml(euro(soloSpese.totaleCents))} · il fondo resta, quote dopo più alte</span></button>
    </div>
    <p class="nota-piccola">Se scegli solo le spese fisse: ${effetto}</p>`;
}
function sceltaMese(modo) {
  const oggi = todayIso();
  if (modo === 'solo-spese') {
    commitAnnullabile(d => scegliSoloSpese(d, oggi, true), d => scegliSoloSpese(d, todayIso(), false),
      'Questo mese solo spese fisse: il fondo resta, le quote si ridistribuiscono sui mesi successivi.');
    return;
  }
  const eraSaltato = (dati.soloSpese ?? []).includes(meseDi(oggi));
  if (eraSaltato) {
    const ripristinato = scegliSoloSpese(dati, oggi, false);
    if (pianoAccantonamenti(ripristinato, oggi).daVersareCents === 0) {
      commit(d => scegliSoloSpese(d, oggi, false), { messaggio: 'Questo mese torni ad accantonare.' });
      return;
    }
  }
  const prefisso = nuovoId();
  const totale = pianoAccantonamenti(eraSaltato ? scegliSoloSpese(dati, oggi, false) : dati, oggi).daVersareCents;
  commitAnnullabile(d => accantonaQuote(eraSaltato ? scegliSoloSpese(d, oggi, false) : d, oggi, prefisso),
    d => { const senza = { ...d, movimenti: d.movimenti.filter(m => !m.id.startsWith(`${prefisso}:`)) }; return eraSaltato ? scegliSoloSpese(senza, todayIso(), true) : senza; },
    `Accantonati ${euro(totale)} nei fondi del piano.`);
}
// Storico come nello schema: per ogni mese la scelta fatta e il saldo dei fondi a fine mese.
const SCELTE = { 'in-parte': 'Accantonamento in parte (alcuni rimandati)', accantonato: 'Spese + accantonamento', 'solo-spese': 'Solo spese fisse', nessuno: 'Nessun accantonamento', 'da-fare': 'Da scegliere' };
function tabellaStorico(oggi) {
  const righe = storicoPiano(dati, oggi);
  if (righe.length < 2 && !righe.some(r => r.versatoCents || r.scelta === 'solo-spese')) return '';
  return piega('piega-storico', 'Le tue scelte, mese per mese', `
    <table class="tabella-storico"><thead><tr><th scope="col">Mese</th><th scope="col">Scelta</th><th scope="col" class="num">Versato</th><th scope="col" class="num">Nei fondi</th></tr></thead>
    <tbody>${righe.map(r => `<tr><th scope="row">${escapeHtml(nomeMese(r.mese))}</th><td>${escapeHtml(SCELTE[r.scelta])}</td><td class="num" data-etichetta="Versato">${escapeHtml(euro(r.versatoCents))}</td><td class="num" data-etichetta="Nei fondi">${escapeHtml(euro(r.saldoFondiCents))}</td></tr>`).join('')}</tbody></table>
    <p class="nota-piccola">«Nei fondi» è il totale messo da parte per gli impegni a fine mese, al netto di quanto usato per pagarli.</p>`, 'titolo-storico');
}
// ---- QR code e pagamento (fuori dall'app) ---------------------------------
function pannelloLetturaQr() {
  const foto = lettoreQrDisponibile()
    ? `<label class="button primario" for="qr-foto">${icona('qr')}<span>Fotografa il QR dell’avviso</span></label><input id="qr-foto" class="visually-hidden" type="file" accept="image/*" capture="environment">`
    : '<p class="nota-piccola">Su questo telefono l’app non legge il QR da sola: inquadralo con la fotocamera, copia il testo che compare e incollalo qui sotto.</p>';
  return `<div class="pannello-qr" role="group" aria-labelledby="titolo-qr"><h3 id="titolo-qr">Leggi un avviso di pagamento</h3>
    <p class="nota-piccola">Avvisi pagoPA (bollette, tasse, multe) e QR per bonifico. I dati restano sul telefono.</p>
    ${foto}
    <label class="campo" for="qr-testo"><span>Testo del QR</span><textarea id="qr-testo" rows="3" maxlength="1000" placeholder="PAGOPA|002|…" aria-describedby="errore-qr"></textarea></label>
    <div class="azioni"><button type="button" class="button" data-action="leggi-qr">Leggi il testo</button></div>
    <details class="avviso-manuale"><summary>Non hai il QR? Scrivi i codici dell’avviso</summary>
      <div class="riga-campi">
        <label class="campo" for="qr-avviso"><span>Codice avviso (18 cifre)</span><input id="qr-avviso" inputmode="numeric" maxlength="24" autocomplete="off"></label>
        <label class="campo" for="qr-cf"><span>Codice fiscale ente (11 cifre)</span><input id="qr-cf" inputmode="numeric" maxlength="11" autocomplete="off"></label>
      </div>
      <div class="azioni"><button type="button" class="button" data-action="usa-avviso">Usa questi codici</button></div>
    </details>
    <p class="errore" id="errore-qr" role="alert"></p>
    <div class="azioni"><button type="button" class="text-button" data-action="chiudi-qr">Chiudi</button></div>
  </div>`;
}
function datiPagamentoBozza(pagaCon) {
  const istruzioni = istruzioniPagamento(pagaCon, '');
  const doppione = scadenzaConStessoPagamento(dati, pagaCon);
  return `<div class="dati-pagamento"><div class="card-testa"><strong>${escapeHtml(istruzioni.titolo)}</strong><button type="button" class="text-button" data-action="togli-pagacon">Rimuovi</button></div>
    <p class="riga-dettaglio">${istruzioni.voci.filter(v => v.copia).map(v => `${escapeHtml(v.etichetta)} ${escapeHtml(v.mostra)}`).join(' · ')}</p>
    ${doppione ? `<p class="avviso-doppione" role="note">Attenzione: già registrato in «${escapeHtml(doppione.titolo)}».</p>` : ''}</div>`;
}
// Dal testo del QR alla bozza dell'impegno: nome e importo precompilati, la data la inserisce l'utente.
function usaQr(testo) {
  let q;
  try { q = leggiQr(testo); } catch (e) { erroreForm(e instanceof ErroreQr ? e.message : 'QR non riconosciuto.', '#errore-qr', '#qr-testo'); return; }
  const nome = q.tipo === 'pagopa' ? (bozzaImpegno.nome || 'Avviso pagoPA') : q.beneficiario.slice(0, 100);
  precompilaDaPagamento(pagaConDaQr(q), nome, q.importoCents);
}
function usaCodiciAvviso() {
  const avviso = valoreCampo('#qr-avviso').replace(/\s+/g, ''), cf = valoreCampo('#qr-cf').replace(/\s+/g, '');
  if (!codiceAvvisoValido(avviso)) { erroreForm('Codice avviso non valido: sono 18 cifre, le trovi sull’avviso sopra il QR.', '#errore-qr', '#qr-avviso'); return; }
  if (!codiceFiscaleEnteValido(cf)) { erroreForm('Codice fiscale dell’ente non valido: sono 11 cifre.', '#errore-qr', '#qr-cf'); return; }
  precompilaDaPagamento({ canale: 'pagopa', codiceAvviso: avviso, cfEnte: cf }, bozzaImpegno.nome || 'Avviso pagoPA', null);
}
function precompilaDaPagamento(pagaCon, nome, importoCents) {
  // Bollette, tasse e multe sono di solito una tantum: la cadenza resta modificabile.
  Object.assign(bozzaImpegno, { pagaCon, nome, ripete: 0, ...(importoCents ? { importo: importoPerCampo(importoCents) } : {}) });
  pannelloQr = false;
  render();
  showToast('Dati dell’avviso letti: controlla nome e importo e indica la scadenza.');
  document.querySelector('#impegno-data')?.focus();
}
async function leggiFotoQr(file) {
  try {
    const rilevatore = new window.BarcodeDetector({ formats: ['qr_code'] });
    const immagine = await createImageBitmap(file);
    const codici = await rilevatore.detect(immagine);
    immagine.close?.();
    if (!codici.length) { erroreForm('Nessun QR trovato nella foto: riprova più vicino e con più luce, oppure incolla il testo.', '#errore-qr', '#qr-testo'); return; }
    usaQr(codici[0].rawValue);
  } catch {
    erroreForm('Non riesco a leggere la foto: incolla il testo del QR o scrivi i codici dell’avviso.', '#errore-qr', '#qr-testo');
  }
}
function bottonePaga(r) {
  return r.pagaCon ? `<button type="button" class="button piccolo primario" data-action="paga" data-id="${escapeHtml(r.id)}" aria-label="Paga ${escapeHtml(r.titolo)}">Paga</button>` : '';
}
// Dati per pagare fuori dall'app (pagoPA o banca). L'app non tocca denaro né credenziali: poi si conferma con «Pagata».
function pannelloPagamento() {
  const r = dati.ricorrenze.find(x => x.id === pagamentoAperto);
  if (!r?.pagaCon) return '';
  const oggi = todayIso();
  const chiave = scadenzeAperte(dati, oggi, oggi).find(s => s.serieId === r.id)?.chiave ?? prossimaData(dati, r, oggi);
  const istr = istruzioniPagamento(r.pagaCon, euro(r.importoCents));
  return `<section class="card pagamento" aria-labelledby="titolo-paga"><h2 id="titolo-paga">Paga: ${escapeHtml(r.titolo)}</h2>
    <p class="riga-dettaglio">${escapeHtml(istr.titolo)}${chiave ? ` · scadenza ${escapeHtml(dataBreve(chiave))}` : ''}</p>
    <dl class="dati-paga">${istr.voci.map(v => `<div><dt>${escapeHtml(v.etichetta)}</dt><dd>${escapeHtml(v.mostra)}</dd>${v.copia ? `<button type="button" class="button piccolo" data-action="copia" data-valore="${escapeHtml(v.copia)}" data-etichetta="${escapeHtml(v.etichetta)}" aria-label="Copia ${escapeHtml(v.etichetta)}">Copia</button>` : ''}</div>`).join('')}</dl>
    ${istr.link ? `<a class="button primario" href="${escapeHtml(istr.link.url)}" target="_blank" rel="noopener noreferrer">${escapeHtml(istr.link.etichetta)} ↗</a>` : ''}
    <p class="nota-piccola">${escapeHtml(istr.nota)}</p>
    <p class="nota-piccola">L’app non esegue pagamenti e non vede i tuoi dati bancari: paghi sul canale ufficiale, poi conferma qui.</p>
    <div class="azioni">${chiave ? `<button type="button" class="button primario" data-action="pagata" data-id="${escapeHtml(r.id)}" data-chiave="${escapeHtml(chiave)}">Ho pagato: segna Pagata</button>` : ''}<button type="button" class="button" data-action="chiudi-pagamento">Chiudi</button></div>
  </section>`;
}
function copiaNegliAppunti(valore, etichetta) {
  const fallita = () => showToast(`Copia non riuscita: tieni premuto su ${etichetta} per copiarlo.`, true);
  if (!navigator.clipboard?.writeText) { fallita(); return; }
  navigator.clipboard.writeText(valore).then(() => showToast(`${etichetta} copiato.`), fallita);
}
function salvaImpegno() {
  const oggi = todayIso();
  const titolo = valoreCampo('#impegno-nome').trim();
  const cents = leggiImporto(valoreCampo('#impegno-importo'));
  const data = valoreCampo('#impegno-data');
  const testoGia = valoreCampo('#impegno-gia').trim();
  const gia = testoGia === '' ? 0 : leggiImporto(testoGia);
  const errore = m => erroreForm(m, '#errore-impegno', '#impegno-nome');
  if (!titolo) { errore('Scrivi cosa devi pagare, ad esempio «Assicurazione auto».'); return; }
  if (cents === null) { erroreForm('Inserisci l’importo previsto, ad esempio 650.', '#errore-impegno', '#impegno-importo'); return; }
  if (!data || data <= oggi) { erroreForm('Indica una data di scadenza futura.', '#errore-impegno', '#impegno-data'); return; }
  if (gia === null) { erroreForm('Importo già messo da parte non valido: lascia vuoto o inserisci un importo.', '#errore-impegno', '#impegno-gia'); return; }
  const categorie = dati.categorie.spesa;
  const categoria = bozzaImpegno.categoria && categorie.includes(bozzaImpegno.categoria) ? bozzaImpegno.categoria : categorie.includes('Altro') ? 'Altro' : categorie[0];
  const { pagaCon } = bozzaImpegno;
  const doppione = pagaCon ? scadenzaConStessoPagamento(dati, pagaCon) : null;
  const salva = () => commit(d => aggiungiImpegno(d, { id: nuovoId(), titolo, importoCents: cents, categoria, inizio: data, ogniMesi: bozzaImpegno.ripete, giaAccantonatoCents: gia, idAccantonato: nuovoId(), pagaCon }, oggi), {
    messaggio: `Nel piano: ${titolo} ${euro(cents)} il ${dataBreve(data)}.`, errore,
    dopo: () => { Object.assign(bozzaImpegno, nuovaBozzaImpegno()); chiudiFoglioStato(); },
  });
  if (doppione) conferma({ titolo: 'Avviso già registrato', testo: `Questo avviso è già in «${doppione.titolo}». Aggiungerlo di nuovo?`, scelte: [{ etichetta: 'Aggiungi di nuovo', valore: true }] }, salva);
  else salva();
}
function accantonaPiano(soloId = null) {
  const oggi = todayIso(), prefisso = nuovoId();
  const prima = pianoAccantonamenti(dati, oggi);
  const totale = soloId === null ? prima.daVersareCents : soloId === ID_IMPREVISTI ? prima.imprevisti?.daVersareCents ?? 0
    : prima.impegni.filter(v => v.ricorrenza.id === soloId).reduce((t, v) => t + v.daVersareCents, 0);
  commitAnnullabile(d => accantonaQuote(d, oggi, prefisso, soloId), d => ({ ...d, movimenti: d.movimenti.filter(m => !m.id.startsWith(`${prefisso}:`)) }),
    `Accantonati ${euro(totale)} nei fondi del piano.`);
}
function salta(serieId, chiave) {
  const r = dati.ricorrenze.find(x => x.id === serieId);
  if (!r) return;
  commitAnnullabile(d => saltaScadenza(d, serieId, chiave, todayIso()), d => ripristinaScadenza(d, serieId, chiave, todayIso()),
    `Saltata: ${r.titolo} del ${dataBreve(chiave)}.`);
}

// ---- Scadenze -------------------------------------------------------------
function vistaScadenze() {
  const oggi = todayIso(), costi = costoMensile(dati, oggi);
  const aperteOggi = new Set(scadenzeAperte(dati, oggi, oggi).map(s => s.serieId));
  const righe = dati.ricorrenze.map(r => ({ r, prossima: prossimaData(dati, r, oggi), arretrata: aperteOggi.has(r.id), pagamenti: dati.movimenti.some(m => m.serieId === r.id) }));
  const attive = righe.filter(x => x.prossima !== null || x.arretrata).sort((a, b) => (a.prossima ?? oggi).localeCompare(b.prossima ?? oggi));
  const concluse = righe.filter(x => x.prossima === null && !x.arretrata);
  // Abbonamenti e ricorrenze: tutta la riga si tocca e apre il foglio della serie (lì Paga, Termina, Elimina).
  const riga = ({ r, prossima, arretrata }) => `<li class="riga riga-ricorrenza">
    <button type="button" class="riga-apri" data-action="modifica-ricorrenza" data-id="${escapeHtml(r.id)}" aria-label="Modifica ${escapeHtml(r.titolo)}">
      <span class="riga-testo"><span class="riga-titolo">${escapeHtml(r.titolo)}</span>
        <span class="riga-dettaglio">${r.fondo ? 'Nel piano · ' : ''}${escapeHtml(r.categoria)} · ${escapeHtml(etichettaCadenza(r.ogniMesi))}${prossima ? ` · prossima ${escapeHtml(dataBreve(prossima))}` : ''}${arretrata ? ' · da confermare' : ''}${r.fine ? ` · fino al ${escapeHtml(dataBreve(r.fine))}` : ''}</span></span>
      <strong class="importo-${escapeHtml(r.tipo)}">${segnoTipo[r.tipo]}${escapeHtml(euro(r.importoCents))}</strong><span class="riga-freccia" aria-hidden="true">›</span>
    </button>
  </li>`;
  const q = quadro(dati, oggi, periodo), fine = escapeHtml(dataBreve(q.fine));
  const scadute = q.scadenze.filter(s => s.scaduta), future = q.scadenze.filter(s => !s.scaduta);
  // In arrivo, divise per mese: l'intestazione del mese (con il totale delle uscite) resta in alto scorrendo.
  const mesi = [];
  for (const sc of future) { const m = meseDi(sc.data); if (mesi.at(-1)?.mese !== m) mesi.push({ mese: m, voci: [] }); mesi.at(-1).voci.push(sc); }
  const perMese = mesi.map(({ mese: m, voci }) => {
    const uscite = voci.filter(v => v.tipo === 'spesa').reduce((t, v) => t + v.importoCents, 0);
    return `<h3 class="mese-gruppo"><span>${escapeHtml(nomeMese(m))}</span>${uscite ? `<span class="importo-spesa">−${escapeHtml(euro(uscite))}</span>` : ''}</h3>${righeInArrivo(voci)}`;
  }).join('');
  return `<h1 class="titolo-pagina">Scadenze e abbonamenti</h1>
  ${riepilogo('Riepilogo delle scadenze', [
    ['Uscite ricorrenti', euro(costi.usciteCents), 'in media al mese'],
    ['Entrate ricorrenti', euro(costi.entrateCents), 'in media al mese'],
    ['Da confermare', String(scadute.length), scadute.length ? 'segna Pagata o Salta' : 'tutto in ordine'],
  ])}
  <section class="card" aria-labelledby="titolo-calendario">
    <h2 id="titolo-calendario">Scadenze fino al ${fine}</h2>
    <div class="segmenti" role="group" aria-label="Periodo">${PERIODI.map(n => `<button type="button" class="segmento" data-action="periodo" data-mesi="${n}" aria-pressed="${n === periodo}">${n === 12 ? '1 anno' : `${n} ${n === 1 ? 'mese' : 'mesi'}`}</button>`).join('')}</div>
    <p class="totali">Uscite programmate <strong class="importo-spesa">${escapeHtml(euro(q.usciteCents))}</strong> · Entrate previste <strong class="importo-entrata">${escapeHtml(euro(q.entrateCents))}</strong></p>
    ${scadute.length ? `<h3 class="titolo-scadute">Da confermare (${scadute.length})</h3>${righeScadenze(scadute)}` : ''}
    ${future.length ? perMese : statoVuoto('Nessuna scadenza in arrivo in questo periodo.', periodo < 12 ? '<button class="button piccolo" type="button" data-action="periodo" data-mesi="12">Guarda tutto l’anno</button>' : '')}
  </section>
  <section class="card" aria-labelledby="titolo-attive"><h2 id="titolo-attive">Abbonamenti e ricorrenze (${attive.length})</h2>
    ${attive.length ? `<ul class="righe">${attive.map(riga).join('')}</ul>` : statoVuoto('Nessuna scadenza attiva.')}
    <div class="azioni"><button class="button primario" type="button" data-action="nuova-scadenza">+ Nuova scadenza o abbonamento</button><button class="button" type="button" data-action="nuova-entrata">+ Nuova entrata ricorrente</button></div>
  </section>
  ${concluse.length ? `<details class="card"><summary>Concluse (${concluse.length})</summary><ul class="righe">${concluse.map(riga).join('')}</ul></details>` : ''}`;
}

// ---- Report ---------------------------------------------------------------
function barreCategorie(r) {
  if (!r.categorie.length) return statoVuoto('Nessuna spesa in questo mese.');
  const massimo = r.categorie[0].cents;
  return `<ul class="barre">${r.categorie.map(c => `<li>
    <div class="barra-testa"><span>${escapeHtml(c.categoria)}</span><span class="barra-valore">${escapeHtml(euro(c.cents))} · ${escapeHtml(formatoPercento.format(c.cents / r.speseCents))}</span></div>
    <div class="barra-traccia" aria-hidden="true"><div class="barra" style="width:${Math.max(1, c.cents / massimo * 100).toFixed(1)}%"></div></div>
  </li>`).join('')}</ul>`;
}
const arrotonda = v => Math.round(v * 10) / 10;
// Barra con estremo arrotondato sul dato e base piatta sullo zero.
function percorsoBarra(x0, w0, a, b) {
  const x = arrotonda(x0), w = arrotonda(w0), y0 = arrotonda(a), y1 = arrotonda(b);
  const h = Math.abs(y1 - y0);
  if (h < 0.5) return '';
  const r = Math.min(4, h, w / 2), dir = y1 < y0 ? 1 : -1;
  return `M${x},${y0}V${arrotonda(y1 + dir * r)}Q${x},${y1} ${arrotonda(x + r)},${y1}H${arrotonda(x + w - r)}Q${arrotonda(x + w)},${y1} ${arrotonda(x + w)},${arrotonda(y1 + dir * r)}V${y0}Z`;
}
function graficoMesi(andamento) {
  const W = 320, H = 170, alto = 14, basso = 24, sinistra = 4, destra = 4;
  const valori = andamento.flatMap(m => [m.speseCents, m.saldoCents]);
  const max = Math.max(1, ...valori), min = Math.min(0, ...valori);
  const scala = (H - alto - basso) / (max - min);
  const y = v => alto + (max - v) * scala;
  const zero = y(0), gruppo = (W - sinistra - destra) / andamento.length, w = Math.min(18, gruppo / 2 - 6);
  const barre = andamento.map((m, i) => {
    const centro = sinistra + gruppo * i + gruppo / 2;
    const spese = percorsoBarra(centro - w - 1, w, zero, y(m.speseCents));
    const saldo = percorsoBarra(centro + 1, w, zero, y(m.saldoCents));
    const etichetta = `${nomeMese(m.mese)}: spese ${euro(m.speseCents)}, saldo del mese ${euro(m.saldoCents)}`;
    return `<g><title>${escapeHtml(etichetta)}</title>${spese ? `<path class="serie-spese" d="${spese}"/>` : ''}${saldo ? `<path class="serie-saldo" d="${saldo}"/>` : ''}
      <rect class="area-tocco" x="${arrotonda(centro - gruppo / 2)}" y="0" width="${arrotonda(gruppo)}" height="${H}"/>
      <text class="asse-testo${i === andamento.length - 1 ? ' corrente' : ''}" x="${arrotonda(centro)}" y="${H - 6}" text-anchor="middle">${escapeHtml(nomeMeseBreve(m.mese))}</text></g>`;
  }).join('');
  const tabella = `<details class="tabella-valori"><summary>Mostra i valori</summary><table><thead><tr><th scope="col">Mese</th><th scope="col">Spese</th><th scope="col">Saldo del mese</th></tr></thead><tbody>${andamento.map(m => `<tr><th scope="row">${escapeHtml(nomeMese(m.mese))}</th><td>${escapeHtml(euro(m.speseCents))}</td><td>${escapeHtml(euro(m.saldoCents))}</td></tr>`).join('')}</tbody></table></details>`;
  return `<div class="legenda"><span><i class="campione serie-spese"></i>Spese</span><span><i class="campione serie-saldo"></i>Saldo del mese</span></div>
  <svg class="grafico" viewBox="0 0 ${W} ${H}" role="img" aria-label="Spese e saldo del mese negli ultimi 6 mesi; i valori sono nella tabella sotto">
    <text class="asse-testo" x="${sinistra}" y="10">${escapeHtml(euro(max))}</text>
    <line class="asse-zero" x1="0" x2="${W}" y1="${arrotonda(zero)}" y2="${arrotonda(zero)}"/>${barre}
  </svg>${tabella}`;
}
function vistaReport() {
  const r = riepilogoMese(dati.movimenti, meseReport);
  const corrente = meseDi(todayIso());
  const delMese = movimentiDelMese(dati.movimenti, meseReport);
  const categorieMese = [...new Set(delMese.map(m => m.categoria))].sort((a, b) => a.localeCompare(b, 'it'));
  if (filtroCategoria !== null && !categorieMese.includes(filtroCategoria)) filtroCategoria = null;
  const elenco = filtroCategoria === null ? delMese : delMese.filter(m => m.categoria === filtroCategoria);
  const quota = r.quotaRisparmio === null ? 'nessuna entrata registrata' : `hai tenuto il ${formatoPercento.format(r.quotaRisparmio)} delle entrate`;
  return `<div class="mese-nav">
    <button class="icon-button" type="button" data-action="mese" data-delta="-1" aria-label="Mese precedente">‹</button>
    <h1 class="titolo-pagina">${escapeHtml(nomeMese(meseReport))}</h1>
    <button class="icon-button" type="button" data-action="mese" data-delta="1" aria-label="Mese successivo">›</button>
  </div>
  ${meseReport !== corrente ? '<p class="centrato"><button class="text-button" type="button" data-action="mese-corrente">Torna al mese corrente</button></p>' : ''}
  <div class="report-griglia">
    <div class="kpi">${heroScheda({
      etichetta: 'Saldo del mese', cifra: euro(r.saldoCents), negativo: r.saldoCents < 0, nota: escapeHtml(quota),
      stat: [
        ['Entrate', euro(r.entrateCents)],
        ['Spese', euro(r.speseCents)],
        ['Accantonati', euro(r.versatiCents), r.prelieviCents ? `prelevati ${euro(r.prelieviCents)}` : ''],
      ],
    })}</div>
    <section class="card" aria-labelledby="titolo-categorie"><h2 id="titolo-categorie">Spese per categoria</h2>${barreCategorie(r)}</section>
    <section class="card" aria-labelledby="titolo-andamento"><h2 id="titolo-andamento">Spese e saldo, ultimi 6 mesi</h2>${graficoMesi(andamentoMesi(dati.movimenti, meseReport))}</section>
    <section class="card" aria-labelledby="titolo-elenco"><h2 id="titolo-elenco">Movimenti del mese</h2>
      ${categorieMese.length > 1 ? `<div class="chips filtro" role="group" aria-label="Filtra per categoria"><button type="button" class="chip" data-action="filtra" data-categoria="" aria-pressed="${filtroCategoria === null}">Tutte</button>${categorieMese.map(c => `<button type="button" class="chip" data-action="filtra" data-categoria="${escapeHtml(c)}" aria-pressed="${c === filtroCategoria}">${escapeHtml(c)}</button>`).join('')}</div>` : ''}
      ${listaMovimenti(elenco, 'Nessun movimento in questo mese.')}
    </section>
  </div>`;
}

// ---- Impostazioni ---------------------------------------------------------
function vistaImpostazioni() {
  const archivio = riepilogoArchivio(dati.archivioV3);
  const titoli = { spesa: 'Spese', entrata: 'Entrate', risparmio: 'Fondi di accantonamento' };
  return `<h1 class="titolo-pagina">Impostazioni</h1>
  <section class="card" aria-labelledby="titolo-conto"><h2 id="titolo-conto">Saldo del conto</h2>
    ${dati.conto ? `<p>Saldo di riferimento ${escapeHtml(euro(dati.conto.saldoCents))} al ${escapeHtml(dataBreve(dati.conto.data))}, soglia minima ${escapeHtml(euro(dati.conto.sogliaCents))}.</p>` : '<p>Saldo non ancora impostato.</p>'}
    ${dati.conto ? `${sceltaFondi()}<p class="nota-piccola">Serve al confronto con la banca: se i fondi stanno sullo stesso conto, la banca mostra saldo e fondi insieme.</p>` : ''}
    <div class="azioni"><button class="button" type="button" data-action="correggi-saldo">${dati.conto ? 'Correggi saldo o soglia' : 'Imposta il saldo'}</button></div>
  </section>
  <section class="card" aria-labelledby="titolo-profilo"><h2 id="titolo-profilo">Profilo</h2>
    <form id="form-profilo" class="riga-form" novalidate><label class="campo" for="profilo-nome"><span>Nome (facoltativo)</span><input id="profilo-nome" maxlength="60" autocomplete="name" value="${escapeHtml(dati.profilo?.nome ?? '')}"></label><button class="button" type="submit">Salva nome</button></form>
  </section>
  <section class="card" aria-labelledby="titolo-cat"><h2 id="titolo-cat">Categorie</h2>${GRUPPI_CATEGORIE.map(g => `<h3>${titoli[g]}</h3>
    <ul class="chips">${dati.categorie[g].map(c => `<li class="chip chip-statica">${escapeHtml(c)}${dati.categorie[g].length > 1 ? `<button type="button" class="chip-x" data-action="rimuovi-categoria" data-gruppo="${g}" data-categoria="${escapeHtml(c)}" aria-label="Rimuovi ${escapeHtml(c)}">×</button>` : ''}</li>`).join('')}<li><button type="button" class="chip chip-nuova" data-action="nuova-categoria" data-gruppo="${g}">+ Aggiungi</button></li></ul>`).join('')}
    <p class="nota-piccola">Togliere una categoria non modifica movimenti e scadenze già registrati.</p>
  </section>
  ${sezionePromemoria()}
  <section class="card" aria-labelledby="titolo-backup"><h2 id="titolo-backup">Backup</h2>
    <p>I dati restano solo ${doveStannoIDati()}: esporta un backup di tanto in tanto e conservalo fuori dal telefono.</p>
    <p class="nota-piccola">${escapeHtml(testoUltimoBackup())}${archiviazione === 'permanente' ? ' Archiviazione permanente attiva: il browser non cancellerà i dati per fare spazio.' : archiviazione === 'normale' ? ' Il browser non ha concesso l’archiviazione permanente: installa l’app e fai backup regolari.' : ''}</p>
    <div class="azioni"><button class="button primario" type="button" data-action="esporta">Esporta backup JSON</button><button class="button" type="button" data-action="scegli-backup">Ripristina da backup</button></div>
    ${archivio ? `<p class="nota-piccola">Il backup comprende anche l’archivio originale del vecchio Scadenzario (${archivio.scadenze} scadenze, ${archivio.entratePreviste} entrate previste).</p>` : ''}
  </section>
  ${!nativa() && !deferredInstallPrompt && suIosNonInstallato() ? '<section class="card"><h2>Installa su iPhone o iPad</h2><p>In Safari tocca <strong>Condividi</strong> e poi <strong>Aggiungi alla schermata Home</strong>: l’app si apre a tutto schermo, funziona offline e i dati sono meglio protetti.</p></section>' : ''}
  ${!nativa() && deferredInstallPrompt ? '<section class="card"><h2>Installa</h2><p>Aggiungi Scadenzario alla schermata iniziale per usarlo anche offline.</p><button class="button" type="button" data-action="installa">Installa l’app</button></section>' : ''}
  <section class="card pericolo" aria-labelledby="titolo-reset"><h2 id="titolo-reset">Cancella tutti i dati</h2>
    <p>Elimina movimenti, scadenze, saldo e archivio da questo browser. Ti verrà chiesta una doppia conferma.</p>
    <button class="button distruttivo" type="button" data-action="cancella-tutto">Cancella tutti i dati</button>
  </section>
  <p class="nota-piccola centrato">Versione ${escapeHtml(CLIENT_SHELL)}</p>`;
}
function suIosNonInstallato() {
  const ua = String(navigator.userAgent ?? '');
  return /iPhone|iPad|iPod/.test(ua) && navigator.standalone !== true;
}
function salvaProfilo() {
  const nome = valoreCampo('#profilo-nome');
  commit(d => impostaProfilo(d, nome, todayIso()), { messaggio: nome.trim() ? 'Nome salvato.' : 'Nome rimosso.' });
}

// ---- Shell ----------------------------------------------------------------
// Ogni render sostituisce tutta la pagina: senza intervento il focus tornerebbe al body e chi usa tastiera
// o lettore di schermo ripartirebbe dall'inizio. Si ricorda il controllo attivo (id oppure i suoi data-*) e
// lo si rimette sullo stesso controllo; se non c'è più (es. riga pagata) va sul contenuto principale.
// Cambiando scheda il focus va al titolo della nuova pagina.
let vistaMostrata = null;
const valoreAttributo = v => String(v).replace(/\\/g, '\\\\').replace(/"/g, '\\"');
function focusDaRicordare() {
  const attivo = document.activeElement;
  if (!attivo || typeof attivo.closest !== 'function' || !attivo.closest('#app, .toast')) return null;
  // Il toast sparisce con il render (es. «Annulla»): si va al contenuto principale.
  if (attivo.closest('.toast')) return { selettore: null };
  if (attivo.id) return { selettore: `[id="${valoreAttributo(attivo.id)}"]` };
  const voci = Object.entries(attivo.dataset ?? {});
  if (!voci.some(([k]) => k === 'action')) return { selettore: null };
  return { selettore: voci.map(([k, v]) => `[data-${k.replace(/[A-Z]/g, c => `-${c.toLowerCase()}`)}="${valoreAttributo(v)}"]`).join('') };
}
function metti(elemento) {
  if (!elemento?.focus) return;
  if (!/^(BUTTON|INPUT|SELECT|TEXTAREA|A|SUMMARY)$/.test(elemento.tagName ?? '') && !elemento.hasAttribute?.('tabindex')) elemento.setAttribute('tabindex', '-1');
  elemento.focus({ preventScroll: true });
}
function barraAree() {
  const attiva = AREE.find(a => a.viste.includes(vista))?.id;
  const bottoni = AREE.map(a => {
    const corrente = a.id === attiva ? ' aria-current="page"' : '';
    if (a.id === 'nuovo') return `<button type="button" class="scheda scheda-nuovo" data-action="nuovo" aria-label="Nuovo movimento" aria-haspopup="dialog"><span class="nuovo-cerchio">${icona(a.icona)}</span></button>`;
    return a.voci
      ? `<button type="button" class="scheda" data-action="area" data-area="${a.id}" aria-expanded="${areaAperta === a.id}" aria-controls="sottomenu"${corrente}>${icona(a.icona)}<span>${a.etichetta}</span></button>`
      : `<button type="button" class="scheda" data-action="vista" data-vista="${a.viste[0]}"${corrente}>${icona(a.icona)}<span>${a.etichetta}</span></button>`;
  }).join('');
  const aperta = AREE.find(a => a.id === areaAperta);
  const attributi = v => Object.entries(v.dati ?? {}).map(([k, valore]) => ` data-${k}="${escapeHtml(valore)}"`).join('');
  const menu = aperta ? `<button type="button" class="sottomenu-sfondo" data-action="chiudi-area" aria-label="Chiudi il menu ${escapeHtml(aperta.etichetta)}" tabindex="-1"></button>
    <div class="sottomenu" id="sottomenu" role="group" aria-label="${escapeHtml(aperta.etichetta)}"><p class="sottomenu-titolo" aria-hidden="true">${escapeHtml(aperta.etichetta)}</p>
      <ul>${aperta.voci.map(v => `<li><button type="button" class="sottomenu-voce" data-action="${v.azione}"${attributi(v)}><span>${escapeHtml(v.testo)}</span><span aria-hidden="true">›</span></button></li>`).join('')}</ul></div>` : '';
  return `<nav class="schede" aria-label="Aree">${bottoni}</nav>${menu}`;
}
let focusSottomenu = false;
function chiudiArea({ fuoco = true } = {}) {
  const id = areaAperta;
  areaAperta = null;
  storiaTogli('area');
  render();
  if (fuoco && id) document.querySelector(`[data-action="area"][data-area="${id}"]`)?.focus();
}
function render() {
  const fuoco = focusDaRicordare(), cambioVista = vistaMostrata !== null && vistaMostrata !== vista;
  vistaMostrata = vista;
  const contenuto = { home: vistaHome, acqua: vistaAcqua, scadenze: vistaScadenze, report: vistaReport, impostazioni: vistaImpostazioni }[vista]();
  // Col foglio o una domanda aperti il resto della pagina è inerte: tastiera e lettore di schermo restano lì.
  const inerte = foglio || dialogo ? ' inert' : '';
  app.innerHTML = `<header class="testata"${inerte}><span class="marchio" aria-hidden="true">S</span><span class="nome-app">Scadenzario</span>${dati.profilo ? `<span class="profilo">${escapeHtml(dati.profilo.nome)}</span>` : ''}<button type="button" class="icon-button impostazioni" data-action="vista" data-vista="impostazioni" aria-label="Impostazioni"${vista === 'impostazioni' ? ' aria-current="page"' : ''}>${icona('impostazioni')}</button></header>
  <div class="barra-aree"${inerte}>${barraAree()}</div>
  ${dati.esempio ? `<p class="banner-esempio" role="note"${inerte}><span>Stai usando <strong>dati di esempio</strong>.</span> <button class="text-button" type="button" data-action="esci-esempio">Inizia con i tuoi dati</button></p>` : ''}
  <main class="contenuto vista-${vista}"${inerte}>${pagamentoAperto ? pannelloPagamento() : ''}${contenuto}</main>
  ${foglio ? `<div class="foglio-sfondo" data-action="chiudi-foglio" aria-hidden="true"${dialogo ? ' inert' : ''}></div><div class="foglio" role="dialog" aria-modal="true" aria-labelledby="titolo-foglio"${dialogo ? ' inert' : ''}>${foglio === 'impegno' ? foglioImpegno() : foglioMovimento()}</div>` : ''}
  ${dialogo ? finestraDialogo() : ''}`;
  document.documentElement?.classList?.toggle('con-foglio', Boolean(foglio || dialogo));
  if (foglio) document.querySelector('.chips-riga [aria-pressed="true"]')?.scrollIntoView?.({ block: 'nearest', inline: 'nearest' });
  if (dialogo && focusDialogo) metti(document.querySelector('#dialogo-campo') ?? document.querySelector(dialogo.distruttivo ? '#dialogo-annulla' : '#dialogo-scelta-0'));
  else if (foglio && focusImporto) document.querySelector(foglio === 'impegno' ? '#impegno-nome' : '#importo')?.focus();
  else if (fuocoForzato !== null) metti((fuocoForzato && document.querySelector(fuocoForzato)) || document.querySelector('main.contenuto'));
  else if (foglio && fuoco && !fuoco.selettore) metti(document.querySelector('#titolo-foglio'));
  else if (cambioVista) metti(document.querySelector('main.contenuto h1') ?? document.querySelector('main.contenuto'));
  else if (fuoco) metti((fuoco.selettore && document.querySelector(fuoco.selettore)) || document.querySelector('main.contenuto'));
  if (focusSottomenu) document.querySelector('.sottomenu-voce')?.focus();
  focusImporto = false; focusSottomenu = false; focusDialogo = false; fuocoForzato = null;
}
class ErroreOrologio extends Error {
  constructor(ultima) { super('Orologio del dispositivo indietro'); this.ultima = ultima; }
}
let avvisoOrologio = false;
function renderFatalError(error) {
  const orologio = error instanceof ErroreOrologio;
  const spiegazione = orologio
    ? `<p>Questo dispositivo segna il <strong>${escapeHtml(dataBreve(dataOrologio()))}</strong>, ma i dati salvati arrivano al <strong>${escapeHtml(dataBreve(error.ultima))}</strong>: la data del dispositivo sembra indietro.</p><p>Controlla data, ora e fuso orario nelle impostazioni del dispositivo, poi riapri l’app.</p>`
    : `<p>${escapeHtml(error.message)}.</p>`;
  app.innerHTML = `<main class="contenuto"><section class="card"><h1>Non riesco ad aprire i dati</h1>${spiegazione}<p>I dati salvati non sono stati modificati.</p>
    <div class="azioni"><button class="button primario" type="button" data-action="esporta-grezzi">Esporta i dati salvati</button>${orologio ? '' : '<button class="button" type="button" data-action="scegli-backup">Ripristina da backup</button>'}</div>
    <p class="nota-piccola">«Esporta i dati salvati» scarica una copia di quello che c’è in questo browser, così com’è${orologio ? '' : '. «Ripristina da backup» sostituisce questi dati: usalo solo con un backup più recente'}.</p></section></main>`;
}
// Copia dei dati salvati così come sono, anche se non si riescono ad aprire: nulla viene modificato.
function esportaGrezzi() {
  let testo = null;
  try { testo = localStorage.getItem(CHIAVE_ARCHIVIO); } catch { /* storage non leggibile */ }
  if (testo === null) { showToast('Nessun dato salvato in questo browser.', true); return; }
  let contenuto;
  try { const grezzo = JSON.parse(testo); contenuto = oggettoSemplice(grezzo) ? { app: 'Scadenzario', esportatoIl: new Date().toISOString(), ...grezzo } : { app: 'Scadenzario', testoOriginale: testo }; }
  catch { contenuto = { app: 'Scadenzario', testoOriginale: testo }; }
  scarica(`scadenzario-dati-salvati-${dataOrologio()}.json`, contenuto);
  showToast('Copia dei dati salvati esportata.');
}
const oggettoSemplice = v => v !== null && typeof v === 'object' && !Array.isArray(v);
function vai(destinazione) {
  if (destinazione === 'registra') { apriFoglio(); return; }
  if (destinazione !== vista) storiaAggiungi({ vista: destinazione });
  vista = destinazione;
  render();
  window.scrollTo?.(0, 0);
}
// ---- App per iPhone e Android (Capacitor) -----------------------------------
// Lo stesso codice gira come PWA e dentro l'app nativa. Nell'app Capacitor espone i plugin nativi in
// window.Capacitor.Plugins: nessun import, nessun bundler. Nel browser queste funzioni non fanno nulla.
function nativa() { return window.Capacitor?.isNativePlatform?.() === true; }
function pluginNativo(nome) { return nativa() ? window.Capacitor?.Plugins?.[nome] ?? null : null; }
function doveStannoIDati() { return nativa() ? 'su questo telefono' : 'in questo browser'; }
// Vibrazione leggera quando un movimento o un pagamento è salvato (solo app nativa).
function vibra() { pluginNativo('Haptics')?.impact?.({ style: 'LIGHT' })?.catch?.(() => {}); }
// Promemoria: si ricalcolano dopo ogni modifica e a ogni apertura; quelli vecchi si tolgono sempre.
let timerPromemoria = null, promemoriaInCorso = Promise.resolve();
function programmaPromemoria() {
  if (!pluginNativo('LocalNotifications')) return;
  clearTimeout(timerPromemoria);
  timerPromemoria = setTimeout(() => { promemoriaInCorso = promemoriaInCorso.then(aggiornaPromemoria); }, 400);
}
function adessoLocale() {
  const t = new Date(), due = n => String(n).padStart(2, '0');
  return `${t.getFullYear()}-${due(t.getMonth() + 1)}-${due(t.getDate())}T${due(t.getHours())}:${due(t.getMinutes())}`;
}
async function aggiornaPromemoria() {
  const notifiche = pluginNativo('LocalNotifications');
  if (!notifiche) return;
  try {
    const { notifications: inAttesa = [] } = await notifiche.getPending();
    if (inAttesa.length) await notifiche.cancel({ notifications: inAttesa.map(n => ({ id: n.id })) });
    if (!dati.promemoria || (await notifiche.checkPermissions()).display !== 'granted') return;
    const elenco = promemoriaDaProgrammare(dati, todayIso(), adessoLocale());
    if (elenco.length) await notifiche.schedule({ notifications: elenco.map(v => ({ id: v.id, title: v.titolo, body: v.testo, schedule: { at: new Date(v.quando) }, extra: { vista: v.vista } })) });
  } catch (error) {
    console.warn('Promemoria non aggiornati:', error?.message ?? error);
  }
}
async function attivaPromemoria(attivi) {
  const notifiche = pluginNativo('LocalNotifications');
  if (!notifiche) return;
  if (attivi) {
    let permesso = 'denied';
    try { permesso = (await notifiche.requestPermissions()).display; } catch { /* permesso non chiesto */ }
    if (permesso !== 'granted') { showToast('Le notifiche sono bloccate: attivale per Scadenzario nelle impostazioni del telefono.', true); return; }
  }
  commit(d => impostaPromemoria(d, attivi, todayIso()), { messaggio: attivi ? `Promemoria attivi: ti avviso il giorno prima di ogni pagamento, alle ${ORA_PROMEMORIA_SCADENZE}.` : 'Promemoria spenti.' });
}
function avviaApp() {
  const notifiche = pluginNativo('LocalNotifications');
  // Tocco su un promemoria: si apre la pagina giusta (Scadenze o Acqua alla gola).
  notifiche?.addListener?.('localNotificationActionPerformed', evento => {
    const destinazione = evento?.notification?.extra?.vista;
    if (VISTE.includes(destinazione)) { areaAperta = null; if (foglio) { resetBozza(); chiudiFoglioStato(); } vai(destinazione); }
  });
  programmaPromemoria();
  // Ritorno all'app (anche il giorno dopo): data, quadro e promemoria si aggiornano.
  document.addEventListener('visibilitychange', () => { if (!document.hidden) { render(); programmaPromemoria(); } });
}
function sezionePromemoria() {
  if (!pluginNativo('LocalNotifications')) return '';
  return `<section class="card" aria-labelledby="titolo-promemoria"><h2 id="titolo-promemoria">Promemoria</h2>
    <button type="button" class="chip chip-larga" data-action="promemoria" aria-pressed="${dati.promemoria === true}">Avvisami il giorno prima di ogni pagamento (alle ${ORA_PROMEMORIA_SCADENZE})</button>
    <p class="nota-piccola">Un avviso per giorno, con quanto pagare; e la sera dello stipendio, se il mese ha ancora qualcosa da mettere da parte. Le notifiche sono calcolate su questo telefono: nessun dato esce dall'app.</p></section>`;
}
// ---- Tasto Indietro (Android) e gesto di ritorno ---------------------------
// Ogni pagina, sottomenu o foglio aperto è un passo nella cronologia: Indietro chiude prima il foglio
// o il sottomenu, poi torna alla pagina precedente; dalla prima pagina esce dall'app come di consueto.
// Un sottomenu o un foglio sostituisce il proprio passo quando porta altrove, così non restano passi vuoti.
let popDaIgnorare = 0;
function storiaAggiungi(passo) {
  const h = window.history;
  if (!h?.pushState) return;
  try {
    const stato = { scadenzario: true, ...passo, vista: passo.vista ?? vista };
    if (h.state?.area || (h.state?.foglio && !passo.foglio)) h.replaceState(stato, ''); else h.pushState(stato, '');
  } catch { /* cronologia non disponibile: Indietro esce dall'app */ }
}
function storiaTogli(tipo) {
  const h = window.history;
  if (!h?.state?.[tipo]) return;
  try { popDaIgnorare++; h.back(); } catch { popDaIgnorare--; }
}
function suIndietro(event) {
  if (popDaIgnorare > 0) { popDaIgnorare--; return; }
  if (dialogo) {
    // La domanda non ha un passo suo: Indietro la chiude e rimette il passo che il browser ha tolto.
    try { window.history?.pushState?.({ scadenzario: true, vista, ...(foglio ? { foglio: true } : {}) }, ''); } catch { /* cronologia non disponibile */ }
    rispondiDialogo(null);
    return;
  }
  if (foglio) { chiudiFoglio(); return; }
  if (areaAperta) { chiudiArea(); return; }
  const destinazione = VISTE.includes(event.state?.vista) ? event.state.vista : 'home';
  if (destinazione === vista) return;
  if (bozza.modificaId !== null || bozza.modificaRicorrenzaId !== null) resetBozza();
  vista = destinazione;
  render();
  window.scrollTo?.(0, 0);
}

function handleClick(event) {
  const button = event.target.closest?.('[data-action]');
  if (!button) return;
  const { action, id, tipo, categoria, gruppo, chiave, vista: destinazione, delta, mesi } = button.dataset;
  if (action === 'dialogo-annulla') { rispondiDialogo(null); return; }
  if (action === 'dialogo-scelta') {
    // Con un campo la scelta principale è l'invio del modulo (anche con Invio sulla tastiera).
    if (dialogo?.campo && button.dataset.indice === '0') return;
    const scelta = dialogo?.scelte[Number(button.dataset.indice)];
    if (scelta) rispondiDialogo(scelta.valore);
    return;
  }
  if (action === 'area') {
    const area = AREE.find(a => a.id === button.dataset.area && a.voci);
    if (!area || areaAperta === area.id) { chiudiArea(); return; }
    if (!areaAperta) storiaAggiungi({ area: true });
    areaAperta = area.id; focusSottomenu = true; render();
    return;
  }
  if (action === 'chiudi-area') { chiudiArea(); return; }
  // Qualsiasi voce o altra azione chiude il sottomenu (il render dell'azione lo toglie).
  areaAperta = null;
  switch (action) {
    case 'nuovo':
      // Nuovo movimento: sempre una spesa di oggi (il caso più frequente); l'ultima categoria resta proposta.
      resetBozza({ tieniTipo: false }); apriFoglio();
      break;
    case 'chiudi-foglio': chiudiFoglio(); break;
    case 'data-rapida': bozza.data = button.dataset.giorni === '1' ? ieri(todayIso()) : todayIso(); render(); break;
    case 'piu-opzioni': piuOpzioni = true; fuocoForzato = '[id="nota"]'; render(); break;
    case 'sezione':
      if (VISTE.includes(destinazione)) {
        if (bozza.modificaId !== null || bozza.modificaRicorrenzaId !== null) resetBozza();
        vai(destinazione);
        const titolo = /^titolo-[a-z-]+$/.test(button.dataset.sezione ?? '') ? document.querySelector(`#${button.dataset.sezione}`) : null;
        if (titolo) { titolo.scrollIntoView?.({ block: 'start' }); metti(titolo); }
      }
      break;
    case 'vista':
      if (destinazione === 'registra') apriFoglio();
      else if (VISTE.includes(destinazione)) {
        if (bozza.modificaId !== null || bozza.modificaRicorrenzaId !== null) resetBozza();
        vai(destinazione);
      }
      break;
    case 'tipo':
      if (TIPI.includes(tipo)) { bozza.tipo = tipo; if (!TIPI_RICORRENZA.includes(tipo)) bozza.ripete = 0; focusImporto = !bozza.importo; render(); }
      break;
    case 'categoria':
      bozza.categoria[gruppoCategoria(bozza.tipo)] = categoria; focusImporto = !bozza.importo; render();
      break;
    case 'ripete':
      bozza.ripete = CADENZE.some(([n]) => n === Number(mesi)) ? Number(mesi) : 0; render();
      break;
    case 'prima-pagata': bozza.primaPagata = !bozza.primaPagata; render(); break;
    case 'nel-piano': bozza.nelPiano = !bozza.nelPiano; render(); break;
    case 'nuova-spesa-futura': apriFoglio('impegno'); break;
    case 'libera-fondo': {
      const r = dati.ricorrenze.find(x => x.id === id);
      if (r) { const idMov = nuovoId(); commitAnnullabile(d => liberaFondo(d, id, todayIso(), idMov), d => eliminaMovimento(d, idMov, todayIso()), `Rimesso nel saldo l’avanzo di ${r.titolo}.`); }
      break;
    }
    case 'nuova-categoria': nuovaCategoria(GRUPPI_CATEGORIE.includes(gruppo) ? gruppo : gruppoCategoria(bozza.tipo)); break;
    case 'rimuovi-categoria':
      if (GRUPPI_CATEGORIE.includes(gruppo)) commit(d => rimuoviCategoria(d, gruppo, categoria, todayIso()), { messaggio: 'Categoria rimossa.' });
      break;
    case 'annulla-modifica': chiudiFoglio(); break;
    case 'modifica': apriModifica(id); break;
    case 'elimina': elimina(id); break;
    case 'annulla':
      if (annullaUltima) {
        const annulla = annullaUltima;
        annullaUltima = null;
        toastElement.hidden = true;
        commit(d => annulla(d), { messaggio: 'Operazione annullata.' });
      }
      break;
    case 'periodo': if (PERIODI.includes(Number(mesi))) { periodo = Number(mesi); render(); } break;
    case 'azioni-riga': rigaAperta = rigaAperta === button.dataset.riga ? null : button.dataset.riga; render(); break;
    case 'pagata': pagamentoAperto = null; pagata(id, chiave); vibra(); break;
    case 'promemoria': attivaPromemoria(dati.promemoria !== true); break;
    case 'paga': if (dati.ricorrenze.some(r => r.id === id && r.pagaCon)) { if (foglio) { resetBozza(); chiudiFoglioStato(); } pagamentoAperto = id; render(); window.scrollTo?.(0, 0); } break;
    case 'chiudi-pagamento': pagamentoAperto = null; render(); break;
    case 'copia': copiaNegliAppunti(button.dataset.valore ?? '', button.dataset.etichetta ?? 'Il dato'); break;
    case 'apri-qr':
      // Anche dalla Home: il foglio «Nuova spesa futura» con il pannello del QR aperto.
      pannelloQr = true;
      if (foglio === 'impegno') render(); else apriFoglio('impegno');
      break;
    case 'chiudi-qr': pannelloQr = false; render(); break;
    case 'leggi-qr': usaQr(valoreCampo('#qr-testo')); break;
    case 'usa-avviso': usaCodiciAvviso(); break;
    case 'togli-pagacon': bozzaImpegno.pagaCon = null; render(); break;
    case 'rimuovi-pagacon': {
      const r = dati.ricorrenze.find(x => x.id === id);
      if (r?.pagaCon) conferma({ titolo: 'Rimuovere i dati di pagamento?', testo: `La scadenza «${r.titolo}» resta; spariscono solo i codici per pagare.`, scelte: [{ etichetta: 'Rimuovi', valore: true }], distruttivo: true },
        () => commit(d => modificaRicorrenza(d, id, { pagaCon: null }, todayIso()), { messaggio: `Dati di pagamento rimossi da ${r.titolo}.` }));
      break;
    }
    case 'salta': salta(id, chiave); break;
    case 'correggi-saldo': confronto = null; modificaConto = true; contoNegativo = (saldoInBanca(dati) ?? 0) < 0; vai('home'); document.querySelector('#saldo')?.focus(); break;
    case 'annulla-conto': modificaConto = false; contoNegativo = false; render(); break;
    case 'saldo-negativo': contoNegativo = !contoNegativo; render(); break;
    case 'fondi-sul-conto': if (['si', 'no'].includes(button.dataset.valore)) impostaSceltaFondi(button.dataset.valore === 'si'); break;
    case 'chiudi-nel-saldo': confermaGiaNelSaldo(); break;
    case 'usa-importo': usaImporto(); break;
    case 'rimanda': rimanda(); break;
    case 'pianifica-suggerita': case 'ignora-suggerita': if (chiave) pianificaSuggerita(chiave, action === 'ignora-suggerita'); break;
    case 'annulla-rimando': rimanda(true); break;
    case 'apri-imprevisti': formImprevisti = true; render(); document.querySelector('#imp-obiettivo')?.focus(); break;
    case 'annulla-imprevisti': formImprevisti = false; render(); break;
    case 'togli-imprevisti': {
      const prima = dati.imprevisti;
      if (prima) commitAnnullabile(d => togliImprevisti(d, todayIso()), d => ({ ...d, imprevisti: prima }), `Il fondo imprevisti non riceve più quote: i ${euro(fondoDiNome(prima.fondo))} restano nel fondo.`);
      break;
    }
    case 'importo-scadenza': case 'importo-serie': if (button.dataset.chiave) importoScadenza(id, button.dataset.chiave, button.dataset.action === 'importo-serie'); break;
    case 'quote-costanti': if (['si', 'no'].includes(button.dataset.valore)) commit(d => impostaQuoteCostanti(d, button.dataset.valore === 'si', todayIso()), { messaggio: button.dataset.valore === 'si' ? 'Cifra costante: una sola quota al mese per tutti gli impegni.' : 'Quote per scadenza.' }); break;
    case 'accantona':
      resetBozza({ tieniTipo: false }); bozza.tipo = 'risparmio'; vai('registra');
      break;
    case 'registra-tipo':
      if (['spesa', 'entrata'].includes(tipo)) { resetBozza({ tieniTipo: false }); bozza.tipo = tipo; vai('registra'); }
      break;
    case 'nuova-scadenza':
    case 'nuova-entrata':
      resetBozza({ tieniTipo: false }); bozza.tipo = action === 'nuova-entrata' ? 'entrata' : 'spesa'; bozza.ripete = 1; bozza.primaPagata = false; vai('registra');
      break;
    case 'mese-acqua': {
      const prossimo = spostaMese(meseAcqua, Number(delta) < 0 ? -1 : 1), n = mesiTra(meseDi(todayIso()), prossimo);
      if (n >= 0 && n < MESI_FABBISOGNO) { meseAcqua = prossimo; render(); }
      break;
    }
    case 'scelta-mese': if (['accantona', 'solo-spese'].includes(button.dataset.modo)) sceltaMese(button.dataset.modo); break;
    case 'mese-acqua-corrente': meseAcqua = meseDi(todayIso()); render(); break;
    case 'accantona-piano': accantonaPiano(); break;
    case 'accantona-impegno': accantonaPiano(id); break;
    case 'prepara-impegno': {
      const r = dati.ricorrenze.find(x => x.id === id);
      if (r) commit(d => preparaImpegno(d, id, todayIso()), { messaggio: `Nel piano: ${r.titolo}. Quota calcolata qui sotto.` });
      break;
    }
    case 'togli-impegno': {
      const r = dati.ricorrenze.find(x => x.id === id);
      if (!r) break;
      const nelFondo = fondoDi(dati, id);
      const togli = libera => {
        const idPrelievo = libera ? nuovoId() : null;
        return commit(d => togliImpegno(d, id, todayIso(), idPrelievo), { messaggio: `Tolto dal piano: ${r.titolo}.${libera ? ` ${euro(nelFondo)} tornati nel saldo.` : nelFondo > 0 ? ` ${euro(nelFondo)} restano nel fondo.` : ''}`, dopo: chiudiSerieInModifica });
      };
      // Con denaro nel fondo si sceglie esplicitamente: rimetterlo nel saldo oppure lasciarlo nel fondo.
      conferma({ titolo: `Togliere «${r.titolo}» dal piano?`, testo: 'Resta una scadenza normale, senza quota da accantonare.', scelte: [{ etichetta: 'Togli dal piano', valore: true }] }, () => {
        if (nelFondo <= 0) return togli(false);
        chiedi({ titolo: `Cosa fare dei ${euro(nelFondo)} messi da parte?`, scelte: [{ etichetta: 'Rimettili nel saldo', valore: 'libera' }, { etichetta: 'Lasciali nel fondo', valore: 'tieni' }], annulla: 'Non togliere' },
          scelta => { if (scelta) togli(scelta === 'libera'); });
      });
      break;
    }
    case 'ripete-impegno': if (CADENZE_IMPEGNO.some(([n]) => n === Number(mesi))) { bozzaImpegno.ripete = Number(mesi); render(); } break;
    case 'categoria-impegno': bozzaImpegno.categoria = categoria; render(); break;
    case 'confronta-banca': confronto = { fase: 'inserisci' }; modificaConto = false; contoNegativo = (saldoAttuale(dati) ?? 0) < 0; vai('home'); document.querySelector('#banca')?.focus(); break;
    case 'annulla-confronto': confronto = null; contoNegativo = false; render(); break;
    case 'allinea': if (['conferma', 'differenza', 'saldo'].includes(button.dataset.modo)) allinea(button.dataset.modo); break;
    case 'modifica-ricorrenza': apriModificaRicorrenza(id); break;
    case 'termina-ricorrenza': {
      const r = dati.ricorrenze.find(x => x.id === id);
      if (r) conferma({ titolo: `Terminare «${r.titolo}»?`, testo: 'Le scadenze future spariscono; pagamenti e storico restano.', scelte: [{ etichetta: 'Termina', valore: true }], distruttivo: true },
        () => commit(d => terminaRicorrenza(d, id, todayIso()), { messaggio: `Terminata: ${r.titolo}.`, dopo: chiudiSerieInModifica }));
      break;
    }
    case 'elimina-ricorrenza': {
      const r = dati.ricorrenze.find(x => x.id === id);
      if (r) commitAnnullabile(d => eliminaRicorrenza(d, id, todayIso()), d => aggiungiRicorrenza(d, r, todayIso()), `Eliminata: ${r.titolo}.`, chiudiSerieInModifica);
      break;
    }
    case 'mese': meseReport = spostaMese(meseReport, Number(delta) < 0 ? -1 : 1); render(); break;
    case 'mese-corrente': meseReport = meseDi(todayIso()); render(); break;
    case 'filtra': filtroCategoria = categoria ? categoria : null; render(); break;
    case 'esporta': exportBackup(); break;
    case 'carica-esempio': caricaEsempio(); break;
    case 'esci-esempio': esciEsempio(); break;
    case 'scegli-backup': backupFileInput?.click(); break;
    case 'cancella-tutto': cancellaTutto(); break;
    case 'installa':
      if (deferredInstallPrompt) { deferredInstallPrompt.prompt(); deferredInstallPrompt = null; render(); }
      break;
    case 'esporta-conflitto': exportConflictDraft(); break;
    case 'esporta-grezzi': esportaGrezzi(); break;
    case 'ricarica':
      conferma({ titolo: 'Ricaricare i dati più recenti?', testo: 'I campi non salvati andranno persi.', scelte: [{ etichetta: 'Ricarica', valore: true }] }, () => window.location.reload());
      break;
    case 'applica-aggiornamento':
      reloadApproved = true;
      if (updateRegistration?.waiting) updateRegistration.waiting.postMessage({ type: 'ACTIVATE_SHELL' });
      else window.location.reload();
      break;
    default: break;
  }
}
function handleSubmit(event) {
  event.preventDefault();
  if (event.target.id === 'form-dialogo') { if (dialogo?.campo) rispondiDialogo(valoreCampo('#dialogo-campo')); return; }
  if (event.target.id === 'form-movimento') salvaMovimento();
  else if (event.target.id === 'form-conto') salvaConto();
  else if (event.target.id === 'form-banca') salvaBanca();
  else if (event.target.id === 'form-impegno') salvaImpegno();
  else if (event.target.id === 'form-imprevisti') salvaImprevisti();
  else if (event.target.id === 'form-profilo') salvaProfilo();
}
function handleInput(event) {
  const id = event.target?.id;
  if (id === 'dialogo-campo' && dialogo?.campo) dialogo.campo.valore = event.target.value;
  else if (id === 'importo') bozza.importo = event.target.value;
  else if (id === 'data') bozza.data = event.target.value || null;
  else if (id === 'nota') bozza.nota = event.target.value;
  else if (id === 'fine') bozza.fine = event.target.value;
  else if (id === 'aumento') bozza.aumento = event.target.value;
  else if (id === 'impegno-nome') bozzaImpegno.nome = event.target.value;
  else if (id === 'impegno-importo') bozzaImpegno.importo = event.target.value;
  else if (id === 'impegno-data') bozzaImpegno.data = event.target.value;
  else if (id === 'impegno-gia') bozzaImpegno.gia = event.target.value;
}

function showUpdateReady(registration = updateRegistration) {
  updateRegistration = registration;
  updateNotice.hidden = false;
  updateNotice.innerHTML = '<strong>Nuova versione pronta.</strong> I dati non cambiano. <button class="text-button" type="button" data-action="applica-aggiornamento">Aggiorna ora</button>';
}
function registerServiceWorker() {
  if (nativa() || !('serviceWorker' in navigator) || !window.isSecureContext) return;
  // Alla prima installazione il worker prende il controllo senza versione precedente: non è un aggiornamento.
  let hadController = Boolean(navigator.serviceWorker.controller);
  navigator.serviceWorker.addEventListener('controllerchange', () => {
    if (reloadApproved) window.location.reload(); else if (hadController) showUpdateReady();
    hadController = true;
  });
  navigator.serviceWorker.addEventListener('message', event => {
    if (event.data?.type === 'SCADENZARIO_SHELL_READY' && event.data.shell !== CLIENT_SHELL) showUpdateReady();
  });
  navigator.serviceWorker.register('./service-worker.js', { updateViaCache: 'none' }).then(registration => {
    updateRegistration = registration;
    if (registration.waiting) showUpdateReady(registration);
    registration.addEventListener('updatefound', () => {
      const worker = registration.installing;
      worker?.addEventListener('statechange', () => { if (worker.state === 'installed' && navigator.serviceWorker.controller) showUpdateReady(registration); });
    });
  }).catch(error => {
    console.warn('Service worker non registrato:', error.message);
  });
}

document.addEventListener('click', handleClick);
document.addEventListener('keydown', event => {
  if (event.key !== 'Escape') return;
  if (dialogo) { event.preventDefault?.(); rispondiDialogo(null); } else if (foglio) { event.preventDefault?.(); chiudiFoglio(); } else if (areaAperta) { event.preventDefault?.(); chiudiArea(); }
});
window.addEventListener('popstate', suIndietro);
// Tastiera virtuale su iPhone: la pagina non si accorcia, quindi il foglio si alza di quanto la tastiera copre
// (su Android lo fa il browser, con interactive-widget=resizes-content nel viewport).
function aggiornaTastiera() {
  const vv = window.visualViewport;
  if (!vv) return;
  const coperto = Math.max(0, Math.round(window.innerHeight - vv.height - vv.offsetTop));
  document.documentElement?.style?.setProperty('--tastiera', `${coperto}px`);
}
window.visualViewport?.addEventListener('resize', aggiornaTastiera);
window.visualViewport?.addEventListener('scroll', aggiornaTastiera);
// <details> non fa bubbling di «toggle»: si ascolta in cattura, così l'apertura resta dopo un ridisegno.
document.addEventListener('toggle', event => {
  const id = event.target?.id ?? '';
  if (id === 'dettagli-saldo') dettagliSaldoAperti = event.target.open;
  else if (id.startsWith('piega-')) { if (event.target.open) piegheAperte.add(id); else piegheAperte.delete(id); }
}, true);
document.addEventListener('submit', handleSubmit);
document.addEventListener('input', handleInput);
document.addEventListener('change', event => { const file = event.target?.id === 'qr-foto' ? event.target.files?.[0] : null; if (file) leggiFotoQr(file); });
backupFileInput?.addEventListener('change', () => { const file = backupFileInput.files?.[0]; if (file) restoreBackup(file); });
window.addEventListener('beforeinstallprompt', event => {
  event.preventDefault();
  deferredInstallPrompt = event;
  if (vista === 'impostazioni') render();
});
window.addEventListener('appinstalled', () => { deferredInstallPrompt = null; showToast('Scadenzario è stato installato.'); });
window.addEventListener('storage', event => {
  if (event.key !== CHIAVE_ARCHIVIO && event.key !== null) return;
  try {
    if (localStorage.getItem(CHIAVE_ARCHIVIO) !== archivio.firma) showStorageProblem('I dati sono cambiati in un’altra scheda. Salvataggi bloccati: ricarica per vedere i dati aggiornati.', true);
  } catch (error) { showStorageProblem(`Archivio non leggibile: ${error.message}`); }
});

// Scorciatoie dell'app installata (manifest): ./?vista=acqua apre direttamente quella scheda.
function vistaIniziale() {
  try {
    const richiesta = new URLSearchParams(window.location?.search ?? '').get('vista');
    if (VISTE.includes(richiesta)) vista = richiesta;
    else if (richiesta === 'registra') { foglio = 'movimento'; focusImporto = true; }
  } catch { /* indirizzo non leggibile: si resta sulla Home */ }
}
try {
  vistaIniziale();
  loadSavedState();
  try { window.history?.replaceState?.({ scadenzario: true, vista }, ''); if (foglio) window.history?.pushState?.({ scadenzario: true, vista, foglio: true }, ''); } catch { /* senza cronologia */ }
  render();
  if (avvisoOrologio) showToast(`La data di questo dispositivo è indietro rispetto ai dati: l’app usa il ${dataBreve(todayIso())} finché il calendario non lo raggiunge.`);
} catch (error) {
  renderFatalError(error);
}
registerServiceWorker();
avviaApp();
