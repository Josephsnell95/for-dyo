// Story segments. Each one declares:
//   roles     – cast members it draws (the uploads screen only asks for roles the story uses)
//   requires  – story state it needs; returns a reason string if it can't play here
//   apply     – how it changes the story state for the segments after it
//   fields    – editable text, with {hero} {me} {jester} {boss} placeholders
//   mood/sfx  – music bed and timed sound cues
//   draw      – renders one frame at time t (seconds into the segment)
import {
  W, H, CH, cl, eo, ei, eb, lerp, fade, rng, put, putC, lying, carry, text, caption, flash, band, ring,
  dizzy, sweat, heart, slash, dmg, shake, star, FONT_IMPACT, FONT_CAP,
} from './engine.js';

export const INITIAL_STATE = { meDown: false, jesterDown: false, heroHere: false, carrying: false, bossBeaten: false };

const need = (cond, why) => (cond ? null : why);

function bgScene(ctx, A) { ctx.drawImage(A.bg, 0, 0); }
function fallen(ctx, A, st, x = 360, ground = 1100) {
  if (st.jesterDown && A.jester) lying(ctx, A.jester, x + 210, ground - 40, { h: CH * 0.9 });
  lying(ctx, A.carried, x, ground);
}

export const SEGMENTS = {
  cold_open: {
    name: 'Cold open', blurb: 'Black screen, typed narration.', roles: [], dur: 3.5, mood: 'none',
    fields: [{ key: 'l1', label: 'Line 1', def: 'One adventurer.' }, { key: 'l2', label: 'Line 2', def: 'One dungeon.' }, { key: 'l3', label: 'Line 3', def: 'Zero clears.' }],
    requires: () => null, apply: () => {},
    sfx: F => [F.l1, F.l2, F.l3].flatMap((s, i) => Array.from({ length: s.length }, (_, j) => [[0.2, 1.1, 2.0][i] + 0.6 * j / s.length, 'blip'])),
    draw(ctx, t, A, F) {
      ctx.fillStyle = '#05050c'; ctx.fillRect(0, 0, W, H);
      [[F.l1, 0.2], [F.l2, 1.1], [F.l3, 2.0]].forEach(([s, t0], i) => {
        const n = Math.floor(s.length * cl((t - t0) / 0.6));
        if (n) text(ctx, W / 2, 520 + i * 80, s.slice(0, n), { size: 54, fill: i < 2 ? '#e6ebff' : '#ff7878', stroke: 0, weight: 700 });
      });
      flash(ctx, (t - 3.1) / 0.4, '0,0,0');
    },
  },

  title: {
    name: 'Title card', blurb: 'Your title on a red brush band.', roles: ['background'], dur: 2.6, mood: 'comic',
    fields: [{ key: 'title', label: 'Title', def: 'The Carry' }, { key: 'sub', label: 'Subtitle', def: 'A   G U I L D   S T O R Y' }],
    requires: () => null, apply: () => {}, sfx: () => [[0.25, 'thud', 70]],
    draw(ctx, t, A, F) {
      ctx.drawImage(A.bgBlur, 0, 0);
      band(ctx, 560, 160, 'rgba(150,25,60,0.92)', t / 0.35, 40);
      if (t > 0.25) text(ctx, W / 2, 572, F.title, { size: 50 + 80 * eb((t - 0.25) / 0.5), font: FONT_IMPACT, fill: '#ffe296', sf: '#3c0a14', stroke: 7 });
      if (t > 0.9) text(ctx, W / 2, 760, F.sub, { size: 22, stroke: 0, alpha: cl((t - 0.9) / 0.4), weight: 700, fill: '#e6ebff' });
      flash(ctx, (t - 2.3) / 0.3, '0,0,0');
    },
  },

  wipe_montage: {
    name: 'Wipe montage', blurb: '{me} fails three times: swarmed, flattened by the boss, then trips over nothing.',
    roles: ['carried', 'minion', 'boss', 'background'], dur: 6.1, mood: 'comic',
    fields: [{ key: 'a1', label: 'Attempt numbers', def: '3, 29, 42' }, { key: 'boast', label: 'Opening boast', def: 'ez' }, { key: 'trip', label: 'Third fail note', def: '(no enemies present)' }],
    requires: () => null, apply: st => { st.meDown = true; },
    sfx: () => [[1.5, 'thud', 90], [1.75, 'wahwah'], [2.6 + 0.6, 'swish'], [2.6 + 0.9, 'boom', 0.8], [4.5 + 0.6, 'bonk'], [4.5 + 0.85, 'thud', 60]],
    draw(ctx, t, A, F) {
      const nums = F.a1.split(',').map(s => s.trim()).concat(['?', '?', '?']);
      if (t < 2.6) return wipeBeat(ctx, t, A, F, nums[0], 'walk');
      if (t < 4.5) return wipeBeat(ctx, t - 2.6, A, F, nums[1], 'boss');
      return wipeBeat(ctx, t - 4.5, A, F, nums[2], 'trip');
    },
  },

  rock_bottom: {
    name: 'Rock bottom', blurb: '{me} face-down, dizzy, minions circling.', roles: ['carried', 'minion', 'background'], dur: 3.2, mood: 'sad',
    fields: [{ key: 'cap', label: 'Caption', def: '…' }],
    requires: st => need(st.meDown, '{me} has to be down first'), apply: () => {}, sfx: () => [],
    draw(ctx, t, A, F, st) {
      bgScene(ctx, A);
      const spots = i => { const a = t * 0.5 + i * Math.PI / 3; return [360 + 270 * Math.cos(a), 1000 + 160 * Math.sin(a), Math.cos(a) > 0]; };
      for (let i = 0; i < 6; i++) { const [x, y, f] = spots(i); if (y < 1000) put(ctx, A.minion, x, y, { h: 120, flip: f }); }
      fallen(ctx, A, st, 360, 1080);
      dizzy(ctx, 250, 950, t);
      for (let i = 0; i < 6; i++) { const [x, y, f] = spots(i); if (y >= 1000) put(ctx, A.minion, x, y, { h: 120, flip: f }); }
      caption(ctx, F.cap, fade(t, 3.2), 1150, 60);
    },
  },

  call_help: {
    name: 'Call for help', blurb: 'Guild chat messages type out.', roles: ['carried', 'background'], dur: 3.5, mood: 'sad',
    fields: [{ key: 'm1', label: 'First message', def: 'can i get a carry pls' }, { key: 'm2', label: 'Second message', def: 'please' }, { key: 'reply', label: 'Reply (from {hero})', def: 'omw' }],
    requires: st => need(st.meDown, '{me} has to be down first'), apply: () => {},
    sfx: () => [0.2, 1.3, 2.2].flatMap(t0 => Array.from({ length: 10 }, (_, k) => [t0 + 0.045 * k, 'blip', 1800])),
    draw(ctx, t, A, F, st) {
      ctx.drawImage(A.bgDark, 0, 0);
      ctx.save(); ctx.globalAlpha = 0.6; lying(ctx, A.carried, 360, 1060, { shadow: false }); ctx.restore();
      text(ctx, W / 2, 330, 'GUILD CHAT', { size: 26, stroke: 0, fill: '#ffd278', weight: 700 });
      const lines = [[`[Guild] ${F.me}: ${F.m1}`, 0.2, '#c8dcff'], [`[Guild] ${F.me}: ${F.m2}`, 1.3, '#c8dcff'], [`[Guild] ${F.hero}: ${F.reply}`, 2.2, '#ffd782']];
      lines.forEach(([s, t0, col], i) => {
        if (t < t0) return;
        const k = eo((t - t0) / 0.25), y = 420 + i * 120 + (1 - k) * 40;
        ctx.save(); ctx.globalAlpha = k; ctx.fillStyle = 'rgba(20,30,70,0.9)'; ctx.strokeStyle = col; ctx.lineWidth = 3;
        ctx.beginPath(); ctx.roundRect(40, y, W - 80, 90, 22); ctx.fill(); ctx.stroke(); ctx.restore();
        const n = Math.floor(s.length * cl((t - t0) / 0.45));
        text(ctx, 66, y + 26, s.slice(0, n), { size: 30, align: 'left', stroke: 0, fill: col, weight: 600 });
      });
      flash(ctx, (t - 3.3) / 0.2, '0,0,0');
    },
  },

  jester_attempt: {
    name: 'Jester attempt', blurb: '{jester} struts in to carry, and gets wiped too.', roles: ['jester', 'carried', 'minion', 'background'], dur: 4.2, mood: 'comic',
    fields: [{ key: 'boast', label: '{jester} says', def: 'I got this.' }, { key: 'fail', label: 'Fail caption', def: 'DOUBLE WIPE' }],
    requires: st => need(st.meDown, '{me} has to be down first') || need(!st.heroHere, 'only before {hero} arrives') || need(!st.jesterDown, '{jester} is already down'),
    apply: st => { st.jesterDown = true; },
    sfx: () => [[1.5, 'swish', 0.6], [1.75, 'bonk'], [2.3, 'thud', 90], [2.55, 'wahwah']],
    draw(ctx, t, A, F) {
      bgScene(ctx, A);
      lying(ctx, A.carried, 300, 1100);
      const jx = lerp(800, 480, eo(t / 1.0)), strut = t < 1.2 ? Math.abs(Math.sin(t * 9)) * 10 : 0;
      // minions pounce at 2.0
      const sp = [[90, 760, false], [630, 760, true], [80, 1040, false], [640, 1040, true]];
      if (t < 2.3) {
        if (t < 1.5) put(ctx, A.jester, jx, 1000 - strut, { ang: t < 1.2 ? 6 * Math.sin(t * 9) : 0 });
        else { // tries to lift, strains, nothing happens
          const u = t - 1.5;
          put(ctx, A.jester, 480 + Math.sin(u * 60) * 4, 1000, { sq: 1 - 0.08 * Math.abs(Math.sin(u * 8)) });
          sweat(ctx, 560, 680);
          text(ctx, 560, 600, '!?', { size: 60, font: FONT_IMPACT });
        }
        if (t > 0.5 && t < 1.5) text(ctx, jx, 560, F.boast, { size: 40, weight: 700 });
      } else {
        const u = eo((t - 2.3) / 0.3);
        if (u < 1) putC(ctx, A.jester, 480, 1000 - CH / 2, { ang: -90 * u });
        else lying(ctx, A.jester, 510, 1060, { h: CH * 0.9 });
        dizzy(ctx, 420, 920, t);
      }
      sp.forEach(([x, y, f], i) => {
        const u = eo((t - 1.9 - i * 0.05) / 0.35);
        put(ctx, A.minion, lerp(x, 480 + (x < 360 ? -90 : 90), u * 0.6), lerp(y, 980, u * 0.5), { h: 120, flip: f });
      });
      if (t > 2.3 && t < 2.42) flash(ctx, 0.55, '255,40,40');
      if (t > 2.6) {
        const k = eb((t - 2.6) / 0.3);
        ctx.fillStyle = `rgba(60,0,10,${0.43 * cl((t - 2.6) / 0.2)})`; ctx.fillRect(0, 0, W, H);
        text(ctx, W / 2, 470, F.fail, { size: 110 * k, font: FONT_IMPACT, fill: '#ff505a', stroke: 8 });
      }
    },
  },

  hero_entrance: {
    name: 'Hero entrance', blurb: '{hero} slams down on a beam of light; minions go flying.', roles: ['hero', 'carried', 'minion', 'background'], dur: 2.4, mood: 'hero',
    fields: [], requires: st => need(st.meDown, '{me} has to be down first') || need(!st.heroHere, '{hero} is already here'),
    apply: st => { st.heroHere = true; }, sfx: () => [[0, 'riser', 0.85], [0.85, 'boom', 1.1]],
    draw(ctx, t, A, F, st) {
      const LAND = 0.85; ctx.save(); shake(ctx, t > LAND ? 22 * (1 - cl((t - LAND) / 0.4)) : 0, t);
      bgScene(ctx, A);
      [[150, 760, false], [590, 760, true], [100, 1180, false], [640, 1180, true]].forEach(([x, y, f]) => {
        const u = (t - LAND) / 0.7;
        if (u > 0) {
          const dx = (x - 360) * 1.6 * eo(u), dy = (y - 1050) * 1.2 * eo(u) - 300 * Math.sin(Math.PI * cl(u));
          put(ctx, A.minion, x + dx, y + dy, { h: 120, flip: f, ang: 360 * eo(u) * (f ? -1 : 1), shadow: u < 0.2 });
        } else put(ctx, A.minion, x, y, { h: 120, flip: f });
      });
      fallen(ctx, A, st, 230, 1150);
      if (t < LAND + 0.3) {
        const a = 0.8 * Math.min(cl(t / 0.3), cl((LAND + 0.3 - t) / 0.3));
        const g = ctx.createLinearGradient(320, 0, 640, 0);
        g.addColorStop(0, 'rgba(255,235,190,0)'); g.addColorStop(0.5, `rgba(255,235,190,${a})`); g.addColorStop(1, 'rgba(255,235,190,0)');
        ctx.fillStyle = g; ctx.beginPath(); ctx.moveTo(410, 0); ctx.lineTo(550, 0); ctx.lineTo(640, 1020); ctx.lineTo(320, 1020); ctx.fill();
      }
      const yy = t < LAND ? lerp(-50, 980, ei(t / LAND)) : 980;
      const sq = t >= LAND && t < LAND + 0.25 ? 1 - 0.25 * Math.sin(Math.PI * (t - LAND) / 0.25) : 1;
      put(ctx, A.hero, 480, yy, { sq, shadow: t > LAND * 0.6 });
      if (t >= LAND && t < LAND + 0.1) flash(ctx, 0.8, '255,250,230');
      ring(ctx, 480, 975, (t - LAND) / 0.6);
      if (t > LAND) { ctx.save(); ctx.globalAlpha = 1 - cl((t - LAND) / 0.6); ctx.drawImage(A.speed, 0, 0); ctx.restore(); }
      if (t > LAND + 1.0) text(ctx, 560, 560, '…', { size: 60, weight: 700 });
      ctx.restore();
    },
  },

  hero_intro: {
    name: 'Hero intro card', blurb: 'Anime-style name card for {hero}.', roles: ['hero', 'background'], dur: 2.0, mood: 'hero',
    fields: [{ key: 'tag', label: 'Tagline', def: 'Guild leader. Professional carrier.' }],
    requires: st => need(st.heroHere, '{hero} has to arrive first'), apply: () => {}, sfx: () => [[0, 'swish', 0.6], [0.2, 'thud', 110]],
    draw(ctx, t, A, F) { introCard(ctx, t, A, A.hero, F.hero.toUpperCase(), F.tag, 'rgba(215,165,50,0.94)', '#3c1e05', true); },
  },

  pickup: {
    name: 'The pickup', blurb: '"YOINK": {hero} tucks {me} under one arm.', roles: ['hero', 'carried', 'background'], dur: 2.4, mood: 'hero',
    fields: [{ key: 'yoink', label: 'Sound word', def: 'YOINK' }],
    requires: st => need(st.heroHere, '{hero} has to be here') || need(st.meDown && !st.carrying, '{me} has to be on the floor'),
    apply: st => { st.carrying = true; st.meDown = false; }, sfx: () => [[0.85, 'swish', 0.9], [1.12, 'bonk']],
    draw(ctx, t, A, F, st) {
      bgScene(ctx, A);
      if (st.jesterDown && A.jester) lying(ctx, A.jester, 560, 1180, { h: CH * 0.9 });
      const JX = 300, JG = 1080;
      if (t < 0.9) {
        lying(ctx, A.carried, JX, JG);
        put(ctx, A.hero, lerp(560, 470, eo(t / 0.9)), 1000 - Math.abs(Math.sin(t * 9)) * 8);
        dizzy(ctx, 190, 960, t);
      } else if (t < 1.15) {
        const u = eo((t - 0.9) / 0.25), cw = A.carried.width * CH / A.carried.height;
        put(ctx, A.hero, 470, 1000);
        putC(ctx, A.carried, lerp(JX, 470 + 0.29 * CH, u), lerp(JG - cw / 2, 1000 - 0.40 * CH, u), { h: lerp(CH, CH * 0.8, u), ang: lerp(-90, 95 + 360, u) });
        ctx.drawImage(A.speed, 0, 0);
      } else { carry(ctx, A, 470, 1000, t); sweat(ctx, 470 + 0.29 * CH + 60, 1000 - 0.40 * CH - 60); }
      if (t > 0.9) text(ctx, W / 2, 330, F.yoink, { size: 130 * eb((t - 0.9) / 0.3), font: FONT_IMPACT, fill: '#ffe65a', sf: '#5a1e0a', stroke: 9 });
    },
  },

  carry_run: {
    name: 'Carry run', blurb: '{hero} runs through the horde, {me} still under one arm.', roles: ['hero', 'carried', 'minion', 'background'], dur: 5.6, mood: 'hero',
    fields: [{ key: 'c1', label: 'Caption 1', def: 'I am being carried.' }, { key: 'c2', label: 'Caption 2', def: "{hero} hasn't even put me down." }],
    requires: st => need(st.carrying, 'someone has to be carried'), apply: () => {},
    sfx: () => SPAWN.flatMap(([t0]) => [[t0 + 0.4, 'swish', 0.5], [t0 + 0.45, 'thud', 140]]),
    draw(ctx, t, A, F) {
      const span = A.tall.height - H - 10, off = Math.floor((t * 420) % span);
      ctx.save(); shake(ctx, 6, t);
      ctx.drawImage(A.tall, 0, span - off, W, H, 0, 0, W, H);
      const cx = 360, feet = 1040, flying = [];
      SPAWN.forEach(([t0, side], i) => {
        const hit = t0 + 0.45; if (t < t0) return;
        if (t < hit) { const u = (t - t0) / 0.45; put(ctx, A.minion, lerp(360 + side * 420, cx + side * 150, eo(u)), lerp(500, 900, u), { h: 120, flip: side > 0 }); }
        else { const u = (t - hit) / 0.8; if (u < 1) flying.push([i, u, cx + side * (150 + 500 * u), 900 - 700 * u + 500 * u * u, side]); }
      });
      carry(ctx, A, cx, feet, t, 1.6, Math.abs(Math.sin(t * 10)) * 18);
      flying.forEach(([i, u, x, y, side]) => {
        put(ctx, A.minion, x, y, { h: 120, flip: side > 0, ang: 720 * u * side, shadow: false });
        slash(ctx, cx + side * 120, 800, u * 2.2, side > 0 ? 0 : 180, COLS[i % 4]);
        dmg(ctx, x, y - 200, DMG[i], u, ['#ffc83c', '#ff78c8', '#78e6ff', '#96ff8c'][i % 4]);
      });
      if (SPAWN.some(([t0]) => t >= t0 + 0.45 && t < t0 + 0.5)) flash(ctx, 0.25);
      ctx.globalAlpha = 0.35; ctx.drawImage(A.speed, 0, 0); ctx.globalAlpha = 1;
      if (t > 0.6 && t < 3.2) caption(ctx, F.c1, fade(t - 0.6, 2.2));
      if (t > 3.2) caption(ctx, F.c2, fade(t - 3.2, 2.0), 1110, 38);
      ctx.restore();
    },
  },

  boss_intro: {
    name: 'Boss intro card', blurb: 'Name card for {boss}.', roles: ['boss', 'background'], dur: 1.9, mood: 'hero',
    fields: [{ key: 'tag', label: 'Tagline', def: 'Has wiped {me} 42 times.' }],
    requires: st => need(!st.bossBeaten, '{boss} is already beaten'), apply: () => {}, sfx: () => [[0, 'swish', 0.6], [0.25, 'thud', 45]],
    draw(ctx, t, A, F) { introCard(ctx, t, A, A.boss, F.boss.toUpperCase(), F.tag, 'rgba(150,20,60,0.94)', '#3c0a14', false); },
  },

  finishing_blow: {
    name: 'Finishing blow', blurb: 'Leap, anime impact frame, 999,999,999, the boss shatters.', roles: ['hero', 'boss', 'background'], dur: 3.4, mood: 'hero',
    fields: [{ key: 'num', label: 'Damage number', def: '999,999,999' }, { key: 'crit', label: 'Shout', def: 'CRITICAL!' }],
    requires: st => need(st.heroHere, '{hero} has to be here') || need(!st.bossBeaten, '{boss} is already beaten'),
    apply: st => { st.bossBeaten = true; }, sfx: () => [[0.5, 'riser', 0.7], [1.2, 'boom', 1.5]],
    draw(ctx, t, A, F, st) {
      const LEAP = 0.5, HIT = 1.2, bx = 360, bfeet = 640, [bw, bh] = A.bossSize;
      ctx.save(); shake(ctx, t > HIT ? 26 * (1 - cl((t - HIT) / 0.6)) : 0, t);
      bgScene(ctx, A);
      if (t < HIT + 0.2) put(ctx, A.boss, bx, bfeet + 6 * Math.sin(t * 3), { h: 500, shw: 380 });
      else {
        const u = t - HIT - 0.2;
        A.shards.forEach(s => {
          const x = bx - bw / 2 + s.px + s.vx * 600 * u, y = bfeet - bh + s.py + s.vy * 700 * u + 900 * u * u;
          if (y < H) { ctx.save(); ctx.translate(x + s.p.width / 2, y + s.p.height / 2); ctx.rotate(s.va * u * Math.PI / 180); ctx.drawImage(s.p, -s.p.width / 2, -s.p.height / 2); ctx.restore(); }
        });
      }
      const y = t < LEAP ? 1080 : t < HIT + 0.4 ? lerp(1080, 560, eo((t - LEAP) / (HIT - LEAP))) : lerp(560, 1080, eo((t - HIT - 0.4) / 0.4));
      if (st.carrying) carry(ctx, A, 360, y, t, 2.0); else put(ctx, A.hero, 360, y);
      ctx.restore();
      if (t > HIT - 0.12 && t < HIT) impactFrame(ctx, A);
      if (t >= HIT && t < HIT + 0.12) flash(ctx, 0.95);
      slash(ctx, bx, 420, (t - HIT) / 0.6, 30, '255,120,220', 320);
      slash(ctx, bx, 440, (t - HIT - 0.08) / 0.6, 210, '150,200,255', 300);
      ring(ctx, bx, 480, (t - HIT) / 0.7, 520);
      if (t > HIT) {
        text(ctx, W / 2, 230 - 40 * cl((t - HIT) / 2), F.num, { size: 110 * eb((t - HIT) / 0.35), font: FONT_IMPACT, fill: '#ffd75a', sf: '#5a1e1e', stroke: 8 });
        if (t > HIT + 0.3) text(ctx, W / 2, 360, F.crit, { size: 50, font: FONT_IMPACT });
      }
    },
  },

  victory: {
    name: 'Victory', blurb: 'VICTORY banner; {me} gets dropped face-first.', roles: ['hero', 'carried', 'background'], dur: 3.6, mood: 'fanfare',
    fields: [{ key: 'word', label: 'Banner', def: 'VICTORY' }, { key: 'cap', label: 'Caption', def: '10/10. Would be carried again.' }],
    requires: st => need(st.heroHere, '{hero} has to be here'), apply: st => { if (st.carrying) { st.carrying = false; st.meDown = true; } },
    sfx: () => [[1.35, 'bonk']],
    draw(ctx, t, A, F, st) {
      bgScene(ctx, A);
      put(ctx, A.hero, 250, 1000);
      const DROP = 1.0;
      if (st.carrying) {
        if (t < DROP) putC(ctx, A.carried, 250 + 0.29 * CH, 1000 - 0.40 * CH + 6 * Math.sin(t * 9), { h: CH * 0.8, ang: 95 });
        else {
          const u = (t - DROP) / 0.35, cw = A.carried.width * CH / A.carried.height;
          const bump = t > DROP + 0.35 ? 18 * Math.sin(Math.PI * cl((t - DROP - 0.35) / 0.25)) : 0;
          if (u < 1) putC(ctx, A.carried, 520, lerp(1000 - 0.40 * CH, 1090 - cw / 2, ei(u)), { h: CH * 0.8, ang: 95 });
          else { lying(ctx, A.carried, 520, 1090 - bump); dizzy(ctx, 400, 1010, t); }
          if (t >= DROP + 0.35 && t < DROP + 0.45) flash(ctx, 0.3);
        }
      } else put(ctx, A.carried, 520, 1010);
      band(ctx, 360, 170, 'rgba(220,170,50,0.9)', t / 0.3, 40);
      text(ctx, W / 2, 372, F.word, { size: 120 * eb(t / 0.4), font: FONT_IMPACT, sf: '#6e3c0a', stroke: 8 });
      if (t > 1.6) caption(ctx, F.cap, fade(t - 1.6, 1.8), 1150, 38);
    },
  },

  heart_eyes: {
    name: 'Heart eyes', blurb: '{me} gazes at {hero} with heart eyes. "my hero"', roles: ['hero', 'carried'], dur: 3.4, mood: 'love',
    fields: [{ key: 'title', label: 'Title', def: '♥  my hero  ♥' }],
    requires: st => need(st.heroHere, '{hero} has to be here'), apply: () => {},
    sfx: () => Array.from({ length: 6 }, (_, k) => [[0.15 + k * 0.625, 'thud', 55], [0.33 + k * 0.625, 'thud', 50]]).flat(),
    draw(ctx, t, A, F) { heartScene(ctx, t, A, F); },
  },

  thanks: {
    name: 'Thank-you message', blurb: 'Your own words, on screen.', roles: ['background'], dur: 3.6, mood: 'bells',
    fields: [{ key: 'l1', label: 'Line 1', def: 'Thanks for every carry' }, { key: 'l2', label: 'Line 2', def: 'this year, {hero}.' },
      { key: 'l3', label: 'Small line 1', def: "I'd still be on attempt #43" }, { key: 'l4', label: 'Small line 2', def: 'without you.' }],
    requires: () => null, apply: () => {}, sfx: () => [],
    draw(ctx, t, A, F) {
      ctx.drawImage(A.bgDark, 0, 0);
      const a = fade(t, 3.6, 0.4, 0.4);
      [[F.l1, 46, true], [F.l2, 46, true], [F.l3, 32, false], [F.l4, 32, false]].forEach(([s, size, big], i) => {
        text(ctx, W / 2, 470 + i * 80 + (i > 1 ? 30 : 0), s, { size, alpha: a * cl((t - 0.2 - i * 0.5) / 0.4), weight: 700, stroke: big ? 5 : 3 });
      });
    },
  },

  end_card: {
    name: 'End card', blurb: 'Snowy closing card with everyone together.', roles: ['hero', 'carried', 'background'], dur: 4.8, mood: 'bells',
    fields: [{ key: 'l1', label: 'Line 1', def: 'Merry Christmas,' }, { key: 'l2', label: 'Big name', def: '{hero}' }, { key: 'l3', label: 'Sign-off', def: '— from {me}' },
      { key: 'snow', label: 'Snow (yes/no)', def: 'yes' }],
    requires: () => null, apply: () => {}, sfx: () => [],
    draw(ctx, t, A, F) {
      ctx.drawImage(A.bgNight, 0, 0);
      const g = ctx.createRadialGradient(360, 930, 10, 360, 930, 300); g.addColorStop(0, 'rgba(255,210,140,0.35)'); g.addColorStop(1, 'rgba(255,210,140,0)');
      ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
      put(ctx, A.carried, 250, 1050 - Math.abs(Math.sin(t * 4)) * 8);
      put(ctx, A.hero, 470, 1050 - Math.abs(Math.sin(t * 4 + 1)) * 8);
      if (t > 0.3) {
        const k = eb((t - 0.3) / 0.5);
        text(ctx, W / 2, 260, F.l1, { size: 62 * k, weight: 700 });
        text(ctx, W / 2, 340, F.l2, { size: 104 * k, font: FONT_IMPACT, fill: '#ffd278', sf: '#641e28', stroke: 8 });
      }
      if (t > 1.0) text(ctx, W / 2, 500, F.l3, { size: 32, alpha: cl((t - 1.0) / 0.5), weight: 700, stroke: 4 });
      if (!/^n/i.test(F.snow)) {
        ctx.fillStyle = 'rgba(255,255,255,0.9)';
        for (let i = 0; i < 160; i++) {
          const r = rng(i + 11), x = r() * W, y0 = r() * H, s = 2 + r() * 4, sp = 40 + r() * 80;
          ctx.beginPath(); ctx.arc(x + 15 * Math.sin(t + y0), (y0 + sp * t) % H, s, 0, Math.PI * 2); ctx.fill();
        }
      }
      flash(ctx, (t - 4.2) / 0.6, '0,0,0');
    },
  },
};

