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

async function get(url, tries = 3, force = false) {
  for (let i = 0; i < tries; i++) {
    if (!force && Date.now() - T0 > BUDGET) return null;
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

function history(weekly) {
  const out = {};
  const ts = weekly.timestamp || [];
  const cl = weekly.indicators?.quote?.[0]?.close || [];
  const pts = [];
  ts.forEach((t, i) => { if (cl[i] != null) pts.push([t, +cl[i].toFixed(4)]); });
  out.w = pts.map(p => +p[1].toFixed(2));
  out.wts = pts.map(p => p[0]);
  out.wt = pts.length ? [pts[0][0], pts[pts.length - 1][0]] : null;
  const divs = Object.values(weekly.events?.dividends || {}).map(d => [d.date, d.amount]).sort((a, b) => a[0] - b[0]);
  out.dv = divs.map(d => [d[0], +d[1].toFixed(4)]);
  const m = weekly.meta || {};
  if (m.firstTradeDate) out.ft = m.firstTradeDate;
  if (m.longName) out.ln = m.longName;
  if (m.regularMarketPrice) out.price = m.regularMarketPrice;
  out.ht = Math.floor(Date.now() / 1000);
  return out;
}

// returns, trailing dividends etc. from stored history + latest price
function derive(e) {
  const now = Date.now() / 1000;
  const w = e.w || [], wts = e.wts || [];
  const pts = w.map((c, i) => [wts[i] ?? ((e.wt?.[0] || 0) + i * 7 * 86400), c]);
  const price = e.price || (pts.length ? pts[pts.length - 1][1] : null);
  const at = sec => { let best = null; for (const p of pts) { if (p[0] <= now - sec) best = p; } return best; };
  const y1 = at(365 * 86400), y3 = at(3 * 365 * 86400), y5 = at(5 * 365 * 86400 - 10 * 86400);
  delete e.r1; delete e.r3; delete e.r5; delete e.tr1;
  if (price && y1) e.r1 = (price / y1[1] - 1) * 100;
  if (price && y3) e.r3 = (Math.pow(price / y3[1], 1 / 3) - 1) * 100;
  if (price && y5) e.r5 = (Math.pow(price / y5[1], 1 / 5) - 1) * 100;
  const ttm = (e.dv || []).filter(d => d[0] > now - 365 * 86400);
  e.ttm = ttm.reduce((a, d) => a + d[1], 0);
  e.npay = ttm.length;
  if (price && y1) e.tr1 = ((price + e.ttm) / y1[1] - 1) * 100;
  return e;
}

async function crumbFor() {
  try { const r = await fetch('https://query1.finance.yahoo.com/v1/test/getcrumb', { headers: YH }); const t = (await r.text()).trim(); return r.ok && t && t.length < 40 ? t : null; } catch (e) { return null; }
}

async function quotes(syms) {
  const crumb = await crumbFor();
  console.log('crumb', crumb ? 'ok' : 'none');
  const out = {};
  if (!crumb) return out;
  for (let i = 0; i < syms.length; i += 100) {
    const b = syms.slice(i, i + 100);
    const j = await get(`https://query1.finance.yahoo.com/v7/finance/quote?symbols=${b.join(',')}&crumb=${encodeURIComponent(crumb)}`, 4, true);
    for (const q of j?.quoteResponse?.result || []) {
      if (!q.regularMarketPrice) continue;
      out[q.symbol] = {
        price: q.regularMarketPrice, chg: q.regularMarketChangePercent,
        ln: q.longName || undefined, ft: q.firstTradeDateMilliseconds ? Math.floor(q.firstTradeDateMilliseconds / 1000) : undefined,
        aum: q.netAssets || undefined, er: q.netExpenseRatio ?? undefined,
        adv: q.averageDailyVolume3Month || undefined,
        spr: q.bid > 0 && q.ask > q.bid && (q.ask - q.bid) / ((q.ask + q.bid) / 2) < 0.05 ? +((q.ask - q.bid) / ((q.ask + q.bid) / 2) * 100).toFixed(3) : undefined, qt: Math.floor(Date.now() / 1000)
      };
    }
    await sleep(250);
  }
  console.log('quotes', Object.keys(out).length);
  return out;
}

// CI mode: GitHub's runners get blocked by Yahoo, so the daily data is produced
// elsewhere and published as a gzipped JSON file. DATA_URL points at it.
async function fromUrl(url) {
  const zlib = await import('node:zlib');
  const r = await fetch(url, { headers: UA, redirect: 'follow' });
  if (!r.ok) throw new Error('data download ' + r.status);
  const buf = Buffer.from(await r.arrayBuffer());
  const txt = (buf[0] === 0x1f && buf[1] === 0x8b) ? zlib.gunzipSync(buf).toString('utf8') : buf.toString('utf8');
  const d = JSON.parse(txt);
  if (!d.etfs || d.etfs.length < 3000) throw new Error('data file looks incomplete');
  const ageH = (Date.now() - Date.parse(d.updated)) / 3600000;
  console.log('downloaded', d.etfs.length, 'ETFs, updated', d.updated, '(' + ageH.toFixed(1) + 'h old)');
  // refresh trailing stats against today's clock
  d.etfs = d.etfs.map(derive);
  fs.mkdirSync('data', { recursive: true });
  fs.writeFileSync('data/universe.json', JSON.stringify(d));
}

// daily blog posts are published as JSON files in the public Drive folder,
// listed in a small public sheet (slug, file_id, date, ticker, title)
async function blogPosts() {
  const id = process.env.BLOG_POINTER; if (!id) return;
  try {
    const csv = await (await fetch(`https://docs.google.com/spreadsheets/d/${id}/gviz/tq?tqx=out:csv`, { headers: UA })).text();
    const rows = csv.split('\n').slice(1).map(l => (l.match(/"([^"]*)"/g) || []).map(x => x.slice(1, -1))).filter(r => r[0] && r[1]);
    let prev = [];
    try { prev = JSON.parse(fs.readFileSync('data/blog-remote.json', 'utf8')); } catch (e) {}
    const have = Object.fromEntries(prev.map(p => [p.slug, p]));
    const out = [];
    for (const [slug, fid] of rows) {
      if (have[slug] && have[slug]._fid === fid) { out.push(have[slug]); continue; }
      try {
        const r = await fetch(`https://drive.usercontent.google.com/download?id=${fid}&export=download&confirm=t`, { headers: UA });
        const p = JSON.parse(await r.text());
        if (p.slug && p.html && p.title) { p._fid = fid; out.push(p); }
      } catch (e) { console.log('blog post failed', slug, e.message); if (have[slug]) out.push(have[slug]); }
    }
    fs.mkdirSync('data', { recursive: true });
    fs.writeFileSync('data/blog-remote.json', JSON.stringify(out));
    console.log('blog posts', out.length);
  } catch (e) { console.log('blog index failed', e.message); }
}

async function grades() {
  try {
    const idx = await (await fetch('https://topdividendetfs.com/data/search-index.json', { headers: UA })).json();
    const g = {}; idx.filter(x => x.t === 'e' && x.g).forEach(x => g[x.s] = x.g);
    fs.mkdirSync('data', { recursive: true });
    fs.writeFileSync('data/grades.json', JSON.stringify(g)); console.log('grades', Object.keys(g).length);
  } catch (e) { console.log('grades failed', e.message); }
}

async function main() {
  if (process.env.DATA_POINTER || process.env.DATA_URL) {
    try {
      let url = process.env.DATA_URL;
      if (process.env.DATA_POINTER) {
        // a tiny public sheet holds the Drive file id of the latest data file
        const csv = await (await fetch(`https://docs.google.com/spreadsheets/d/${process.env.DATA_POINTER}/gviz/tq?tqx=out:csv`, { headers: UA })).text();
        const id = csv.split('\n')[1]?.split(',')[0]?.replace(/"/g, '').trim();
        if (!id) throw new Error('no file id in pointer sheet');
        url = `https://drive.usercontent.google.com/download?id=${id}&export=download&confirm=t`;
      }
      await fromUrl(url);
    }
    catch (e) {
      console.log('download failed:', e.message);
      if (!fs.existsSync('data/universe.json')) process.exit(1);
      console.log('using cached data');
    }
    await grades();
    await blogPosts();
    return;
  }
  const list = await universe();
  console.log('universe', list.length);
  await yahooCookie();
  const prev = {};
  try { for (const e of JSON.parse(fs.readFileSync('data/universe.json', 'utf8')).etfs) prev[e.s] = e; console.log('previous data', Object.keys(prev).length); } catch (e) { console.log('no previous data'); }

  const Q = await quotes(list.map(e => e.s));

  // refresh price history, oldest (or missing) first, inside the time budget
  const order = [...list].sort((a, b) => (prev[a.s]?.ht || 0) - (prev[b.s]?.ht || 0));
  const H = {};
  let i = 0;
  const q = [...order];
  async function worker() {
    while (q.length && Date.now() - T0 < BUDGET) {
      const e = q.shift();
      const w = await get(`https://query1.finance.yahoo.com/v8/finance/chart/${e.s}?range=5y&interval=1wk&events=div`);
      const r = w?.chart?.result?.[0];
      if (r) H[e.s] = history(r);
      if (++i % 250 === 0) console.log('history', i, 'ok', Object.keys(H).length, '429s', n429, Math.round((Date.now() - T0) / 1000) + 's');
    }
  }
  await Promise.all(Array.from({ length: +process.env.WORKERS || 6 }, worker));
  console.log('history refreshed', Object.keys(H).length, 'of', list.length);

  // full since-inception history (monthly) for the largest funds, refreshed every ~20 days
  const MX = {};
  const bigs = list.map(e => ({ e, aum: (Q[e.s]?.aum) || prev[e.s]?.aum || 0, mt: prev[e.s]?.mx?.t || 0 }))
    .filter(x => x.aum > 2e8).sort((a, b) => a.mt - b.mt).filter(x => Date.now() / 1000 - x.mt > 20 * 86400)
    .slice(0, +process.env.MAX_HIST || 400);
  const mq = [...bigs];
  async function mworker() {
    while (mq.length && Date.now() - T0 < BUDGET + 4 * 60000) {
      const { e } = mq.shift();
      const j = await get(`https://query1.finance.yahoo.com/v8/finance/chart/${e.s}?range=max&interval=1mo&events=div`, 2, true);
      const r = j?.chart?.result?.[0]; if (!r) continue;
      const ts = r.timestamp || [], cl = r.indicators?.quote?.[0]?.close || [];
      const pts = []; ts.forEach((t, i) => { if (cl[i] != null && cl[i] > 0) pts.push([t, cl[i]]); });
      if (pts.length < 13) continue;
      const dv = Object.values(r.events?.dividends || {}).map(d => [d.date, d.amount]).sort((a, b) => a[0] - b[0]);
      let sh = 1, di = 0; for (let i = 0; i < pts.length; i++) { while (di < dv.length && dv[di][0] <= pts[i][0]) { if (i > 0) sh += sh * dv[di][1] / pts[i][1]; di++; } pts[i].push(sh * pts[i][1]); }
      const a = pts[0], z = pts[pts.length - 1], yrs = (z[0] - a[0]) / (365.25 * 86400);
      MX[e.s] = { t: Math.floor(Date.now() / 1000), s: a[0], y: +yrs.toFixed(2), cum: +((z[2] / a[2] - 1) * 100).toFixed(1), ann: +((Math.pow(z[2] / a[2], 1 / yrs) - 1) * 100).toFixed(2), pcum: +((z[1] / a[1] - 1) * 100).toFixed(1) };
    }
  }
  await Promise.all(Array.from({ length: 4 }, mworker));
  console.log('since-inception history', Object.keys(MX).length);

  // top 10 holdings + sector mix (Yahoo quoteSummary), biggest funds first, each refreshed about weekly
  const HD = {};
  const crumb2 = await crumbFor();
  if (crumb2) {
    const hq = list.map(e => ({ e, aum: (Q[e.s]?.aum) || prev[e.s]?.aum || 0, ht: prev[e.s]?.hold?.t || 0 }))
      .filter(x => process.env.HOLD_FORCE || Date.now() / 1000 - x.ht > 6.5 * 86400).sort((a, b) => b.aum - a.aum).slice(0, +process.env.HOLD_MAX || 1200);
    async function hworker() {
      while (hq.length && Date.now() - T0 < BUDGET + 9 * 60000) {
        const { e } = hq.shift();
        const j = await get(`https://query2.finance.yahoo.com/v10/finance/quoteSummary/${e.s}?modules=topHoldings&crumb=${encodeURIComponent(crumb2)}`, 2, true);
        const th = j?.quoteSummary?.result?.[0]?.topHoldings;
        if (!th) { HD[e.s] = { t: Math.floor(Date.now() / 1000), top: [] }; continue; }
        const top = (th.holdings || []).slice(0, 10).map(h => [h.symbol || '', (h.holdingName || '').slice(0, 60), +((h.holdingPercent?.raw || 0) * 100).toFixed(2)]);
        const sec = {}; for (const o of th.sectorWeightings || []) for (const [k, v] of Object.entries(o)) if (v?.raw > 0.001) sec[k] = +(v.raw * 100).toFixed(1);
        HD[e.s] = { t: Math.floor(Date.now() / 1000), top, sec, st: th.stockPosition?.raw != null ? +(th.stockPosition.raw * 100).toFixed(1) : undefined, bd: th.bondPosition?.raw != null ? +(th.bondPosition.raw * 100).toFixed(1) : undefined };
        const eq = th.equityHoldings || {}; const r2 = v => v?.raw > 0.0005 && v.raw < 5 ? +(1 / v.raw).toFixed(2) : undefined; // Yahoo reports these ratios inverted (earnings yield etc.)
        Object.assign(HD[e.s], { pe: r2(eq.priceToEarnings), pb: r2(eq.priceToBook), ps: r2(eq.priceToSales), pcf: r2(eq.priceToCashflow), });
      }
    }
    await Promise.all(Array.from({ length: 4 }, hworker));
  }
  console.log('holdings refreshed', Object.keys(HD).length);

  const res = list.map(e => {
    const p = prev[e.s] || {};
    const x = { ...p, ...e, ...(H[e.s] || {}) };
    if (MX[e.s]) x.mx = MX[e.s];
    if (HD[e.s]) { x.hold = HD[e.s]; if (HD[e.s].pe) { const ph = (p.peh || []).filter(r => r[0] < HD[e.s].t - 5 * 86400); ph.push([HD[e.s].t, HD[e.s].pe]); x.peh = ph.slice(-260); } }
    const qq = Q[e.s];
    if (qq) for (const [k, v] of Object.entries(qq)) if (v !== undefined) x[k] = v;
    else if (H[e.s] && !qq) { /* chart meta price already applied */ }
    return derive(x);
  });
  res.sort((a, b) => a.s.localeCompare(b.s));

  // dividend stock lists (Aristocrats, Kings): live quotes + dividend history checks
  let stocks = {};
  try {
    const L = JSON.parse(fs.readFileSync(process.env.STOCK_LIST || 'content/dividend-stocks.json', 'utf8'));
    const syms = [...new Set([...L.aristocrats, ...L.kings].map(x => x.s))];
    const SQ = await quotes(syms);
    for (const sym of syms) {
      const q = SQ[sym] || {};
      const j = await get(`https://query1.finance.yahoo.com/v8/finance/chart/${sym}?range=10y&interval=1wk&events=div`, 3, true);
      const r = j?.chart?.result?.[0];
      const dv = Object.values(r?.events?.dividends || {}).map(d => [d.date, +d.amount.toFixed(4)]).sort((a, b) => a[0] - b[0]);
      const price = q.price || r?.meta?.regularMarketPrice || null;
      const now = Date.now() / 1000, Y = 365.25 * 86400;
      const ttm = dv.filter(d => d[0] > now - Y).reduce((a, d) => a + d[1], 0);
      const prev = dv.filter(d => d[0] > now - 2 * Y && d[0] <= now - Y).reduce((a, d) => a + d[1], 0);
      const byYear = {}; for (const [t, a] of dv) { const y = new Date(t * 1000).getUTCFullYear(); byYear[y] = (byYear[y] || 0) + a; }
      // latest regular payment vs. the payment about a year earlier (catches raises and cuts)
      const last = dv[dv.length - 1], yearAgo = last ? dv.filter(d => d[0] <= last[0] - 0.9 * Y).pop() : null;
      stocks[sym] = { price, chg: q.chg ?? null, name: q.ln || r?.meta?.longName || null, ttm: +ttm.toFixed(4), y: price && ttm ? +(ttm / price * 100).toFixed(2) : null,
        g1: prev > 0 ? +((ttm / prev - 1) * 100).toFixed(1) : null, last: last || null, lastVsYearAgo: last && yearAgo ? +((last[1] / yearAgo[1] - 1) * 100).toFixed(1) : null,
        years: byYear, t: Math.floor(now) };
      await sleep(150);
    }
    console.log('dividend stocks', Object.keys(stocks).length, 'priced', Object.values(stocks).filter(x => x.price).length);
  } catch (e) { console.log('dividend stocks failed', e.message); }
  const priced = res.filter(r => r.price).length;
  console.log('with price', priced, 'quotes', Object.keys(Q).length, 'history', Object.keys(H).length, '429s', n429);
  if (priced < list.length * 0.5) { console.log('too little data, failing so the live site is kept'); process.exit(1); }
  fs.mkdirSync('data', { recursive: true });
  let prevFilings; try { prevFilings = JSON.parse(fs.readFileSync('data/universe.json', 'utf8')).filings; } catch (e) {}
  fs.writeFileSync('data/universe.json', JSON.stringify({ updated: new Date().toISOString(), etfs: res, stocks, filings: prevFilings }));
  if (process.env.GZ_OUT) { const zlib = await import('node:zlib'); fs.writeFileSync(process.env.GZ_OUT, zlib.gzipSync(fs.readFileSync('data/universe.json'), { level: 9 })); console.log('wrote', process.env.GZ_OUT); }
  await grades();
}
main();
