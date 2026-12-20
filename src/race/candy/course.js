// Film "candy" – a mad sweets factory on a birthday table: start → loop-the-loop through a doughnut → lollipop wheel that
// lifts the marbles up again → biscuit stairs → jelly trampoline → pinball board of gumdrops with spinning doughnuts →
// through the mouth of a monster, down its tongue → finish by the cake.
// Pure data, shared by the physics (tools/sim.mjs) and the picture (candy/scene.js). Items as in zones/race.js.
import { buildRun, onRun, tagRange, runPoint, sampleAt, vec, qmul, qaxis, DS } from '../geometry.js';
import { lineUp } from '../lineup.js';

const { add, mul } = vec;
const DEG = Math.PI / 180;
const smooth = (u) => ((u = Math.min(1, Math.max(0, u))), u * u * (3 - 2 * u));

export const OPEN = 4; // until then the film shows the factory
export const BURP = OPEN + 15.6; // the monster opens its teeth [s]
export const LOOP = { r: 0.062, shift: 0.06, w: 0.046 };
export const WHEEL = { r: 0.135, hub: 0.03, paddles: 7, w: 0.05, lean: 18 * DEG, spin: 0.85, from: -112 * DEG, to: -9 * DEG };
export const STAIR = { n: 8, l: 0.064, drop: 0.0145, w: 0.11, h: 0.012, tilt: 2.5 };
export const MINT = { r: 0.034, w: 7 }; // at the podium, [m], [rad/s]
export const JELLY = { l: 0.3, w: 0.2, h: 0.05, tilt: 12, fall: 0.06, wall: 0.07 };
export const BOARD = { w: 0.3, l: 0.68, slope: 13 };
const START = [0, 0.752, 0];

/** a ride in the vertical plane: pieces { len, a: slope at its end [°, + = up], w, w1, h, dz: sideways shift, tag } */
export function buildRide(start, pieces) {
  const out = [];
  let c = [...start];
  let a = pieces[0].a;
  let s = 0;
  let w = pieces[0].w;
  let h = pieces[0].h;
  for (const p of pieces) {
    const n = Math.max(1, Math.round(p.len / DS));
    const ds = p.len / n;
    const a0 = a;
    const w0 = p.w ?? w;
    const w1 = p.w1 ?? w0;
    h = p.h ?? h;
    for (let i = 0; i < n; i++) {
      const u = i / n;
      const an = (a0 + (p.a - a0) * u) * DEG;
      const dz = p.dz ? (p.dz * 6 * u * (1 - u)) / p.len : 0;
      const f = vec.norm([Math.cos(an), Math.sin(an), dz]);
      const up0 = [-Math.sin(an), Math.cos(an), 0];
      const right = vec.norm(vec.cross(f, up0));
      out.push({ s, c, f, right, up: vec.cross(right, f), w: w0 + (w1 - w0) * smooth(u), h, rf: 0.005, tag: p.tag });
      const am = (a0 + ((p.a - a0) * (i + 0.5)) / n) * DEG;
      c = add(c, [Math.cos(am) * ds, Math.sin(am) * ds, dz * ds]);
      s += ds;
    }
    a = p.a;
    w = w1;
  }
  out.push({ ...out.at(-1), s, c });
  return out;
}

