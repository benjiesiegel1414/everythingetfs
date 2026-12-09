/* EverythingETFs client */
(function () {
  const $ = (s, r) => (r || document).querySelector(s), $$ = (s, r) => [...(r || document).querySelectorAll(s)];
  const pct = (v, d) => v == null ? '—' : (v > 0 ? '+' : '') + v.toFixed(d == null ? 1 : d) + '%';
  const cls = v => v == null ? '' : v >= 0 ? 'up' : 'dn';
  window.EE = { pct, cls };

  /* ---------- data ---------- */
  let DATA = null, loading = null;
  function load() {
    if (DATA) return Promise.resolve(DATA);
    if (!loading) loading = fetch('/data/etfs.json').then(r => r.json()).then(j => (DATA = j));
    return loading;
  }
  EE.load = load;
  let IDX = null, iload = null;
  function loadIdx() { // tiny search index (ticker, name, popularity) so search is instant on phones
    if (DATA) return Promise.resolve(DATA);
    if (IDX) return Promise.resolve(IDX);
    if (!iload) iload = fetch('/data/search.json').then(r => r.json()).then(j => (IDX = { etfs: j.map(a => ({ s: a[0], n: a[1], pop: a[2] || 0 })) })).catch(() => load());
    return iload;
  }

  /* ---------- search autocomplete ---------- */
  function rank(list, q) {
    q = q.trim().toUpperCase(); if (!q) return [];
    const out = [];
    for (const e of list) {
      let s = 0;
      if (e.s === q) s = 100; else if (e.s.startsWith(q)) s = 80 - e.s.length; else if (e.n.toUpperCase().includes(q)) s = 30 - (e.n.length / 40);
      if (s) out.push([s + (e.pop || 0), e]);
    }
    return out.sort((a, b) => b[0] - a[0]).slice(0, 8).map(x => x[1]);
  }
  let SIDX = null; const loadSite = () => SIDX || (SIDX = fetch('/data/site-index.json').then(r => r.json()).then(a => a.filter(d => d.y !== 'ETF')).catch(() => []));
  const STOPW = new Set('a an and are as at be best by can do does for from how i if in is it my of on or should the to what when where which who why will with you your etf etfs'.split(' '));
  const toks = s => s.toLowerCase().replace(/[^a-z0-9 ]/g, ' ').split(/\s+/).filter(w => w && !STOPW.has(w)).map(w => w.replace(/s$/, ''));
  function rankSite(list, q) {
    const qt = toks(q); if (!qt.length || q.trim().length < 3) return [];
    return list.map(d => { const tt = d._t || (d._t = toks(d.t)); let s = 0; for (const w of qt) { if (tt.includes(w)) s += 3; else if (w.length > 2 && tt.some(x => x.startsWith(w))) s += 2; } return [s / Math.sqrt(tt.length + 1) * (d.w || 1), d]; }).filter(x => x[0] > 0.6).sort((a, b) => b[0] - a[0]).slice(0, 5).map(x => x[1]);
  }
  $$('[data-search]').forEach(inp => {
    const box = document.createElement('div'); box.className = 'ac'; inp.parentElement.appendChild(box);
    let idx = -1; const valueMode = inp.dataset.search === 'value';
    inp.addEventListener('focus', () => { loadIdx(); if (!valueMode) loadSite(); });
    inp.addEventListener('input', async () => {
      const q = inp.value; const d = await loadIdx(); const etfs = rank(d.etfs, q).slice(0, valueMode ? 8 : 5); idx = -1;
      const pre = valueMode ? '/value/' : '/etf/';
      let html = etfs.length ? (valueMode ? '' : '<div class="acg">ETFs</div>') + etfs.map(e => `<a href="${pre}${e.s.toLowerCase()}"><b>${e.s}</b><span>${e.n}</span></a>`).join('') : '';
      if (!valueMode && q.trim().length >= 3) {
        const site = rankSite(await loadSite(), q);
        if (site.length) html += '<div class="acg">Guides, tools and answers</div>' + site.map(x => `<a href="${x.u}"><b class="acy">${x.y}</b><span>${x.t.replace(/[<>&]/g, '')}</span></a>`).join('');
        html += `<a href="/ask?q=${encodeURIComponent(q.trim())}" class="acask"><b>Ask</b><span>“${q.trim().replace(/[<>&"]/g, '')}” →</span></a>`;
      }
      box.innerHTML = html; box.style.display = html ? 'block' : 'none';
    });
    inp.addEventListener('keydown', ev => {
      const as = $$('a', box);
      if (ev.key === 'ArrowDown') { idx = Math.min(idx + 1, as.length - 1); ev.preventDefault(); }
      else if (ev.key === 'ArrowUp') { idx = Math.max(idx - 1, 0); ev.preventDefault(); }
      else if (ev.key === 'Enter') {
        ev.preventDefault(); const q = inp.value.trim(); if (!q) return;
        if (as[idx]) { location.href = as[idx].href; return; }
        const exact = as.find(a => /^\/(etf|value)\//.test(a.getAttribute('href')) && a.querySelector('b').textContent === q.toUpperCase());
        if (exact) location.href = exact.href; else if (valueMode && as[0]) location.href = as[0].href; else if (/^[A-Za-z]{1,5}$/.test(q) && as[0]) location.href = as[0].href; else location.href = '/ask?q=' + encodeURIComponent(q);
        return;
      }
      as.forEach((a, i) => a.classList.toggle('on', i === idx));
    });
    document.addEventListener('click', ev => { if (!inp.parentElement.contains(ev.target)) box.style.display = 'none'; });
    const btn = inp.parentElement.querySelector('button');
    if (btn) btn.addEventListener('click', ev => { ev.preventDefault(); inp.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter' })); });
  });

  /* ---------- email signups (MailerLite, single opt-in) ---------- */
  const ML = 'https://assets.mailerlite.com/jsonp/2512297/forms/200418199604299666/subscribe';
  $$('form[data-ml]').forEach(f => f.addEventListener('submit', ev => {
    ev.preventDefault();
    const em = f.querySelector('input[type=email]').value.trim();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(em)) { f.querySelector('input').focus(); return; }
    const fd = new FormData(); fd.append('fields[email]', em); fd.append('ml-submit', '1'); fd.append('anticsrf', 'true');
    fetch(ML, { method: 'POST', body: fd, mode: 'no-cors' }).finally(() => {
      f.outerHTML = '<div class="ok">You\'re in! Check your inbox for your 7 free ETF picks.</div>';
      if (window.gtag) gtag('event', 'generate_lead', { form: f.dataset.ml });
    });
  }));

  /* ---------- sparkline ---------- */
  EE.spark = function (a, w, h, col, fill) {
    if (!a || a.length < 2) return '';
    const mn = Math.min(...a), mx = Math.max(...a), r = (mx - mn) || 1;
    const p = a.map((v, i) => `${(i / (a.length - 1) * w).toFixed(1)},${(h - 2 - (v - mn) / r * (h - 4)).toFixed(1)}`).join(' ');
    const ar = fill ? `<polygon points="0,${h} ${p} ${w},${h}" fill="${fill}"/>` : '';
    return `<svg viewBox="0 0 ${w} ${h}" preserveAspectRatio="none" style="width:100%;height:${h}px;display:block">${ar}<polyline fill="none" stroke="${col}" stroke-width="2" vector-effect="non-scaling-stroke" stroke-linejoin="round" points="${p}"/></svg>`;
  };

  /* ---------- fund chart ---------- */
  const fc = $('#fchart');
  if (fc) {
    const W = JSON.parse(fc.dataset.w), T = JSON.parse(fc.dataset.t);
    function draw(n) {
      const a = n ? W.slice(-n) : W; const up = a[a.length - 1] >= a[0];
      const mn = Math.min(...a), mx = Math.max(...a);
      const grid = [0, .25, .5, .75, 1].map(f => `<div style="position:absolute;left:0;right:0;top:${f * 100}%;border-top:1px solid rgba(15,26,20,.06)"></div>`).join('');
      const lab = [0, .5, 1].map(f => `<span style="position:absolute;right:0;top:calc(${f * 100}% - ${f === 0 ? 0 : f === 1 ? 16 : 8}px);font-size:11px;color:#8A948E">$${(mx - (mx - mn) * f).toFixed(2)}</span>`).join('');
      fc.innerHTML = `<div style="position:relative;height:280px">${grid}${EE.spark(a, 800, 280, up ? '#13804A' : '#D9381E', up ? 'rgba(32,178,107,.10)' : 'rgba(217,56,30,.08)')}${lab}</div>`;
      const ch = $('#fchg'); if (ch) { const c = (a[a.length - 1] / a[0] - 1) * 100; ch.innerHTML = `<span class="${cls(c)}">${pct(c)}</span> price change`; }
    }
    $$('.tfs button').forEach(b => b.addEventListener('click', () => { $$('.tfs button').forEach(x => x.classList.remove('on')); b.classList.add('on'); draw(+b.dataset.n || 0); }));
    draw(52);
  }

  /* ---------- directory ---------- */
  const dir = $('#dir');
  if (dir) {
    const PER = 50;
    const st = { q: '', cat: dir.dataset.cat || '', iss: dir.dataset.iss || '', freq: new Set(), grade: false, ymin: '', sort: 'pop', dirn: -1, page: 0 };
    const qs = new URLSearchParams(location.search);
    if (qs.get('q')) st.q = qs.get('q');
    if (qs.get('sort')) st.sort = qs.get('sort');
    const qi = $('#dq'); if (qi) qi.value = st.q;
    const keyf = { pop: e => e.pop || 0, sc: e => e.sc ?? -1, s: e => e.s, p: e => e.p || 0, chg: e => e.chg ?? -999, r1: e => e.r1 ?? -999, y: e => e.y ?? -1, ft: e => e.ft || 0 };
    function rows(d) {
      let a = d.etfs;
      if (st.cat) a = a.filter(e => e.c === st.cat);
      if (st.iss) a = a.filter(e => e.i === st.iss);
      if (st.q) { const q = st.q.toUpperCase(); a = a.filter(e => e.s.includes(q) || e.n.toUpperCase().includes(q) || (e.i || '').toUpperCase().includes(q)); }
      if (st.freq.size) a = a.filter(e => st.freq.has(e.f));
      if (st.grade) a = a.filter(e => e.g);
      if (st.ymin) a = a.filter(e => (e.y || 0) >= +st.ymin);
      const k = keyf[st.sort] || keyf.pop;
      a = [...a].sort((x, y) => { const p = k(x), q = k(y); return (p > q ? 1 : p < q ? -1 : 0) * (st.sort === 's' ? 1 : -1) * (st.dirn === 1 && st.sort !== 's' ? -1 : 1); });
      return a;
    }
    function gcls(g) { return !g ? '' : g[0] === 'A' ? '' : g[0].toLowerCase(); }
    async function render() {
      const d = await load(); const a = rows(d);
      const pages = Math.max(1, Math.ceil(a.length / PER)); st.page = Math.min(st.page, pages - 1);
      $('#dcount').textContent = a.length.toLocaleString() + ' ETFs';
      $('#dbody').innerHTML = a.slice(st.page * PER, st.page * PER + PER).map(e => `<tr onclick="location.href='/etf/${e.s.toLowerCase()}'" style="cursor:pointer"><td><div class="tk"><span class="lg" style="--ic:${e.ic || '#13804A'}">${e.s}</span><div><b><a href="/etf/${e.s.toLowerCase()}">${e.s}</a></b><small>${e.n}</small></div></div></td><td class="hm" style="text-align:left;color:#56625B;font-size:13px">${e.cn || ''}</td><td>${e.g ? `<span class="gr ${gcls(e.g)}">${e.g}</span>` : '<span style="color:#c4ccc7">—</span>'}</td><td>${e.p ? '$' + e.p.toFixed(2) : '—'}</td><td class="hm ${cls(e.chg)}">${pct(e.chg, 2)}</td><td class="${cls(e.r1)}">${pct(e.r1)}</td><td>${e.y ? e.y.toFixed(2) + '%' : '—'}</td><td class="hm" style="width:110px">${EE.spark(e.sp, 110, 30, (e.r1 || 0) >= 0 ? '#13804A' : '#D9381E')}</td></tr>`).join('') || '<tr><td colspan="8" style="text-align:center;padding:40px;color:#8A948E">No ETFs match those filters.</td></tr>';
      const pg = $('#dpg'); const btns = [];
      const add = (i, l) => btns.push(`<button data-p="${i}" class="${i === st.page ? 'on' : ''}">${l ?? i + 1}</button>`);
      if (pages > 1) { add(0); if (st.page > 3) btns.push('<button disabled>…</button>'); for (let i = Math.max(1, st.page - 2); i < Math.min(pages - 1, st.page + 3); i++) add(i); if (st.page < pages - 4) btns.push('<button disabled>…</button>'); add(pages - 1); }
      pg.innerHTML = btns.join('');
      $$('button[data-p]', pg).forEach(b => b.onclick = () => { st.page = +b.dataset.p; render(); dir.scrollIntoView({ behavior: 'smooth' }); });
      $$('.seg button[data-s]').forEach(b => b.classList.toggle('on', b.dataset.s === st.sort));
    }
    if (qi) qi.addEventListener('input', () => { st.q = qi.value; st.page = 0; render(); });
    $$('.seg button[data-s]').forEach(b => b.onclick = () => { st.sort = b.dataset.s; st.page = 0; render(); });
    $$('input[data-f]').forEach(c => c.onchange = () => { c.checked ? st.freq.add(c.dataset.f) : st.freq.delete(c.dataset.f); st.page = 0; render(); });
    const gc = $('#fgr'); if (gc) gc.onchange = () => { st.grade = gc.checked; st.page = 0; render(); };
    const ym = $('#fym'); if (ym) ym.onchange = () => { st.ymin = ym.value; st.page = 0; render(); };
    const cs = $('#fcat'); if (cs) cs.onchange = () => { st.cat = cs.value; st.page = 0; render(); };
    render();
  }

  /* ---------- compare (up to 10) ---------- */
  const cmp = $('#cmp');
  if (cmp) {
    const MAX = 10, chips = $('#cmpchips'), q = $('#cmpq'), ac = $('#cmpac');
    const qs = new URLSearchParams(location.search);
    let sel = (qs.get('t') || '').toUpperCase().split(',').filter(Boolean).slice(0, MAX), BY = {}, LIST = [], TRV = {};
    const money = v => v == null ? '—' : v >= 1000 ? '$' + (v / 1000).toFixed(1) + 'B' : '$' + v.toFixed(0) + 'M';
    const cols = [
      ['Price', e => e.p, v => v == null ? '—' : '$' + v.toFixed(2), 0],
      ['Total return*', e => TRV[e.s], v => v == null ? '—' : `<span class="${cls(v)}">${pct(v)}</span>`, 1],
      ['1-year', e => e.r1, v => `<span class="${cls(v)}">${pct(v)}</span>`, 1],
      ['3-yr / yr', e => e.r3, v => `<span class="${cls(v)}">${pct(v)}</span>`, 1],
      ['5-yr / yr', e => e.r5, v => `<span class="${cls(v)}">${pct(v)}</span>`, 1],
      ['Yield', e => e.y, v => v ? v.toFixed(2) + '%' : '—', 1],
      ['Fee', e => e.er, v => v == null ? '—' : v.toFixed(2) + '%', -1],
      ['Assets', e => e.a, money, 1],
      ['Pays', e => e.f, v => v || '—', 0],
      ['Grade', e => e.sc, (v, e) => e.g ? `<span class="hgr ${({ A: 'ga', B: 'gb', C: 'gc', D: 'gd', F: 'gf' })[e.g[0]] || ''}" style="margin:0;height:28px;min-width:38px;font-size:13px">${e.g}</span>` : '—', 1],
    ];
    function draw(fromTR) {
      if (!fromTR) drawTR();
      $('#cmpn').textContent = sel.length;
      chips.innerHTML = sel.map(t => `<span class="cchip"><b>${t}</b><button data-x="${t}" aria-label="Remove ${t}">×</button></span>`).join('') || '<span class="cempty">No funds yet. Start typing below.</span>';
      q.disabled = sel.length >= MAX; q.placeholder = sel.length >= MAX ? 'That is 10 funds, the maximum' : sel.length ? 'Add another ETF…' : 'Type a ticker or fund name, e.g. SCHD';
      history.replaceState(null, '', sel.length ? '?t=' + sel.join(',') : location.pathname);
      const rows = sel.map(t => BY[t]).filter(Boolean);
      if (!rows.length) { cmp.innerHTML = '<div class="cmpempty"><b>Add two or more ETFs to compare them.</b><p>Try a dividend fund against a growth fund, or line up every covered call ETF you are considering.</p></div>'; $('#cmphl').innerHTML = ''; return; }
      const best = cols.map(([, f, , dir]) => { if (!dir || rows.length < 2) return null; const vals = rows.map(f).filter(v => v != null); if (!vals.length) return null; return dir > 0 ? Math.max(...vals) : Math.min(...vals); });
      cmp.innerHTML = `<table class="t ctab"><thead><tr><th style="text-align:left">ETF</th>${cols.map(c => `<th>${c[0]}</th>`).join('')}</tr></thead><tbody>${rows.map(e => `<tr><td style="text-align:left"><div class="tk"><span class="lg" style="--ic:${e.ic || '#13804A'}">${e.s}</span><div><b><a href="/etf/${e.s.toLowerCase()}">${e.s}</a></b><small>${e.n}</small></div></div></td>${cols.map(([, f, fmt], i) => { const v = f(e); return `<td class="${best[i] != null && v === best[i] ? 'cbest' : ''}">${fmt(v, e)}</td>`; }).join('')}</tr>`).join('')}</tbody></table>`;
      rows.forEach(e => e._tr = TRV[e.s]); const hl = [['Best total return', '_tr', 1, v => pct(v)], ['Highest yield', 'y', 1, v => v.toFixed(2) + '%'], ['Best 1-year return', 'r1', 1, v => pct(v)], ['Lowest fee', 'er', -1, v => v.toFixed(2) + '%'], ['Highest grade', 'sc', 1, (v, e) => e.g]];
      $('#cmphl').innerHTML = rows.length < 2 ? '' : hl.map(([t, k, d, fmt]) => { const c = rows.filter(e => e[k] != null); if (!c.length) return ''; const w = c.reduce((a, b) => (d > 0 ? b[k] > a[k] : b[k] < a[k]) ? b : a); return `<a class="card" href="/etf/${w.s.toLowerCase()}"><small>${t}</small><b>${w.s}</b><em>${fmt(w[k], w)}</em></a>`; }).join('');
    }
    function add(t) { t = (t || '').trim().toUpperCase(); if (!BY[t] || sel.includes(t) || sel.length >= MAX) return false; sel.push(t); q.value = ''; ac.style.display = 'none'; draw(); return true; }
    chips.addEventListener('click', e => { const b = e.target.closest('[data-x]'); if (b) { sel = sel.filter(t => t !== b.dataset.x); draw(); } });
    $('#cmpclr').onclick = () => { sel = []; draw(); };
    q.addEventListener('input', () => { const v = q.value.trim().toUpperCase(); if (!v) { ac.style.display = 'none'; return; } const m = LIST.filter(e => !sel.includes(e.s) && (e.s.startsWith(v) || e.n.toUpperCase().includes(v))).sort((a, b) => (b.s === v) - (a.s === v) || (b.s.startsWith(v)) - (a.s.startsWith(v)) || (b.a || 0) - (a.a || 0)).slice(0, 7); ac.innerHTML = m.map(e => `<a href="#" data-t="${e.s}"><b>${e.s}</b><span>${e.n}</span></a>`).join(''); ac.style.display = m.length ? 'block' : 'none'; });
    ac.addEventListener('click', e => { const a = e.target.closest('[data-t]'); if (a) { e.preventDefault(); add(a.dataset.t); q.focus(); } });
    q.addEventListener('keydown', e => { if (e.key === 'Enter') { e.preventDefault(); const f = ac.querySelector('[data-t]'); if (!add(q.value) && f) add(f.dataset.t); } if (e.key === 'Backspace' && !q.value && sel.length) { sel.pop(); draw(); } });
    $('#cmpadd').onclick = e => { e.preventDefault(); const f = ac.querySelector('[data-t]'); if (!add(q.value) && f) add(f.dataset.t); q.focus(); };
    document.addEventListener('click', e => { if (!e.target.closest('.cmpin')) ac.style.display = 'none'; });
    const trC = {}, trGet = t => trC[t] || (trC[t] = fetch(`/data/tr/${t}.json`).then(r => r.ok ? r.json() : null).catch(() => null));
    const COL = ['#13804A', '#0F1A14', '#E8B931', '#2563EB', '#D9381E', '#7B61FF', '#0E8C7A', '#F2994A', '#8A948E', '#C2185B'];
    let trTok = 0;
    async function drawTR() {
      const box = $('#cmptr'), my = ++trTok; const ts = sel.filter(t => BY[t]);
      if (ts.length < 2) { box.style.display = 'none'; TRV = {}; return; }
      const ds = await Promise.all(ts.map(trGet)); if (my !== trTok) return;
      const ok = ts.map((t, i) => [t, ds[i]]).filter(x => x[1] && x[1].w && x[1].w.length > 8);
      if (ok.length < 2) { box.style.display = 'none'; return; }
      const n = Math.min(...ok.map(x => x[1].w.length)), yrs = (n - 1) / 52;
      const curves = ok.map(([t, d]) => { const off = d.w.length - n, dv = {}; (d.d || []).forEach(([i, x]) => dv[i] = (dv[i] || 0) + x); let sh = 10000 / d.w[off]; const c = [10000]; for (let i = off + 1; i < d.w.length; i++) { if (dv[i]) sh += sh * dv[i] / d.w[i]; c.push(sh * d.w[i]); } return [t, c]; });
      TRV = {}; curves.forEach(([t, c]) => TRV[t] = (c[c.length - 1] / 10000 - 1) * 100);
      const all = curves.flatMap(x => x[1]), mn = Math.min(...all), mx = Math.max(...all), W = 800, H = 260, X = i => i / (n - 1) * W, Y = v => H - 8 - (v - mn) / (mx - mn || 1) * (H - 20);
      const start = new Date(Date.now() - (n - 1) * 7 * 864e5).toLocaleDateString('en-US', { month: 'short', year: 'numeric' });
      const rank = curves.slice().sort((a, b) => b[1][b[1].length - 1] - a[1][a[1].length - 1]);
      box.style.display = '';
      box.innerHTML = `<div class="sh2"><h2 style="font-size:20px">Total return from the same start</h2><span style="color:#8A948E;font-size:13px">$10,000 in each since ${start} (${yrs.toFixed(1)} yrs), dividends reinvested</span></div><div class="ctrw"><svg viewBox="0 0 ${W} ${H}" preserveAspectRatio="none" class="ctrs"><line x1="0" x2="${W}" y1="${Y(10000)}" y2="${Y(10000)}" stroke="#DDE5E0" stroke-dasharray="4 4"/>${curves.map(([t, c], k) => `<path d="${c.map((v, i) => (i ? 'L' : 'M') + X(i).toFixed(1) + ' ' + Y(v).toFixed(1)).join('')}" fill="none" stroke="${COL[ts.indexOf(t) % 10]}" stroke-width="2.4" stroke-linejoin="round" vector-effect="non-scaling-stroke"/>`).join('')}</svg></div><div class="ctrl">${rank.map(([t, c], k) => { const v = c[c.length - 1], r = (v / 10000 - 1) * 100; return `<a href="/etf/${t.toLowerCase()}"><i style="background:${COL[ts.indexOf(t) % 10]}"></i><b>${k === 0 ? '🏆 ' : ''}${t}</b><span>$${Math.round(v).toLocaleString()}</span><em class="${cls(r)}">${pct(r)}</em></a>`; }).join('')}</div><p class="fine" style="margin-top:10px">Starts the week the newest fund here has data for, so every fund gets the same window. Past performance does not predict future results.</p>`;
      draw(true);
    }
    load().then(d => { LIST = d.etfs; BY = Object.fromEntries(d.etfs.map(e => [e.s, e])); sel = sel.filter(t => BY[t]); draw(); });
    draw();
  }


  /* ---------- calculators (guides) ---------- */
  const fm = v => '$' + Math.round(v).toLocaleString('en-US');
  function barSvg(vals, vals2) {
    const W = 600, H = 180, n = vals.length, mx = Math.max(...vals, ...(vals2 || [0]), 1), bw = W / n;
    let s = '';
    vals.forEach((v, i) => { const h = v / mx * (H - 24); s += `<rect x="${(i * bw + bw * 0.15).toFixed(1)}" y="${(H - h).toFixed(1)}" width="${(bw * 0.7).toFixed(1)}" height="${h.toFixed(1)}" rx="3" fill="#13804A"/>`; if (vals2) { const h2 = vals2[i] / mx * (H - 24); s += `<rect x="${(i * bw + bw * 0.15).toFixed(1)}" y="${(H - h2).toFixed(1)}" width="${(bw * 0.7).toFixed(1)}" height="${h2.toFixed(1)}" rx="3" fill="#9ADDB6"/>`; } });
    return `<svg viewBox="0 0 ${W} ${H}" preserveAspectRatio="none">${s}</svg>`;
  }
  const TOOLS = {
    fee(el) {
      el.innerHTML = `<h4>Fee calculator</h4><div class="tsub">Same investment, same return, two different fees.</div><div class="tin"><label>Starting amount<input type="number" data-k="p" value="10000"></label><label>Added each month<input type="number" data-k="m" value="300"></label><label>Years<input type="number" data-k="y" value="30"></label><label>Yearly return before fees (%)<input type="number" data-k="r" value="8" step="0.1"></label><label>Fund A fee (%)<input type="number" data-k="a" value="0.03" step="0.01"></label><label>Fund B fee (%)<input type="number" data-k="b" value="0.75" step="0.01"></label></div><div class="tout"></div><div class="tchart"></div>`;
      const run = () => {
        const v = {}; el.querySelectorAll('input').forEach(i => v[i.dataset.k] = +i.value || 0);
        const grow = fee => { let x = v.p; const out = []; for (let yr = 1; yr <= v.y; yr++) { for (let mo = 0; mo < 12; mo++) x = x * (1 + (v.r - fee) / 1200) + v.m; out.push(x); } return out; };
        const A = grow(v.a), B = grow(v.b), fa = A[A.length - 1] || v.p, fb = B[B.length - 1] || v.p;
        el.querySelector('.tout').innerHTML = `<div><small>Ending value, ${v.a}% fee</small><b>${fm(fa)}</b></div><div><small>Ending value, ${v.b}% fee</small><b>${fm(fb)}</b></div><div class="hl"><small>What the higher fee costs you</small><b>${fm(fa - fb)}</b></div>`;
        el.querySelector('.tchart').innerHTML = barSvg(A, B) + '<div style="font-size:12.5px;color:#56625B;margin-top:6px">Dark: lower fee. Light: higher fee. One bar per year.</div>';
      };
      el.addEventListener('input', run); run();
    },
    growth(el) {
      el.innerHTML = `<h4>Growth calculator</h4><div class="tsub">What steady monthly investing can turn into.</div><div class="tin"><label>Starting amount<input type="number" data-k="p" value="1000"></label><label>Invest each month<input type="number" data-k="m" value="500"></label><label>Years<input type="number" data-k="y" value="25"></label><label>Yearly return (%)<input type="number" data-k="r" value="8" step="0.1"></label></div><div class="tout"></div><div class="tchart"></div>`;
      const run = () => {
        const v = {}; el.querySelectorAll('input').forEach(i => v[i.dataset.k] = +i.value || 0);
        let x = v.p; const tot = [], put = [];
        for (let yr = 1; yr <= v.y; yr++) { for (let mo = 0; mo < 12; mo++) x = x * (1 + v.r / 1200) + v.m; tot.push(x); put.push(v.p + v.m * 12 * yr); }
        const end = tot[tot.length - 1] || v.p, inv = put[put.length - 1] || v.p;
        el.querySelector('.tout').innerHTML = `<div><small>You put in</small><b>${fm(inv)}</b></div><div><small>Growth on top</small><b>${fm(end - inv)}</b></div><div class="hl"><small>Value after ${v.y} years</small><b>${fm(end)}</b></div>`;
        el.querySelector('.tchart').innerHTML = barSvg(tot, put) + '<div style="font-size:12.5px;color:#56625B;margin-top:6px">Dark: total value. Light: what you contributed.</div>';
      };
      el.addEventListener('input', run); run();
    },
    async income(el) {
      el.innerHTML = `<h4>Dividend income calculator</h4><div class="tsub">Uses each ETF's live trailing 12-month yield.</div><div class="tin"><label>ETF ticker<input type="text" data-k="t" value="SCHD" style="text-transform:uppercase"></label><label>Amount invested<input type="number" data-k="a" value="50000"></label><label>Years reinvesting<input type="number" data-k="y" value="10"></label><label>Payout growth per year (%)<input type="number" data-k="g" value="5" step="0.5"></label></div><div class="tout"></div><div class="tchart"></div>`;
      let by = {};
      try { const d = await EE.load(); by = Object.fromEntries(d.etfs.map(e => [e.s, e])); } catch (e) {}
      const run = () => {
        const g = k => el.querySelector(`[data-k="${k}"]`).value;
        const t = g('t').trim().toUpperCase(), e = by[t], a = +g('a') || 0, yrs = Math.min(50, +g('y') || 0), gr = +g('g') || 0;
        if (!e || !e.y) { el.querySelector('.tout').innerHTML = `<div><small>${t ? t + ' not found or pays no dividend' : 'Type a ticker'}</small><b>—</b></div>`; el.querySelector('.tchart').innerHTML = ''; return; }
        const y0 = e.y / 100; let val = a, yld = y0; const inc = [];
        for (let i = 0; i < yrs; i++) { const d = val * yld; inc.push(d); val += d; yld *= (1 + gr / 100); }
        const now = a * y0;
        el.querySelector('.tout').innerHTML = `<div><small>${t} yield (TTM)</small><b>${e.y.toFixed(2)}%</b></div><div><small>Income per year today</small><b>${fm(now)}</b></div><div><small>Per month today</small><b>${fm(now / 12)}</b></div>${yrs ? `<div class="hl"><small>Yearly income after ${yrs} years reinvesting</small><b>${fm(inc[inc.length - 1] * (1 + gr / 100))}</b></div>` : ''}`;
        el.querySelector('.tchart').innerHTML = yrs ? barSvg(inc) + `<div style="font-size:12.5px;color:#56625B;margin-top:6px">Yearly income with payouts reinvested. <a href="/etf/${t.toLowerCase()}" style="color:#13804A;font-weight:700">See the ${t} page →</a></div>` : '';
      };
      el.addEventListener('input', run); run();
    }
  };
  document.querySelectorAll('.tool[data-tool]').forEach(el => { const f = TOOLS[el.dataset.tool]; if (f) f(el); });

  /* ---------- mobile menu ---------- */
  const mn = $('.mnav'), mbs = $$('.mbtn'), mb = mbs[0];
  if (mn && mb) {
    const set = o => { mn.classList.toggle('open', o); mbs.forEach(b => b.setAttribute('aria-expanded', o)); mn.setAttribute('aria-hidden', !o); document.body.style.overflow = o ? 'hidden' : ''; if (o) setTimeout(() => { const i = mn.querySelector('input'); if (i && matchMedia('(hover:hover)').matches) i.focus(); }, 250); };
    mbs.forEach(b => b.addEventListener('click', () => set(true)));
    mn.addEventListener('click', e => { if (e.target === mn || e.target.closest('.mclose')) set(false); });
    addEventListener('keydown', e => { if (e.key === 'Escape') set(false); });
  }


  /* ---------- level picker (beginner / intermediate / expert), shared by menu and homepage ---------- */
  (function () {
    const boxes = $$('[data-lvl]'); if (!boxes.length) return;
    let cur = 'beginner'; try { cur = localStorage.getItem('ee_lvl') || cur; } catch (e) {}
    const setL = (k, save) => {
      cur = k;
      boxes.forEach(b => { $$('.lvt button', b).forEach(x => x.setAttribute('aria-selected', x.dataset.l === k)); $$('.lvp', b).forEach(p => p.hidden = p.dataset.p !== k); });
      if (save) { try { localStorage.setItem('ee_lvl', k); } catch (e) {} if (window.gtag) gtag('event', 'level_pick', { level: k }); }
    };
    boxes.forEach(b => b.addEventListener('click', e => { const t = e.target.closest('.lvt button'); if (t) setL(t.dataset.l, true); }));
    setL(cur, false);
  })();

  /* ---------- left sidebar: highlight the current page and open its group ---------- */
  (function () {
    const NV = window.EE_NAV || {}; $$('.sbar .sg[data-sg]').forEach(d => { const x = NV[d.dataset.sg]; if (!x) return; d.querySelector('.ss').innerHTML = x[0].map(([h, t]) => `<a href="${h}">${t}</a>`).join('') + (x[1] ? `<a class="sall" href="${x[1][0]}">${x[1][1]} →</a>` : ''); });
    const src = $('.sbar .sbn'), slot = $('[data-sbclone]'); if (src && slot) slot.replaceWith(src.cloneNode(true));
    const here = location.pathname.replace(/\/$/, '') || '/';
    $$('.sbn').forEach(nv => {
      let best = null, bl = 0;
      $$('a', nv).forEach(a => { const h = (a.getAttribute('href') || '').split('#')[0].replace(/\/$/, '') || '/'; if ((here === h || (h !== '/' && here.startsWith(h + '/'))) && h.length > bl) { best = a; bl = h.length; } });
      if (best) { best.classList.add('on'); const d = best.closest('details'); if (d) d.open = true; }
    });
    const tb = $('.tbar'); if (tb) { const f = () => tb.classList.toggle('sc', scrollY > 8); f(); addEventListener('scroll', f, { passive: true }); }
  })();


  $$('.sg>summary .sgl').forEach(a => a.addEventListener('click', e => { e.stopPropagation(); }));
  $$('.sg>summary').forEach(sm => sm.addEventListener('click', e => { if (e.target.closest('.sgl')) return; }));

  /* ---------- reveal on scroll ---------- */
  if ('IntersectionObserver' in window && !matchMedia('(prefers-reduced-motion: reduce)').matches) {
    const io = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); } }), { threshold: 0.12 });
    $$('.rv').forEach(el => { el.classList.add('rv0'); io.observe(el); });
  }
  /* ---------- homepage leaderboard tabs ---------- */
  $$('[data-tabs]').forEach(b => b.addEventListener('click', e => { const t = e.target.closest('.lbt button'); if (!t) return; $$('.lbt button', b).forEach(x => x.setAttribute('aria-selected', x === t)); $$('.lbp', b).forEach(p => p.hidden = p.dataset.p !== t.dataset.t); }));
  /* ---------- watchlist (saved in this browser) ---------- */
  const WK = 'ee_watch';
  const wlGet = () => { try { return JSON.parse(localStorage.getItem(WK) || '[]'); } catch (e) { return []; } };
  const wlSet = a => { try { localStorage.setItem(WK, JSON.stringify(a)); } catch (e) {} wlBadge(); };
  const wlBadge = () => { const n = wlGet().length; document.querySelectorAll('[data-wlc]').forEach(el => { el.textContent = n; el.classList.toggle('on', n > 0); }); };
  wlBadge();
  document.querySelectorAll('[data-star]').forEach(b => {
    const t = b.dataset.star, paint = () => { const on = wlGet().includes(t); b.classList.toggle('on', on); b.setAttribute('aria-pressed', on); const sp = b.querySelector('span'); if (sp) sp.textContent = on ? 'Watching' : 'Watch'; };
    paint();
    b.addEventListener('click', e => { e.preventDefault(); e.stopPropagation(); const a = wlGet(); const i = a.indexOf(t); i < 0 ? a.unshift(t) : a.splice(i, 1); wlSet(a.slice(0, 200)); paint(); });
  });
  const wl = $('#wl');
  if (wl) (async () => {
    const list = wlGet();
    if (!list.length) { wl.innerHTML = '<div style="padding:40px 20px;text-align:center"><b style="font-size:20px">Your watchlist is empty</b><p style="color:#56625B;margin:8px 0 18px">Open any ETF and tap <b>Watch</b> to track it here.</p><a class="k" href="/etfs">Browse ETFs</a></div>'; return; }
    const d = await load(); const by = Object.fromEntries(d.etfs.map(e => [e.s, e]));
    const rows = list.map(t => by[t]).filter(Boolean);
    const gc = g => !g ? '' : g[0] === 'A' ? 'ga' : g[0] === 'B' ? 'gb' : g[0] === 'C' ? 'gc' : g[0] === 'D' ? 'gd' : 'gf';
    const up = rows.filter(e => (e.chg || 0) > 0).length;
    wl.innerHTML = `<div class="tbar" style="padding:8px 4px 14px"><b>${rows.length} ETF${rows.length === 1 ? '' : 's'} · ${up} up today</b><a class="b2" href="/compare?t=${rows.slice(0, 10).map(e => e.s).join(',')}">Compare them</a></div><div class="tbw"><table class="t"><thead><tr><th style="text-align:left">ETF</th><th>Grade</th><th>Price</th><th>Today</th><th>1-Year</th><th>Yield</th><th class="hm">Trend</th><th></th></tr></thead><tbody>${rows.map(e => `<tr onclick="location.href='/etf/${e.s.toLowerCase()}'" style="cursor:pointer"><td style="text-align:left"><div class="tk"><span class="lg" style="--ic:${e.ic || '#13804A'}">${e.s}</span><div><b>${e.s}</b><small>${e.n}</small></div></div></td><td>${e.g ? `<span class="hgr ${gc(e.g)}" style="margin:0;height:28px;min-width:38px;font-size:14px">${e.g}</span>` : '—'}</td><td>${e.p ? '$' + e.p.toFixed(2) : '—'}</td><td class="${cls(e.chg)}">${pct(e.chg, 2)}</td><td class="${cls(e.r1)}">${pct(e.r1)}</td><td>${e.y ? e.y.toFixed(2) + '%' : '—'}</td><td class="hm" style="width:110px">${EE.spark(e.sp, 110, 30, (e.r1 || 0) >= 0 ? '#13804A' : '#D9381E')}</td><td><button class="wls on" data-rm="${e.s}" aria-label="Remove ${e.s}"><svg viewBox="0 0 24 24" width="16" height="16" stroke="currentColor" stroke-width="2" stroke-linejoin="round"><path d="M12 3.5l2.6 5.3 5.9.9-4.3 4.1 1 5.8L12 16.9l-5.2 2.7 1-5.8L3.5 9.7l5.9-.9z"/></svg></button></td></tr>`).join('')}</tbody></table></div>`;
    wl.querySelectorAll('[data-rm]').forEach(b => b.addEventListener('click', e => { e.stopPropagation(); wlSet(wlGet().filter(x => x !== b.dataset.rm)); b.closest('tr').remove(); }));
  })();

  /* ---------- reveal on scroll + count-up ---------- */
  if ('IntersectionObserver' in window && !matchMedia('(prefers-reduced-motion: reduce)').matches) {
    const els = document.querySelectorAll('.sec,.feats .ft,.stats>div,.beg,.lrg a,.tiles>*');
    els.forEach(el => el.classList.add('rv'));
    const io = new IntersectionObserver(es => es.forEach(en => { if (!en.isIntersecting) return; en.target.classList.add('in'); io.unobserve(en.target);
      const b = en.target.matches('.stats>div') && en.target.querySelector('b');
      if (b && /^[\d,]+\+?$/.test(b.textContent.trim())) { const end = +b.textContent.replace(/\D/g, ''), suf = b.textContent.trim().endsWith('+') ? '+' : ''; const t0 = performance.now(); const step = t => { const k = Math.min(1, (t - t0) / 900), v = Math.round(end * (1 - Math.pow(1 - k, 3))); b.textContent = v.toLocaleString() + suf; if (k < 1) requestAnimationFrame(step); }; requestAnimationFrame(step); }
    }), { rootMargin: '0px 0px -8% 0px' });
    els.forEach(el => io.observe(el));
  }

  /* ---------- sortable tables ---------- */
  document.querySelectorAll('table[data-sort]').forEach(t => t.querySelectorAll('th').forEach((th, i) => th.addEventListener('click', () => {
    const tb = t.tBodies[0], rows = [...tb.rows], dir = th.dataset.d = th.dataset.d === 'a' ? 'd' : 'a';
    const val = r => { const c = r.cells[i]; return c.dataset.v != null ? +c.dataset.v : c.textContent.trim().toLowerCase(); };
    rows.sort((a, b) => { const x = val(a), y = val(b); return (x > y ? 1 : x < y ? -1 : 0) * (dir === 'a' ? 1 : -1); });
    rows.forEach(r => tb.appendChild(r));
  })));

  /* ---------- globe ---------- */
  const g = document.getElementById('globe');
  if (g && window.Globe) Globe(g, { color: '#0F1A14', color2: '#13804A' });


  /* ---------- make tables fit on phones: compact first, stack into cards if still too wide ---------- */
  function fitTables() {
    document.querySelectorAll('.tbw table, table.t2').forEach(t => {
      const w = t.closest('.tbw') || t.parentElement;
      if (t.classList.contains('stk')) { const c0 = t.tBodies[0] && t.tBodies[0].rows[0] && t.tBodies[0].rows[0].cells[0]; if (c0 && c0.dataset.l !== undefined && t.dataset.fw == w.clientWidth) return; t.classList.remove('stk'); }
      t.classList.remove('cpt', 'cpt2'); t.dataset.fw = w.clientWidth;
      if (t.scrollWidth <= w.clientWidth + 2) return;
      t.classList.add('cpt');
      if (t.scrollWidth <= w.clientWidth + 2) return;
      if (innerWidth > 700) { t.classList.add('cpt2'); if (t.scrollWidth <= w.clientWidth + 2) return; t.classList.remove('cpt2'); }
      t.classList.remove('cpt');
      const hs = t.tHead ? [...t.tHead.rows[t.tHead.rows.length - 1].cells].map(c => c.textContent.trim()) : [];
      [...t.tBodies].forEach(b => [...b.rows].forEach(r => {
        let lead = [...r.cells].find(c => c.querySelector('.tk,a[href^="/etf/"]')) || r.cells[0];
        if (lead && /^#?$/.test((hs[[...r.cells].indexOf(lead)] || '').trim()) && r.cells[1] && lead === r.cells[0] && !lead.querySelector('a')) lead = r.cells[1];
        [...r.cells].forEach((c, i) => { c.dataset.l = hs[i] || ''; c.classList.toggle('l0', c === lead); });
        const c0 = r.cells[0];
        if (c0 && c0 !== lead && /^#?$/.test((hs[0] || '').trim()) && /^\d+$/.test(c0.textContent.trim())) { c0.classList.add('ln'); lead.dataset.rk = c0.textContent.trim(); }
      }));
      t.classList.add('stk');
    });
  }
  let fitQ = 0; const fitSoon = () => { if (!fitQ) fitQ = requestAnimationFrame(() => { fitQ = 0; fitTables(); }); };
  fitTables(); addEventListener('resize', fitSoon); addEventListener('load', fitSoon);
  new MutationObserver(ms => { if (ms.some(m => m.target.closest && !m.target.closest('.mnav,.tape,[data-search-results]'))) fitSoon(); }).observe(document.body, { childList: true, subtree: true });
  /* ---------- Value chart hover + forecast calculator ---------- */
  $$('[data-vc]').forEach(box => {
    const d = JSON.parse(box.dataset.vc); const svg = box.querySelector('svg'); const tip = box.querySelector('.vtip'); const ln = box.querySelector('.vln');
    const W = 800, n = d.t.length;
    function at(x) { const r = svg.getBoundingClientRect(); const i = Math.max(0, Math.min(n - 1, Math.round((x - r.left) / r.width * (n - 1)))); return i; }
    function show(ev) {
      const x = ev.touches ? ev.touches[0].clientX : ev.clientX; const i = at(x); const r = svg.getBoundingClientRect();
      const px = i / (n - 1) * r.width; ln.style.left = px + 'px'; ln.style.display = 'block';
      const dt = new Date(d.t[i] * 1000).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric', timeZone: 'UTC' });
      const gap = (d.p[i] / d.f[i] - 1) * 100;
      tip.innerHTML = `<b>${dt}</b><span><i style="background:#0F1A14"></i>Price $${d.p[i].toFixed(2)}</span><span><i style="background:#13804A"></i>Fair value $${d.f[i].toFixed(2)}</span><em class="${gap >= 0 ? 'dn' : 'up'}">${Math.abs(gap).toFixed(1)}% ${gap >= 0 ? 'above' : 'below'} fair value</em>`;
      tip.style.display = 'block'; tip.style.left = Math.min(Math.max(px - 90, 0), r.width - 190) + 'px';
    }
    svg.style.touchAction = 'none'; box.style.touchAction = 'none'; svg.addEventListener('mousemove', show); svg.addEventListener('touchmove', e => { e.preventDefault(); show(e); }, { passive: false }); svg.addEventListener('touchstart', show, { passive: true });
    svg.addEventListener('mouseleave', () => { tip.style.display = 'none'; ln.style.display = 'none'; });
  });
  const vfc = $('#vfc');
  if (vfc) {
    const D = JSON.parse(vfc.dataset.f); const g = $('#vfg'), yrs = $('#vfy'), rv = $('#vfr'), amt = $('#vfa');
    function calc() {
      const G = +g.value / 100, Y = +yrs.value, A = +amt.value || 10000;
      $('#vfgv').textContent = (+g.value).toFixed(1) + '% / yr'; $('#vfyv').textContent = Y + (Y === 1 ? ' year' : ' years');
      // value grows at G; optionally the price drifts back to the fair value line over the period
      const rev = rv.checked ? D.fv / D.p : 1;
      const end = A * Math.pow(1 + G, Y) * rev;
      const ann = (Math.pow(end / A, 1 / Y) - 1) * 100;
      $('#vfo').innerHTML = `<div><small>Estimated value</small><b>$${Math.round(end).toLocaleString()}</b></div><div><small>Implied return / yr</small><b class="${ann >= 0 ? 'up' : 'dn'}">${ann >= 0 ? '+' : ''}${ann.toFixed(1)}%</b></div><div><small>Gain</small><b class="${end >= A ? 'up' : 'dn'}">${end >= A ? '+' : '-'}$${Math.abs(Math.round(end - A)).toLocaleString()}</b></div>`;
      const pts = []; for (let i = 0; i <= Y * 4; i++) { const t = i / 4; pts.push(A * Math.pow(1 + G, t) * Math.pow(rev, t / Y)); }
      const mx = Math.max(...pts, A) * 1.05, mn = Math.min(...pts, A) * 0.95;
      const path = pts.map((v, i) => `${i ? 'L' : 'M'}${(i / (pts.length - 1) * 600).toFixed(1)},${(180 - (v - mn) / (mx - mn) * 170).toFixed(1)}`).join('');
      $('#vfc svg').innerHTML = `<line x1="0" x2="600" y1="${(180 - (A - mn) / (mx - mn) * 170).toFixed(1)}" y2="${(180 - (A - mn) / (mx - mn) * 170).toFixed(1)}" stroke="#DDE5E0" stroke-dasharray="4 4"/><path d="${path}" fill="none" stroke="#13804A" stroke-width="2.5" stroke-linecap="round"/>`;
    }
    [g, yrs, rv, amt].forEach(x => x.addEventListener('input', calc)); calc();
    $$('[data-g]').forEach(b => b.addEventListener('click', () => { g.value = b.dataset.g; calc(); }));
  }

  /* ---------- conversion tracking (GA4) ---------- */
  document.addEventListener('click', ev => {
    if (!window.gtag) return;
    const a = ev.target.closest('a,button'); if (!a) return;
    const h = a.getAttribute('href') || '';
    if (a.classList.contains('pro') || /topdividendetfspro\.com/.test(h)) gtag('event', 'pro_click', { placement: a.classList.contains('pro-h') ? 'banner' : a.classList.contains('pro-s') ? 'sidebar' : 'link', page: location.pathname });
    else if (/sec\.gov/.test(h)) gtag('event', 'sec_filing_click', { page: location.pathname });
    else if (a.dataset.star) gtag('event', 'watchlist_star', { ticker: a.dataset.star });
    else if (a.dataset.p) gtag('event', 'screener_preset', { preset: a.textContent.trim() });
    else if (a.id === 'scsv') gtag('event', 'screener_export');
    else if (a.id === 'sshare') gtag('event', 'screener_share');
    else if (/^\/value\//.test(h)) gtag('event', 'value_tool_open', { ticker: h.split('/')[2] });
    else if (/^\/advertise/.test(h)) gtag('event', 'advertise_click', { page: location.pathname });
  });
})();

