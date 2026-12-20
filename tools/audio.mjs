// The sound track, synthesised from the simulated contacts: every knock is a few damped sines plus a click, coloured by
// the material, rolling is filtered noise that follows the speed, plus the toys' own noises (booms, train, gate).
// What happens far from where the camera looks is quieter. No music. Needs ffmpeg in PATH.
import { writeFile, mkdir, rm } from 'node:fs/promises';
import { execFileSync } from 'node:child_process';
import path from 'node:path';
import { BALL_R, runPoint } from '../src/race/geometry.js';
import { FPS } from './sim.mjs';

/** race – result of simulate(), film – timeline (src/race/time.js): slowed moments sound slower and lower;
 *  camera(t) → { pos, look } (src/race/autocam.js); writes <dir>/<name>.mp3 */
export async function writeAudio(race, film, camera, dir, name) {
  const duration = film.duration;
  const { pos, roll, impacts, course } = race;
  const N = race.order.length;
  const SR = 48000;
  const n = Math.ceil(duration * SR);
  const Lch = new Float32Array(n);
  const Rch = new Float32Array(n);
  let seed = 12345;
  const rnd = () => ((seed = (seed * 1664525 + 1013904223) >>> 0) / 4294967296);

  // the listener is the camera: what happens where it looks is loud, what is out of the picture fades with the distance
  // from there (a wide shot hears more of the course, but from further away), left and right as in the picture
  const ear = Array.from({ length: pos.length }, (_, f) => {
    const { pos: c, look: l } = camera(f / FPS);
    const v = [l.x - c.x, l.y - c.y, l.z - c.z];
    const h = Math.hypot(v[0], v[2]) || 1;
    return { at: [l.x, l.y, l.z], right: [-v[2] / h, v[0] / h], dist: Math.hypot(...v) };
  });
  /** → [pan −0.8…0.8, gain] */
  const hear = (t, x, y, z) => {
    const e = ear[Math.min(ear.length - 1, Math.max(0, Math.round(t * FPS)))];
    const dx = x - e.at[0];
    const dz = z - e.at[2];
    const d = Math.hypot(dx, y - e.at[1], dz);
    const side = (dx * e.right[0] + dz * e.right[1]) / Math.max(0.3, e.dist);
    return [Math.max(-0.8, Math.min(0.8, side * 1.1)), 1 / (1 + (d / Math.max(0.45, e.dist * 0.6)) ** 2) / (1 + (e.dist / 2.2) ** 2)];
  };
  const put = (i, s, pan) => {
    if (i < 0 || i >= n) return;
    Lch[i] += s * Math.cos(((pan + 1) * Math.PI) / 4);
    Rch[i] += s * Math.sin(((pan + 1) * Math.PI) / 4);
  };

  // modal impact: a few damped sines + a short noise click
  const MODES = {
    glass: { f: [3400, 6100, 9300, 12800], d: [0.03, 0.02, 0.012, 0.008], g: [1, 0.75, 0.5, 0.3], click: 0.6, gain: 0.55 },
    wood: { f: [820, 1650, 2700, 4100], d: [0.022, 0.014, 0.009, 0.006], g: [1, 0.55, 0.35, 0.2], click: 0.9, gain: 0.5, thump: 190 },
    metal: { f: [2550, 4180, 7350, 10100], d: [0.35, 0.22, 0.12, 0.07], g: [1, 0.6, 0.4, 0.2], click: 0.5, gain: 0.32 },
    asphalt: { f: [640, 1320, 2150, 3600], d: [0.016, 0.011, 0.008, 0.005], g: [1, 0.6, 0.35, 0.2], click: 0.9, gain: 0.48, thump: 165 },
    rubber: { f: [230, 420, 760], d: [0.045, 0.03, 0.015], g: [1, 0.6, 0.25], click: 0.25, gain: 0.6, thump: 105 }, // tyres: a dull bounce
    cone: { f: [720, 1480, 2300], d: [0.028, 0.018, 0.01], g: [1, 0.7, 0.35], click: 0.5, gain: 0.5 }, // hollow plastic
    prop: { f: [980, 1830, 3100], d: [0.022, 0.013, 0.008], g: [1, 0.6, 0.3], click: 0.7, gain: 0.16 }, // a cone tumbling
    arm: { f: [1700, 3350, 5200], d: [0.03, 0.02, 0.01], g: [1, 0.6, 0.3], click: 0.7, gain: 0.36 }, // boom barrier
    rail: { f: [1900, 3900, 6100], d: [0.02, 0.014, 0.008], g: [1, 0.5, 0.3], click: 0.6, gain: 0.3 }, // wheels over rail joints
    motor: { f: [430, 860, 1290], d: [0.05, 0.03, 0.02], g: [1, 0.5, 0.3], click: 0.2, gain: 0.2 },
    plastic: { f: [1250, 2480, 4600], d: [0.02, 0.013, 0.008], g: [1, 0.6, 0.3], click: 0.8, gain: 0.45 },
    neon: { f: [1180, 2390, 4020, 6300], d: [0.032, 0.02, 0.012, 0.007], g: [1, 0.5, 0.3, 0.15], click: 0.6, gain: 0.45 }, // hard smooth plastic
    plank: { f: [610, 1690, 3300], d: [0.05, 0.022, 0.01], g: [1, 0.4, 0.2], click: 0.45, gain: 0.5, tune: 0.45 }, // loose boards, each with its own note
    felt: { f: [170, 330], d: [0.02, 0.012], g: [1, 0.4], click: 0.12, gain: 0.3 },
    mushroom: { f: [295, 590, 1010], d: [0.06, 0.035, 0.015], g: [1, 0.5, 0.2], click: 0.2, gain: 0.5, thump: 120, tune: 0.25 }, // springy rubber cap
    swing: { f: [410, 870, 1500, 2300], d: [0.045, 0.028, 0.014, 0.008], g: [1, 0.6, 0.3, 0.15], click: 0.6, gain: 0.5, thump: 130 }, // a heavy log
    leaf: { f: [340, 720, 1350], d: [0.016, 0.01, 0.006], g: [1, 0.6, 0.4], click: 0.9, gain: 0.3 }, // a stiff felt leaf
    moss: { f: [240, 510, 980], d: [0.03, 0.018, 0.008], g: [1, 0.5, 0.2], click: 0.35, gain: 0.5, thump: 120 }, // hollow wood under moss
    biscuit: { f: [880, 1790, 2950, 4300], d: [0.03, 0.018, 0.01, 0.006], g: [1, 0.55, 0.3, 0.2], click: 0.8, gain: 0.5, thump: 180, tune: 0.35 }, // crisp, every step a bit different
    sand: { f: [290, 610, 1300], d: [0.012, 0.008, 0.005], g: [1, 0.45, 0.25], click: 0.5, gain: 0.5, thump: 105, tune: 0.3 }, // dry and short
    ice: { f: [1450, 2900, 4700, 6800], d: [0.05, 0.03, 0.018, 0.01], g: [1, 0.6, 0.35, 0.2], click: 0.8, gain: 0.42, thump: 210, tune: 0.15 }, // clear ring
    snow: { f: [210, 420, 900], d: [0.014, 0.009, 0.005], g: [1, 0.4, 0.15], click: 0.25, gain: 0.5, thump: 95, tune: 0.3 }, // dull
    toy: { f: [760, 1580, 2700], d: [0.026, 0.015, 0.008], g: [1, 0.5, 0.25], click: 0.7, gain: 0.45, thump: 150, tune: 0.35 },
    sledge: { f: [430, 980, 1750, 2900], d: [0.03, 0.018, 0.01, 0.006], g: [1, 0.6, 0.3, 0.15], click: 0.7, gain: 0.5, thump: 140, tune: 0.2 },
    jelly: { f: [120, 205, 340], d: [0.09, 0.06, 0.03], g: [1, 0.7, 0.3], click: 0.1, gain: 0.75, thump: 80, tune: 0.2 }, // boing
    gum: { f: [520, 1120, 2100], d: [0.03, 0.017, 0.009], g: [1, 0.5, 0.25], click: 0.5, gain: 0.45, thump: 140, tune: 0.4 },
    rope: { f: [260, 520], d: [0.014, 0.008], g: [1, 0.4], click: 0.3, gain: 0.22 },
    pop: { f: [190, 340, 910], d: [0.035, 0.022, 0.01], g: [1, 0.6, 0.35], click: 1.6, gain: 0.75, thump: 85 }, // party popper
    tick: { f: [520, 1130, 1900], d: [0.008, 0.006, 0.004], g: [1, 0.7, 0.4], click: 0.3, gain: 0.05 }, // a creak is a run of these
    drop: { f: [980, 1510], d: [0.022, 0.012], g: [1, 0.35], click: 0.05, gain: 0.07, tune: 0.9 }, // a splash is a handful of these
  };
  // creaks and splashes are made of many tiny sounds
  const split = (e) => {
    if (e.kind === 'creak') {
      const m = 14;
      return Array.from({ length: m }, (_, i) => ({ ...e, kind: 'tick', t: e.t - 0.12 + 0.24 * (i / m) ** 0.8 + rnd() * 0.004, v: e.v * (0.4 + Math.sin(((i + 0.5) / m) * Math.PI)) }));
    }
    if (e.kind === 'splash') return Array.from({ length: 9 }, (_, i) => ({ ...e, kind: 'drop', t: e.t + i * 0.02 + rnd() * 0.03, v: e.v * (0.3 + rnd()) }));
    return [e];
  };
  const toys = (course.sounds?.(race.t) ?? []).flatMap(split);
  // the party poppers: for the winner and when everybody is home
  const home = race.order.filter((o) => o.finish != null);
  const fq = runPoint(course.finish.run, course.finish.s, 0, 0.03);
  if (home.length && course.poppers !== false) for (const t of [home[0].finish, home.at(-1).finish]) for (const d of [0, 0.045]) toys.push({ t: t + d, kind: 'pop', v: 0.9, x: fq[0], y: fq[1], z: fq[2] + (d ? 0.1 : -0.1) });
  const events = [...impacts, ...toys];
  for (const e of events) {
    const M = MODES[e.kind] ?? MODES.wood;
    const [pan, near] = hear(e.t, e.x, e.y, e.z);
    const amp = near * M.gain * Math.min(1.2, Math.pow(e.v / 0.6, 0.85));
    if (amp < 0.002) continue;
    const i0 = Math.round(film.toFilm(e.t) * SR);
    const slow = film.rate(e.t) ** 0.6;
    const fj = (1 + (rnd() - 0.5) * (M.tune ?? 0.1)) * slow;
    const len = Math.round((Math.max(...M.d) * 6 * SR) / slow);
    for (let k = 0; k < len; k++) {
      const tt = k / SR;
      let s = 0;
      for (let m = 0; m < M.f.length; m++) s += M.g[m] * Math.exp((-tt * slow) / M.d[m]) * Math.sin(2 * Math.PI * M.f[m] * fj * tt + m);
      if (M.thump) s += 0.8 * Math.exp(-tt / 0.012) * Math.sin(2 * Math.PI * M.thump * tt);
      if (k < 48) s += M.click * (rnd() * 2 - 1) * (1 - k / 48);
      put(i0 + k, amp * s * 0.35, pan);
    }
  }

  const ROLL = { asphalt: { f: 420, q: 1.2, gain: 0.9 }, wood: { f: 380, q: 1.4, gain: 1 }, plastic: { f: 900, q: 3, gain: 1 }, rubber: { f: 260, q: 1.2, gain: 0.6 }, plank: { f: 340, q: 1.6, gain: 1 }, neon: { f: 620, q: 2, gain: 0.9 }, felt: { f: 170, q: 1, gain: 0.45 }, moss: { f: 260, q: 1.2, gain: 0.7 }, biscuit: { f: 400, q: 1.4, gain: 0.9 }, jelly: { f: 160, q: 1, gain: 0.4 }, sand: { f: 520, q: 0.9, gain: 0.8 }, ice: { f: 1100, q: 2.2, gain: 0.8 }, snow: { f: 240, q: 1, gain: 0.8 }, sledge: { f: 360, q: 1.4, gain: 0.8 } };

  // rolling: band-passed noise whose brightness and loudness follow the speed, wobbling with the rotation
  for (let b = 0; b < N; b++) {
    let x1 = 0;
    let x2 = 0;
    let y1 = 0;
    let y2 = 0;
    let lp = 0;
    let phase = 0;
    let env = 0;
    let lastF = 380;
    let lastQ = 1.4;
    let pan = 0;
    let near = 0;
    let to = [0, 0]; // pan and loudness slide there within ~30 ms, also over a cut
    let o1 = 0;
    let o2 = 0;
    let rt = 0;
    let dr = 0;
    let rate = 1;
    for (let i = 0; i < n; i++) {
      if (i % 256 === 0) {
        rt = film.toRace(i / SR);
        dr = (film.toRace((i + 256) / SR) - rt) / 256;
        rate = dr * SR;
      }
      const ff = (rt + dr * (i % 256)) * FPS;
      const f0 = Math.min(roll.length - 1, Math.floor(ff));
      const f1 = Math.min(roll.length - 1, f0 + 1);
      const u = ff - f0;
      const v = roll[f0][b][0] * (1 - u) + roll[f1][b][0] * u;
      const surf = roll[f0][b][1];
      const S = ROLL[surf];
      const target = S ? S.gain * Math.min(1.3, Math.pow(v / 0.55, 1.1)) : 0;
      env += (target - env) * (target > env ? 0.004 : 0.0015);
      if (env < 1e-4 && target === 0) continue;
      if (S) (lastF = S.f), (lastQ = S.q);
      const fc = (lastF + 1000 * Math.min(1.5, v)) * rate ** 0.6;
      const q = lastQ;
      const w0 = (2 * Math.PI * fc) / SR;
      const alpha = Math.sin(w0) / (2 * q);
      const a0 = 1 + alpha;
      const noise = rnd() * 2 - 1;
      const y = ((alpha * noise - alpha * x2) - -2 * Math.cos(w0) * y1 - (1 - alpha) * y2) / a0;
      x2 = x1;
      x1 = noise;
      y2 = y1;
      y1 = y;
      lp += (noise - lp) * 0.012; // low rumble
      phase += ((v * rate) / (2 * Math.PI * BALL_R)) / SR;
      const wob = 1 + 0.35 * Math.sin(2 * Math.PI * phase);
      // two one-pole low-passes (~2.5 kHz) take the hiss off the band-pass skirts
      o1 += (0.22 * y + 1.6 * lp - o1) * 0.28;
      o2 += (o1 - o2) * 0.28;
      const s = env * wob * o2 * 0.8;
      if (i % 256 === 0) to = hear(rt, pos[f0][b * 3], pos[f0][b * 3 + 1], pos[f0][b * 3 + 2]);
      pan += (to[0] - pan) * 0.0007;
      near += (to[1] - near) * 0.0007;
      put(i, s * 0.12 * near, pan); // a quiet bed under the knocks (about 25 dB below them)
    }
  }

  // small room: Freeverb-ish combs + allpasses, a little wet
  const reverb = (inp) => {
    const out = new Float32Array(n);
    const combs = [1557, 1617, 1491, 1422, 1277, 1356].map((d) => ({ buf: new Float32Array(Math.round(d * 1.09)), i: 0, f: 0 }));
    for (let i = 0; i < n; i++) {
      let s = 0;
      for (const c of combs) {
        const y = c.buf[c.i];
        c.f = y * 0.75 + c.f * 0.25;
        c.buf[c.i] = inp[i] * 0.012 + c.f * 0.72;
        c.i = (c.i + 1) % c.buf.length;
        s += y;
      }
      out[i] = s;
    }
    for (const d of [556, 441, 341]) {
      const buf = new Float32Array(d);
      let k = 0;
      for (let i = 0; i < n; i++) {
        const b = buf[k];
        const y = -out[i] + b;
        buf[k] = out[i] + b * 0.5;
        k = (k + 1) % d;
        out[i] = y;
      }
    }
    return out;
  };
  const mono = new Float32Array(n);
  for (let i = 0; i < n; i++) mono[i] = (Lch[i] + Rch[i]) * 0.5;
  const wet = reverb(mono);
  for (let i = 0; i < n; i++) {
    Lch[i] += wet[i] * 0.9;
    Rch[i] += wet[i] * 0.9;
  }
  // loudness from the everyday knocks (99.8 % of the samples), the few hardest ones are rounded off by `sat`
  const level = Float32Array.from({ length: Math.floor(n / 7) }, (_, i) => Math.max(Math.abs(Lch[i * 7]), Math.abs(Rch[i * 7]))).sort();
  const g = 0.7 / Math.max(1e-9, level[Math.floor(level.length * 0.998)]);
  const wav = Buffer.alloc(44 + n * 4);
  wav.write('RIFF', 0);
  wav.writeUInt32LE(36 + n * 4, 4);
  wav.write('WAVEfmt ', 8);
  wav.writeUInt32LE(16, 16);
  wav.writeUInt16LE(1, 20);
  wav.writeUInt16LE(2, 22);
  wav.writeUInt32LE(SR, 24);
  wav.writeUInt32LE(SR * 4, 28);
  wav.writeUInt16LE(4, 32);
  wav.writeUInt16LE(16, 34);
  wav.write('data', 36);
  wav.writeUInt32LE(n * 4, 40);
  const sat = (v) => Math.tanh(v * 1.2);
  for (let i = 0; i < n; i++) {
    wav.writeInt16LE(Math.round(sat(Lch[i] * g) * 23000), 44 + i * 4);
    wav.writeInt16LE(Math.round(sat(Rch[i] * g) * 23000), 46 + i * 4);
  }
  await mkdir(dir, { recursive: true });
  const tmp = path.join(dir, `${name}.wav`);
  await writeFile(tmp, wav);
  execFileSync('ffmpeg', ['-y', '-loglevel', 'error', '-i', tmp, '-c:a', 'libmp3lame', '-b:a', '192k', path.join(dir, `${name}.mp3`)]);
  await rm(tmp);
  console.log(`→ public/${name}.mp3 (${duration.toFixed(1)} s, gain ${g.toFixed(2)})`);
}
