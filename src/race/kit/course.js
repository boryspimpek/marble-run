// Building blocks of the short films (pirates, dino, kitchen, fair): the start gate, boxes that carry marbles, ways
// through the air, the finish with its podium. Pure data, shared by the physics and the picture.
import { runPoint, onRun, tagRange, sampleAt, basisQuat, vec, qmul, qaxis, qrot } from '../geometry.js';
import { lineUp } from '../lineup.js';

export const DEG = Math.PI / 180;
export const { add, sub, mul } = vec;
export const clamp = (u) => Math.min(1, Math.max(0, u));
export const smooth = (u) => ((u = clamp(u)), u * u * (3 - 2 * u));
export const lerp = (a, b, u) => a.map((v, i) => v + (b[i] - v) * u);
export const DISC = { r: 0.034, w: 7 }; // turns in the wall of a narrowing: two marbles side by side would wedge there
export const WALL = 0.002; // half the thickness of a thin wall

/** open box, its floor's middle at the origin; ends: which walls across x it has */
export const tub = ({ l, w, h, ends = [-1, 1], sides = [-1, 1] }) => [
  { t: 'box', half: [l / 2, 0.0025, w / 2], pos: [0, -0.0025, 0] },
  ...sides.map((e) => ({ t: 'box', half: [l / 2, h / 2, WALL], pos: [0, h / 2, e * (w / 2 + WALL)] })),
  ...ends.map((e) => ({ t: 'box', half: [WALL, h / 2, w / 2], pos: [e * (l / 2 + WALL), h / 2, 0] })),
];

/** value moving smoothly between keys [[t, v], …]; v – number or array */
export const track = (keys) => (t) => {
  if (t <= keys[0][0]) return keys[0][1];
  for (let i = 1; i < keys.length; i++)
    if (t < keys[i][0]) {
      const u = smooth((t - keys[i - 1][0]) / (keys[i][0] - keys[i - 1][0]));
      const [a, b] = [keys[i - 1][1], keys[i][1]];
      return Array.isArray(a) ? lerp(a, b, u) : a + (b - a) * u;
    }
  return keys.at(-1)[1];
};
/** a thing that leans by `a` about the axis (through `pivot`, in its own frame), standing at pos, turned by quat */
export const hinged = (pos, quat, pivot, axis, a) => {
  const q = qmul(quat, qaxis(axis, a));
  return { pos: sub(add(pos, qrot(quat, pivot)), qrot(q, pivot)), quat: q };
};

/** a line through points, for things that carry marbles and for flights: progress, shots */
export function wayOf(pts, tag, w = 0.09) {
  const out = [];
  let s = 0;
  for (let i = 0; i < pts.length - 1; i++) {
    const d = sub(pts[i + 1], pts[i]);
    const l = Math.hypot(...d);
    if (l < 1e-6) continue;
    const f = mul(d, 1 / l);
    const right = Math.hypot(f[0], f[2]) > 0.05 ? vec.norm(vec.cross(f, [0, 1, 0])) : [0, 0, 1];
    const n = Math.max(1, Math.round(l / 0.004));
    for (let k = 0; k < n; k++) out.push({ s: s + k * 0.004, c: add(pts[i], mul(f, k * 0.004)), f, right, up: vec.cross(right, f), w, h: 0.03, rf: 0.004, tag });
    s += n * 0.004;
  }
  return out;
}

/**
 * a tray that leans forward and throws what lies in it along its normal, so all fly alike: pos – middle of its floor, yaw,
 * G { l, w, h, lean°, v, travel }, times of leaning and throwing; rise(t) – offset of the whole thing. → { pose, fly(dt) – the flight }
 */
export function thrower(pos, yaw, G, lean, go, { rise = () => [0, 0, 0], rest = -3, back = 1.2 } = {}) {
  const q0 = qaxis([0, 1, 0], yaw);
  const a = (t) => (rest + (-G.lean - rest) * smooth((t - lean) / 0.45) * (1 - smooth((t - go - back) / 0.8))) * DEG;
  const acc = G.v ** 2 / 2 / G.travel;
  const tp = G.v / acc;
  const push = (t) => {
    const u = t - go;
    if (u < 0) return 0;
    if (u < tp) return 0.5 * acc * u * u;
    const k = u - tp;
    return G.travel * (0.35 + 0.65 * Math.exp(-k * 5) * Math.cos(k * 34)) * (1 - smooth((k - 0.9) / 0.6));
  };
  const n = qrot(q0, [Math.sin(G.lean * DEG), Math.cos(G.lean * DEG), 0]);
  const pose = (t) => ({ pos: add(add(pos, rise(t)), mul(n, push(t))), quat: qmul(q0, qaxis([0, 0, 1], a(t))) });
  const from = add(add(pos, rise(go)), mul(n, G.travel + 0.011));
  const fly = (dt) => add(add(from, mul(n, G.v * dt)), [0, -4.905 * dt * dt, 0]);
  return { pose, fly, n, from, flight: (y) => (G.v * n[1] + Math.sqrt(Math.max(0, (G.v * n[1]) ** 2 + 2 * 9.81 * (from[1] - y)))) / 9.81 };
}

