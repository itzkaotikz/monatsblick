// Auswertungen. Reine Rechenfunktionen ohne Zugriff auf Oberfläche, Speicher oder Netz.
const Stats = (() => {
  const { KON } = Core, FIX = ['wohnen', 'vers', 'abos'];
  const MON = ['Januar', 'Februar', 'März', 'April', 'Mai', 'Juni', 'Juli', 'August', 'September', 'Oktober', 'November', 'Dezember'];
  const pad = n => String(n).padStart(2, '0');
  const day = d => Date.UTC(+d.slice(0, 4), +d.slice(5, 7) - 1, +d.slice(8, 10)) / 864e5;
  const iso = n => new Date(n * 864e5).toISOString().slice(0, 10); // n ist ein UTC-Tag, deshalb hier sicher
  const short = d => `${+d.slice(8)}. ${MON[+d.slice(5, 7) - 1].slice(0, 3)}`;
  const addMonth = (d, n) => { const x = +d.slice(0, 4) * 12 + +d.slice(5, 7) - 1 + n, y = Math.floor(x / 12), m = x % 12 + 1, last = new Date(Date.UTC(y, m, 0)).getUTCDate(); return `${y}-${pad(m)}-${pad(Math.min(+d.slice(8, 10), last))}`; };

  // Buchungen mit angezeigtem Namen (n), Name im Auszug (o), Kategorie (e), Art (kd) und Kaufdatum (b).
  function view(S) {
    const accs = Core.have(S.txs), kinds = S.kinds || {};
    const V = S.txs.filter(t => t.d.slice(0, 7) >= S.from).map(t => ({ ...t, o: t.n, n: Core.nameOf(t, S.names || {}), e: Core.eff(t, accs), b: (t.p || '').match(/(\d{4}-\d\d-\d\d)T\d\d/)?.[1] || t.d }));
    const g = {}; V.forEach(t => { if (t.a < 0 && KON.includes(t.e)) (g[t.n.toLowerCase()] ||= []).push(t); });
    const steady = new Set(Object.entries(g).filter(([, l]) => { const ms = new Set(l.map(t => t.d.slice(0, 7))), v = l.map(t => -t.a); return l.length >= 3 && ms.size === l.length && Math.max(...v) <= Math.min(...v) * 1.15; }).map(x => x[0]));
    V.forEach(t => { t.kd = !KON.includes(t.e) ? '' : t.kd || kinds[t.o.toLowerCase()] || (t.tag || t.e === 'reisen' ? 'once' : FIX.includes(t.e) || steady.has(t.n.toLowerCase()) ? 'fix' : 'var'); });
    return { V, accs };
  }

  function sum(l) {
    const r = { o: {}, inc: 0, inv: 0, tg: 0, kon: 0, fix: 0, var: 0, once: 0, n: l.length };
    for (const t of l) {
      if (t.e === 'um') continue;
      if (t.e === 'inc') r.inc += t.a; else if (t.e === 'inv') r.inv -= t.a; else if (t.e === 'tg') r.tg -= t.a;
      else { r.kon -= t.a; r[t.kd] -= t.a; r.o[t.e] = (r.o[t.e] || 0) - t.a; }
    }
    r.put = r.inc - r.kon; r.sav = r.put - r.inv - r.tg; return r;
  }

  // Zeiträume: Kalendermonate oder von Gehalt zu Gehalt.
  function periods(V, from, mode, today) {
    if (!V.length) return [];
    const ds = V.map(t => t.d).sort(), end = ds[ds.length - 1];
    if (mode === 'pay') {
      const pay = V.filter(t => t.a > 0 && t.e === 'inc' && /gehalt|lohn|salary|bezüge|bezuege|entgelt/i.test(`${t.n} ${t.o} ${t.p || ''} ${t.y || ''}`)).sort((a, b) => a.d < b.d ? -1 : 1);
      const mx = Math.max(0, ...pay.map(t => t.a)), st = [];
      for (const t of pay) {
        if (t.a < mx * .4) continue;
        if (st.length && day(t.d) - day(st[st.length - 1]) < 20) continue;
        while (st.length && day(t.d) - day(st[st.length - 1]) > 45) st.push(addMonth(st[st.length - 1], 1)); // Monat ohne erkanntes Gehalt
        if (!st.length || st[st.length - 1] < t.d) st.push(t.d);
      }
      if (st.length) {
        const out = st.map((d, i) => { const to = st[i + 1] || null, m = MON[+d.slice(5, 7) - 1]; return { id: 'p' + d, from: d, to, name: `Gehalt ${m}`, tick: m.slice(0, 3), range: to ? `${short(d)} bis ${short(iso(day(to) - 1))}` : `ab ${short(d)}, läuft`, running: !to }; });
        if (ds[0] < st[0]) out.unshift({ id: 'p0', from: ds[0], to: st[0], name: 'Vor dem ersten Gehalt', tick: 'davor', range: `${short(ds[0])} bis ${short(iso(day(st[0]) - 1))}`, partial: true });
        return out;
      }
    }
    const out = [], last = end.slice(0, 7);
    for (let k = ds[0].slice(0, 7); k <= last; k = addMonth(k + '-01', 1).slice(0, 7)) {
      const to = addMonth(k + '-01', 1), m = MON[+k.slice(5) - 1], running = k === today.slice(0, 7);
      out.push({ id: k, from: k + '-01', to, name: `${m} ${k.slice(0, 4)}`, tick: m.slice(0, 3), range: running ? `läuft, Stand ${short(end)}` : `${short(k + '-01')} bis ${short(iso(day(to) - 1))}`, running });
    }
    return out;
  }
  const inside = (l, p) => l.filter(t => t.d >= p.from && (!p.to || t.d < p.to));
  const complete = P => P.filter(p => !p.running && !p.partial);

  // Durchschnitt der vollständigen Zeiträume, ohne den gerade betrachteten.
  function avg(V, P, skip) {
    const c = complete(P).filter(p => p.id !== skip); if (!c.length) return null;
    const s = c.map(p => sum(inside(V, p))), f = k => s.reduce((a, x) => a + x[k], 0) / s.length, o = {};
    KON.forEach(k => { o[k] = s.reduce((a, x) => a + (x.o[k] || 0), 0) / s.length; });
    return { count: c.length, inc: f('inc'), kon: f('kon'), put: f('put'), inv: f('inv'), tg: f('tg'), sav: f('sav'), fix: f('fix'), var: f('var'), once: f('once'), o };
  }

  const group = (l, key = t => t.n) => { const g = new Map(); for (const t of l) { const k = key(t); g.has(k) || g.set(k, []); g.get(k).push(t); } return [...g].map(([k, x]) => ({ k, l: x, a: x.reduce((s, t) => s - t.a, 0), n: x.length })).sort((a, b) => b.a - a.a); };

  // Filter der Analyse. Leere Listen bedeuten: alles.
  function filter(V, f) {
    const w = (f.q || '').trim().toLowerCase(), has = (l, x) => !l?.length || l.includes(x);
    return V.filter(t => KON.includes(t.e) && !t.hide && has(f.acc, t.k) && has(f.cat, t.e) && has(f.kd, t.kd) && (!f.tag || t.tag === f.tag) && (!w || `${t.n} ${t.o}`.toLowerCase().includes(w)));
  }

  // Aufgelaufene Ausgaben je Tag seit Beginn des Zeitraums.
  function pace(l, p, until) {
    const len = Math.min(31, day(p.to || until) - day(p.from) + (p.to ? 0 : 1)), r = Array(Math.max(1, len)).fill(0);
    l.forEach(t => { const i = Math.min(len - 1, Math.max(0, day(t.d) - day(p.from))); r[i] -= t.a; });
    for (let i = 1; i < r.length; i++) r[i] += r[i - 1];
    return r;
  }

  // Wochentage nur mit echtem Kaufdatum. Manche Banken buchen nie am Wochenende, deren Daten würden täuschen.
  function weekdays(l) {
    const wd = d => (day(d) + 3) % 7, byAcc = group(l, t => t.k), ok = new Set(byAcc.filter(g => g.l.filter(t => wd(t.b) > 4).length >= Math.max(1, g.n * .1)).map(g => g.k));
    const use = l.filter(t => t.a < 0 && (t.b !== t.d || ok.has(t.k))), r = Array(7).fill(0); use.forEach(t => { r[wd(t.b)] -= t.a; });
    return { r, n: use.length };
  }

  // Verträge: alles Fixe, nach Name gebündelt. per: Rhythmus in Monaten, 0 heißt "kein Vertrag".
  function contracts(V, S) {
    const l = V.filter(t => t.kd === 'fix' && t.a < 0 && KON.includes(t.e)), end = V.reduce((a, t) => t.d > a ? t.d : a, ''), out = { on: [], ask: [] };
    for (const g of group(l, t => t.n.toLowerCase())) {
      const s = g.l.sort((a, b) => a.d < b.d ? -1 : 1), t = s[s.length - 1], per = S.per?.[g.k], age = day(end) - day(t.d); if (per === 0) continue;
      const low = Math.min(...s.slice(0, -1).map(x => -x.a), Infinity), c = { k: g.k, n: t.n, t, a: -t.a, per: per || 1, mon: -t.a / (per || 1), d: t.d, n_: s.length, up: low < Infinity && -t.a > low * 1.05 && -t.a - low >= 50 ? low : null, l: s };
      if (per ? age <= per * 31 + 15 : age <= 45) out.on.push(c); else if (!per && s.length === 1) out.ask.push(c);
    }
    out.on.sort((a, b) => b.mon - a.mon); out.mon = out.on.reduce((a, c) => a + c.mon, 0); return out;
  }

  const TWIN = [['KI-Dienste', /chatgpt|openai|claude|anthropic|gemini|perplexity|copilot|mistral/i], ['Videodienste', /netflix|disney|prime video|wow|sky|joyn|rtl|paramount|filmstream|serienbox/i], ['Musikdienste', /spotify|apple music|deezer|youtube music|tidal|musikabo/i], ['Cloudspeicher', /icloud|google one|dropbox|onedrive|cloudspeicher/i]];
  const DELIVERY = /lieferando|wolt|uber ?eats|lieferdienst|flink|gorillas/i;

  // Sparideen mit Betrag im Jahr. Sie überschneiden sich teilweise, deshalb gibt es bewusst keine Gesamtsumme.
  function ideas(V, P, S) {
    const c = complete(P), out = [], con = contracts(V, S), f = c.length ? 12 / c.length : 0, l = c.flatMap(p => inside(V, p)).filter(t => t.a < 0 && KON.includes(t.e) && t.kd === 'var');
    const cut = con.on.filter(x => (S.cut || []).includes(x.k)); if (cut.length) out.push({ id: 'cut', a: cut.reduce((s, x) => s + x.mon * 12, 0), t: 'Markierte Verträge kündigen', d: cut.map(x => x.n).join(', '), go: 'con' });
    for (const [n, re] of TWIN) { const x = con.on.filter(k => re.test(k.n) && !(S.cut || []).includes(k.k)); if (x.length > 1) { const s = x[x.length - 1]; out.push({ id: 'twin' + n, a: s.mon * 12, t: `${x.length} ${n} gleichzeitig`, d: `${x.map(k => k.n).join(' und ')}. Reicht dir eins? Ohne ${s.n} sparst du diesen Betrag.`, go: 'con' }); } }
    for (const x of con.on) if (x.up && !(S.cut || []).includes(x.k)) out.push({ id: 'up' + x.k, a: (x.a - x.up) * 12 / x.per, t: `${x.n} ist teurer geworden`, d: ['', x.up, x.a], go: 'con' });
    const del = l.filter(t => DELIVERY.test(t.n)), da = del.reduce((s, t) => s - t.a, 0); if (del.length >= 3) out.push({ id: 'del', a: da * f / 2, t: 'Nur halb so oft Essen bestellen', d: `Bisher ${(del.length / c.length).toFixed(1).replace('.', ',')}-mal im Monat.`, plan: { t: 'del', label: 'Lieferdienste', limit: da / c.length / 2 } });
    const sm = l.filter(t => t.a > -1500), sa = sm.reduce((s, t) => s - t.a, 0); if (sm.length >= 6) out.push({ id: 'small', a: sa * f / 3, t: 'Ein Drittel weniger kleine Käufe', d: `Bisher ${Math.round(sm.length / c.length)} Käufe unter 15 € im Monat.`, plan: { t: 'small', label: 'Käufe unter 15 €', limit: sa / c.length * 2 / 3 } });
    group(l, t => t.e).filter(g => g.k !== 'sonst').slice(0, 2).forEach(g => { if (g.a > 0) out.push({ id: 'cat' + g.k, a: g.a * f * .2, t: `20 % weniger für ${Core.CATS[g.k]}`, d: ['Bisher im Schnitt', g.a / c.length], plan: { t: 'cat', key: g.k, label: Core.CATS[g.k], limit: g.a / c.length * .8 } }); });
    return out.filter(x => x.a >= 1000).sort((a, b) => b.a - a.a);
  }
  const planned = (l, pl) => l.filter(t => KON.includes(t.e) && (pl.t === 'cat' ? t.e === pl.key && t.kd !== 'once' : t.kd === 'var' && (pl.t === 'del' ? DELIVERY.test(t.n) : t.a < 0 && t.a > -1500))).reduce((s, t) => s - t.a, 0);

  // Zusammenhängende Reisebuchungen, die noch keiner Reise zugeordnet sind.
  function trips(V) {
    const l = V.filter(t => t.e === 'reisen' && !t.tag).sort((a, b) => a.d < b.d ? -1 : 1), out = []; let c = [];
    const done = () => { if (c.length > 1 && c.reduce((s, t) => s - t.a, 0) >= 10000) out.push(c); c = []; };
    for (const t of l) { if (c.length && day(t.d) - day(c[c.length - 1].d) > 14) done(); c.push(t); } done(); return out;
  }

  return { MON, day, iso, short, addMonth, view, sum, periods, inside, complete, avg, group, filter, pace, weekdays, contracts, ideas, planned, trips };
})();
if (typeof module !== 'undefined') module.exports = Stats;
