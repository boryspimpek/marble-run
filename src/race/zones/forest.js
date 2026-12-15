// Zone 2 – FOREST: a gate of books → boardwalk of loose planks with three swinging logs → rope bridge over a canyon
// (every plank a real body, it sags and sways under the marbles) → meadow of springy mushrooms → water mill turned
// by a weak motor → spiral round a hollow tree → hollow log. Items as in zones/race.js; a chain = planks linked into
// a rope bridge (built by tools/sim.mjs).
import { buildRun, onRun, tagRange, sampleAt, basisQuat, vec, qmul, qaxis } from '../geometry.js';

const { add, mul, norm } = vec;
export const PLANK = { pitch: 0.02, n: 36, w: 0.084, h: 0.0042, rail: 0.03 };
export const SWING = { l: 0.034, /* + round ends */ r: 0.0125, rope: 0.15, amp: 0.2, /* a free lane stays open along both sides: slow marbles would never get past a log that sweeps the whole deck */ period: 0.78 } // period = that of a real pendulum this long;
export const MILL = { r: 0.076, w: 0.086, paddles: 5, hub: 0.026, spin: 3, wave: 0.4 };
const SPIRAL_R = 0.25; // wide, so that a gentle slope is enough to get under the turn above
export const TRUNK_R = 0.12; // slim: the far side of the spiral shows behind it

