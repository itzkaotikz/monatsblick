// Rechnen und Einlesen. Kein Zugriff auf Netz, Speicher oder Oberfläche.
const Core = (() => {
  const CATS = {
    wohnen: 'Wohnen', lebensmittel: 'Lebensmittel', essen: 'Essen gehen', mobil: 'Unterwegs', shopping: 'Shopping',
    freizeit: 'Freizeit', reisen: 'Reisen', gesund: 'Gesundheit', vers: 'Versicherung', abos: 'Abos', sonst: 'Sonstiges',
    inv: 'Investiert', tg: 'Tagesgeld', inc: 'Einkommen', um: 'Umbuchung'
  };
  const KON = Object.keys(CATS).slice(0, 11);
  const ACCOUNTS = ['Sparkasse', 'C24', 'Trade Republic', 'Scalable', 'Bison', 'PayPal', 'Kreditkarte'];
  const DEPOTS = ['Trade Republic', 'Scalable', 'Bison'];

  function decode(buf) {
    const b = new Uint8Array(buf);
    if (b[0] === 0xff && b[1] === 0xfe) return new TextDecoder('utf-16le').decode(b);
    try { return new TextDecoder('utf-8', { fatal: true }).decode(b); }
    catch { return new TextDecoder('windows-1252').decode(b); }
  }

  function parseCSV(text) {
    text = text.replace(/^\uFEFF/, '');
    const head = text.split(/\r?\n/).slice(0, 30).join('\n');
    const sep = [';', '\t', ','].map(s => [s, head.split(s).length]).sort((a, b) => b[1] - a[1])[0][0];
    const rows = []; let row = [], cell = '', quoted = false;
    for (let i = 0; i < text.length; i++) {
      const c = text[i];
      if (quoted) {
        if (c === '"') { if (text[i + 1] === '"') { cell += '"'; i++; } else quoted = false; }
        else cell += c;
      } else if (c === '"' && cell.trim() === '') { quoted = true; cell = ''; }
      else if (c === sep) { row.push(cell.trim()); cell = ''; }
      else if (c === '\n' || c === '\r') {
        if (c === '\r' && text[i + 1] === '\n') i++;
        row.push(cell.trim()); cell = ''; if (row.some(x => x)) rows.push(row); row = [];
      } else cell += c;
    }
    row.push(cell.trim()); if (row.some(x => x)) rows.push(row);
    return rows;
  }

  function toDate(s) {
    s = (s || '').trim(); let y, m, d, r;
    if ((r = s.match(/^(\d{4})-(\d\d)-(\d\d)/))) [, y, m, d] = r;
    else if ((r = s.match(/^(\d{1,2})[./](\d{1,2})[./](\d{4}|\d\d)(?!\d)/))) { [, d, m, y] = r; if (y.length === 2) y = '20' + y; }
    else return null;
    const t = new Date(+y, m - 1, +d);
    if (t.getMonth() !== m - 1 || t.getDate() !== +d) return null;
    return `${y}-${String(m).padStart(2, '0')}-${String(d).padStart(2, '0')}`;
  }

  // Dezimalzeichen gilt für die ganze Spalte, sonst wäre "1.250" mehrdeutig.
  const commaColumn = vals => vals.some(v => /,\d{1,2}\D*$/.test(v));
  function toCents(s, comma) {
    let t = (s || '').replace(/[−–]/g, '-').replace(/[^\d.,+-]/g, '');
    if (!/\d/.test(t)) return null;
    const neg = t.startsWith('-') || t.endsWith('-');
    t = t.replace(/[+-]/g, '');
    t = comma ? t.replace(/\./g, '').replace(',', '.') : t.replace(/,/g, '');
    const n = Number(t);
    return Number.isFinite(n) ? Math.round(n * 100 + 1e-7) * (neg ? -1 : 1) : null;
  }

  const COL = {
    date: [/^buchungs(tag|datum)$/i, /^datum$/i, /^date$/i, /^datetime$/i, /datum|date/i, /valuta/i],
    amount: [/^betrag( \(?(eur|€)\)?)?$/i, /^amount$/i, /^umsatz$/i, /betrag|amount/i],
    name: [/beg(ue|ü)nstigt|zahlungspflicht/i, /zahlungsempf|empf(ä|ae)nger|gegenpartei|auftraggeber|counterparty|payee|händler|merchant/i, /^name$/i, /^(beschreibung|description|titel)$/i],
    purpose: [/verwendungszweck/i, /beschreibung|description|reference|referenz|zweck/i],
    type: [/^buchungstext$/i, /^(transaktions)?typ$|^type$|transaktionsart/i],
    status: [/^info$/i, /^status$/i],
    own: [/^monatsblick-kategorie$/i], acc: [/^monatsblick-konto$/i]
  };
  const sign = h => h.map(x => x.toLowerCase()).join('|');
  function detect(rows, saved = {}) {
    for (let i = 0; i < Math.min(30, rows.length); i++) {
      const h = rows[i]; if (h.length < 3) continue;
      if (saved[sign(h)]) return { row: i, header: h, map: saved[sign(h)], guess: null };
      const map = {}, used = new Set();
      for (const k in COL) for (const re of COL[k]) {
        const j = h.findIndex((x, n) => !used.has(n) && re.test(x));
        if (j >= 0) { map[k] = j; used.add(j); break; }
      }
      if (map.date != null && map.amount != null) {
        const guess = h.some(x => /glaeubiger|gläubiger/i.test(x)) && h.some(x => /auftragskonto/i.test(x)) ? 'Sparkasse' : map.own != null && map.acc != null ? 'Mehrere Konten' : null;
        return { row: i, header: h, map, guess, complete: map.name != null };
      }
    }
    const i = rows.findIndex(r => r.length >= 3);
    return i < 0 ? null : { row: i, header: rows[i], map: {}, guess: null, complete: false };
  }

  function nice(name, purpose) {
    let n = (name || '').trim(), p = (purpose || '').trim();
    if (/paypal/i.test(n)) { const r = p.match(/einkauf bei\s+(.+?)(?:\s{2,}|,|$)/i); if (r) n = r[1]; }
    if (!n) n = p.slice(0, 40);
    n = n.replace(/\/\/.*$/, '').replace(/\s+/g, ' ').replace(/(\s+[#\d][\d./-]*)+$/, '').trim();
    return (n || 'Ohne Namen').slice(0, 60);
  }

  const RULES = [
    ['abos', /netflix|spotify|disney ?(\+|plus)|prime video|amazon prime|dazn|wow tv|sky deutschland|youtube|apple\.com|icloud|google one|audible|adobe|openai|anthropic|claude\.ai|microsoft 365|playstation|nintendo|fitness|fitx|mcfit|urban sports|telekom|vodafone|o2|telefonica|congstar|1&1|drillisch|filmstream|serienbox|musikabo/],
    ['vers', /versicherung|allianz|huk|ergo|axa|debeka|devk|getsafe|haftpflicht|cosmos/],
    ['wohnen', /\bmiete\b|warmmiete|kaltmiete|hausverwaltung|stadtwerke|stromabschlag|vattenfall|e\.on|enbw|rundfunk|ard zdf/],
    ['lebensmittel', /\brewe\b|edeka|\baldi\b|\blidl\b|penny|\bnetto\b|kaufland|\bnorma\b|alnatura|denns|biomarkt|supermarkt|discounter|bäckerei|baeckerei|flink|picnic/],
    ['essen', /lieferando|wolt|uber ?eats|restaurant|pizz|burger|mcdonald|subway|starbucks|\bcafe\b|\bcafé\b|kantine|ramen|sushi|döner|doener|imbiss|lieferdienst|\bbar\b/],
    ['mobil', /deutsche bahn|db vertrieb|\bbvg\b|\bmvg\b|\bhvv\b|\bkvb\b|\bvvs\b|\brmv\b|uber|bolt|freenow|taxi|tier mobility|shell|aral|\besso\b|\bjet\b|tankstelle|flixbus|monatsticket|sixt|miles/],
    ['gesund', /apotheke|arzt|praxis|zahn|klinik|\bdm\b|dm-drogerie|rossmann|drogerie/],
    ['reisen', /booking\.com|airbnb|hotel|hostel|lufthansa|ryanair|easyjet|eurowings|wizz air/],
    ['freizeit', /kino|theater|konzert|eventim|ticketmaster|steam/],
    ['shopping', /amazon|zalando|ebay|h&m|\bzara\b|ikea|mediamarkt|media markt|saturn|\botto\b|decathlon|about you|vinted|uniqlo|onlinehändler/]
  ];
  const targetOf = s => /trade ?republic/i.test(s) ? 'Trade Republic' : /scalable|baader bank/i.test(s) ? 'Scalable' : /\bbison\b|euwax/i.test(s) ? 'Bison' : /\bc24\b/i.test(s) ? 'C24' : null;

  function classify({ n, p = '', y = '', a, k }, rules = {}) {
    const key = n.toLowerCase(); if (rules[key]) return { c: rules[key] };
    const all = `${n} ${p} ${y}`.toLowerCase();
    if (DEPOTS.includes(k)) {
      if (/zins|interest|dividend/.test(all)) return { c: 'inc' };
      if (/\bbuy\b|\bsell\b|\bkauf|verkauf|sparplan|savings.?plan/.test(all)) return { c: 'inv' };
      if (/einzahlung|auszahlung|deposit|withdrawal|überweisung|transfer|inbound|outbound/.test(all)) return { c: 'um' };
    }
    if (/scalable\s+(tg|tagesgeld)/.test(all)) return { c: 'tg' };
    if (/^top-up [0-9a-f]{4}\b/i.test(p) && k !== 'Trade Republic') return { c: 'um', to: 'Trade Republic' };
    if (/etf.?sparplan|broker sparplan/.test(all)) return { c: 'inv' };
    if (/paypal/i.test(n) && a < 0) return { c: 'essen' };
    const to = targetOf(`${n} ${p}`);
    // Scalable: Sparpläne sind Investment, alles andere geht aufs Tagesgeld oder kommt von dort.
    if (to === 'Scalable' && k !== to) return { c: /sparplan/.test(all) ? 'inv' : 'tg' };
    if (to && to !== k) return { c: 'um', to };
    if (/kreditkartenabrechnung|umbuchung|übertrag/.test(all)) return { c: 'um' };
    if (a > 0 && /lohn|gehalt|bezüge|bezuege|salary|entgelt/.test(all)) return { c: 'inc' };
    for (const [c, re] of RULES) if (re.test(n.toLowerCase())) return { c };
    if (a > 0) return { c: null };
    for (const [c, re] of RULES) if (c !== 'essen' && re.test(p.toLowerCase())) return { c };
    return { c: null };
  }

  function build(rows, det, account, rules = {}) {
    const { map } = det, body = rows.slice(det.row + 1), comma = commaColumn(body.map(r => r[map.amount] || ''));
    const seen = {}, txs = []; let bad = 0, pending = 0;
    for (const r of body) {
      const g = k => map[k] == null ? '' : r[map[k]] || '';
      const d = toDate(g('date')), a = toCents(g('amount'), comma);
      if (/vorgemerkt|pending|ausstehend/i.test(g('status'))) { pending++; continue; }
      if (!d || a === null) { bad++; continue; }
      if (!a) continue;
      const p = g('purpose').replace(/\s+/g, ' ').slice(0, 160), n = nice(g('name'), p), y = g('type');
      const cat = map.own != null && map.acc != null ? Object.keys(CATS).find(c => CATS[c] === g('own')) : null, k = cat ? g('acc') : account;
      const base = [k, d, a, n.toLowerCase(), p.toLowerCase()].join('|');
      seen[base] = (seen[base] || 0) + 1;
      txs.push({ id: base + '|' + seen[base], d, a, n, p, y, k, ...(cat ? { c: cat, x: 1 } : classify({ n, p, y, a, k }, rules)) });
    }
    return { txs, bad, pending };
  }

  // Gleiche Buchung wird nur einmal übernommen, bei Konflikt gewinnt die zuletzt bearbeitete.
  function merge(old, add) {
    const m = new Map(old.map(t => [t.id, t])), key = t => [t.k, t.d, t.a].join('|'), ready = {}; let fresh = 0;
    // Vorbereitete Buchungen (x) decken dieselbe Buchung aus einem späteren Bankexport ab.
    for (const t of old) if (t.x) ready[key(t)] = (ready[key(t)] || 0) + 1;
    for (const t of add) { const o = m.get(t.id); if (!o && !t.x && ready[key(t)] > 0) { ready[key(t)]--; continue; } if (!o) { m.set(t.id, t); fresh++; } else if ((t.u || 0) > (o.u || 0)) m.set(t.id, t); }
    return { txs: [...m.values()], fresh, dup: add.length - fresh };
  }

  // Überweisung an ein Depot zählt als investiert, solange dessen eigene Umsätze fehlen.
  const have = txs => new Set(txs.map(t => t.k));
  const eff = (t, accs) => t.c === 'um' ? (DEPOTS.includes(t.to) && !accs.has(t.to) ? 'inv' : 'um') : t.c || (t.a > 0 ? 'inc' : 'sonst');

  function sum(txs, month, accs) {
    const o = {}; let inc = 0, inv = 0, tg = 0, kon = 0;
    for (const t of txs) {
      if (!t.d.startsWith(month)) continue;
      const c = eff(t, accs);
      if (c === 'um') continue;
      if (c === 'inc') inc += t.a; else if (c === 'inv') inv -= t.a; else if (c === 'tg') tg -= t.a; else { kon -= t.a; o[c] = (o[c] || 0) - t.a; }
    }
    // put: alles Zurückgelegte, sav: davon auf den Konten geblieben (kann negativ sein)
    return { o, inc, inv, tg, kon, put: inc - kon, sav: inc - inv - tg - kon };
  }

  function months(txs, from) {
    const l = [...new Set(txs.map(t => t.d.slice(0, 7)))].filter(x => x >= from).sort(), out = [];
    if (!l.length) return out;
    let [y, m] = l[0].split('-').map(Number);
    for (let k = l[0]; k <= l[l.length - 1]; k = `${y}-${String(m).padStart(2, '0')}`) { out.push(k); if (++m > 12) { m = 1; y++; } }
    return out;
  }

  // Wiederkehrend: in mindestens zwei Monaten genau einmal, Betrag höchstens 15 % verschieden.
  function recurring(txs) {
    const g = {};
    for (const t of txs) if (t.a < 0 && !['um', 'inv', 'tg'].includes(t.c)) (g[t.n.toLowerCase()] ||= []).push(t);
    return Object.values(g).filter(l => {
      const ms = l.map(t => t.d.slice(0, 7)), v = l.map(t => -t.a);
      return l.length >= 2 && new Set(ms).size === l.length && Math.max(...v) <= Math.min(...v) * 1.15;
    }).map(l => l.sort((a, b) => a.d < b.d ? 1 : -1)[0]);
  }

  // Bringt ältere Datenbestände und Backups auf den aktuellen Stand.
  function migrate(s) {
    if ((s.v || 1) < 3) for (const t of s.txs) if (t.c === 'um' && !t.u && /scalable/i.test(`${t.n} ${t.p} ${t.to || ''}`)) { t.c = /sparplan/i.test(`${t.n} ${t.p}`) ? 'inv' : 'tg'; delete t.to; }
    return { names: {}, kinds: {}, per: {}, cut: [], budgets: {}, con: {}, tags: [], pots: [], worth: {}, views: [], plans: [], ...s, mode: s.mode === 'cal' ? 'cal' : 'my', v: 4 };
  }

  // Eigener Name: erst für genau diesen Betrag, sonst für den Händler, sonst wie im Auszug.
  const nameOf = (t, names) => { const k = t.n.toLowerCase(); return names[`${k}|${t.a}`] || names[k] || t.n; };

  return { migrate, nameOf, CATS, KON, ACCOUNTS, DEPOTS, decode, parseCSV, toDate, toCents, detect, sign, build, classify, merge, have, eff, sum, months, recurring, nice };
})();
if (typeof module !== 'undefined') module.exports = Core;
