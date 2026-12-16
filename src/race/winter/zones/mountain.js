// Winter zone 1 – THE SLOPE: a snowy mountain of pillows on the coffee table. Start hut → slalom down two terraces
// (sprung slalom flags, alternately left and right, push the marbles from side to side) → two hairpins → the reindeer
// sleigh crosses the road (the marbles wait at the barrier) → ski jump over a frozen stream.
//
// Items as in zones/race.js: { id, look, mat, pos, quat, shapes } in the frame of the road (x forward, y up, z right).
import { buildRun, onRun, tagRange, sampleAt, vec, qaxis } from '../../geometry.js';
import { START, gateLift, ARM_OPEN, TRAIN, boom } from '../../zones/race.js';

const { add, mul } = vec;
const smooth = (u) => ((u = Math.min(1, Math.max(0, u))), u * u * (3 - 2 * u));
const DEG = Math.PI / 180;

/** sprung slalom flag (docs/zasady-trasy.md, rule 8): a plastic flap on a hinge at the wall, turned 40° with the
 *  traffic, reaching about half way across. The stiffer one: 0.8 of a marble's weight on its tip bends it by 45°. */
export const FLAP = { len: 0.07, h: 0.017, t: 0.003, rest: 40, k: (0.8 * 0.01394 * 9.81 * 0.07) / (45 * DEG), zeta: 0.3 };
export const SLEIGH = { ...TRAIN, cars: 3 }; // two reindeer and the sleigh, sized like the toy train
export const HAIRPIN_R = 0.3;

