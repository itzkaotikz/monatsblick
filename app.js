'use strict';
const $ = s => document.querySelector(s), $$ = s => [...document.querySelectorAll(s)];
const esc = s => String(s).replace(/[&<>"']/g, c => `&#${c.charCodeAt()};`);
const ic = p => `<svg class="ic" viewBox="0 0 24 24" aria-hidden="true">${p}</svg>`;
const { CATS, KON, ACCOUNTS } = Core;
const ICON = {
  wohnen: '<path d="M4 11l8-7 8 7v9H4z"/><path d="M10 20v-6h4v6"/>', lebensmittel: '<path d="M4 9h16l-2 11H6z"/><path d="M8 9l3-5M16 9l-3-5"/>',
  essen: '<path d="M7 3v18M4 3v5a3 3 0 006 0V3M17 21V3c-3 2-4 6-3 10h3"/>', mobil: '<rect x="5" y="3" width="14" height="14" rx="3"/><path d="M5 11h14M8 21l2-4M16 21l-2-4"/>',
  shopping: '<path d="M5 8h14l1 13H4z"/><path d="M9 11V7a3 3 0 016 0v4"/>', freizeit: '<path d="M4 8a2 2 0 002-2h12a2 2 0 002 2v8a2 2 0 00-2 2H6a2 2 0 00-2-2z"/><path d="M14 6v12"/>',
  reisen: '<path d="M3 13l18-8-6 16-4-6z"/><path d="M11 15l10-10"/>',
  gesund: '<path d="M12 20s-8-5-8-11a4.500 4.500 0 018-2.500A4.500 4.500 0 0120 9c0 6-8 11-8 11z"/>', vers: '<path d="M12 3l8 3v6c0 5-4 8-8 9-4-1-8-4-8-9V6z"/>',
  abos: '<path d="M4 12a8 8 0 0114-5l2 2M20 12a8 8 0 01-14 5l-2-2"/><path d="M20 4v5h-5M4 20v-5h5"/>', sonst: '<circle cx="5" cy="12" r="1.500"/><circle cx="12" cy="12" r="1.500"/><circle cx="19" cy="12" r="1.500"/>',
  inv: '<path d="M4 18l6-7 4 4 6-9"/><path d="M15 6h5v5"/>', tg: '<path d="M4 11c0-3 3-5 8-5s8 2 8 5v5h-2l-1 3h-3l-.5-2h-3L10 19H7l-1-3c-1-1-2-3-2-5z"/><path d="M9 9.500h5"/>', inc: '<path d="M12 4v14M6 12l6 6 6-6"/>', um: '<path d="M4 8h15l-4-4M20 16H5l4 4"/>', offen: '<path d="M9 9a3 3 0 115 2c-1 1-2 1.500-2 3M12 18v.5"/>'
};
const MON = ['Januar', 'Februar', 'März', 'April', 'Mai', 'Juni', 'Juli', 'August', 'September', 'Oktober', 'November', 'Dezember'];
const LOOK = [['wald', 'Wald', 'Ruhig, steht für Wachstum', '#12523f', '#d9f99a', '#7a63d8', '#f7faf4'], ['nachtwald', 'Nachtwald', 'Wald in Dunkel', '#0c1f18', '#d9f99a', '#8f79ea', '#17332a'], ['kobalt', 'Kobalt', 'Klar und vertrauenswürdig', '#2b3fe0', '#12906c', '#ee5a6f', '#fff'], ['lagune', 'Lagune', 'Frisch und leicht', '#7fe3dc', '#062a30', '#e8603c', '#f6fbfb'], ['sonne', 'Sonne', 'Laut und fröhlich', '#ffd83d', '#1c1a10', '#4a5cf0', '#fff'], ['koralle', 'Koralle', 'Warm und mutig', '#ff7a6b', '#331021', '#0f8a78', '#fff'], ['flieder', 'Flieder', 'Leicht und modern', '#c9b6ff', '#1f1342', '#e0507a', '#fbf9ff'], ['pflaume', 'Pflaume', 'Dunkel und warm', '#1a0f1f', '#ff8fa3', '#9478f0', '#3a2149']];

const nf0 = new Intl.NumberFormat('de-DE', { maximumFractionDigits: 0 }), nf2 = new Intl.NumberFormat('de-DE', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
const n0 = c => nf0.format(Math.round(c / 100)) + '\u00a0€', n2 = c => nf2.format(c / 100) + '\u00a0€';
const e0 = c => `<span class="eur">${n0(c)}</span>`, e2 = c => `<span class="eur">${n2(c)}</span>`;
const mName = k => MON[+k.slice(5) - 1], mLong = k => `${mName(k)} ${k.slice(0, 4)}`;
const dLong = d => `${+d.slice(8)}. ${MON[+d.slice(5, 7) - 1]}`;
const pad = n => String(n).padStart(2, '0');
const today = () => { const t = new Date(); return `${t.getFullYear()}-${pad(t.getMonth() + 1)}-${pad(t.getDate())}`; };
const plus = (k, n) => { const x = +k.slice(0, 4) * 12 + +k.slice(5) - 1 + n; return `${Math.floor(x / 12)}-${pad(x % 12 + 1)}`; };

const blank = () => Core.migrate({ v: 2, names: {}, from: '2026-09', txs: [], rules: {}, maps: {}, per: {}, goal: null, files: {}, lastBackup: null });
let S = null, view = 'home', m = null, filt = 'alle', q = '', undo = null, tmr, simC = 'essen', simP = 30, job = null, note = '', active = Date.now();
let V = [], P = [], accs = new Set(); // V: Buchungen für die Anzeige, P: Zeiträume, m: gewählter Zeitraum
const live = () => V;
const cur = () => P.find(p => p.id === m);
function calc() { ({ V, accs } = Stats.view(S)); P = Stats.periods(V, S.from, S.mode, today()); if (!cur()) m = best(); }
// Ein gerade erst begonnener Monat sagt wenig, dann startet die Ansicht mit dem letzten vollständigen.
function best() { const l = P.filter(p => !p.ahead).pop() || P[P.length - 1], c = Stats.complete(P).pop(), end = V.reduce((a, t) => t.d > a ? t.d : a, ''); return l && c && l.running && Stats.day(end) - Stats.day(l.from) < 14 ? c.id : l?.id || null; }

async function save() {
  calc(); S.saved = Date.now();
  try { await Vault.save(S); }
  catch (e) {
    if (e.message === 'CLASH') { await lock(); lockScreen('In einem anderen Fenster wurde inzwischen gespeichert. Entsperre, um den neuen Stand zu laden.'); }
    else if (e.message !== 'LOCKED') toast('Speichern hat nicht geklappt. Lade jetzt ein Backup in den Einstellungen herunter.');
  }
}
function toast(s, back) {
  undo = back || null; $('#toast span').textContent = s; $('#toast button').hidden = !back; $('#toast').classList.add('on');
  clearTimeout(tmr); tmr = setTimeout(() => $('#toast').classList.remove('on'), 7000);
}
$('#toast button').onclick = () => { if (undo && S) { S = JSON.parse(undo); undo = null; save(); draw(); } $('#toast').classList.remove('on'); };
const snap = () => JSON.stringify(S);

/* Sperre */
const ERR = { PASSWORD: 'Das Passwort stimmt nicht.', FORMAT: 'Das ist keine Backup-Datei von Monatsblick.', DAMAGED: 'Die Daten sind beschädigt. Spiele ein Backup ein.', CLASH: 'Hier gibt es schon einen Datenbestand. Lade die Seite neu.' };
const msg = e => ERR[e.message] || 'Das hat nicht geklappt. Speichert dein Browser vielleicht keine Daten, etwa im privaten Modus?';
async function lockScreen(info = '', mode) {
  const L = $('#lock'); L.hidden = false; $('#app').hidden = $('nav').hidden = true;
  if (!window.isSecureContext || !crypto.subtle || !window.indexedDB) { L.innerHTML = '<form><h1>Monatsblick</h1><p>Diese Adresse ist nicht sicher genug zum Verschlüsseln. Öffne die App über https.</p></form>'; return; }
  if (!mode) { try { mode = await Vault.exists() ? 'open' : 'new'; } catch { mode = 'new'; } }
  const T = {
    open: ['Willkommen zurück', '', '<input id="p1" type="password" autocomplete="current-password" aria-label="Passwort" placeholder="Passwort" required>', 'Entsperren', ''],
    new: ['Monatsblick', 'Wähle ein Passwort mit mindestens 12 Zeichen. Es verschlüsselt deine Daten auf diesem Gerät. Niemand kann es zurücksetzen, auch wir nicht.', '<input id="p1" type="password" autocomplete="new-password" minlength="12" aria-label="Neues Passwort" placeholder="Neues Passwort" required><input id="p2" type="password" autocomplete="new-password" aria-label="Passwort wiederholen" placeholder="Passwort wiederholen" required>', 'Loslegen', 'Ich habe schon ein Backup'],
    restore: ['Backup öffnen', 'Wähle die Datei und gib das Passwort ein, mit dem sie erstellt wurde. Es gilt danach auch auf diesem Gerät.', '<input id="fb" type="file" aria-label="Backup-Datei" style="padding:12px" required><input id="p1" type="password" autocomplete="current-password" aria-label="Passwort" placeholder="Passwort des Backups" required>', 'Backup öffnen', 'Zurück']
  }[mode];
  L.innerHTML = `<form novalidate><h1>${T[0]}</h1>${info || T[1] ? `<p>${esc(info || T[1])}</p>` : ''}${T[2]}<p class="err" role="alert"></p><button class="go">${T[3]}</button>${T[4] ? `<button type="button" class="alt">${T[4]}</button>` : ''}</form>`;
  const F = $('#lock form'), go = F.querySelector('.go'), err = s => { F.querySelector('.err').textContent = s; };
  if (T[4]) F.querySelector('.alt').onclick = () => lockScreen('', mode === 'new' ? 'restore' : 'new');
  F.onsubmit = async ev => {
    ev.preventDefault(); err(''); const pw = $('#p1').value;
    if (mode === 'new' && pw.length < 12) return err('Bitte nimm mindestens 12 Zeichen.');
    if (mode === 'new' && pw !== $('#p2').value) return err('Die beiden Passwörter sind verschieden.');
    if (mode === 'restore' && !$('#fb').files[0]) return err('Wähle zuerst die Backup-Datei.');
    go.disabled = true; go.textContent = 'Einen Moment';
    try {
      let s;
      if (mode === 'open') s = await Vault.unlock(pw);
      else { s = mode === 'restore' ? await Vault.readBackup(await $('#fb').files[0].text(), pw) : blank(); await Vault.create(pw, s); navigator.storage?.persist?.(); }
      S = { ...blank(), ...Core.migrate(s) }; active = Date.now(); L.innerHTML = ''; L.hidden = true; $('#app').hidden = $('nav').hidden = false; view = 'home'; calc(); draw();
    } catch (e) { err(msg(e)); go.disabled = false; go.textContent = T[3]; }
  };
}
async function lock() {
  if ($('#dlg').open) $('#dlg').close();
  S = null; job = null; undo = null; V = []; P = []; accs = new Set(); m = null; q = ''; filt = 'alle'; reset(); $('#view').innerHTML = ''; $('#dlg').innerHTML = ''; $('#toast').classList.remove('on');
  await Vault.lock(); await lockScreen();
}
const IDLE = 5 * 60000;
for (const x of ['pointerdown', 'keydown', 'scroll']) addEventListener(x, () => { if (S && Date.now() - active > IDLE) lock(); else active = Date.now(); }, { passive: true, capture: true });
document.addEventListener('visibilitychange', () => { if (!document.hidden && S && Date.now() - active > IDLE) lock(); });
setInterval(() => { if (S && Date.now() - active > IDLE) lock(); }, 15000);

/* Einlesen */
async function take(files) {
  const out = [];
  for (const f of files) {
    if (/\.pdf$/i.test(f.name)) { out.push(`${f.name}: PDF kann die App noch nicht lesen. Exportiere die Umsätze als CSV.`); continue; }
    if (f.size > 2e7) { out.push(`${f.name}: Die Datei ist zu groß.`); continue; }
    const rows = Core.parseCSV(Core.decode(await f.arrayBuffer())), det = Core.detect(rows, S?.maps);
    if (!S) return;
    if (!det) { out.push(`${f.name}: Darin sind keine Umsätze zu erkennen.`); continue; }
    (job ||= { step: 'check', files: [], skip: new Set() }).files ||= []; job.step = 'check'; job.files.push({ name: f.name, rows, det, acc: det.guess });
  }
  note = out.join(' '); draw();
}
function imp() {
  if (job?.step === 'check' && job.files?.length) return check();
  if (job?.step === 'ask') return ask();
  $('#view').innerHTML = `<div class="nar"><h2>Kontoauszug einlesen</h2><p class="dim" style="margin-top:6px">Exportiere bei deiner Bank die Umsätze als CSV. Was schon da ist, wird nicht doppelt gezählt.</p>${note ? `<p class="warn" role="status" style="margin-top:16px">${esc(note)}</p>` : ''}<div class="drop"><button class="main" id="pickf">CSV-Datei wählen</button><span class="dim sm">Am Mac kannst du Dateien auch hierher ziehen.</span><input type="file" id="file" accept=".csv,.txt,text/csv,text/plain,text/comma-separated-values" multiple hidden></div><h2>Deine Konten</h2><ul class="acc">${[...new Set([...ACCOUNTS.slice(0, 5), ...accs])].map(a => { const l = S.txs.filter(t => t.k === a).map(t => t.d).sort(); return `<li><b style="font-weight:600">${esc(a)}</b><span class="${l.length ? 'ok' : 'dim'}">${l.length ? `bis ${dLong(l[l.length - 1])}` : 'noch nichts'}</span></li>`; }).join('')}</ul></div>`;
  $('#pickf').onclick = () => $('#file').click(); $('#file').onchange = e => take([...e.target.files]);
  const Z = $('.drop'); Z.ondragover = e => { e.preventDefault(); Z.classList.add('on'); }; Z.ondragleave = () => Z.classList.remove('on'); Z.ondrop = e => { e.preventDefault(); take([...e.dataTransfer.files]); };
}
function check() {
  const f = job.files[0], { map, header } = f.det, ready = map.date != null && map.amount != null && (map.name != null || map.purpose != null), names = [...new Set([...ACCOUNTS, ...accs, ...(f.acc ? [f.acc] : [])])];
  const res = ready ? Core.build(f.rows, f.det, f.acc || '?', S.rules) : null, ok = res?.txs.length && f.acc;
  const sel = (k, l) => `<label class="f"><span>${l}</span><select class="in" data-col="${k}"><option value="">Bitte wählen</option>${header.map((h, i) => `<option value="${i}" ${map[k] === i ? 'selected' : ''}>${esc(h || 'Spalte ' + (i + 1))}</option>`).join('')}</select></label>`;
  $('#view').innerHTML = `<div class="nar"><h2>Passt das so?</h2><p class="dim" style="margin:6px 0 20px;overflow-wrap:anywhere">${esc(f.name)}</p>${map.own != null && map.acc != null ? '<p>Die Datei ist schon nach Konten und Kategorien sortiert.</p><div hidden>' : '<div>'}<p style="margin-bottom:10px;font-weight:600">Von welchem Konto ist die Datei?</p><div class="wrap">${names.map((a, i) => `<button data-a="${i}" aria-pressed="${f.acc === a}">${esc(a)}</button>`).join('')}<button id="other">Anderes Konto</button></div><div id="oth"></div></div>
  ${res ? `<ul class="nx" style="margin-top:22px">${res.txs.slice(0, 4).map(t => `<li style="grid-template-columns:58px minmax(0,1fr) auto"><span class="dim">${+t.d.slice(8)}.${+t.d.slice(5, 7)}.</span><span>${esc(t.n)}</span><b>${t.a > 0 ? '+' : '−'}${e2(Math.abs(t.a))}</b></li>`).join('')}</ul>${res.bad ? `<p class="warn" style="margin-top:12px">${res.bad} ${res.bad === 1 ? 'Zeile ließ' : 'Zeilen ließen'} sich nicht lesen und ${res.bad === 1 ? 'fehlt' : 'fehlen'}.</p>` : ''}${res.pending ? `<p class="dim sm" style="margin-top:10px">${res.pending} vorgemerkte Umsätze sind ausgelassen.</p>` : ''}` : ''}
  <details ${ready && res.txs.length ? '' : 'open'} style="margin-top:18px"><summary class="lk" style="min-height:44px;cursor:pointer">Spalten anpassen</summary>${sel('date', 'Datum')}${sel('amount', 'Betrag')}${sel('name', 'Empfänger oder Händler')}${sel('purpose', 'Verwendungszweck')}</details>
  <button class="main full" id="ok" style="margin-top:22px" ${ok ? '' : 'disabled'}>${!f.acc ? 'Wähle zuerst das Konto' : ok ? `${res.txs.length} Buchungen übernehmen` : 'Keine Buchungen gefunden'}</button><button class="quiet full" id="no" style="text-align:center;margin-top:10px">Datei verwerfen</button></div>`;
  $$('[data-a]').forEach(b => b.onclick = () => { f.acc = names[b.dataset.a]; check(); });
  $('#other').onclick = () => { $('#oth').innerHTML = '<label class="f"><span>Name des Kontos</span><input class="in" id="on" maxlength="30"></label>'; $('#on').focus(); $('#on').onchange = e => { const v = e.target.value.trim(); if (v) { f.acc = v; check(); } }; };
  $$('[data-col]').forEach(x => x.onchange = () => { x.value === '' ? delete map[x.dataset.col] : map[x.dataset.col] = +x.value; f.touched = true; check(); });
  const next = () => { job.files.shift(); if (!job.files.length) job = null; };
  $('#no').onclick = () => { next(); note = ''; draw(); };
  $('#ok').onclick = async () => {
    const r = Core.merge(S.txs, res.txs); S.txs = r.txs; if (f.touched || !f.det.complete) S.maps[Core.sign(header)] = { ...map };
    note = [note, `${f.name}: ${r.fresh} neue Buchungen${r.dup ? `, ${r.dup} waren schon da` : ''}.`].filter(Boolean).join(' ');
    next(); calc(); if (!job && V.some(t => !t.c)) job = { step: 'ask', skip: new Set() };
    const p = save(); draw(); scrollTo(0, 0); await p;
  };
}
function ask() {
  const g = {}; live().filter(t => !t.c).forEach(t => (g[t.o.toLowerCase()] ||= []).push(t));
  const l = Object.entries(g).filter(x => !job.skip.has(x[0])).map(x => x[1]).sort((a, b) => Math.abs(b.reduce((s, t) => s + t.a, 0)) - Math.abs(a.reduce((s, t) => s + t.a, 0)));
  if (!l.length) { job = null; const left = Object.keys(g).length; $('#view').innerHTML = `<div class="nar"><h2>Fertig eingelesen</h2><p class="dim" style="margin:8px 0 18px">${left ? `${left} Händler sind noch offen und zählen vorerst als Sonstiges.` : 'Alles ist zugeordnet.'} ${esc(note)}</p><button class="main" data-go="home">Zur Übersicht</button></div>`; note = ''; return links(); }
  const s = l[0], t = s[0], v = s.reduce((a, x) => a + x.a, 0);
  $('#view').innerHTML = `<div class="nar"><h2>Noch ${l.length} ${l.length === 1 ? 'Händler' : 'Händler'} zuordnen</h2><p class="dim" style="margin-top:6px">Die App merkt sich deine Wahl. Die größten Beträge kommen zuerst.</p><div class="ask"><b style="overflow-wrap:anywhere">${esc(t.n)}</b><p class="dim sm" style="overflow-wrap:anywhere">${s.length === 1 ? dLong(t.d) : `${s.length} Buchungen`}, ${esc(t.k)}${t.p ? '. ' + esc(t.p) : ''}</p><p class="p">${v > 0 ? '+' : ''}${e2(v > 0 ? v : -v)}</p><div class="pick">${ALLC.map(k => `<button data-k="${k}">${CATS[k]}</button>`).join('')}</div></div><button class="quiet" id="sk">Überspringen</button> <button class="quiet" id="en">Später weitermachen</button></div>`;
  $$('.ask [data-k]').forEach(b => b.onclick = () => { const back = snap(); assign(t, b.dataset.k, true); save(); toast(`${t.n} zählt zu ${CATS[b.dataset.k]}`, back); job.step = 'ask'; ask(); });
  $('#sk').onclick = () => { job.skip.add(t.o.toLowerCase()); ask(); }; $('#en').onclick = () => { job = null; note = ''; go('home'); };
}

/* Einstellungen */
function set() {
  $('#view').innerHTML = `<div class="nar set"><h2>Einstellungen</h2>
  <section><h2>Backup</h2><p class="dim">Eine verschlüsselte Datei mit allem. So bringst du deine Daten auch vom Mac aufs iPhone. ${S.lastBackup ? `Letztes Backup am ${dLong(S.lastBackup.slice(0, 10))}.` : 'Du hast noch keins.'}</p><button class="main" id="bk">Backup speichern</button><button class="quiet" id="br" style="text-align:center">Backup einspielen</button></section>
  <section><h2>Auswertung ab</h2><label class="f" style="margin:0"><span>Frühere Buchungen bleiben gespeichert, zählen aber nicht.</span><input class="in" type="month" id="fr" value="${S.from}"></label></section>
  <section><h2>Sicherheit</h2><p class="dim">Die App sperrt sich nach fünf Minuten ohne Eingabe.</p><button class="quiet" id="lk" style="text-align:center">Jetzt sperren</button><button class="quiet" id="pw" style="text-align:center">Passwort ändern</button></section>
  <section><h2>Alles löschen</h2><p class="dim">Entfernt alle Daten von diesem Gerät. Ohne Backup sind sie weg.</p><button class="quiet" id="dl" style="text-align:center">Daten löschen</button></section></div>`;
  $('#fr').onchange = e => { if (/^\d{4}-\d\d$/.test(e.target.value)) { S.from = e.target.value; save(); toast(`Ausgewertet wird ab ${mLong(S.from)}`); } };
  $('#lk').onclick = () => lock();
  $('#bk').onclick = async () => {
    const f = new File([await Vault.backup()], `monatsblick-${today()}.backup.json`, { type: 'application/json' });
    const done = () => { S.lastBackup = new Date().toISOString(); save(); toast('Backup erstellt'); set(); };
    if (matchMedia('(pointer:coarse)').matches && navigator.canShare?.({ files: [f] })) { try { await navigator.share({ files: [f] }); return done(); } catch (e) { if (e.name === 'AbortError') return; } }
    const a = document.createElement('a'), u = URL.createObjectURL(f); a.href = u; a.download = f.name; document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(u), 60000); done();
  };
  const ask = (title, body, label, fn) => { const D = $('#dlg'); D.innerHTML = `<h2>${title}</h2><form style="display:grid;gap:12px;margin-top:12px">${body}<p role="alert" id="dx"></p><button class="main full">${label}</button><button type="button" class="quiet full" id="shut" style="text-align:center">Abbrechen</button></form>`; $('#shut').onclick = () => D.close(); D.querySelector('form').onsubmit = async e => { e.preventDefault(); const b = D.querySelector('.main'); b.disabled = true; try { await fn(); } catch (x) { $('#dx').textContent = x.say || msg(x); } b.disabled = false; }; D.showModal(); };
  const I = (id, ph, ac) => `<input class="in" style="width:100%;height:52px" id="${id}" type="password" autocomplete="${ac}" placeholder="${ph}" aria-label="${ph}" required>`, say = s => { throw { say: s }; };
  $('#br').onclick = () => ask('Backup einspielen', `<p class="dim">Die Buchungen aus dem Backup kommen zu deinen dazu. Nichts wird doppelt gezählt.</p><input class="in" style="width:100%;height:52px;padding:12px" id="bf" type="file" aria-label="Backup-Datei" required>${I('bp', 'Passwort des Backups', 'off')}`, 'Einspielen', async () => {
    const b = { ...blank(), ...Core.migrate(await Vault.readBackup(await $('#bf').files[0].text(), $('#bp').value)) }, r = Core.merge(S.txs, b.txs);
    const [alt, neu] = (b.saved || 0) > (S.saved || 0) ? [S, b] : [b, S], ids = k => [...new Map([...alt[k], ...neu[k]].map(x => [x.id, x])).values()];
    for (const k of ['rules', 'names', 'kinds', 'maps', 'per', 'budgets', 'con', 'worth']) S[k] = { ...alt[k], ...neu[k] };
    const tags = ids('tags'), pots = ids('pots'), views = ids('views'); Object.assign(S, { tags, pots, views, cut: neu.cut, plans: neu.plans, goal: neu.goal || alt.goal, mode: neu.mode, txs: r.txs }); $('#dlg').close(); await save(); draw(); toast(`${r.fresh} neue Buchungen eingespielt`);
  });
  $('#pw').onclick = () => ask('Passwort ändern', I('o', 'Bisheriges Passwort', 'current-password') + I('a1', 'Neues Passwort, mindestens 12 Zeichen', 'new-password') + I('a2', 'Neues Passwort wiederholen', 'new-password'), 'Passwort ändern', async () => { const a = $('#a1').value; if (a.length < 12) say('Bitte nimm mindestens 12 Zeichen.'); if (a !== $('#a2').value) say('Die neuen Passwörter sind verschieden.'); await Vault.changePassword($('#o').value, a); $('#dlg').close(); toast('Passwort geändert. Alte Backups brauchen weiter das alte.'); });
  $('#dl').onclick = () => ask('Wirklich alles löschen?', '<p>Alle Buchungen, Regeln und Ziele auf diesem Gerät werden entfernt. Das lässt sich nicht rückgängig machen.</p><label><input type="checkbox" id="sure" style="width:22px;height:22px" required>Ja, endgültig löschen</label>', 'Daten löschen', async () => { if (!$('#sure').checked) say('Setze zuerst den Haken.'); $('#dlg').close(); await Vault.wipe(); await lock(); });
}

/* Rahmen */
let look = 'wald'; try { const l = localStorage.getItem('look'); if (LOOK.some(x => x[0] === l)) look = l; } catch {}
const paint = () => { document.documentElement.dataset.look = look; }; paint();
$('#look').onclick = () => {
  const D = $('#dlg'); D.innerHTML = `<h2 style="margin-bottom:12px">Farbwelt wählen</h2><div class="pal">${LOOK.map(l => `<button data-l="${l[0]}" aria-pressed="${l[0] === look}"><span class="sw">${l.slice(3).map(c => `<i style="background:${c}"></i>`).join('')}</span><span><b>${l[1]}</b><span class="dim sm">${l[2]}</span></span></button>`).join('')}</div><button class="quiet full" id="shut" style="text-align:center;margin-top:12px">Fertig</button>`;
  D.querySelectorAll('[data-l]').forEach(b => b.onclick = () => { look = b.dataset.l; try { localStorage.setItem('look', look); } catch {} paint(); D.querySelectorAll('[data-l]').forEach(x => x.setAttribute('aria-pressed', x === b)); }); $('#shut').onclick = () => D.close(); D.showModal();
};
const TAB = [['home', 'Start', ICON.wohnen], ['start', 'Monat', '<rect x="4" y="5" width="16" height="15" rx="3"/><path d="M4 10h16M9 3v4M15 3v4"/>'], ['ana', 'Analyse', '<path d="M5 20v-8M12 20V4M19 20v-12"/>'], ['tx', 'Buchungen', '<path d="M4 6h16M4 12h16M4 18h10"/>'], ['spar', 'Sparen', ICON.tg]];
const TITLE = { home: 'Monatsblick', ana: 'Analyse', spar: 'Sparen', imp: 'Einlesen', set: 'Einstellungen', trips: 'Reisen und Projekte', pots: 'Töpfe', worth: 'Vermögen' };
$('#tabs').innerHTML = TAB.map(t => `<button data-v="${t[0]}">${ic(t[2])}${t[1]}</button>`).join('');
$$('#tabs button').forEach(b => b.onclick = () => { if (b.dataset.v === 'tx') { filt = 'alle'; q = ''; } go(b.dataset.v); });
$('#gear').onclick = () => go('set'); $('#back').onclick = () => go('home');
function go(v) { view = v; draw(); scrollTo(0, 0); }
function draw() {
  if (!S) return; calc(); document.body.dataset.v = view; const i = P.indexOf(cur()), per = ['start', 'tx'].includes(view), main = TAB.some(t => t[0] === view);
  $('#ttl').textContent = TITLE[view] || ''; $('#ttl').hidden = per; $('#back').hidden = main;
  for (const x of ['#prev', '#mon', '#next']) $(x).hidden = !per || !m;
  $('#look').hidden = $('#gear').hidden = !['home', 'set'].includes(view);
  $('#mon').innerHTML = m ? `${esc(cur().name)}<small>${esc(cur().range)}</small>` : ''; $('#prev').disabled = i <= 0; $('#next').disabled = i < 0 || i >= P.length - 1;
  $$('#tabs button').forEach(b => b.dataset.v === view || !main && b.dataset.v === 'home' ? b.setAttribute('aria-current', 'page') : b.removeAttribute('aria-current'));
  ROWS = []; ({ home, start, tx: txv, ana, spar, imp, set, trips: tripsPage, pots: potsPage, worth: worthPage })[view]();
}
const step = n => { m = P[P.indexOf(cur()) + n].id; draw(); };
$('#prev').onclick = () => step(-1); $('#next').onclick = () => step(1);
$('#eye').onclick = () => $('#eye').setAttribute('aria-pressed', document.body.classList.toggle('hide'));
for (const x of ['dragover', 'drop']) addEventListener(x, e => e.preventDefault());
if ('serviceWorker' in navigator && location.protocol !== 'file:') {
  const had = navigator.serviceWorker.controller;
  // Neue Version nur auf dem leeren Sperrbildschirm übernehmen, nie mitten in der Arbeit.
  navigator.serviceWorker.addEventListener('controllerchange', () => { if (had && !S && ![...document.querySelectorAll('#lock input')].some(i => i.value)) location.reload(); });
  navigator.serviceWorker.register('sw.js').then(r => document.addEventListener('visibilitychange', () => { if (!document.hidden) r.update().catch(() => {}); })).catch(() => {});
}
