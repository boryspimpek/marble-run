// Film "night" – a short race through a toy forest at night: start at the tree house → alley of springy leaves → bend →
// fork round a merry-go-round on a stump → drawbridge over the stream (they wait for each other) → into the hollow of the
// great tree, down six roots inside it → out between its roots → finish by the camp fire.
// Pure data, shared by the physics (tools/sim.mjs) and the picture (night/scene.js). Items as in zones/race.js.
import { buildRun, onRun, tagRange, runPoint, sampleAt, vec, qmul, qaxis, basisQuat } from '../geometry.js';
import { lineUp } from '../lineup.js';

const { add, mul } = vec;
const DEG = Math.PI / 180;
const smooth = (u) => ((u = Math.min(1, Math.max(0, u))), u * u * (3 - 2 * u));

export const OPEN = 3.4; // the start gate opens [s]; until then the film shows the course
const BRIDGE_AT = OPEN + 11; // the drawbridge begins to come down: by then (nearly) everybody waits in front of it
const BRIDGE_DUR = 1.5;
export const LEAF = { l: 0.07, h: 0.026, d: 0.0024, lean: 40 * DEG, n: 6, pitch: 0.17, spring: 0.0098 };
export const CAROUSEL = { r: 0.05, h: 0.03, spin: 1.1 };
export const DRAW = { l: 0.17, w: 0.104, d: 0.005, rail: 0.016, up: 84 * DEG };
export const TREE = { r: 0.165, wall: 0.013, half: 0.135, gap: 0.046, step: 0.05, slope: 5, shelves: 6, w: 0.054, h: 0.03 };
const START = { x: 0, y: 0.512, z: 0 };

const yawOf = (q) => Math.atan2(q.f[2], q.f[0]);

