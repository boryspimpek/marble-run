// Film "sand" – a sandpit in the garden on a sunny day: start on a sandcastle → a winding groove → a digger scoops the
// whole pack up, swings round and tips it out → a shaking sieve lets them through one by one → moles pop up under them →
// a row of dominoes runs beside the track; its last big block falls on the button that opens the gate → finish.
// Pure data, shared by the physics (tools/sim.mjs) and the picture (sand/scene.js). Items as in zones/race.js.
import { buildRun, onRun, tagRange, runPoint, sampleAt, basisQuat, vec, qmul, qaxis, qrot } from '../geometry.js';
import { lineUp } from '../lineup.js';

const { add, sub, mul } = vec;
const DEG = Math.PI / 180;
const smooth = (u) => ((u = Math.min(1, Math.max(0, u))), u * u * (3 - 2 * u));

export const OPEN = 3.6; // until then the film shows the sandpit
export const GRAB = OPEN + 4.3; // the digger lifts its bucket [s]
export const DUMP = GRAB + 2.5; // … and tips it
export const TIP = DUMP + 4.1; // the first domino is pushed
export const GATE = TIP + 2.12; // … and this is when the last one has hit the button (measured)
export const SCOOP = { l: 0.1, w: 0.1, h: 0.045, reach: 0.34, lift: 0.15 };
export const SIEVE = { w: 0.18, n: 5, bar: 0.008, h: 0.066 };
export const FIELD = { w: 0.3, l: 0.6, slope: 6 };
export const MOLE = { r: 0.0135, h: 0.024 };
export const DOMINO = { h: 0.066, d: 0.0095, w: 0.034, gap: 0.0385 };
export const PIN = { r: 0.034, w: 7 }; // the pinwheel-disc that turns before the podium
const START = [1.5, 0.44, -0.6];

