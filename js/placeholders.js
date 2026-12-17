// Original placeholder cast drawn in code, so the editor works before anything is uploaded.
import { canvas, rng } from './engine.js';

const OUT = '#281e32';

function chibi({ hair, hairD, coat, coatD, trim, eye, weapon, longHair, hat }) {
  const c = canvas(480, 660), x = c.getContext('2d');
  x.scale(2, 2); x.lineWidth = 3; x.strokeStyle = OUT; x.lineJoin = 'round';
  const poly = (pts, fill) => { x.beginPath(); pts.forEach(([a, b], i) => (i ? x.lineTo(a, b) : x.moveTo(a, b))); x.closePath(); x.fillStyle = fill; x.fill(); x.stroke(); };
  const ell = (cx, cy, rx, ry, fill, stroke = true) => { x.beginPath(); x.ellipse(cx, cy, rx, ry, 0, 0, Math.PI * 2); x.fillStyle = fill; x.fill(); if (stroke) x.stroke(); };
  if (longHair) poly([[52, 80], [188, 80], [200, 250], [170, 230], [150, 260], [120, 225], [90, 260], [70, 230], [40, 250]], hairD);
  if (weapon === 'sword') { poly([[178, 0], [206, 0], [206, 215], [192, 235], [178, 215]], '#f8f6ff'); poly([[160, 214], [224, 214], [224, 228], [160, 228]], '#ebbe46'); }
  if (weapon === 'staff') { x.fillStyle = '#966e46'; x.fillRect(180, 60, 10, 240); poly([[185, 18], [205, 48], [185, 78], [165, 48]], '#8ce6ff'); }
  if (weapon === 'bells') { x.fillStyle = '#966e46'; x.fillRect(182, 120, 8, 170); ell(186, 112, 16, 16, '#ffd23c'); }
  x.fillStyle = '#3c3750'; x.fillRect(92, 255, 22, 57); x.fillRect(126, 255, 22, 57); x.strokeRect(92, 255, 22, 57); x.strokeRect(126, 255, 22, 57);
  poly([[90, 175], [150, 175], [168, 270], [72, 270]], coat);
  x.fillStyle = coatD; x.beginPath(); x.moveTo(120, 177); x.lineTo(149, 177); x.lineTo(166, 268); x.lineTo(120, 268); x.fill();
  x.strokeStyle = trim; x.lineWidth = 6; x.beginPath(); x.moveTo(74, 264); x.lineTo(166, 264); x.stroke(); x.strokeStyle = OUT; x.lineWidth = 3;
  ell(120, 108, 75, 78, '#ffe8d8');
  x.beginPath(); x.ellipse(120, 84, 82, 66, 0, Math.PI, Math.PI * 2); x.fillStyle = hair; x.fill(); x.stroke();
  const pts = [[40, 90]]; const xs = [48, 70, 92, 112, 134, 156, 178, 196];
  for (let i = 0; i < xs.length - 1; i++) pts.push([xs[i], 70], [(xs[i] + xs[i + 1]) / 2, 108 + (i % 2 ? 8 : -4)]);
  pts.push([200, 90], [200, 60], [40, 60]); poly(pts, hair);
  poly([[44, 85], [60, 90], [56, 170], [40, 150]], hair); poly([[196, 85], [180, 90], [184, 170], [200, 150]], hair);
  if (hat) { poly([[50, 70], [20, 10], [95, 45], [120, 0], [145, 45], [220, 10], [190, 70]], hat); ell(20, 10, 9, 9, '#ffd23c'); ell(120, 0, 9, 9, '#ffd23c'); ell(220, 10, 9, 9, '#ffd23c'); }
  [78, 132].forEach(ex => {
    ell(ex + 16, 131, 16, 21, '#fff'); ell(ex + 16, 133, 13.5, 19, eye, false);
    ell(ex + 16, 136, 7.5, 12, OUT, false); ell(ex + 11, 123, 5, 5, '#fff', false);
  });
  ell(78, 157, 10, 5, 'rgba(255,170,170,0.6)', false); ell(162, 157, 10, 5, 'rgba(255,170,170,0.6)', false);
  x.beginPath(); x.arc(120, 156, 8, 0.3, Math.PI - 0.3); x.stroke();
  return c;
}

