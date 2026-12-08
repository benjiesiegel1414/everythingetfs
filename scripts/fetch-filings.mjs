// Tracks new ETF filings on SEC EDGAR: new fund series (485APOS / N-1A), crypto and commodity trust S-1s,
// and what happens next (485BPOS = effective, 485BXT = delayed). Incremental: only reads days not seen yet.
// Stores results in data/universe.json under "filings" (and re-writes GZ_OUT if set).
import fs from 'node:fs';

const UA = { 'User-Agent': 'Dividend Empire Co LLC business@topdividendetfs.com', 'Accept-Encoding': 'gzip, deflate' };
const DAY = 86400000;
const START_DAYS = +process.env.FILINGS_DAYS || 270;
const T0 = Date.now(), BUDGET = (+process.env.FILINGS_MINUTES || 12) * 60000;
const sleep = ms => new Promise(r => setTimeout(r, ms));
let last = 0;
async function get(url, asText = true, maxBytes = 0) {
  for (let i = 0; i < 3; i++) {
    const wait = 130 - (Date.now() - last); if (wait > 0) await sleep(wait); last = Date.now();
    try {
      const r = await fetch(url, { headers: UA });
      if (r.status === 404) return null;
      if (r.status === 429 || r.status >= 500) { await sleep(2000 * (i + 1)); continue; }
      if (!r.ok) return null;
      if (!maxBytes) return asText ? await r.text() : await r.arrayBuffer();
      const rd = r.body.getReader(); const parts = []; let n = 0;
      while (n < maxBytes) { const { done, value } = await rd.read(); if (done) break; parts.push(value); n += value.length; }
      try { await rd.cancel(); } catch (e) {}
      return new TextDecoder().decode(Buffer.concat(parts.map(p => Buffer.from(p))));
    } catch (e) { await sleep(1500); }
  }
  return null;
}

const U = JSON.parse(fs.readFileSync('data/universe.json', 'utf8'));
const F = U.filings || { days: [], series: {}, s1: {} };
F.days = F.days || []; F.series = F.series || {}; F.s1 = F.s1 || {};
const seen = new Set(F.days);

const CRYPTO = /bitcoin|ether|\beth\b|solana|\bsol\b|xrp|ripple|crypto|coin|doge|litecoin|avalanche|avax|\bsui\b|hbar|hedera|cardano|polkadot|chainlink|aptos|tron|bnb|pengu|trump|bonk|injective|stak/i;
const isETFName = n => /\bETF\b|exchange[- ]traded/i.test(n);

function parseIdx(txt) {
  const out = [];
  for (const line of txt.split('\n')) {
    const m = line.match(/^(\S+(?: \S+)?)\s{2,}(.+?)\s{2,}(\d+)\s+(\d{8})\s+(edgar\/data\/\S+\.txt)/);
    if (m) out.push({ form: m[1].trim(), co: m[2].trim(), cik: m[3], date: m[4], file: m[5] });
  }
  return out;
}
const adshOf = f => f.split('/').pop().replace('.txt', '');
const base = (cik, adsh) => `https://www.sec.gov/Archives/edgar/data/${cik}/${adsh.replace(/-/g, '')}`;
const iso = d => `${d.slice(0, 4)}-${d.slice(4, 6)}-${d.slice(6, 8)}`;

function parseHeader(h) {
  const series = [];
  const block = (h.match(/<NEW-SERIES-AND-CLASSES-CONTRACTS>([\s\S]*?)<\/NEW-SERIES-AND-CLASSES-CONTRACTS>/) || [])[1] || '';
  for (const m of block.matchAll(/<NEW-SERIES>([\s\S]*?)<\/NEW-SERIES>/g)) {
    const id = (m[1].match(/<SERIES-ID>(\S+)/) || [])[1]; const name = ((m[1].match(/<SERIES-NAME>(.+)/) || [])[1] || '').trim();
    const tk = [...m[1].matchAll(/<CLASS-CONTRACT-TICKER-SYMBOL>(\S+)/g)].map(x => x[1]);
    if (id && name) series.push({ id, name, tk: tk[0] || null });
  }
  const existing = [...h.matchAll(/<SERIES-ID>(S\d+)/g)].map(x => x[1]);
  const tickers = {}; for (const m of h.matchAll(/<SERIES>[\s\S]*?<SERIES-ID>(S\d+)[\s\S]*?<\/SERIES>/g)) { const t = m[0].match(/<CLASS-CONTRACT-TICKER-SYMBOL>(\S+)/); if (t) tickers[m[1]] = t[1]; }
  return { series, existing, tickers };
}

