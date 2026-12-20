// Film "cars" – a toy town on the carpet of the child's room: start on the roof of the garage → a dustcart lifts the bin
// with the whole pack and tips it into itself → a street with a roundabout full of traffic and a digger at work → the
// ladder of a fire engine comes down and they run along it → a breakdown lorry drives off with them, backs up to the
// finish and tips its bed.
// Pure data, shared by the physics (tools/sim.mjs) and the picture (cars/scene.js). Items as in zones/race.js.
import { buildRun, onRun, tagRange, runPoint, sampleAt, basisQuat, vec, qmul, qaxis, qrot } from '../geometry.js';
import { lineUp } from '../lineup.js';

const { add, sub, mul } = vec;
const DEG = Math.PI / 180;
const clamp = (u) => Math.min(1, Math.max(0, u));
const smooth = (u) => ((u = clamp(u)), u * u * (3 - 2 * u));

export const OPEN = 3.6; // until then the film shows the town
export const LIFT = OPEN + 2.9; // the dustcart takes the bin [s]
export const LOWER = LIFT + 7.6; // the ladder comes down
export const DRIVE = LOWER + 2.6; // the lorry leaves
export const AHEAD = 1.7; // … forwards, changing the lane
export const BACK = 2.0; // … and backwards to the finish
export const UNLOAD = DRIVE + AHEAD + BACK + 0.35;
export const BIN = { l: 0.092, w: 0.1, h: 0.046, lift: 0.075 };
export const STREET = { w: 0.4, l: 0.8, slope: 5.5 };
export const RING = { at: 0.23, r: 0.092, island: 0.026, w: -1.2 };
export const DIGGER = { at: 0.52, r: 0.038, reach: 0.118, w: 1.15 };
export const LADDER = { l: 0.44, w: 0.07, h: 0.024, up: 9, down: -7 };
export const BED = { l: 0.135, w: 0.1, h: 0.03, floor: 0.092 };
export const WHEEL = { r: 0.034, w: 7 }; // the car wheel that turns before the podium
const START = [-0.1, 0.415, -1.05];

