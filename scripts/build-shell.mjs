// Bundle senza dipendenze: anche il worker legacy riceve una UI autosufficiente.
// Sorgenti: planning.js (motore e migrazione v1–v3), movimenti.js (modello v5), archivio.js (salvataggio locale), esempio.js (dati di prova), app-source.js, index.template.html, styles.css.
// Generati: index.html (CSS e runtime in linea, CSP con hash), app.js, assets/shell/, service-worker.js.
import { readFile, writeFile, mkdir, readdir, unlink } from 'node:fs/promises';
import { createHash } from 'node:crypto';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
const root = path.dirname(path.dirname(fileURLToPath(import.meta.url)));
const read = file => readFile(path.join(root, file), 'utf8');
const sha = value => createHash('sha256').update(value).digest('hex');
const [planning, movimenti, archivio, esempio, app, css, html, template] = await Promise.all(['planning.js', 'movimenti.js', 'archivio.js', 'esempio.js', 'app-source.js', 'styles.css', 'index.template.html', 'scripts/service-worker.template.js'].map(read));
const body = html.match(/<body>([\s\S]*?)<\/body>/)?.[1];
if (!body) throw new Error('Markup shell assente.');
const strip = source => source.replace(/^import .* from '\.\/(?:planning|movimenti|archivio|esempio)\.js';\r?\n/gm, '').replace(/^export /gm, '');
const id = sha([planning, movimenti, archivio, esempio, app, css, body].join('\0')).slice(0, 20);
const bootstrap = `// Generato: modificare app-source.js, archivio.js, esempio.js, movimenti.js, planning.js, index.template.html e styles.css.\nconst SHELL_ID = ${JSON.stringify(id)};\nif (typeof document !== 'undefined' && document.head) {\n  document.querySelectorAll('link[rel="stylesheet"], style[data-scadenzario-shell]').forEach(node => node.remove());\n  const style = document.createElement('style');\n  style.dataset.scadenzarioShell = SHELL_ID;\n  style.textContent = ${JSON.stringify(css)};\n  document.head.append(style);\n  document.body.innerHTML = ${JSON.stringify(body)};\n  document.documentElement.dataset.scadenzarioShell = SHELL_ID;\n}\n`;
const bundle = bootstrap + strip(planning) + '\n' + strip(movimenti) + '\n' + strip(archivio) + '\n' + strip(esempio) + '\n' + strip(app);
if (/^import |^export /m.test(bundle)) throw new Error('Il runtime deve essere autosufficiente.');
const runtime = `runtime-${sha(bundle).slice(0, 20)}.js`;
const directory = path.join(root, 'assets/shell');
await mkdir(directory, { recursive: true });
for (const old of await readdir(directory)) if (/^runtime-[a-f0-9]+\.js$/.test(old) && old !== runtime) await unlink(path.join(directory, old));
await Promise.all([writeFile(path.join(root, 'app.js'), bundle), writeFile(path.join(directory, runtime), bundle)]);
const inline = bundle.replace(/<\/script/gi, '<\\/script');
const runtimeTag = `<!-- SCADENZARIO_RUNTIME_START --><script type="module" data-scadenzario-runtime="${id}">${inline}</script><!-- SCADENZARIO_RUNTIME_END -->`;
let index = html.replace(/<script src="\.\/app\.js" type="module"><\/script>/, () => runtimeTag);
if (!index.includes('data-scadenzario-runtime=')) throw new Error('Entrypoint HTML non trovato nel template.');
const styleTag = `<style data-scadenzario-shell="${id}">${css}</style>`;
index = index.replace(/<link rel="stylesheet" href="\.\/styles\.css">/, () => styleTag);
if (!index.includes(styleTag)) throw new Error('Foglio di stile non trovato nel template.');
// CSP: solo lo script in linea di questa build (hash), nessuna rete esterna, nessun frame o plugin.
// style-src consente 'unsafe-inline' per le larghezze delle barre (attributi style) e lo stile iniettato da app.js.
const scriptHash = createHash('sha256').update(inline).digest('base64');
const csp = [`default-src 'self'`, `script-src 'self' 'sha256-${scriptHash}'`, `style-src 'self' 'unsafe-inline'`, `img-src 'self' data: blob:`,
  `connect-src 'self'`, `manifest-src 'self'`, `worker-src 'self'`, `object-src 'none'`, `base-uri 'none'`, `form-action 'none'`].join('; ');
if (!index.includes('<!-- __CSP__ -->')) throw new Error('Segnaposto CSP non trovato nel template.');
index = index.replace('<!-- __CSP__ -->', () => `<meta http-equiv="Content-Security-Policy" content="${csp}">`);
await writeFile(path.join(root, 'index.html'), index);
const paths = ['./index.html', './app.js', `./assets/shell/${runtime}`, './styles.css', './planning.js', './movimenti.js', './manifest.webmanifest', './icons/icon.svg', './icons/icon-192.png', './icons/icon-512.png'];
const release = { shell: id, runtime: `./assets/shell/${runtime}`, files: await Promise.all(paths.map(async file => ({ path: file, sha256: sha(await readFile(path.join(root, file))) }))) };
release.id = sha(JSON.stringify(release)).slice(0, 20);
await writeFile(path.join(directory, 'release.json'), JSON.stringify(release, null, 2) + '\n');
await writeFile(path.join(root, 'service-worker.js'), template.replace('__SHELL_RELEASE__', JSON.stringify(release, null, 2)));
console.info(`Shell coerente generata: ${id}.`);
