'use strict';
{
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
const n0 = c => nf0.format(Math.round(c / 100)) + ' €', n2 = c => nf2.format(c / 100) + ' €';
const e0 = c => `<span class="eur">${n0(c)}</span>`, e2 = c => `<span class="eur">${n2(c)}</span>`;
const mName = k => MON[+k.slice(5) - 1], mLong = k => `${mName(k)} ${k.slice(0, 4)}`;
const dLong = d => `${+d.slice(8)}. ${MON[+d.slice(5, 7) - 1]}`;
const pad = n => String(n).padStart(2, '0');
const today = () => { const t = new Date(); return `${t.getFullYear()}-${pad(t.getMonth() + 1)}-${pad(t.getDate())}`; };
const plus = (k, n) => { const x = +k.slice(0, 4) * 12 + +k.slice(5) - 1 + n; return `${Math.floor(x / 12)}-${pad(x % 12 + 1)}`; };

const blank = () => ({ v: 2, names: {}, from: '2026-09', txs: [], rules: {}, maps: {}, per: {}, goal: null, files: {}, lastBackup: null });
let S = null, view = 'home', m = null, filt = 'alle', q = '', cut = new Set(), undo = null, tmr, simC = 'essen', simP = 30, job = null, note = '', active = Date.now();
let M = [], accs = new Set();
// Ansicht: n ist der angezeigte Name, o der aus dem Auszug.
const live = () => S.txs.filter(t => t.d.slice(0, 7) >= S.from).map(t => ({ ...t, o: t.n, n: Core.nameOf(t, S.names) }));
const sum = k => Core.sum(S.txs, k, accs);
const eff = t => Core.eff(t, accs);
function calc() { M = Core.months(S.txs, S.from); accs = Core.have(S.txs); if (!M.includes(m)) m = M[M.length - 1] || null; }

async function save() {
  calc();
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
$('#toast button').onclick = () => { if (undo && S) { S.txs = undo.txs; S.rules = undo.rules; S.names = undo.names; S.per = undo.per; undo = null; save(); draw(); } $('#toast').classList.remove('on'); };
const snap = () => ({ txs: S.txs.map(t => ({ ...t })), rules: { ...S.rules }, names: { ...S.names }, per: { ...S.per } });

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
  S = null; job = null; undo = null; M = []; accs = new Set(); m = null; q = ''; filt = 'alle'; cut = new Set(); $('#view').innerHTML = ''; $('#dlg').innerHTML = ''; $('#toast').classList.remove('on');
  await Vault.lock(); await lockScreen();
}
const IDLE = 5 * 60000;
for (const x of ['pointerdown', 'keydown', 'scroll']) addEventListener(x, () => { if (S && Date.now() - active > IDLE) lock(); else active = Date.now(); }, { passive: true, capture: true });
document.addEventListener('visibilitychange', () => { if (!document.hidden && S && Date.now() - active > IDLE) lock(); });
setInterval(() => { if (S && Date.now() - active > IDLE) lock(); }, 15000);

/* Start */
function home() {
  if (!M.length) {
    $('#view').innerHTML = `<section class="field"><div><h1 style="font-size:40px;line-height:1.08;font-weight:300;letter-spacing:-.03em">Wo ist dein Geld geblieben?</h1><p style="margin-top:14px">Lies den ersten Kontoauszug ein, dann siehst du es hier.</p></div></section><div class="nar" style="margin-top:28px"><button class="main full" data-go="imp">Ersten Kontoauszug einlesen</button>${S.txs.length ? `<p class="dim" style="margin-top:16px">Es gibt Buchungen, aber alle liegen vor ${mLong(S.from)}. Den Startmonat änderst du in den Einstellungen.</p>` : ''}</div>`;
    return links();
  }
  const all = M.map(k => ({ k, ...sum(k) })), show = all.slice(-6), t = f => all.reduce((a, z) => a + z[f], 0), put = t('put'), L = all[all.length - 1], P = all[all.length - 2];
  const where = [['Tagesgeld', t('tg'), 'var(--sav)'], ['Investiert', t('inv'), 'var(--inv)'], ['Mehr auf den Konten', t('sav'), 'var(--dim)']].filter(x => x[1]), wm = Math.max(1, ...where.map(x => x[1]));
  const px = 150 / Math.max(1, ...show.map(z => z.kon + Math.max(0, z.put))), now = today().slice(0, 7);
  const rec = Core.recurring(live()).filter(x => x.d.slice(0, 7) >= plus(L.k, -1)).sort((a, b) => a.d.slice(8) < b.d.slice(8) ? -1 : 1);
  const ch = P ? KON.map(c => [c, (L.o[c] || 0) - (P.o[c] || 0)]).sort((a, b) => b[1] - a[1])[0] : null;
  const open = live().filter(x => !x.c), ab = subs(), abY = ab.reduce((a, x) => a + x.mon * 12, 0);
  const noC24 = !accs.has('C24') && live().some(x => x.to === 'C24');
  const age = S.lastBackup ? Math.floor((Date.now() - new Date(S.lastBackup)) / 864e5) : null;
  const news = [open.length && [`${open.length} ${open.length === 1 ? 'Buchung ist' : 'Buchungen sind'} noch nicht zugeordnet.`, 'open', 'Zuordnen'], noC24 && ['Du überweist an C24, aber dessen Umsätze fehlen. Ausgaben von dort zählen noch als gespart.', 'imp', 'Einlesen'],
    ch && ch[1] >= 100 && [`${CATS[ch[0]]} stieg im ${mName(L.k)} am stärksten, um ${e0(ch[1])}.`, 'start', 'Monat ansehen'], ab.length && [`${ab.length} ${ab.length === 1 ? 'Abo kostet' : 'Abos kosten'} dich ${e0(abY)} im Jahr.`, 'abo', 'Abos prüfen'],
    (age === null || age >= 30) && [age === null ? 'Du hast noch kein Backup.' : `Dein letztes Backup ist ${age} Tage alt.`, 'set', 'Backup machen']].filter(Boolean);
  $('#view').innerHTML = `<section class="field"><div><h1>${put >= 0 ? `Seit ${mName(M[0])} zurückgelegt` : `Seit ${mName(M[0])} mehr ausgegeben als verdient`} <span class="big">${e0(Math.abs(put))}</span></h1>${t('inc') > 0 && put >= 0 ? `<p>Das sind ${Math.round(put / t('inc') * 100)} % deines Einkommens.</p>` : ''}<p class="sm" style="margin-top:8px">In den Säulen: oben konsumiert, unten zurückgelegt.</p></div><div class="cols">${show.map(z => `<button data-m="${z.k}" aria-label="${mLong(z.k)} öffnen"><i class="k" style="height:${Math.max(0, z.kon) * px}px"></i><i style="height:${Math.max(0, z.put) * px}px"></i><b>${e0(z.put)}</b><small>${z.k === now ? mName(z.k).slice(0, 3) + ', läuft' : mName(z.k)}</small></button>`).join('')}</div></section>
  <div class="home"><div style="display:grid;gap:40px;align-content:start"><section><h2>Wo es liegt</h2><ul class="lie">${where.map(([n, v, c]) => `<li><span>${n}</span><b>${v < 0 ? '−' : ''}${e0(Math.abs(v))}</b><i style="background:${c};width:${Math.max(1, Math.max(0, v) / wm * 100)}%"></i></li>`).join('')}</ul>${t('sav') < 0 ? '<p class="dim sm">Auf den Konten ist weniger als zu Beginn, weil du mehr weitergeleitet hast, als übrig war.</p>' : ''}</section><section id="goal"></section></div><div style="display:grid;gap:40px;align-content:start">
  ${news.length ? `<section><h2>Kurz gesagt</h2><ul class="nx" style="display:grid;margin-top:6px">${news.map(x => `<li style="grid-template-columns:minmax(0,1fr) auto;align-items:center"><span>${x[0]}</span><button class="lk" data-go="${x[1]}">${x[2]}</button></li>`).join('')}</ul></section>` : ''}
  <section><h2>Regelmäßige Abbuchungen</h2>${rec.length ? `<ul class="nx" style="margin-top:6px">${rec.slice(0, 6).map(x => `<li><span class="dim">${+x.d.slice(8)}.</span><span>${esc(x.n)}</span><b>${e2(-x.a)}</b></li>`).join('')}</ul><p class="dim" style="margin-top:8px">${rec.length > 6 ? `Dazu ${rec.length - 6} weitere. ` : ''}Zusammen ${e2(rec.reduce((a, x) => a - x.a, 0))} im Monat.</p>` : '<p class="dim">Ab dem zweiten Monat erkennt die App, was regelmäßig abgeht.</p>'}</section></div></div>`;
  $$('.cols button').forEach(b => b.onclick = () => { m = b.dataset.m; go('start'); }); $('.cols').scrollLeft = 9999;
  goal(all, now); links();
}
function goal(all, now) {
  const full = all.filter(z => z.k < now), base = full.length ? full : all, avg = f => base.reduce((a, z) => a + f(z), 0) / base.length, G = S.goal, el = $('#goal');
  const have = G ? G.b + all.reduce((a, z) => a + z.sav + z.tg, 0) : 0, rate = avg(z => z.sav + z.tg), last = all[all.length - 1].k;
  const when = r => have >= G.t ? 0 : r > 0 ? Math.ceil((G.t - have) / r) : Infinity;
  el.innerHTML = `${G ? `<div class="row"><h2>${esc(G.n)}</h2><button class="lk" id="ge">Ziel ${e0(G.t)} ändern</button></div><div class="goal"><i style="width:${Math.max(0, Math.min(100, have / G.t * 100))}%"></i></div><p>${have >= G.t ? 'Geschafft, das Ziel ist erreicht.' : `${e0(have)} hast du schon. ${when(rate) < 600 ? `Bei ${e0(rate)} im Monat erreichst du das Ziel im ${mLong(plus(last, when(rate)))}.` : 'Im Schnitt bleibt gerade nichts übrig, so rückt das Ziel nicht näher.'}`}</p>` : `<h2>Worauf sparst du?</h2><p class="dim" style="margin:6px 0 14px">Mit einem Ziel rechnet die App aus, wann du es erreichst.</p><button class="main" id="ge">Ziel festlegen</button>`}
  <div class="sim"><h2>Was wäre, wenn?</h2><div class="chips">${['essen', 'shopping', 'abos', 'lebensmittel', 'freizeit', 'reisen'].map(k => `<button data-s="${k}" aria-pressed="${k === simC}">${CATS[k]}</button>`).join('')}</div><label for="rng" class="dim" id="rl"></label><input type="range" id="rng" min="0" max="100" step="5" value="${simP}"><p class="res" id="res" aria-live="polite"></p></div>`;
  const sim = () => { const x = Math.max(0, avg(z => z.o[simC] || 0)) * simP / 100, d = G ? when(rate) - when(rate + x) : 0; $('#rl').textContent = `${simP} % weniger für ${CATS[simC]}`; $('#res').innerHTML = simP ? `${e0(x * 12)} mehr im Jahr${d > 0 && when(rate + x) < 600 ? `, Ziel schon im ${mLong(plus(last, when(rate + x)))}` : ''}` : 'Zieh den Regler nach rechts.'; };
  $$('[data-s]').forEach(b => b.onclick = () => { simC = b.dataset.s; $$('[data-s]').forEach(x => x.setAttribute('aria-pressed', x === b)); sim(); });
  $('#rng').oninput = e => { simP = +e.target.value; sim(); }; sim();
  $('#ge').onclick = () => {
    const D = $('#dlg'); D.innerHTML = `<h2>Sparziel</h2><form method="dialog"><label class="f" style="display:grid"><span>Name</span><input class="in" id="gn" style="width:100%;height:52px" maxlength="40" value="${esc(G?.n || 'Notgroschen')}"></label><label class="f" style="display:grid"><span>Zielbetrag in Euro</span><input class="in" id="gt" style="width:100%;height:52px" inputmode="decimal" value="${G ? nf2.format(G.t / 100) : ''}"></label><label class="f" style="display:grid"><span>Schon vor ${mLong(M[0])} gespart</span><input class="in" id="gb" style="width:100%;height:52px" inputmode="decimal" value="${G ? nf2.format(G.b / 100) : '0'}"></label><p id="gx" role="alert"></p><button class="main full" id="gs" style="margin-top:16px">Ziel speichern</button>${G ? '<button class="quiet full" id="gd" style="text-align:center;margin-top:10px">Ziel entfernen</button>' : ''}</form>`;
    const euro = v => Core.toCents(v, !/^\d+\.\d{1,2}$/.test(v.trim()));
    $('#gs').onclick = e => { e.preventDefault(); const t = euro($('#gt').value), b = euro($('#gb').value) || 0; if (!(t > 0)) { $('#gx').textContent = 'Gib einen Zielbetrag ein, zum Beispiel 5000.'; return; } S.goal = { n: $('#gn').value.trim() || 'Sparziel', t, b }; D.close(); save(); draw(); };
    if (G) $('#gd').onclick = e => { e.preventDefault(); S.goal = null; D.close(); save(); draw(); };
    D.showModal();
  };
}
function links() { $$('[data-go]').forEach(b => b.onclick = () => { const g = b.dataset.go; if (g === 'open') { job = { step: 'ask', skip: new Set() }; go('imp'); } else { if (g === 'start') m = M[M.length - 1]; go(g); } }); }
const none = () => { $('#view').innerHTML = `<div class="nar"><h2>Noch keine Buchungen</h2><p class="dim" style="margin:8px 0 18px">Lies zuerst einen Kontoauszug ein.</p><button class="main" data-go="imp">Kontoauszug einlesen</button></div>`; links(); };

/* Monat */
function start() {
  if (!m) return none();
  const s = sum(m), i = M.indexOf(m), p = i > 0 ? sum(M[i - 1]) : null, d = p ? s.put - p.put : 0, list = live().filter(t => t.d.startsWith(m)), nowM = m === today().slice(0, 7);
  const diffs = p ? KON.map(k => [k, (s.o[k] || 0) - (p.o[k] || 0)]).filter(x => Math.abs(x[1]) >= 50).sort((a, b) => Math.abs(b[1]) - Math.abs(a[1])) : [], mx = Math.max(1, ...diffs.map(x => Math.abs(x[1])));
  const small = list.filter(t => t.a < 0 && t.a > -1500 && KON.includes(eff(t)) && eff(t) !== 'abos'), g = {};
  list.filter(t => t.a < 0 && KON.includes(eff(t)) && !['wohnen', 'vers', 'abos'].includes(eff(t))).forEach(t => (g[t.n] ||= []).push(t));
  const top = Object.entries(g).filter(x => x[1].length > 2).sort((a, b) => b[1].length - a[1].length)[0], big = list.filter(t => t.a < 0 && !['um', 'inv', 'tg', 'wohnen'].includes(eff(t))).sort((a, b) => a.a - b.a)[0], tot = l => l.reduce((a, t) => a - t.a, 0);
  const tips = [small.length > 2 && [`${small.length} kleine Käufe unter 15 €`, `Zusammen ${e2(tot(small))}. Einzeln fallen sie kaum auf.`], top && [`${top[1].length}-mal ${esc(top[0])}`, `Das waren ${e2(tot(top[1]))}, im Schnitt ${e2(tot(top[1]) / top[1].length)}.`], big && ['Größte Einzelausgabe', `${esc(big.n)} am ${dLong(big.d)}, ${e2(-big.a)}.`]].filter(Boolean);
  $('#view').innerHTML = `<div class="over"><section class="hero"><h1>${nowM ? 'Bis jetzt' : 'Im ' + mName(m)} ${s.put < 0 ? 'mehr ausgegeben als verdient' : 'zurückgelegt'} <span class="big">${e0(Math.abs(s.put))}</span></h1><p class="dim">${p ? `${e0(Math.abs(d))} ${d < 0 ? 'weniger' : 'mehr'} als im ${mName(M[i - 1])}. ` : ''}${s.sav < 0 ? `Für ${s.tg > 0 ? 'Tagesgeld und Investments' : 'die Ausgaben'} kamen ${e0(-s.sav)} vom Konto dazu.` : ''}</p><svg id="flow" role="group" aria-label="Geldfluss im ${mLong(m)}"></svg><p class="dim sm" style="margin-top:10px">Tippe auf eine Kategorie, um ihre Buchungen zu sehen.</p></section>
  <div class="side"><section><h2>${p ? 'Verändert gegenüber ' + mName(M[i - 1]) : 'Vergleich zum Vormonat'}</h2>${p ? diffs.length ? `<ul class="df" style="margin-top:8px">${diffs.slice(0, 6).map(([k, v]) => `<li><span>${CATS[k]}</span><span class="ax"><i class="${v < 0 ? 'less' : ''}" style="${v < 0 ? 'right' : 'left'}:50%;width:${Math.abs(v) / mx * 50}%"></i></span><span class="eur">${v < 0 ? '−' : '+'}${n0(Math.abs(v))}</span></li>`).join('')}</ul>` : '<p class="dim">Fast alles blieb gleich.</p>' : '<p class="dim">Ab dem zweiten Monat siehst du hier, wo du mehr oder weniger ausgegeben hast.</p>'}</section>${tips.length ? `<section class="tip"><h2>Das fällt auf</h2><ul>${tips.map(t => `<li><b>${t[0]}</b><span class="dim">${t[1]}</span></li>`).join('')}</ul></section>` : ''}</div></div>`;
  ro.disconnect(); ro.observe($('#flow')); flow();
}
function flow() {
  const el = $('#flow'); if (!el || !S || !m) return; const W = el.clientWidth; if (!W) return;
  const s = sum(m), inv = Math.max(0, s.inv), tg = Math.max(0, s.tg), sav = Math.max(0, s.sav), cats = KON.filter(c => s.o[c] > 0).sort((a, c) => s.o[c] - s.o[a]), kon = cats.reduce((a, c) => a + s.o[c], 0), all = inv + tg + sav + kon;
  if (!all) { el.innerHTML = ''; el.setAttribute('height', 0); return; }
  const k = (W > 600 ? 355 : 307) / all, b = 9, x1 = W * .3, x2 = W - (W > 600 ? 170 : 118), hk = kon * k;
  const ups = [['Tagesgeld', tg, s.tg, 'var(--sav)'], ['Investiert', inv, s.inv, 'var(--inv)'], ['Auf dem Konto', sav, s.sav, 'var(--dim)']].filter(u => u[1]); let y3 = 0;
  const U = ups.map(([n, v, w, f]) => { const h = v * k, r = { n, w, f, h, y: y3 }; y3 += Math.max(h, 40) + 14; return r; }); if (ups.length) y3 += 8;
  let y = y3; const N = cats.map(c => { const h = Math.max(3, s.o[c] * k), sl = Math.max(h, 40), r = { c, h, y: y + (sl - h) / 2, mid: y + sl / 2 }; y += sl + 7; return r; });
  const H = Math.max(y, y3), yk = y3 + Math.max(0, (H - y3 - hk) / 2), tot = all * k, y0 = Math.max(0, (H - tot) / 2);
  const rib = (xa, ya, xb, yb, h, f, o) => { const c = (xa + xb) / 2; return `<path class="rib" fill="${f}" opacity="${o}" d="M${xa} ${ya}C${c} ${ya} ${c} ${yb} ${xb} ${yb}V${yb + h}C${c} ${yb + h} ${c} ${ya + h} ${xa} ${ya + h}Z"/>`; };
  const bar = (x, yy, h, f) => `<rect x="${x}" y="${yy}" width="${b}" height="${Math.max(2, h)}" rx="${Math.min(4, h / 2)}" fill="${f}"/>`;
  const lab = (x, yy, n, v) => `<text class="n" x="${x}" y="${yy - 3}">${n}</text><text class="v eur" x="${x}" y="${yy + 15}">${n0(v)}</text>`;
  let o = '';
  let yl = y0; U.forEach(u => { o += rib(b, yl, x1, u.y, u.h, u.f, .55) + bar(x1, u.y, u.h, u.f) + lab(x1 + b + 10, u.y + Math.max(u.h, 40) / 2, u.n, u.w); yl += u.h; });
  if (kon) o += rib(b, yl, x1, yk, hk, 'var(--kon)', .45) + bar(x1, yk, hk, 'var(--kon)');
  const own = Math.min(tot, Math.max(0, s.inc) * k), extra = tot - own > 3 ? tot - own : 0;
  o += bar(0, y0, extra ? own : tot, 'var(--ink)'); if (extra) o += bar(0, y0 + own + 2, extra - 2, 'var(--dim)'); let a = yk;
  N.forEach(n => { const v = s.o[n.c]; o += `<g role="button" tabindex="0" data-c="${n.c}" aria-label="${CATS[n.c]}, Buchungen ansehen">` + rib(x1 + b, a, x2, n.y, v * k, 'var(--kon)', n.c === 'abos' ? .8 : .38) + bar(x2, n.y, n.h, 'var(--kon)') + `<rect x="${x2 + b}" y="${n.mid - 22}" width="${W - x2 - b}" height="44" fill="transparent"/>` + lab(x2 + b + 9, n.mid, CATS[n.c], v) + '</g>'; a += v * k; });
  const m1 = y0 + (extra ? own : tot) / 2; o += lab(b + 9, m1, 'Verdient', s.inc); if (extra) o += lab(b + 9, Math.max(m1 + 42, y0 + own + extra / 2), 'Vom Konto', all - Math.max(0, s.inc)); if (kon) o += lab(x1 + b + 10, yk + hk / 2, 'Konsum', s.kon);
  el.setAttribute('height', H); el.setAttribute('viewBox', `0 0 ${W} ${H}`); el.innerHTML = o;
  $$('#flow g[role=button]').forEach(g => { const f = () => { filt = g.dataset.c; q = ''; go('tx'); }; g.onclick = f; g.onkeydown = e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); f(); } }; });
}
const ro = new ResizeObserver(() => flow());