const SPAWN = [[0.3, -1], [0.8, 1], [1.3, -1], [1.7, 1], [2.1, -1], [2.5, 1], [2.9, -1], [3.2, 1], [3.5, -1], [3.8, 1], [4.1, -1], [4.4, 1], [4.7, -1]];
const DMG = ['1,204K', '988K', '2,310K', '1,777K', '3,050K', '864K', '2,222K', '4,019K', '1,350K', '5,503K', '2,987K', '6,666K', '9,001K'];
const COLS = ['255,200,60', '255,120,200', '120,230,255', '150,255,140'];

function wipeBeat(ctx, t, A, F, attempt, style) {
  const hit = { walk: 1.5, boss: 0.9, trip: 0.6 }[style];
  ctx.save(); shake(ctx, t > hit ? 18 * (1 - cl((t - hit) / 0.3)) : 0, t);
  bgScene(ctx, A);
  const jx = style === 'walk' ? lerp(120, 360, eo(t / 1.2)) : 360;
  if (style === 'boss') put(ctx, A.boss, 360, 640 + (t > 0.5 ? 40 * eo((t - 0.5) / 0.3) : 0), { h: 500, shw: 420 });
  if (style === 'walk') [[90, 760], [630, 760], [80, 1040], [640, 1040]].forEach(([sx, sy], i) => {
    const u = eo((t - 1.1 - i * 0.05) / 0.35);
    put(ctx, A.minion, lerp(sx, jx + (sx < 360 ? -60 : 60), u * 0.55), lerp(sy, 960, u * 0.5), { h: 120, flip: sx > 360 });
  });
  if (t < hit) {
    const bob = style === 'walk' ? Math.abs(Math.sin(t * 8)) * 10 : 0;
    put(ctx, A.carried, jx, 1010 - bob, { ang: style === 'walk' ? 8 * Math.sin(t * 8) : 0 });
    if (style === 'walk' && t > 0.5) text(ctx, jx + 120, 560, F.boast, { size: 40, weight: 700 });
    if (style === 'trip') text(ctx, W / 2, 300, F.trip, { size: 30, weight: 700 });
  } else {
    const u = eo((t - hit) / 0.25), x = jx + (style !== 'trip' ? 30 * u : 0);
    if (u < 1) putC(ctx, A.carried, x, 1010 - CH / 2, { ang: -90 * u });
    else lying(ctx, A.carried, x, 1040);
    dizzy(ctx, x - 110, 930, t);
  }
  ctx.restore();
  if (t > hit && t < hit + 0.12) flash(ctx, 0.55, '255,40,40');
  if (t > hit + 0.25) {
    const k = eb((t - hit - 0.25) / 0.3);
    ctx.fillStyle = `rgba(60,0,10,${0.43 * cl((t - hit - 0.25) / 0.2)})`; ctx.fillRect(0, 0, W, H);
    text(ctx, W / 2, 470, 'DEFEATED', { size: 110 * k, font: FONT_IMPACT, fill: '#ff505a', stroke: 8 });
    text(ctx, W / 2, 610, `Attempt #${attempt}`, { size: 40, alpha: cl((t - hit - 0.4) / 0.2), weight: 700, stroke: 5 });
  }
}