export function sandCourse({ seed = 0 } = {}) {
  const fixed = [];
  const movers = [];
  const props = [];

  // ------------------------------------------------------------ start and the groove
  const A = buildRun(START, Math.PI, [
    { len: 0.25, slope: 4, w: 0.19, h: 0.026, tag: 'start' },
    { len: 0.16, slope: 5, w1: 0.09, h: 0.03, tag: 'groove' },
    { turn: 65, r: 0.13, slope: 4, bank: 6, w: 0.08, h: 0.032, tag: 'groove' },
    { turn: -130, r: 0.13, slope: 3.5, bank: 6, w: 0.08, tag: 'groove' },
    { turn: 65, r: 0.13, slope: 3.5, bank: 6, w: 0.08, tag: 'groove' },
    { len: 0.1, slope: 3, w: 0.076, tag: 'edge' },
  ], { smooth: 0.04, rf: 0.006 });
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

  // ------------------------------------------------------------ the digger
  const B = SCOOP;
  const end = A.at(-1).c;
  const hub = [end[0] - B.l / 2 - 0.006, 0, end[2] - B.reach];
  const y0 = end[1] - B.h - 0.003;
  /** direction of the arm a [rad in the plane x–z], height of the floor y, tilt k [rad, + = tips outwards] */
  const arm = (t) => {
    const u = t - GRAB;
    return {
      a: (90 + 90 * smooth((u - 0.55) / 1.75)) * DEG,
      y: y0 + B.lift * smooth(u / 0.85),
      k: (-14 * smooth(u / 0.5) * (1 - smooth((t - DUMP) / 0.3)) + 128 * smooth((t - DUMP) / 0.95) * (1 - smooth((t - DUMP - 2.2) / 1))) * DEG,
    };
  };
  const scoop = (t) => {
    const { a, y, k } = arm(t);
    const yaw = qaxis([0, 1, 0], -a);
    const quat = qmul(yaw, qaxis([0, 0, 1], -k));
    // it turns about its outer lip when it tips, about its middle when it curls
    const pivot = k > 0 ? [B.l / 2, B.h, 0] : [0, 0, 0];
    const c = [hub[0] + Math.cos(a) * B.reach, y, hub[2] + Math.sin(a) * B.reach];
    return { pos: sub(add(c, qrot(yaw, pivot)), qrot(quat, pivot)), quat, a, k };
  };
  movers.push({
    id: 'scoop', look: 'scoop', mat: 'metal',
    shapes: [
      { t: 'box', half: [B.l / 2, 0.0025, B.w / 2], pos: [0, -0.0025, 0] },
      ...[-1, 1].map((e) => ({ t: 'box', half: [B.l / 2, B.h / 2, 0.002], pos: [0, B.h / 2, e * (B.w / 2 + 0.002)] })),
      ...[-1, 1].map((e) => ({ t: 'box', half: [0.002, B.h / 2, B.w / 2], pos: [e * (B.l / 2 + 0.002), B.h / 2, 0] })),
    ],
    pose: scoop,
  });

  // ------------------------------------------------------------ the sieve shakes
  const S = SIEVE;
  const sc = [hub[0] - B.reach - B.l / 2 - 0.035, y0 + B.lift - 0.085, hub[2]];
  const bars = [];
  const pitch = S.w / S.n;
  for (let i = 1; i < S.n; i++) {
    const x = -S.w / 2 + i * pitch;
    bars.push({ t: 'box', round: 0.001, half: [S.bar / 2, 0.002, S.w / 2], pos: [x, -0.002, 0] }, { t: 'box', round: 0.001, half: [S.w / 2, 0.002, S.bar / 2], pos: [0, -0.002, x] });
  }
  for (const e of [-1, 1]) {
    bars.push({ t: 'box', half: [0.003, S.h / 2 + 0.003, S.w / 2 + 0.006], pos: [e * (S.w / 2 + 0.003), S.h / 2 - 0.003, 0] });
    bars.push({ t: 'box', half: [S.w / 2 + 0.006, S.h / 2 + 0.003, 0.003], pos: [0, S.h / 2 - 0.003, e * (S.w / 2 + 0.003)] });
  }
  const shake = (t) => smooth((t - DUMP + 0.3) / 0.3) * (1 - smooth((t - DUMP - 4.2) / 0.6));
  movers.push({
    id: 'sieve', look: 'sieve', mat: 'toy', shapes: bars,
    pose: (t) => ({ pos: add(sc, [0.013 * shake(t) * Math.sin(t * 17), 0, 0.007 * shake(t) * Math.sin(t * 11.3)]), quat: [0, 0, 0, 1] }),
  });

  // ------------------------------------------------------------ tray, moles, the bend, the gate, the finish
  const C = buildRun([sc[0], sc[1] - 0.034, sc[2] - 0.125], Math.PI / 2, [
    { len: 0.25, slope: 7, w: 0.25, h: 0.034, tag: 'tray' },
    { len: 0.08, slope: 6, w1: FIELD.w, h: 0.028, tag: 'moles' },
    { len: FIELD.l - 0.08, slope: FIELD.slope, w: FIELD.w, tag: 'moles' },
    { len: 0.17, slope: 6, w1: 0.1, h: 0.03, tag: 'bend' },
    { turn: 90, r: 0.42, slope: 3, bank: 4, w: 0.1, h: 0.03, tag: 'bend' },
    { len: 0.36, slope: 2.6, w: 0.1, tag: 'queue' },
    { len: 0.16, slope: 2.4, w: 0.1, w1: 0.12, h: 0.018, tag: 'finish' },
    { len: 0.14, slope: 2.2, w: 0.12, tag: 'finish' },
    { len: 0.13, slope: 2.8, w1: 0.027, tag: 'lane' },
    { len: 0.2, slope: 1.2, w: 0.027, h: 0.014, tag: 'podium' },
  ], { smooth: 0.04, rf: 0.005 });
  fixed.push({ look: 'trayback', mat: 'wood', ...onRun(C, 0.002, 0, 0.02), size: [0.004, 0.045, 0.25], shapes: [{ t: 'box', half: [0.002, 0.025, 0.125] }] });

  const [m0] = tagRange(C, 'moles');
  const holes = [[0.06, -0.06], [0.07, 0.065], [0.15, 0], [0.165, 0.105], [0.17, -0.105], [0.26, -0.055], [0.27, 0.06], [0.36, 0.005], [0.365, 0.112], [0.37, -0.11], [0.46, -0.058], [0.465, 0.055]];
  holes.forEach(([s, x], i) => {
    const at = onRun(C, m0 + s, x, 0);
    const up = sampleAt(C, m0 + s).up;
    const T = 1.5 + 0.23 * ((i * 5) % 7);
    /** 0 = in its hole … 1 = out */
    const out = (t) => {
      const u = (t + i * 0.77) % T;
      return smooth(u / 0.13) * (1 - smooth((u - T * 0.52) / 0.22));
    };
    movers.push({
      look: 'mole', id: `mole${i}`, react: true, index: i, mat: 'toy', ...at, out,
      shapes: [{ t: 'cyl', r: MOLE.r, hh: MOLE.h / 2, pos: [0, -MOLE.h / 2, 0] }],
      pose: (t) => ({ pos: add(at.pos, mul(up, -0.0012 + (MOLE.h - 0.002) * out(t))), quat: at.quat }),
    });
  });

  // ------------------------------------------------------------ dominoes on the inner side of the bend, on a little wall
  const D = DOMINO;
  const path = [];
  const qe = tagRange(C, 'queue')[1];
  for (let s = m0 + 0.02; s <= qe - 0.03; s += 0.002) {
    const q = sampleAt(C, s);
    path.push(runPoint(C, s, -(q.w / 2 + 0.034), 0.012));
  }
  const marks = [path[0]];
  for (const p of path) if (Math.hypot(p[0] - marks.at(-1)[0], p[2] - marks.at(-1)[2]) >= D.gap) marks.push(p);
  const last = marks.length - 1;
  marks.forEach((p, i) => {
    const n = marks[Math.min(last, i + 1)];
    const o = marks[Math.max(0, i - 1)];
    const f = vec.norm([n[0] - o[0], 0, n[2] - o[2]]);
    const q = basisQuat(f, [0, 1, 0], vec.cross(f, [0, 1, 0]));
    // each stands level, the wall goes down in little steps
    fixed.push({ look: 'ledge', mat: 'wood', index: i, pos: add(p, [0, -0.005, 0]), quat: q, half: [D.gap / 2 + 0.001, 0.005, D.w / 2 + 0.006], shapes: [{ t: 'box', half: [D.gap / 2 + 0.001, 0.005, D.w / 2 + 0.006] }] });
    const big = i === last;
    const [h, d, w] = big ? [0.12, 0.018, 0.04] : [D.h, D.d, D.w];
    props.push({ id: `domino${i}`, look: 'domino', index: i, big, mat: 'toy', size: [d, h, w], pos: add(p, [0, h / 2 + 0.0003, 0]), quat: q, shapes: [{ t: 'box', half: [d / 2, h / 2, w / 2], density: big ? 320 : 600 }] });
  });
  const lf = vec.norm(sub(marks[last], marks[last - 1]).map((v, i) => (i === 1 ? 0 : v)));
  const button = add(marks[last], add(mul(lf, 0.095), [0, -0.004, 0]));
  const bq = basisQuat(lf, [0, 1, 0], vec.cross(lf, [0, 1, 0]));
  fixed.push({ look: 'button', mat: 'rubber', pos: button, quat: bq, shapes: [{ t: 'box', half: [0.06, 0.004, 0.026] }] });
  const ff = vec.norm(sub(marks[1], marks[0]).map((v, i) => (i === 1 ? 0 : v)));
  const kick = add(marks[0], add(mul(ff, -D.d / 2 - 0.008), [0, D.h * 0.82, 0]));
  movers.push({
    id: 'kick', look: 'kick', mat: 'rubber', shapes: [{ t: 'box', half: [0.004, 0.005, 0.01] }],
    pose: (t) => ({ pos: add(kick, mul(ff, 0.02 * smooth((t - TIP) / 0.16) * (1 - smooth((t - TIP - 0.5) / 0.4)))), quat: basisQuat(ff, [0, 1, 0], vec.cross(ff, [0, 1, 0])) }),
  });

  // the gate of the finish
  const gq = onRun(C, qe - 0.004, 0, 0.0135);
  const gu = sampleAt(C, qe - 0.004).up;
  movers.push({
    id: 'barrier', look: 'barrier', mat: 'arm', ...gq, size: [0.005, 0.009, 0.098],
    shapes: [{ t: 'box', half: [0.0025, 0.0045, 0.049] }],
    pose: (t) => ({ pos: add(gq.pos, mul(gu, -0.021 * smooth((t - GATE) / 0.1))), quat: gq.quat }),
  });
  // two marbles side by side would wedge in the narrowing: a disc turns in its left wall and sends one of them ahead
  {
    const [l0] = tagRange(C, 'lane');
    const at = onRun(C, l0 + 0.109, -(0.018 + PIN.r), 0.001);
    movers.push({ look: 'disc', id: 'disc', mat: 'gum', ...at, shapes: [{ t: 'cyl', r: PIN.r, hh: 0.009, pos: [0, 0.009, 0] }], pose: (t) => ({ pos: at.pos, quat: qmul(at.quat, qaxis([0, 1, 0], PIN.w * t)) }) });
  }
  const e = C.at(-1);
  fixed.push({ look: 'stop', mat: 'swing', ...onRun(C, e.s - 0.004, 0, 0.006), size: [0.008, 0.018, e.w + 0.02], shapes: [{ t: 'box', half: [0.004, 0.009, e.w / 2 + 0.01] }] });

  // the way through the air, for progress and shots
  const ghost = (from, to, tag) => {
    const d = sub(to, from);
    const L = Math.hypot(...d);
    const f = mul(d, 1 / L);
    const right = vec.norm(vec.cross(f, [0, 1, 0]));
    return Array.from({ length: Math.round(L / 0.004) + 1 }, (_, i) => ({ s: i * 0.004, c: add(from, mul(f, i * 0.004)), f, right, up: vec.cross(right, f), w: 0.1, h: 0.03, rf: 0.004, tag }));
  };
  const dig = [];
  for (let i = 0; i <= 60; i++) {
    const p = scoop(GRAB + (i / 60) * 2.5);
    dig.push(p.pos);
  }
  const lift = [];
  let s = 0;
  dig.forEach((c, i) => {
    const n = dig[Math.min(60, i + 1)];
    const o = dig[Math.max(0, i - 1)];
    if (i) s += Math.hypot(...sub(c, dig[i - 1]));
    const d = sub(n, o);
    const f = Math.hypot(...d) > 1e-6 ? vec.norm(d) : [0, 1, 0];
    lift.push({ s, c, f, tag: 'scoop', w: 0.1, h: 0.04, rf: 0.004 });
  });
  const air = [];
  for (let d = 0, i = 0; d <= s; d += 0.004) {
    while (i < lift.length - 2 && lift[i + 1].s < d) i++;
    const f = lift[i].f;
    const right = Math.hypot(f[0], f[2]) > 0.05 ? vec.norm(vec.cross(f, [0, 1, 0])) : [1, 0, 0];
    air.push({ ...lift[i], s: d, right, up: vec.cross(right, f) });
  }
  const runs = [
    { id: 'A', run: A, look: 'sand', mat: 'sand' },
    { id: 'L', run: air, ghost: true },
    { id: 'S', run: ghost(add(sc, [0, 0.07, 0]), sc, 'sieve'), ghost: true },
    { id: 'C', run: C, look: 'sand', mat: 'sand' },
  ];
  const sounds = (Tmax) => {
    const out = [{ t: OPEN + 0.09, kind: 'arm', v: 0.9, x: g0.pos[0], y: g0.pos[1], z: g0.pos[2] }];
    for (let t = GRAB; t < DUMP + 0.9; t += 0.085) out.push({ t, kind: 'motor', v: 0.22, x: hub[0], y: 0.2, z: hub[2] });
    for (let t = DUMP; t < DUMP + 4.3; t += Math.PI / 17) out.push({ t, kind: 'toy', v: 0.22, x: sc[0], y: sc[1], z: sc[2] });
    out.push({ t: GATE + 0.05, kind: 'arm', v: 1, x: gq.pos[0], y: gq.pos[1], z: gq.pos[2] });
    return out.filter((x) => x.t < Tmax);
  };
  return {
    open: OPEN,
    runs, fixed, movers, props,
    chains: [],
    sounds,
    grounds: [{ look: 'sand', y: 0, x: [-3, 4], z: [-3, 4] }],
    balls: lineUp(A, gateS - 0.03, seed),
    finish: { run: C, s: tagRange(C, 'finish')[0] + 0.17 },
    floorY: 0,
    digger: { hub, scoop, y0 },
    sieve: { c: sc, shake },
    moles: { m0, holes },
    dominoes: { marks, button, kick, f: lf },
    point: (id, u, x = 0, y = 0) => runPoint(runs.find((r) => r.id === id).run, u, x, y),
  };
}
