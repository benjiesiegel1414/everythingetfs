/* Rotating line/dot/glyph globe on canvas. mode: 'lines' | 'dots' | 'glyphs' */
function Globe(canvas, opt) {
  const o = Object.assign({ mode: 'lines', color: '#1F5C46', color2: null, speed: 0.0022, tilt: -0.35, glow: false, bg: null }, opt);
  const ctx = canvas.getContext('2d');
  let W, H, R, cx, cy, rot = 0;
  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  function size() { const r = canvas.getBoundingClientRect(); W = r.width; H = r.height; canvas.width = W * dpr; canvas.height = H * dpr; ctx.setTransform(dpr, 0, 0, dpr, 0, 0); R = Math.min(W, H) * 0.44; cx = W / 2; cy = H / 2; }
  size(); addEventListener('resize', size);
  const TK = 'SCHD VOO QQQ JEPI JEPQ SPYI QQQI GPIX DIVO VIG SCHG IBIT ARKK SMH XLE VNQ GLD TLT IWM VTI AGG BND DGRO VYM HDV NOBL SPHD XYLD QYLD RYLD MSTY ULTY YMAX CONY NVDY SPY IVV VUG VTV VXUS EFA EEM'.split(' ');
  const pts = [];
  if (o.mode === 'glyphs') {
    for (let lat = -80; lat <= 80; lat += 10) { const n = Math.max(4, Math.round(36 * Math.cos(lat * Math.PI / 180))); for (let i = 0; i < n; i++) pts.push([lat * Math.PI / 180, (i / n) * 2 * Math.PI, TK[Math.floor(Math.abs(Math.sin(pts.length * 12.9898) * 43758.5453)) % TK.length]]); }
  } else {
    for (let i = 0; i < 1400; i++) { const y = 1 - (i / 1399) * 2, r = Math.sqrt(1 - y * y), th = i * 2.399963; pts.push([Math.asin(y), Math.atan2(Math.sin(th) * r, Math.cos(th) * r)]); }
  }
  function proj(lat, lon) {
    let x = Math.cos(lat) * Math.sin(lon + rot), y = Math.sin(lat), z = Math.cos(lat) * Math.cos(lon + rot);
    const ct = Math.cos(o.tilt), st = Math.sin(o.tilt); const y2 = y * ct - z * st, z2 = y * st + z * ct;
    return [cx + x * R, cy - y2 * R, z2];
  }
  function line(points) { let pen = false; ctx.beginPath(); for (const [x, y, z] of points) { if (z > -0.05) { pen ? ctx.lineTo(x, y) : ctx.moveTo(x, y); pen = true; } else pen = false; } ctx.stroke(); }
  function backLine(points) { let pen = false; ctx.beginPath(); for (const [x, y, z] of points) { if (z <= 0.05) { pen ? ctx.lineTo(x, y) : ctx.moveTo(x, y); pen = true; } else pen = false; } ctx.stroke(); }
  function draw() {
    ctx.clearRect(0, 0, W, H);
    if (o.glow) { const g = ctx.createRadialGradient(cx, cy, R * 0.2, cx, cy, R * 1.35); g.addColorStop(0, o.glow); g.addColorStop(1, 'rgba(0,0,0,0)'); ctx.fillStyle = g; ctx.fillRect(0, 0, W, H); }
    ctx.lineWidth = 1;
    // outline
    ctx.strokeStyle = o.color; ctx.globalAlpha = 0.9; ctx.beginPath(); ctx.arc(cx, cy, R, 0, Math.PI * 2); ctx.stroke();
    if (o.mode === 'lines') {
      const mer = [], par = [];
      for (let lon = 0; lon < 180; lon += 15) { const a = [], b = []; for (let lat = -90; lat <= 90; lat += 3) { a.push(proj(lat * Math.PI / 180, lon * Math.PI / 180)); b.push(proj(lat * Math.PI / 180, (lon + 180) * Math.PI / 180)); } mer.push(a, b); }
      for (let lat = -75; lat <= 75; lat += 15) { const a = []; for (let lon = 0; lon <= 360; lon += 3) a.push(proj(lat * Math.PI / 180, lon * Math.PI / 180)); par.push(a); }
      ctx.globalAlpha = 0.12; mer.concat(par).forEach(backLine);
      ctx.globalAlpha = 0.55; mer.concat(par).forEach(line);
      // tick hatching like an engraving
      ctx.globalAlpha = 0.35;
      for (let lat = -82.5; lat <= 82.5; lat += 15) for (let lon = 7.5; lon < 360; lon += 15) { const p = proj(lat * Math.PI / 180, lon * Math.PI / 180); if (p[2] > 0.15) { ctx.beginPath(); ctx.arc(p[0], p[1], 1.2, 0, 6.3); ctx.fillStyle = o.color; ctx.fill(); } }
    } else if (o.mode === 'dots') {
      for (const [la, lo] of pts) { const p = proj(la, lo); const a = p[2] > 0 ? 0.25 + p[2] * 0.75 : 0.07; ctx.globalAlpha = a; ctx.fillStyle = (o.color2 && ((la * 13 + lo * 7) % 1 > 0.85)) ? o.color2 : o.color; ctx.beginPath(); ctx.arc(p[0], p[1], p[2] > 0 ? 1.6 : 1, 0, 6.3); ctx.fill(); }
      ctx.globalAlpha = 0.25; ctx.strokeStyle = o.color; const eq = []; for (let lon = 0; lon <= 360; lon += 3) eq.push(proj(0, lon * Math.PI / 180)); line(eq);
    } else {
      ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      for (const [la, lo, t] of pts) { const p = proj(la, lo); if (p[2] < -0.1) continue; const s = 0.45 + p[2] * 0.55; ctx.globalAlpha = 0.15 + p[2] * 0.85; ctx.font = `${o.weight||700} ${Math.max(6, 10 * s * R / 260)}px ${o.font||'"JetBrains Mono",monospace'}`; ctx.fillStyle = (o.color2 && t.length === 4 && p[2] > 0.8) ? o.color2 : o.color; ctx.fillText(t, p[0], p[1]); }
    }
    ctx.globalAlpha = 1; rot += o.speed; requestAnimationFrame(draw);
  }
  draw();
}