function introCard(ctx, t, A, img, name, tag, col, sf, crop) {
  ctx.drawImage(A.mono, 0, 0); ctx.drawImage(A.speed, 0, 0);
  const k = eo(t / 0.25), off = (1 - k) * W;
  ctx.save();
  ctx.beginPath(); ctx.moveTo(70 + off, 110); ctx.lineTo(W - 40 + off, 60); ctx.lineTo(W - 70 + off, 880); ctx.lineTo(40 + off, 920); ctx.closePath();
  ctx.fillStyle = crop ? '#ffebcd' : 'rgba(0,0,0,0)'; ctx.fill(); ctx.clip();
  if (crop) { // head-and-shoulders close-up
    const sh = img.height * 0.62, h = 760, w = img.width * h / sh;
    ctx.drawImage(img, 0, 0, img.width, sh, (W - w) / 2 + off + 20 * t, 130, w, h);
  } else { const h = 820, w = img.width * h / img.height; ctx.drawImage(img, (W - w) / 2 + off + 10 * t, 520 - h / 2, w, h); }
  ctx.restore();
  if (crop) {
    ctx.save(); ctx.strokeStyle = '#fff'; ctx.lineWidth = 8; ctx.beginPath();
    ctx.moveTo(70 + off, 110); ctx.lineTo(W - 40 + off, 60); ctx.lineTo(W - 70 + off, 880); ctx.lineTo(40 + off, 920); ctx.closePath(); ctx.stroke(); ctx.restore();
  }
  band(ctx, 950, 200, col, (t - 0.12) / 0.3);
  if (t > 0.25) {
    text(ctx, 60, 958, name, { size: Math.min(46 + 44 * eb((t - 0.25) / 0.35), 1300 / Math.max(6, name.length)), font: FONT_IMPACT, align: 'left', sf, stroke: 7 });
    text(ctx, 64, 1068, tag, { size: 28, align: 'left', alpha: cl((t - 0.45) / 0.3), weight: 700, stroke: 4 });
  }
  flash(ctx, 0.8 - t / 0.08);
}

