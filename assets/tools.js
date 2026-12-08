/* EverythingETFs tools: calculators, backtester, overlap, quiz, ask */
(function () {
  const $ = (s, r) => (r || document).querySelector(s), $$ = (s, r) => [...(r || document).querySelectorAll(s)];
  const fm = v => (v < 0 ? '-$' : '$') + Math.round(Math.abs(v)).toLocaleString('en-US');
  const pc = (v, d = 1) => (v > 0 ? '+' : '') + v.toFixed(d) + '%';
  const esc = s => String(s ?? '').replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  function bars(vals, vals2, labels) {
    const W = 600, H = 180, n = vals.length || 1, mx = Math.max(...vals, ...(vals2 || [0]), 1), bw = W / n;
    let s = '';
    vals.forEach((v, i) => { const h = Math.max(0, v) / mx * (H - 24); s += `<rect x="${(i * bw + bw * 0.15).toFixed(1)}" y="${(H - h).toFixed(1)}" width="${(bw * 0.7).toFixed(1)}" height="${h.toFixed(1)}" rx="3" fill="#13804A"/>`; if (vals2) { const h2 = Math.max(0, vals2[i]) / mx * (H - 24); s += `<rect x="${(i * bw + bw * 0.15).toFixed(1)}" y="${(H - h2).toFixed(1)}" width="${(bw * 0.7).toFixed(1)}" height="${h2.toFixed(1)}" rx="3" fill="#9ADDB6"/>`; } });
    return `<svg viewBox="0 0 ${W} ${H}" preserveAspectRatio="none">${s}</svg>`;
  }
  function lines(series, colors) {
    const W = 600, H = 200, all = series.flat(), mx = Math.max(...all) * 1.03, mn = Math.min(...all) * 0.97;
    return `<svg viewBox="0 0 ${W} ${H}" preserveAspectRatio="none">${series.map((a, k) => `<path d="${a.map((v, i) => `${i ? 'L' : 'M'}${(i / Math.max(1, a.length - 1) * W).toFixed(1)},${(H - (v - mn) / (mx - mn || 1) * (H - 10)).toFixed(1)}`).join('')}" fill="none" stroke="${colors[k]}" stroke-width="2.5" ${k ? 'stroke-dasharray="6 4"' : ''}/>`).join('')}</svg>`;
  }
  const form = (el, title, sub, fields) => { el.innerHTML = `<h4>${title}</h4><div class="tsub">${sub}</div><div class="tin">${fields.map(f => f[2] === 'sel' ? `<label>${f[1]}<select data-k="${f[0]}">${f[3].map(o => `<option value="${o[0]}"${o[0] === f[4] ? ' selected' : ''}>${o[1]}</option>`).join('')}</select></label>` : f[2] === 'chk' ? `<label class="ck"><input type="checkbox" data-k="${f[0]}"${f[3] ? ' checked' : ''}> ${f[1]}</label>` : `<label>${f[1]}<input type="${f[2] || 'number'}" data-k="${f[0]}" value="${f[3]}" step="any"${f[2] === 'text' ? ' style="text-transform:uppercase"' : ''}></label>`).join('')}</div><div class="tout"></div><div class="tchart"></div>`; };
  const vals = el => { const v = {}; $$('[data-k]', el).forEach(i => v[i.dataset.k] = i.type === 'checkbox' ? i.checked : i.tagName === 'SELECT' || i.type === 'text' ? i.value : (+i.value || 0)); return v; };
  const out = (el, items) => { $('.tout', el).innerHTML = items.map(([l, v, hl]) => `<div${hl ? ' class="hl"' : ''}><small>${l}</small><b>${v}</b></div>`).join(''); };
  const chart = (el, svg, note) => { $('.tchart', el).innerHTML = svg + (note ? `<div style="font-size:12.5px;color:#56625B;margin-top:6px">${note}</div>` : ''); };
  let DATA = null; const loadData = () => DATA || (DATA = (window.EE && EE.load ? EE.load() : fetch('/data/etfs.json').then(r => r.json())).then(d => Object.fromEntries(d.etfs.map(e => [e.s, e]))).catch(() => ({})));

  /* ----- tax data (IRS Rev. Procs 2023-34, 2024-40, 2025-32) ----- */
  const TAX = {
    2026: { std: { s: 16100, m: 32200 }, q: { s: [49450, 545500], m: [98900, 613700] }, b: { s: [12400, 50400, 105700, 201775, 256225, 640600], m: [24800, 100800, 211400, 403550, 512450, 768700] } },
    2025: { std: { s: 15750, m: 31500 }, q: { s: [48350, 533400], m: [96700, 600050] }, b: { s: [11925, 48475, 103350, 197300, 250525, 626350], m: [23850, 96950, 206700, 394600, 501050, 751600] } },
    2024: { std: { s: 14600, m: 29200 }, q: { s: [47025, 518900], m: [94050, 583750] }, b: { s: [11600, 47150, 100525, 191950, 243725, 609350], m: [23200, 94300, 201050, 383900, 487450, 731200] } },
  };
  const RATES = [0.10, 0.12, 0.22, 0.24, 0.32, 0.35, 0.37];
  const ordTax = (x, br) => { let t = 0, prev = 0; for (let i = 0; i < RATES.length; i++) { const top = i < br.length ? br[i] : Infinity; if (x > prev) t += (Math.min(x, top) - prev) * RATES[i]; prev = top; } return t; };
  const margRate = (x, br) => { for (let i = 0; i < br.length; i++) if (x <= br[i]) return RATES[i]; return 0.37; };

  const T = {
    divtax(el) {
      form(el, 'Dividend tax calculator', 'Estimate federal tax on your ETF dividends in a regular brokerage account. Single and married filing jointly.', [['yr', 'Tax year', 'sel', [['2026', '2026'], ['2025', '2025'], ['2024', '2024']], '2026'], ['st', 'Filing status', 'sel', [['s', 'Single'], ['m', 'Married filing jointly']], 's'], ['w', 'Income from work and other sources', 'number', 60000], ['q', 'Qualified dividends', 'number', 3000], ['o', 'Ordinary dividends (bond, REIT, option income)', 'number', 1000]]);
      const run = () => {
        const v = vals(el), d = TAX[v.yr], st = v.st, br = d.b[st], [q0, q15] = d.q[st], std = d.std[st];
        const ordAll = Math.max(0, v.w + v.o - std); const ordWork = Math.max(0, v.w - std);
        const leftover = Math.max(0, std - v.w - v.o); const qT = Math.max(0, v.q - leftover);
        const taxOrdDiv = ordTax(ordAll, br) - ordTax(ordWork, br);
        let qTax = 0, base = ordAll, rem = qT; const in0 = Math.max(0, Math.min(rem, q0 - base)); rem -= in0; base += in0; const in15 = Math.max(0, Math.min(rem, q15 - base)); rem -= in15; qTax = in15 * 0.15 + rem * 0.20;
        const magi = v.w + v.o + v.q, thr = st === 'm' ? 250000 : 200000; const niit = Math.max(0, Math.min(v.o + v.q, magi - thr)) * 0.038;
        const total = qTax + taxOrdDiv + niit, divs = v.q + v.o;
        out(el, [['Tax on qualified dividends', fm(qTax)], ['Tax on ordinary dividends', fm(taxOrdDiv)], ['3.8% investment income tax', fm(niit)], ['Total federal tax on dividends', fm(total), 1], ['Effective rate on your dividends', divs ? (total / divs * 100).toFixed(1) + '%' : '—'], ['Same dividends in a Roth IRA', '$0']]);
        chart(el, '', `Your ordinary income tax bracket: <b>${(margRate(ordAll, br) * 100).toFixed(0)}%</b>. Qualified dividends get 0% up to $${q0.toLocaleString()} of taxable income and 15% up to $${q15.toLocaleString()}. Uses the standard deduction; state taxes not included. Estimate only, not tax advice.`);
      };
      el.addEventListener('input', run); run();
    },
    drip(el) {
      form(el, 'DRIP calculator', 'Reinvesting vs. taking the cash, side by side.', [['a', 'Starting amount', 'number', 10000], ['m', 'Added each month', 'number', 200], ['y', 'Yield (%)', 'number', 3.5], ['g', 'Dividend growth per year (%)', 'number', 6], ['p', 'Share price growth per year (%)', 'number', 5], ['n', 'Years', 'number', 20]]);
      const run = () => {
        const v = vals(el), n = Math.min(60, Math.max(1, v.n)); let a = v.a, b = v.a, yd = v.y / 100, cash = 0; const A = [], B = [], IA = [];
        for (let i = 0; i < n; i++) { const da = a * yd, db = b * yd; a = (a + v.m * 12) * (1 + v.p / 100) + da; b = (b + v.m * 12) * (1 + v.p / 100); cash += db; IA.push(da); A.push(a); B.push(b + cash); yd *= (1 + v.g / 100) / (1 + v.p / 100); }
        out(el, [['With DRIP: ending value', fm(a), 1], ['Without DRIP: value + cash collected', fm(b + cash)], ['Extra from reinvesting', fm(a - b - cash)], ['Yearly income at the end (DRIP)', fm(a * yd)]]);
        chart(el, bars(A, B), 'Dark: reinvesting. Light: taking the cash (shares + cash). One bar per year.');
      };
      el.addEventListener('input', run); run();
    },
    async yoc(el) {
      form(el, 'Yield on cost calculator', 'What you paid vs. what it pays you now and later.', [['t', 'ETF ticker (optional)', 'text', 'SCHD'], ['b', 'Your purchase price per share', 'number', 20], ['d', 'Current yearly dividend per share', 'number', 1.0], ['g', 'Dividend growth per year (%)', 'number', 7], ['n', 'Years ahead', 'number', 10]]);
      const by = await loadData(); let last = '';
      const run = () => {
        const v = vals(el), t = (v.t || '').trim().toUpperCase(), e = by[t];
        if (e && t !== last && e.p && e.y) { last = t; $('[data-k="d"]', el).value = (e.p * e.y / 100).toFixed(3); v.d = e.p * e.y / 100; }
        const now = v.b ? v.d / v.b * 100 : 0, fut = v.d * Math.pow(1 + v.g / 100, v.n); const arr = Array.from({ length: Math.max(1, v.n) }, (_, i) => v.d * Math.pow(1 + v.g / 100, i + 1) / (v.b || 1) * 100);
        out(el, [['Yield on cost today', now.toFixed(2) + '%', 1], [e ? `${t} yield for new buyers` : 'Current yield (new buyers)', e && e.y ? e.y.toFixed(2) + '%' : '—'], [`Yield on cost in ${v.n} years`, (fut / (v.b || 1) * 100).toFixed(2) + '%'], ['Dividend per share then', '$' + fut.toFixed(2)]]);
        chart(el, bars(arr), 'Yield on your original cost, year by year.');
      };
      el.addEventListener('input', run); run();
    },
    freedom(el) {
      form(el, 'Dividend freedom calculator', 'How long until your dividends cover your monthly bills?', [['goal', 'Monthly expenses to cover', 'number', 4000], ['a', 'Current portfolio', 'number', 50000], ['m', 'Invest each month', 'number', 1000], ['y', 'Portfolio yield (%)', 'number', 3.5], ['g', 'Dividend growth per year (%)', 'number', 6], ['p', 'Price growth per year (%)', 'number', 5]]);
      const run = () => {
        const v = vals(el); let a = v.a, yd = v.y / 100, yr = 0; const inc = [];
        while (yr < 60) { const mo = a * yd / 12; inc.push(mo); if (mo >= v.goal) break; a = (a + v.m * 12) * (1 + v.p / 100) + a * yd; yd *= (1 + v.g / 100) / (1 + v.p / 100); yr++; }
        const hit = inc[inc.length - 1] >= v.goal;
        out(el, [['Monthly dividends today', fm(v.a * v.y / 1200)], [hit ? 'Years to dividend freedom' : 'Not reached in 60 years', hit ? String(yr) : '—', 1], ['Portfolio at that point', hit ? fm(a) : '—']]);
        chart(el, bars(inc, inc.map(() => v.goal)), 'Dark: monthly dividend income each year. Light: your monthly goal. Reinvesting until the goal is reached.');
      };
      el.addEventListener('input', run); run();
    },
    retire(el) {
      form(el, 'Retirement income calculator', 'How big a portfolio do you need, and are you on track?', [['spend', 'Yearly spending in retirement', 'number', 60000], ['ss', 'Social Security and pensions per year', 'number', 24000], ['wr', 'Withdrawal rate (%)', 'number', 4], ['now', 'Saved so far', 'number', 150000], ['m', 'Saving per month', 'number', 1500], ['yrs', 'Years until retirement', 'number', 20], ['r', 'Yearly return (%)', 'number', 7]]);
      const run = () => {
        const v = vals(el), need = Math.max(0, v.spend - v.ss) / ((v.wr || 4) / 100); let x = v.now; const arr = [];
        for (let i = 0; i < v.yrs; i++) { for (let k = 0; k < 12; k++) x = x * (1 + v.r / 1200) + v.m; arr.push(x); }
        out(el, [['Portfolio you need', fm(need), 1], ['Projected at retirement', fm(x)], [x >= need ? 'Ahead of target by' : 'Short of target by', fm(Math.abs(x - need))], ['Safe yearly withdrawal from projection', fm(x * (v.wr || 4) / 100)]]);
        chart(el, bars(arr, arr.map(() => need)), 'Dark: projected portfolio. Light: target. Today’s dollars are not adjusted for inflation; estimate only.');
      };
      el.addEventListener('input', run); run();
    },
    taxdrag(el) {
      form(el, 'Tax drag calculator', 'What taxes on dividends cost you in a taxable account vs. a Roth.', [['a', 'Amount invested', 'number', 50000], ['n', 'Years', 'number', 25], ['p', 'Price growth per year (%)', 'number', 5], ['y', 'Yield (%)', 'number', 4], ['t', 'Tax rate on dividends (%)', 'number', 15]]);
      const run = () => {
        const v = vals(el); let a = v.a, b = v.a; const A = [], B = [];
        for (let i = 0; i < v.n; i++) { a = a * (1 + v.p / 100) + a * v.y / 100; b = b * (1 + v.p / 100) + b * v.y / 100 * (1 - v.t / 100); A.push(a); B.push(b); }
        out(el, [['Tax-free (Roth / IRA)', fm(a)], ['Taxable account', fm(b)], ['Cost of tax drag', fm(a - b), 1]]);
        chart(el, bars(A, B), 'Dark: tax-free. Light: taxable, paying tax on dividends each year. Ignores tax on the final sale.');
      };
      el.addEventListener('input', run); run();
    },
    async backtest(el) {
      el.innerHTML = `<h4>ETF backtester</h4><div class="tsub">What would you have today if you had invested in any ETF up to 5 years ago? Real weekly prices and dividends.</div><div class="tin"><label>ETF ticker<input type="text" data-k="t" value="SCHD" style="text-transform:uppercase"></label><label>Compare with<input type="text" data-k="c" value="VOO" style="text-transform:uppercase"></label><label>Starting amount<input type="number" data-k="a" value="10000"></label><label>Added each month<input type="number" data-k="m" value="0"></label><label>Years back<select data-k="y"><option>1</option><option>2</option><option>3</option><option selected>5</option></select></label><label class="ck"><input type="checkbox" data-k="r" checked> Reinvest dividends</label></div><div class="tout"></div><div class="tchart"></div>`;
      const cache = {};
      const get = t => cache[t] || (cache[t] = fetch(`/data/tr/${t}.json`).then(r => r.ok ? r.json() : null).catch(() => null));
      const sim = (d, yrs, a, m, re) => {
        const n = d.w.length, start = Math.max(0, n - Math.round(yrs * 52) - 1); const dv = {}; (d.d || []).forEach(([i, x]) => dv[i] = (dv[i] || 0) + x);
        let sh = a / d.w[start], cash = 0, put = a, divs = 0; const curve = [];
        for (let i = start + 1; i < n; i++) { if (dv[i]) { const c = sh * dv[i]; divs += c; if (re) sh += c / d.w[i]; else cash += c; } if ((i - start) % 4 === 0 && m) { sh += m / d.w[i]; put += m; } curve.push(sh * d.w[i] + cash); }
        return { end: curve[curve.length - 1] || a, put, divs, curve, yrs: (n - 1 - start) / 52 };
      };
      const run = async () => {
        const v = vals(el), t = (v.t || '').trim().toUpperCase(), c = (v.c || '').trim().toUpperCase();
        const [A, B] = await Promise.all([get(t), c ? get(c) : null]);
        if (!A) { out(el, [[t ? `No price history for ${t}` : 'Type a ticker', '—']]); $('.tchart', el).innerHTML = ''; return; }
        const ra = sim(A, +v.y, v.a, v.m, v.r), rb = B ? sim(B, +v.y, v.a, v.m, v.r) : null;
        const ann = r => r.put ? (Math.pow(r.end / r.put, 1 / Math.max(0.1, r.yrs)) - 1) * 100 : 0;
        out(el, [[`${t} today`, fm(ra.end), 1], ['You put in', fm(ra.put)], ['Dividends collected', fm(ra.divs)], [`${t} per year (approx.)`, pc(ann(ra))], ...(rb ? [[`${c} today`, fm(rb.end)], [`${c} per year (approx.)`, pc(ann(rb))]] : [])]);
        const len = Math.min(ra.curve.length, rb ? rb.curve.length : Infinity);
        chart(el, lines(rb ? [ra.curve.slice(-len), rb.curve.slice(-len)] : [ra.curve], ['#13804A', '#0F1A14']), `Solid: ${t}${rb ? `. Dashed: ${c}` : ''}. Over ${ra.yrs.toFixed(1)} years. <a href="/etf/${t.toLowerCase()}" style="color:#13804A;font-weight:700">${t} page →</a> Past performance does not predict future results.`);
      };
      let tt; el.addEventListener('input', () => { clearTimeout(tt); tt = setTimeout(run, 300); }); el.addEventListener('change', run); run();
    },
    async overlap(el) {
      el.innerHTML = `<h4>ETF overlap checker</h4><div class="tsub">Do your ETFs own the same stocks? Compare up to four funds by their top 10 holdings.</div><div class="tin"><label>ETF 1<input type="text" data-k="a" value="VOO" style="text-transform:uppercase"></label><label>ETF 2<input type="text" data-k="b" value="QQQ" style="text-transform:uppercase"></label><label>ETF 3<input type="text" data-k="c" value="SCHG" style="text-transform:uppercase"></label><label>ETF 4<input type="text" data-k="d" value="" style="text-transform:uppercase"></label></div><div class="tout"></div><div class="tchart"></div>`;
      let H = null; try { H = await fetch('/data/hold.json').then(r => r.json()); } catch (e) { H = {}; }
      const run = () => {
        const v = vals(el), ts = ['a', 'b', 'c', 'd'].map(k => (v[k] || '').trim().toUpperCase()).filter(Boolean).filter((t, i, a) => a.indexOf(t) === i);
        const got = ts.filter(t => H[t]); const miss = ts.filter(t => !H[t]);
        if (got.length < 2) { out(el, [['Add at least two ETFs with holdings data', miss.length ? 'Not found: ' + miss.join(', ') : '—']]); $('.tchart', el).innerHTML = ''; return; }
        const stocks = {}; got.forEach(t => H[t].forEach(([s, n, w]) => { (stocks[s] = stocks[s] || { n, w: {} }).w[t] = w; }));
        const shared = Object.entries(stocks).filter(([, x]) => Object.keys(x.w).length >= 2).sort((a, b) => Object.values(b[1].w).reduce((m, x) => m + x, 0) - Object.values(a[1].w).reduce((m, x) => m + x, 0));
        const pair = (x, y) => Object.values(stocks).reduce((m, s) => m + (s.w[x] != null && s.w[y] != null ? Math.min(s.w[x], s.w[y]) : 0), 0);
        const pairs = []; for (let i = 0; i < got.length; i++) for (let j = i + 1; j < got.length; j++) pairs.push([got[i], got[j], pair(got[i], got[j])]);
        out(el, pairs.map(([x, y, o]) => [`${x} and ${y} overlap`, o.toFixed(1) + '%', o > 20]));
        $('.tchart', el).innerHTML = shared.length ? `<div class="tbw"><table class="t"><thead><tr><th style="text-align:left">Shared stock</th>${got.map(t => `<th>${t}</th>`).join('')}</tr></thead><tbody>${shared.map(([s, x]) => `<tr><td style="text-align:left"><b>${esc(s)}</b> <small style="color:#8A948E">${esc(x.n)}</small></td>${got.map(t => `<td>${x.w[t] != null ? x.w[t].toFixed(2) + '%' : '—'}</td>`).join('')}</tr>`).join('')}</tbody></table></div><p style="font-size:12.5px;color:#8A948E">Overlap = sum of the smaller weight for each shared stock, using top 10 holdings only, so true overlap can be higher.${miss.length ? ' No holdings data for: ' + miss.join(', ') + '.' : ''}</p>` : '<p>No shared stocks in their top 10 holdings. They diversify each other well.</p>';
      };
      let tt; el.addEventListener('input', () => { clearTimeout(tt); tt = setTimeout(run, 250); }); run();
    },
    quiz(el) {
      const Q = [
        ['goal', 'What is your main goal?', [['grow', 'Grow my money as much as possible'], ['both', 'A mix of growth and income'], ['income', 'Income I can live on'], ['safe', 'Keep my money safe and earn something']]],
        ['time', 'When will you need most of this money?', [['30', '20+ years'], ['10', '5 to 20 years'], ['3', 'Less than 5 years']]],
        ['risk', 'If your investments dropped 30% in a year, you would...', [['buy', 'Buy more'], ['hold', 'Hold and wait'], ['sell', 'Probably sell']]],
        ['acct', 'Where are you investing?', [['roth', 'Roth IRA or other retirement account'], ['tax', 'Regular brokerage account'], ['both', 'Both / not sure']]],
        ['simple', 'How hands-on do you want to be?', [['one', 'As simple as possible (1 fund)'], ['few', 'A few funds is fine'], ['more', 'I like building my own mix']]],
      ];
      const A = {};
      const render = (i) => {
        if (i < Q.length) { const [k, q, opts] = Q[i]; el.innerHTML = `<h4>Which ETF is right for me?</h4><div class="tsub">Question ${i + 1} of ${Q.length}</div><div class="qz"><b>${q}</b>${opts.map(o => `<button type="button" data-v="${o[0]}">${o[1]}</button>`).join('')}</div><div class="qbar"><i style="width:${i / Q.length * 100}%"></i></div>`; $$('button', el).forEach(b => b.onclick = () => { A[k] = b.dataset.v; render(i + 1); }); return; }
        let p;
        const careful = A.risk === 'sell' || A.time === '3';
        if (A.goal === 'safe' || (A.time === '3' && A.goal !== 'grow')) p = [['SGOV', 50, 'T-bill ETF: steady, monthly income'], ['BND', 30, 'Total bond market'], ['SCHD', 20, 'Dividend stocks for some growth']];
        else if (A.goal === 'income') p = careful ? [['SCHD', 35, 'Dividend growth stocks'], ['BND', 30, 'Bonds for stability'], ['SGOV', 15, 'T-bills'], ['JEPI', 20, 'Covered call income']] : [['SCHD', 40, 'Dividend growth stocks'], ['JEPQ', 20, 'Nasdaq covered call income'], ['VYM', 20, 'High dividend stocks'], ['BND', 20, 'Bonds for stability']];
        else if (A.goal === 'both') p = careful ? [['VOO', 40, 'S&P 500 core'], ['SCHD', 30, 'Dividend growth'], ['BND', 30, 'Bonds']] : [['VOO', 50, 'S&P 500 core'], ['SCHD', 30, 'Dividend growth'], ['VXUS', 20, 'International']];
        else p = careful ? [['VTI', 60, 'Total U.S. market'], ['VXUS', 20, 'International'], ['BND', 20, 'Bonds']] : A.risk === 'buy' ? [['VOO', 50, 'S&P 500 core'], ['QQQM', 30, 'Nasdaq-100 growth'], ['VXUS', 20, 'International']] : [['VTI', 70, 'Total U.S. market'], ['VXUS', 30, 'International']];
        if (A.simple === 'one') p = A.goal === 'safe' ? [['SGOV', 100, 'T-bill ETF']] : A.goal === 'income' ? [['SCHD', 100, 'Dividend growth stocks']] : careful ? [['AOR', 100, 'All-in-one balanced fund (60/40)']] : [['VT', 100, 'Total world stock market']];
        const note = A.acct === 'tax' && p.some(x => ['JEPQ', 'JEPI', 'BND'].includes(x[0])) ? '<p>Tip: bond and covered call funds pay mostly ordinary income, so they often fit better in an IRA or Roth. See <a href="/guides/asset-location">asset location</a>.</p>' : '';
        el.innerHTML = `<h4>Your starting point</h4><div class="tsub">Based on your answers. An example to learn from, not personal advice.</div><div class="qres">${p.map(([t, w, d]) => `<a href="/etf/${t.toLowerCase()}"><em>${w}%</em><b>$${t}</b><small>${d}</small></a>`).join('')}</div>${note}<p style="font-size:13.5px">Next: compare these funds in the <a href="/compare?t=${p.map(x => x[0]).slice(0, 4).join(',')}">compare tool</a>, read <a href="/guides/first-1000-dollars">how to invest your first $1,000</a>, or <button type="button" class="b2" id="qagain">start over</button></p>`;
        $('#qagain', el).onclick = () => render(0);
        if (window.gtag) gtag('event', 'quiz_complete', { goal: A.goal });
      };
      render(0);
    },
  };
  $$('.tool[data-tool]').forEach(el => { const f = T[el.dataset.tool]; if (f && !el.dataset.done) { el.dataset.done = 1; f(el); } });

  /* ----- Ask a question (/ask) ----- */
  const ask = $('#askbox');
  if (ask) {
    const inp = $('#askq'), res = $('#askres'); let IDX = null;
    const STOP = new Set('a an and are as at be best by can do does for from how i if in is it my of on or should the to what when where which who why will with you your etf etfs'.split(' '));
    const toks = s => s.toLowerCase().replace(/[^a-z0-9$&% ]/g, ' ').split(/\s+/).filter(w => w && !STOP.has(w)).map(w => w.replace(/^\$/, '').replace(/s$/, ''));
    const load = () => IDX || (IDX = fetch('/data/site-index.json').then(r => r.json()));
    async function go(q) {
      const idx = await load(); const qt = toks(q); if (!qt.length) { res.innerHTML = ''; return; }
      const up = q.toUpperCase().match(/\b[A-Z]{2,5}\b/g) || [];
      const scored = idx.map(d => { const tt = d.tt || (d.tt = toks(d.t)), kk = d.kk || (d.kk = toks((d.k || '') + ' ' + (d.d || ''))); let s = 0; for (const w of qt) { if (tt.includes(w)) s += 3; else if (tt.some(x => x.startsWith(w) && w.length > 3)) s += 1.5; if (kk.includes(w)) s += 1; } if (d.y === 'ETF' && up.includes(d.s)) s += 12; if (d.y === 'Term' && qt.join(' ') === toks(d.t).join(' ')) s += 6; return [s * (d.w || 1), d]; }).filter(x => x[0] > 1).sort((a, b) => b[0] - a[0]).slice(0, 12);
      if (!scored.length) { res.innerHTML = `<div class="card"><p>No direct match yet. Try different words, or browse the <a href="/guides">guides</a>, the <a href="/glossary">glossary</a> or the <a href="/tools">tools</a>.</p></div>`; return; }
      const top = scored[0][1];
      res.innerHTML = `<div class="card askans"><span class="lbadge">${top.y}</span><h3><a href="${top.u}">${esc(top.t)}</a></h3><p>${esc(top.a || top.d || '')}</p><a class="k" href="${top.u}" style="display:inline-flex">Read the full answer →</a></div><div class="askmore">${scored.slice(1).map(([, d]) => `<a href="${d.u}"><span>${d.y}</span><b>${esc(d.t)}</b><small>${esc((d.d || '').slice(0, 140))}</small></a>`).join('')}</div>`;
      history.replaceState(null, '', '/ask?q=' + encodeURIComponent(q));
      if (window.gtag) gtag('event', 'ask_question', { q: q.slice(0, 90) });
    }
    let tt; inp.addEventListener('input', () => { clearTimeout(tt); tt = setTimeout(() => go(inp.value), 220); });
    $$('[data-ask]').forEach(b => b.onclick = () => { inp.value = b.dataset.ask; go(inp.value); });
    const q0 = new URLSearchParams(location.search).get('q'); if (q0) { inp.value = q0; go(q0); }
  }

  /* ----- guide progress (stored in this browser) ----- */
  try {
    const KEY = 'ee_read'; const read = new Set(JSON.parse(localStorage.getItem(KEY) || '[]'));
    const gm = document.querySelector('[data-guide-mark]'); const g = gm && gm.dataset.guideMark; if (g) { read.add(g); localStorage.setItem(KEY, JSON.stringify([...read])); }
    $$('[data-gslug]').forEach(a => { if (read.has(a.dataset.gslug)) a.classList.add('done'); });
    $$('[data-gprog]').forEach(el => { const all = +el.dataset.gprog; const n = $$('[data-gslug]').filter(a => read.has(a.dataset.gslug)).length; el.innerHTML = `<i style="width:${all ? n / all * 100 : 0}%"></i><span>${n} of ${all} guides read</span>`; });
  } catch (e) {}

  /* ----- glossary popups: tap a dotted term ----- */
  $$('abbr[data-def]').forEach(a => a.addEventListener('click', () => { a.classList.toggle('open'); }));
})();
