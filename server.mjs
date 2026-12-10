// Server statico locale per provare la PWA (solo file pubblici, nessuna API).
import { createServer } from 'node:http';
import { readFile, stat } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const projectDirectory = path.dirname(fileURLToPath(import.meta.url));
const publicRootFiles = new Set(['app.js', 'planning.js', 'movimenti.js', 'index.html', 'manifest.webmanifest', 'service-worker.js', 'styles.css']);
const publicDirectories = new Set(['assets', 'icons']);
const mimeTypes = {
  '.css': 'text/css; charset=utf-8',
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.png': 'image/png',
  '.svg': 'image/svg+xml',
  '.webmanifest': 'application/manifest+json; charset=utf-8',
};

async function serveStatic(pathname, response) {
  let decodedPath;
  try { decodedPath = decodeURIComponent(pathname); } catch { response.writeHead(400).end('Percorso non valido.'); return; }
  const relativePath = decodedPath === '/' ? 'index.html' : decodedPath.replace(/^\/+/, '');
  const resolvedPath = path.resolve(projectDirectory, relativePath);
  const relativeResolvedPath = path.relative(projectDirectory, resolvedPath);
  const pathParts = relativeResolvedPath.split(path.sep);
  if (relativeResolvedPath.startsWith('..') || path.isAbsolute(relativeResolvedPath)
    || pathParts.some(part => part.startsWith('.'))
    || (!publicRootFiles.has(pathParts[0]) && !publicDirectories.has(pathParts[0]))) {
    response.writeHead(404).end('Risorsa non trovata.');
    return;
  }
  try {
    if (!(await stat(resolvedPath)).isFile()) { response.writeHead(404).end('Risorsa non trovata.'); return; }
    const body = await readFile(resolvedPath);
    response.writeHead(200, {
      'cache-control': 'no-cache',
      'content-length': body.length,
      'content-type': mimeTypes[path.extname(resolvedPath).toLowerCase()] ?? 'application/octet-stream',
      'x-content-type-options': 'nosniff',
    });
    response.end(body);
  } catch (error) {
    if (error.code === 'ENOENT' || error.code === 'EISDIR') { response.writeHead(404).end('Risorsa non trovata.'); return; }
    console.error(`[http] Lettura file non riuscita: ${error.message}`);
    response.writeHead(500).end('Errore nella lettura della risorsa.');
  }
}

const server = createServer(async (request, response) => {
  if (request.method !== 'GET' && request.method !== 'HEAD') { response.writeHead(405, { allow: 'GET, HEAD' }).end('Metodo non consentito.'); return; }
  await serveStatic(new URL(request.url, 'http://localhost').pathname, response);
});

const port = Number(process.env.PORT ?? 4173);
const host = process.env.HOST ?? '127.0.0.1';
if (!Number.isInteger(port) || port < 1 || port > 65535) throw new Error('PORT deve essere un numero tra 1 e 65535.');
server.listen(port, host, () => console.info(`Scadenzario disponibile su http://${host}:${port}`));
for (const signal of ['SIGINT', 'SIGTERM']) process.on(signal, () => server.close(() => process.exit(0)));
