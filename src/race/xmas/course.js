// Film "xmas" – a toy winter village under the Christmas tree, at dusk: start by the chalet → the whole pack gets into a
// sledge and rides down the hill → frozen pond with skaters → a present with a spring throws them through the air → a
// giant snowball chases them down the lane and gets stuck in the gate at the finish.
// Pure data, shared by the physics (tools/sim.mjs) and the picture (xmas/scene.js). Items as in zones/race.js.
import { buildRun, onRun, tagRange, runPoint, sampleAt, basisQuat, vec, qmul, qaxis, DS } from '../geometry.js';
import { buildRide } from '../candy/course.js';
import { lineUp } from '../lineup.js';

const { add, mul } = vec;
const DEG = Math.PI / 180;
const smooth = (u) => ((u = Math.min(1, Math.max(0, u))), u * u * (3 - 2 * u));

export const OPEN = 4; // until then the film shows the village
export const GO = OPEN + 2.25; // the sledge leaves [s]
export const RIDE = 2.3; // … and takes this long
export const LID = GO + RIDE + 6.9; // the present leans back, then throws them
export const BOING = LID + 0.75;
export const SLED = { l: 0.098, w: 0.1, h: 0.03 };
export const GIFT = { l: 0.1, w: 0.11, h: 0.04, lean: 27, v: 1.95, travel: 0.06 };
export const BALL = { r: 0.056, wait: 0.12 }; // released this long after the jump
export const POND = { w: 0.36, l: 0.66 };
export const TOP = { r: 0.034, w: 7 }; // the bauble that turns before the podium
const START = [-0.1, 0.8, -1.35];