export function carsCourse({ seed = 0 } = {}) {
  const fixed = [];
  const movers = [];
  const props = [];

  // ------------------------------------------------------------ start on the garage, the ramp
  const A = buildRun(START, 0, [
    { len: 0.25, slope: 4, w: 0.19, h: 0.026, tag: 'start' },
    { len: 0.2, slope: 6, w1: 0.092, h: 0.028, tag: 'ramp' },
    { len: 0.2, slope: 4, w: 0.09, tag: 'ramp' },
  ], { smooth: 0.04, rf: 0.005 });
  const w0 = A[0].w;
  const gateS = 0.2;
  const g0 = onRun(A, gateS, 0, 0.0135);
  const gUp = sampleAt(A, gateS).up;
  fixed.push({ look: 'wall', mat: 'wood', ...onRun(A, 0.004, 0, 0.02), size: [0.008, 0.044, w0], shapes: [{ t: 'box', half: [0.004, 0.022, w0 / 2] }] });
  movers.push({
    id: 'gate', look: 'gate', mat: 'arm', ...g0, size: [0.005, 0.007, w0 - 0.004],
    shapes: [{ t: 'box', half: [0.0025, 0.0035, w0 / 2 - 0.002] }],
    pose: (t) => ({ pos: add(g0.pos, mul(gUp, -0.0185 * smooth((t - OPEN) / 0.09))), quat: g0.quat }),
  });

  // ------------------------------------------------------------ the bin of the dustcart
  const B = BIN;
  const end = A.at(-1).c;
  const b0 = [end[0] + B.l / 2 + 0.006, end[1] - B.h - 0.003, end[2]];
  const bin = (t) => {
    const u = t - LIFT;
    const k = (128 * smooth((u - 0.85) / 0.95) * (1 - smooth((u - 3) / 1))) * DEG;
    const c = add(b0, [0, B.lift * smooth(u / 0.8), 0]);
    const quat = qaxis([0, 0, 1], -k);
    const pivot = [B.l / 2, B.h, 0];
    return { pos: sub(add(c, pivot), qrot(quat, pivot)), quat, k };
  };
  const tub = ({ l, w, h }) => [
    { t: 'box', half: [l / 2, 0.0025, w / 2], pos: [0, -0.0025, 0] },
    ...[-1, 1].map((e) => ({ t: 'box', half: [l / 2, h / 2, 0.002], pos: [0, h / 2, e * (w / 2 + 0.002)] })),
  ];
  movers.push({ id: 'bin', look: 'bin', mat: 'plastic', shapes: [...tub(B), ...[-1, 1].map((e) => ({ t: 'box', half: [0.002, B.h / 2, B.w / 2], pos: [e * (B.l / 2 + 0.002), B.h / 2, 0] }))], pose: bin });

  // ------------------------------------------------------------ over the dustcart, down to the street
  const C = buildRun([b0[0] + B.l / 2 + 0.008, b0[1] + B.lift + 0.004, b0[2]], 0, [
    { len: 0.24, slope: 6, w: 0.13, h: 0.045, tag: 'cart' },
    { len: 0.14, slope: 13, w1: 0.1, h: 0.034, tag: 'slide' },
    { turn: -90, r: 0.15, slope: 4, bank: 5, w: 0.1, h: 0.036, tag: 'slide' },
    { len: 0.1, slope: 5, w1: STREET.w, h: 0.026, tag: 'street' },
    { len: STREET.l - 0.1, slope: STREET.slope, w: STREET.w, tag: 'street' },
    { len: 0.18, slope: 7, w1: LADDER.w - 0.004, h: 0.03, tag: 'station' },
    { len: 0.06, slope: 5, w: LADDER.w - 0.004, tag: 'station' },
  ], { smooth: 0.04, rf: 0.005 });
  fixed.push({ look: 'cartback', mat: 'wood', ...onRun(C, 0.001, 0, 0.018), size: [0.004, 0.036, 0.13], shapes: [{ t: 'box', half: [0.002, 0.018, 0.065] }] });

  // traffic round the island
  const [s0] = tagRange(C, 'street');
  const onStreet = (s, x, y = 0) => runPoint(C, s0 + s, x, y);
  const R = RING;
  fixed.push({ look: 'island', mat: 'rubber', ...onRun(C, s0 + R.at, 0, 0), shapes: [{ t: 'cyl', r: R.island, hh: 0.011, pos: [0, 0.011, 0] }] });
  const kinds = [['bus', 0.084, 0.03, 0.036], ['tractor', 0.046, 0.03, 0.03], ['car', 0.048, 0.028, 0.026], ['tractor', 0.046, 0.03, 0.03], ['car', 0.048, 0.028, 0.026]];
  const gaps = [0, 1.36, 2.55, 3.74, 4.93];
  kinds.forEach(([kind, l, w, h], i) => {
    // the angle grows steadily (a quaternion that jumps to its negative would spin the car like mad for one step)
    const flat = onRun(C, s0 + R.at, 0, 0).quat;
    const pose = (t) => {
      const a = gaps[i] + R.w * t;
      return { pos: onStreet(R.at + Math.cos(a) * R.r, Math.sin(a) * R.r, 0.001), quat: qmul(flat, qaxis([0, 1, 0], (-Math.sign(R.w) * Math.PI) / 2 - a)) };
    };
    movers.push({ id: `traffic${i}`, look: 'traffic', react: true, kind, index: i, size: [l, h, w], mat: 'sledge', shapes: [{ t: 'box', round: 0.005, half: [l / 2, h / 2, w / 2], pos: [0, h / 2 + 0.001, 0] }], pose });
  });

  // the digger turns round and round, its bucket sweeps the street
  const D = DIGGER;
  const dq = onRun(C, s0 + D.at, 0, 0.0006);
  movers.push({
    id: 'digger', look: 'digger', react: true, mat: 'toy', ...dq,
    shapes: [{ t: 'cyl', r: D.r, hh: 0.016, pos: [0, 0.016, 0] }, { t: 'box', round: 0.004, half: [0.017, 0.013, 0.02], pos: [D.reach, 0.0145, 0] }],
    pose: (t) => ({ pos: dq.pos, quat: qmul(dq.quat, qaxis([0, 1, 0], D.w * t)) }),
  });
  // cones round the works
  [[0.375, -0.1], [0.36, 0.03], [0.385, 0.125], [0.67, -0.1], [0.69, 0.04], [0.5, -0.145], [0.66, 0.13]].forEach(([s, x], i) =>
    fixed.push({ look: 'cone', id: `cone${i}`, react: true, mat: 'rubber', index: i, ...onRun(C, s0 + s, x, 0), shapes: [{ t: 'cyl', r: 0.0085, hh: 0.011, pos: [0, 0.011, 0] }] }));

  // ------------------------------------------------------------ the ladder: swings in, waits raised, comes down
  const L = LADDER;
  const e0 = C.at(-1).c;
  const base = add(e0, [0, -0.0025, 0.001]);
  const ladder = (t) => {
    const pitch = (L.up + (L.down - L.up) * smooth((t - LOWER) / 1.1) + 14 * (1 - smooth((t - LIFT - 3) / 1.6))) * DEG;
    const yaw = 1.15 * (1 - smooth((t - LIFT - 2.4) / 2));
    const q = qmul(qaxis([0, 1, 0], -Math.PI / 2 + yaw), qaxis([0, 0, 1], pitch));
    return { pos: base, quat: q, pitch, yaw };
  };
  movers.push({
    id: 'ladder', look: 'ladder', mat: 'metal',
    shapes: [
      { t: 'box', half: [L.l / 2, 0.002, L.w / 2], pos: [L.l / 2, -0.002, 0] },
      ...[-1, 1].map((e) => ({ t: 'box', half: [L.l / 2, L.h / 2, 0.002], pos: [L.l / 2, L.h / 2, e * (L.w / 2 + 0.002)] })),
    ],
    pose: ladder,
  });

  // ------------------------------------------------------------ the breakdown lorry: its path on the carpet
  const K = BED;
  const low = add(base, [0, Math.sin(L.down * DEG) * L.l, Math.cos(L.down * DEG) * L.l]);
  // middle of the bed; heading 0 = +x. Forwards: two arcs (changes the lane), backwards: straight
  const p0 = [low[0], K.floor, low[2] + 0.036];
  const arcR = 0.42;
  const arcA = 44 * DEG;
  const ahead = 2 * arcR * arcA;
  const reverse = 0.95;
  const path = (d) => {
    if (d <= arcR * arcA) {
      const a = d / arcR;
      return { x: arcR * Math.sin(a), z: arcR * (1 - Math.cos(a)), a };
    }
    const m = { x: arcR * Math.sin(arcA), z: arcR * (1 - Math.cos(arcA)) };
    const a = arcA - (d - arcR * arcA) / arcR;
    return { x: m.x + arcR * (Math.sin(arcA) - Math.sin(a)), z: m.z + arcR * (Math.cos(a) - Math.cos(arcA)), a };
  };
  const lorry = (t) => {
    const u = t - DRIVE;
    const f = path(ahead * smooth(u / AHEAD));
    const back = reverse * smooth((u - AHEAD - 0.15) / BACK);
    return { pos: [p0[0] + f.x - back, 0, p0[2] + f.z], a: f.a, way: ahead * smooth(u / AHEAD) - back, tip: -13 * DEG * -smooth((t - UNLOAD) / 0.9), back: u > AHEAD && u < AHEAD + BACK + 0.2 };
  };
  const bed = (t) => {
    const p = lorry(t);
    const yaw = qaxis([0, 1, 0], -p.a);
    // the bed tips about its rear edge
    const quat = qmul(yaw, qaxis([0, 0, 1], p.tip));
    const rear = [-K.l / 2, 0, 0];
    const c = [p.pos[0], K.floor, p.pos[2]];
    return { pos: sub(add(c, qrot(yaw, rear)), qrot(quat, rear)), quat };
  };
  movers.push({
    id: 'bed', look: 'bed', mat: 'sledge',
    shapes: [
      ...tub({ l: K.l, w: K.w, h: K.h }).slice(0, 2),
      { t: 'box', half: [K.l / 2, 0.03, 0.002], pos: [0, 0.03, K.w / 2 + 0.002] },
      { t: 'box', half: [0.002, 0.026, K.w / 2], pos: [K.l / 2 + 0.002, 0.026, 0] },
    ],
    pose: bed,
  });
  movers.push({
    id: 'flap', look: 'flap', mat: 'sledge', shapes: [{ t: 'box', half: [0.002, K.h / 2, K.w / 2] }],
    pose: (t) => {
      const p = bed(t);
      return { pos: add(p.pos, qrot(p.quat, [-K.l / 2 - 0.0025, K.h / 2 - (K.h + 0.004) * smooth((t - UNLOAD - 0.75) / 0.25), 0])), quat: p.quat };
    },
  });

  // ------------------------------------------------------------ finish
  const stopAt = lorry(UNLOAD + 5).pos;
  const F = buildRun([stopAt[0] - K.l / 2 - 0.0055, K.floor - 0.0025, stopAt[2]], Math.PI, [
    { len: 0.1, slope: 4, w: 0.108, w1: 0.12, h: 0.026, tag: 'yard' },
    { len: 0.14, slope: 2.6, w: 0.12, h: 0.018, tag: 'finish' },
    { len: 0.14, slope: 2.2, w: 0.12, tag: 'finish' },
    { len: 0.13, slope: 2.8, w1: 0.027, tag: 'lane' },
    { len: 0.2, slope: 1.2, w: 0.027, h: 0.014, tag: 'podium' },
  ], { smooth: 0.04, rf: 0.005 });
  // two marbles side by side would wedge in the narrowing: a wheel turns in its left wall and sends one of them ahead
  {
    const [l0] = tagRange(F, 'lane');
    const at = onRun(F, l0 + 0.109, -(0.018 + WHEEL.r), 0.001);
    movers.push({ look: 'disc', id: 'disc', mat: 'gum', ...at, shapes: [{ t: 'cyl', r: WHEEL.r, hh: 0.009, pos: [0, 0.009, 0] }], pose: (t) => ({ pos: at.pos, quat: qmul(at.quat, qaxis([0, 1, 0], WHEEL.w * t)) }) });
  }
  // a few cones before the finish pull the pack apart
  [[0.05, 0], [0.095, -0.024], [0.095, 0.024], [0.15, 0.005]].forEach(([u, x], i) =>
    fixed.push({ look: 'cone', id: `cone${20 + i}`, react: true, mat: 'rubber', index: i, ...onRun(F, u, x, 0), shapes: [{ t: 'cyl', r: 0.0075, hh: 0.011, pos: [0, 0.011, 0] }] }));
  const e = F.at(-1);
  fixed.push({ look: 'stop', mat: 'swing', ...onRun(F, e.s - 0.004, 0, 0.006), size: [0.008, 0.018, e.w + 0.02], shapes: [{ t: 'box', half: [0.004, 0.009, e.w / 2 + 0.01] }] });

  // ------------------------------------------------------------ the ways that move, for progress and shots
  const ghost = (pts, tag) => {
    const out = [];
    let s = 0;
    for (let i = 0; i < pts.length - 1; i++) {
      const d = sub(pts[i + 1], pts[i]);
      const l = Math.hypot(...d);
      const f = mul(d, 1 / l);
      const right = Math.hypot(f[0], f[2]) > 0.05 ? vec.norm(vec.cross(f, [0, 1, 0])) : [0, 0, 1];
      const n = Math.max(1, Math.round(l / 0.004));
      for (let k = 0; k < n; k++) out.push({ s: s + k * 0.004, c: add(pts[i], mul(f, k * 0.004)), f, right, up: vec.cross(right, f), w: 0.09, h: 0.03, rf: 0.004, tag });
      s += n * 0.004;
    }
    return out;
  };
  const tipOver = add(b0, [B.l / 2, B.lift + B.h, 0]);
  const drive = Array.from({ length: 13 }, (_, i) => path((ahead * i) / 12)).map((p) => [p0[0] + p.x, K.floor, p0[2] + p.z]);
  const runs = [
    { id: 'A', run: A, look: 'road', mat: 'asphalt' },
    { id: 'B', run: ghost([b0, add(b0, [0, B.lift, 0]), tipOver], 'bin'), ghost: true },
    { id: 'C', run: C, look: 'road', mat: 'asphalt' },
    { id: 'L', run: ghost([base, low], 'ladder'), ghost: true },
    { id: 'K', run: ghost(drive, 'lorry'), ghost: true },
    { id: 'Q', run: ghost([add(drive.at(-1), [-0.01, 0, 0.0]), [stopAt[0], K.floor, stopAt[2]]], 'reverse'), ghost: true },
    { id: 'F', run: F, look: 'road', mat: 'asphalt' },
  ];
  const sounds = (Tmax) => {
    const out = [{ t: OPEN + 0.09, kind: 'arm', v: 0.9, x: g0.pos[0], y: g0.pos[1], z: g0.pos[2] }];
    for (let t = LIFT; t < LIFT + 1.8; t += 0.085) out.push({ t, kind: 'motor', v: 0.2, x: b0[0], y: b0[1], z: b0[2] });
    for (let t = LOWER; t < LOWER + 1.1; t += 0.085) out.push({ t, kind: 'motor', v: 0.16, x: base[0], y: base[1], z: base[2] });
    for (let t = DRIVE; t < UNLOAD - 0.3; t += 0.075) {
      const p = lorry(t).pos;
      out.push({ t, kind: 'motor', v: 0.2, x: p[0], y: 0.05, z: p[2] });
    }
    for (let t = UNLOAD; t < UNLOAD + 0.9; t += 0.085) out.push({ t, kind: 'motor', v: 0.16, x: stopAt[0], y: 0.05, z: stopAt[2] });
    out.push({ t: UNLOAD + 0.95, kind: 'arm', v: 0.9, x: stopAt[0] - 0.07, y: 0.08, z: stopAt[2] });
    return out.filter((x) => x.t < Tmax);
  };
  return {
    open: OPEN,
    runs, fixed, movers, props,
    chains: [],
    sounds,
    grounds: [{ look: 'carpet', y: 0, x: [-3, 4], z: [-3, 4] }],
    balls: lineUp(A, gateS - 0.03, seed),
    finish: { run: F, s: tagRange(F, 'finish')[0] + 0.17 },
    floorY: 0,
    cart: { b0, bin },
    street: { s0, at: onStreet, ring: onStreet(R.at, 0), digger: dq },
    ladder: { base, low, pose: ladder },
    lorry: { at: lorry, bed, p0, stop: stopAt },
    point: (id, u, x = 0, y = 0) => runPoint(runs.find((r) => r.id === id).run, u, x, y),
  };
}
