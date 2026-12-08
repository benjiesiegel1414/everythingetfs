// Per-fund computed insights: multi-timeframe returns, dividend history and the EverythingETFs Value Gauge.
import { trSeries } from './grade.mjs';

const DAY = 86400, YEAR = 365.25 * DAY;
const clamp = (v, a = 0, b = 100) => Math.max(a, Math.min(b, v));
function at(s, t) { let b = null; for (const p of s) { if (p[0] <= t + 3 * DAY) b = p; else break; } return b; }

export function periodReturns(e) {
  const s = trSeries(e);
  if (!s || s.length < 3) return [];
  const now = s[s.length - 1], nt = now[0];
  const y0 = Date.UTC(new Date(nt * 1000).getUTCFullYear(), 0, 1) / 1000;
  const P = [['1M', 30 * DAY], ['3M', 91 * DAY], ['6M', 182 * DAY], ['YTD', nt - y0], ['1Y', YEAR], ['3Y', 3 * YEAR], ['5Y', 5 * YEAR]];
  const out = [];
  for (const [k, d] of P) {
    if (s[0][0] > nt - d + 10 * DAY) continue;
    const a = at(s, nt - d); if (!a || !a[1]) continue;
    const yrs = d / YEAR;
    const tr = (now[1] / a[1] - 1) * 100, pr = (now[2] / a[2] - 1) * 100;
    out.push({ k, tr, pr, ann: yrs > 1.5 ? (Math.pow(now[1] / a[1], 1 / yrs) - 1) * 100 : null, annp: yrs > 1.5 ? (Math.pow(now[2] / a[2], 1 / yrs) - 1) * 100 : null });
  }
  if (e.mx && e.mx.y >= 1) out.push({ k: 'Since launch', tr: e.mx.cum, pr: null, ann: e.mx.ann, yrs: e.mx.y });
  return out;
}

export function divHistory(e, n = 12) {
  const dv = (e.dv || []).slice().sort((a, b) => b[0] - a[0]).slice(0, n + 1);
  return dv.slice(0, n).map((d, i) => ({ t: d[0], a: d[1], ch: dv[i + 1] ? (d[1] / dv[i + 1][1] - 1) * 100 : null }));
}

// ---------- Value Gauge ----------
function linfit(xs, ys) {
  const n = xs.length, mx = xs.reduce((a, b) => a + b) / n, my = ys.reduce((a, b) => a + b) / n;
  let sxy = 0, sxx = 0; for (let i = 0; i < n; i++) { sxy += (xs[i] - mx) * (ys[i] - my); sxx += (xs[i] - mx) ** 2; }
  const b = sxx ? sxy / sxx : 0; return { a: my - b * mx, b };
}
const pctRank = (arr, v) => arr.length ? arr.filter(x => x < v).length / arr.length * 100 : null;
const median = a => { const s = a.filter(x => x != null && isFinite(x)).sort((x, y) => x - y); return s.length ? s[Math.floor(s.length / 2)] : null; };

export function trendModel(e) {
  const s = trSeries(e);
  if (!s || s.length < 104) return null; // two years of weekly data
  const t0 = s[0][0];
  const xs = s.map(p => (p[0] - t0) / YEAR), ys = s.map(p => Math.log(p[1]));
  const { a, b } = linfit(xs, ys);
  const res = ys.map((y, i) => y - (a + b * xs[i]));
  const sd = Math.sqrt(res.reduce((m, r) => m + r * r, 0) / res.length) || 0.01;
  const last = res[res.length - 1];
  // fair price line: price scaled so the total-return point sits on the trend
  const fair = s.map((p, i) => [p[0], +(p[2] * Math.exp(-res[i])).toFixed(2)]);
  return { s, rate: (Math.exp(b) - 1) * 100, dev: (Math.exp(last) - 1) * 100, z: last / sd, sd, fair, fairNow: fair[fair.length - 1][1], lo: s[s.length - 1][2] * Math.exp(-last - sd), hi: s[s.length - 1][2] * Math.exp(-last + sd) };
}

function yieldHistory(e) {
  const w = e.w || [], ts = e.wts || [], dv = (e.dv || []).slice().sort((a, b) => a[0] - b[0]);
  if (w.length < 104 || dv.length < 2) return null;
  const out = [];
  for (let i = 52; i < w.length; i++) {
    const t = ts[i]; if (!t || !w[i]) continue;
    const ttm = dv.filter(d => d[0] > t - YEAR && d[0] <= t).reduce((m, d) => m + d[1], 0);
    if (ttm > 0) out.push([t, ttm / w[i] * 100]);
  }
  return out.length >= 26 ? out : null;
}

function rsi(w, n = 14) {
  if (!w || w.length < n + 2) return null;
  let g = 0, l = 0;
  for (let i = w.length - n; i < w.length; i++) { const d = w[i] - w[i - 1]; if (d > 0) g += d; else l -= d; }
  return l === 0 ? 100 : 100 - 100 / (1 + g / l);
}

export function underlyingOf(e, BY, BENCH, BENCH_DEFAULT) {
  const n = e.name;
  if (/nasdaq|qqq|nasdaq-100|nasdaq 100/i.test(n) && BY.QQQ && e.s !== 'QQQ') return 'QQQ';
  if (/russell 2000|small.?cap/i.test(n) && BY.IWM && e.s !== 'IWM') return 'IWM';
  if (/s&p 500|s&amp;p 500|sp500|\b500\b/i.test(n) && BY.SPY && !['SPY', 'VOO', 'IVV'].includes(e.s)) return 'SPY';
  const b = BENCH[e.c] || BENCH_DEFAULT;
  return b !== e.s && BY[b] ? b : null;
}

