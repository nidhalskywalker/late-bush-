// Answers from the phone first, so the game opens without internet. The page itself is the exception:
// online it comes fresh, so that a new version is noticed.
importScripts('store.js');
const PAGE = new URL('./', self.registration.scope).href;
const TYPES = {js: 'text/javascript', png: 'image/png', webmanifest: 'application/manifest+json', txt: 'text/plain'};
self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', (e) => e.waitUntil(self.clients.claim()));

async function page(url) {
	const kept = await store.get('page').catch(() => null);
	const saved = () => new Response(kept.text, {headers: {'Content-Type': 'text/html; charset=utf-8'}});
	if (kept && url.searchParams.has('kept')) return saved();
	try {
		const fresh = await fetch(PAGE, {cache: 'no-store', signal: AbortSignal.timeout(kept ? 4000 : 60000)});
		if (fresh.ok || !kept) return fresh;
	} catch (err) {
		if (!kept) throw err;
	}
	return saved();
}

async function file(request, url) {
	const name = url.pathname.split('/').pop();
	const version = url.searchParams.get('v') || ((await store.get('page').catch(() => null)) || {}).version;
	const data = version && await store.get(version + '/' + name).catch(() => null);
	return data ? new Response(data, {headers: {'Content-Type': TYPES[name.split('.').pop()] || 'application/octet-stream'}}) : fetch(request);
}

self.addEventListener('fetch', (e) => {
	const url = new URL(e.request.url);
	if (e.request.method !== 'GET' || !url.href.startsWith(PAGE) || url.pathname.endsWith('.bin')) return;
	e.respondWith(e.request.mode === 'navigate' ? page(url) : file(e.request, url));
});
