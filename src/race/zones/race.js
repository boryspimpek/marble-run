// Zone 1 – RACE: an asphalt road on the desk. Start gantry → bowling through traffic cones → slalom between road
// blocks → tyre-wall hairpin → level crossing with a toy train → hairpin → toll plaza (five lanes, every boom with its
// own rhythm) → downhill → jump over toy buses → banked bend → suspension bridge.
//
// Things on the road are items: { id, look, mat, pos, quat, shapes } – shapes are colliders in the item's own frame
// (x forward, y up, z right), `look` picks the builder in view/race.js. fixed = never moves, movers = pose(t),
// props = real rigid bodies (light cones) or motor-driven arms, recorded by the bake.
import { buildRun, onRun, tagRange, runPoint, sampleAt, vec, qmul, qaxis, BALL_R } from '../geometry.js';

export const START = { open: 7.4, lift: -0.0185, dur: 0.09 }; // start barrier: at [s] (until then the film shows the course, race/shots.js) it sinks into the road by [m] within [s]
const { add, mul } = vec;
const smooth = (u) => ((u = Math.min(1, Math.max(0, u))), u * u * (3 - 2 * u));

/** start barrier offset along its up vector */
export const gateLift = (t) => START.lift * smooth((t - START.open) / START.dur);

// ---------------------------------------------------------------- shapes of the toys (shared with the picture)
export const CONE = { h: 0.038, r: 0.0098, foot: 0.027, footH: 0.0032 };
const coneShapes = [
  { t: 'box', half: [CONE.foot / 2, CONE.footH / 2, CONE.foot / 2], pos: [0, CONE.footH / 2, 0], density: 150 },
  { t: 'cone', hh: CONE.h / 2 - CONE.footH / 2, r: CONE.r, pos: [0, CONE.h / 2 + CONE.footH / 2, 0], density: 45 },
];
export const BLOCK = { l: 0.062, h: 0.026, d: 0.016 }; // plastic road block
export const ARM_OPEN = (78 * Math.PI) / 180;
export const TRAIN = { cars: 3, pitch: 0.094, l: 0.084, w: 0.036, h: 0.04, speed: 0.55 };
const PLAZA = { lanes: 5, island: 0.013, len: 0.15 };

/**
 * boom barrier across the road from lateral x0 to x1 at arclength s: a light arm on a hinge, driven by a weak motor
 * towards target(t) – it rests on a marble instead of crushing it.
 */
export function boom(run, s, x0, x1, target, id, look = 'arm', y = 0.0135) {
  const at = onRun(run, s, x0, y);
  const dir = Math.sign(x1 - x0);
  const len = Math.abs(x1 - x0);
  return {
    id,
    look,
    mat: 'arm',
    ...at,
    len,
    dir,
    target, // hinge angle over time: 0 closed, ARM_OPEN up
    hinge: { axis: [1, 0, 0], sign: -dir }, // turning about "forward" lifts the far end
    shapes: [{ t: 'box', half: [0.0022, 0.0028, len / 2], pos: [0, 0, (dir * len) / 2], density: 420 }],
  };
}

/** periodic boom: open for `open` seconds every `period`, first opening at t0; 0 → ARM_OPEN within `move` s */
export const blink = (period, open, t0, move = 0.3) => (t) => {
  const u = (((t - t0) % period) + period) % period;
  return ARM_OPEN * Math.min(smooth(u / move), 1 - smooth((u - open) / move));
};

