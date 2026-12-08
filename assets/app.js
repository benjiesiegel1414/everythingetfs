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
  $$('[data-search]').forEach(inp => {
    const box = document.createElement('div'); box.className = 'ac'; inp.parentElement.appendChild(box);
    let items = [], idx = -1;
    inp.addEventListener('focus', load);
    inp.addEventListener('input', async () => {
      const d = await load(); items = rank(d.etfs, inp.value); idx = -1;
      box.innerHTML = items.map(e => `<a href="/etf/${e.s.toLowerCase()}"><b>${e.s}</b><span>${e.n}</span></a>`).join('');
      box.style.display = items.length ? 'block' : 'none';
    });
    inp.addEventListener('keydown', ev => {
      const as = $$('a', box);
      if (ev.key === 'ArrowDown') { idx = Math.min(idx + 1, as.length - 1); ev.preventDefault(); }
      else if (ev.key === 'ArrowUp') { idx = Math.max(idx - 1, 0); ev.preventDefault(); }
      else if (ev.key === 'Enter') { ev.preventDefault(); const t = as[idx] || as[0]; if (t) location.href = t.href; else if (inp.value.trim()) location.href = '/etfs?q=' + encodeURIComponent(inp.value.trim()); return; }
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
    const keyf = { pop: e => e.pop || 0, s: e => e.s, p: e => e.p || 0, chg: e => e.chg ?? -999, r1: e => e.r1 ?? -999, y: e => e.y ?? -1, ft: e => e.ft || 0 };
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
      $('#dbody').innerHTML = a.slice(st.page * PER, st.page * PER + PER).map(e => `<tr onclick="location.href='/etf/${e.s.toLowerCase()}'" style="cursor:pointer"><td><div class="tk"><span class="lg">${e.s}</span><div><b><a href="/etf/${e.s.toLowerCase()}">${e.s}</a></b><small>${e.n}</small></div></div></td><td class="hm" style="text-align:left;color:#56625B;font-size:13px">${e.cn || ''}</td><td>${e.g ? `<span class="gr ${gcls(e.g)}">${e.g}</span>` : '<span style="color:#c4ccc7">—</span>'}</td><td>${e.p ? '$' + e.p.toFixed(2) : '—'}</td><td class="hm ${cls(e.chg)}">${pct(e.chg, 2)}</td><td class="${cls(e.r1)}">${pct(e.r1)}</td><td>${e.y ? e.y.toFixed(2) + '%' : '—'}</td><td class="hm" style="width:110px">${EE.spark(e.sp, 110, 30, (e.r1 || 0) >= 0 ? '#13804A' : '#D9381E')}</td></tr>`).join('') || '<tr><td colspan="8" style="text-align:center;padding:40px;color:#8A948E">No ETFs match those filters.</td></tr>';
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

  /* ---------- compare ---------- */
  const cmp = $('#cmp');
  if (cmp) {
    const ins = $$('.cmp-in input');
    const qs = new URLSearchParams(location.search);
    const init = (qs.get('t') || 'SCHD,VIG,JEPI').toUpperCase().split(',').slice(0, 4);
    ins.forEach((x, i) => x.value = init[i] || '');
    async function render() {
      const d = await load(); const by = Object.fromEntries(d.etfs.map(e => [e.s, e]));
      const sel = ins.map(x => x.value.trim().toUpperCase()).filter(t => by[t]);
      history.replaceState(null, '', '?t=' + sel.join(','));
      const rowsDef = [['Price', e => e.p ? '$' + e.p.toFixed(2) : '—'], ['Today', e => `<span class="${cls(e.chg)}">${pct(e.chg, 2)}</span>`], ['1-year price return', e => `<span class="${cls(e.r1)}">${pct(e.r1)}</span>`], ['3-year (per year)', e => `<span class="${cls(e.r3)}">${pct(e.r3)}</span>`], ['5-year (per year)', e => `<span class="${cls(e.r5)}">${pct(e.r5)}</span>`], ['Dividend yield (TTM)', e => e.y ? e.y.toFixed(2) + '%' : '—'], ['Pays', e => e.f || '—'], ['Grade', e => e.g || '—'], ['Category', e => e.cn || '—'], ['Issuer', e => e.i || '—'], ['1-year trend', e => EE.spark(e.sp, 160, 40, (e.r1 || 0) >= 0 ? '#13804A' : '#D9381E')]];
      cmp.innerHTML = sel.length ? `<table class="t"><thead><tr><th style="text-align:left">Metric</th>${sel.map(t => `<th><a href="/etf/${t.toLowerCase()}" style="font-size:16px;color:#0F1A14">${t}</a><div style="font-weight:500;font-size:11.5px;max-width:180px;white-space:normal;margin-left:auto">${by[t].n}</div></th>`).join('')}</tr></thead><tbody>${rowsDef.map(r => `<tr><td>${r[0]}</td>${sel.map(t => `<td>${r[1](by[t])}</td>`).join('')}</tr>`).join('')}</tbody></table>` : '<p style="padding:30px;text-align:center;color:#8A948E">Type up to four tickers above to compare them.</p>';
    }
    ins.forEach(x => x.addEventListener('change', render));
    const go = $('#cmpgo'); if (go) go.onclick = render;
    render();
  }

  /* ---------- globe ---------- */
  const g = document.getElementById('globe');
  if (g && window.Globe) Globe(g, { mode: 'glyphs', color: '#0F1A14', color2: '#13804A', tilt: -.3, font: '"Plus Jakarta Sans",sans-serif', weight: 800, speed: .0025 });
})();