export function xmasCourse({ seed = 0 } = {}) {
  const fixed = [];
  const movers = [];
  const props = [];
  const box = (look, mat, at, half, extra = {}) => fixed.push({ look, mat, ...at, half, shapes: [{ t: 'box', half }], ...extra });

  // ------------------------------------------------------------ start
  const A = buildRide(START, [
    { len: 0.25, a: -4, w: 0.19, h: 0.026, tag: 'start' },
    { len: 0.24, a: -5, w1: 0.092, h: 0.03, tag: 'ramp' },
    { len: 0.04, a: -4, tag: 'ramp' },
  ]);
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

  // ------------------------------------------------------------ the sledge on its hill (y = its floor)
  const H = buildRide(add(A.at(-1).c, [0.001, -0.0015, 0]), [
    { len: 0.13, a: -3, w: 0.135, h: 0.01, tag: 'sled' },
    { len: 0.1, a: -27, tag: 'sled' },
    { len: 0.24, a: -27, tag: 'sled' },
    { len: 0.1, a: -4, tag: 'sled' },
    { len: 0.06, a: 4, tag: 'sled' },
    { len: 0.09, a: -22, tag: 'sled' },
    { len: 0.14, a: -22, tag: 'sled' },
    { len: 0.14, a: -4, tag: 'sled' },
    { len: 0.14, a: -4, tag: 'sled' },
  ]);
  const S = SLED;
  const way = H.at(-1).s - S.l;
  const onH = (s) => {
    const i = Math.min(H.length - 2, Math.max(0, Math.floor(s / DS)));
    const u = (s - H[i].s) / (H[i + 1].s - H[i].s || 1);
    return add(mul(H[i].c, 1 - u), mul(H[i + 1].c, u));
  };
  // speeds up gently, brakes in the last third: the marbles lean on the front board all the way
  const ride = (t) => {
    const u = Math.min(1, Math.max(0, (t - GO) / RIDE));
    return way * u * u * (3 - 2 * u);
  };
  const sled = (t) => {
    const d = ride(t);
    const b = onH(d);
    const f = onH(d + S.l);
    const x = vec.norm(vec.sub(f, b));
    const z = [0, 0, 1];
    const y = vec.cross(z, x);
    return { pos: mul(add(b, f), 0.5), quat: basisQuat(x, y, z), up: y };
  };
  const board = { t: 'box', half: [0.002, S.h / 2, S.w / 2] };
  movers.push({
    id: 'sled', look: 'sled', mat: 'sledge', ...sled(0),
    shapes: [
      { t: 'box', half: [S.l / 2, 0.002, S.w / 2], pos: [0, -0.002, 0] },
      ...[-1, 1].map((e) => ({ t: 'box', half: [S.l / 2, S.h / 2, 0.002], pos: [0, S.h / 2, e * (S.w / 2 + 0.002)] })),
    ],
    pose: sled,
  });
  const flap = (id, x, y) => movers.push({
    id, look: id, mat: 'sledge', shapes: [board],
    pose: (t) => {
      const p = sled(t);
      const X = vec.norm(vec.sub(onH(ride(t) + S.l), onH(ride(t))));
      return { pos: add(add(p.pos, mul(X, x)), mul(p.up, S.h / 2 + y(t))), quat: p.quat };
    },
  });
  const hide = -(S.h + 0.003);
  flap('tailgate', -S.l / 2 + 0.002, (t) => hide * (1 - smooth((t - GO + 0.45) / 0.3)));
  flap('nose', S.l / 2 - 0.002, (t) => hide * smooth((t - GO - RIDE - 0.1) / 0.25));

  // ------------------------------------------------------------ bend to the pond
  const B = buildRun(add(H.at(-1).c, [0.001, -0.0015, 0]), 0, [
    { len: 0.05, slope: 4, w: 0.108, h: 0.03, tag: 'bend' },
    { turn: -90, r: 0.14, slope: 2.5, bank: 5, w: 0.1, h: 0.034, tag: 'bend' },
    { len: 0.03, slope: 2.5, tag: 'bend' },
  ], { smooth: 0.03, rf: 0.005 });
  const P = buildRun(add(B.at(-1).c, [0, -0.001, 0.001]), Math.PI / 2, [
    { len: 0.1, slope: 3, w: 0.1, w1: POND.w, h: 0.022, tag: 'pond' },
    { len: POND.l - 0.2, slope: 2.8, w: POND.w, tag: 'pond' },
    { len: 0.16, slope: 4.5, w1: 0.104, tag: 'shore' },
    { len: 0.05, slope: 4.5, w: 0.104, h: 0.03, tag: 'shore' },
  ], { smooth: 0.04, rf: 0.005 });
  // pairs of skaters turn hand in hand, heaps of snow between them
  const skaters = [[0.13, -0.08, 2.6], [0.2, 0.085, -3.0], [0.3, -0.03, 3.2], [0.4, -0.115, -2.7], [0.42, 0.075, 2.9]];
  skaters.forEach(([s, x, w], i) => {
    const at = onRun(P, s, x, 0.0005);
    movers.push({
      look: 'skaters', id: `skaters${i}`, react: true, index: i, mat: 'toy', ...at, arm: 0.026,
      shapes: [-1, 1].map((e) => ({ t: 'cyl', r: 0.0095, hh: 0.014, pos: [e * 0.026, 0.014, 0] })),
      pose: (t) => ({ pos: at.pos, quat: qmul(at.quat, qaxis([0, 1, 0], w * t + i)) }),
    });
  });
  [[0.1, 0.02], [0.215, -0.005], [0.31, 0.135], [0.3, -0.14], [0.35, 0.03], [0.5, -0.02]].forEach(([s, x], i) =>
    fixed.push({ look: 'heap', id: `heap${i}`, react: true, mat: 'snow', index: i, ...onRun(P, s, x, 0), shapes: [{ t: 'cyl', r: 0.011, hh: 0.011, pos: [0, 0.011, 0] }] }));

  // ------------------------------------------------------------ the present: gathers them, leans back, throws
  const G = GIFT;
  const ge = P.at(-1);
  const gs = -3 * DEG;
  const fwd = [0, 0, 1];
  const side = [-1, 0, 0];
  const q0 = basisQuat(fwd, [0, 1, 0], side);
  const gc = add(ge.c, [0, -0.0015 - 0.05 * Math.sin(-gs), G.l / 2 + 0.001]);
  const lean = (t) => gs + (G.lean * DEG - gs) * smooth((t - LID) / 0.45) * (1 - smooth((t - BOING - 1.2) / 0.8));
  const acc = G.v ** 2 / 2 / G.travel;
  const push = (t) => {
    const u = t - BOING;
    const tp = G.v / acc;
    if (u < 0) return 0;
    if (u < tp) return 0.5 * acc * u * u;
    const k = u - tp;
    return 0.02 + 0.04 * Math.exp(-k * 5) * Math.cos(k * 34); // the spring swings out
  };
  const plate = (t) => {
    const a = lean(t);
    const n = [0, Math.cos(a), -Math.sin(a)];
    return { pos: add(gc, mul([0, Math.cos(G.lean * DEG), Math.sin(G.lean * DEG)], push(t))), quat: qmul(q0, qaxis([0, 0, 1], a)), n };
  };
  // thrown along the normal of the plate, so it leans back for the flight to go forward: see `lean` (sign: nose down)
  const tip = (t) => {
    const p = plate(t);
    return { pos: p.pos, quat: p.quat };
  };
  movers.push({
    id: 'plate', look: 'plate', mat: 'sledge',
    shapes: [
      { t: 'box', half: [G.l / 2, 0.002, G.w / 2], pos: [0, -0.002, 0] },
      { t: 'box', half: [0.002, G.h / 2, G.w / 2], pos: [G.l / 2, G.h / 2, 0] },
      ...[-1, 1].map((e) => ({ t: 'box', half: [G.l / 2, G.h / 2, 0.002], pos: [0, G.h / 2, e * (G.w / 2 + 0.002)] })),
    ],
    pose: tip,
  });
  movers.push({
    id: 'plateback', look: 'plateback', mat: 'sledge', shapes: [{ t: 'box', half: [0.002, G.h / 2, G.w / 2] }],
    pose: (t) => {
      const p = plate(t);
      const a = lean(t);
      const y = G.h / 2 - (G.h + 0.004) * (1 - smooth((t - LID + 0.3) / 0.28));
      return { pos: add(p.pos, add(mul([0, Math.sin(a), Math.cos(a)], -G.l / 2), mul(p.n, y))), quat: p.quat };
    },
  });
  const gift = Array.from({ length: Math.round(G.l / DS) + 1 }, (_, i) => ({ s: i * DS, c: add(ge.c, [0, -0.002, i * DS]), f: fwd, right: side, up: [0, 1, 0], w: G.w, h: G.h, rf: 0.004, tag: 'gift' }));

  // ------------------------------------------------------------ through the air
  return finish();

  function finish() {
    const a = G.lean * DEG;
    const p0 = add(gc, mul([0, Math.cos(a), Math.sin(a)], G.travel));
    const vy = G.v * Math.cos(a);
    const vz = G.v * Math.sin(a);
    const fall = 0.085; // the tray is this much lower
    const T = (vy + Math.sqrt(vy * vy + 2 * 9.81 * (fall + G.travel * Math.cos(a)))) / 9.81;
    const fly = [];
    let s = 0;
    for (let i = 0, last = null; i <= 120; i++) {
      const u = (T * i) / 120;
      const c = [p0[0], p0[1] + vy * u - 4.905 * u * u, p0[2] + vz * u];
      if (last) s += Math.hypot(...vec.sub(c, last));
      const f = vec.norm([0, vy - 9.81 * u, vz]);
      fly.push({ s, c, f, right: side, up: vec.cross(side, f), w: 0.11, h: 0.03, rf: 0.004, tag: 'flight' });
      last = c;
    }
    // resampled to DS
    const air = [];
    for (let d = 0, i = 0; d <= s; d += DS) {
      while (i < fly.length - 2 && fly[i + 1].s < d) i++;
      air.push({ ...fly[i], s: d });
    }
    const land = fly.at(-1).c;

    const C = buildRun(add(land, [0, 0.012, -0.11]), Math.PI / 2, [
      { len: 0.27, slope: 9, w: 0.24, h: 0.09, tag: 'tray' },
      { len: 0.15, slope: 8, w1: 0.116, h: 0.075, tag: 'tray' },
      { len: 0.16, slope: 4, w: 0.116, h: 0.062, tag: 'chase' },
      { turn: -90, r: 0.3, slope: 3.2, bank: 4, w: 0.116, h: 0.062, tag: 'chase' },
      { len: 0.84, slope: 3.2, w: 0.116, tag: 'chase' },
      { len: 0.05, slope: 5, w1: 0.084, h: 0.05, tag: 'goal' },
      { len: 0.05, slope: 5, w: 0.084, h: 0.018, tag: 'goal' },
      { len: 0.16, slope: 2.4, w1: 0.12, tag: 'finish' },
      { len: 0.12, slope: 2.2, w: 0.12, tag: 'finish' },
      { len: 0.13, slope: 2.8, w1: 0.027, tag: 'lane' },
      { len: 0.2, slope: 1.2, w: 0.027, h: 0.014, tag: 'podium' },
    ], { smooth: 0.04, rf: 0.005 });
    fixed.push({ look: 'trayback', mat: 'wood', ...onRun(C, 0.002, 0, 0.035), size: [0.004, 0.08, 0.24], shapes: [{ t: 'box', half: [0.002, 0.04, 0.12] }] });

    // ---------------------------------------------------------- the snowball waits on a ramp beside the tray
    const R = BALL.r;
    const tr = sampleAt(C, 0.1);
    const ry = tr.c[1] + 0.105;
    const slope = 9 * DEG;
    const rq = qaxis([0, 0, 1], slope); // rises towards +x
    const rampL = 0.3;
    const ru = [-Math.sin(slope), Math.cos(slope), 0];
    const rx = [Math.cos(slope), Math.sin(slope), 0];
    const rimp = [tr.c[0] + 0.125, ry, tr.c[2]];
    const onRamp = (x, y, z = 0) => add(add(rimp, mul(rx, x)), add(mul(ru, y), [0, 0, z]));
    box('ramp', 'snow', { pos: onRamp(rampL / 2, -0.004), quat: rq }, [rampL / 2, 0.004, R + 0.012]);
    for (const e of [-1, 1]) box('rampwall', 'wood', { pos: onRamp(rampL / 2, 0.018, e * (R + 0.009)), quat: rq }, [rampL / 2, 0.022, 0.003]);
    const ballAt = onRamp(0.2, R + 0.0005);
    props.push({ id: 'ball', look: 'ball', mat: 'snow', pos: ballAt, quat: [0, 0, 0, 1], shapes: [{ t: 'ball', r: R, density: 110 }] });
    const hold = onRamp(0.2 - R - 0.004, 0.03);
    movers.push({
      id: 'hold', look: 'hold', mat: 'arm', size: [0.005, 0.05, R * 2 + 0.01], shapes: [{ t: 'box', half: [0.0025, 0.025, R + 0.005] }],
      pose: (t) => ({ pos: add(hold, mul(ru, -0.062 * smooth((t - BOING - BALL.wait) / 0.12))), quat: rq }),
    });
    // the gate at the finish is too narrow for it
    const [gl0, gl1] = tagRange(C, 'goal');
    const gateAt = gl0 + 0.056;
    for (const e of [-1, 1]) box('post', 'wood', onRun(C, gateAt, e * 0.05, 0.05), [0.008, 0.06, 0.008], { side: e });

    // two marbles side by side would wedge in the narrowing: a bauble turns in its left wall and sends one of them ahead
    {
      const [l0] = tagRange(C, 'lane');
      const at = onRun(C, l0 + 0.109, -(0.018 + TOP.r), 0.001);
      movers.push({ look: 'top', id: 'top', mat: 'gum', ...at, shapes: [{ t: 'cyl', r: TOP.r, hh: 0.009, pos: [0, 0.009, 0] }], pose: (t) => ({ pos: at.pos, quat: qmul(at.quat, qaxis([0, 1, 0], TOP.w * t)) }) });
    }
    const e = C.at(-1);
    fixed.push({ look: 'stop', mat: 'swing', ...onRun(C, e.s - 0.004, 0, 0.006), size: [0.008, 0.018, e.w + 0.02], shapes: [{ t: 'box', half: [0.004, 0.009, e.w / 2 + 0.01] }] });

    const runs = [
      { id: 'A', run: A, look: 'snow', mat: 'wood' },
      { id: 'H', run: H, ghost: true },
      { id: 'B', run: B, look: 'snow', mat: 'wood' },
      { id: 'P', run: P, look: 'ice', mat: 'ice' },
      { id: 'G', run: gift, ghost: true },
      { id: 'F', run: air, ghost: true },
      { id: 'C', run: C, look: 'snow', mat: 'snow' },
    ];
    const sounds = (Tmax) => {
      const out = [{ t: OPEN + 0.09, kind: 'arm', v: 0.9, x: g0.pos[0], y: g0.pos[1], z: g0.pos[2] }];
      const a0 = sled(GO).pos;
      out.push({ t: GO - 0.15, kind: 'arm', v: 0.7, x: a0[0], y: a0[1], z: a0[2] });
      const a1 = sled(GO + RIDE).pos;
      out.push({ t: GO + RIDE + 0.35, kind: 'arm', v: 0.7, x: a1[0], y: a1[1], z: a1[2] });
      for (let k = 0; k < 4; k++) out.push({ t: BOING + k * 0.09, kind: 'rubber', v: 1.2 - k * 0.28, x: gc[0], y: gc[1], z: gc[2] });
      out.push({ t: BOING + BALL.wait + 0.1, kind: 'arm', v: 0.9, x: hold[0], y: hold[1], z: hold[2] });
      return out.filter((x) => x.t < Tmax);
    };
    return {
      open: OPEN,
      runs, fixed, movers, props,
      chains: [],
      sounds,
      grounds: [{ look: 'snow', y: 0, x: [-3, 4], z: [-3, 4] }],
      balls: lineUp(A, gateS - 0.03, seed),
      finish: { run: C, s: tagRange(C, 'finish')[0] + 0.17 },
      floorY: 0,
      hill: H,
      sled,
      gift: { c: gc, plate: tip },
      ramp: { pos: rimp, at: onRamp, l: rampL, quat: rq },
      gateAt, goal: [gl0, gl1],
      point: (id, s, x = 0, y = 0) => runPoint(runs.find((r) => r.id === id).run, s, x, y),
    };
  }
}