function impactFrame(ctx, A) { // black-and-white inverted anime impact frame
  const d = ctx.getImageData(0, 0, W, H), p = d.data;
  for (let i = 0; i < p.length; i += 4) { const g = 255 - (p[i] * 0.3 + p[i + 1] * 0.59 + p[i + 2] * 0.11); p[i] = p[i + 1] = p[i + 2] = g > 150 ? 255 : 0; }
  ctx.putImageData(d, 0, 0); ctx.drawImage(A.speed, 0, 0);
}

function heartScene(ctx, t, A, F) {
  const bg = ctx.createRadialGradient(W / 2, 520, 0, W / 2, 520, 900);
  bg.addColorStop(0, '#ffc8e1'); bg.addColorStop(1, '#d76ea5'); ctx.fillStyle = bg; ctx.fillRect(0, 0, W, H);
  ctx.save(); ctx.fillStyle = 'rgba(255,255,255,0.22)';
  for (let i = 0; i < 14; i++) {
    const a = t * 0.4 + i * 2 * Math.PI / 14;
    ctx.beginPath(); ctx.moveTo(W / 2, 520); ctx.lineTo(W / 2 + 1400 * Math.cos(a - 0.08), 520 + 1400 * Math.sin(a - 0.08)); ctx.lineTo(W / 2 + 1400 * Math.cos(a + 0.08), 520 + 1400 * Math.sin(a + 0.08)); ctx.fill();
  }
  ctx.restore();
  const k = eb(t / 0.4), dy = 6 * Math.sin(t * 3);
  put(ctx, A.hero, 430, 820 + dy + (1 - k) * 60, { h: 700, shadow: false, glow: 'rgba(255,225,150,0.95)' });
  for (let i = 0; i < 10; i++) {
    const a = i * 0.9 + t * 2, x = 430 + 260 * Math.cos(a), y = 450 + 300 * Math.sin(a * 1.3), s = 10 + 8 * Math.abs(Math.sin(t * 5 + i));
    star(ctx, x, y, s, s * 0.3, '#ffffe6');
  }
  for (let i = 0; i < 26; i++) {
    const r = rng(i + 5), x0 = 60 + r() * 600, t0 = r() * 3.4, s = 26 + r() * 44, ph = r() * 6;
    if (t < t0 * 0.3) continue;
    const u = ((t - t0) % 3.4 + 3.4) % 3.4 / 3.4;
    ctx.save(); ctx.globalAlpha = Math.min(1, (1 - u) * 2.5);
    heart(ctx, x0 + 30 * Math.sin(t * 2 + ph), 1250 - 1150 * u, s, `rgb(255,${90 + Math.floor(ph * 10)},150)`, 'rgb(150,20,70)');
    ctx.restore();
  }
  // the friend's head-and-shoulders bust, bottom-left
  const img = A.carried, cropH = img.height * 0.58, bw = 520, bh = cropH * bw / img.width;
  const by = H - bh + 20 + 8 * Math.sin(t * 6);
  ctx.drawImage(img, 0, 0, img.width, cropH, 0, by, bw, bh);
  const eyes = A.eyes || [[0.40, 0.29], [0.62, 0.30]];
  const beat = 1 + 0.18 * Math.max(0, Math.sin(t * 2 * Math.PI * 1.6)) ** 6;
  eyes.forEach(([ex, ey]) => {
    const x = ex * bw, y = by + ey * img.height * bw / img.width, s = 0.11 * bw;
    ctx.fillStyle = 'rgba(255,140,160,0.6)'; ctx.beginPath(); ctx.ellipse(x - s * 0.15, y + s * 0.5, s * 0.4, s * 0.15, 0, 0, Math.PI * 2); ctx.fill();
    heart(ctx, x, y, s * 1.25 * beat, '#ff3c6e', '#6e0a28');
    heart(ctx, x - s * 0.18, y - s * 0.2, s * 0.35, '#ffdce6');
  });
  if (t > 0.5) text(ctx, W / 2, 70, F.title, { size: 64 * eb((t - 0.5) / 0.4), weight: 700, sf: '#aa1e5a', stroke: 7 });
  if (t < 0.12) flash(ctx, 0.8, '255,230,240');
  flash(ctx, (t - 3.1) / 0.3, '0,0,0');
}

