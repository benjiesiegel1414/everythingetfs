// EverythingETFs advanced screener
(function () {
  const root = document.getElementById('scr'); if (!root) return;
  const $ = (s, el = document) => el.querySelector(s);
  const esc = s => String(s ?? '').replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const GR = ['A+', 'A', 'A-', 'B+', 'B', 'B-', 'C+', 'C', 'C-', 'D', 'F'];
  const SEC = { technology: 'Technology', financial_services: 'Financials', healthcare: 'Health care', consumer_cyclical: 'Consumer discretionary', consumer_defensive: 'Consumer staples', industrials: 'Industrials', communication_services: 'Communication', energy: 'Energy', utilities: 'Utilities', realestate: 'Real estate', basic_materials: 'Materials' };
  // numeric presets: [label, min, max]
  const over = (a, u = '%') => a.map(v => [`Over ${v}${u}`, v, null]);
  const under = (a, u = '%') => a.map(v => [`Under ${v}${u}`, null, v]);
  const RET = [...over([0, 5, 10, 15, 20, 30, 50]), ...under([0, -10, -20])];
  const F = [
    // Descriptive
    { k: 'c', t: 'Descriptive', l: 'Category', type: 'cat' },
    { k: 'i', t: 'Descriptive', l: 'Issuer', type: 'iss' },
    { k: 'aum', t: 'Descriptive', l: 'Total assets', o: [['Over $50M', 50], ['Over $100M', 100], ['Over $500M', 500], ['Over $1B', 1000], ['Over $10B', 1e4], ['Over $50B', 5e4], ['Under $50M', null, 50]], u: '$M' },
    { k: 'p', t: 'Descriptive', l: 'Price', o: [['Under $10', null, 10], ['Under $25', null, 25], ['Under $50', null, 50], ['$50 to $100', 50, 100], ['Over $100', 100], ['Over $300', 300]] },
    { k: 'er', t: 'Descriptive', l: 'Expense ratio', o: [['Under 0.05%', null, 0.05], ['Under 0.10%', null, 0.1], ['Under 0.20%', null, 0.2], ['Under 0.50%', null, 0.5], ['Under 0.75%', null, 0.75], ['Over 0.75%', 0.75], ['Over 1%', 1]] },
    { k: 'age', t: 'Descriptive', l: 'Fund age', o: [['Under 1 year', null, 1], ['Under 3 years', null, 3], ['Over 3 years', 3], ['Over 5 years', 5], ['Over 10 years', 10], ['Over 20 years', 20]] },
    { k: 'dv', t: 'Descriptive', l: 'Daily $ volume', o: [['Over $1M', 1], ['Over $10M', 10], ['Over $100M', 100], ['Over $1B', 1000]], u: '$M' },
    { k: 'spr', t: 'Descriptive', l: 'Bid-ask spread', o: [['Under 0.05%', null, 0.05], ['Under 0.10%', null, 0.1], ['Under 0.25%', null, 0.25], ['Over 0.5%', 0.5]] },
    { k: 'lev', t: 'Descriptive', l: 'Leveraged / inverse', type: 'sel', o: [['Exclude', 'x'], ['Only', 'o']] },
    { k: 'q', t: 'Descriptive', l: 'Name contains', type: 'text', ph: 'e.g. covered call, AI' },
    // Returns
    { k: 'chg', t: 'Returns', l: 'Today', o: [...over([0, 1, 2]), ...under([0, -1, -2])] },
    { k: 'm1', t: 'Returns', l: '1 month', o: RET }, { k: 'm3', t: 'Returns', l: '3 months', o: RET }, { k: 'm6', t: 'Returns', l: '6 months', o: RET },
    { k: 'ytd', t: 'Returns', l: 'Year to date', o: RET }, { k: 'y1', t: 'Returns', l: '1 year', o: RET },
    { k: 'y3', t: 'Returns', l: '3 years / yr', o: [...over([0, 5, 10, 15, 20]), ...under([0])] }, { k: 'y5', t: 'Returns', l: '5 years / yr', o: [...over([0, 5, 10, 15, 20]), ...under([0])] },
    { k: 'si', t: 'Returns', l: 'Since launch / yr', o: [...over([0, 5, 10, 15, 20]), ...under([0])] },
    { k: 'ex', t: 'Returns', l: 'Excess vs. benchmark / yr', o: [['Beat it', 0], ['Beat by 2+ pts', 2], ['Beat by 5+ pts', 5], ['Trailed it', null, 0], ['Trailed by 5+ pts', null, -5]], u: ' pts' },
    { k: 'wr', t: 'Returns', l: 'Beat benchmark (rolling 1Y)', o: [['Over 50% of the time', 50], ['Over 75% of the time', 75], ['Under 25% of the time', null, 25]] },
    // Income
    { k: 'y', t: 'Income', l: 'Dividend yield', o: [['Pays a dividend', 0.01], ...over([1, 2, 3, 4, 5, 7, 10, 15, 20]), ['Under 2%', null, 2], ['No dividend', null, 0.001]] },
    { k: 'np', t: 'Income', l: 'Pays', type: 'sel', o: [['Weekly', 'w'], ['Monthly', 'm'], ['Quarterly', 'q'], ['Monthly or weekly', 'mw'], ['Quarterly or more often', 'mq']] },
    { k: 'dg', t: 'Income', l: 'Dividend growth / yr', o: [...over([0, 3, 5, 8, 10, 15]), ['Shrinking', null, 0]] },
    { k: 'cuts', t: 'Income', l: 'Big payout cuts (5 yrs)', o: [['None', null, 0], ['1 or fewer', null, 1], ['2 or more', 2]], u: '' },
    { k: 'p5', t: 'Income', l: 'Price return / yr (5Y)', o: [['Price held up (0%+)', 0], ['Over 3%', 3], ['Over 7%', 7], ['Falling (under 0%)', null, 0], ['Falling fast (under -5%)', null, -5]] },
    { k: 'yvs', t: 'Income', l: 'Yield vs. its usual', o: [['Above usual', 0], ['1+ pt above usual', 1], ['Below usual', null, 0]], u: ' pts' },
    // Valuation
    { k: 'vs', t: 'Valuation', l: 'Value score', o: [['Looks discounted (66+)', 66], ['Below fair or better (56+)', 56], ['Near fair (45-55)', 45, 55.9], ['Slightly rich or worse (<45)', null, 44.9], ['Looks expensive (<35)', null, 34.9]], u: '' },
    { k: 'vdev', t: 'Valuation', l: 'vs. trend line', o: [['Below trend', null, 0], ['5%+ below trend', null, -5], ['10%+ below trend', null, -10], ['Above trend', 0], ['10%+ above trend', 10]] },
    { k: 'vup', t: 'Valuation', l: 'Upside to fair value', o: over([0, 5, 10, 20]) },
    { k: 'pe', t: 'Valuation', l: 'Holdings P/E', o: [['Under 12', null, 12], ['Under 15', null, 15], ['Under 20', null, 20], ['Over 25', 25], ['Over 35', 35]], u: 'x' },
    { k: 'pb', t: 'Valuation', l: 'Holdings P/B', o: [['Under 1.5', null, 1.5], ['Under 3', null, 3], ['Over 5', 5]], u: 'x' },
    { k: 'p52', t: 'Valuation', l: 'Spot in 52-week range', o: [['Bottom 10%', null, 10], ['Bottom 25%', null, 25], ['Top 25%', 75], ['Top 10%', 90]] },
    { k: 'fh', t: 'Valuation', l: 'From 52-week high', o: [['Within 2%', -2], ['Within 5%', -5], ['Down 10%+', null, -10], ['Down 20%+', null, -20], ['Down 40%+', null, -40]] },
    { k: 'dma', t: 'Valuation', l: 'vs. 200-day average', o: [['Above', 0], ['Below', null, 0], ['5%+ below', null, -5], ['10%+ above', 10]] },
    { k: 'rsi', t: 'Valuation', l: '14-week RSI', o: [['Oversold (<30)', null, 30], ['Under 40', null, 40], ['Over 60', 60], ['Overbought (>70)', 70]], u: '' },
    // Risk
    { k: 'vol', t: 'Risk', l: 'Volatility', o: [['Under 8%', null, 8], ['Under 12%', null, 12], ['Under 18%', null, 18], ['Over 25%', 25], ['Over 40%', 40]] },
    { k: 'mdd', t: 'Risk', l: 'Worst drop', o: [['Better than -10%', -10], ['Better than -20%', -20], ['Better than -30%', -30], ['Worse than -40%', null, -40]] },
    { k: 'dcap', t: 'Risk', l: 'Down capture', o: [['Under 50%', null, 50], ['Under 75%', null, 75], ['Under 100%', null, 100], ['Over 100%', 100]] },
    { k: 'ucap', t: 'Risk', l: 'Up capture', o: [['Over 75%', 75], ['Over 100%', 100], ['Over 125%', 125]] },
    { k: 'corr', t: 'Risk', l: 'Correlation to benchmark', o: [['Under 0.5', null, 0.5], ['Under 0.8', null, 0.8], ['Over 0.95', 0.95]], u: '' },
    // Grade
    { k: 'g', t: 'Grade', l: 'EverythingETFs grade', type: 'grade' },
    { k: 'sc', t: 'Grade', l: 'Grade score', o: [['Over 70', 70], ['Over 60', 60], ['Under 50', null, 50]], u: '' },
    { k: 'pp', t: 'Grade', l: 'Performance pillar', o: [['Over 70', 70], ['Over 60', 60], ['Under 40', null, 40]], u: '' },
    { k: 'pi', t: 'Grade', l: 'Income pillar', o: [['Over 70', 70], ['Over 60', 60], ['Under 40', null, 40]], u: '' },
    { k: 'pr', t: 'Grade', l: 'Risk pillar', o: [['Over 70', 70], ['Over 60', 60], ['Under 40', null, 40]], u: '' },
    { k: 'pc', t: 'Grade', l: 'Cost pillar', o: [['Over 80', 80], ['Over 60', 60], ['Under 40', null, 40]], u: '' },
    { k: 'pt', t: 'Grade', l: 'Tax pillar', o: [['Over 80', 80], ['Over 60', 60], ['Under 50', null, 50]], u: '' },
    { k: 'pl', t: 'Grade', l: 'Liquidity pillar', o: [['Over 80', 80], ['Over 60', 60]], u: '' },
    { k: 'ps', t: 'Grade', l: 'Size pillar', o: [['Over 80', 80], ['Over 60', 60]], u: '' },
    // Holdings
    { k: 'hold', t: 'Holdings', l: 'Holds (top 10)', type: 'text', ph: 'e.g. NVDA, MSFT' },
    { k: 'sec', t: 'Holdings', l: 'Biggest sector', type: 'sel', o: Object.entries(SEC).map(([k, v]) => [v, k]) },
    { k: 'secp', t: 'Holdings', l: 'Biggest sector weight', o: [['Over 30%', 30], ['Over 50%', 50], ['Under 25% (balanced)', null, 25]] },
    { k: 't10', t: 'Holdings', l: 'Top 10 concentration', o: [['Under 20%', null, 20], ['Under 35%', null, 35], ['Over 50%', 50], ['Over 75%', 75]] },
    { k: 't1', t: 'Holdings', l: 'Largest position', o: [['Under 3%', null, 3], ['Under 5%', null, 5], ['Over 10%', 10], ['Over 20%', 20]] },
    { k: 'stk', t: 'Holdings', l: 'Stocks', o: [['Over 90%', 90], ['Under 50%', null, 50]] },
    { k: 'bnd', t: 'Holdings', l: 'Bonds', o: [['Over 50%', 50], ['Over 90%', 90]] },
  ];
  const FK = Object.fromEntries(F.map(f => [f.k, f]));
  const TABS = [...new Set(F.map(f => f.t))];
  const pc = (v, d = 1) => v == null ? '—' : (v > 0 ? '+' : '') + v.toFixed(d) + '%';
  const cl = v => v == null ? '' : v >= 0 ? 'up' : 'dn';
  const gcl = g => !g ? '' : g[0] === 'A' ? 'ga' : g[0] === 'B' ? 'gb' : g[0] === 'C' ? 'gc' : g[0] === 'D' ? 'gd' : 'gf';
  const money = v => v == null ? '—' : '$' + v.toFixed(2);
  const big = v => v == null ? '—' : v >= 1000 ? '$' + (v / 1000).toFixed(v >= 1e4 ? 0 : 1) + 'B' : '$' + v.toFixed(v >= 100 ? 0 : 1) + 'M';
  const vread = v => v == null ? '—' : `<span class="vgc ${v >= 56 ? 'vgd' : v >= 45 ? 'vgf' : 'vge'}">${v >= 66 ? 'Discounted' : v >= 56 ? 'Below fair' : v >= 45 ? 'Fair' : v >= 35 ? 'Rich' : 'Expensive'}</span>`;
  const C = {
    s: ['ETF', r => `<a href="/etf/${r.s.toLowerCase()}" class="tkc"><b>$${r.s}</b><small>${esc(r.n)}</small></a>`, 'l'],
    c: ['Category', r => `<span class="scat">${esc(D.cats[r.c] || r.c)}</span>`, 'l'], i: ['Issuer', r => esc(r.i), 'l'],
    p: ['Price', r => money(r.p)], chg: ['Today', r => `<span class="${cl(r.chg)}">${pc(r.chg, 2)}</span>`],
    y: ['Yield', r => r.y ? r.y.toFixed(2) + '%' : '—'], np: ['Pays', r => r.np >= 40 ? 'Weekly' : r.np >= 10 ? 'Monthly' : r.np >= 3 ? 'Quarterly' : r.np ? r.np + '×/yr' : '—'],
    er: ['Fee', r => r.er != null ? r.er.toFixed(2) + '%' : '—'], aum: ['Assets', r => big(r.aum)], dv: ['$ volume', r => big(r.dv)], spr: ['Spread', r => r.spr != null ? r.spr.toFixed(2) + '%' : '—'], age: ['Age', r => r.age != null ? r.age.toFixed(1) + 'y' : '—'],
    g: ['Grade', r => r.g ? `<span class="hgr ${gcl(r.g)}" style="margin:0;height:26px;min-width:36px;font-size:13px">${r.g}</span>` : '<span style="color:#8A948E">NR</span>'], sc: ['Score', r => r.sc ?? '—'],
    pp: ['Perf', r => r.pp ?? '—'], pi: ['Income', r => r.pi ?? '—'], pr: ['Risk', r => r.pr ?? '—'], pc: ['Cost', r => r.pc ?? '—'], pt: ['Tax', r => r.pt ?? '—'], pl: ['Liq.', r => r.pl ?? '—'], ps: ['Size', r => r.ps ?? '—'],
    m1: ['1M', r => `<span class="${cl(r.m1)}">${pc(r.m1)}</span>`], m3: ['3M', r => `<span class="${cl(r.m3)}">${pc(r.m3)}</span>`], m6: ['6M', r => `<span class="${cl(r.m6)}">${pc(r.m6)}</span>`], ytd: ['YTD', r => `<span class="${cl(r.ytd)}">${pc(r.ytd)}</span>`],
    y1: ['1Y', r => `<span class="${cl(r.y1)}">${pc(r.y1)}</span>`], y3: ['3Y /yr', r => `<span class="${cl(r.y3)}">${pc(r.y3)}</span>`], y5: ['5Y /yr', r => `<span class="${cl(r.y5)}">${pc(r.y5)}</span>`], si: ['Launch /yr', r => `<span class="${cl(r.si)}">${pc(r.si)}</span>`],
    ex: ['Excess /yr', r => r.ex == null ? '—' : `<span class="${cl(r.ex)}">${(r.ex > 0 ? '+' : '') + r.ex.toFixed(1)} pts</span>`], p5: ['5Y price /yr', r => `<span class="${cl(r.p5)}">${pc(r.p5)}</span>`],
    vol: ['Volatility', r => r.vol != null ? r.vol.toFixed(1) + '%' : '—'], mdd: ['Worst drop', r => r.mdd != null ? `<span class="dn">${r.mdd.toFixed(1)}%</span>` : '—'], dcap: ['Down cap.', r => r.dcap != null ? r.dcap + '%' : '—'], ucap: ['Up cap.', r => r.ucap != null ? r.ucap + '%' : '—'], wr: ['Win rate', r => r.wr != null ? r.wr + '%' : '—'], corr: ['Corr.', r => r.corr != null ? r.corr.toFixed(2) : '—'],
    dg: ['Div growth', r => r.dg != null ? pc(r.dg) : '—'], cuts: ['Cuts', r => r.cuts ?? '—'], yvs: ['Yield vs. usual', r => r.yvs == null ? '—' : (r.yvs > 0 ? '+' : '') + r.yvs.toFixed(2) + ' pts'],
    vs: ['Value', r => r.vs == null ? '—' : `<a href="/value/${r.s.toLowerCase()}" class="vsc"><b>${r.vs}</b>${vread(r.vs)}</a>`], vdev: ['vs. trend', r => `<span class="${cl(-(r.vdev ?? 0))}">${pc(r.vdev)}</span>`], vup: ['To fair value', r => `<span class="${cl(r.vup)}">${pc(r.vup)}</span>`],
    p52: ['52W spot', r => r.p52 == null ? '—' : `<span class="r52"><i style="left:${r.p52}%"></i></span>`], fh: ['From high', r => `<span class="${cl(r.fh)}">${pc(r.fh)}</span>`], dma: ['vs. 200D', r => `<span class="${cl(r.dma)}">${pc(r.dma)}</span>`], rsi: ['RSI', r => r.rsi ?? '—'],
    pe: ['P/E', r => r.pe ? r.pe.toFixed(1) : '—'], pb: ['P/B', r => r.pb ? r.pb.toFixed(1) : '—'],
    t1: ['Top holding', r => r.t1 != null ? r.t1.toFixed(1) + '%' : '—'], t10: ['Top 10', r => r.t10 != null ? r.t10.toFixed(0) + '%' : '—'], hold: ['Top holdings', r => `<span class="hld">${esc((r.hold || '').split(' ').slice(0, 5).join(', '))}</span>`, 'l'], sec: ['Main sector', r => r.sec ? `${SEC[r.sec] || r.sec} <small style="color:#8A948E">${r.secp}%</small>` : '—', 'l'],
  };
  const VIEWS = {
    Overview: ['s', 'c', 'g', 'p', 'chg', 'y1', 'y', 'er', 'aum', 'vs'],
    Returns: ['s', 'm1', 'm3', 'ytd', 'y1', 'y3', 'y5', 'si', 'ex', 'wr'],
    Income: ['s', 'y', 'np', 'dg', 'cuts', 'p5', 'y5', 'yvs', 'pi', 'g'],
    Valuation: ['s', 'vs', 'vdev', 'vup', 'pe', 'pb', 'p52', 'fh', 'dma', 'rsi'],
    Risk: ['s', 'vol', 'mdd', 'dcap', 'ucap', 'corr', 'y5', 'pr', 'g'],
    Grades: ['s', 'g', 'sc', 'pp', 'pi', 'pr', 'pc', 'pt', 'pl', 'ps'],
    Holdings: ['s', 'hold', 't1', 't10', 'sec', 'pe', 'aum', 'er'],
    Trading: ['s', 'p', 'chg', 'dv', 'spr', 'aum', 'age', 'pl'],
  };
  const PRESETS = [
    ['Safe high yield', { y: '5:', p5: '0:', aum: '100:', lev: 'x', np: 'mq' }, 'Income'],
    ['Discounted and A-rated', { g: 'A', vs: '56:', aum: '100:' }, 'Valuation'],
    ['Dividend growers', { dg: '8:', cuts: ':0', y: '1.5:', aum: '100:' }, 'Income'],
    ['Cheap core funds', { er: ':0.05', aum: '1000:', c: 'core' }, 'Overview'],
    ['Beat the S&P 500', { ex: '2:', y5: '0:', aum: '200:', lev: 'x' }, 'Returns'],
    ['Price decay check', { y: '10:', p5: ':-5' }, 'Income'],
    ['Low-volatility income', { y: '3:', vol: ':12', aum: '100:' }, 'Risk'],
    ['Oversold big funds', { rsi: ':40', aum: '1000:', lev: 'x' }, 'Valuation'],
    ['Near 52-week high', { fh: '-2:', aum: '500:' }, 'Returns'],
    ['Weekly payers', { np: 'w' }, 'Income'],
    ['Owns NVIDIA', { hold: 'NVDA', lev: 'x' }, 'Holdings'],
    ['Concentrated bets', { t10: '75:', aum: '50:' }, 'Holdings'],
  ];
  let D, R = [], S = {}, view = 'Overview', sort = ['aum', -1], page = 0, tab = TABS[0];
  const PER = 50;

  function readURL() {
    const q = new URLSearchParams(location.search); S = {};
    for (const [k, v] of q) { if (k === 'view' && VIEWS[v]) view = v; else if (k === 'sort') { const [a, b] = v.split('.'); if (C[a]) sort = [a, b === 'a' ? 1 : -1]; } else if (FK[k]) S[k] = v; }
  }
  function writeURL() {
    const q = new URLSearchParams(); for (const [k, v] of Object.entries(S)) if (v !== '' && v != null) q.set(k, v);
    if (view !== 'Overview') q.set('view', view); q.set('sort', sort[0] + '.' + (sort[1] > 0 ? 'a' : 'd'));
    history.replaceState(null, '', location.pathname + (q.toString() ? '?' + q : ''));
  }
  function test(r, k, v) {
    const f = FK[k];
    if (k === 'c') return r.c === v;
    if (k === 'i') return r.i === v;
    if (k === 'g') { const i = GR.indexOf(v); const j = GR.indexOf(r.g); return r.g && j >= 0 && j <= i; }
    if (k === 'lev') { const lv = r.c === 'leveraged' || /2x|3x|-1x|inverse|ultra|bull|bear/i.test(r.n); return v === 'x' ? !lv : lv; }
    if (k === 'np') return v === 'w' ? r.np >= 40 : v === 'm' ? r.np >= 10 && r.np < 40 : v === 'q' ? r.np >= 3 && r.np < 10 : v === 'mq' ? r.np >= 3 : r.np >= 10;
    if (k === 'sec') return r.sec === v;
    if (k === 'q') return (r.n + ' ' + r.s).toLowerCase().includes(v.toLowerCase());
    if (k === 'hold') { const h = ' ' + (r.hold || '').toUpperCase() + ' '; return v.toUpperCase().split(/[\s,]+/).filter(Boolean).every(t => h.includes(' ' + t + ' ')); }
    const [a, b] = v.split(':'); const x = r[k];
    if (x == null) return false;
    if (a !== '' && a != null && x < +a) return false;
    if (b !== '' && b != null && x > +b) return false;
    return true;
  }
  function run() {
    const ks = Object.entries(S).filter(([, v]) => v !== '' && v != null);
    R = D.rows.filter(r => ks.every(([k, v]) => test(r, k, v)));
    const [k, d] = sort;
    R.sort((a, b) => { let x = a[k], y = b[k]; if (k === 'g') { x = a.g ? -GR.indexOf(a.g) : null; y = b.g ? -GR.indexOf(b.g) : null; } if (x == null && y == null) return 0; if (x == null) return 1; if (y == null) return -1; return (typeof x === 'string' ? x.localeCompare(y) : x - y) * d; });
    page = 0; render(); chips(); writeURL();
  }
  function render() {
    const cols = VIEWS[view];
    $('#scount').textContent = R.length.toLocaleString() + ' ETF' + (R.length === 1 ? '' : 's') + ' match';
    $('#stab').innerHTML = `<thead><tr>${cols.map(k => `<th data-k="${k}" class="${C[k][2] === 'l' ? 'l' : ''}${sort[0] === k ? ' on' : ''}">${C[k][0]}${sort[0] === k ? (sort[1] > 0 ? ' ↑' : ' ↓') : ''}</th>`).join('')}</tr></thead><tbody>${R.slice(page * PER, page * PER + PER).map(r => `<tr>${cols.map(k => `<td class="${C[k][2] === 'l' ? 'l' : ''}">${C[k][1](r)}</td>`).join('')}</tr>`).join('') || `<tr><td colspan="${cols.length}" style="padding:40px;text-align:center;color:#8A948E">No ETFs match. Try loosening a filter.</td></tr>`}</tbody>`;
    const pages = Math.ceil(R.length / PER);
    $('#spg').innerHTML = pages > 1 ? `<button ${page ? '' : 'disabled'} data-pg="${page - 1}">← Prev</button><span>Page ${page + 1} of ${pages}</span><button ${page < pages - 1 ? '' : 'disabled'} data-pg="${page + 1}">Next →</button>` : '';
    $('#views').innerHTML = Object.keys(VIEWS).map(v => `<button data-v="${v}" class="${v === view ? 'on' : ''}">${v}</button>`).join('');
  }
  function label(k, v) {
    const f = FK[k];
    if (k === 'c') return 'Category: ' + (D.cats[v] || v);
    if (k === 'g') return 'Grade ' + v + ' or better';
    if (f.o) { const o = f.o.find(o => (o[1] ?? '') + ':' + (o[2] ?? '') === v || o[1] === v); if (o) return f.l + ': ' + o[0]; }
    if (f.type === 'text' || f.type === 'iss') return f.l + ': ' + v;
    const [a, b] = v.split(':'); return f.l + ': ' + (a && b ? `${a} to ${b}` : a ? `≥ ${a}` : `≤ ${b}`);
  }
  function chips() {
    $('#chips').innerHTML = Object.entries(S).filter(([, v]) => v).map(([k, v]) => `<button class="schip" data-x="${k}">${esc(label(k, v))} <i>×</i></button>`).join('') || '<span style="color:#8A948E;font-size:13px">No filters yet. Pick a popular screen or set filters above.</span>';
    // sync controls
    root.querySelectorAll('[data-f]').forEach(el => { const k = el.dataset.f; const v = S[k] || ''; if (el.tagName === 'SELECT') { el.value = [...el.options].some(o => o.value === v) ? v : (v ? '__c' : ''); const cw = el.parentElement.querySelector('.cust'); if (cw) { cw.style.display = el.value === '__c' ? 'flex' : 'none'; if (el.value === '__c') { const [a, b] = v.split(':'); cw.querySelector('[data-mn]').value = a || ''; cw.querySelector('[data-mx]').value = b || ''; } } } else el.value = v; });
    root.querySelectorAll('[data-tab]').forEach(b => { const n = F.filter(f => f.t === b.dataset.tab && S[f.k]).length; b.querySelector('em').textContent = n || ''; });
  }
  function controls() {
    const iss = [...new Set(D.rows.map(r => r.i))].sort();
    $('#ftabs').innerHTML = TABS.map(t => `<button data-tab="${t}" class="${t === tab ? 'on' : ''}">${t}<em></em></button>`).join('');
    $('#fgrid').innerHTML = F.map(f => {
      let ctl;
      if (f.type === 'cat') ctl = `<select data-f="c"><option value="">Any</option>${Object.entries(D.cats).map(([k, v]) => `<option value="${k}">${esc(v)}</option>`).join('')}</select>`;
      else if (f.type === 'iss') ctl = `<select data-f="i"><option value="">Any</option>${iss.map(v => `<option>${esc(v)}</option>`).join('')}</select>`;
      else if (f.type === 'grade') ctl = `<select data-f="g"><option value="">Any</option>${GR.map(g => `<option value="${g}">${g} or better</option>`).join('')}</select>`;
      else if (f.type === 'sel') ctl = `<select data-f="${f.k}"><option value="">Any</option>${f.o.map(o => `<option value="${o[1]}">${esc(o[0])}</option>`).join('')}</select>`;
      else if (f.type === 'text') ctl = `<input data-f="${f.k}" placeholder="${f.ph || ''}">`;
      else ctl = `<select data-f="${f.k}"><option value="">Any</option>${f.o.map(o => `<option value="${o[1] ?? ''}:${o[2] ?? ''}">${esc(o[0])}</option>`).join('')}<option value="__c">Custom…</option></select><div class="cust"><input data-mn type="number" step="any" placeholder="min"><input data-mx type="number" step="any" placeholder="max"></div>`;
      return `<label class="fld" data-t="${f.t}" style="${f.t === tab ? '' : 'display:none'}"><span>${f.l}</span>${ctl}</label>`;
    }).join('');
    $('#presets').innerHTML = PRESETS.map((p, i) => `<button class="b2" data-p="${i}" type="button">${p[0]}</button>`).join('');
  }
  root.addEventListener('change', ev => {
    const el = ev.target;
    if (el.dataset.f) { if (el.value === '__c') { el.parentElement.querySelector('.cust').style.display = 'flex'; return; } S[el.dataset.f] = el.value; if (!el.value) delete S[el.dataset.f]; run(); }
    if (el.matches('[data-mn],[data-mx]')) { const lab = el.closest('.fld'); const k = lab.querySelector('[data-f]').dataset.f; const a = lab.querySelector('[data-mn]').value, b = lab.querySelector('[data-mx]').value; if (a || b) S[k] = a + ':' + b; else delete S[k]; run(); }
  });
  let tt; root.addEventListener('input', ev => { if (ev.target.tagName === 'INPUT' && ev.target.dataset.f) { clearTimeout(tt); tt = setTimeout(() => { const v = ev.target.value.trim(); if (v) S[ev.target.dataset.f] = v; else delete S[ev.target.dataset.f]; run(); }, 250); } });
  root.addEventListener('click', ev => {
    const b = ev.target.closest('button,th'); if (!b) return;
    if (b.dataset.tab) { tab = b.dataset.tab; root.querySelectorAll('[data-tab]').forEach(x => x.classList.toggle('on', x === b)); root.querySelectorAll('.fld').forEach(x => x.style.display = x.dataset.t === tab ? '' : 'none'); }
    else if (b.dataset.v) { view = b.dataset.v; render(); writeURL(); }
    else if (b.dataset.k) { sort = [b.dataset.k, sort[0] === b.dataset.k ? -sort[1] : (C[b.dataset.k][2] === 'l' ? 1 : -1)]; run(); }
    else if (b.dataset.pg) { page = +b.dataset.pg; render(); $('#stab').scrollIntoView({ block: 'start', behavior: 'smooth' }); }
    else if (b.dataset.x) { delete S[b.dataset.x]; run(); }
    else if (b.dataset.p) { const p = PRESETS[+b.dataset.p]; S = { ...p[1] }; view = p[2]; root.querySelectorAll('[data-p]').forEach(x => x.classList.toggle('on', x === b)); run(); }
    else if (b.id === 'sreset') { S = {}; view = 'Overview'; sort = ['aum', -1]; run(); }
    else if (b.id === 'sshare') { navigator.clipboard && navigator.clipboard.writeText(location.href); b.textContent = 'Link copied'; setTimeout(() => b.textContent = 'Copy link', 1600); }
    else if (b.id === 'scsv') {
      const cols = ['s', 'n', 'c', 'i', 'p', 'y', 'er', 'aum', 'g', 'sc', 'm1', 'm3', 'ytd', 'y1', 'y3', 'y5', 'p5', 'ex', 'vol', 'mdd', 'dcap', 'vs', 'vdev', 'pe', 't10', 'hold'];
      const csv = [cols.join(','), ...R.map(r => cols.map(k => { const v = k === 'c' ? D.cats[r.c] : r[k]; return v == null ? '' : /[,"]/.test(String(v)) ? '"' + String(v).replace(/"/g, '""') + '"' : v; }).join(','))].join('\n');
      const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([csv], { type: 'text/csv' })); a.download = 'everythingetfs-screen.csv'; a.click();
    }
  });
  fetch(root.dataset.src).then(r => r.json()).then(d => {
    D = d; D.rows = d.rows.map(a => Object.fromEntries(d.cols.map((c, i) => [c, a[i]])));
    readURL(); controls(); run();
  });
})();
