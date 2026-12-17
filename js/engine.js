// Rendering core: canvas helpers, effects and asset preparation.
// Every scene is a pure function of time, so any frame can be drawn on its own.

export const W = 720, H = 1280, FPS = 30, CH = 360;

export const cl = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x));
export const eo = t => { t = cl(t); return 1 - (1 - t) ** 3; };          // ease out
export const ei = t => { t = cl(t); return t * t * t; };                  // ease in
export const eb = t => { t = cl(t); const c = 1.70158; return 1 + (c + 1) * (t - 1) ** 3 + c * (t - 1) ** 2; }; // overshoot
export const lerp = (a, b, t) => a + (b - a) * t;
export const fade = (t, dur, fi = 0.3, fo = 0.3) => Math.min(fi ? cl(t / fi) : 1, fo ? cl((dur - t) / fo) : 1);

// deterministic pseudo-random so every render of a frame is identical
export function rng(seed) {
  let s = seed >>> 0 || 1;
  return () => { s ^= s << 13; s >>>= 0; s ^= s >> 17; s ^= s << 5; s >>>= 0; return s / 4294967296; };
}

export function canvas(w, h) {
  const c = document.createElement('canvas'); c.width = Math.round(w); c.height = Math.round(h); return c;
}

export const FONT_IMPACT = '"Bangers", "Impact", sans-serif';
export const FONT_CAP = '"Fredoka", "Trebuchet MS", sans-serif';

// ---------- drawing helpers ----------
export function shadow(ctx, cx, cy, w) {
  const h = w * 0.28;
  const g = ctx.createRadialGradient(cx, cy, 0, cx, cy, w / 2);
  g.addColorStop(0, 'rgba(0,0,0,0.38)'); g.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.save(); ctx.translate(cx, cy); ctx.scale(1, h / w); ctx.translate(-cx, -cy);
  ctx.fillStyle = g; ctx.beginPath(); ctx.arc(cx, cy, w / 2, 0, Math.PI * 2); ctx.fill(); ctx.restore();
}

// Draw a sprite standing with its feet at (cx, feet). h = height in px.
export function put(ctx, img, cx, feet, o = {}) {
  const h = o.h ?? CH, w = img.width * h / img.height;
  const sq = o.sq ?? 1, ang = o.ang ?? 0;
  if (o.shadow !== false) shadow(ctx, cx, feet - 4, o.shw ?? w * 0.7);
  ctx.save();
  if (o.alpha != null) ctx.globalAlpha = o.alpha;
  if (o.glow) { ctx.shadowColor = o.glow; ctx.shadowBlur = 40; }
  const dh = h * sq, dw = w / Math.sqrt(sq);
  ctx.translate(cx, feet - dh / 2);
  if (ang) ctx.rotate(ang * Math.PI / 180);
  if (o.flip) ctx.scale(-1, 1);
  if (o.gray) ctx.filter = 'grayscale(1)';
  ctx.drawImage(img, -dw / 2, -dh / 2, dw, dh);
  ctx.restore();
}

// Draw a sprite centred on (cx, cy), rotated by ang degrees.
export function putC(ctx, img, cx, cy, o = {}) {
  const h = o.h ?? CH, w = img.width * h / img.height;
  ctx.save();
  if (o.alpha != null) ctx.globalAlpha = o.alpha;
  ctx.translate(cx, cy);
  if (o.ang) ctx.rotate(o.ang * Math.PI / 180);
  if (o.flip) ctx.scale(-1, 1);
  ctx.drawImage(img, -w / 2, -h / 2, w, h);
  ctx.restore();
}

// Lying face-down on the floor, head to the left; (cx, ground) is the floor point under its middle.
export function lying(ctx, img, cx, ground, o = {}) {
  const h = o.h ?? CH, w = img.width * h / img.height;
  if (o.shadow !== false) shadow(ctx, cx, ground - 4, h * 0.95);
  putC(ctx, img, cx, ground - w / 2, { h, ang: -90, alpha: o.alpha });
}

// Hero carrying a friend tucked under their arm.
export function carry(ctx, A, cx, feet, t, wob = 1, bounce = 0) {
  const hw = A.hero.width * CH / A.hero.height;
  shadow(ctx, cx, feet - 4, hw * 1.3);
  const y = feet - bounce;
  put(ctx, A.hero, cx, y, { shadow: false });
  putC(ctx, A.carried, cx + 0.29 * CH, y - 0.40 * CH + 10 * Math.sin(t * 9),
       { h: CH * 0.8, ang: 95 + 10 * wob * Math.sin(t * 9 + 1) });
}

