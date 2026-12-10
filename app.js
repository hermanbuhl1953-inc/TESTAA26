// Generato: modificare app-source.js, movimenti.js, planning.js, index.html e styles.css.
const SHELL_ID = "e329e6ac9a1ff78c245f";
if (typeof document !== 'undefined' && document.head) {
  document.querySelectorAll('link[rel="stylesheet"], style[data-scadenzario-shell]').forEach(node => node.remove());
  const style = document.createElement('style');
  style.dataset.scadenzarioShell = SHELL_ID;
  style.textContent = "/* Scadenzario: una colonna mobile-first, tema chiaro e scuro dal sistema, nessuna animazione. */\n:root {\n  color-scheme: light;\n  --pagina: #f6f5f1;\n  --superficie: #ffffff;\n  --tenue: #eef1f5;\n  --testo: #14202c;\n  --testo-2: #56636f;\n  --linea: #dfe3e8;\n  --bordo-campo: #7b8794;\n  --primario: #0a2540;\n  --su-primario: #ffffff;\n  --fuoco: #2f6fb3;\n  --spesa: #a8331f;\n  --entrata: #17613f;\n  --risparmio: #1f5fae;\n  --errore: #a8261b;\n  --errore-sfondo: #fbe9e7;\n  --serie-spese: #f47230;\n  --serie-risparmio: #257de0;\n  --traccia: #e7eaee;\n  --raggio: 12px;\n  font-family: system-ui, -apple-system, 'Segoe UI', sans-serif;\n  font-size: 16px;\n  line-height: 1.45;\n  color: var(--testo);\n  background: var(--pagina);\n}\n@media (prefers-color-scheme: dark) {\n  :root {\n    color-scheme: dark;\n    --pagina: #121a22;\n    --superficie: #1b2530;\n    --tenue: #24303c;\n    --testo: #eef2f6;\n    --testo-2: #a6b2bd;\n    --linea: #2e3b48;\n    --bordo-campo: #8593a1;\n    --primario: #9cc7ff;\n    --su-primario: #0b1622;\n    --fuoco: #9cc7ff;\n    --spesa: #ff9a85;\n    --entrata: #7fd6a6;\n    --risparmio: #8fbcff;\n    --errore: #ff9a8f;\n    --errore-sfondo: #3a1f1c;\n    --serie-spese: #e76624;\n    --serie-risparmio: #338ced;\n    --traccia: #2a3642;\n  }\n}\n\n* { box-sizing: border-box; }\nhtml, body { margin: 0; }\nbody { min-height: 100vh; background: var(--pagina); }\nh1, h2, h3, p { margin: 0; }\nh1 { font-size: 1.35rem; }\nh2 { font-size: 1.02rem; margin-bottom: .75rem; }\nh3 { font-size: .9rem; color: var(--testo-2); margin: .75rem 0 .4rem; font-weight: 600; }\nbutton, input { font: inherit; color: inherit; }\n:focus-visible { outline: 3px solid var(--fuoco); outline-offset: 2px; }\n.visually-hidden { position: absolute; width: 1px; height: 1px; overflow: hidden; clip: rect(0 0 0 0); white-space: nowrap; }\n.avvio { padding: 2rem; text-align: center; color: var(--testo-2); }\n\n/* Struttura */\n.app { max-width: 1120px; margin: 0 auto; padding-bottom: calc(76px + env(safe-area-inset-bottom)); }\n.testata { display: flex; align-items: center; gap: .6rem; padding: .75rem 1rem; }\n.marchio { display: grid; place-items: center; width: 32px; height: 32px; border-radius: 9px; background: var(--primario); color: var(--su-primario); font-weight: 700; }\n.nome-app { font-weight: 700; }\n.profilo { margin-left: auto; color: var(--testo-2); font-size: .9rem; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; max-width: 50%; }\n.schede { position: fixed; z-index: 5; left: 0; right: 0; bottom: 0; display: grid; grid-template-columns: repeat(3, 1fr); background: var(--superficie); border-top: 1px solid var(--linea); padding-bottom: env(safe-area-inset-bottom); }\n.scheda { min-height: 56px; border: 0; background: none; font-weight: 600; color: var(--testo-2); cursor: pointer; }\n.scheda[aria-current=\"page\"] { color: var(--primario); box-shadow: inset 0 3px 0 var(--primario); }\n.contenuto { display: grid; gap: 1rem; padding: 0 1rem 1rem; }\n.vista-registra { max-width: 600px; margin: 0 auto; }\n.card { background: var(--superficie); border: 1px solid var(--linea); border-radius: var(--raggio); padding: 1rem; min-width: 0; }\n.centrato { text-align: center; }\n.vuoto { color: var(--testo-2); }\n.nota-piccola { color: var(--testo-2); font-size: .85rem; margin-top: .75rem; }\n\n/* Controlli: tutti almeno 44px, nessuna dipendenza da hover */\n.button { min-height: 48px; padding: 0 1.1rem; border-radius: 10px; border: 1px solid var(--bordo-campo); background: var(--superficie); font-weight: 600; cursor: pointer; }\n.button.primario { background: var(--primario); color: var(--su-primario); border-color: var(--primario); }\n.button.distruttivo { border-color: var(--errore); color: var(--errore); }\n.text-button { min-height: 44px; padding: 0 .5rem; border: 0; background: none; color: var(--primario); font-weight: 600; text-decoration: underline; cursor: pointer; }\n.icon-button { min-width: 44px; min-height: 44px; border: 1px solid var(--linea); border-radius: 10px; background: var(--superficie); font-size: 1.35rem; line-height: 1; cursor: pointer; }\n.azioni { display: flex; flex-wrap: wrap; gap: .6rem; }\n.azioni .button { flex: 1 1 auto; }\n.campo { display: grid; gap: .3rem; font-size: .9rem; color: var(--testo-2); min-width: 0; }\n.campo input { min-height: 48px; width: 100%; padding: 0 .75rem; border: 1px solid var(--bordo-campo); border-radius: 10px; background: var(--superficie); color: var(--testo); }\n.errore { color: var(--errore); font-weight: 600; min-height: 0; }\n.errore:empty { display: none; }\n\n/* Registra */\n.registra { display: grid; gap: 1rem; }\n.tipo-toggle { display: grid; grid-template-columns: repeat(3, 1fr); gap: 4px; padding: 4px; background: var(--tenue); border-radius: 12px; }\n.tipo { min-height: 52px; border: 0; border-radius: 9px; background: none; font-weight: 700; color: var(--testo-2); cursor: pointer; }\n.tipo[aria-pressed=\"true\"] { background: var(--superficie); box-shadow: 0 0 0 2px currentColor inset; }\n.tipo-spesa[aria-pressed=\"true\"] { color: var(--spesa); }\n.tipo-risparmio[aria-pressed=\"true\"] { color: var(--risparmio); }\n.tipo-entrata[aria-pressed=\"true\"] { color: var(--entrata); }\n.campo-importo { display: grid; gap: .3rem; font-size: .9rem; color: var(--testo-2); }\n.campo-importo input { width: 100%; min-height: 72px; padding: 0 1rem; font-size: 2.2rem; font-weight: 700; font-variant-numeric: tabular-nums; border: 2px solid var(--bordo-campo); border-radius: 12px; background: var(--superficie); color: var(--testo); }\n.chips { display: flex; flex-wrap: wrap; gap: .5rem; border: 0; margin: 0; padding: 0; list-style: none; }\n.chips legend { font-size: .9rem; color: var(--testo-2); margin-bottom: .4rem; padding: 0; }\n.chip { min-height: 44px; padding: 0 .95rem; border-radius: 999px; border: 1px solid var(--bordo-campo); background: var(--superficie); font-weight: 600; cursor: pointer; }\n.chip[aria-pressed=\"true\"] { background: var(--primario); color: var(--su-primario); border-color: var(--primario); }\n.chip-nuova { border-style: dashed; color: var(--testo-2); }\n.chip-statica { display: inline-flex; align-items: center; gap: .1rem; padding-right: 0; cursor: default; }\n.chip-x { min-width: 44px; min-height: 44px; border: 0; background: none; font-size: 1.2rem; color: var(--testo-2); cursor: pointer; }\n.riga-campi { display: grid; gap: .75rem; }\n\n/* Movimenti */\n.movimenti { list-style: none; margin: 0; padding: 0; }\n.movimento { display: flex; align-items: center; gap: .5rem; border-top: 1px solid var(--linea); }\n.movimento:first-child { border-top: 0; }\n.mov-apri { flex: 1; min-width: 0; min-height: 56px; display: flex; align-items: center; gap: .75rem; padding: .5rem 0; border: 0; background: none; text-align: left; cursor: pointer; }\n.mov-testo { flex: 1; min-width: 0; display: grid; }\n.mov-cat { font-weight: 600; }\n.mov-dettaglio { color: var(--testo-2); font-size: .85rem; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }\n.mov-importo { font-variant-numeric: tabular-nums; white-space: nowrap; }\n.mov-spesa { color: var(--spesa); }\n.mov-entrata { color: var(--entrata); }\n.mov-risparmio { color: var(--risparmio); }\n.mov-elimina { border-color: transparent; color: var(--testo-2); }\n\n/* Report */\n.mese-nav { display: flex; align-items: center; justify-content: space-between; gap: .5rem; }\n.mese-nav h1 { text-align: center; }\n.report-griglia { display: grid; gap: 1rem; }\n.kpi { display: grid; gap: .75rem; }\n.kpi-voce { display: grid; }\n.kpi-voce span { color: var(--testo-2); font-size: .9rem; }\n.kpi-voce strong { font-size: 1.6rem; font-variant-numeric: tabular-nums; }\n.kpi-voce small { color: var(--testo-2); }\n.kpi-risparmio strong { color: var(--risparmio); }\n.kpi-risparmio.negativo strong { color: var(--spesa); }\n.barre { list-style: none; margin: 0; padding: 0; display: grid; gap: .7rem; }\n.barra-testa { display: flex; justify-content: space-between; gap: .5rem; font-size: .92rem; }\n.barra-valore { color: var(--testo-2); font-variant-numeric: tabular-nums; white-space: nowrap; }\n.barra-traccia { height: 10px; margin-top: .25rem; border-radius: 4px; background: var(--traccia); }\n.barra { height: 100%; border-radius: 0 4px 4px 0; background: var(--serie-spese); }\n.legenda { display: flex; gap: 1rem; font-size: .88rem; color: var(--testo-2); margin-bottom: .4rem; }\n.legenda span { display: inline-flex; align-items: center; gap: .35rem; }\n.campione { display: inline-block; width: 12px; height: 12px; border-radius: 3px; }\n.campione.serie-spese { background: var(--serie-spese); }\n.campione.serie-risparmio { background: var(--serie-risparmio); }\n.grafico { width: 100%; height: auto; display: block; }\n.grafico path.serie-spese { fill: var(--serie-spese); }\n.grafico path.serie-risparmio { fill: var(--serie-risparmio); }\n.grafico .asse-zero { stroke: var(--bordo-campo); stroke-width: 1; }\n.grafico .asse-testo { fill: var(--testo-2); font-size: 11px; }\n.grafico .asse-testo.corrente { fill: var(--testo); font-weight: 700; }\n.grafico .area-tocco { fill: transparent; }\n.tabella-valori { margin-top: .5rem; font-size: .9rem; }\n.tabella-valori summary { min-height: 44px; display: flex; align-items: center; cursor: pointer; color: var(--primario); font-weight: 600; }\n.tabella-valori table { width: 100%; border-collapse: collapse; font-variant-numeric: tabular-nums; }\n.tabella-valori th, .tabella-valori td { padding: .35rem .25rem; border-top: 1px solid var(--linea); text-align: right; }\n.tabella-valori th[scope=\"row\"], .tabella-valori thead th:first-child { text-align: left; font-weight: 500; }\n.filtro { margin-bottom: .5rem; }\n\n/* Impostazioni */\n.riga-form { display: grid; gap: .6rem; }\n.pericolo { border-color: var(--errore); }\n.pericolo p { margin-bottom: .75rem; }\n.card > p + .azioni { margin-top: .75rem; }\n\n/* Avvisi e toast */\n.avviso { position: fixed; z-index: 6; top: .5rem; left: .5rem; right: .5rem; max-width: 640px; margin: 0 auto; padding: .75rem 1rem; border-radius: 10px; background: var(--superficie); border: 1px solid var(--linea); }\n.avviso-errore { background: var(--errore-sfondo); border-color: var(--errore); }\n.toast { position: fixed; z-index: 7; left: 1rem; right: 1rem; bottom: calc(68px + env(safe-area-inset-bottom)); max-width: 560px; margin: 0 auto; display: flex; align-items: center; justify-content: space-between; gap: .75rem; padding: .6rem .6rem .6rem 1rem; border-radius: 10px; background: var(--testo); color: var(--pagina); font-weight: 600; }\n.toast.errore { background: var(--errore); color: #fff; }\n.toast-azione { min-height: 44px; padding: 0 .9rem; border: 1px solid currentColor; border-radius: 8px; background: none; color: inherit; font-weight: 700; cursor: pointer; }\n[hidden] { display: none !important; }\n\n/* Tablet e desktop: navigazione in alto, report su due colonne visibile senza scorrere */\n@media (min-width: 640px) {\n  .riga-campi { grid-template-columns: 180px 1fr; }\n  .riga-form { grid-template-columns: 1fr auto; align-items: end; }\n  .kpi { grid-template-columns: repeat(3, 1fr); }\n}\n@media (min-width: 900px) {\n  .app { padding-bottom: 1rem; }\n  .testata { padding: 1rem 1.5rem .5rem; }\n  .schede { position: static; display: flex; gap: .25rem; max-width: 600px; margin: 0 auto 1rem; padding: 4px; border: 1px solid var(--linea); border-radius: 12px; }\n  .scheda { flex: 1; min-height: 44px; border-radius: 9px; }\n  .scheda[aria-current=\"page\"] { background: var(--primario); color: var(--su-primario); box-shadow: none; }\n  .contenuto { padding: 0 1.5rem 1.5rem; }\n  .report-griglia { grid-template-columns: 1fr 1fr; align-items: start; }\n  .report-griglia .kpi { grid-column: 1 / -1; }\n  .toast { bottom: 1.5rem; }\n}\n";
  document.head.append(style);
  document.body.innerHTML = "\n  <div id=\"app\" class=\"app\"><p class=\"avvio\" role=\"status\">Avvio di Scadenzario…</p></div>\n  <input id=\"backup-file\" class=\"visually-hidden\" type=\"file\" accept=\"application/json,.json\" tabindex=\"-1\" aria-hidden=\"true\">\n";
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

// Modello puro dei movimenti: importi interi in centesimi, date civili ISO, nessun accesso al browser.
// I nomi interni non devono coincidere con quelli di planning.js: il bundle concatena i due moduli.

const SCHEMA_MOVIMENTI = 4;
const TIPI = ['spesa', 'risparmio', 'entrata'];
const ETICHETTE_TIPO = { spesa: 'Spesa', risparmio: 'Risparmio', entrata: 'Entrata' };
const CATEGORIE_PREDEFINITE = Object.freeze({
  spesa: ['Casa', 'Spesa alimentare', 'Trasporti', 'Salute', 'Svago', 'Altro'],
  risparmio: ['Fondo', 'Investimenti'],
  entrata: ['Stipendio', 'Altro'],
});
const LIMITE_CENTS = 1000000000000;
const MAX_MOVIMENTI = 100000;
const MAX_CATEGORIE = 50;
// Categorie del vecchio Scadenzario (chiavi v1–v3) verso le etichette nuove.
const CATEGORIE_V3 = {
  auto: 'Trasporti', casa: 'Casa', fisco: 'Fisco', documenti: 'Documenti', salute: 'Salute', famiglia: 'Famiglia',
  banca: 'Banca e rate', assicurazioni: 'Assicurazioni', abbonamenti: 'Abbonamenti', lavoro: 'Lavoro', altro: 'Altro',
};

function verifica(ok, messaggio) { if (!ok) throw new Error(messaggio); }
function centsValidi(n) { return Number.isSafeInteger(n) && n > 0 && n <= LIMITE_CENTS; }
function oggetto(v) { return v !== null && typeof v === 'object' && !Array.isArray(v); }
function testo(v, max) { return typeof v === 'string' && v.trim().length > 0 && v.length <= max; }
function copia(v) { return JSON.parse(JSON.stringify(v)); }

function categorieIniziali() { return copia(CATEGORIE_PREDEFINITE); }
function datiVuoti() {
  return { schemaVersion: SCHEMA_MOVIMENTI, profilo: null, categorie: categorieIniziali(), movimenti: [], archivioV3: null };
}

function validaMovimento(m) {
  verifica(oggetto(m) && Object.keys(m).every(k => ['id', 'tipo', 'importoCents', 'categoria', 'data', 'nota'].includes(k)), 'Movimento non valido.');
  verifica(testo(m.id, 200), 'Movimento senza identificativo.');
  verifica(TIPI.includes(m.tipo), 'Tipo di movimento non valido.');
  verifica(centsValidi(m.importoCents), 'Importo non valido: deve essere maggiore di zero e sotto il limite.');
  verifica(testo(m.categoria, 40), 'Categoria non valida (massimo 40 caratteri).');
  verifica(validDate(m.data), 'Data non valida.');
  verifica(m.nota === undefined || typeof m.nota === 'string' && m.nota.length <= 200, 'Nota troppo lunga (massimo 200 caratteri).');
}

function validaCategorie(c) {
  verifica(oggetto(c) && Object.keys(c).length === TIPI.length && TIPI.every(t => Array.isArray(c[t])), 'Categorie non valide.');
  for (const tipo of TIPI) {
    const nomi = c[tipo];
    verifica(nomi.length >= 1 && nomi.length <= MAX_CATEGORIE && nomi.every(n => testo(n, 40)), `Categorie ${tipo}: da 1 a ${MAX_CATEGORIE} nomi, massimo 40 caratteri.`);
    verifica(new Set(nomi.map(n => n.toLocaleLowerCase('it'))).size === nomi.length, `Categorie ${tipo} duplicate.`);
  }
}

function validaDati(d, oggi) {
  verifica(oggetto(d) && d.schemaVersion === SCHEMA_MOVIMENTI, 'Versione dati non supportata.');
  verifica(Object.keys(d).every(k => ['schemaVersion', 'profilo', 'categorie', 'movimenti', 'archivioV3'].includes(k)), 'Campo dati non supportato.');
  verifica(d.profilo === null || oggetto(d.profilo) && Object.keys(d.profilo).length === 1 && testo(d.profilo.nome, 60), 'Profilo non valido.');
  validaCategorie(d.categorie);
  verifica(Array.isArray(d.movimenti) && d.movimenti.length <= MAX_MOVIMENTI, 'Elenco movimenti non valido.');
  const ids = new Set();
  for (const m of d.movimenti) {
    validaMovimento(m);
    verifica(!ids.has(m.id), `Movimento duplicato: ${m.id}`);
    ids.add(m.id);
  }
  // L'archivio del vecchio formato resta verificato con il motore originale.
  if (d.archivioV3 !== null) {
    verifica(oggetto(d.archivioV3), 'Archivio precedente non valido.');
    migrate(d.archivioV3, oggi);
  }
}

// Solo i pagamenti e gli incassi effettivi diventano movimenti: previsioni, ricorrenze future,
// completamenti senza importo, saldo e riserva restano intatti in archivioV3.
function movimentiDaV3(v3) {
  const risultato = [];
  const daSerie = (serie, tipo) => {
    for (const s of serie) {
      for (const [chiave, o] of Object.entries(s.overrides)) {
        if (!o.actual) continue;
        const istantanea = s.snapshots?.[chiave] ?? {};
        const titolo = String(o.title ?? istantanea.title ?? istantanea.name ?? s.title ?? s.name ?? '').trim();
        const chiaveCategoria = o.category ?? istantanea.category ?? s.category;
        const m = {
          id: `v3:${tipo === 'entrata' ? 'in:' : ''}${s.id}@${chiave}`.slice(0, 200),
          tipo,
          importoCents: o.actual.amountCents,
          categoria: tipo === 'entrata' ? 'Altro' : CATEGORIE_V3[chiaveCategoria] ?? 'Altro',
          data: o.actual.date,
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

// Accetta dati locali o backup v1, v2, v3 e v4; non modifica l'input.
function migraDati(grezzo, oggi) {
  verifica(oggetto(grezzo), 'Dati non leggibili.');
  if (grezzo.schemaVersion === SCHEMA_MOVIMENTI) {
    const d = copia({ schemaVersion: SCHEMA_MOVIMENTI, profilo: grezzo.profilo ?? null, categorie: grezzo.categorie, movimenti: grezzo.movimenti, archivioV3: grezzo.archivioV3 ?? null });
    validaDati(d, oggi);
    return d;
  }
  verifica([1, 2, 3].includes(grezzo.schemaVersion), 'Versione dati non supportata.');
  const v3 = migrate(grezzo, oggi);
  const archivio = { schemaVersion: v3.schemaVersion, profile: v3.profile ?? null, deadlines: v3.deadlines, planner: v3.planner,
    migrationNotice: v3.migrationNotice ?? '', notificationsEnabled: v3.notificationsEnabled === true,
    notifiedKeys: Array.isArray(v3.notifiedKeys) ? v3.notifiedKeys.filter(k => typeof k === 'string').slice(-500) : [] };
  const d = datiVuoti();
  const nome = typeof v3.profile?.name === 'string' ? v3.profile.name.trim().slice(0, 60) : '';
  d.profilo = nome ? { nome } : null;
  d.movimenti = movimentiDaV3(v3);
  for (const m of d.movimenti) {
    const elenco = d.categorie[m.tipo];
    if (!elenco.some(n => n.toLocaleLowerCase('it') === m.categoria.toLocaleLowerCase('it')) && elenco.length < MAX_CATEGORIE) elenco.push(m.categoria);
  }
  d.archivioV3 = archivio;
  validaDati(d, oggi);
  return d;
}

function riepilogoArchivio(archivio) {
  if (!archivio) return null;
  return { scadenze: archivio.deadlines.length, entratePreviste: archivio.planner.incomes.length };
}

// Operazioni: restituiscono sempre una copia nuova e validata.
function aggiungiMovimento(d, m, oggi) {
  const next = copia(d);
  next.movimenti.push(copia(m));
  validaDati(next, oggi);
  return next;
}
function modificaMovimento(d, m, oggi) {
  const next = copia(d);
  const i = next.movimenti.findIndex(x => x.id === m.id);
  verifica(i >= 0, 'Movimento non trovato: forse è stato eliminato.');
  next.movimenti[i] = copia(m);
  validaDati(next, oggi);
  return next;
}
function eliminaMovimento(d, id, oggi) {
  const next = copia(d);
  const i = next.movimenti.findIndex(x => x.id === id);
  verifica(i >= 0, 'Movimento non trovato.');
  next.movimenti.splice(i, 1);
  validaDati(next, oggi);
  return next;
}
function aggiungiCategoria(d, tipo, nome, oggi) {
  verifica(TIPI.includes(tipo), 'Tipo non valido.');
  const pulito = String(nome ?? '').trim().replace(/\s+/g, ' ');
  verifica(testo(pulito, 40), 'Nome categoria: da 1 a 40 caratteri.');
  verifica(!d.categorie[tipo].some(n => n.toLocaleLowerCase('it') === pulito.toLocaleLowerCase('it')), 'Categoria già presente.');
  const next = copia(d);
  next.categorie[tipo].push(pulito);
  validaDati(next, oggi);
  return next;
}
// I movimenti già registrati mantengono la loro categoria anche se viene tolta dall'elenco.
function rimuoviCategoria(d, tipo, nome, oggi) {
  verifica(TIPI.includes(tipo) && d.categorie[tipo].includes(nome), 'Categoria non trovata.');
  verifica(d.categorie[tipo].length > 1, 'Serve almeno una categoria.');
  const next = copia(d);
  next.categorie[tipo] = next.categorie[tipo].filter(n => n !== nome);
  validaDati(next, oggi);
  return next;
}
function impostaProfilo(d, nome, oggi) {
  const pulito = String(nome ?? '').trim();
  verifica(pulito.length <= 60, 'Nome profilo: massimo 60 caratteri.');
  const next = copia(d);
  next.profilo = pulito ? { nome: pulito } : null;
  validaDati(next, oggi);
  return next;
}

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
function importoPerCampo(cents) {
  return `${Math.floor(cents / 100)},${String(cents % 100).padStart(2, '0')}`;
}
const formatoEuro = new Intl.NumberFormat('it-IT', { style: 'currency', currency: 'EUR' });
function euro(cents) { return formatoEuro.format(cents / 100); }

// Mesi come "AAAA-MM".
function meseDi(data) { return data.slice(0, 7); }
function spostaMese(mese, delta) { return shiftMonth(`${mese}-01`, delta).slice(0, 7); }
const formatoMese = new Intl.DateTimeFormat('it-IT', { month: 'long', year: 'numeric', timeZone: 'UTC' });
const formatoMeseBreve = new Intl.DateTimeFormat('it-IT', { month: 'short', timeZone: 'UTC' });
const dataUtc = mese => new Date(Date.UTC(Number(mese.slice(0, 4)), Number(mese.slice(5, 7)) - 1, 1));
function nomeMese(mese) { const t = formatoMese.format(dataUtc(mese)); return t.charAt(0).toUpperCase() + t.slice(1); }
function nomeMeseBreve(mese) { return formatoMeseBreve.format(dataUtc(mese)).replace('.', ''); }

function somma(a, b) {
  const s = a + b;
  verifica(Number.isSafeInteger(s), 'Totale oltre la precisione disponibile.');
  return s;
}
function movimentiDelMese(movimenti, mese, categoria = null) {
  return movimenti
    .filter(m => meseDi(m.data) === mese && (categoria === null || m.categoria === categoria))
    .sort((a, b) => b.data.localeCompare(a.data) || b.id.localeCompare(a.id));
}
// Risparmio = entrate − spese: comprende i versamenti (risparmio "versato") e ciò che resta "libero".
function riepilogoMese(movimenti, mese) {
  let entrateCents = 0, speseCents = 0, versatiCents = 0;
  const perCategoria = new Map();
  for (const m of movimenti) {
    if (meseDi(m.data) !== mese) continue;
    if (m.tipo === 'entrata') entrateCents = somma(entrateCents, m.importoCents);
    else if (m.tipo === 'risparmio') versatiCents = somma(versatiCents, m.importoCents);
    else {
      speseCents = somma(speseCents, m.importoCents);
      perCategoria.set(m.categoria, somma(perCategoria.get(m.categoria) ?? 0, m.importoCents));
    }
  }
  const risparmioCents = entrateCents - speseCents;
  return {
    mese, entrateCents, speseCents, versatiCents, risparmioCents,
    liberoCents: risparmioCents - versatiCents,
    tassoRisparmio: entrateCents > 0 ? risparmioCents / entrateCents : null,
    categorie: [...perCategoria].map(([categoria, cents]) => ({ categoria, cents }))
      .sort((a, b) => b.cents - a.cents || a.categoria.localeCompare(b.categoria, 'it')),
  };
}
function andamentoMesi(movimenti, meseFinale, quanti = 6) {
  return Array.from({ length: quanti }, (_, i) => {
    const r = riepilogoMese(movimenti, spostaMese(meseFinale, i - quanti + 1));
    return { mese: r.mese, speseCents: r.speseCents, risparmioCents: r.risparmioCents };
  });
}


// Interfaccia a tre viste: Registra, Report, Impostazioni.
// Regola: ogni valore inserito dall'utente o letto dai dati passa da escapeHtml prima di innerHTML.

// Il bootstrap della shell sostituisce il body, non i metadati in head.
function syncThemeColorMetadata() {
  if (!document.head) return;
  document.querySelectorAll('meta[name="theme-color"]').forEach(meta => meta.remove());
  for (const [scheme, content] of [['light', '#f6f5f1'], ['dark', '#121a22']]) {
    const meta = document.createElement('meta');
    meta.name = 'theme-color';
    meta.media = `(prefers-color-scheme: ${scheme})`;
    meta.content = content;
    document.head.append(meta);
  }
}
syncThemeColorMetadata();

const STORAGE_KEY = 'scadenzario.pwa.v4';
// Le chiavi precedenti restano intatte dopo la migrazione: servono per il rollback.
const LEGACY_KEYS = ['scadenzario.pwa.v3', 'scadenzario.pwa.v1'];
// Stesso lock della versione precedente: migrazione e vecchie schede aperte restano serializzate.
const STORAGE_LOCK = 'scadenzario.pwa.v3.writer';
const CLIENT_SHELL = typeof SHELL_ID === 'string' ? SHELL_ID : 'source-test';
const VISTE = [['registra', 'Registra'], ['report', 'Report'], ['impostazioni', 'Impostazioni']];
const LIMITE_BACKUP = 5 * 1024 * 1024;

let dati = datiVuoti();
let storageBaseline = null;
let storageRevision = 0;
let insideStorageLock = 0;
let storageBlocked = false;
let vista = 'registra';
let meseReport = meseDi(todayIso());
let filtroCategoria = null;
let ultimoEliminato = null;
let salvataggioInCorso = false;
let focusImporto = true;
let importSession = 0;
let updateRegistration = null;
let reloadApproved = false;
let deferredInstallPrompt = null;
let toastTimer = null;
const bozza = { tipo: 'spesa', categoria: { spesa: null, risparmio: null, entrata: null }, importo: '', data: null, nota: '', modificaId: null };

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

function todayIso() {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}
function escapeHtml(value) {
  return String(value ?? '').replace(/[&<>"']/g, character => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[character]);
}
const formatoPercento = new Intl.NumberFormat('it-IT', { style: 'percent', maximumFractionDigits: 0 });
const formatoGiorno = new Intl.DateTimeFormat('it-IT', { day: 'numeric', month: 'short', timeZone: 'UTC' });
function dataBreve(iso) { return formatoGiorno.format(new Date(Date.UTC(Number(iso.slice(0, 4)), Number(iso.slice(5, 7)) - 1, Number(iso.slice(8, 10))))); }
function nuovoId() {
  if (typeof globalThis.crypto?.randomUUID === 'function') return globalThis.crypto.randomUUID();
  return `m-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`;
}

function showToast(message, isError = false, azione = null) {
  clearTimeout(toastTimer);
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
  toastTimer = setTimeout(() => { toastElement.hidden = true; }, azione ? 6000 : 3000);
}
function showStorageProblem(message, conflict = false) {
  storageBlocked = true;
  storageNotice.hidden = false;
  storageNotice.innerHTML = `<strong>${escapeHtml(message)}</strong> <button class="text-button" type="button" data-action="esporta-conflitto">Esporta copia locale</button> <button class="text-button" type="button" data-action="ricarica">Ricarica</button>`;
  if (conflict) showToast(message, true);
}

// ---- Archivio locale ------------------------------------------------------
function withStorageLock(action) {
  if (!navigator.locks?.request) {
    showStorageProblem('Salvataggi bloccati: questo browser non offre il blocco sicuro tra schede. Usa un browser aggiornato in HTTPS o localhost.');
    return false;
  }
  try {
    const result = navigator.locks.request(STORAGE_LOCK, { mode: 'exclusive' }, () => {
      insideStorageLock += 1;
      try { return action(); } finally { insideStorageLock -= 1; }
    });
    return result?.then ? result.catch(error => { showStorageProblem(`Salvataggio bloccato: ${error.message}`); return false; }) : result;
  } catch (error) { showStorageProblem(`Salvataggio bloccato: ${error.message}`); return false; }
}
// Soltanto dentro il Web Lock: confronto dell'intero valore salvato più revisione.
function persist() {
  if (!insideStorageLock) throw new Error('Scrittura senza blocco esclusivo non consentita.');
  if (storageBlocked || localStorage.getItem(STORAGE_KEY) !== storageBaseline) throw new Error('Dati aggiornati in un’altra scheda. Ricarica prima di salvare.');
  const revision = storageRevision + 1;
  if (!Number.isSafeInteger(revision)) throw new Error('Revisione dati oltre il limite.');
  const raw = JSON.stringify({ ...dati, storageRevision: revision });
  localStorage.setItem(STORAGE_KEY, raw);
  storageBaseline = raw;
  storageRevision = revision;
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
      if (storageBlocked || localStorage.getItem(STORAGE_KEY) !== storageBaseline) {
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
    dopo();
    render();
    if (messaggio) showToast(messaggio, false, azione);
  });
}
function loadSavedState() {
  const current = localStorage.getItem(STORAGE_KEY);
  storageBaseline = current;
  if (current !== null) {
    const parsed = JSON.parse(current);
    if (!parsed || typeof parsed !== 'object' || parsed.schemaVersion !== SCHEMA_MOVIMENTI || !Number.isSafeInteger(parsed.storageRevision) || parsed.storageRevision < 1) {
      throw new Error('Archivio locale non valido. Nessun dato è stato modificato: puoi ripristinare un backup');
    }
    dati = migraDati(parsed, todayIso());
    storageRevision = parsed.storageRevision;
    return;
  }
  for (const key of LEGACY_KEYS) {
    const raw = localStorage.getItem(key);
    if (raw === null) continue;
    const parsed = JSON.parse(raw);
    if (![1, 2, 3].includes(parsed?.schemaVersion)) throw new Error('Dati della versione precedente non riconosciuti. Nessun dato è stato modificato');
    const migrati = migraDati(parsed, todayIso());
    dati = migrati;
    const esito = withStorageLock(() => {
      if (localStorage.getItem(STORAGE_KEY) !== null) {
        showStorageProblem('Un’altra scheda ha già convertito i dati. Ricarica la pagina: nulla è stato sovrascritto.');
        return false;
      }
      try { dati = migrati; persist(); return true; }
      catch (error) { showStorageProblem(`Conversione non salvata: ${error.message}. I dati precedenti sono intatti.`); return false; }
    });
    afterSave(esito, ok => {
      if (!ok) return;
      render();
      showToast(`Dati precedenti convertiti: ${migrati.movimenti.length} movimenti. Scadenze e previsioni restano nel backup.`);
    });
    return;
  }
}

// ---- Backup ---------------------------------------------------------------
function scarica(nome, contenuto) {
  const url = URL.createObjectURL(new Blob([JSON.stringify(contenuto, null, 2)], { type: 'application/json' }));
  const anchor = document.createElement('a');
  anchor.href = url;
  anchor.download = nome;
  document.body.append(anchor);
  anchor.click();
  anchor.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
function exportBackup() {
  scarica(`scadenzario-backup-${todayIso()}.json`, { app: 'Scadenzario', esportatoIl: new Date().toISOString(), ...dati });
  showToast('Backup JSON esportato.');
}
function exportConflictDraft() {
  scarica(`scadenzario-copia-locale-${todayIso()}.json`, { app: 'Scadenzario', conflictDraft: true, sourceRevision: storageRevision, esportatoIl: new Date().toISOString(), ...dati });
}
async function restoreBackup(file) {
  const session = ++importSession, expected = storageBaseline;
  try {
    if (file.size > LIMITE_BACKUP) throw new Error('backup oltre il limite di 5 MB.');
    const text = await file.text();
    if (session !== importSession) return;
    if (storageBaseline !== expected) throw new Error('i dati sono cambiati durante la lettura. Riprova.');
    const parsed = JSON.parse(text);
    if (parsed?.conflictDraft === true) throw new Error('è una copia di conflitto: confrontala a mano, non può sostituire i dati.');
    if (parsed?.app !== 'Scadenzario') throw new Error('non è un backup Scadenzario.');
    const nuovi = migraDati(parsed, todayIso());
    const archivio = riepilogoArchivio(nuovi.archivioV3);
    if (!window.confirm(`Il backup contiene ${nuovi.movimenti.length} movimenti${archivio ? ` e l’archivio di ${archivio.scadenze} scadenze` : ''}. Sostituire tutti i dati di questo browser?`)) return;
    await commit(() => nuovi, {
      messaggio: 'Backup ripristinato.',
      guardia: () => session === importSession && storageBaseline === expected,
      dopo: () => { resetBozza(); vista = 'report'; meseReport = meseDi(todayIso()); filtroCategoria = null; },
    });
  } catch (error) {
    if (session === importSession) showToast(`Backup non importato: ${error.message}`, true);
  } finally {
    if (session === importSession && backupFileInput) backupFileInput.value = '';
  }
}
function cancellaTutto() {
  if (!window.confirm('Cancellare tutti i movimenti, le categorie e l’archivio da questo browser? Esporta prima un backup se ti serve.')) return;
  if (window.prompt('Per confermare scrivi CANCELLA') !== 'CANCELLA') { showToast('Cancellazione annullata: nessun dato è stato eliminato.'); return; }
  const esito = withStorageLock(() => {
    const precedenti = dati;
    try {
      if (storageBlocked || localStorage.getItem(STORAGE_KEY) !== storageBaseline) { showStorageProblem('Un’altra scheda ha salvato dati più recenti. Cancellazione bloccata.', true); return false; }
      dati = datiVuoti();
      persist();
      for (const key of LEGACY_KEYS) localStorage.removeItem(key);
      return true;
    } catch (error) { dati = precedenti; showToast(`Cancellazione non riuscita: ${error.message}`, true); return false; }
  });
  afterSave(esito, ok => {
    if (!ok) return;
    resetBozza(); vista = 'registra'; focusImporto = true; render(); showToast('Tutti i dati sono stati cancellati.');
  });
}

// ---- Registra -------------------------------------------------------------
function resetBozza() {
  bozza.importo = ''; bozza.data = null; bozza.nota = ''; bozza.modificaId = null;
}
function categoriaScelta(tipo) {
  const elenco = dati.categorie[tipo];
  const scelta = bozza.categoria[tipo];
  if (scelta && (elenco.includes(scelta) || bozza.modificaId !== null)) return scelta;
  return elenco[0];
}
function valoreCampo(selector) { return String(document.querySelector(selector)?.value ?? ''); }
function erroreForm(message) {
  const node = document.querySelector('#errore-movimento');
  if (node) node.textContent = message;
  document.querySelector('#importo')?.focus();
}
function salvaMovimento() {
  if (salvataggioInCorso) return;
  const cents = leggiImporto(valoreCampo('#importo'));
  if (cents === null) { erroreForm('Inserisci un importo maggiore di zero, ad esempio 12,50.'); return; }
  const tipo = bozza.tipo, categoria = categoriaScelta(tipo);
  const nota = valoreCampo('#nota').trim();
  const modifica = bozza.modificaId !== null;
  const movimento = { id: modifica ? bozza.modificaId : nuovoId(), tipo, importoCents: cents, categoria, data: valoreCampo('#data') || todayIso() };
  if (nota) movimento.nota = nota;
  salvataggioInCorso = true;
  const esito = commit(d => (modifica ? modificaMovimento : aggiungiMovimento)(d, movimento, todayIso()), {
    messaggio: `${modifica ? 'Aggiornato' : 'Salvato'}: ${ETICHETTE_TIPO[tipo]} ${euro(cents)} · ${categoria}`,
    dopo: () => { resetBozza(); bozza.categoria[tipo] = categoria; vista = 'registra'; focusImporto = true; },
    errore: erroreForm,
  });
  afterSave(esito, () => { salvataggioInCorso = false; });
}
function apriModifica(id) {
  const m = dati.movimenti.find(x => x.id === id);
  if (!m) return;
  Object.assign(bozza, { tipo: m.tipo, importo: importoPerCampo(m.importoCents), data: m.data, nota: m.nota ?? '', modificaId: m.id });
  bozza.categoria[m.tipo] = m.categoria;
  vista = 'registra';
  focusImporto = true;
  render();
  window.scrollTo?.(0, 0);
}
function elimina(id) {
  const m = dati.movimenti.find(x => x.id === id);
  if (!m) return;
  commit(d => eliminaMovimento(d, id, todayIso()), {
    messaggio: `Eliminato: ${ETICHETTE_TIPO[m.tipo]} ${euro(m.importoCents)}`,
    azione: { action: 'ripristina', label: 'Annulla' },
    dopo: () => { ultimoEliminato = m; if (bozza.modificaId === id) resetBozza(); },
  });
}
function nuovaCategoria(tipo) {
  const nome = window.prompt(`Nome della nuova categoria (${ETICHETTE_TIPO[tipo].toLowerCase()})`);
  if (nome === null || !nome.trim()) return;
  commit(d => aggiungiCategoria(d, tipo, nome, todayIso()), {
    messaggio: 'Categoria aggiunta.',
    dopo: () => { bozza.categoria[tipo] = nome.trim().replace(/\s+/g, ' '); },
  });
}

function listaMovimenti(elenco, vuoto) {
  if (!elenco.length) return `<p class="vuoto">${escapeHtml(vuoto)}</p>`;
  const segno = { spesa: '−', entrata: '+', risparmio: '' };
  return `<ul class="movimenti">${elenco.map(m => `<li class="movimento">
    <button type="button" class="mov-apri" data-action="modifica" data-id="${escapeHtml(m.id)}" aria-label="Modifica: ${escapeHtml(ETICHETTE_TIPO[m.tipo])} ${escapeHtml(m.categoria)} ${escapeHtml(euro(m.importoCents))}">
      <span class="mov-testo"><span class="mov-cat">${escapeHtml(m.categoria)}</span><span class="mov-dettaglio">${escapeHtml(dataBreve(m.data))}${m.tipo !== 'spesa' ? ` · ${escapeHtml(ETICHETTE_TIPO[m.tipo])}` : ''}${m.nota ? ` · ${escapeHtml(m.nota)}` : ''}</span></span>
      <strong class="mov-importo mov-${escapeHtml(m.tipo)}">${segno[m.tipo]}${escapeHtml(euro(m.importoCents))}</strong>
    </button>
    <button type="button" class="icon-button mov-elimina" data-action="elimina" data-id="${escapeHtml(m.id)}" aria-label="Elimina ${escapeHtml(m.categoria)} ${escapeHtml(euro(m.importoCents))}">×</button>
  </li>`).join('')}</ul>`;
}

function vistaRegistra() {
  const oggi = todayIso(), mese = meseDi(oggi);
  const tipo = bozza.tipo, scelta = categoriaScelta(tipo);
  const categorie = dati.categorie[tipo].includes(scelta) ? dati.categorie[tipo] : [...dati.categorie[tipo], scelta];
  const inModifica = bozza.modificaId !== null;
  const recenti = movimentiDelMese(dati.movimenti, mese).slice(0, 10);
  return `<h1 class="visually-hidden">Registra un movimento</h1>
  <form id="form-movimento" class="card registra" novalidate autocomplete="off">
    <div class="tipo-toggle" role="group" aria-label="Tipo di movimento">${TIPI.map(t => `<button type="button" class="tipo tipo-${t}" data-action="tipo" data-tipo="${t}" aria-pressed="${t === tipo}">${ETICHETTE_TIPO[t]}</button>`).join('')}</div>
    <label class="campo-importo" for="importo"><span>Importo in €</span>
      <input id="importo" name="importo" inputmode="decimal" enterkeyhint="done" placeholder="0,00" value="${escapeHtml(bozza.importo)}" aria-describedby="errore-movimento" required></label>
    <fieldset class="chips"><legend>Categoria</legend>${categorie.map(c => `<button type="button" class="chip" data-action="categoria" data-categoria="${escapeHtml(c)}" aria-pressed="${c === scelta}">${escapeHtml(c)}</button>`).join('')}<button type="button" class="chip chip-nuova" data-action="nuova-categoria" data-tipo="${tipo}">+ Nuova</button></fieldset>
    <div class="riga-campi">
      <label class="campo" for="data"><span>Data</span><input id="data" name="data" type="date" value="${escapeHtml(bozza.data ?? oggi)}" required></label>
      <label class="campo" for="nota"><span>Nota (facoltativa)</span><input id="nota" name="nota" maxlength="200" enterkeyhint="done" value="${escapeHtml(bozza.nota)}"></label>
    </div>
    <p class="errore" id="errore-movimento" role="alert"></p>
    <div class="azioni"><button class="button primario" type="submit">${inModifica ? 'Aggiorna movimento' : 'Salva'}</button>${inModifica ? '<button class="button" type="button" data-action="annulla-modifica">Annulla modifica</button>' : ''}</div>
  </form>
  <section class="card" aria-labelledby="titolo-recenti"><h2 id="titolo-recenti">Ultimi movimenti · ${escapeHtml(nomeMese(mese))}</h2>${listaMovimenti(recenti, 'Nessun movimento questo mese.')}</section>`;
}

// ---- Report ---------------------------------------------------------------
function barreCategorie(r) {
  if (!r.categorie.length) return '<p class="vuoto">Nessuna spesa in questo mese.</p>';
  const massimo = r.categorie[0].cents;
  return `<ul class="barre">${r.categorie.map(c => `<li>
    <div class="barra-testa"><span>${escapeHtml(c.categoria)}</span><span class="barra-valore">${escapeHtml(euro(c.cents))} · ${escapeHtml(formatoPercento.format(c.cents / r.speseCents))}</span></div>
    <div class="barra-traccia" aria-hidden="true"><div class="barra" style="width:${Math.max(1, c.cents / massimo * 100).toFixed(1)}%"></div></div>
  </li>`).join('')}</ul>`;
}
// Barra con estremo arrotondato sul dato e base piatta sullo zero.
const arrotonda = v => Math.round(v * 10) / 10;
function percorsoBarra(x0, w0, a, b) {
  const x = arrotonda(x0), w = arrotonda(w0), y0 = arrotonda(a), y1 = arrotonda(b);
  const h = Math.abs(y1 - y0);
  if (h < 0.5) return '';
  const r = Math.min(4, h, w / 2), su = y1 < y0, dir = su ? 1 : -1;
  return `M${x},${y0}V${arrotonda(y1 + dir * r)}Q${x},${y1} ${arrotonda(x + r)},${y1}H${arrotonda(x + w - r)}Q${arrotonda(x + w)},${y1} ${arrotonda(x + w)},${arrotonda(y1 + dir * r)}V${y0}Z`;
}
function graficoMesi(andamento) {
  const W = 320, H = 170, alto = 14, basso = 24, sinistra = 4, destra = 4;
  const valori = andamento.flatMap(m => [m.speseCents, m.risparmioCents]);
  const max = Math.max(1, ...valori), min = Math.min(0, ...valori);
  const scala = (H - alto - basso) / (max - min);
  const y = v => alto + (max - v) * scala;
  const zero = y(0), gruppo = (W - sinistra - destra) / andamento.length, w = Math.min(18, gruppo / 2 - 6);
  const barre = andamento.map((m, i) => {
    const centro = sinistra + gruppo * i + gruppo / 2;
    const spese = percorsoBarra(centro - w - 1, w, zero, y(m.speseCents));
    const risp = percorsoBarra(centro + 1, w, zero, y(m.risparmioCents));
    const etichetta = `${nomeMese(m.mese)}: spese ${euro(m.speseCents)}, risparmio ${euro(m.risparmioCents)}`;
    return `<g><title>${escapeHtml(etichetta)}</title>${spese ? `<path class="serie-spese" d="${spese}"/>` : ''}${risp ? `<path class="serie-risparmio" d="${risp}"/>` : ''}
      <rect class="area-tocco" x="${(centro - gruppo / 2).toFixed(1)}" y="0" width="${gruppo.toFixed(1)}" height="${H}"/>
      <text class="asse-testo${i === andamento.length - 1 ? ' corrente' : ''}" x="${centro.toFixed(1)}" y="${H - 6}" text-anchor="middle">${escapeHtml(nomeMeseBreve(m.mese))}</text></g>`;
  }).join('');
  const tabella = `<details class="tabella-valori"><summary>Mostra i valori</summary><table><thead><tr><th scope="col">Mese</th><th scope="col">Spese</th><th scope="col">Risparmio</th></tr></thead><tbody>${andamento.map(m => `<tr><th scope="row">${escapeHtml(nomeMese(m.mese))}</th><td>${escapeHtml(euro(m.speseCents))}</td><td>${escapeHtml(euro(m.risparmioCents))}</td></tr>`).join('')}</tbody></table></details>`;
  return `<div class="legenda"><span><i class="campione serie-spese"></i>Spese</span><span><i class="campione serie-risparmio"></i>Risparmio</span></div>
  <svg class="grafico" viewBox="0 0 ${W} ${H}" role="img" aria-label="Spese e risparmio degli ultimi 6 mesi; i valori sono nella tabella sotto">
    <text class="asse-testo" x="${sinistra}" y="10">${escapeHtml(euro(max))}</text>
    <line class="asse-zero" x1="0" x2="${W}" y1="${zero.toFixed(1)}" y2="${zero.toFixed(1)}"/>${barre}
  </svg>${tabella}`;
}
function vistaReport() {
  const r = riepilogoMese(dati.movimenti, meseReport);
  const corrente = meseDi(todayIso());
  const delMese = movimentiDelMese(dati.movimenti, meseReport);
  const categorieMese = [...new Set(delMese.map(m => m.categoria))].sort((a, b) => a.localeCompare(b, 'it'));
  if (filtroCategoria !== null && !categorieMese.includes(filtroCategoria)) filtroCategoria = null;
  const elenco = filtroCategoria === null ? delMese : delMese.filter(m => m.categoria === filtroCategoria);
  const tasso = r.tassoRisparmio === null ? 'nessuna entrata registrata' : `${formatoPercento.format(r.tassoRisparmio)} delle entrate`;
  return `<div class="mese-nav">
    <button class="icon-button" type="button" data-action="mese" data-delta="-1" aria-label="Mese precedente">‹</button>
    <h1>${escapeHtml(nomeMese(meseReport))}</h1>
    <button class="icon-button" type="button" data-action="mese" data-delta="1" aria-label="Mese successivo">›</button>
  </div>
  ${meseReport !== corrente ? '<p class="centrato"><button class="text-button" type="button" data-action="mese-corrente">Torna al mese corrente</button></p>' : ''}
  <div class="report-griglia">
    <section class="card kpi" aria-label="Totali del mese">
      <div class="kpi-voce"><span>Entrate</span><strong>${escapeHtml(euro(r.entrateCents))}</strong></div>
      <div class="kpi-voce"><span>Spese</span><strong>${escapeHtml(euro(r.speseCents))}</strong></div>
      <div class="kpi-voce kpi-risparmio${r.risparmioCents < 0 ? ' negativo' : ''}"><span>Risparmio</span><strong>${escapeHtml(euro(r.risparmioCents))}</strong>
        <small>${escapeHtml(tasso)} · versati ${escapeHtml(euro(r.versatiCents))} · liberi ${escapeHtml(euro(r.liberoCents))}</small></div>
    </section>
    <section class="card" aria-labelledby="titolo-categorie"><h2 id="titolo-categorie">Spese per categoria</h2>${barreCategorie(r)}</section>
    <section class="card" aria-labelledby="titolo-andamento"><h2 id="titolo-andamento">Spese e risparmio, ultimi 6 mesi</h2>${graficoMesi(andamentoMesi(dati.movimenti, meseReport))}</section>
    <section class="card" aria-labelledby="titolo-elenco"><h2 id="titolo-elenco">Movimenti del mese</h2>
      ${categorieMese.length > 1 ? `<div class="chips filtro" role="group" aria-label="Filtra per categoria"><button type="button" class="chip" data-action="filtra" data-categoria="" aria-pressed="${filtroCategoria === null}">Tutte</button>${categorieMese.map(c => `<button type="button" class="chip" data-action="filtra" data-categoria="${escapeHtml(c)}" aria-pressed="${c === filtroCategoria}">${escapeHtml(c)}</button>`).join('')}</div>` : ''}
      ${listaMovimenti(elenco, 'Nessun movimento in questo mese.')}
    </section>
  </div>`;
}

// ---- Impostazioni ---------------------------------------------------------
function vistaImpostazioni() {
  const archivio = riepilogoArchivio(dati.archivioV3);
  const titoli = { spesa: 'Spese', risparmio: 'Risparmi', entrata: 'Entrate' };
  return `<h1>Impostazioni</h1>
  <section class="card" aria-labelledby="titolo-profilo"><h2 id="titolo-profilo">Profilo</h2>
    <form id="form-profilo" class="riga-form" novalidate><label class="campo" for="profilo-nome"><span>Nome (facoltativo)</span><input id="profilo-nome" maxlength="60" autocomplete="name" value="${escapeHtml(dati.profilo?.nome ?? '')}"></label><button class="button" type="submit">Salva nome</button></form>
  </section>
  <section class="card" aria-labelledby="titolo-cat"><h2 id="titolo-cat">Categorie</h2>${TIPI.map(t => `<h3>${titoli[t]}</h3>
    <ul class="chips">${dati.categorie[t].map(c => `<li class="chip chip-statica">${escapeHtml(c)}${dati.categorie[t].length > 1 ? `<button type="button" class="chip-x" data-action="rimuovi-categoria" data-tipo="${t}" data-categoria="${escapeHtml(c)}" aria-label="Rimuovi ${escapeHtml(c)}">×</button>` : ''}</li>`).join('')}<li><button type="button" class="chip chip-nuova" data-action="nuova-categoria" data-tipo="${t}">+ Aggiungi</button></li></ul>`).join('')}
    <p class="nota-piccola">Togliere una categoria non modifica i movimenti già registrati.</p>
  </section>
  <section class="card" aria-labelledby="titolo-backup"><h2 id="titolo-backup">Backup</h2>
    <p>I dati restano solo in questo browser: esporta un backup di tanto in tanto.</p>
    <div class="azioni"><button class="button primario" type="button" data-action="esporta">Esporta backup JSON</button><button class="button" type="button" data-action="scegli-backup">Ripristina da backup</button></div>
    ${archivio ? `<p class="nota-piccola">Il backup comprende anche l’archivio del vecchio Scadenzario: ${archivio.scadenze} scadenze e ${archivio.entratePreviste} entrate previste.</p>` : ''}
  </section>
  ${deferredInstallPrompt ? '<section class="card"><h2>Installa</h2><p>Aggiungi Scadenzario alla schermata iniziale per usarlo anche offline.</p><button class="button" type="button" data-action="installa">Installa l’app</button></section>' : ''}
  <section class="card pericolo" aria-labelledby="titolo-reset"><h2 id="titolo-reset">Cancella tutti i dati</h2>
    <p>Elimina movimenti, categorie e archivio da questo browser. Ti verrà chiesta una doppia conferma.</p>
    <button class="button distruttivo" type="button" data-action="cancella-tutto">Cancella tutti i dati</button>
  </section>
  <p class="nota-piccola centrato">Versione ${escapeHtml(CLIENT_SHELL)}</p>`;
}
function salvaProfilo() {
  const nome = valoreCampo('#profilo-nome');
  commit(d => impostaProfilo(d, nome, todayIso()), { messaggio: nome.trim() ? 'Nome salvato.' : 'Nome rimosso.' });
}

// ---- Shell ----------------------------------------------------------------
function render() {
  const contenuto = vista === 'report' ? vistaReport() : vista === 'impostazioni' ? vistaImpostazioni() : vistaRegistra();
  app.innerHTML = `<header class="testata"><span class="marchio" aria-hidden="true">S</span><span class="nome-app">Scadenzario</span>${dati.profilo ? `<span class="profilo">${escapeHtml(dati.profilo.nome)}</span>` : ''}</header>
  <nav class="schede" aria-label="Viste">${VISTE.map(([id, etichetta]) => `<button type="button" class="scheda" data-action="vista" data-vista="${id}"${id === vista ? ' aria-current="page"' : ''}>${etichetta}</button>`).join('')}</nav>
  <main class="contenuto vista-${vista}">${contenuto}</main>`;
  if (focusImporto && vista === 'registra') document.querySelector('#importo')?.focus();
  focusImporto = false;
}
function renderFatalError(error) {
  app.innerHTML = `<main class="contenuto"><section class="card"><h1>Non riesco ad aprire i dati</h1><p>${escapeHtml(error.message)}.</p><p>I dati salvati non sono stati modificati.</p><button class="button primario" type="button" data-action="scegli-backup">Ripristina da backup</button></section></main>`;
}

function handleClick(event) {
  const button = event.target.closest?.('[data-action]');
  if (!button) return;
  const { action, id, tipo, categoria, vista: destinazione, delta } = button.dataset;
  switch (action) {
    case 'vista':
      if (VISTE.some(([v]) => v === destinazione)) { vista = destinazione; focusImporto = destinazione === 'registra'; render(); }
      break;
    case 'tipo':
      if (TIPI.includes(tipo)) { bozza.tipo = tipo; focusImporto = !bozza.importo; render(); }
      break;
    case 'categoria':
      bozza.categoria[bozza.tipo] = categoria; focusImporto = !bozza.importo; render();
      break;
    case 'nuova-categoria': nuovaCategoria(TIPI.includes(tipo) ? tipo : bozza.tipo); break;
    case 'rimuovi-categoria':
      if (TIPI.includes(tipo)) commit(d => rimuoviCategoria(d, tipo, categoria, todayIso()), { messaggio: 'Categoria rimossa.' });
      break;
    case 'annulla-modifica': resetBozza(); focusImporto = true; render(); break;
    case 'modifica': apriModifica(id); break;
    case 'elimina': elimina(id); break;
    case 'ripristina':
      if (ultimoEliminato) {
        const m = ultimoEliminato;
        ultimoEliminato = null;
        toastElement.hidden = true;
        commit(d => aggiungiMovimento(d, m, todayIso()), { messaggio: 'Movimento ripristinato.' });
      }
      break;
    case 'mese': meseReport = spostaMese(meseReport, Number(delta) < 0 ? -1 : 1); render(); break;
    case 'mese-corrente': meseReport = meseDi(todayIso()); render(); break;
    case 'filtra': filtroCategoria = categoria ? categoria : null; render(); break;
    case 'esporta': exportBackup(); break;
    case 'scegli-backup': backupFileInput?.click(); break;
    case 'cancella-tutto': cancellaTutto(); break;
    case 'installa':
      if (deferredInstallPrompt) { deferredInstallPrompt.prompt(); deferredInstallPrompt = null; render(); }
      break;
    case 'esporta-conflitto': exportConflictDraft(); break;
    case 'ricarica':
      if (window.confirm('Ricaricare i dati più recenti? I campi non salvati andranno persi.')) window.location.reload();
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
  if (event.target.id === 'form-movimento') salvaMovimento();
  else if (event.target.id === 'form-profilo') salvaProfilo();
}
function handleInput(event) {
  const id = event.target?.id;
  if (id === 'importo') bozza.importo = event.target.value;
  else if (id === 'data') bozza.data = event.target.value || null;
  else if (id === 'nota') bozza.nota = event.target.value;
}

function showUpdateReady(registration = updateRegistration) {
  updateRegistration = registration;
  updateNotice.hidden = false;
  updateNotice.innerHTML = '<strong>Nuova versione pronta.</strong> I dati non cambiano. <button class="text-button" type="button" data-action="applica-aggiornamento">Aggiorna ora</button>';
}
function registerServiceWorker() {
  if (!('serviceWorker' in navigator) || !window.isSecureContext) return;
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
document.addEventListener('submit', handleSubmit);
document.addEventListener('input', handleInput);
backupFileInput?.addEventListener('change', () => { const file = backupFileInput.files?.[0]; if (file) restoreBackup(file); });
window.addEventListener('beforeinstallprompt', event => {
  event.preventDefault();
  deferredInstallPrompt = event;
  if (vista === 'impostazioni') render();
});
window.addEventListener('appinstalled', () => { deferredInstallPrompt = null; showToast('Scadenzario è stato installato.'); });
window.addEventListener('storage', event => {
  if (event.key !== STORAGE_KEY && event.key !== null) return;
  try {
    if (localStorage.getItem(STORAGE_KEY) !== storageBaseline) showStorageProblem('I dati sono cambiati in un’altra scheda. Salvataggi bloccati: ricarica per vedere i dati aggiornati.', true);
  } catch (error) { showStorageProblem(`Archivio non leggibile: ${error.message}`); }
});

try {
  loadSavedState();
  render();
} catch (error) {
  renderFatalError(error);
}
registerServiceWorker();
