import { W, H, FPS, prepare, canvas } from './engine.js';
import { SEGMENTS, DEFAULT_STORY, ROLE_INFO, analyse, rolesUsed, tpl } from './segments.js';
import { defaultCast } from './placeholders.js';
import { buildAudio } from './audio.js';
import { fileToImage, upscaled, autoCut, openEditor } from './cutout.js';
import { exportVideo } from './export.js';

const $ = s => document.querySelector(s);
const NAME_ROLES = { hero: 'Aria', carried: 'Pip', jester: 'Bingo', boss: 'The Broodmother' };

// ---------- state ----------
let uid = 1;
const S = {
  cast: defaultCast(),
  sources: {},                     // role -> { original, full } for re-editing
  eyes: null,
  names: { ...NAME_ROLES },
  story: DEFAULT_STORY.map(id => ({ uid: uid++, id, fields: {} })),
};
try {
  const saved = JSON.parse(localStorage.getItem('fordesi') || 'null');
  if (saved?.story?.every(i => SEGMENTS[i.id])) { S.story = saved.story.map(i => ({ ...i, uid: uid++ })); S.names = { ...S.names, ...saved.names }; }
} catch (e) { /* storage unavailable: start fresh */ }
const save = () => { try { localStorage.setItem('fordesi', JSON.stringify({ story: S.story.map(({ id, fields }) => ({ id, fields })), names: S.names })); } catch (e) { } };

let A = null, plan = [], duration = 0, audio = null, audioDirty = true;
const namesFor = () => ({ hero: S.names.hero, me: S.names.carried, jester: S.names.jester, boss: S.names.boss });

function fieldsFor(item) {
  const seg = SEGMENTS[item.id], n = namesFor(), F = { ...n };
  seg.fields.forEach(f => { F[f.key] = tpl(item.fields[f.key] ?? f.def, n); });
  return F;
}
function rebuild() {
  A = prepare({ ...S.cast }); A.eyes = S.eyes;
  plan = analyse(S.story, namesFor());
  const live = plan.filter(e => e.ok); duration = live.length ? live[live.length - 1].end : 0;
  audioDirty = true; save();
  $('#scrub').max = duration; renderCast(); renderStory(); drawPreview();
}
function drawAt(ctx, t) {
  const e = plan.find(p => p.ok && t >= p.start && t < p.end) || plan.filter(p => p.ok).at(-1);
  ctx.save(); ctx.clearRect(0, 0, W, H);
  if (!e) { ctx.fillStyle = '#111'; ctx.fillRect(0, 0, W, H); ctx.restore(); return; }
  e.seg.draw(ctx, Math.min(t - e.start, e.seg.dur - 1e-3), A, fieldsFor(e.item), e.state);
  ctx.restore();
}

// ---------- preview ----------
const pv = $('#preview'), pctx = pv.getContext('2d');
let playing = false, t0 = 0, tNow = 4.6, ac = null, src = null;
function drawPreview() { drawAt(pctx, tNow); $('#scrub').value = tNow; $('#time').textContent = `${tNow.toFixed(1)} / ${duration.toFixed(1)}s`; }
function getAudio() { if (audioDirty) { audio = buildAudio(plan, e => e.seg.sfx(fieldsFor(e.item))); audioDirty = false; } return audio; }
function play() {
  if (!duration) return;
  if (tNow >= duration - 0.05) tNow = 0;
  ac = ac || new AudioContext(); ac.resume();
  src = ac.createBufferSource(); src.buffer = getAudio(); src.connect(ac.destination); src.start(0, tNow);
  t0 = ac.currentTime - tNow; playing = true; $('#play').textContent = '❚❚'; loop();
}
function pause() { playing = false; try { src?.stop(); } catch (e) { } $('#play').textContent = '▶'; }
function loop() {
  if (!playing) return;
  tNow = ac.currentTime - t0;
  if (tNow >= duration) { tNow = duration; pause(); drawPreview(); return; }
  drawPreview(); requestAnimationFrame(loop);
}
$('#play').onclick = () => (playing ? pause() : play());
$('#scrub').oninput = e => { const was = playing; pause(); tNow = +e.target.value; drawPreview(); if (was) play(); };
const seekTo = t => { const was = playing; pause(); tNow = t; drawPreview(); if (was) play(); document.querySelector('.stage').scrollIntoView({ behavior: 'smooth', block: 'start' }); };

