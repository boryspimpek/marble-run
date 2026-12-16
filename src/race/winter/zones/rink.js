// Winter zone 3 – THE RINK: a frozen pond shaped like a funnel (as the black hole of the toy course: the marbles circle
// round it, faster and faster, and drop through the hole in the middle) → out underneath it, round to the finish.
// A fixed item with F is a funnel (collider = the surface of revolution, geometry.js funnelSurface).
import { buildRun, onRun, funnelShape, vec } from '../../geometry.js';

const { add, mul, norm } = vec;

export function rinkZone(start, yaw0) {
  const ice = { smooth: 0.07, rf: 0.005 };
  const R1 = buildRun(start, yaw0, [
    { len: 0.3, slope: 1, w: 0.078, w1: 0.09, h: 0.03, tag: 'toRink' },
    { turn: 40, r: 0.4, slope: 1, bank: 2, h: 0.026, tag: 'toRink' },
    { turn: -40, r: 0.4, slope: 1, bank: 2, tag: 'toRink' },
    { len: 0.35, slope: 1, tag: 'rinkIn' },
  ], ice);

  // ------------------------------------------------------------ the funnel: the track ends tangentially inside its rim
  const a = R1.at(-1);
  const F = { R: 0.18, rh: 0.021, rc: 0.045, k: 0.0036, cone: 1.2, wall: 0.03, tube: 0.045 };
  const rIn = F.R - 0.041;
  const fh = norm([a.f[0], 0, a.f[2]]);
  const left = norm([fh[2], 0, -fh[0]]);
  F.center = add(add(a.c, mul(left, rIn)), [0, -F.wall - 0.008, 0]);
  const fy = funnelShape(F);
  const bottom = F.center[1] + fy(F.rh) - F.tube;
  // a "ghost" run: a spiral down to the hole (only for progress and camera); its id must be V (tools/sim.mjs)
  const V = [];
  const turns = 2.25;
  const a0 = Math.atan2(a.c[2] - F.center[2], a.c[0] - F.center[0]);
  const path = (u) => {
    const r = F.rh * 0.3 + (rIn - F.rh * 0.3) * (1 - u) ** 1.25;
    const an = a0 - u * turns * 2 * Math.PI; // the marbles come in turning left
    return [F.center[0] + r * Math.cos(an), F.center[1] + (r > F.rh ? fy(r) : fy(F.rh)) + 0.001, F.center[2] + r * Math.sin(an)];
  };
  const pts = Array.from({ length: 1200 }, (_, i) => path(i / 1199));
  pts.push(...Array.from({ length: 20 }, (_, i) => [F.center[0], F.center[1] + fy(F.rh) - (F.tube + 0.02) * ((i + 1) / 20), F.center[2]]));
  let acc = 0;
  let next = 0;
  pts.forEach((p, i) => {
    if (i) acc += Math.hypot(...vec.sub(p, pts[i - 1]));
    if (acc < next) return;
    const f = norm(vec.sub(pts[Math.min(pts.length - 1, i + 1)], pts[Math.max(0, i - 1)]));
    V.push({ s: next, c: p, f, right: [1, 0, 0], up: [0, 1, 0], w: 0.07, h: 0.02, rf: 0.004, tag: 'hole' });
    next += 0.004;
  });

  // ------------------------------------------------------------ out again: from under the pond to the finish
  const R2 = buildRun(add([F.center[0], bottom - 0.026, F.center[2]], mul(fh, -0.046)), Math.atan2(fh[2], fh[0]), [
    { len: 0.16, slope: 3, w: 0.085, h: 0.05, tag: 'catch' },
    { len: 0.12, slope: 1, h: 0.026, tag: 'return' },
    { turn: -90, r: 0.36, slope: 1, bank: 2, h: 0.024, tag: 'return' }, // round towards the mountain: the finish is by the start
    { len: 0.6, slope: 1, w1: 0.1, tag: 'exit' },
  ], ice);

  const fixed = [];
  fixed.push({ look: 'backstop', mat: 'ice', ...onRun(R2, 0.002, 0, 0.026), size: [0.006, 0.056, 0.092], shapes: [{ t: 'box', half: [0.003, 0.028, 0.046] }] });
  fixed.push({ look: 'pond', mat: 'ice', F, pos: F.center, quat: [0, 0, 0, 1], shapes: [] });

  const end = R2.at(-1);
  const run = (id, r, more = {}) => ({ id, run: r, look: 'ice', mat: 'ice', pillar: 'cane', ...more });
  return {
    id: 'rink',
    runs: [run('R1', R1), { id: 'V', run: V, ghost: true }, run('R2', R2, { railing: ['catch', 'return', 0.012] })],
    fixed,
    movers: [],
    props: [],
    sounds: () => [],
    grounds: [],
    F,
    end: { c: end.c, yaw: Math.atan2(end.f[2], end.f[0]) },
  };
}
