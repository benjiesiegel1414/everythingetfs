// EverythingETFs Grade: an A+ to F rating for every U.S.-listed ETF.
// Six pillars, each scored 0-100, weighted by the fund's style, then mapped to a letter.
// Re-graded weekly (see gradeAll caching in build.mjs). Full write-up on /methodology.

const YEAR = 365.25 * 86400;

export const PILLARS = [
  ['perf', 'Performance vs. benchmark'],
  ['income', 'Income quality'],
  ['risk', 'Risk and drawdowns'],
  ['cost', 'Cost'],
  ['tax', 'Tax efficiency'],
  ['size', 'Size and track record'],
];

export const WEIGHTS = {
  income: { perf: 30, income: 25, risk: 15, cost: 10, tax: 10, size: 10 },
  growth: { perf: 40, income: 5, risk: 20, cost: 15, tax: 10, size: 10 },
};

export const BENCH = {
  international: 'VXUS', bonds: 'AGG', 'real-estate': 'VNQ', commodities: 'DBC', crypto: 'IBIT',
};
export const BENCH_DEFAULT = 'VOO';

export const TAX_BASE = {
  core: 92, growth: 90, value: 86, 'tech-ai': 88, sector: 85, 'small-mid': 86, international: 84,
  dividend: 80, thematic: 78, buffer: 68, 'option-income': 45, bonds: 52, 'real-estate': 50,
  commodities: 40, crypto: 60, leveraged: 25,
};

export const CUTS = [[78, 'A+'], [74, 'A'], [70, 'A-'], [66.5, 'B+'], [63, 'B'], [60, 'B-'], [56.5, 'C+'], [53, 'C'], [49, 'C-'], [42, 'D'], [0, 'F']];
export const letter = s => CUTS.find(c => s >= c[0])[1];

const clamp = (v, a = 0, b = 100) => Math.max(a, Math.min(b, v));

// weekly total-return index (dividends reinvested at the weekly close)
export function trSeries(e) {
  const w = e.w || [], ts = e.wts || [];
  if (w.length < 10) return null;
  const T = w.map((_, i) => ts[i] ?? ((e.wt?.[0] || 0) + i * 7 * 86400));
  const dv = (e.dv || []).slice().sort((a, b) => a[0] - b[0]);
  let sh = 1, di = 0;
  const out = [];
  for (let i = 0; i < w.length; i++) {
    while (di < dv.length && dv[di][0] <= T[i]) { if (i > 0 && w[i] > 0) sh += sh * dv[di][1] / w[i]; di++; }
    out.push([T[i], sh * w[i], w[i]]);
  }
  // use today's price for the last point when it is newer
  if (e.price) out[out.length - 1] = [out[out.length - 1][0], sh * e.price, e.price];
  return out;
}

function at(series, t) { let best = null; for (const p of series) { if (p[0] <= t) best = p; else break; } return best; }

function windowStats(series, years) {
  const now = series[series.length - 1];
  const start = at(series, now[0] - years * YEAR + 6 * 86400);
  if (!start) return null;
  const yrs = (now[0] - start[0]) / YEAR;
  if (yrs < 0.9) return null;
  const tr = Math.pow(now[1] / start[1], 1 / yrs) - 1;
  const pr = Math.pow(now[2] / start[2], 1 / yrs) - 1;
  const seg = series.filter(p => p[0] >= start[0]);
  const rets = []; let peak = 0, mdd = 0;
  for (let i = 0; i < seg.length; i++) {
    if (i) rets.push(seg[i][1] / seg[i - 1][1] - 1);
    peak = Math.max(peak, seg[i][1]); mdd = Math.min(mdd, seg[i][1] / peak - 1);
  }
  const m = rets.reduce((a, b) => a + b, 0) / (rets.length || 1);
  const vol = Math.sqrt(rets.reduce((a, b) => a + (b - m) ** 2, 0) / Math.max(1, rets.length - 1)) * Math.sqrt(52);
  return { start: start[0], yrs, tr: tr * 100, pr: pr * 100, vol: vol * 100, mdd: mdd * 100 };
}