// ---------- cast ----------
function thumb(c) { const t = canvas(96, 96), x = t.getContext('2d'); const k = Math.min(96 / c.width, 96 / c.height); x.drawImage(c, (96 - c.width * k) / 2, (96 - c.height * k) / 2, c.width * k, c.height * k); return t; }
function renderCast() {
  const used = rolesUsed(plan), box = $('#cast'); box.innerHTML = '';
  Object.entries(ROLE_INFO).filter(([r]) => used.has(r)).forEach(([role, info]) => {
    const card = document.createElement('div'); card.className = 'cast-card';
    const th = thumb(S.cast[role]); th.className = 'thumb';
    const nameKey = role in NAME_ROLES ? role : null;
    card.innerHTML = `<div class="cast-meta"><b>${info.label}</b><small>${info.hint}</small>
      ${nameKey ? `<input class="name" value="${escapeAttr(S.names[nameKey])}" aria-label="${info.label} name" maxlength="24">` : ''}
      <div class="row"><label class="btn small">Upload<input type="file" accept="image/*" hidden></label>
      ${S.sources[role] && role !== 'background' ? '<button class="btn small ghost edit">Fix cut-out</button>' : ''}</div>
      <small class="status"></small></div>`;
    card.prepend(th);
    if (nameKey) card.querySelector('.name').onchange = e => { S.names[nameKey] = e.target.value.trim() || NAME_ROLES[nameKey]; rebuild(); };
    card.querySelector('input[type=file]').onchange = e => e.target.files[0] && upload(role, e.target.files[0], card.querySelector('.status'));
    card.querySelector('.edit')?.addEventListener('click', () => edit(role));
    box.appendChild(card);
  });
}
const escapeAttr = s => String(s).replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;');

async function upload(role, file, status) {
  const img = await fileToImage(file);
  if (role === 'background') {
    const c = upscaled(img, 0); const k = Math.max(1, W / c.width); const o = canvas(c.width * k, c.height * k);
    o.getContext('2d').drawImage(c, 0, 0, o.width, o.height); S.cast.background = o; S.sources.background = { original: o }; rebuild(); return;
  }
  const original = upscaled(img); let cut = original;
  try { status.textContent = 'Loading the cut-out model (first time only)…'; cut = await autoCut(original, m => { status.textContent = m; }); status.textContent = ''; }
  catch (e) { console.error(e); status.textContent = 'Automatic cut-out failed. Erase the background by hand.'; }
  S.sources[role] = { original, full: cut };
  await edit(role, true);
}
async function edit(role) {
  const s = S.sources[role]; if (!s) return;
  const res = await openEditor({ original: s.original, cut: s.full, title: `${ROLE_INFO[role].label}: tidy the cut-out`, wantEyes: role === 'carried' });
  if (!res) { if (!S.cast[role] || S.cast[role] === s.original) rebuild(); return; }
  s.full = res.full; S.cast[role] = res.canvas;
  if (role === 'carried') S.eyes = res.eyes;
  rebuild();
}

// ---------- story ----------
function renderStory() {
  const box = $('#story'); box.innerHTML = ''; const n = namesFor();
  plan.forEach((e, i) => {
    const seg = e.seg, li = document.createElement('li'); li.className = 'seg' + (e.ok ? '' : ' bad');
    li.innerHTML = `<div class="seg-head">
        <button class="seg-title" title="Jump to this segment"><b>${i + 1}. ${seg.name}</b><small>${e.ok ? `${e.start.toFixed(1)}s · ${seg.dur}s` : 'Skipped: ' + e.why}</small></button>
        <div class="seg-btns"><button class="icon up" aria-label="Move up">↑</button><button class="icon down" aria-label="Move down">↓</button>
        <button class="icon tog" aria-label="Edit text">✎</button><button class="icon del" aria-label="Remove">✕</button></div></div>
      <div class="seg-body" hidden><p class="blurb">${tpl(seg.blurb, n)}</p></div>`;
    const body = li.querySelector('.seg-body');
    seg.fields.forEach(f => {
      const lab = document.createElement('label'); lab.innerHTML = `<span>${tpl(f.label, n)}</span>`;
      const inp = document.createElement('input'); inp.value = e.item.fields[f.key] ?? f.def; inp.placeholder = f.def;
      inp.onchange = () => { if (inp.value === f.def || inp.value === '') delete e.item.fields[f.key]; else e.item.fields[f.key] = inp.value; audioDirty = true; save(); drawPreview(); };
      inp.oninput = () => { e.item.fields[f.key] = inp.value; drawPreview(); };
      lab.appendChild(inp); body.appendChild(lab);
    });
    if (!seg.fields.length) body.insertAdjacentHTML('beforeend', '<p class="muted">No text to edit in this one.</p>');
    li.querySelector('.seg-title').onclick = () => e.ok && seekTo(e.start + 0.01);
    li.querySelector('.tog').onclick = () => { body.hidden = !body.hidden; };
    li.querySelector('.up').onclick = () => { if (i > 0) { [S.story[i - 1], S.story[i]] = [S.story[i], S.story[i - 1]]; rebuild(); } };
    li.querySelector('.down').onclick = () => { if (i < S.story.length - 1) { [S.story[i + 1], S.story[i]] = [S.story[i], S.story[i + 1]]; rebuild(); } };
    li.querySelector('.del').onclick = () => { S.story.splice(i, 1); rebuild(); };
    box.appendChild(li);
  });
}