export function valuation(e, ctx) {
  const tm = trendModel(e);
  if (!tm || !e.price) return null;
  const w = e.w || [];
  const comps = [];
  const add = (k, label, score, weight, detail) => { if (score != null && isFinite(score)) comps.push({ k, label, score: clamp(score), weight, detail }); };

  // 1. total return vs its own long-run trend
  add('trend', 'Price vs. its own trend line', 50 - tm.z * 22, 28, `${Math.abs(tm.dev).toFixed(1)}% ${tm.dev >= 0 ? 'above' : 'below'} its ${tm.rate.toFixed(1)}%-a-year trend`);
  // 2. where today's price sits in its 5-year history
  const p5 = pctRank(w, e.price);
  const yrsH = Math.min(5, Math.round(w.length / 52));
  add('range5', `Price vs. ${yrsH}-year history`, 100 - p5, 8, `cheaper than ${(100 - p5).toFixed(0)}% of weekly closes in ${yrsH} years`);
  // 3. distance from 40-week (about 200-day) average
  const ma = w.length >= 40 ? w.slice(-40).reduce((a, b) => a + b) / 40 : null;
  const dma = ma ? (e.price / ma - 1) * 100 : null;
  add('ma', '200-day moving average', dma != null ? 50 - dma * 3.2 : null, 10, dma != null ? `${Math.abs(dma).toFixed(1)}% ${dma >= 0 ? 'above' : 'below'} its 200-day average` : '');
  // 4. 52-week range
  const w52 = w.slice(-52); const lo52 = Math.min(...w52, e.price), hi52 = Math.max(...w52, e.price);
  const pos52 = hi52 > lo52 ? (e.price - lo52) / (hi52 - lo52) * 100 : 50;
  add('r52', '52-week range', 100 - pos52, 6, `${pos52.toFixed(0)}% of the way from its 52-week low to high`);
  // 5. yield vs its own history
  const yh = yieldHistory(e); let yp = null, yAvg = null;
  if (yh && e.y) { const ys = yh.map(r => r[1]); yp = pctRank(ys, e.y); yAvg = ys.reduce((a, b) => a + b) / ys.length; add('yield', 'Yield vs. its own history', yp, e.y >= 2 ? 18 : 6, `yield ${e.y.toFixed(2)}% vs. ${yAvg.toFixed(2)}% average, higher than ${yp.toFixed(0)}% of the time`); }
  // 6. P/E of the holdings
  const pe = e.hold?.pe; let peNote = null;
  if (pe) {
    const peh = (e.peh || []).map(r => r[1]);
    if (peh.length >= 8) { const r = pctRank(peh, pe); add('pe', 'Holdings P/E vs. its own history', 100 - r, 16, `P/E ${pe.toFixed(1)}, lower than ${(100 - r).toFixed(0)}% of our past readings`); }
    else if (ctx.catPE[e.c]) { const rel = pe / ctx.catPE[e.c] - 1; peNote = rel; add('pe', 'Holdings P/E vs. category', 50 - rel * 90, 14, `P/E ${pe.toFixed(1)} vs. ${ctx.catPE[e.c].toFixed(1)} category median`); }
  }
  // 7. momentum
  const r = rsi(w);
  add('rsi', 'Momentum (14-week RSI)', r != null ? 100 - r : null, 5, r != null ? `RSI ${r.toFixed(0)}${r > 70 ? ' (overbought)' : r < 30 ? ' (oversold)' : ''}` : '');
  // 8. what the underlying market is doing (matters most for option-income and single-index funds)
  const u = ctx.und && ctx.und.s !== e.s ? ctx.und : null;
  if (u && u.vg) add('und', `Underlying market (${u.s})`, u.vg.score, e.c === 'option-income' ? 16 : 8, `${u.s} scores ${u.vg.score.toFixed(0)} (${u.vg.label.toLowerCase()})`);

  const W = comps.reduce((a, c) => a + c.weight, 0);
  const score = comps.reduce((a, c) => a + c.score * c.weight, 0) / W;
  const label = score >= 66 ? 'Looks discounted' : score >= 56 ? 'Slightly below fair value' : score >= 45 ? 'Near fair value' : score >= 35 ? 'Slightly rich' : 'Looks expensive';
  // fair value estimates
  const est = [['Trend line', tm.fairNow]];
  if (yAvg && e.ttm) est.push(['Average yield', e.ttm / yAvg * 100]);
  if (ma) est.push(['200-day average', ma]);
  const fv = est.reduce((a, b) => a + b[1], 0) / est.length;
  // yield-based fair line for the chart
  const yLine = yh && yAvg && e.ttm ? yh.map(([t, y]) => [t, null]) : null;
  return {
    score, label, comps, rate: tm.rate, dev: tm.dev, z: tm.z, fair: tm.fair, lo: tm.lo, hi: tm.hi, fv, est, up: (fv / e.price - 1) * 100,
    ma, dma, pos52, lo52, hi52, p5, yAvg, yp, rsi: r, pe, peh: e.peh || [], und: u ? u.s : null, sd: tm.sd,
  };
}