export function forestZone(start, yaw0) {
  const boards = { smooth: 0.08, rf: 0.004, planks: { pitch: PLANK.pitch, amp: 0 } }; // amp = depth of the gaps between boards: on 1° even 0.06 mm stops a slow marble, so they are only drawn
  // ------------------------------------------------------------ boardwalk
  const F1 = buildRun(
    start,
    yaw0,
    [
      { len: 0.24, slope: 1, w: 0.1, w1: 0.155, h: 0.02, tag: 'portal' },
      { len: 0.84, slope: 1, h: 0.027, tag: 'walk' },
      { turn: 90, r: 0.25, slope: 1, bank: 2, h: 0.032, tag: 'turnA' },
      { len: 0.14, slope: 1, w1: 0.084, h: 0.026, tag: 'deckA' },
    ],
    boards,
  );
  // ------------------------------------------------------------ rope bridge (a "ghost" run: only the line, for camera and progress)
  const a = F1.at(-1);
  const fh = norm([a.f[0], 0, a.f[2]]);
  const rightH = [-fh[2], 0, fh[0]];
  const L = PLANK.n * PLANK.pitch;
  const DROP = 0.044;
  const SAG = 0.007;
  const STRETCH = 0.002; // the joints give a little: pull the bridge tighter by this much
  const span = Math.sqrt(L * L - DROP * DROP) - ((8 / 3) * SAG * SAG) / L + STRETCH;
  const line = (u) => add(a.c, add(mul(fh, u * span), [0, -DROP * u - SAG * 4 * u * (1 - u) - 0.0015, 0])); // 1.5 mm lower than the deck: slow marbles stop in front of the smallest step up
  const G = [];
  const m = Math.round(L / 0.004);
  for (let i = 0; i <= m; i++) {
    const p = line(i / m);
    const q = line(Math.min(1, (i + 1) / m));
    const o = line(Math.max(0, (i - 1) / m));
    const f = norm(vec.sub(q, o));
    G.push({ s: i * 0.004, c: p, f, right: rightH, up: vec.cross(rightH, f), w: PLANK.w, h: 0.028, rf: 0.004, tag: 'rope' });
  }
  const at = (i) => add(line(i / PLANK.n), [0, -PLANK.h / 2, 0]);
  const planks = Array.from({ length: PLANK.n }, (_, i) => {
    const p = at(i);
    const q = at(i + 1);
    const f = norm(vec.sub(q, p));
    return {
      id: `plank${i}`,
      look: 'plank',
      index: i,
      mat: 'plank',
      chain: 'rope',
      pos: mul(add(p, q), 0.5),
      quat: basisQuat(f, vec.cross(rightH, f), rightH),
      shapes: [
        { t: 'box', half: [PLANK.pitch * 0.46, PLANK.h / 2, PLANK.w / 2], density: 3000 }, // heavy planks = a taut bridge: a gentle slope is enough to get across
        ...[-1, 1].map((z) => ({ t: 'box', half: [PLANK.pitch * 0.5, 0.015, 0.0015], pos: [0, 0.015, (z * PLANK.w) / 2], density: 55 })), // the net
      ],
    };
  });
  const chain = { id: 'rope', run: 'G', from: at(0), to: at(PLANK.n), pitch: PLANK.pitch, half: PLANK.w / 2, k: 420, c: 0.03 };

  // ------------------------------------------------------------ bend, meadow, mill
  const F2 = buildRun(add(line(1), [0, -0.001, 0]), Math.atan2(fh[2], fh[0]), [
    { len: 0.14, slope: 1, w: 0.09, h: 0.026, w1: 0.1, tag: 'deckB' },
    { turn: 90, r: 0.24, slope: 1, bank: 2, h: 0.024, tag: 'turnB' },
    { len: 0.24, slope: 1, h: 0.028, w1: 0.28, tag: 'widen' },
  ], boards);
  const yaw = (q) => Math.atan2(q.f[2], q.f[0]);
  const M = buildRun(F2.at(-1).c, yaw(F2.at(-1)), [
    { len: 0.08, slope: 1.5, w: 0.28, h: 0.03, tag: 'meadow' },
    { len: 0.6, slope: 1.5, tag: 'meadow' },
    { len: 0.06, slope: 1.5, tag: 'meadow' },
  ], { smooth: 0.06, rf: 0.006 });
  const F3 = buildRun(M.at(-1).c, yaw(M.at(-1)), [
    { len: 0.28, slope: 1, w: 0.303, w1: 0.1, h: 0.028, tag: 'merge2' },
    { len: 0.26, slope: 1, h: 0.028, tag: 'mill' },
    { len: 0.09, slope: 1, w1: 0.07, h: 0.022, tag: 'toHelix' },
    { turn: 450, r: SPIRAL_R, slope: 1.5, bank: 2, h: 0.026, tag: 'helix' }, // 1¼ turns round the tree
    { len: 0.1, slope: 1, tag: 'fromHelix' },
  ], boards);
  const H = buildRun(F3.at(-1).c, yaw(F3.at(-1)), [
    { len: 0.5, slope: 1, w: 0.072, h: 0.036, tag: 'log' },
  ], { smooth: 0.05, rf: 0.03 });

  const fixed = [];
  const movers = [];
  const props = [...planks];

  fixed.push({ look: 'bookGate', ...onRun(F1, 0.12, 0, 0), width: 0.14, shapes: [] });

  // ------------------------------------------------------------ swinging logs, hung from frames over the boardwalk
  const [w0] = tagRange(F1, 'walk');
  [0.2, 0.43, 0.66].forEach((ds, i) => {
    const s = w0 + ds;
    const q = sampleAt(F1, s);
    const pivot = add(q.c, [0, SWING.rope + SWING.r + 0.0045, 0]);
    const f = norm([q.f[0], 0, q.f[2]]);
    const base = basisQuat(f, [0, 1, 0], [-f[2], 0, f[0]]);
    const angle = (t) => SWING.amp * Math.sin((t / SWING.period) * 2 * Math.PI + [0.4, 2.6, 4.6][i]) * (i === 1 ? 1 : -1);
    fixed.push({ look: 'gallows', pos: pivot, quat: base, floor: q.c, width: q.w, shapes: [] });
    // a real pendulum kept going by a weak push, so it bounces off a marble instead of pinning it to the fence
    props.push({
      id: `log${i}`,
      look: 'swingLog',
      mat: 'swing',
      pos: pivot,
      quat: base,
      target: angle,
      hinge: { axis: [1, 0, 0], pendulum: SWING.rope },
      shapes: [{ t: 'cyl', r: SWING.r, hh: SWING.l / 2, pos: [0, -SWING.rope, 0], quat: qaxis([0, 0, 1], Math.PI / 2), density: 620 }, ...[-1, 1].map((e) => ({ t: 'ball', r: SWING.r, pos: [(e * SWING.l) / 2, -SWING.rope, 0], density: 300 }))],
    });
  });

  // rope fence along the boardwalk: the logs push hard
  const mid = w0 + 0.43;
  const fl = 0.8;
  for (const side of [-1, 1]) fixed.push({ look: 'fence', mat: 'rope', len: fl, side, ...onRun(F1, mid, side * (sampleAt(F1, mid).w / 2 + 0.0015), 0), shapes: [{ t: 'box', half: [fl / 2, 0.026, 0.0015], pos: [0, 0.032, 0] }] });

  // ------------------------------------------------------------ mushrooms: springy, staggered
  const mush = [];
  const mLen = M.at(-1).s;
  const rows = 6;
  for (let i = 0; i < rows; i++) {
    const s = 0.07 + ((mLen - 0.14) * i) / (rows - 1);
    const n = i % 2 ? 4 : 3;
    for (let j = 0; j < n; j++) {
      const k = Math.sin(i * 37.7 + j * 91.3) * 43758.5;
      const u = k - Math.floor(k);
      const r = 0.013 + u * 0.0035;
      const x = (j - (n - 1) / 2) * (n === 4 ? 0.061 : 0.074) + (u - 0.5) * 0.004; // every gap (also to the kerb) wider than a marble
      const id = `mush${mush.length}`;
      mush.push(id);
      const on = onRun(M, s + (u - 0.5) * 0.02, x, 0, u * 6);
      const spin = (mush.length % 2 ? 1 : -1) * 1.3; // they turn slowly, so no marble can come to rest against one
      movers.push({ look: 'mushroom', id, react: true, mat: 'mushroom', r, tint: Math.floor(u * 97) % 3, ...on, pose: (t) => ({ pos: on.pos, quat: qmul(on.quat, qaxis([0, 1, 0], spin * t)) }), shapes: [{ t: 'cyl', r, hh: 0.015, pos: [0, 0.015, 0] }] });
    }
  }

  // ------------------------------------------------------------ the water mill
  const [m0, m1] = tagRange(F3, 'mill');
  const ms = (m0 + m1) / 2 + 0.02;
  const hub = onRun(F3, ms, 0, MILL.r + 0.0035);
  const paddles = [];
  for (let i = 0; i < MILL.paddles; i++) {
    const an = (i / MILL.paddles) * 2 * Math.PI + 0.3;
    const rm = (MILL.r + MILL.hub) / 2;
    paddles.push({ t: 'box', half: [(MILL.r - MILL.hub) / 2, 0.0022, MILL.w / 2], pos: [Math.cos(an) * rm, Math.sin(an) * rm, 0], quat: qaxis([0, 0, 1], an), density: 420 });
  }
  props.push({ id: 'mill', look: 'mill', mat: 'wood', ...hub, hinge: { axis: [0, 0, 1], spin: MILL.spin, wave: MILL.wave, torque: 0.0045 }, shapes: [...paddles, { t: 'cyl', r: MILL.hub, hh: MILL.w / 2, quat: qaxis([1, 0, 0], Math.PI / 2), density: 300 }] });
  fixed.push({ look: 'millHouse', ...hub, run: 'F3', s: ms, shapes: [] });

  // ------------------------------------------------------------ the tree the spiral winds round
  const [h0, h1] = tagRange(F3, 'helix');
  const q0 = sampleAt(F3, h0);
  const left = norm([-q0.right[0], 0, -q0.right[2]]);
  const centre = add(q0.c, mul(left, SPIRAL_R));
  const yTop = q0.c[1];
  const yBot = sampleAt(F3, h1).c[1];
  fixed.push({ look: 'hollowTree', mat: 'wood', pos: [centre[0], yBot, centre[2]], quat: [0, 0, 0, 1], height: yTop - yBot, shapes: [{ t: 'cyl', r: TRUNK_R, hh: (yTop - yBot) / 2 + 0.04, pos: [0, (yTop - yBot) / 2, 0] }] });

  // ------------------------------------------------------------ sounds: logs creak at the end of every swing, the mill clacks
  const sounds = (T) => {
    const out = [];
    for (const mv of props.filter((p) => p.look === 'swingLog'))
      for (let t = 0; t < T; t += 1 / 120) {
        const v0 = mv.target(t) - mv.target(t - 1 / 120);
        const v1 = mv.target(t + 1 / 120) - mv.target(t);
        if (v0 * v1 < 0) out.push({ t, kind: 'creak', v: 0.5, x: mv.pos[0], y: mv.pos[1], z: mv.pos[2] });
      }
    for (let t = 0.2; t < T; t += (2 * Math.PI) / MILL.paddles / MILL.spin) out.push({ t, kind: 'splash', v: 0.5, x: hub.pos[0], y: hub.pos[1], z: hub.pos[2] });
    return out;
  };

  // ------------------------------------------------------------ ground: terraces of felt, the canyon under the bridge
  const low = Math.min(...H.map((q) => q.c[1]), yBot) - 0.095; // room for the first metre of the space track too
  const t1 = a.c[1] - 0.1;
  const t2 = Math.min(...M.map((q) => q.c[1])) - 0.055;
  const bx = [start[0] - 0.095, /* the desk (and the blanket of the space zone) begins here */ F2.at(-1).c[0] + 0.36];
  const bz = [centre[2] - SPIRAL_R - 0.26, a.c[2] + 0.36];
  const grounds = [
    { look: 'felt', y: t1, x: [bx[0], a.c[0] + 0.02], z: [start[2] - 0.08, bz[1]] },
    { look: 'felt', y: t2, x: [line(1)[0] - 0.02, bx[1]], z: [M.at(-1).c[2] - 0.06, bz[1]] },
    { look: 'felt', base: true, y: low, x: bx, z: bz },
  ];

  const end = H.at(-1);
  const road = (id, run, look, mat) => ({ id, run, look, mat, pillar: 'trunk' });
  return {
    id: 'forest',
    runs: [road('F1', F1, 'planks', 'wood'), { id: 'G', run: G, ghost: true }, road('F2', F2, 'planks', 'wood'), road('M', M, 'meadow', 'felt'), { ...road('F3', F3, 'planks', 'wood'), railing: ['mill', 'helix'] }, road('H', H, 'log', 'wood')],
    fixed,
    movers,
    props,
    chains: [chain],
    sounds,
    grounds,
    tree: { centre, yTop, yBot },
    end: { c: end.c, yaw: yaw(end) },
  };
}
