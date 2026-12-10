// Generato da build-shell: cache sigillata, mai aggiornata asset per asset.
const RELEASE = {
  "shell": "d83404aa90c17d9e5439",
  "runtime": "./assets/shell/runtime-ab8acc498d6b10b4ee96.js",
  "files": [
    {
      "path": "./index.html",
      "sha256": "e971e9787938125b4fb122d4fcaced68cf0a27a2d70c2eb0fdce42e79d866955"
    },
    {
      "path": "./app.js",
      "sha256": "ab8acc498d6b10b4ee96d72330e7ac742ad0187057aab1da301b25229604ecc1"
    },
    {
      "path": "./assets/shell/runtime-ab8acc498d6b10b4ee96.js",
      "sha256": "ab8acc498d6b10b4ee96d72330e7ac742ad0187057aab1da301b25229604ecc1"
    },
    {
      "path": "./styles.css",
      "sha256": "d5efe2fa4fca0c536934b8054b9d7de7860da4f687bba44cb497288bcb68f7e9"
    },
    {
      "path": "./planning.js",
      "sha256": "2f304f5c75bf1a28c2e831488200fd1134ae150bb146b8532e53eac42a27b542"
    },
    {
      "path": "./movimenti.js",
      "sha256": "cac95805abf3319d5fbf2f5702c8398231027414cfbb71f6d167936b3e793f28"
    },
    {
      "path": "./manifest.webmanifest",
      "sha256": "14464c757ed81111fca0baff321736486b0d4722cc1fadf29ac5547bd1e42222"
    },
    {
      "path": "./icons/icon.svg",
      "sha256": "3431a6d8021862dba8ddc22f0fdf07456fae935389931b994883cd910633223d"
    },
    {
      "path": "./icons/icon-192.png",
      "sha256": "6f27ef33cacda4a4d219d6b8455bd235459ecb893aad798a9c6bcb70bcdc69e9"
    },
    {
      "path": "./icons/icon-512.png",
      "sha256": "30998c80710334d4df0b51cc8f707ccbb638d9bf5a65ca87477414978fcf2b9a"
    }
  ],
  "id": "622b15ba4cdf2ad33f23"
};
const CACHE_NAME = `scadenzario-shell-v18-${RELEASE.id}`;
const marker = new URL('./.shell-complete', self.registration.scope).href;
const absolute = path => new URL(path, self.registration.scope).href;
const critical = new Set(RELEASE.files.map(file => absolute(file.path)));
async function digest(bytes) {
  return [...new Uint8Array(await crypto.subtle.digest('SHA-256', bytes))].map(n => n.toString(16).padStart(2, '0')).join('');
}
self.addEventListener('install', event => {
  event.waitUntil((async () => {
    // Nessuna cache attiva è modificata durante fetch o verifica.
    const responses = await Promise.all(RELEASE.files.map(async file => {
      const response = await fetch(new Request(absolute(file.path), { cache: 'no-store', credentials: 'same-origin' }));
      if (!response.ok || response.type === 'opaque' || await digest(await response.clone().arrayBuffer()) !== file.sha256) throw new Error(`Shell incompleta o non coerente: ${file.path}`);
      return [absolute(file.path), response];
    }));
    const existed = await caches.has(CACHE_NAME);
    const cache = await caches.open(CACHE_NAME);
    try {
      await Promise.all(responses.map(([url, response]) => cache.put(url, response)));
      await cache.put(marker, new Response(RELEASE.id));
    } catch (error) {
      if (!existed) await caches.delete(CACHE_NAME);
      throw error;
    }
    // Il worker attende il consenso del client o la chiusura delle vecchie schede.
  })());
});
self.addEventListener('message', event => {
  if (event.data?.type === 'ACTIVATE_SHELL') event.waitUntil(self.skipWaiting());
});
self.addEventListener('activate', event => {
  event.waitUntil((async () => {
    const cache = await caches.open(CACHE_NAME);
    if (await (await cache.match(marker))?.text() !== RELEASE.id) throw new Error('Shell non sigillata.');
    // Le cache precedenti restano disponibili per le schede legacy ancora aperte.
    await self.clients.claim();
    for (const client of await self.clients.matchAll({ type: 'window', includeUncontrolled: true })) client.postMessage({ type: 'SCADENZARIO_SHELL_READY', shell: RELEASE.shell });
  })());
});
self.addEventListener('fetch', event => {
  if (event.request.method !== 'GET') return;
  const url = new URL(event.request.url);
  if (url.origin !== self.location.origin || url.pathname.includes('/api/')) return;
  if (event.request.mode === 'navigate') {
    event.respondWith(caches.open(CACHE_NAME).then(cache => cache.match(absolute('./index.html'))).then(response => response || Promise.reject(new Error('Shell offline incompleta.'))));
  } else if (critical.has(url.href)) {
    event.respondWith(caches.open(CACHE_NAME).then(cache => cache.match(url.href)).then(response => response || Promise.reject(new Error('Asset della shell non disponibile.'))));
  } else {
    // Dati non appartenenti alla shell: nessuna sostituzione della cache sigillata.
    event.respondWith(fetch(event.request).catch(() => caches.match(event.request)));
  }
});