export function text(ctx, x, y, s, o = {}) {
  ctx.save();
  ctx.font = `${o.weight ?? ''} ${Math.max(1, o.size ?? 40)}px ${o.font ?? FONT_CAP}`;
  ctx.textAlign = o.align ?? 'center'; ctx.textBaseline = 'top';
  ctx.globalAlpha = cl(o.alpha ?? 1);
  ctx.lineJoin = 'round';
  const mw = o.maxW ?? (o.align === 'left' ? W - x - 24 : W - 48);   // shrink to fit rather than run off the frame
  if ((o.stroke ?? 6) > 0) { ctx.lineWidth = (o.stroke ?? 6) * 2; ctx.strokeStyle = o.sf ?? '#140c1e'; ctx.strokeText(s, x, y, mw); }
  ctx.fillStyle = o.fill ?? '#fff'; ctx.fillText(s, x, y, mw);
  ctx.restore();
}

export function caption(ctx, s, a = 1, y = 1110, size = 44) {
  text(ctx, W / 2, y, s, { size, alpha: a, weight: 700 });
}

export function flash(ctx, a, col = '255,255,255') {
  if (a <= 0) return;
  ctx.save(); ctx.fillStyle = `rgba(${col},${cl(a)})`; ctx.fillRect(0, 0, W, H); ctx.restore();
}

export function band(ctx, y, h, col, k, slant = -30) {
  const x1 = -60 + (W + 120) * eo(k);
  ctx.save(); ctx.fillStyle = col; ctx.beginPath();
  ctx.moveTo(-60, y + slant); ctx.lineTo(x1, y); ctx.lineTo(x1, y + h); ctx.lineTo(-60, y + h + slant); ctx.closePath(); ctx.fill(); ctx.restore();
}

export function ring(ctx, cx, cy, u, maxr = 420, col = '255,240,200') {
  if (u < 0 || u >= 1) return;
  const r = maxr * eo(u);
  ctx.save(); ctx.strokeStyle = `rgba(${col},${1 - u})`; ctx.lineWidth = 12 * (1 - u) + 2;
  ctx.beginPath(); ctx.ellipse(cx, cy, r, r * 0.38, 0, 0, Math.PI * 2); ctx.stroke(); ctx.restore();
}

export function star(ctx, x, y, r1, r2, fill, stroke) {
  ctx.beginPath();
  for (let k = 0; k < 10; k++) {
    const rr = k % 2 ? r2 : r1, a = k * Math.PI / 5 - Math.PI / 2;
    k ? ctx.lineTo(x + rr * Math.cos(a), y + rr * Math.sin(a)) : ctx.moveTo(x + rr * Math.cos(a), y + rr * Math.sin(a));
  }
  ctx.closePath(); ctx.fillStyle = fill; ctx.fill();
  if (stroke) { ctx.strokeStyle = stroke; ctx.lineWidth = 2; ctx.stroke(); }
}
export function dizzy(ctx, cx, cy, t, n = 4, r = 46) {
  for (let i = 0; i < n; i++) {
    const a = t * 4 + i * 2 * Math.PI / n;
    star(ctx, cx + r * Math.cos(a), cy + r * 0.35 * Math.sin(a), 13, 5, '#ffe650', '#50320a');
  }
}
export function sweat(ctx, x, y) {
  ctx.save(); ctx.fillStyle = '#96d2ff'; ctx.strokeStyle = '#284678'; ctx.lineWidth = 2;
  ctx.beginPath(); ctx.moveTo(x, y); ctx.quadraticCurveTo(x - 12, y + 22, x, y + 30); ctx.quadraticCurveTo(x + 12, y + 22, x, y);
  ctx.fill(); ctx.stroke(); ctx.restore();
}
export function heart(ctx, cx, cy, s, fill, stroke) {
  ctx.save(); ctx.beginPath();
  for (let k = 0; k <= 40; k++) {
    const a = 2 * Math.PI * k / 40;
    const x = 16 * Math.sin(a) ** 3, y = -(13 * Math.cos(a) - 5 * Math.cos(2 * a) - 2 * Math.cos(3 * a) - Math.cos(4 * a));
    k ? ctx.lineTo(cx + x * s / 34, cy + y * s / 34) : ctx.moveTo(cx + x * s / 34, cy + y * s / 34);
  }
  ctx.closePath(); ctx.fillStyle = fill; ctx.fill();
  if (stroke) { ctx.strokeStyle = stroke; ctx.lineWidth = Math.max(2, s / 18); ctx.stroke(); }
  ctx.restore();
}
export function slash(ctx, cx, cy, u, ang, col = '255,140,220', r = 150) {
  if (u < 0 || u >= 1) return;
  const sweep = 200 * eo(u / 0.5) * Math.PI / 180, a0 = (ang - 100) * Math.PI / 180, a = 1 - u;
  ctx.save(); ctx.translate(cx, cy); ctx.scale(1, 0.6); ctx.lineCap = 'round';
  ctx.strokeStyle = `rgba(${col},${a * 0.5})`; ctx.lineWidth = 26; ctx.beginPath(); ctx.arc(0, 0, r, a0, a0 + sweep); ctx.stroke();
  ctx.strokeStyle = `rgba(255,255,255,${a})`; ctx.lineWidth = 12; ctx.beginPath(); ctx.arc(0, 0, r, a0, a0 + sweep); ctx.stroke();
  ctx.restore();
}
export function dmg(ctx, x, y, s, u, col = '#ffc83c', size = 46) {
  if (u < 0 || u >= 1) return;
  const k = 1 + 0.5 * (1 - eo(u * 4));
  text(ctx, cl(x, 150, 570), y - 90 * eo(u), s, { size: size * k, fill: col, alpha: cl((1 - u) * 2.5), font: FONT_IMPACT, stroke: 6 });
}
export function shake(ctx, m, t) {
  if (m <= 0) return;
  const r = rng(Math.floor(t * 1000) + 7);
  ctx.translate((r() * 2 - 1) * m, (r() * 2 - 1) * m);
}

