// Synthesised score + sound effects. Everything is generated sample by sample, so there is
// no music licensing to worry about. Jingle Bells (1857) is public domain.
import { rng } from './engine.js';

export const SR = 44100;
const hz = n => 440 * 2 ** ((n - 69) / 12);

export function buildAudio(plan, sfxFor) {
  const live = plan.filter(e => e.ok);
  const T = live.length ? live[live.length - 1].end : 1;
  const N = Math.ceil(T * SR) + SR;
  const mus = new Float32Array(N), fx = new Float32Array(N);
  const r = rng(3), noise = () => r() * 2 - 1;

  const add = (buf, t0, len, f) => { const i0 = Math.floor(t0 * SR); for (let i = 0; i < len && i0 + i < N; i++) if (i0 + i >= 0) buf[i0 + i] += f(i / SR, i); };
  const sq = (buf, t0, f, d, g = 0.12, duty = 0.5, dec = 3) => add(buf, t0, d * SR, x => g * (((x * f) % 1) < duty ? 1 : -1) * Math.min(1, x / 0.005) * Math.exp(-x * dec));
  const tri = (buf, t0, f, d, g = 0.15, dec = 2) => add(buf, t0, d * SR, x => g * (2 * Math.abs(2 * ((x * f) % 1) - 1) - 1) * Math.min(1, x / 0.005) * Math.exp(-x * dec));
  const bell = (buf, t0, f, d = 1.6, g = 0.16) => add(buf, t0, d * SR, x => g * Math.exp(-x * 2.5) * (Math.sin(2 * Math.PI * f * x) + 0.4 * Math.sin(2 * Math.PI * 2.76 * f * x) * Math.exp(-x * 4)));
  const seq = (t0, t1, bpm, bass, lead, gb, gl, duty = 0.25) => {
    const beat = 60 / bpm; let i = 0;
    for (let t = t0; t < t1 - 0.01; t += beat / 2, i++) {
      const b = bass[i % bass.length], l = lead[i % lead.length];
      if (b) tri(mus, t, hz(b), beat * 0.95, gb);
      if (l) sq(mus, t, hz(l), beat * 0.9, gl, duty, 5);
    }
  };

  // ---- music: merge neighbouring segments with the same mood into one continuous region
  const regions = [];
  live.forEach(e => {
    const last = regions[regions.length - 1];
    if (last && last.mood === e.seg.mood && Math.abs(last.end - e.start) < 1e-6) last.end = e.end;
    else regions.push({ mood: e.seg.mood, start: e.start, end: e.end });
  });
  regions.forEach(({ mood, start, end }) => {
    if (mood === 'comic') seq(start, end, 140, [45, 0, 52, 0, 45, 0, 52, 0, 41, 0, 48, 0, 43, 0, 50, 0], [69, 72, 76, 72, 69, 72, 76, 74, 65, 69, 72, 69, 67, 71, 74, 71], 0.12, 0.05);
    if (mood === 'hero') seq(start, end, 152, [38, 50, 38, 50, 34, 46, 34, 46, 36, 48, 36, 48, 43, 55, 43, 55], [74, 78, 81, 78, 70, 74, 77, 74, 72, 76, 79, 76, 79, 83, 86, 83], 0.14, 0.06);
    if (mood === 'sad' || mood === 'love') {
      const notes = mood === 'sad' ? [57, 60, 64] : [60, 64, 67], d = end - start;
      add(mus, start, d * SR, x => 0.05 * notes.reduce((s, n) => s + Math.sin(2 * Math.PI * hz(n) * x), 0) * Math.min(1, x / (mood === 'sad' ? 1 : 0.3)) * Math.min(1, (d - x) / 0.4));
      if (mood === 'love') [84, 88, 91, 96, 91, 88, 84, 88, 91, 96, 100, 96].forEach((n, k) => { if (start + 0.05 + k * 0.27 < end) bell(mus, start + 0.05 + k * 0.27, hz(n), 0.9, 0.09); });
    }
    if (mood === 'fanfare') {
      let t = start + 0.05;
      [[72, .14], [72, .14], [72, .14], [72, .42], [68, .42], [70, .42], [72, .28], [70, .14], [72, .9]].forEach(([n, d]) => {
        if (t < end) { sq(mus, t, hz(n), d + 0.1, 0.09, 0.5, 1.5); tri(mus, t, hz(n - 24), d + 0.1, 0.12); } t += d;
      });
    }
    if (mood === 'bells') {
      let t = start + 0.4; const b = 0.3;
      for (const [n, d] of [[76, 1], [76, 1], [76, 2], [76, 1], [76, 1], [76, 2], [76, 1], [79, 1], [72, 1.5], [74, .5], [76, 4],
        [77, 1], [77, 1], [77, 1.5], [77, .5], [77, 1], [76, 1], [76, 1], [76, .5], [76, .5], [76, 1], [74, 1], [74, 1], [76, 1], [74, 2], [79, 2]]) {
        if (t > end - 0.5) break; bell(mus, t, hz(n)); t += d * b;
      }
    }
  });

  // ---- effects
  const SFX = {
    blip: (t, f = 1400) => add(fx, t, 0.05 * SR, x => 0.12 * Math.sin(2 * Math.PI * f * x) * Math.exp(-x * 60)),
    thud: (t, f = 70, d = 0.5, g = 0.8) => add(fx, t, d * SR, x => g * Math.exp(-x * 7) * Math.sin(2 * Math.PI * f * x * (1 - 0.4 * x)) + 0.25 * g * Math.exp(-x * 30) * noise()),
    boom: (t, g = 1) => add(fx, t, 2 * SR, x => g * Math.exp(-x * 2.4) * (0.9 * Math.sin(2 * Math.PI * 42 * x) + 0.6 * noise() * Math.exp(-x * 5))),
    swish: (t, g = 0.5, d = 0.25) => { let lp = 0; add(fx, t, d * SR, x => { lp += 0.12 * (noise() - lp); return g * 4 * lp * Math.sin(Math.PI * x / d); }); },
    riser: (t, d = 0.8, g = 1) => { let lp = 0; add(fx, t, d * SR, x => { lp += 0.2 * (noise() - lp); return g * 3 * lp * (x / d) ** 2; }); },
    bonk: t => { let ph = 0; add(fx, t, 0.3 * SR, x => { ph += 2 * Math.PI * (600 * Math.exp(-x * 8) + 200) / SR; return 0.4 * Math.sin(ph) * Math.exp(-x * 10); }); },
    wahwah: t => {
      [62, 61, 60].forEach((n, i) => sq(fx, t + i * 0.28, hz(n), 0.3, 0.07, 0.5, 2));
      let ph = 0; add(fx, t + 0.84, 0.8 * SR, x => { ph += 2 * Math.PI * hz(59) * (1 + 0.03 * Math.sin(2 * Math.PI * 6 * x)) / SR; return 0.07 * Math.sign(Math.sin(ph)) * Math.exp(-x * 2); });
    },
  };
  live.forEach(e => sfxFor(e).forEach(([t, name, ...args]) => SFX[name] && SFX[name](e.start + t, ...args)));

  // ---- mix: normalise each bus, soft-clip the sum
  const peak = a => { let m = 1e-9; for (let i = 0; i < a.length; i++) m = Math.max(m, Math.abs(a[i])); return m; };
  const pm = peak(mus), pf = peak(fx), out = new Float32Array(Math.ceil(T * SR));
  for (let i = 0; i < out.length; i++) out[i] = Math.tanh((mus[i] / pm * 0.55 + fx[i] / pf * 0.75) * 1.1) * 0.9;
  const buf = new AudioBuffer({ length: out.length, sampleRate: SR, numberOfChannels: 1 });
  buf.copyToChannel(out, 0);
  return buf;
}