/* Buchungen */
function txv() {
  if (!m) return none();
  $('#view').innerHTML = `<div class="nar"><h2>Buchungen</h2><input id="q" type="search" placeholder="Händler oder Zweck suchen" aria-label="Händler oder Zweck suchen" value="${esc(q)}"><div class="chips">${['alle', 'offen', ...KON, 'inv', 'tg', 'inc', 'um'].map(k => `<button data-f="${k}" aria-pressed="${filt === k}">${k === 'alle' ? 'Alle' : k === 'offen' ? 'Offen' : CATS[k]}</button>`).join('')}</div><div id="list"></div></div>`;
  $('#q').oninput = e => { q = e.target.value; list(); };
  $$('.chips button').forEach(b => b.onclick = () => { filt = b.dataset.f; $$('.chips button').forEach(x => x.setAttribute('aria-pressed', x === b)); list(); });
  const c = $('.chips'), on = $('.chips [aria-pressed=true]'); c.scrollLeft = on.offsetLeft - c.clientWidth / 2; list();
}
function list() {
  const w = q.trim().toLowerCase(), r = live().filter(t => t.d.startsWith(m) && (filt === 'alle' || (filt === 'offen' ? !t.c : eff(t) === filt)) && (!w || `${t.n} ${t.o} ${t.p}`.toLowerCase().includes(w))).sort((a, b) => a.d < b.d ? 1 : a.d > b.d ? -1 : 0); let d = '';
  $('#list').innerHTML = r.length ? (filt !== 'alle' ? `<p style="margin-top:16px"><b>${e2(Math.abs(r.reduce((s, t) => s + t.a, 0)))}</b> <span class="dim">in ${r.length} ${r.length === 1 ? 'Buchung' : 'Buchungen'}</span></p>` : '') + r.map((t, i) => { const c = t.c ? eff(t) : 'offen'; return (t.d !== d ? (d = t.d, `<p class="day">${dLong(d)}</p>`) : '') + `<button class="tx" data-i="${i}"><span class="o" style="color:${c === 'inv' || c === 'tg' ? 'var(--ok)' : 'var(--ink)'}">${ic(ICON[c])}</span><span><b>${esc(t.n)}</b><small>${c === 'offen' ? 'Noch offen' : CATS[c]}, ${esc(t.k)}</small></span><span class="a">${t.a > 0 ? '+' : ''}${e2(t.a > 0 ? t.a : -t.a)}</span></button>`; }).join('') : `<p class="dim" style="margin-top:28px">Keine Buchung passt dazu. Ändere die Suche oder wähle „Alle“.</p>`;
  $$('.tx').forEach(b => b.onclick = () => edit(r[+b.dataset.i]));
}
const ALLC = [...KON, 'inv', 'tg', 'inc', 'um'];
function assign(t, c, all) {
  const now = Date.now(), key = (t.o || t.n).toLowerCase(); if (all) S.rules[key] = c;
  S.txs.forEach(x => { if (x.id === t.id || all && x.n.toLowerCase() === key) { x.c = c; x.u = now; if (c !== 'um') delete x.to; } });
}
function edit(t) {
  const D = $('#dlg'); D.innerHTML = `<h2>${esc(t.n)}</h2><p class="dim" style="margin:4px 0 4px">${dLong(t.d)}, ${esc(t.k)}, ${e2(t.a)}</p>${t.p ? `<p class="dim sm" style="overflow-wrap:anywhere">${esc(t.p)}</p>` : ''}<div class="pick" style="margin-top:16px">${ALLC.map(k => `<button data-k="${k}" aria-pressed="${t.c === k}">${CATS[k]}</button>`).join('')}</div><label><input type="checkbox" id="allof" checked>Für alle Buchungen von ${esc(t.n)} merken</label><form id="rn" style="border-top:1px solid var(--line);margin-top:10px;padding-top:4px"><label class="f" style="display:grid"><span>Eigener Name${t.n !== t.o ? `, im Auszug steht ${esc(t.o)}` : ''}</span><input class="in" id="nn" style="width:100%;height:52px" maxlength="50" autocomplete="off" value="${esc(t.n)}"></label><label><input type="checkbox" id="amt" ${S.names[`${t.o.toLowerCase()}|${t.a}`] ? 'checked' : ''}>Nur bei genau ${n2(Math.abs(t.a))}</label><button class="main full">Umbenennen</button></form><button class="quiet full" id="shut" style="text-align:center;margin-top:12px">Schließen</button>`;
  D.querySelectorAll('[data-k]').forEach(b => b.onclick = () => { const back = snap(); assign(t, b.dataset.k, $('#allof').checked); D.close(); save(); draw(); toast(`${t.n} zählt jetzt zu ${CATS[b.dataset.k]}`, back); });
  $('#rn').onsubmit = e => {
    e.preventDefault(); const v = $('#nn').value.trim(), k = t.o.toLowerCase(), key = $('#amt').checked ? `${k}|${t.a}` : k, back = snap();
    if (key === k) delete S.names[`${k}|${t.a}`];
    if (v && v !== t.o) S.names[key] = v; else delete S.names[key];
    const now = Core.nameOf({ n: t.o, a: t.a }, S.names), was = t.n.toLowerCase(); if (S.per[was]) S.per[now.toLowerCase()] = S.per[was];
    D.close(); save(); draw(); toast(`Heißt jetzt ${now}`, back);
  };
  $('#shut').onclick = () => D.close(); D.showModal(); D.scrollTop = 0; D.focus();
}
$('#dlg').onclick = e => { if (e.target === $('#dlg')) $('#dlg').close(); };

