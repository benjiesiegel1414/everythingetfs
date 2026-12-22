/* EverythingETFs hero globe: a shaded 3D sphere with ticker symbols spread
   evenly over its surface (Fibonacci lattice), rotating slowly. Front-facing
   tickers grow and sharpen, ones turning away shrink and fade. */
function Globe(canvas, opt) {
  const o = Object.assign({ color: '#0F1A14', color2: '#13804A', speed: 0.0016, tilt: -0.32, font: '"Plus Jakarta Sans",sans-serif', count: 190 }, opt);
  const ctx = canvas.getContext('2d');
  const reduce = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
  let W, H, R, cx, cy, rot = 0.6, dpr = 1, raf = 0, visible = true;
  let mouse = null, tilt = o.tilt, vRot = 0, vTilt = 0, drag = null, hover = null, moved = 0, nextTk = 0;

  const TK = ('SCHD VOO QQQ JEPI JEPQ SPYI QQQI GPIX DIVO VIG SCHG IBIT ARKK SMH XLE VNQ GLD TLT IWM VTI AGG BND DGRO VYM HDV NOBL SPHD XYLD ' +
    'QYLD RYLD MSTY ULTY YMAX CONY NVDY SPY IVV VUG VTV VXUS EFA EEM SGOV BIL JPST VGT XLK XLF XLV XLY XLP XLU XLI SOXX SOXL TQQQ ' +
    'SPLG SCHX SCHB SCHA SCHF VEA VWO IEFA IEMG COWZ DIA MDY IJH IJR RSP QUAL MTUM USMV VIGI VYMI FDVV DGRW KNG SDY CGDV GPIQ ' +
    'FBTC ETHA BITO GDX SLV USO IAU LQD HYG JNK TIP SHY IEF BNDX MUB PFF JAAA FEPI TSLY AMZY HAKY BDJ OVL KLIP TSPY').split(' ');
  if (canvas.dataset.tk) { const extra = canvas.dataset.tk.split(' ').filter(Boolean); for (const t of extra) if (!TK.includes(t)) TK.push(t); }
  const pts = [];
  const n = o.count, golden = Math.PI * (3 - Math.sqrt(5));
  for (let i = 0; i < n; i++) {
    const y = 1 - (i + 0.5) / n * 2, r = Math.sqrt(1 - y * y), th = i * golden;
    pts.push({ x: Math.cos(th) * r, y, z: Math.sin(th) * r, t: TK[i % TK.length], hot: i % 7 === 0, back: false });
  }
  nextTk = n % TK.length;

  function size() {
    const b = canvas.getBoundingClientRect();
    dpr = Math.min(window.devicePixelRatio || 1, 2);
    W = b.width; H = b.height;
    canvas.width = Math.round(W * dpr); canvas.height = Math.round(H * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    R = Math.min(W, H) * 0.42; cx = W / 2; cy = H * 0.47;
  }
  size();
  addEventListener('resize', () => { size(); if (reduce) draw(); });

  let ct = Math.cos(tilt), st = Math.sin(tilt);
  function proj(p) {
    const cr = Math.cos(rot), sr = Math.sin(rot);
    const x = p.x * cr + p.z * sr, z0 = -p.x * sr + p.z * cr;
    const y = p.y * ct - z0 * st, z = p.y * st + z0 * ct;
    return [cx + x * R, cy - y * R, z];
  }

  function sphere() {
    // contact shadow
    const sh = ctx.createRadialGradient(cx, cy + R * 1.08, 0, cx, cy + R * 1.08, R * 0.9);
    sh.addColorStop(0, 'rgba(15,60,35,.22)'); sh.addColorStop(1, 'rgba(15,60,35,0)');
    ctx.save(); ctx.translate(0, 0); ctx.scale(1, 0.22); ctx.fillStyle = sh;
    ctx.beginPath(); ctx.arc(cx, (cy + R * 1.08) / 0.22, R * 0.95, 0, 6.29); ctx.fill(); ctx.restore();
    // body
    const g = ctx.createRadialGradient(cx - R * 0.38, cy - R * 0.42, R * 0.05, cx, cy, R * 1.02);
    g.addColorStop(0, '#FFFFFF'); g.addColorStop(0.45, '#F1FBF5'); g.addColorStop(0.8, '#CDEFDB'); g.addColorStop(1, '#9ADDB6');
    ctx.fillStyle = g; ctx.beginPath(); ctx.arc(cx, cy, R, 0, 6.29); ctx.fill();
    // faint graticule (front only)
    ctx.lineWidth = 1; ctx.strokeStyle = 'rgba(19,128,74,.13)';
    const seg = (lat, lon) => { const cl = Math.cos(lat); return proj({ x: cl * Math.sin(lon), y: Math.sin(lat), z: cl * Math.cos(lon) }); };
    const path = list => { let pen = false; ctx.beginPath(); for (const q of list) { if (q[2] > 0) { pen ? ctx.lineTo(q[0], q[1]) : ctx.moveTo(q[0], q[1]); pen = true; } else pen = false; } ctx.stroke(); };
    for (let la = -60; la <= 60; la += 30) { const a = []; for (let lo = 0; lo <= 360; lo += 4) a.push(seg(la * Math.PI / 180, lo * Math.PI / 180)); path(a); }
    for (let lo = 0; lo < 360; lo += 30) { const a = []; for (let la = -90; la <= 90; la += 4) a.push(seg(la * Math.PI / 180, lo * Math.PI / 180)); path(a); }
    // rim
    const rim = ctx.createLinearGradient(cx - R, cy - R, cx + R, cy + R);
    rim.addColorStop(0, 'rgba(255,255,255,.9)'); rim.addColorStop(1, 'rgba(19,128,74,.55)');
    ctx.strokeStyle = rim; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.arc(cx, cy, R, 0, 6.29); ctx.stroke();
  }

  function draw() {
    ctx.clearRect(0, 0, W, H);
    sphere();
    ct = Math.cos(tilt); st = Math.sin(tilt);
    const all = pts.map(p => { const q = proj(p); return [q[0], q[1], q[2], p]; });
    // tickers that rotate out of sight come back as different funds
    for (const q of all) { const p = q[3]; if (q[2] < -0.55) { if (!p.back) { p.back = true; p.t = TK[nextTk++ % TK.length]; } } else if (q[2] > 0) p.back = false; }
    const P = all.filter(q => q[2] > -0.05).sort((a, b) => a[2] - b[2]);
    G.front = P;
    if (mouse && !drag) hover = pick(mouse[0], mouse[1]);
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    const base = Math.max(9, R * 0.062);
    for (const [x, y, z, p] of P) {
      const k = Math.max(0, z);                  // 0 at the edge, 1 facing us
      const fs = base * (0.5 + 0.6 * k);
      ctx.globalAlpha = Math.min(1, 0.12 + k * 1.05);
      ctx.font = `800 ${fs.toFixed(1)}px ${o.font}`;
      // squash glyphs toward the limb so the surface reads as curved
      const dx = x - cx, dy = y - cy, d = Math.hypot(dx, dy) || 1;
      const squash = 0.45 + 0.55 * k;
      ctx.save(); ctx.translate(x, y); ctx.rotate(Math.atan2(dy, dx)); ctx.scale(squash, 1); ctx.rotate(-Math.atan2(dy, dx));
      ctx.fillStyle = p.hot && k > 0.35 ? o.color2 : o.color;
      ctx.fillText(p.t, 0, 0); ctx.restore();
    }
    ctx.globalAlpha = 1;
    if (hover && hover[2] > 0.15) {
      const [x, y, , p] = hover, fs = Math.max(13, R * 0.085);
      ctx.font = `800 ${fs.toFixed(1)}px ${o.font}`;
      const w = ctx.measureText(p.t).width + fs * 1.3, h = fs * 1.9;
      ctx.fillStyle = '#0F1A14'; ctx.shadowColor = 'rgba(0,0,0,.25)'; ctx.shadowBlur = 16; ctx.shadowOffsetY = 6;
      ctx.beginPath(); ctx.roundRect ? ctx.roundRect(x - w / 2, y - h / 2, w, h, h / 2) : ctx.rect(x - w / 2, y - h / 2, w, h); ctx.fill();
      ctx.shadowColor = 'transparent'; ctx.fillStyle = '#fff'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText(p.t, x, y + 1);
    }
    // glossy highlight on top
    const hl = ctx.createRadialGradient(cx - R * 0.42, cy - R * 0.48, 0, cx - R * 0.42, cy - R * 0.48, R * 0.55);
    hl.addColorStop(0, 'rgba(255,255,255,.55)'); hl.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.fillStyle = hl; ctx.beginPath(); ctx.arc(cx, cy, R, 0, 6.29); ctx.fill();
  }

  const G = { front: [] };
  function pick(mx, my) {
    let best = null, bd = 1e9;
    for (const q of G.front) { if (q[2] < 0.2) continue; const d = Math.hypot(q[0] - mx, q[1] - my); if (d < bd) { bd = d; best = q; } }
    return bd < Math.max(18, R * 0.09) ? best : null;
  }
  const pos = e => { const b = canvas.getBoundingClientRect(); return [e.clientX - b.left, e.clientY - b.top]; };
  canvas.style.cursor = 'grab';
  // Touch screens: the page scrolls normally over the globe until it is tapped. A tap "arms" it,
  // then dragging spins it and tapping a ticker opens that fund. It lets go again after a few
  // idle seconds, on a tap elsewhere, or when it scrolls out of view.
  const touchUI = !!(window.matchMedia && matchMedia('(hover: none)').matches);
  const wrap = canvas.parentElement, hint = wrap && wrap.querySelector('.ghint'), hintHTML = hint ? hint.innerHTML : '';
  let armed = !touchUI, idleT = 0, tap = null;
  function setArmed(v) {
    armed = v; canvas.style.touchAction = v ? 'none' : 'pan-y';
    if (!touchUI) return;
    if (wrap) wrap.classList.toggle('armed', v);
    if (hint) hint.innerHTML = v ? hintHTML : 'Tap the globe to spin it';
    clearTimeout(idleT); if (v) idleT = setTimeout(() => { if (!drag) setArmed(false); else setArmed(true); }, 7000);
  }
  setArmed(armed);
  if (touchUI) document.addEventListener('pointerdown', e => { if (armed && e.target !== canvas) setArmed(false); });
  canvas.addEventListener('touchmove', e => { if (drag) e.preventDefault(); }, { passive: false });
  canvas.addEventListener('pointerdown', e => {
    const [x, y] = pos(e); if (Math.hypot(x - cx, y - cy) > R * 1.08) return;
    if (!armed) { tap = { x, y }; return; }
    if (touchUI) clearTimeout(idleT);
    drag = { x, y, t: performance.now() }; moved = 0; vRot = vTilt = 0;
    canvas.setPointerCapture(e.pointerId); canvas.style.cursor = 'grabbing';
  });
  canvas.addEventListener('pointermove', e => {
    const [x, y] = pos(e);
    if (drag) {
      const dx = x - drag.x, dy = y - drag.y, now = performance.now(), dt = Math.max(8, now - drag.t);
      moved += Math.abs(dx) + Math.abs(dy);
      const kr = 1.6 / R;
      rot += dx * kr; tilt = Math.max(-1.25, Math.min(1.25, tilt + dy * kr));
      vRot = dx * kr * (16 / dt); vTilt = dy * kr * (16 / dt);
      drag.x = x; drag.y = y; drag.t = now; hover = null;
    } else {
      mouse = [x, y]; hover = pick(x, y);
      canvas.style.cursor = hover ? 'pointer' : (Math.hypot(x - cx, y - cy) < R ? 'grab' : 'default');
    }
  });
  const end = e => {
    if (!armed) { if (tap) { const [x, y] = pos(e); if (Math.hypot(x - tap.x, y - tap.y) < 10) setArmed(true); tap = null; } return; }
    if (!drag) return;
    const [x, y] = pos(e); drag = null; canvas.style.cursor = 'grab';
    if (touchUI) setArmed(true);
    if (moved < 6) { const h = pick(x, y); if (h) location.href = '/etf/' + h[3].t.toLowerCase(); }
  };
  canvas.addEventListener('pointerup', end); canvas.addEventListener('pointercancel', () => { drag = null; tap = null; });
  canvas.addEventListener('pointerleave', () => { mouse = null; if (!drag) hover = null; });

  function loop() {
    if (visible) {
      if (!drag) {
        rot += (hover ? o.speed * 0.15 : o.speed) + vRot; tilt = Math.max(-1.25, Math.min(1.25, tilt + vTilt));
        vRot *= 0.95; vTilt *= 0.92;
        if (!hover && Math.abs(vTilt) < 0.0005) tilt += (o.tilt - tilt) * 0.01; // ease back upright
      }
      draw();
    }
    raf = requestAnimationFrame(loop);
  }
  if ('IntersectionObserver' in window) new IntersectionObserver(e => { visible = e[0].isIntersecting; if (!visible && touchUI && armed) setArmed(false); }).observe(canvas);
  if (reduce) { draw(); canvas.addEventListener('pointermove', () => requestAnimationFrame(draw)); } else loop();
}
