// Service worker: cache sigillata, installazione atomica, aggiornamento solo con consenso, offline completo.
// Ripresi da test/ui/shell-coherence.test.mjs (archiviato); cambia solo la versione della cache (v17).
import test from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import { readFile } from 'node:fs/promises';
import { createHash, webcrypto } from 'node:crypto';
const root = new URL('../../', import.meta.url), origin = 'https://example.test', scope = origin + '/sub/';
const read = name => readFile(new URL(name, root), 'utf8');
const [worker, bundle, index, releaseText] = await Promise.all([
  read('service-worker.js'), read('app.js'), read('index.html'), read('assets/shell/release.json'),
]);
const release = JSON.parse(releaseText), url = path => new URL(path, scope).href;
const sha = bytes => createHash('sha256').update(bytes).digest('hex');
function cacheStorage() {
  const stores = new Map();
  const key = req => typeof req === 'string' ? req : req.url;
  const cache = entries => ({
    async put(req, response) { entries.set(key(req), response.clone()); },
    async match(req) { return entries.get(key(req))?.clone(); },
  });
  return { stores, async has(name) { return stores.has(name); }, async keys() { return [...stores.keys()]; },
    async delete(name) { return stores.delete(name); },
    async open(name) { if (!stores.has(name)) stores.set(name, new Map()); return cache(stores.get(name)); },
    async match(req) { for (const entries of stores.values()) if (entries.has(key(req))) return entries.get(key(req)).clone(); },
  };
}
function workerVM(source, caches, fetch, clients = []) {
  const handlers = {}, status = { skip: 0, claim: 0 };
  const self = { location: { origin }, registration: { scope }, addEventListener(type, handler) { handlers[type] = handler; },
    async skipWaiting() { status.skip += 1; }, clients: { async claim() { status.claim += 1; }, async matchAll() { return clients; } } };
  vm.runInNewContext(source, { self, caches, fetch, URL, Request, Response, crypto: webcrypto, console });
  return { handlers, status,
    lifecycle(type, extra = {}) { let promise; handlers[type]({ ...extra, waitUntil(value) { promise = value; } }); return promise; },
    request(path, mode = 'cors') { let promise; handlers.fetch({ request: { method: 'GET', url: url(path), mode }, respondWith(value) { promise = value; } }); return promise; },
  };
}
const releaseFetch = async req => {
  const path = new URL(req.url).pathname.replace('/sub/', '');
  return new Response(await readFile(new URL(path, root)));
};


test('release: runtime versionato identico ad app compatibilità, tutti gli hash verificabili', async () => {
  assert.equal(await read(release.runtime), bundle); assert.ok(release.runtime.includes(sha(bundle).slice(0, 20)));
  for (const file of release.files) assert.equal(sha(await readFile(new URL(file.path, root))), file.sha256, file.path);
  assert.match(index, new RegExp(`data-scadenzario-runtime="${release.shell}"`));
});
test('install atomica: errore di rete non modifica cache precedente e non attiva worker nuovo', async () => {
  const caches = cacheStorage(), old = await caches.open('scadenzario-shell-v13-cash-report'); await old.put(url('./app.js'), new Response('OLD'));
  const sw = workerVM(worker, caches, req => req.url.endsWith('styles.css') ? Promise.reject(new Error('rete interrotta')) : releaseFetch(req));
  await assert.rejects(sw.lifecycle('install'), /rete interrotta/); assert.equal(await (await old.match(url('./app.js'))).text(), 'OLD');
  assert.equal(sw.status.skip, 0); assert.equal(sw.status.claim, 0); assert.equal(caches.stores.size, 1);
});
test('install atomica: asset 200 ma vecchio/hash diverso rifiutato, nessuna shell mista', async () => {
  const caches = cacheStorage(), old = await caches.open('scadenzario-shell-v13-cash-report'); await old.put(url('./planning.js'), new Response('PLANNING OLD'));
  const sw = workerVM(worker, caches, req => req.url.endsWith('planning.js') ? Promise.resolve(new Response('PLANNING OLD')) : releaseFetch(req));
  await assert.rejects(sw.lifecycle('install'), /non coerente/); assert.equal(caches.stores.size, 1);
  assert.equal(await (await old.match(url('./planning.js'))).text(), 'PLANNING OLD');
});
test('worker nuovo: cache sigillata, consenso prima di skipWaiting, vecchie cache/client conservati', async () => {
  const caches = cacheStorage(), old = await caches.open('scadenzario-shell-v13-cash-report'); await old.put(url('./index.html'), new Response('LEGACY'));
  const messages = [], clients = [{ postMessage(value) { messages.push(value); } }];
  const sw = workerVM(worker, caches, releaseFetch, clients); await sw.lifecycle('install');
  assert.equal(sw.status.skip, 0); await sw.lifecycle('message', { data: { type: 'ACTIVATE_SHELL' } }); assert.equal(sw.status.skip, 1);
  await sw.lifecycle('activate'); assert.equal(sw.status.claim, 1); assert.equal(messages[0].type, 'SCADENZARIO_SHELL_READY');
  assert.equal(await (await old.match(url('./index.html'))).text(), 'LEGACY');
  const offline = workerVM(worker, caches, async () => { throw new Error('offline'); });
  assert.equal(await (await offline.request('./qualsiasi-pagina', 'navigate')).text(), index);
  assert.equal(await (await offline.request(release.runtime)).text(), bundle);
  assert.equal(await (await offline.request('./app.js')).text(), bundle);
});
test('worker attivo non aggiorna singoli asset da rete e API rimangono fuori dalla cache shell', async () => {
  const caches = cacheStorage(), installed = workerVM(worker, caches, releaseFetch); await installed.lifecycle('install');
  let network = 0; const active = workerVM(worker, caches, async () => { network += 1; return new Response('OTHER RELEASE'); });
  assert.equal(await (await active.request('./app.js')).text(), bundle); assert.equal(network, 0);
  assert.equal(active.request('./api/qualsiasi'), undefined); assert.equal(network, 0);
});
test('activate senza sigillo rifiutata, non reclama i client', async () => {
  const sw = workerVM(worker, cacheStorage(), releaseFetch); await assert.rejects(sw.lifecycle('activate'), /non sigillata/); assert.equal(sw.status.claim, 0);
});

test('quota cache durante install: acquisizione parziale rimossa, legacy ancora disponibile', async () => {
  const caches = cacheStorage(), old = await caches.open('scadenzario-shell-v13-cash-report');
  await old.put(url('./app.js'), new Response('OLD'));
  const originalOpen = caches.open.bind(caches);
  caches.open = async name => {
    const cache = await originalOpen(name);
    if (name.startsWith('scadenzario-shell-v17-')) cache.put = async () => { throw new Error('quota cache'); };
    return cache;
  };
  const sw = workerVM(worker, caches, releaseFetch); await assert.rejects(sw.lifecycle('install'), /quota cache/);
  assert.equal(caches.stores.size, 1); assert.equal(await (await old.match(url('./app.js'))).text(), 'OLD'); assert.equal(sw.status.skip, 0);
});
