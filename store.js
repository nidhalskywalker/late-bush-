// The phone's own database: "files" holds the parts of the game by name, small files as "<version>/<name>",
// and under "page" the version that is complete. Used by the page and by the service worker.
const store = (() => {
	let db;
	const open = () => db ||= new Promise((done, fail) => {
		const r = indexedDB.open('knights-offline', 1);
		r.onupgradeneeded = () => r.result.createObjectStore('files');
		r.onsuccess = () => done(r.result);
		r.onerror = () => { db = null; fail(r.error); };
	});
	const run = async (mode, work) => {
		const t = (await open()).transaction('files', mode), r = work(t.objectStore('files'));
		return new Promise((done, fail) => {
			t.oncomplete = () => done(r && r.result);
			t.onabort = t.onerror = () => fail(t.error || new Error('no room on this phone'));
		});
	};
	return {
		get: (key) => run('readonly', (s) => s.get(key)),
		keys: () => run('readonly', (s) => s.getAllKeys()),
		put: (key, value) => run('readwrite', (s) => { s.put(value, key); }),
		drop: (list) => run('readwrite', (s) => { list.forEach((key) => s.delete(key)); }),
	};
})();