// "Add segment" picker: each option shows whether it fits at the end of the current story.
$('#add').onclick = () => {
  const dlg = $('#picker'), list = $('#picker-list'); list.innerHTML = ''; const n = namesFor();
  const pos = $('#add-pos'); pos.innerHTML = `<option value="${S.story.length}">At the end</option>` +
    S.story.map((it, i) => `<option value="${i}">Before ${i + 1}. ${SEGMENTS[it.id].name}</option>`).join('');
  const refresh = () => {
    list.innerHTML = ''; const at = +pos.value;
    Object.entries(SEGMENTS).forEach(([id, seg]) => {
      const trial = S.story.slice(0, at).concat([{ id, fields: {} }]);
      const res = analyse(trial, n).at(-1);
      const b = document.createElement('button'); b.className = 'pick' + (res.ok ? '' : ' no');
      b.innerHTML = `<b>${seg.name}</b><small>${res.ok ? tpl(seg.blurb, n) : 'Can\'t go here: ' + res.why}</small>`;
      b.onclick = () => { if (!res.ok) return; S.story.splice(at, 0, { uid: uid++, id, fields: {} }); dlg.close(); rebuild(); };
      list.appendChild(b);
    });
  };
  pos.onchange = refresh; refresh(); dlg.showModal();
};
$('#picker-close').onclick = () => $('#picker').close();
$('#reset').onclick = () => { if (confirm('Reset the story and all text to the default?')) { S.story = DEFAULT_STORY.map(id => ({ uid: uid++, id, fields: {} })); S.names = { ...NAME_ROLES }; rebuild(); } };

// ---------- export ----------
let abort = null;
$('#export').onclick = async () => {
  if (abort) { abort.abort(); return; }
  pause(); abort = new AbortController();
  const btn = $('#export'), bar = $('#bar'), out = $('#out');
  btn.textContent = 'Cancel'; out.innerHTML = ''; bar.hidden = false;
  try {
    const blob = await exportVideo({ drawAt, duration, audio: getAudio(), signal: abort.signal, onProgress: p => { bar.value = p; } });
    const url = URL.createObjectURL(blob), ext = blob.type.includes('mp4') ? 'mp4' : 'webm';
    const name = `${(S.names.hero || 'fordesi').replace(/[^\w -]/g, '').trim() || 'fordesi'}.${ext}`;
    out.innerHTML = `<video src="${url}" controls playsinline></video><a class="btn" download="${name}" href="${url}">Download ${ext.toUpperCase()}</a>`;
    if (navigator.canShare?.({ files: [new File([blob], name, { type: blob.type })] })) {
      const sh = document.createElement('button'); sh.className = 'btn ghost'; sh.textContent = 'Share';
      sh.onclick = () => navigator.share({ files: [new File([blob], name, { type: blob.type })] }).catch(() => { }); out.appendChild(sh);
    }
  } catch (e) {
    if (e.name !== 'AbortError') { console.error(e); out.textContent = 'Export failed: ' + e.message; }
  } finally { abort = null; btn.textContent = 'Make the video'; bar.hidden = true; }
};

// ---------- start ----------
document.fonts.load('48px "Bangers"').catch(() => { }).then(() => document.fonts.load('600 40px "Fredoka"')).catch(() => { }).finally(() => { rebuild(); });
window.__fordesi = { S, drawAt: (ctx, t) => drawAt(ctx, t), get plan() { return plan; }, get duration() { return duration; } };
