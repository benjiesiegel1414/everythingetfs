// Upcoming ETFs: filter, sort and page the filing cards
(function () {
  const g = document.getElementById('upg'); if (!g) return;
  const cards = [...g.children]; const $ = id => document.getElementById(id);
  const q = $('uq'), st = $('ust'), k = $('uk'), is = $('ui'), so = $('uso');
  let shown = 60;
  const qs = new URLSearchParams(location.search);
  if (qs.get('q')) q.value = qs.get('q'); if (qs.get('status')) st.value = qs.get('status'); if (qs.get('type')) k.value = qs.get('type'); if (qs.get('issuer')) is.value = qs.get('issuer'); if (qs.get('sort')) so.value = qs.get('sort');
  function run(reset) {
    if (reset) shown = 60;
    const t = q.value.trim().toLowerCase();
    let a = cards.filter(c => (!t || c.dataset.n.includes(t)) && (!st.value || c.dataset.st === st.value) && (!k.value || c.dataset.k === k.value) && (!is.value || c.dataset.i === is.value));
    if (so.value === 'e') a.sort((x, y) => { const xs = x.dataset.st === 'launched' || x.dataset.st === 'stalled', ys = y.dataset.st === 'launched' || y.dataset.st === 'stalled'; if (xs !== ys) return xs ? 1 : -1; const today = new Date().toISOString().slice(0, 10); const xe = x.dataset.e < today ? 'z' + x.dataset.e : x.dataset.e, ye = y.dataset.e < today ? 'z' + y.dataset.e : y.dataset.e; return xe.localeCompare(ye); });
    else a.sort((x, y) => y.dataset.f.localeCompare(x.dataset.f));
    cards.forEach(c => c.style.display = 'none');
    a.forEach((c, i) => { g.appendChild(c); c.style.display = i < shown ? '' : 'none'; });
    $('ucount').textContent = a.length.toLocaleString() + ' filing' + (a.length === 1 ? '' : 's');
    $('upp').innerHTML = a.length > shown ? `<button class="b2" type="button" id="umore">Show more (${(a.length - shown).toLocaleString()} left)</button>` : '';
    const u = new URLSearchParams(); if (t) u.set('q', t); if (st.value) u.set('status', st.value); if (k.value) u.set('type', k.value); if (is.value) u.set('issuer', is.value); if (so.value !== 'f') u.set('sort', so.value);
    history.replaceState(null, '', location.pathname + (u.toString() ? '?' + u : ''));
  }
  [st, k, is, so].forEach(x => x.addEventListener('change', () => run(true)));
  let tt; q.addEventListener('input', () => { clearTimeout(tt); tt = setTimeout(() => run(true), 200); });
  document.addEventListener('click', e => { if (e.target.id === 'umore') { shown += 60; run(); } });
  run(true);
})();