export function raceZone(start, yaw0) {
  // ------------------------------------------------------------ roads
  // slopes: 1° everywhere (the marbles must not rush); bends nearly flat – a bank that ends lifts one edge of the road,
  // and on 1° marbles stop in front of that
  const R1 = buildRun(
    start,
    yaw0,
    [
      { len: 0.3, slope: 3, w: 0.19, h: 0.02, tag: 'start' },
      { len: 0.36, slope: 1.5, tag: 'bowling' },
      { len: 0.64, slope: 1.2, tag: 'slalom' },
      { len: 0.2, slope: 1, w1: 0.115, tag: 'narrow' },
      { turn: -180, r: 0.27, slope: 1, bank: 2, h: 0.024, tag: 'tyres' },
      { len: 0.52, slope: 1, h: 0.02, tag: 'toRail' },
      { len: 0.07, slope: 1, h: 0.005, tag: 'rail' },
      { len: 0.18, slope: 1, h: 0.02, tag: 'afterRail' },
      { turn: 180, r: 0.31, slope: 1, bank: 2, h: 0.024, tag: 'hairpin' },
      { len: 0.3, slope: 1, h: 0.02, w1: 0.3, tag: 'toPlaza' },
      { len: 0.3, slope: 1, tag: 'plaza' },
      { len: 0.36, slope: 1, w1: 0.1, tag: 'merge' },
      // the only steep piece of the course: the ski jump
      { len: 0.55, slope: 12, h: 0.026, tag: 'downhill' },
      { len: 0.13, slope: -11, tag: 'kicker' },
    ],
    { smooth: 0.075, rf: 0.005 },
  );
  const lip = R1.at(-1);
  const GAP = 0.085; // the slowest marbles leave the ramp with 0.7 m/s and must get across too
  const DROP = 0.06;
  const fh = vec.norm([lip.f[0], 0, lip.f[2]]);
  const R2 = buildRun(
    add(lip.c, add(mul(fh, GAP), [0, -DROP, 0])),
    Math.atan2(fh[2], fh[0]),
    [
      { len: 0.2, slope: 3, w: 0.18, h: 0.05, tag: 'landing' },
      { len: 0.6, slope: -3.5, w1: 0.115, h: 0.04, tag: 'settle' }, // run-out: uphill, takes the speed of the jump away (1 → 0.5 m/s); steeper and the slowest ones stop
      { turn: -90, r: 0.3, slope: 1, bank: 2, h: 0.026, tag: 'bend' },
      { len: 0.16, slope: 1, h: 0.02, w1: 0.1 },
      { len: 0.62, slope: 1, tag: 'bridge' },
      { len: 0.3, slope: 1, tag: 'out' },
    ],
    { smooth: 0.08, rf: 0.005 },
  );

  const fixed = [];
  const movers = [];
  const props = [];
  const range = (run, tag) => tagRange(run, tag);
  const block = (run, s, x, yaw) =>
    fixed.push({ look: 'block', mat: 'plastic', ...onRun(run, s, x, 0, yaw), shapes: [{ t: 'box', round: 0.003, half: [BLOCK.l / 2, BLOCK.h / 2, BLOCK.d / 2], pos: [0, BLOCK.h / 2, 0] }] });
  const cone = (run, s, x, yaw = 0) => props.push({ id: `cone${props.length}`, look: 'cone', mat: 'cone', ...onRun(run, s, x, 0.0003, yaw), shapes: coneShapes });

  // ------------------------------------------------------------ start: end wall, gate, gantry with the lights (picture only)
  const w0 = R1[0].w;
  fixed.push({ look: 'wall', mat: 'plastic', ...onRun(R1, 0.004, 0, 0.02), size: [0.008, 0.044, w0], shapes: [{ t: 'box', half: [0.004, 0.022, w0 / 2] }] });
  const gateS = 0.21;
  const g0 = onRun(R1, gateS, 0, 0.0135);
  const gUp = sampleAt(R1, gateS).up;
  movers.push({
    id: 'gate',
    look: 'gate',
    mat: 'arm',
    ...g0,
    size: [0.005, 0.007, w0 - 0.004],
    shapes: [{ t: 'box', half: [0.0025, 0.0035, w0 / 2 - 0.002] }],
    pose: (t) => ({ pos: add(g0.pos, mul(gUp, gateLift(t))), quat: g0.quat }),
  });
  fixed.push({ look: 'gantry', ...onRun(R1, range(R1, 'bowling')[1], 0, 0), width: w0, shapes: [] }); // start lights over the road, past the cones

  // ------------------------------------------------------------ cones: a bowling triangle, then scattered ones
  const sl0 = range(R1, 'bowling')[0];
  for (let row = 0; row < 3; row++) for (let i = 0; i <= row; i++) cone(R1, sl0 + 0.1 + row * 0.034, (i - row / 2) * 0.04, row + i);
  block(R1, sl0 + 0.4, -0.08, -0.6); // along the kerbs, turned so that marbles slide off towards the middle
  block(R1, sl0 + 0.62, 0.08, 0.6);
  for (const [ds, x] of [[0.44, 0.03], [0.56, -0.03], [0.7, 0.035], [0.8, -0.03]]) cone(R1, sl0 + ds, x, ds * 40);

  // ------------------------------------------------------------ tyre wall on the outside of the first hairpin
  const [t0, t1] = range(R1, 'tyres');
  for (let s = t0 + 0.1; s < t1 - 0.06; s += 0.0262) {
    const q = sampleAt(R1, s);
    fixed.push({ look: 'tyres', mat: 'rubber', ...onRun(R1, s, -(q.w / 2) - 0.004, 0.013), shapes: [{ t: 'cyl', hh: 0.0135, r: 0.0125 }] });
  }

  // ------------------------------------------------------------ level crossing: boom before the rails, the train
  const [r0, r1] = range(R1, 'rail');
  const railS = (r0 + r1) / 2;
  const railQ = sampleAt(R1, railS);
  const trains = Array.from({ length: 22 }, (_, i) => START.open + 2.3 + (i - 1) * 9.4); // when the engine reaches the road
  const closed = (t) => trains.reduce((m, T) => Math.max(m, smooth((t - (T - 1.5)) / 0.4) * (1 - smooth((t - (T + 0.6)) / 0.4))), 0);
  const bw = sampleAt(R1, r0 - 0.05).w;
  props.push(boom(R1, r0 - 0.028, bw / 2 + 0.006, -bw / 2 + 0.002, (t) => ARM_OPEN * (1 - closed(t)), 'railBoom', 'railArm'));
  fixed.push({ look: 'signal', ...onRun(R1, r0 - 0.028, -bw / 2 - 0.02, 0), closed, shapes: [] });
  const along = vec.norm([railQ.right[0], 0, railQ.right[2]]); // rails run level, straight across the road
  const railY = railQ.c[1] + 0.001;
  const railQuat = qaxis([0, 1, 0], Math.atan2(-along[2], along[0]));
  // the second tunnel ends before the road of the start: there is no room for a train under it
  const railway = { look: 'railway', pos: [railQ.c[0], railY, railQ.c[2]], quat: railQuat, from: -0.13, to: 0.2, tunnel: [0.34, 0.22], road: bw, shapes: [] };
  fixed.push(railway);
  for (let c = 0; c < TRAIN.cars; c++) {
    const x = (t) => {
      const T = trains.find((v) => t < v + 2.2) ?? trains.at(-1);
      return Math.max(-1.45, Math.min(railway.to + 0.12, (t - T) * TRAIN.speed - c * TRAIN.pitch));
    };
    movers.push({
      id: `train${c}`,
      look: 'train',
      car: c,
      mat: 'plastic',
      pos: railway.pos,
      quat: railQuat,
      along,
      range: [railway.from, railway.to],
      shapes: [{ t: 'box', half: [TRAIN.l / 2, TRAIN.h / 2 - 0.005, TRAIN.w / 2], pos: [0, TRAIN.h / 2 + 0.005, 0] }],
      pose: (t) => ({ pos: add(railway.pos, mul(along, x(t))), quat: railQuat, x: x(t) }),
    });
  }

  // ------------------------------------------------------------ toll plaza: islands, booths, a boom per lane
  const [p0, p1] = range(R1, 'plaza');
  const ps = (p0 + p1) / 2;
  const pw = sampleAt(R1, ps).w;
  const lane = pw / PLAZA.lanes;
  for (let i = 1; i < PLAZA.lanes; i++)
    fixed.push({
      look: 'booth',
      mat: 'plastic',
      index: i,
      ...onRun(R1, ps, -pw / 2 + i * lane, 0),
      len: PLAZA.len,
      width: PLAZA.island,
      shapes: [
        { t: 'box', half: [PLAZA.len / 2, 0.009, PLAZA.island / 2], pos: [0, 0.009, 0] },
        { t: 'cyl', hh: 0.009, r: PLAZA.island / 2, pos: [-PLAZA.len / 2, 0.009, 0] },
        { t: 'cyl', hh: 0.009, r: PLAZA.island / 2, pos: [PLAZA.len / 2, 0.009, 0] },
        { t: 'box', half: [0.018, 0.018, 0.0062], pos: [-0.012, 0.034, 0] },
      ],
    });
  const rhythm = [[3.1, 1.0, 0.2], [2.5, 0.8, 1.3], [3.6, 1.1, 2.2], [2.8, 0.8, 0.9], [3.3, 1.0, 1.9]];
  for (let i = 0; i < PLAZA.lanes; i++) {
    const a = -pw / 2 + i * lane + (i ? PLAZA.island / 2 : 0.001);
    const b = -pw / 2 + (i + 1) * lane - (i < PLAZA.lanes - 1 ? PLAZA.island / 2 : 0.001);
    props.push(boom(R1, ps + 0.028, a, b - 0.0015, blink(...rhythm[i]), `toll${i}`));
  }
  fixed.push({ look: 'plazaRoof', ...onRun(R1, ps - 0.012, 0, 0), width: pw, lanes: PLAZA.lanes, targets: rhythm.map((r) => blink(...r)), shapes: [] });

  // ------------------------------------------------------------ the buses under the jump, the bridge
  const mid = add(lip.c, mul(fh, GAP / 2));
  fixed.push({ look: 'buses', pos: [mid[0], lip.c[1] - 0.075, mid[2]], quat: onRun(R2, 0).quat, dir: fh, gap: GAP, mat: 'plastic', shapes: [] });
  fixed.push({ look: 'bridge', run: 'R2', range: range(R2, 'bridge'), pos: [0, 0, 0], quat: [0, 0, 0, 1], shapes: [] });

  // ------------------------------------------------------------ what the toys themselves sound like
  const sounds = (T) => {
    const out = [];
    const add_ = (t, kind, v, p) => t > 0 && t < T && out.push({ t, kind, v, x: p[0], y: p[1], z: p[2] });
    add_(START.open, 'motor', 0.5, g0.pos);
    add_(START.open + START.dur, 'arm', 0.9, g0.pos);
    for (const p of props.filter((q) => q.hinge)) {
      let was = p.target(0);
      let moving = false;
      for (let t = 0.02; t < T; t += 0.02) {
        const a = p.target(t);
        if (!moving && Math.abs(a - was) > 1e-4) (moving = true), add_(t, 'motor', 0.35, p.pos);
        else if (moving && Math.abs(a - was) <= 1e-4) (moving = false), add_(t, 'arm', a < 0.1 ? 0.6 : 0.3, p.pos);
        was = a;
      }
    }
    // wheels over the rail joints, two axles per car
    const cars = movers.filter((m) => m.look === 'train');
    for (const m of cars)
      for (let t = 0; t < T; t += 1 / 240) {
        const a = m.pose(t - 1 / 240).x;
        const b = m.pose(t).x;
        for (const ax of [-0.025, 0.025]) if (Math.floor((a + ax) / 0.16) !== Math.floor((b + ax) / 0.16) && b > railway.from && b < railway.to) add_(t, 'rail', 0.5, m.pose(t).pos);
      }
    return out;
  };

  const end = R2.at(-1);
  return { id: 'race', runs: ['R1', 'R2'].map((id, i) => ({ id, run: [R1, R2][i], look: 'road', mat: 'asphalt', pillar: 'bricks' })), fixed, movers, props, sounds, startRow: { run: R1, s: gateS - 0.03 }, end: { c: end.c, yaw: Math.atan2(end.f[2], end.f[0]) } };
}
