// Moduli del prodotto, nell'ordine in cui entrano nel bundle (app-source.js per ultimo).
// Unica fonte per la build (build-shell.mjs) e per i test di integrazione: aggiungere qui i nuovi moduli.
export const MODULI = ['planning.js', 'qr.js', 'pagamenti.js', 'movimenti.js', 'archivio.js', 'esempio.js', 'promemoria.js'];
export const INTERFACCIA = 'app-source.js';
// Le import tra moduli locali spariscono nel bundle (un unico script): resta solo il codice.
export const IMPORT_LOCALE = /^import \{([^}]*)\} from '\.\/([a-z-]+)\.js';\r?\n?/gm;