export function nightCourse({ seed = 0 } = {}) {
  const fixed = [];
  const movers = [];
  const props = [];

  // ------------------------------------------------------------ upper track: start, leaves, bend, merry-go-round
  const A = buildRun([START.x, START.y, START.z], 0, [
    { len: 0.24, slope: 3, w: 0.19, h: 0.022, tag: 'start' },
    { len: 0.1, slope: 3, w1: 0.14, tag: 'start' },
    { len: LEAF.n * LEAF.pitch + 0.05, slope: 3, w: 0.14, h: 0.026, tag: 'leaves' },
    { turn: -180, r: 0.25, slope: 1.4, bank: 2, w: 0.14, w1: 0.11, h: 0.026, tag: 'bend' },
    { len: 0.16, slope: 1.6, w: 0.11, w1: 0.25, h: 0.022, tag: 'fork' },
    { len: 0.18, slope: 1.6, tag: 'carousel' },
    { len: 0.2, slope: 1.6, w1: 0.098, tag: 'join' },
    { len: 0.34, slope: 1.6, w: 0.098, h: 0.022, tag: 'wait' },
  ], { smooth: 0.075, rf: 0.005 });

  // gate and the wall behind the marbles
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

  // springy leaves from the left and the right in turn, leaning along the track; a marble bends them aside
  const l0 = tagRange(A, 'leaves')[0];
  for (let i = 0; i < LEAF.n; i++) {
    const s = l0 + 0.045 + i * LEAF.pitch;
    const side = i % 2 ? 1 : -1;
    const at = onRun(A, s, side * (sampleAt(A, s).w / 2 - 0.0015), LEAF.h / 2 + 0.0015);
    props.push({
      id: `leaf${i}`, look: 'leaf', mat: 'leaf', side, index: i,
      pos: at.pos,
      quat: qmul(at.quat, qaxis([0, 1, 0], side * (Math.PI / 2 - LEAF.lean))), // the leaf runs along its own +x
      hinge: { axis: [0, 1, 0], spring: LEAF.spring, damping: 0.00016 },
      shapes: [{ t: 'box', half: [LEAF.l / 2, LEAF.h / 2, LEAF.d / 2], pos: [LEAF.l / 2, 0, 0], density: 330 }, { t: 'cyl', r: 0.0022, hh: LEAF.h / 2, pos: [LEAF.l, 0, 0], density: 330 }],
    });
  }

  // the fork: a stump that turns in the middle of the track, so nobody can come to rest in front of it
  const [c0, c1] = tagRange(A, 'carousel');
  const car = onRun(A, (c0 + c1) / 2);
  movers.push({
    id: 'carousel', look: 'carousel', mat: 'wood', ...car,
    shapes: [{ t: 'cyl', r: CAROUSEL.r, hh: CAROUSEL.h / 2, pos: [0, CAROUSEL.h / 2, 0] }],
    pose: (t) => ({ pos: car.pos, quat: qmul(car.quat, qaxis([0, 1, 0], CAROUSEL.spin * t)) }),
  });

  // ------------------------------------------------------------ drawbridge: hinged at the near bank, comes down away from the marbles
  const a = A.at(-1);
  const bs = 2.2 * DEG;
  const fh = vec.norm([a.f[0], 0, a.f[2]]);
  const right = [-fh[2], 0, fh[0]];
  const hingeAt = add(a.c, [0, -0.0006, 0]);
  const board = (ang) => {
    const f = add(mul(fh, Math.cos(ang)), [0, Math.sin(ang), 0]);
    return { pos: hingeAt, quat: basisQuat(f, vec.cross(right, f), right) };
  };
  const angle = (t) => DRAW.up + (-bs - DRAW.up) * smooth((t - BRIDGE_AT) / BRIDGE_DUR);
  movers.push({
    id: 'draw', look: 'draw', mat: 'wood', ...board(DRAW.up), angle,
    shapes: [
      { t: 'box', half: [DRAW.l / 2, DRAW.d / 2, DRAW.w / 2], pos: [DRAW.l / 2, -DRAW.d / 2, 0] },
      ...[-1, 1].map((z) => ({ t: 'box', half: [DRAW.l / 2, DRAW.rail / 2, 0.0015], pos: [DRAW.l / 2, DRAW.rail / 2, z * (DRAW.w / 2 - 0.0015)] })),
    ],
    pose: (t) => board(angle(t)),
  });
  const far = add(hingeAt, add(mul(fh, DRAW.l * Math.cos(bs)), [0, -DRAW.l * Math.sin(bs), 0]));
  const D = []; // the line over the bridge, for progress and camera only
  for (let i = 0, m = Math.round(DRAW.l / 0.004); i <= m; i++) {
    const f = add(mul(fh, Math.cos(bs)), [0, -Math.sin(bs), 0]);
    D.push({ s: i * 0.004, c: add(hingeAt, mul(f, (i / m) * DRAW.l)), f, right, up: vec.cross(right, f), w: DRAW.w, h: 0.02, rf: 0.004, tag: 'draw' });
  }
  const B = buildRun(add(far, [0, -0.0012, 0]), yawOf(a), [
    { len: 0.06, slope: 1.8, w: 0.11, w1: 0.1, h: 0.024, tag: 'bank' },
    { len: 0.2, slope: 1.8, w1: 0.06, tag: 'bank' },
    { len: 0.09, slope: 2, w: 0.06, h: 0.024, tag: 'door' },
  ], { smooth: 0.06, rf: 0.005 });

  // ------------------------------------------------------------ the great tree: six roots like shelves, one under the other
  const b = B.at(-1);
  const T = TREE;
  const cx = b.c[0] - T.half + 0.004;
  const cz = b.c[2];
  const mouth = [cx, b.c[1], cz];
  const inside = [];
  const dir0 = Math.sign(b.f[0]); // −1: in from the right
  let y = b.c[1] - 0.001;
  const len = 2 * T.half - T.gap;
  for (let i = 0; i < T.shelves - 1; i++) {
    const dir = i % 2 ? -dir0 : dir0;
    const x0 = i ? cx - dir * T.half : b.c[0];
    const run = buildRun([x0, y, cz], dir > 0 ? 0 : Math.PI, [{ len: i ? len : len - 0.004, slope: T.slope, w: i ? T.w : 0.06, w1: T.w, h: T.h, tag: `root${i + 1}` }], { smooth: 0.01, rf: 0.009 });
    inside.push(run);
    if (i) fixed.push(endWall(x0 - dir * 0.003, y));
    y = run.at(-1).c[1] - T.step + (len * Math.tan(T.slope * DEG)) / 2;
  }
  function endWall(x, yy) {
    return { look: 'endWall', mat: 'moss', pos: [x, yy + 0.021, cz], quat: [0, 0, 0, 1], size: [0.006, 0.05, T.w + 0.012], shapes: [{ t: 'box', half: [0.003, 0.025, T.w / 2 + 0.006] }] };
  }
  // the last root leads out of the tree and on to the finish, towards the spectators
  const dirE = -dir0;
  const xE = cx - dirE * T.half;
  fixed.push(endWall(xE - dirE * 0.003, y));
  const E = buildRun([xE, y, cz], dirE > 0 ? 0 : Math.PI, [
    { len: 2 * T.half - 0.02, slope: 3.4, w: T.w, h: T.h, tag: `root${T.shelves}` },
    { len: 0.1, slope: 2, w: T.w, w1: 0.07, h: 0.022, tag: 'out' },
    { turn: -dirE * 90, r: 0.22, slope: 1.6, bank: 2, w: 0.07, w1: 0.1, h: 0.024, tag: 'lastBend' },
    { len: 0.1, slope: 1.5, w1: 0.13, h: 0.02, tag: 'last' },
    { len: 0.3, slope: 1.5, w: 0.13, tag: 'last' }, // wide once more: the last chance to overtake
    { len: 0.14, slope: 1.2, w: 0.13, tag: 'finish' },
    { len: 0.22, slope: 1.2, w1: 0.027, tag: 'lane' },
    { len: 0.2, slope: 1.2, w: 0.027, h: 0.014, tag: 'podium' }, // they line up in the order they came in
  ], { smooth: 0.04, rf: 0.005 });
  const e = E.at(-1);
  fixed.push({ look: 'stop', mat: 'swing', ...onRun(E, e.s - 0.004, 0, 0.006), size: [0.008, 0.018, e.w + 0.02], shapes: [{ t: 'box', half: [0.004, 0.009, e.w / 2 + 0.01] }] });

  const finishS = tagRange(E, 'finish')[0] + 0.07;
  const road = (id, run, look, mat) => ({ id, run, look, mat });
  const runs = [
    road('A', A, 'planks', 'wood'),
    { id: 'D', run: D, ghost: true },
    road('B', B, 'planks', 'wood'),
    ...inside.map((run, i) => road(`T${i + 1}`, run, 'root', 'moss')),
    road('E', E, 'log', 'wood'),
  ];

  const sounds = (Tmax) => {
    const out = [];
    const put = (t, kind, v, p) => t > 0 && t < Tmax && out.push({ t, kind, v, x: p[0], y: p[1], z: p[2] });
    put(OPEN + 0.09, 'arm', 0.9, g0.pos);
    for (let k = 0; k < 4; k++) put(BRIDGE_AT + 0.15 + k * 0.33, 'creak', 0.6, hingeAt); // the ropes of the bridge
    put(BRIDGE_AT + BRIDGE_DUR - 0.08, 'swing', 0.7, far);
    return out;
  };

  return {
    open: OPEN,
    poppers: false,
    runs, fixed, movers, props,
    chains: [],
    sounds,
    grounds: [{ look: 'floor', y: 0, x: [-2, 3], z: [-1.5, 3] }],
    balls: lineUp(A, gateS - 0.03, seed),
    finish: { run: E, s: finishS },
    floorY: 0,
    // places the picture and the shots need
    tree: { x: cx, z: cz, mouth, yIn: b.c[1], yOut: E[0].c[1], side: -dir0 },
    stream: { x: (a.c[0] + far[0]) / 2, w: DRAW.l, y: a.c[1], z: a.c[2] },
    bridge: { at: BRIDGE_AT, dur: BRIDGE_DUR, near: hingeAt, far },
    point: (id, s, x = 0, yy = 0) => runPoint(runs.find((r) => r.id === id).run, s, x, yy),
  };
}
