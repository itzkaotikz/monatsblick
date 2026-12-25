// Tresor: Alles liegt nur verschlüsselt auf dem Gerät.
// Passwort -> PBKDF2-SHA-256 -> Schlüssel A. Schlüssel A öffnet den zufälligen Datenschlüssel B (AES-256-GCM).
const Vault = (() => {
  const ITER = 600000, te = new TextEncoder(), td = new TextDecoder();
  let key = null, rec = null, queue = Promise.resolve();
  const rnd = n => crypto.getRandomValues(new Uint8Array(n));
  const b64 = u => { let s = ''; for (const x of new Uint8Array(u)) s += String.fromCharCode(x); return btoa(s); };
  const un = s => Uint8Array.from(atob(s), c => c.charCodeAt(0));

  const open = () => new Promise((ok, no) => {
    const r = indexedDB.open('monatsblick', 1);
    r.onupgradeneeded = () => r.result.createObjectStore('v');
    r.onsuccess = () => ok(r.result); r.onerror = () => no(r.error);
  });
  async function read() {
    const db = await open();
    try { return await new Promise((ok, no) => { const q = db.transaction('v').objectStore('v').get('main'); q.onsuccess = () => ok(q.result || null); q.onerror = () => no(q.error); }); }
    finally { db.close(); }
  }
  // Schreibt nur, wenn kein anderes Fenster zwischendurch gespeichert hat.
  async function write(next, expected) {
    const db = await open();
    try {
      await new Promise((ok, no) => {
        const t = db.transaction('v', 'readwrite'), s = t.objectStore('v'), q = s.get('main'); let clash = false;
        q.onsuccess = () => { if ((q.result?.rev || 0) !== expected) { clash = true; t.abort(); } else s.put(next, 'main'); };
        t.oncomplete = () => ok(); t.onabort = () => no(clash ? new Error('CLASH') : t.error); t.onerror = () => {};
      });
    } finally { db.close(); }
  }

  async function kek(pw, salt, iterations) {
    const m = await crypto.subtle.importKey('raw', te.encode(pw.normalize('NFC')), 'PBKDF2', false, ['deriveKey']);
    return crypto.subtle.deriveKey({ name: 'PBKDF2', hash: 'SHA-256', salt, iterations }, m, { name: 'AES-GCM', length: 256 }, false, ['encrypt', 'decrypt']);
  }
  const enc = async (k, bytes) => { const iv = rnd(12); return { iv: b64(iv), ct: b64(await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, k, bytes)) }; };
  const dec = (k, x) => crypto.subtle.decrypt({ name: 'AES-GCM', iv: un(x.iv) }, k, un(x.ct));
  const dataKey = raw => crypto.subtle.importKey('raw', raw, 'AES-GCM', true, ['encrypt', 'decrypt']);

  async function wrap(pw, k) {
    const salt = rnd(16);
    return { salt: b64(salt), iter: ITER, wrap: await enc(await kek(pw, salt, ITER), await crypto.subtle.exportKey('raw', k)) };
  }
  async function unlockRecord(r, pw) {
    if (r?.app !== 'monatsblick' || r.v !== 1 || !(r.iter >= 100000 && r.iter <= 5000000)) throw new Error('FORMAT');
    let raw; try { raw = await dec(await kek(pw, un(r.salt), r.iter), r.wrap); } catch { throw new Error('PASSWORD'); }
    const k = await dataKey(raw);
    try { return { k, state: JSON.parse(td.decode(await dec(k, r.data))) }; } catch { throw new Error('DAMAGED'); }
  }

  return {
    exists: async () => !!(await read()),
    async create(pw, state) {
      const k = await dataKey(rnd(32));
      const r = { app: 'monatsblick', v: 1, rev: 1, ...(await wrap(pw, k)), data: await enc(k, te.encode(JSON.stringify(state))) };
      await write(r, 0); key = k; rec = r;
    },
    async unlock(pw) { const r = await read(), x = await unlockRecord(r, pw); key = x.k; rec = r; return x.state; },
    save(state) {
      const k = key, bytes = te.encode(JSON.stringify(state));
      return queue = queue.catch(() => {}).then(async () => {
        if (!k || k !== key) throw new Error('LOCKED');
        const next = { ...rec, rev: rec.rev + 1, data: await enc(k, bytes) };
        await write(next, rec.rev); rec = next;
      });
    },
    async changePassword(old, pw) {
      await queue.catch(() => {}); const r = await read(); await unlockRecord(r, old);
      const next = { ...r, ...(await wrap(pw, key)), rev: r.rev + 1 }; await write(next, r.rev); rec = next;
    },
    async backup() { await queue.catch(() => {}); return JSON.stringify(rec); },
    async readBackup(text, pw) { let r; try { r = JSON.parse(text); } catch { throw new Error('FORMAT'); } return (await unlockRecord(r, pw)).state; },
    async lock() { await queue.catch(() => {}); key = null; rec = null; },
    async wipe() { await queue.catch(() => {}); key = null; rec = null; const db = await open(); await new Promise((ok, no) => { const t = db.transaction('v', 'readwrite'); t.objectStore('v').clear(); t.oncomplete = ok; t.onerror = () => no(t.error); }); db.close(); }
  };
})();
