// Pulls the full U.S. ETF universe + market data. Writes data/universe.json
// Sources: Nasdaq Trader symbol directory (all U.S.-listed ETFs), Yahoo Finance chart API (prices, dividends).
import fs from 'node:fs';

const UA = { 'User-Agent': 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124 Safari/537.36' };
const sleep = ms => new Promise(r => setTimeout(r, ms));
const T0 = Date.now(), BUDGET = (+process.env.FETCH_MINUTES || 14) * 60000;
let YH = { ...UA }, n429 = 0, nOk = 0;

// Yahoo is friendlier with a session cookie (helps on cloud/CI IPs)
async function yahooCookie() {
  try {
    const r = await fetch('https://fc.yahoo.com', { headers: UA, redirect: 'manual' });
    const sc = r.headers.getSetCookie ? r.headers.getSetCookie() : [r.headers.get('set-cookie')].filter(Boolean);
    const ck = sc.map(c => c.split(';')[0]).join('; ');
    if (ck) YH = { ...UA, Cookie: ck };
    console.log('yahoo cookie', ck ? 'ok' : 'none');
  } catch (e) { console.log('cookie failed', e.message); }
}

async function get(url, tries = 3) {
  for (let i = 0; i < tries; i++) {
    if (Date.now() - T0 > BUDGET) return null;
    try {
      const u = i % 2 ? url.replace('query1.', 'query2.') : url;
      const r = await fetch(u, { headers: YH, signal: AbortSignal.timeout(15000) });
      if (r.status === 429) { n429++; await sleep(2000 * (i + 1)); continue; }
      nOk++;
      if (!r.ok) return null;
      return await r.json();
    } catch (e) { await sleep(800 * (i + 1)); }
  }
  return null;
}

async function universe() {
  const txt = await (await fetch('https://www.nasdaqtrader.com/dynamic/symdir/nasdaqtraded.txt', { headers: UA })).text();
  const rows = txt.split('\n').map(l => l.split('|'));
  const h = rows[0];
  const iS = h.indexOf('Symbol'), iN = h.indexOf('Security Name'), iE = h.indexOf('ETF'), iT = h.indexOf('Test Issue'), iX = h.indexOf('Listing Exchange');
  const ex = { P: 'NYSE Arca', Z: 'Cboe BZX', Q: 'Nasdaq', N: 'NYSE', A: 'NYSE American', V: 'IEX' };
  return rows.slice(1).filter(r => r.length > 8 && r[iE] === 'Y' && r[iT] === 'N' && /^[A-Z]{1,5}$/.test(r[iS]))
    .map(r => ({ s: r[iS], name: r[iN].trim(), exch: ex[r[iX]] || r[iX] }));
}

function summarize(daily, weekly) {
  const out = {};
  if (daily) {
    const m = daily.meta || {};
    const c = (daily.indicators?.quote?.[0]?.close || []).filter(x => x != null);
    out.price = m.regularMarketPrice ?? c[c.length - 1];
    if (c.length >= 2) out.chg = (c[c.length - 1] / c[c.length - 2] - 1) * 100;
    out.ft = m.firstTradeDate || null;
    out.ln = m.longName || null;
  }
  if (weekly) {
    const ts = weekly.timestamp || [];
    const cl = weekly.indicators?.quote?.[0]?.close || [];
    const pts = [];
    ts.forEach((t, i) => { if (cl[i] != null) pts.push([t, +cl[i].toFixed(4)]); });
    out.w = pts.map(p => +p[1].toFixed(2));
    out.wt = pts.length ? [pts[0][0], pts[pts.length - 1][0]] : null;
    const now = Date.now() / 1000;
    const at = sec => { let best = null; for (const p of pts) { if (p[0] <= now - sec) best = p; } return best; };
    const last = pts[pts.length - 1];
    const y1 = at(365 * 86400), y3 = at(3 * 365 * 86400), y5 = at(5 * 365 * 86400 - 10 * 86400);
    if (last && y1) out.r1 = (last[1] / y1[1] - 1) * 100;
    if (last && y3) out.r3 = (Math.pow(last[1] / y3[1], 1 / 3) - 1) * 100;
    if (last && y5) out.r5 = (Math.pow(last[1] / y5[1], 1 / 5) - 1) * 100;
    const divs = Object.values(weekly.events?.dividends || {}).map(d => [d.date, d.amount]).sort((a, b) => a[0] - b[0]);
    out.dv = divs.map(d => [d[0], +d[1].toFixed(4)]);
    const ttm = divs.filter(d => d[0] > now - 365 * 86400);
    out.ttm = ttm.reduce((a, d) => a + d[1], 0);
    out.npay = ttm.length;
    // total return 1y including dividends (simple)
    if (last && y1) out.tr1 = ((last[1] + out.ttm) / y1[1] - 1) * 100;
  }
  return out;
}

async function main() {
  const list = await universe();
  console.log('universe', list.length);
  await yahooCookie();
  let prev = {};
  try { for (const e of JSON.parse(fs.readFileSync('data/universe.json', 'utf8')).etfs) prev[e.s] = e; console.log('previous data', Object.keys(prev).length); } catch (e) { console.log('no previous data'); }
  const res = [];
  let i = 0;
  const q = [...list];
  async function worker() {
    while (q.length) {
      const e = q.shift();
      const [d, w] = await Promise.all([
        get(`https://query1.finance.yahoo.com/v8/finance/chart/${e.s}?range=5d&interval=1d`),
        get(`https://query1.finance.yahoo.com/v8/finance/chart/${e.s}?range=5y&interval=1wk&events=div`)
      ]);
      const s = summarize(d?.chart?.result?.[0], w?.chart?.result?.[0]);
      const p = prev[e.s];
      // keep yesterday's numbers for anything that failed today
      res.push(s.price ? { ...(p || {}), ...e, ...s } : (p ? { ...p, ...e } : { ...e, ...s }));
      if (++i % 500 === 0) console.log(i, 'ok', nOk, '429s', n429, Math.round((Date.now() - T0) / 1000) + 's');
    }
  }
  await Promise.all(Array.from({ length: 8 }, worker));
  res.sort((a, b) => a.s.localeCompare(b.s));
  fs.mkdirSync('data', { recursive: true });
  fs.writeFileSync('data/universe.json', JSON.stringify({ updated: new Date().toISOString(), etfs: res }));
  console.log('with price', res.filter(r => r.price).length, 'ok', nOk, '429s', n429);
  if (res.filter(r => r.price).length < list.length * 0.5) { console.log('too little data, failing so the live site is kept'); process.exit(1); }
  try {
    const idx = await (await fetch('https://topdividendetfs.com/data/search-index.json', { headers: UA })).json();
    const g = {}; idx.filter(x => x.t === 'e' && x.g).forEach(x => g[x.s] = x.g);
    fs.writeFileSync('data/grades.json', JSON.stringify(g)); console.log('grades', Object.keys(g).length);
  } catch (e) { console.log('grades failed', e.message); }
}
main();
