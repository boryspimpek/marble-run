// Zone 3 – SPACE: under the desk, behind a blanket with glowing stars. Neon track → once round the ringed planet →
// S-bend → docking bay with two turning satellites (their solar panels let the marbles through one by one) → the black
// hole (a vortex funnel the marbles circle round and drop through) → out from under the blanket into the light.
// Items as in zones/race.js; a fixed item with F is a funnel (collider = the surface of revolution).
import { buildRun, onRun, tagRange, runPoint, funnelShape, vec } from '../geometry.js';

const { add, mul, norm } = vec;
export const SAT = { arms: 4, r: 0.104, hub: 0.017, h: 0.011, spin: 1.9 };
export const RING_R = 0.3;

export function spaceZone(start, yaw0) {
  const neon = { smooth: 0.07, rf: 0.005 };
  const S1 = buildRun(
    start,
    yaw0,
    [
      { len: 0.75, slope: 1, w: 0.072, w1: 0.09, h: 0.034, tag: 'airlock' }, // high walls: the marbles drop in from the log
      { len: 0.63, slope: 1, h: 0.024, tag: 'launch' },
      { turn: -60, r: RING_R, slope: 1.3, bank: 2, tag: 'ringIn' }, // steep enough to get under itself after one turn
      { turn: -300, r: RING_R, slope: 1.3, bank: 2, tag: 'ring' },
      { turn: 50, r: 0.35, slope: 1, bank: 2, tag: 'drift' },
      { turn: -50, r: 0.35, slope: 1, bank: 2, tag: 'drift' },
      { len: 0.2, slope: 1, w1: 0.23, tag: 'approach' },
      { len: 0.5, slope: 1, tag: 'dock' },
      { len: 0.25, slope: 1, w1: 0.074, tag: 'undock' },
      { len: 0.3, slope: 1, tag: 'toHole' },
    ],
    neon,
  );

  // ------------------------------------------------------------ the black hole: the track ends tangentially inside its rim
  const a = S1.at(-1);
  const F = { R: 0.18, rh: 0.021, rc: 0.045, k: 0.0036, cone: 1.2, wall: 0.03, tube: 0.045 };
  const rIn = F.R - 0.041;
  const fh = norm([a.f[0], 0, a.f[2]]);
  const left = norm([fh[2], 0, -fh[0]]);
  F.center = add(add(a.c, mul(left, rIn)), [0, -F.wall - 0.008, 0]);
  const fy = funnelShape(F);
  const bottom = F.center[1] + fy(F.rh) - F.tube;
  // a "ghost" run: a spiral down to the hole (only for progress and camera)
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

  // ------------------------------------------------------------ out again: from under the hole towards the light
  const S2 = buildRun(add([F.center[0], bottom - 0.026, F.center[2]], mul(fh, -0.046)), Math.atan2(fh[2], fh[0]), [
    { len: 0.16, slope: 3, w: 0.085, h: 0.05, tag: 'catch' },
    { len: 0.12, slope: 1, h: 0.026, tag: 'return' },
    { turn: -40, r: 0.42, slope: 1, bank: 2, h: 0.024, tag: 'return' },
    { turn: 40, r: 0.42, slope: 1, bank: 2, tag: 'return' },
    { len: 0.73, slope: 1, w1: 0.1, tag: 'exit' },
  ], neon);

  const fixed = [];
  const props = [];
  fixed.push({ look: 'backstop', mat: 'neon', ...onRun(S2, 0.002, 0, 0.026), size: [0.006, 0.056, 0.092], shapes: [{ t: 'box', half: [0.003, 0.028, 0.046] }] });
  fixed.push({ look: 'blackHole', mat: 'neon', F, pos: F.center, quat: [0, 0, 0, 1], shapes: [] });

  // the ringed planet in the middle of the loop
  const r0 = tagRange(S1, 'ringIn')[0];
  const r1 = tagRange(S1, 'ring')[1];
  const q0 = S1.find((q) => q.s >= r0);
  const right = norm([q0.right[0], 0, q0.right[2]]);
  const y0 = q0.c[1];
  const y1 = S1.find((q) => q.s >= r1).c[1];
  const centre = add(add(q0.c, mul(right, RING_R)), [0, (y1 - y0) / 2, 0]);
  fixed.push({ look: 'planet', pos: centre, quat: [0, 0, 0, 1], r: 0.15, shapes: [] });

  // ------------------------------------------------------------ the docking bay: satellites on the kerbs, turning with the traffic
  const [d0, d1] = tagRange(S1, 'dock');
  [[0.14, -1], [0.37, 1]].forEach(([ds, side], i) => {
    const s = d0 + ds;
    const at = onRun(S1, s, side * (0.23 / 2 - 0.006), SAT.h);
    const shapes = [{ t: 'cyl', r: SAT.hub, hh: 0.01, density: 300 }];
    for (let k = 0; k < SAT.arms; k++) {
      const an = (k / SAT.arms) * 2 * Math.PI + i * 0.5;
      const rm = (SAT.r + SAT.hub) / 2;
      shapes.push({ t: 'box', half: [(SAT.r - SAT.hub) / 2, 0.005, 0.0016], pos: [Math.cos(an) * rm, 0, -Math.sin(an) * rm], quat: [0, Math.sin(an / 2), 0, Math.cos(an / 2)], density: 260 });
    }
    props.push({ id: `sat${i}`, look: 'satellite', index: i, mat: 'arm', ...at, hinge: { axis: [0, -side, 0], spin: SAT.spin, wave: 0.25, torque: 0.0016 }, shapes });
  });

  // solar panels click over a ratchet, two marks per second
  const sounds = (T) => {
    const out = [];
    for (const p of props) for (let t = 0.3; t < T; t += (2 * Math.PI) / SAT.arms / SAT.spin / 2) out.push({ t, kind: 'motor', v: 0.16, x: p.pos[0], y: p.pos[1], z: p.pos[2] });
    return out;
  };

  const end = S2.at(-1);
  const run = (id, r) => ({ id, run: r, look: 'neon', mat: 'neon', space: true });
  return {
    id: 'space',
    runs: [run('S1', S1), { id: 'V', run: V, ghost: true, space: true }, { ...run('S2', S2), railing: ['catch', 'return', 0.012] }],
    fixed,
    movers: [],
    props,
    sounds,
    grounds: [],
    F,
    planet: centre,
    launchFrom: runPoint(S1, 0, 0, 0),
    end: { c: end.c, yaw: Math.atan2(end.f[2], end.f[0]) },
  };
}
