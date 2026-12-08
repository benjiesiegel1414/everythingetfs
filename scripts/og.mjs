// Share-card images (1200x630 JPEG) drawn with @napi-rs/canvas. If the package is missing, returns null and pages keep the default card.
import fs from 'node:fs';
import path from 'node:path';
let C = null, CV = null;
export async function ogInit() {
  try { C = await import('@napi-rs/canvas'); } catch (e) { console.log('og: @napi-rs/canvas not installed, skipping share images'); return false; }
  C.GlobalFonts.registerFromPath('assets/fonts/PJS-500.ttf', 'PJS'); C.GlobalFonts.registerFromPath('assets/fonts/PJS-800.ttf', 'PJSB');
  return true;
}
const G = { A: ['#DDF5E7', '#0E6B3C'], B: ['#E4ECFB', '#1E3A8A'], C: ['#FFF3D1', '#7A5B00'], D: ['#FDE3DE', '#A42A14'], F: ['#FDE3DE', '#A42A14'] };
function fit(ctx, text, font, size, maxW, min = 36) { let s = size; ctx.font = `${s}px ${font}`; while (ctx.measureText(text).width > maxW && s > min) { s -= 2; ctx.font = `${s}px ${font}`; } if (ctx.measureText(text).width > maxW) { while (text.length > 4 && ctx.measureText(text + '…').width > maxW) text = text.slice(0, -1); text += '…'; } return text; }
function rr(ctx, x, y, w, h, r) { ctx.beginPath(); ctx.moveTo(x + r, y); ctx.arcTo(x + w, y, x + w, y + h, r); ctx.arcTo(x + w, y + h, x, y + h, r); ctx.arcTo(x, y + h, x, y, r); ctx.arcTo(x, y, x + w, y, r); ctx.closePath(); }
// o: { out, kicker, title, sub, grade, stats: [[label, value, color?]], spark: [numbers] }
export function og(o) {
  if (!C) return false;
  const W = 1200, H = 630; if (!CV) CV = C.createCanvas(W, H); const cv = CV, ctx = cv.getContext('2d'); ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.clearRect(0, 0, W, H); ctx.textAlign = 'left';
  const bg = ctx.createLinearGradient(0, 0, W, H); bg.addColorStop(0, '#E9F7EF'); bg.addColorStop(0.55, '#F6FBF8'); bg.addColorStop(1, '#D3EEDD'); ctx.fillStyle = bg; ctx.fillRect(0, 0, W, H);
  ctx.fillStyle = 'rgba(32,178,107,.10)'; ctx.beginPath(); ctx.arc(1080, 90, 220, 0, 7); ctx.fill(); ctx.beginPath(); ctx.arc(980, 600, 160, 0, 7); ctx.fill();
  // spark
  if (o.spark && o.spark.length > 5) {
    const a = o.spark, mn = Math.min(...a), mx = Math.max(...a), r = mx - mn || 1, x0 = 640, x1 = 1140, y0 = 150, y1 = 330;
    ctx.beginPath(); a.forEach((v, i) => { const x = x0 + (x1 - x0) * i / (a.length - 1), y = y1 - (v - mn) / r * (y1 - y0); i ? ctx.lineTo(x, y) : ctx.moveTo(x, y); });
    ctx.strokeStyle = a[a.length - 1] >= a[0] ? '#13804A' : '#D9381E'; ctx.lineWidth = 5; ctx.lineJoin = 'round'; ctx.stroke();
    ctx.lineTo(x1, y1 + 10); ctx.lineTo(x0, y1 + 10); ctx.closePath(); ctx.fillStyle = a[a.length - 1] >= a[0] ? 'rgba(19,128,74,.08)' : 'rgba(217,56,30,.07)'; ctx.fill();
  }
  // brand
  ctx.fillStyle = '#0F1A14'; ctx.beginPath(); ctx.arc(78, 72, 18, 0, 7); ctx.lineWidth = 4; ctx.strokeStyle = '#0F1A14'; ctx.stroke(); ctx.font = '30px PJSB'; ctx.fillText('everythingetfs', 108, 83);
  if (o.kicker) { ctx.font = '22px PJSB'; const kw = ctx.measureText(o.kicker).width; rr(ctx, 60, 128, kw + 36, 44, 22); ctx.fillStyle = '#0F1A14'; ctx.fill(); ctx.fillStyle = '#fff'; ctx.fillText(o.kicker, 78, 158); }
  const maxT = o.spark ? 560 : 1000;
  ctx.fillStyle = '#0F1A14'; const t = fit(ctx, o.title, 'PJSB', o.title.length <= 6 ? 120 : 64, maxT, 40); ctx.fillText(t, 58, o.title.length <= 6 ? 300 : 262);
  if (o.sub) { ctx.fillStyle = '#2B3730'; const s = fit(ctx, o.sub, 'PJS', 30, maxT, 22); ctx.fillText(s, 60, o.title.length <= 6 ? 352 : 316); }
  if (o.grade) { const [b, f] = G[o.grade[0]] || G.C; rr(ctx, 60, o.title.length <= 6 ? 380 : 340, 120, 64, 18); ctx.fillStyle = f; ctx.fill(); ctx.fillStyle = '#fff'; ctx.font = '40px PJSB'; const gw = ctx.measureText(o.grade).width; ctx.fillText(o.grade, 120 - gw / 2, (o.title.length <= 6 ? 380 : 340) + 47); ctx.fillStyle = '#56625B'; ctx.font = '20px PJS'; ctx.fillText('EverythingETFs Grade', 196, (o.title.length <= 6 ? 380 : 340) + 40); }
  const st = (o.stats || []).slice(0, 4); const bw = (W - 120 - (st.length - 1) * 18) / Math.max(st.length, 1);
  st.forEach(([l, v, col], i) => { const x = 60 + i * (bw + 18), y = 468; rr(ctx, x, y, bw, 110, 22); ctx.fillStyle = '#fff'; ctx.fill(); ctx.fillStyle = '#8A948E'; ctx.font = '22px PJS'; ctx.fillText(fit(ctx, l, 'PJS', 22, bw - 40, 16), x + 22, y + 38); ctx.fillStyle = col || '#0F1A14'; ctx.fillText(fit(ctx, String(v), 'PJSB', 40, bw - 40, 24), x + 22, y + 86); });
  fs.mkdirSync(path.dirname(o.out), { recursive: true }); fs.writeFileSync(o.out, cv.encodeSync ? cv.encodeSync('jpeg', 82) : cv.toBuffer('image/jpeg', 82));
  return true;
}