// ---------- asset preparation ----------
function blurred(src, factor = 12) {
  const s = canvas(src.width / factor, src.height / factor);
  s.getContext('2d').drawImage(src, 0, 0, s.width, s.height);
  const c = canvas(src.width, src.height), x = c.getContext('2d');
  x.imageSmoothingQuality = 'high'; x.drawImage(s, 0, 0, c.width, c.height); return c;
}
function tinted(src, rgb, amt) {
  const c = canvas(src.width, src.height), x = c.getContext('2d');
  x.drawImage(src, 0, 0); x.fillStyle = `rgba(${rgb},${amt})`; x.fillRect(0, 0, c.width, c.height); return c;
}
function grayDark(src) {
  const c = canvas(src.width, src.height), x = c.getContext('2d'); x.drawImage(src, 0, 0);
  const d = x.getImageData(0, 0, c.width, c.height), p = d.data;
  for (let i = 0; i < p.length; i += 4) { const g = (p[i] * 0.3 + p[i + 1] * 0.59 + p[i + 2] * 0.11) * 0.5; p[i] = p[i + 1] = p[i + 2] = g; }
  x.putImageData(d, 0, 0); return c;
}
function speedlines() {
  const c = canvas(W, H), x = c.getContext('2d'), r = rng(4), cx = W / 2, cy = H * 0.45;
  for (let i = 0; i < 140; i++) {
    const a = r() * Math.PI * 2, r0 = 260 + r() * 160, wd = 2 + r() * 7;
    x.fillStyle = `rgba(255,255,255,${(120 + r() * 100) / 255})`;
    x.beginPath(); x.moveTo(cx + Math.cos(a) * r0, cy + Math.sin(a) * r0);
    x.lineTo(cx + Math.cos(a + 0.006 * wd) * 1400, cy + Math.sin(a + 0.006 * wd) * 1400);
    x.lineTo(cx + Math.cos(a - 0.006 * wd) * 1400, cy + Math.sin(a - 0.006 * wd) * 1400); x.fill();
  }
  return c;
}

// Builds everything the scenes need from the six cast images.
export function prepare(cast) {
  const A = { ...cast };
  const bgw = cast.background, th = Math.round(bgw.height * W / bgw.width);
  A.tile = canvas(W, th); A.tile.getContext('2d').drawImage(bgw, 0, 0, W, th);
  const n = Math.max(4, Math.ceil(H * 4 / th));
  A.tall = canvas(W, th * n);
  const tx = A.tall.getContext('2d');
  for (let i = 0; i < n; i++) {
    tx.save();
    if (i % 2) { tx.translate(0, (i + 1) * th); tx.scale(1, -1); tx.drawImage(A.tile, 0, 0); }
    else tx.drawImage(A.tile, 0, i * th);
    tx.restore();
  }
  A.bg = canvas(W, H); A.bg.getContext('2d').drawImage(A.tall, 0, 0, W, H, 0, 0, W, H);
  A.bgBlur = tinted(blurred(A.bg), '10,15,35', 0.55);
  A.bgDark = tinted(A.bg, '5,8,25', 0.7);
  A.bgNight = tinted(A.bg, '15,25,70', 0.55);
  A.mono = grayDark(A.bg);
  A.speed = speedlines();
  // boss shards for the shatter: a 6x6 grid of tiles cut from the boss sprite at its drawn size
  const bh = 500, bw = A.boss.width * bh / A.boss.height;
  const big = canvas(bw, bh); big.getContext('2d').drawImage(A.boss, 0, 0, bw, bh);
  A.shards = []; const r = rng(7);
  for (let gx = 0; gx < 6; gx++) for (let gy = 0; gy < 6; gy++) {
    const pw = bw / 6, ph = bh / 6, p = canvas(pw, ph);
    p.getContext('2d').drawImage(big, gx * pw, gy * ph, pw, ph, 0, 0, pw, ph);
    A.shards.push({ p, px: gx * pw, py: gy * ph, vx: r() * 2 - 1, vy: -0.2 - r() * 1.1, va: r() * 800 - 400 });
  }
  A.bossSize = [bw, bh];
  // glow aura behind the hero for the heart-eyes scene
  return A;
}