// ---------- story utilities ----------
export const DEFAULT_STORY = ['cold_open', 'title', 'wipe_montage', 'rock_bottom', 'call_help', 'hero_entrance', 'hero_intro', 'pickup',
  'carry_run', 'boss_intro', 'finishing_blow', 'victory', 'heart_eyes', 'thanks', 'end_card'];

export const ROLE_INFO = {
  hero: { label: 'Hero', hint: 'The one who does the carrying' },
  carried: { label: 'You (carried)', hint: 'The one who keeps getting wiped' },
  jester: { label: 'Jester', hint: 'Tries to carry. Fails.' },
  minion: { label: 'Minion', hint: 'Small monster, used for the horde' },
  boss: { label: 'Boss', hint: 'The big one' },
  background: { label: 'Background', hint: 'Dungeon floor, as clear as possible (no cut-out)' },
};

export function tpl(s, names) {
  return s.replace(/\{(hero|me|jester|boss)\}/g, (_, k) => names[k] || k);
}

// Walks the story, returning per-segment start state, whether it can play, and timing.
export function analyse(story, names) {
  const st = { ...INITIAL_STATE }; let t = 0;
  return story.map(item => {
    const seg = SEGMENTS[item.id];
    const why = seg.requires(st);
    const entry = { item, seg, state: { ...st }, ok: !why, why: why ? tpl(why, names) : null, start: t };
    if (!why) { seg.apply(st); t += seg.dur; }
    entry.end = t;
    return entry;
  });
}

export function rolesUsed(plan) {
  const r = new Set(); plan.filter(e => e.ok).forEach(e => e.seg.roles.forEach(x => r.add(x))); return r;
}