function minion() {
  const c = canvas(260, 220), x = c.getContext('2d'); x.lineWidth = 5; x.strokeStyle = OUT;
  x.fillStyle = '#504078';
  for (let i = 0; i < 4; i++) { x.beginPath(); x.moveTo(60 + i * 45, 150); x.lineTo(40 + i * 50, 215); x.lineTo(80 + i * 45, 160); x.fill(); x.stroke(); }
  x.beginPath(); x.ellipse(130, 105, 105, 85, 0, 0, Math.PI * 2); x.fillStyle = '#e8e4f6'; x.fill(); x.stroke();
  x.fillStyle = '#8c78c8'; x.beginPath(); x.ellipse(110, 70, 70, 35, -0.3, 0, Math.PI * 2); x.fill();
  [[160, 115], [200, 110]].forEach(([a, b]) => { x.beginPath(); x.arc(a, b, 13, 0, Math.PI * 2); x.fillStyle = '#8cd2ff'; x.fill(); x.stroke(); });
  return c;
}

function boss() {
  const c = canvas(720, 640), x = c.getContext('2d'); x.lineWidth = 8; x.strokeStyle = OUT; x.lineJoin = 'round';
  x.fillStyle = '#463a78';
  for (let i = 0; i < 4; i++) {
    x.beginPath(); x.moveTo(250 - i * 50, 380); x.lineTo(80 - i * 20, 620 - i * 40); x.lineTo(270 - i * 40, 420); x.fill(); x.stroke();
    x.beginPath(); x.moveTo(470 + i * 50, 380); x.lineTo(640 + i * 20, 620 - i * 40); x.lineTo(450 + i * 40, 420); x.fill(); x.stroke();
  }
  x.fillStyle = '#a28ae0';
  [[230, 130], [330, 60], [430, 80], [520, 150]].forEach(([a, b]) => { x.beginPath(); x.moveTo(a - 50, b + 120); x.lineTo(a, b - 60); x.lineTo(a + 50, b + 120); x.fill(); x.stroke(); });
  x.beginPath(); x.ellipse(360, 330, 270, 200, 0, 0, Math.PI * 2); x.fillStyle = '#7a62c0'; x.fill(); x.stroke();
  x.beginPath(); x.ellipse(360, 420, 150, 110, 0, 0, Math.PI * 2); x.fillStyle = '#efe8fa'; x.fill(); x.stroke();
  [[310, 400], [410, 400]].forEach(([a, b]) => { x.beginPath(); x.arc(a, b, 24, 0, Math.PI * 2); x.fillStyle = '#ffdc3c'; x.fill(); x.stroke(); x.beginPath(); x.arc(a, b + 4, 10, 0, Math.PI * 2); x.fillStyle = OUT; x.fill(); });
  x.beginPath(); x.arc(360, 460, 40, 0.2, Math.PI - 0.2); x.stroke();
  return c;
}

function background() {
  const c = canvas(720, 680), x = c.getContext('2d'), r = rng(9), s = 120;
  for (let i = 0; i < 6; i++) for (let j = 0; j < 6; j++) {
    const v = (i + j) % 2 ? 0 : 14; x.fillStyle = `rgb(${92 + v},${150 + v},${92 + v})`; x.fillRect(i * s, j * s, s, s);
  }
  x.strokeStyle = 'rgba(255,255,255,0.45)'; x.lineWidth = 2;
  for (let k = 0; k < 3; k++) {
    const cx = r() * 720, cy = r() * 680, R = 70 + r() * 60;
    for (let a = 0; a < 8; a++) { x.beginPath(); x.moveTo(cx, cy); x.lineTo(cx + R * Math.cos(a * Math.PI / 4), cy + R * Math.sin(a * Math.PI / 4)); x.stroke(); }
    for (let q = 1; q < 4; q++) { x.beginPath(); for (let a = 0; a <= 8; a++) { const px = cx + R * q / 4 * Math.cos(a * Math.PI / 4), py = cy + R * q / 4 * Math.sin(a * Math.PI / 4); a ? x.lineTo(px, py) : x.moveTo(px, py); } x.stroke(); }
  }
  x.fillStyle = 'rgba(200,200,215,0.85)';
  for (let k = 0; k < 4; k++) { const a = Math.floor(r() * 6) * s, b = Math.floor(r() * 5) * s; x.fillRect(a + 10, b + 10, s - 20, s - 20); }
  return c;
}

export function defaultCast() {
  return {
    hero: chibi({ hair: '#f08c78', hairD: '#c8645a', coat: '#3c3746', coatD: '#2a2632', trim: '#ebbe46', eye: '#f0c83c', weapon: 'sword', longHair: true }),
    carried: chibi({ hair: '#d2cddc', hairD: '#aaa5b9', coat: '#32323c', coatD: '#23232b', trim: '#5a64c8', eye: '#e66e64', weapon: 'staff', longHair: true }),
    jester: chibi({ hair: '#78c864', hairD: '#509646', coat: '#c83c78', coatD: '#962858', trim: '#ffd23c', eye: '#64b4ff', weapon: 'bells', hat: '#8c3cc8' }),
    minion: minion(), boss: boss(), background: background(),
  };
}