/* Abos */
function subs() {
  const g = {}; if (!M.length) return []; const L = M[M.length - 1];
  live().filter(t => t.c === 'abos' && t.a < 0).forEach(t => { const k = t.n.toLowerCase(); if (!g[k] || g[k].d < t.d) g[k] = t; });
  return Object.entries(g).map(([k, t]) => ({ k, t, n: t.n, a: -t.a, per: S.per[k] || 1, d: t.d })).filter(x => x.per === 12 || x.d.slice(0, 7) >= plus(L, -1)).map(x => ({ ...x, mon: x.a / x.per })).sort((a, b) => b.mon - a.mon);
}
function abo() {
  if (!M.length) return none();
  const a = subs(), s = a.reduce((x, t) => x + t.mon, 0), off = a.filter(t => cut.has(t.k)).reduce((x, t) => x + t.mon, 0), mx = a[0]?.mon || 1, may = Core.recurring(live()).filter(t => !['abos', 'wohnen', 'vers', 'lebensmittel', 'essen', 'mobil'].includes(t.c));
  $('#view').innerHTML = `<div class="nar hero">${a.length ? `<h1>${a.length} ${a.length === 1 ? 'Abo kostet' : 'Abos kosten'} dich im Jahr <span class="big">${e0(s * 12)}</span></h1><p class="dim" style="margin-bottom:22px">Das sind ${e2(s)} im Monat. Markiere, worauf du verzichten könntest.</p>` : `<h2>Noch keine Abos erkannt</h2><p class="dim" style="margin:8px 0 22px">Ordne Buchungen der Kategorie „Abos“ zu, dann erscheinen sie hier.</p>`}<ul class="ab">${a.map((t, i) => `<li class="${cut.has(t.k) ? 'off' : ''}"><span><button data-e="${i}" aria-label="${esc(t.n)} bearbeiten" style="display:block;min-height:32px"><b>${esc(t.n)}</b></button><button class="dim sm" data-p="${i}" style="text-decoration:underline">${e2(t.a)} ${t.per === 12 ? 'im Jahr' : 'im Monat'}</button></span><button class="quiet" data-n="${i}" aria-pressed="${cut.has(t.k)}">${cut.has(t.k) ? 'Kann weg' : 'Behalten'}</button><span class="meter" style="width:${t.mon / mx * 100}%"></span></li>`).join('')}</ul>${a.length ? '<p class="dim sm">Tippe auf einen Namen zum Umbenennen und auf einen Betrag, um zwischen monatlich und jährlich zu wechseln.</p>' : ''}${may.length ? `<section style="margin-top:34px"><h2>Könnte auch ein Abo sein</h2><ul class="nx" style="margin-top:6px">${may.slice(0, 8).map((t, i) => `<li style="grid-template-columns:minmax(0,1fr) auto;align-items:center"><span>${esc(t.n)}, ${e2(-t.a)}</span><button class="lk" data-y="${i}">Ist ein Abo</button></li>`).join('')}</ul></section>` : ''}${off ? `<div class="win" role="status"><b>${e2(off * 12)}</b>sparst du im Jahr, wenn du die markierten Abos kündigst.</div>` : ''}</div>`;
  $$('[data-n]').forEach(b => b.onclick = () => { const i = b.dataset.n, k = a[i].k; cut.has(k) ? cut.delete(k) : cut.add(k); abo(); $(`[data-n="${i}"]`)?.focus({ preventScroll: true }); });
  $$('[data-e]').forEach(b => b.onclick = () => edit(a[b.dataset.e].t));
  $$('[data-p]').forEach(b => b.onclick = () => { const t = a[b.dataset.p]; S.per[t.k] = t.per === 12 ? 1 : 12; save(); abo(); });
  $$('[data-y]').forEach(b => b.onclick = () => { const back = snap(), t = may[b.dataset.y]; assign(t, 'abos', true); save(); abo(); toast(`${t.n} zählt jetzt zu Abos`, back); });
}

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
    next(); if (!job && live().some(t => !t.c)) job = { step: 'ask', skip: new Set() };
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
    S.txs = r.txs; S.rules = { ...b.rules, ...S.rules }; S.names = { ...b.names, ...S.names }; S.maps = { ...b.maps, ...S.maps }; S.per = { ...b.per, ...S.per }; S.goal ||= b.goal; $('#dlg').close(); await save(); draw(); toast(`${r.fresh} neue Buchungen eingespielt`);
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
const TAB = [['home', 'Start', ICON.wohnen], ['start', 'Monat', '<path d="M3 12c8 0 7-7 18-7M3 12h18M3 12c8 0 7 7 18 7"/>'], ['tx', 'Buchungen', '<path d="M4 6h16M4 12h16M4 18h10"/>'], ['abo', 'Abos', ICON.abos], ['imp', 'Einlesen', '<path d="M12 4v11M7 10l5 5 5-5M4 20h16"/>']];
$('#tabs').innerHTML = TAB.map(t => `<button data-v="${t[0]}">${ic(t[2])}${t[1]}</button>`).join('');
$$('#tabs button').forEach(b => b.onclick = () => { if (b.dataset.v === 'tx') { filt = 'alle'; q = ''; } go(b.dataset.v); });
$('#gear').onclick = () => go('set');
function go(v) { view = v; draw(); scrollTo(0, 0); }
function draw() {
  if (!S) return; calc(); document.body.dataset.v = view; const i = M.indexOf(m);
  $('#mon').textContent = m ? mLong(m) : ''; $('#prev').disabled = i <= 0; $('#next').disabled = i < 0 || i >= M.length - 1;
  $$('#tabs button').forEach(b => b.dataset.v === view ? b.setAttribute('aria-current', 'page') : b.removeAttribute('aria-current'));
  ({ home, start, tx: txv, abo, imp, set })[view]();
}
$('#prev').onclick = () => { m = M[M.indexOf(m) - 1]; draw(); }; $('#next').onclick = () => { m = M[M.indexOf(m) + 1]; draw(); };
$('#eye').onclick = () => $('#eye').setAttribute('aria-pressed', document.body.classList.toggle('hide'));
for (const x of ['dragover', 'drop']) addEventListener(x, e => e.preventDefault());
if ('serviceWorker' in navigator && location.protocol !== 'file:') {
  const had = navigator.serviceWorker.controller;
  // Neue Version nur auf dem leeren Sperrbildschirm übernehmen, nie mitten in der Arbeit.
  navigator.serviceWorker.addEventListener('controllerchange', () => { if (had && !S && ![...document.querySelectorAll('#lock input')].some(i => i.value)) location.reload(); });
  navigator.serviceWorker.register('sw.js').then(r => document.addEventListener('visibilitychange', () => { if (!document.hidden) r.update().catch(() => {}); })).catch(() => {});
}
lockScreen();
}