export function createKit({ open, seed }) {
  const fixed = [];
  const movers = [];
  const props = [];
  const runs = [];
  const noises = [];
  const K = {
    fixed, movers, props, runs,
    run: (id, run, look, mat) => (runs.push({ id, run, look, mat }), run),
    way: (id, pts, tag, w) => runs.push({ id, run: wayOf(pts, tag, w), ghost: true }),
    /** sound of a toy at a place */
    noise: (t, kind, v, p) => noises.push({ t, kind, v, x: p[0], y: p[1], z: p[2] }),
    motor: (from, to, v, p, step = 0.085) => {
      for (let t = from; t < to; t += step) K.noise(t, 'motor', v, typeof p === 'function' ? p(t) : p);
    },
    /** box standing on something: at = { pos, quat } */
    box: (look, mat, at, half, extra = {}) => fixed.push({ look, mat, ...at, half, shapes: [{ t: 'box', half }], ...extra }),
    /** round thing standing on a run */
    post: (look, mat, at, r, h, extra = {}) => fixed.push({ look, mat, ...at, r, h, shapes: [{ t: 'cyl', r, hh: h / 2, pos: [0, h / 2, 0] }], ...extra }),
    /** wall behind the marbles, gate in front of them */
    start(A, gateS = 0.2) {
      const w = A[0].w;
      const g0 = onRun(A, gateS, 0, 0.0135);
      const up = sampleAt(A, gateS).up;
      fixed.push({ look: 'wall', mat: 'wood', ...onRun(A, 0.004, 0, 0.02), size: [0.008, 0.044, w], shapes: [{ t: 'box', half: [0.004, 0.022, w / 2] }] });
      movers.push({
        id: 'gate', look: 'gate', mat: 'arm', ...g0, size: [0.005, 0.007, w - 0.004],
        shapes: [{ t: 'box', half: [0.0025, 0.0035, w / 2 - 0.002] }],
        pose: (t) => ({ pos: add(g0.pos, mul(up, -0.0185 * smooth((t - open) / 0.09))), quat: g0.quat }),
      });
      K.noise(open + 0.09, 'arm', 0.9, g0.pos);
      K.row = { run: A, s: gateS };
    },
    /** disc in the left wall of a narrowing 0.12 → 0.027 over 0.13 m that begins at s */
    disc(run, s, id = 'disc') {
      const at = onRun(run, s + 0.109, -(0.018 + DISC.r), 0.001);
      movers.push({ look: 'disc', id, mat: 'gum', ...at, shapes: [{ t: 'cyl', r: DISC.r, hh: 0.009, pos: [0, 0.009, 0] }], pose: (t) => ({ pos: at.pos, quat: qmul(at.quat, qaxis([0, 1, 0], DISC.w * t)) }) });
    },
    /** soft wall at the end */
    stop(F) {
      const e = F.at(-1);
      fixed.push({ look: 'stop', mat: 'swing', ...onRun(F, e.s - 0.004, 0, 0.006), size: [0.008, 0.018, e.w + 0.02], shapes: [{ t: 'box', half: [0.004, 0.009, e.w / 2 + 0.01] }] });
    },
    /** what buildCourse() returns; F – the last run, with the tags finish, lane, podium */
    done(F, extra = {}) {
      K.disc(F, tagRange(F, 'lane')[0]);
      K.stop(F);
      return {
        open, runs, fixed, movers, props,
        chains: [],
        sounds: (T) => noises.filter((n) => n.t < T),
        grounds: [{ look: 'ground', y: 0, x: [-4, 5], z: [-4, 5] }],
        balls: lineUp(K.row.run, K.row.s - 0.03, seed),
        finish: { run: F, s: tagRange(F, 'finish')[0] + 0.17 },
        gateS: K.row.s,
        floorY: 0,
        point: (id, s, x = 0, y = 0) => runPoint(runs.find((r) => r.id === id).run, s, x, y),
        ...extra,
      };
    },
  };
  return K;
}
/** the last pieces of every course */
export const FINISH = [
  { len: 0.14, slope: 2.6, w: 0.12, h: 0.018, tag: 'finish' },
  { len: 0.14, slope: 2.2, w: 0.12, tag: 'finish' },
  { len: 0.13, slope: 2.8, w1: 0.027, tag: 'lane' },
  { len: 0.2, slope: 1.2, w: 0.027, h: 0.014, tag: 'podium' },
];
export { onRun, tagRange, sampleAt, basisQuat, runPoint, qmul, qaxis, qrot, vec };