function annualDivs(e) {
  const m = {};
  for (const [t, a] of e.dv || []) { const y = new Date(t * 1000).getUTCFullYear(); m[y] = (m[y] || 0) + a; }
  const cy = new Date().getUTCFullYear();
  const st = Math.max((e.wt && e.wt[0]) || 0, e.ft || 0) * 1000, sd = new Date(st);
  const firstFull = sd.getUTCFullYear() + ((sd.getUTCMonth() > 0 || sd.getUTCDate() > 20) ? 1 : 0);
  return Object.entries(m).filter(([y]) => +y < cy && +y >= firstFull).map(([y, v]) => [+y, v]).sort((a, b) => a[0] - b[0]);
}

function pctRank(arr, v, higherBetter = true) {
  if (!arr.length || v == null) return 50;
  let below = 0, eq = 0;
  for (const x of arr) { if (x < v) below++; else if (x === v) eq++; }
  const p = (below + eq / 2) / arr.length * 100;
  return higherBetter ? p : 100 - p;
}

export function gradeAll(funds) {
  const by = Object.fromEntries(funds.map(e => [e.s, e]));
  const now = Date.now() / 1000;
  const S = {};
  // pass 1: raw stats
  for (const e of funds) {
    const ser = trSeries(e);
    const age = e.ft ? (now - e.ft) / YEAR : (ser ? (now - ser[0][0]) / YEAR : 0);
    // longest window available, up to 5 years (funds under 5 years are measured since inception)
    const hist = ser ? (now - ser[0][0]) / YEAR : 0;
    const span = Math.min(5, age, hist + 0.02);
    const win = !ser || span < 0.95 ? 0 : span >= 4.75 ? 5 : Math.max(1, +(span - 0.03).toFixed(2));
    const st = win ? windowStats(ser, win) : null;
    const ad = annualDivs(e);
    S[e.s] = { ser, age, win, st, ad };
  }
  // category peer arrays
  const peers = {};
  for (const e of funds) {
    const x = S[e.s]; if (!x.st) continue;
    const p = peers[e.c] || (peers[e.c] = { tr: [], vol: [], mdd: [], y: [], sh: [] });
    p.tr.push(x.st.tr); p.vol.push(x.st.vol); p.mdd.push(x.st.mdd); p.sh.push(x.st.vol > 0 ? (x.st.tr - 3) / x.st.vol : 0); if (e.y) p.y.push(e.y);
  }
  const benchCache = {};
  function benchStats(sym, years) {
    const k = sym + years;
    if (k in benchCache) return benchCache[k];
    const b = by[sym]; const ser = b && trSeries(b);
    return (benchCache[k] = ser ? windowStats(ser, years) : null);
  }

  const out = {};
  for (const e of funds) {
    const x = S[e.s];
    // not rated: daily-reset leveraged/inverse funds, under a year of history, no data
    if (e.c === 'leveraged') { out[e.s] = { nr: 'Leveraged and inverse funds reset daily and are built for short-term trading, so we do not grade them.' }; continue; }
    if (!x.st || x.age < 1) { out[e.s] = { nr: 'Needs at least one full year of price history before it can be graded.' }; continue; }
    const st = x.st, pe = peers[e.c] || { tr: [], vol: [], mdd: [], y: [], sh: [] };
    const bsym = BENCH[e.c] || BENCH_DEFAULT;
    const isBench = bsym === e.s;
    const bs = isBench ? null : benchStats(bsym, x.win);
    const excess = isBench ? 0 : bs ? st.tr - bs.tr : null;

    // 1. performance vs benchmark (and vs category peers)
    const perfAbs = excess != null ? clamp(66 + excess * 4) : 50;
    const perfPeer = pctRank(pe.tr, st.tr);
    const perf = Math.round(excess != null ? perfAbs * 0.65 + perfPeer * 0.35 : perfPeer);

    // 2. risk: volatility and worst drawdown against category peers
    const sharpe = st.vol > 0 ? (st.tr - 3) / st.vol : 0;
    const risk = Math.round(pctRank(pe.sh, sharpe) * 0.5 + pctRank(pe.vol, st.vol, false) * 0.25 + pctRank(pe.mdd, st.mdd) * 0.25);

    // 3. income quality
    let income = null, divGrowth = null, cuts = 0;
    const pays = e.ttm > 0 && e.y > 0;
    if (pays) {
      const yScore = clamp(pctRank(pe.y, e.y) * 0.7 + clamp(e.y * 8) * 0.3);
      const sustain = clamp(50 + st.pr * 5);                  // price holding up vs. eroding
      const ad = x.ad.slice(-6);
      if (ad.length >= 3) {
        const first = ad[0][1], last = ad[ad.length - 1][1], n = ad.length - 1;
        if (first > 0 && last > 0) divGrowth = (Math.pow(last / first, 1 / n) - 1) * 100;
        for (let i = 1; i < ad.length; i++) if (ad[i][1] < ad[i - 1][1] * 0.8) cuts++;
      }
      const grow = divGrowth == null ? 50 : clamp(50 + divGrowth * 4);
      const steady = ad.length >= 3 ? clamp(100 - cuts * 30) : 60;
      income = Math.round(yScore * 0.35 + sustain * 0.3 + grow * 0.25 + steady * 0.1);
    }

    // 4. cost
    const cost = e.er != null ? Math.round(clamp(100 - e.er * 55)) : 50;

    // 5. tax efficiency (estimated from fund type and payout size)
    let tax = TAX_BASE[e.c] ?? 75;
    if (/municipal|\bmuni\b|tax[- ]exempt|tax[- ]free/i.test(e.name)) tax = 95;
    if (/treasury|t-bill|\bbill\b/i.test(e.name) && e.c === 'bonds') tax = Math.max(tax, 62);
    if (e.y && e.y > 3 && tax > 45 && e.c !== 'bonds') tax -= Math.min(25, (e.y - 3) * 2);
    tax = Math.round(clamp(tax));

    // 6. size and track record
    const aumScore = e.aum ? clamp((Math.log10(e.aum) - 7) / (10.5 - 7) * 100) : 30;
    const size = Math.round(aumScore * 0.7 + clamp(x.age / 10 * 100) * 0.3);

    const style = ['dividend', 'option-income', 'real-estate', 'bonds'].includes(e.c) || (e.y || 0) >= 4 ? 'income' : 'growth';
    const W = { ...WEIGHTS[style] };
    const P = { perf, income, risk, cost, tax, size };
    if (income == null) { W.perf += W.income; W.income = 0; }
    let tot = 0, wsum = 0;
    for (const k in W) if (W[k] && P[k] != null) { tot += P[k] * W[k]; wsum += W[k]; }
    let score = tot / wsum;
    // a fund that badly trails its benchmark can't grade highly on cheapness alone
    if (excess != null && excess < -6) score = Math.min(score, 64);
    if (excess != null && excess < -12) score = Math.min(score, 52);
    // a short record keeps grades away from the extremes
    if (x.win < 2) score = 55 + (score - 55) * 0.75;
    score = Math.round(score * 10) / 10;

    out[e.s] = {
      g: letter(score), sc: score, style, bench: bs ? bsym : null,
      p: P, w: W,
      win: +x.win.toFixed(1), tr: +st.tr.toFixed(1), pr: +st.pr.toFixed(1), btr: bs ? +bs.tr.toFixed(1) : null, ex: excess != null ? +excess.toFixed(1) : null,
      vol: +st.vol.toFixed(1), mdd: +st.mdd.toFixed(1), dg: divGrowth != null ? +divGrowth.toFixed(1) : null, cuts,
    };
  }
  return out;
}
