// Cut-out step: automatic background removal in the browser (IMG.LY, AGPL), then a
// brush editor to erase leftovers (pets, UI, health bars) or restore bits the model ate.
import { canvas } from './engine.js';

let removeBg = null;
async function loadRemover() {
  if (removeBg) return removeBg;
  const urls = ['https://cdn.jsdelivr.net/npm/@imgly/background-removal@1.7.0/+esm', 'https://esm.sh/@imgly/background-removal@1.7.0'];
  let last;
  for (const u of urls) {
    try { const m = await import(u); removeBg = m.removeBackground || m.default; return removeBg; } catch (e) { last = e; }
  }
  throw last;
}

export function fileToImage(file) {
  return new Promise((res, rej) => {
    const url = URL.createObjectURL(file), img = new Image();
    img.onload = () => res(img); img.onerror = rej; img.src = url;
  });
}

// Small game screenshots are upscaled first: the model and the final video both look better.
export function upscaled(img, minH = 900) {
  const k = Math.min(4, Math.max(1, minH / img.height));
  const c = canvas(img.width * k, img.height * k), x = c.getContext('2d');
  x.imageSmoothingQuality = 'high'; x.drawImage(img, 0, 0, c.width, c.height); return c;
}

export async function autoCut(src, onProgress) {
  const fn = await loadRemover();
  const blob = await new Promise(r => src.toBlob(r, 'image/png'));
  const out = await fn(blob, {
    progress: (key, cur, total) => onProgress && onProgress(key.includes('fetch') ? `Downloading the cut-out model… ${Math.round(100 * cur / Math.max(1, total))}%` : 'Cutting out…'),
  });
  const img = await fileToImage(out);
  const c = canvas(img.width, img.height); c.getContext('2d').drawImage(img, 0, 0); return c;
}

export function cropToContent(c, pad = 4) {
  const x = c.getContext('2d'), { width: w, height: h } = c, d = x.getImageData(0, 0, w, h).data;
  let x0 = w, y0 = h, x1 = -1, y1 = -1;
  for (let y = 0; y < h; y++) for (let i = 0; i < w; i++) if (d[(y * w + i) * 4 + 3] > 20) { if (i < x0) x0 = i; if (i > x1) x1 = i; if (y < y0) y0 = y; if (y > y1) y1 = y; }
  if (x1 < 0) return { canvas: c, box: [0, 0, w, h] };
  x0 = Math.max(0, x0 - pad); y0 = Math.max(0, y0 - pad); x1 = Math.min(w - 1, x1 + pad); y1 = Math.min(h - 1, y1 + pad);
  const o = canvas(x1 - x0 + 1, y1 - y0 + 1); o.getContext('2d').drawImage(c, x0, y0, o.width, o.height, 0, 0, o.width, o.height);
  return { canvas: o, box: [x0, y0, x1 - x0 + 1, y1 - y0 + 1] };
}

// Brush editor. Resolves with { canvas, eyes } or null if cancelled.
export function openEditor({ original, cut, title, wantEyes, eyes }) {
  return new Promise(resolve => {
    const dlg = document.getElementById('editor');
    const view = document.getElementById('ed-canvas');
    const work = canvas(original.width, original.height); work.getContext('2d').drawImage(cut, 0, 0, work.width, work.height);
    const wx = work.getContext('2d');
    let tool = 'erase', size = 40, undo = [], eyePts = eyes ? eyes.slice() : [], drawing = false, last = null;
    // eyes are stored relative to the cropped result; convert back to original coordinates when editing
    document.getElementById('ed-title').textContent = title;
    document.getElementById('ed-eyes').hidden = !wantEyes;
    view.width = work.width; view.height = work.height;
    const vx = view.getContext('2d');
    const redraw = () => {
      vx.clearRect(0, 0, view.width, view.height); vx.drawImage(work, 0, 0);
      if (wantEyes) eyePts.forEach(([ex, ey]) => {
        vx.save(); vx.fillStyle = '#ff3c6e'; vx.strokeStyle = '#fff'; vx.lineWidth = Math.max(2, view.width / 200);
        vx.beginPath(); vx.arc(ex * view.width, ey * view.height, Math.max(8, view.width / 40), 0, Math.PI * 2); vx.fill(); vx.stroke(); vx.restore();
      });
    };
    const pos = e => { const r = view.getBoundingClientRect(); return [(e.clientX - r.left) * view.width / r.width, (e.clientY - r.top) * view.height / r.height]; };
    const dab = ([px, py]) => {
      const rad = size * view.width / view.getBoundingClientRect().width;
      wx.save(); wx.beginPath(); wx.arc(px, py, rad, 0, Math.PI * 2);
      if (tool === 'erase') { wx.globalCompositeOperation = 'destination-out'; wx.fill(); }
      else { wx.clip(); wx.drawImage(original, 0, 0); }
      wx.restore();
    };
    const line = (a, b) => { const steps = Math.max(1, Math.hypot(b[0] - a[0], b[1] - a[1]) / 4); for (let i = 0; i <= steps; i++) dab([a[0] + (b[0] - a[0]) * i / steps, a[1] + (b[1] - a[1]) * i / steps]); };
    const down = e => {
      e.preventDefault(); view.setPointerCapture(e.pointerId);
      const p = pos(e);
      if (tool === 'eyes') { if (eyePts.length >= 2) eyePts = []; eyePts.push([p[0] / view.width, p[1] / view.height]); redraw(); return; }
      undo.push(wx.getImageData(0, 0, work.width, work.height)); if (undo.length > 12) undo.shift();
      drawing = true; last = p; dab(p); redraw();
    };
    const move = e => { if (!drawing) return; const p = pos(e); line(last, p); last = p; redraw(); };
    const up = () => { drawing = false; };
    view.onpointerdown = down; view.onpointermove = move; view.onpointerup = up; view.onpointercancel = up;
    dlg.querySelectorAll('[data-tool]').forEach(b => {
      b.classList.toggle('on', b.dataset.tool === tool);
      b.onclick = () => { tool = b.dataset.tool; dlg.querySelectorAll('[data-tool]').forEach(x => x.classList.toggle('on', x === b)); };
    });
    const sz = document.getElementById('ed-size'); sz.value = size; sz.oninput = () => { size = +sz.value; };
    document.getElementById('ed-undo').onclick = () => { const u = undo.pop(); if (u) { wx.putImageData(u, 0, 0); redraw(); } };
    document.getElementById('ed-reset').onclick = () => { undo.push(wx.getImageData(0, 0, work.width, work.height)); wx.clearRect(0, 0, work.width, work.height); wx.drawImage(original, 0, 0); redraw(); };
    const finish = ok => {
      dlg.close();
      if (!ok) return resolve(null);
      const { canvas: out, box } = cropToContent(work);
      const e2 = eyePts.length === 2 ? eyePts.map(([ex, ey]) => [(ex * work.width - box[0]) / box[2], (ey * work.height - box[1]) / box[3]]) : null;
      resolve({ canvas: out, eyes: e2, full: work });
    };
    document.getElementById('ed-done').onclick = () => finish(true);
    document.getElementById('ed-cancel').onclick = () => finish(false);
    redraw(); dlg.showModal();
  });
}