export function candyCourse({ seed = 0 } = {}) {
  const fixed = [];
  const movers = [];
  const props = [];
  const box = (look, mat, at, half, extra = {}) => fixed.push({ look, mat, ...at, half, shapes: [{ t: 'box', half }], ...extra });

  // ------------------------------------------------------------ start, ramp, loop, up the other side
  const A = buildRide(START, [
    { len: 0.25, a: -4, w: 0.19, h: 0.026, tag: 'start' },
    { len: 0.08, a: -30, w: 0.19, w1: 0.16, h: 0.034, tag: 'ramp' },
    { len: 0.26, a: -30, w1: LOOP.w, tag: 'ramp' },
    { len: 0.31, a: -30, tag: 'ramp' },
    { len: 0.1, a: 0, tag: 'ramp' },
    { len: 2 * Math.PI * LOOP.r, a: 360, dz: LOOP.shift, tag: 'loop' },
    { len: 0.04, a: 360, tag: 'climb' },
    { len: 0.08, a: 380, tag: 'climb' },
    { len: 0.12, a: 380, w1: 0.06, tag: 'climb' },
    { len: 0.08, a: 359, tag: 'climb' },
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

  // ------------------------------------------------------------ bend to the wheel
  const B = buildRun(A.at(-1).c, 0, [
    { len: 0.06, slope: 1, w: 0.06, h: 0.04, tag: 'bend' },
    { turn: -180, r: 0.15, slope: 1.2, bank: 18, w: 0.06, h: 0.046, tag: 'bend' },
    { len: 0.16, slope: 1.5, w1: WHEEL.w, h: 0.028, tag: 'queue' },
  ], { smooth: 0.03, rf: 0.005 });
  const b = B.at(-1);
  const z1 = b.c[2];

  // the wheel turns in the plane x–y; the marbles come in at the bottom, going to the left (−x), and leave on the left
  const W = WHEEL;
  const onArc = (th, r = W.r) => [-Math.cos(th) * r, Math.sin(th) * r, 0];
  const hub = vec.sub(add(b.c, [0, -0.0008, 0]), onArc(W.from));
  const arc = [];
  const m = Math.round(((W.to - W.from) * W.r) / DS);
  for (let i = 0; i <= m; i++) {
    const th = W.from + ((W.to - W.from) * i) / m;
    const f = [Math.sin(th), Math.cos(th), 0];
    const up = [Math.cos(th), -Math.sin(th), 0];
    arc.push({ s: i * DS, c: add(hub, onArc(th)), f, right: vec.cross(f, up), up, w: W.w, h: 0.012, rf: 0.003, tag: 'wheel' });
  }
  const paddles = [];
  const len = W.r - 0.002 - W.hub;
  for (let i = 0; i < W.paddles; i++) {
    // own frame: x to the left, so the wheel turns about z as on paper; every paddle leans back, outer end lower
    const a = (i / W.paddles) * 2 * Math.PI;
    const dir = a - W.lean;
    const tip = [Math.cos(a) * (W.r - 0.002), Math.sin(a) * (W.r - 0.002)];
    paddles.push({ t: 'box', half: [len / 2, 0.0016, W.w / 2 - 0.001], pos: [tip[0] - (Math.cos(dir) * len) / 2, tip[1] - (Math.sin(dir) * len) / 2, 0], quat: qaxis([0, 0, 1], dir), density: 420 });
  }
  const turned = qaxis([0, 1, 0], Math.PI);
  props.push({
    id: 'wheel', look: 'wheel', mat: 'arm', pos: hub, quat: turned,
    hinge: { axis: [0, 0, 1], spin: W.spin, wave: 0, torque: 0.4 },
    shapes: [...paddles, { t: 'cyl', r: W.hub, hh: W.w / 2 - 0.001, quat: qaxis([1, 0, 0], Math.PI / 2), density: 300 }],
  });
  for (const e of [-1, 1]) box(e > 0 ? 'glass' : 'backplate', 'arm', { pos: add(hub, [0, 0, e * (W.w / 2 + 0.002)]), quat: [0, 0, 0, 1] }, [W.r + 0.004, W.r + 0.004, 0.002]);
  // who misses the way out is brought down again on the right and dropped onto the track
  for (let i = 0; i < 9; i++) {
    const th = (95 + i * 11.5) * DEG;
    fixed.push({ look: 'hood', mat: 'arm', pos: add(hub, onArc(th, W.r + 0.003)), quat: qaxis([0, 0, 1], Math.PI - th), shapes: [{ t: 'box', half: [0.002, 0.0142, W.w / 2] }] });
  }

  // ------------------------------------------------------------ stairs of biscuits
  const outAt = add(hub, onArc(W.to, W.r + 0.0025));
  const O = buildRun(add(outAt, [0, -0.002, 0]), Math.PI, [
    { len: 0.1, slope: 5, w: 0.04, w1: STAIR.w, h: 0.026, tag: 'top' },
    { len: 0.05, slope: 3, tag: 'top' },
  ], { smooth: 0.02, rf: 0.004 });
  const o = O.at(-1);
  const S = STAIR;
  const steps = [];
  const line = (from, to, tag, w, h) => {
    const d = vec.sub(to, from);
    const L = Math.hypot(...d);
    const f = mul(d, 1 / L);
    const n = Math.round(L / DS);
    const right = [0, 0, -1];
    return Array.from({ length: n + 1 }, (_, i) => ({ s: i * DS, c: add(from, mul(d, i / n)), f, right, up: vec.cross(right, f), w, h, rf: 0.004, tag }));
  };
  const down = (deg) => qmul(turned, qaxis([0, 0, 1], -deg * DEG)); // x to the left and down by deg
  let top = add(o.c, [-0.001, -0.003, 0]);
  const from = top;
  for (let i = 0; i < S.n; i++) {
    const q = down(S.tilt);
    const mid = add(top, [-Math.cos(S.tilt * DEG) * S.l * 0.5, -Math.sin(S.tilt * DEG) * S.l * 0.5 - S.h / 2, 0]);
    fixed.push({ look: 'step', mat: 'biscuit', index: i, id: `step${i}`, react: true, pos: mid, quat: q, shapes: [{ t: 'box', round: 0.0015, half: [S.l / 2, S.h / 2, S.w / 2] }] });
    steps.push(mid);
    top = add(top, [-Math.cos(S.tilt * DEG) * S.l, -Math.sin(S.tilt * DEG) * S.l - (i < S.n - 1 ? S.drop : 0), 0]);
  }
  const stairs = line(from, top, 'stairs', S.w, 0.03);
  const st = stairs[0];
  const sl = stairs.at(-1).s;
  for (const e of [-1, 1]) box('rail', 'wood', { pos: add(add(from, mul(st.f, sl / 2)), [0, 0.014, e * (S.w / 2 + 0.002)]), quat: down(Math.asin(-st.f[1]) / DEG) }, [sl / 2 + 0.004, 0.026, 0.002], { side: e });

  // ------------------------------------------------------------ jelly: they fall on it and hop on
  const J = JELLY;
  const jt = add(top, [0.012, -J.fall, 0]);
  const jf = [-Math.cos(J.tilt * DEG), -Math.sin(J.tilt * DEG), 0];
  const ju = [-Math.sin(J.tilt * DEG), Math.cos(J.tilt * DEG), 0];
  const jc = add(add(jt, mul(jf, J.l / 2)), mul(ju, -J.h / 2));
  fixed.push({ look: 'jelly', id: 'jelly', react: true, mat: 'jelly', pos: jc, quat: down(J.tilt), shapes: [{ t: 'box', half: [J.l / 2, J.h / 2, J.w / 2] }] });
  for (const e of [-1, 1]) box('fence', 'wood', { pos: add(add(jc, mul(ju, J.h / 2 + J.wall / 2 - 0.004)), [0, 0, e * (J.w / 2 + 0.002)]), quat: down(J.tilt) }, [J.l / 2 + 0.02, J.wall / 2, 0.002], { side: e });
  box('fenceBack', 'wood', { pos: add(jt, [0.004, 0.018, 0]), quat: turned }, [0.002, 0.026, J.w / 2]);
  const jellyRun = line(jt, add(jt, mul(jf, J.l)), 'jelly', J.w, 0.05);

  // ------------------------------------------------------------ catch them, round the corner, the pinball board
  const C = buildRun(add(jellyRun.at(-1).c, [-0.001, -0.004, 0]), Math.PI, [
    { len: 0.07, slope: 7, w: J.w, h: 0.06, tag: 'catch' },
    { len: 0.17, slope: 5, w1: 0.08, h: 0.045, tag: 'catch' },
    { turn: 90, r: 0.13, slope: 2.5, bank: 4, w: 0.08, h: 0.032, tag: 'corner' },
    { len: 0.04, slope: 3, tag: 'corner' },
    { len: 0.11, slope: 7, w1: BOARD.w, h: 0.03, tag: 'board' },
    { len: BOARD.l, slope: BOARD.slope, w: BOARD.w, tag: 'board' },
    { len: 0.17, slope: 9, w1: 0.07, tag: 'throat' },
    { len: 0.12, slope: 3, w: 0.07, h: 0.026, tag: 'mouth' },
    { len: 0.1, slope: 2, w1: 0.12, h: 0.016, tag: 'tongue' },
    { len: 0.36, slope: 1.8, w: 0.12, tag: 'tongue' },
    { len: 0.13, slope: 1.4, w: 0.12, h: 0.018, tag: 'finish' },
    { len: 0.13, slope: 2.2, w1: 0.027, tag: 'lane' },
    { len: 0.2, slope: 1.2, w: 0.027, h: 0.014, tag: 'podium' },
  ], { smooth: 0.04, rf: 0.005 });

  // gumdrops in staggered rows, three big doughnuts that spin and throw the marbles about
  const [p0] = tagRange(C, 'board');
  const rows = 12;
  const donuts = [[1.5, -0.062, 3.2], [4, 0.07, -3.6], [6.5, -0.066, 3.9], [9, 0.058, -3.4]].map(([r, x, w]) => ({ s: p0 + 0.135 + r * 0.053, x, w }));
  for (let i = 0; i < rows; i++) {
    const s = p0 + 0.135 + i * 0.053;
    const n = i % 2 ? 5 : 4;
    for (let j = 0; j < n; j++) {
      const x = (j - (n - 1) / 2) * 0.058;
      if (donuts.some((d) => Math.hypot(d.s - s, d.x - x) < 0.03 + 0.008 + 0.024)) continue;
      const id = `gum${i}_${j}`;
      fixed.push({ look: 'gum', id, react: true, mat: 'gum', tint: (i * 3 + j * 5) % 6, ...onRun(C, s, x, 0), shapes: [{ t: 'cyl', r: 0.0082, hh: 0.011, pos: [0, 0.011, 0] }] });
    }
  }
  donuts.forEach((d, i) => {
    const at = onRun(C, d.s, d.x, 0.0006);
    movers.push({ look: 'donut', id: `donut${i}`, react: true, index: i, mat: 'gum', ...at, shapes: [{ t: 'cyl', r: 0.03, hh: 0.011, pos: [0, 0.011, 0] }], pose: (t) => ({ pos: at.pos, quat: qmul(at.quat, qaxis([0, 1, 0], d.w * t)) }) });
  });

  // the monster keeps its teeth shut until everybody is there, then it burps
  const tq = onRun(C, tagRange(C, 'mouth')[1] - 0.014, 0, 0.012);
  const tUp = sampleAt(C, tagRange(C, 'mouth')[1] - 0.014).up;
  movers.push({
    id: 'teeth', look: 'teeth', mat: 'gum', ...tq, width: 0.068,
    shapes: [{ t: 'box', half: [0.003, 0.012, 0.034] }],
    pose: (t) => ({ pos: add(tq.pos, mul(tUp, -0.0265 * smooth((t - BURP) / 0.12))), quat: tq.quat }),
  });

  const e = C.at(-1);
  // two marbles side by side would wedge in the narrowing: a mint turns in its left wall and sends one of them ahead
  {
    const [l0] = tagRange(C, 'lane');
    const at = onRun(C, l0 + 0.109, -(0.018 + MINT.r), 0.001);
    movers.push({ look: 'mint', id: 'mint', mat: 'gum', ...at, shapes: [{ t: 'cyl', r: MINT.r, hh: 0.009, pos: [0, 0.009, 0] }], pose: (t) => ({ pos: at.pos, quat: qmul(at.quat, qaxis([0, 1, 0], MINT.w * t)) }) });
  }
  fixed.push({ look: 'stop', mat: 'swing', ...onRun(C, e.s - 0.004, 0, 0.006), size: [0.008, 0.018, e.w + 0.02], shapes: [{ t: 'box', half: [0.004, 0.009, e.w / 2 + 0.01] }] });

  const runs = [
    { id: 'A', run: A, look: 'ride', mat: 'plastic' },
    { id: 'B', run: B, look: 'ride', mat: 'plastic' },
    { id: 'W', run: arc, look: 'arc', mat: 'plastic' },
    { id: 'O', run: O, look: 'ride', mat: 'plastic' },
    { id: 'S', run: stairs, ghost: true },
    { id: 'J', run: jellyRun, ghost: true },
    { id: 'C', run: C, look: 'board', mat: 'plastic' },
  ];
  const sounds = (Tmax) => {
    const out = [{ t: OPEN + 0.09, kind: 'arm', v: 0.9, x: g0.pos[0], y: g0.pos[1], z: g0.pos[2] }];
    for (let k = 0; k < 5; k++) out.push({ t: BURP - 0.1 + k * 0.045, kind: 'rubber', v: 1.1 - k * 0.15, x: tq.pos[0], y: tq.pos[1], z: tq.pos[2] }); // burp
    // the ratchet of the wheel
    for (let t = 0.2; t < Tmax; t += (2 * Math.PI) / W.spin / W.paddles / 3) out.push({ t, kind: 'motor', v: 0.16, x: hub[0], y: hub[1], z: hub[2] });
    return out;
  };
  return {
    open: OPEN,
    runs, fixed, movers, props,
    chains: [],
    sounds,
    grounds: [{ look: 'table', y: 0, x: [-2, 3], z: [-2, 3] }],
    balls: lineUp(A, gateS - 0.03, seed),
    finish: { run: C, s: tagRange(C, 'finish')[0] + 0.06 },
    floorY: 0,
    mouth: { pos: tq.pos, quat: tq.quat },
    wheel: { hub, z: z1 },
    loop: { c: add(A.find((q) => q.tag === 'loop').c, [0, LOOP.r, LOOP.shift / 2]) },
    stairs: { from, to: top },
    jelly: { c: jc, top: jt, f: jf, u: ju },
    point: (id, s, x = 0, y = 0) => runPoint(runs.find((r) => r.id === id).run, s, x, y),
  };
}