export function mountainZone(start, yaw0) {
  // ------------------------------------------------------------ the run down the mountain
  // slalom straights at 3° (the flags brake: ~0.35 m/s), everything else at 1°
  const W1 = buildRun(
    start,
    yaw0,
    [
      { len: 0.3, slope: 3, w: 0.19, h: 0.02, tag: 'start' },
      { len: 0.16, slope: 3, w1: 0.14, h: 0.026, tag: 'chute' },
      { len: 1.6, slope: 3, tag: 'slalomA' },
      { turn: -180, r: HAIRPIN_R, slope: 1, bank: 2, h: 0.028, tag: 'turnA' },
      { len: 1.6, slope: 3, h: 0.026, tag: 'slalomB' },
      { turn: 180, r: HAIRPIN_R, slope: 1, bank: 2, h: 0.028, tag: 'turnB' },
      { len: 0.5, slope: 1, w1: 0.12, h: 0.02, tag: 'toSleigh' },
      { len: 0.07, slope: 1, h: 0.005, tag: 'sleigh' },
      { len: 0.34, slope: 1, h: 0.02, w1: 0.1, tag: 'afterSleigh' },
      { len: 0.55, slope: 12, h: 0.026, tag: 'inrun' },
      { len: 0.13, slope: -11, tag: 'kicker' },
    ],
    { smooth: 0.075, rf: 0.005 },
  );
  // ------------------------------------------------------------ the jump (the same numbers as the jump over the buses)
  const lip = W1.at(-1);
  const GAP = 0.085;
  const DROP = 0.06;
  const fh = vec.norm([lip.f[0], 0, lip.f[2]]);
  const W2 = buildRun(
    add(lip.c, add(mul(fh, GAP), [0, -DROP, 0])),
    Math.atan2(fh[2], fh[0]),
    [
      { len: 0.2, slope: 3, w: 0.18, h: 0.05, tag: 'landing' },
      { len: 0.6, slope: -3.5, w1: 0.115, h: 0.04, tag: 'outrun' }, // uphill: takes the speed of the jump away
    ],
    { smooth: 0.08, rf: 0.005 },
  );

  const fixed = [];
  const movers = [];
  const props = [];
  const range = (run, tag) => tagRange(run, tag);

  // ------------------------------------------------------------ start hut: end wall, gate (sinks into the snow)
  const w0 = W1[0].w;
  fixed.push({ look: 'wall', mat: 'wood', ...onRun(W1, 0.004, 0, 0.02), size: [0.008, 0.044, w0], shapes: [{ t: 'box', half: [0.004, 0.022, w0 / 2] }] });
  const gateS = 0.21;
  const g0 = onRun(W1, gateS, 0, 0.0135);
  const gUp = sampleAt(W1, gateS).up;
  movers.push({
    id: 'gate',
    look: 'gate',
    mat: 'arm',
    ...g0,
    size: [0.005, 0.007, w0 - 0.004],
    shapes: [{ t: 'box', half: [0.0025, 0.0035, w0 / 2 - 0.002] }],
    pose: (t) => ({ pos: add(g0.pos, mul(gUp, gateLift(t))), quat: g0.quat }),
  });
  fixed.push({ look: 'startHut', ...onRun(W1, 0.03, 0, 0), width: w0, shapes: [] });

  // ------------------------------------------------------------ slalom flags, alternately on the left and on the right
  const flags = [];
  for (const tag of ['slalomA', 'slalomB']) {
    const [a] = range(W1, tag);
    [0.2, 0.5, 0.8, 1.1, 1.4].forEach((ds, i) => {
      const s = a + ds;
      const side = (i + (tag === 'slalomB' ? 1 : 0)) % 2 ? 1 : -1;
      const q = sampleAt(W1, s);
      const at = onRun(W1, s, side * (q.w / 2 - 0.003), 0, side < 0 ? FLAP.rest * DEG : Math.PI - FLAP.rest * DEG);
      const id = `flag${flags.length}`;
      flags.push(id);
      props.push({
        id,
        look: 'flag',
        mat: 'flap',
        index: flags.length - 1,
        side,
        ...at,
        hinge: { axis: [0, -side, 0], k: FLAP.k, zeta: FLAP.zeta, len: FLAP.len, limits: [-0.05, (90 - FLAP.rest - 1) * DEG] },
        shapes: [{ t: 'box', half: [FLAP.t / 2, FLAP.h / 2, FLAP.len / 2], pos: [0, 0.0012 + FLAP.h / 2, FLAP.len / 2], density: 1050 }],
      });
    });
  }

  // ------------------------------------------------------------ the sleigh crossing: barrier before the track, the sleigh
  const [r0, r1] = range(W1, 'sleigh');
  const railS = (r0 + r1) / 2;
  const railQ = sampleAt(W1, railS);
  // when the first reindeer reaches the road; the barrier is down for 4.4 s round it, so that the pack gathers behind it
  const runs = Array.from({ length: 16 }, (_, i) => START.open - 0.2 + i * 9.4);
  const closed = (t) => runs.reduce((m, T) => Math.max(m, smooth((t - (T - 2.6)) / 0.4) * (1 - smooth((t - (T + 1.8)) / 0.4))), 0);
  const bw = sampleAt(W1, r0 - 0.05).w;
  props.push(boom(W1, r0 - 0.028, -bw / 2 - 0.006, bw / 2 - 0.002, (t) => ARM_OPEN * (1 - closed(t)), 'sleighBoom', 'sleighArm'));
  fixed.push({ look: 'signal', ...onRun(W1, r0 - 0.028, bw / 2 + 0.02, 0), closed, shapes: [] });
  // the sleigh comes from the outside of the mountain (−right) and goes into a snowdrift between the terraces
  const along = vec.norm([-railQ.right[0], 0, -railQ.right[2]]);
  const railY = railQ.c[1] + 0.001;
  const railQuat = qaxis([0, 1, 0], Math.atan2(-along[2], along[0]));
  const trail = { look: 'sleighTrail', pos: [railQ.c[0], railY, railQ.c[2]], quat: railQuat, from: -0.13, to: 0.17, drift: [0.36, 0.12], road: bw, shapes: [] };
  fixed.push(trail);
  for (let c = 0; c < SLEIGH.cars; c++) {
    const x = (t) => {
      const T = runs.find((v) => t < v + 2.2) ?? runs.at(-1);
      return Math.max(-1.45, Math.min(trail.to + 0.12, (t - T) * SLEIGH.speed - c * SLEIGH.pitch));
    };
    movers.push({
      id: `sleigh${c}`,
      look: 'sleigh',
      car: c,
      mat: 'wood',
      pos: trail.pos,
      quat: railQuat,
      along,
      range: [trail.from, trail.to],
      shapes: [{ t: 'box', half: [SLEIGH.l / 2, SLEIGH.h / 2 - 0.005, SLEIGH.w / 2], pos: [0, SLEIGH.h / 2 + 0.005, 0] }],
      pose: (t) => ({ pos: add(trail.pos, mul(along, x(t))), quat: railQuat, x: x(t) }),
    });
  }

  // ------------------------------------------------------------ the jump: tower over the inrun, a frozen stream below
  const [i0, i1] = range(W1, 'inrun');
  fixed.push({ look: 'jumpTower', ...onRun(W1, i0 + 0.04, 0, 0), width: sampleAt(W1, i0).w, shapes: [] });
  const mid = add(lip.c, mul(fh, GAP / 2));
  fixed.push({ look: 'stream', pos: [mid[0], lip.c[1] - 0.075, mid[2]], quat: onRun(W2, 0).quat, dir: fh, gap: GAP, shapes: [] });

  // ------------------------------------------------------------ what the toys sound like
  const sounds = (T) => {
    const out = [];
    const add_ = (t, kind, v, p) => t > 0 && t < T && out.push({ t, kind, v, x: p[0], y: p[1], z: p[2] });
    add_(START.open, 'motor', 0.5, g0.pos);
    add_(START.open + START.dur, 'arm', 0.9, g0.pos);
    for (const p of props.filter((q) => q.hinge && q.target)) {
      let was = p.target(0);
      let moving = false;
      for (let t = 0.02; t < T; t += 0.02) {
        const a = p.target(t);
        if (!moving && Math.abs(a - was) > 1e-4) (moving = true), add_(t, 'motor', 0.35, p.pos);
        else if (moving && Math.abs(a - was) <= 1e-4) (moving = false), add_(t, 'arm', a < 0.1 ? 0.6 : 0.3, p.pos);
        was = a;
      }
    }
    // sleigh bells: every reindeer shakes its bells with each step while it is out of the snowdrifts
    const cars = movers.filter((m) => m.look === 'sleigh');
    for (const m of cars)
      for (let t = 0; t < T; t += 0.17) {
        const x = m.pose(t).x;
        if (x > trail.from - 0.3 && x < trail.to + 0.1 && m.pose(t - 0.05).x !== x) add_(t + m.car * 0.05, 'shake', m.car === 2 ? 0.4 : 0.7, m.pose(t).pos);
      }
    return out;
  };

  const low = Math.min(...[...W1, ...W2].map((q) => q.c[1]));
  const end = W2.at(-1);
  return {
    id: 'mountain',
    runs: [
      { id: 'W1', run: W1, look: 'snowRun', mat: 'wood', pillar: 'cane' },
      { id: 'W2', run: W2, look: 'snowRun', mat: 'wood', pillar: 'cane' },
    ],
    fixed,
    movers,
    props,
    sounds,
    // a coffee table under a white cloth, up to the bend after the jump
    grounds: [{ look: 'snow', y: low - 0.035, x: [-0.2, Math.max(...W2.map((q) => q.c[0])) + 0.55], z: [-0.2, W2[0].c[2] + 0.25] }],
    startRow: { run: W1, s: gateS - 0.03 },
    flags,
    end: { c: end.c, yaw: Math.atan2(end.f[2], end.f[0]) },
  };
}