const clean = s => s.replace(/<[^>]+>/g, ' ').replace(/&nbsp;|&#160;/g, ' ').replace(/&amp;/g, '&').replace(/&#8217;|&rsquo;/g, "'").replace(/&#8220;|&#8221;|&ldquo;|&rdquo;/g, '"').replace(/&#\d+;/g, ' ').replace(/\s+/g, ' ');
async function docInfo(cik, adsh) {
  const idx = await get(`${base(cik, adsh)}/${adsh}-index.html`);
  if (!idx) return {};
  const doc = (idx.match(/href="(\/Archives\/edgar\/data\/[^"]+\.htm)"/) || [])[1];
  if (!doc) return {};
  const out = { doc: 'https://www.sec.gov' + doc };
  const html = await get(out.doc, true, 450000);
  if (!html) return out;
  const t = clean(html);
  const obj = t.match(/(The Fund['’]s investment objective is to[^.]{10,320}\.)/i) || t.match(/(The Fund seeks (?!to (?:meet|achieve|pursue) its)[^.]{10,320}\.)/i);
  if (obj && !/proxy|loaned|vote or consent|securities lending/i.test(obj[1])) out.obj = obj[1].trim();
  const fee = t.match(/Management Fees?\s*(?:\(\d\))?\s*(\d\.\d{2})\s*%/i); if (fee) out.fee = +fee[1];
  const tot = t.match(/Total Annual Fund Operating Expenses[^%]{0,80}?(\d\.\d{2})\s*%/i); if (tot) out.er = +tot[1];
  const tk = t.match(/Ticker(?: Symbol)?:?\s*([A-Z]{2,5})\b/); if (tk && !/NONE|TBD/.test(tk[1])) out.tk = tk[1];
  const ex = t.match(/(NYSE Arca|Nasdaq Stock Market|Cboe BZX|NYSE)/); if (ex) out.ex = ex[1];
  return out;
}

(async () => {
  const today = new Date(); const days = [];
  for (let d = START_DAYS; d >= 0; d--) {
    const dt = new Date(today.getTime() - d * DAY); const wd = dt.getUTCDay(); if (wd === 0 || wd === 6) continue;
    const ds = dt.toISOString().slice(0, 10).replace(/-/g, '');
    if (!seen.has(ds) || d <= 2) days.push(ds); // always re-read the last couple of days (index can be updated late)
  }
  console.log('index days to read', days.length);
  const rows = [];
  for (const ds of days) {
    if (Date.now() - T0 > BUDGET * 0.45) break;
    const q = Math.floor((+ds.slice(4, 6) - 1) / 3) + 1;
    const txt = await get(`https://www.sec.gov/Archives/edgar/daily-index/${ds.slice(0, 4)}/QTR${q}/form.${ds}.idx`);
    if (txt) rows.push(...parseIdx(txt));
    if (txt || ds < new Date(Date.now() - 3 * DAY).toISOString().slice(0, 10).replace(/-/g, '')) { if (!seen.has(ds)) { F.days.push(ds); seen.add(ds); } }
  }
  const uniq = {}; for (const r of rows) uniq[r.file] = r;
  const all = Object.values(uniq);
  // queue every candidate so nothing is lost if a run runs out of time
  F.done = F.done || []; F.queue = F.queue || [];
  const done = new Set(F.done); const inQ = new Set(F.queue.map(r => r.file));
  for (const r of all) if (/^(485APOS|N-1A|N-1A\/A|485BPOS|485BXT)$/.test(r.form) && !done.has(adshOf(r.file)) && !inQ.has(r.file)) { F.queue.push(r); inQ.add(r.file); }
  const markDone = r => { const a = adshOf(r.file); if (!done.has(a)) { done.add(a); F.done.push(a); } };
  const newF = F.queue.filter(r => /^(485APOS|N-1A|N-1A\/A)$/.test(r.form));
  newF.sort((a, b) => b.date.localeCompare(a.date)); // newest first
  const s1 = all.filter(r => /^S-1(\/A)?$/.test(r.form) && CRYPTO.test(r.co) && /trust|etf|fund/i.test(r.co));
  console.log('rows', all.length, 'new-series candidates', newF.length, 'crypto S-1', s1.length);

  // 1) new series
  let nNew = 0;
  for (const r of newF) {
    if (Date.now() - T0 > BUDGET * 0.8) break;
    const adsh = adshOf(r.file);
    if (done.has(adsh)) continue;
    const h = await get(`${base(r.cik, adsh)}/${adsh}.hdr.sgml`); if (!h) { if (r.date < new Date(Date.now() - 5 * DAY).toISOString().slice(0, 10).replace(/-/g, '')) markDone(r); continue; }
    markDone(r);
    const { series } = parseHeader(h);
    const etfs = series.filter(s => isETFName(s.name) || /etf/i.test(r.co));
    if (!etfs.length) continue;
    const info = etfs.length <= 3 ? await docInfo(r.cik, adsh) : { doc: null };
    for (const s of etfs) {
      if (F.series[s.id]) continue;
      F.series[s.id] = { id: s.id, n: s.name.replace(/\(TM\)|\(R\)/g, '').replace(/\s+/g, ' ').trim(), trust: r.co, cik: r.cik, adsh, form: r.form, filed: iso(r.date), tk: s.tk || (etfs.length === 1 ? info.tk : null) || null, doc: info.doc || null, obj: etfs.length === 1 ? info.obj || null : null, fee: etfs.length === 1 ? info.er || info.fee || null : null, ex: info.ex || null, multi: etfs.length };
      nNew++;
    }
  }
  console.log('new ETF series added', nNew, 'total', Object.keys(F.series).length);

  // 2) crypto / commodity trust S-1s
  for (const r of s1) {
    const adsh = adshOf(r.file); const k = r.cik;
    const cur = F.s1[k];
    if (cur && cur.adshs.includes(adsh)) continue;
    if (!cur) F.s1[k] = { cik: k, n: r.co, first: iso(r.date), last: iso(r.date), adshs: [adsh], forms: [r.form] };
    else { cur.last = iso(r.date) > cur.last ? iso(r.date) : cur.last; cur.adshs.push(adsh); cur.forms.push(r.form); }
  }

  // 3) follow-ups for pending series: 485BPOS (effective) and 485BXT (delay), only for trusts with pending funds
  const pendCik = new Set(Object.values(F.series).filter(s => !s.eff).map(s => s.cik));
  const apLeft = F.queue.some(r => /^(485APOS|N-1A|N-1A\/A)$/.test(r.form) && !done.has(adshOf(r.file)));
  const fol = apLeft ? [] : F.queue.filter(r => /^(485BPOS|485BXT)$/.test(r.form) && !done.has(adshOf(r.file)));
  F.checked = F.checked || [];
  const chk = new Set(F.checked);
  let nf = 0;
  for (const r of fol.sort((a, b) => a.date.localeCompare(b.date))) {
    if (Date.now() - T0 > BUDGET) break;
    const adsh = adshOf(r.file); if (chk.has(adsh)) { markDone(r); continue; }
    if (!pendCik.has(r.cik)) { markDone(r); continue; }
    const h = await get(`${base(r.cik, adsh)}/${adsh}.hdr.sgml`); if (!h) continue;
    chk.add(adsh); F.checked.push(adsh); markDone(r); nf++;
    const { existing, tickers } = parseHeader(h);
    for (const id of existing) {
      const s = F.series[id]; if (!s) continue;
      if (r.form === '485BPOS' && !s.eff) { s.eff = iso(r.date); s.effAdsh = adsh; }
      if (r.form === '485BXT' && !s.eff) { s.bxt = iso(r.date); s.bxtAdsh = adsh; }
      if (tickers[id] && !s.tk) s.tk = tickers[id];
    }
  }
  F.checked = F.checked.slice(-6000);
  F.queue = F.queue.filter(r => !done.has(adshOf(r.file)));
  F.done = F.done.slice(-30000);
  console.log('queue left', F.queue.length);
  console.log('follow-up filings checked', nf);
  F.days = F.days.sort().slice(-400);
  F.updated = new Date().toISOString();
  U.filings = F;
  fs.writeFileSync('data/universe.json', JSON.stringify(U));
  if (process.env.GZ_OUT) { const zlib = await import('node:zlib'); fs.writeFileSync(process.env.GZ_OUT, zlib.gzipSync(fs.readFileSync('data/universe.json'), { level: 9 })); console.log('wrote', process.env.GZ_OUT); }
})();
