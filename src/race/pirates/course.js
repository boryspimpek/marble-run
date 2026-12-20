// Film "pirates" – a bath full of foam: start on the shelf, a slide of soap → the deck of a pirate ship rolling on the
// waves → a cannon fires the marbles one by one through a life ring → the octopus catches them, hands them from
// tentacle to tentacle → somebody has pulled the plug: round and round the whirlpool → out of the drain pipe, finish.
import { buildRun, funnelShape } from '../geometry.js';
import { createKit, FINISH, DEG, WALL, add, sub, mul, smooth, tub, track, hinged, onRun, qmul, qaxis, qrot, runPoint, sampleAt, tagRange } from '../kit/course.js';

export const OPEN = 3.6;
export const FIRE = OPEN + 6.2; // the first shot [s]
export const EVERY = 0.56;
export const SHOTS = 8; // two to spare
export const HAND = FIRE + EVERY * (SHOTS - 1) + 0.75; // the tentacle takes its basket away
export const WATER = 0.345;
export const SHIP = { l: 0.42, w: 0.17, h: 0.032, pitch: 4.4, roll: 9, w0: (2 * Math.PI) / 2.1, gap: 0.066 };
export const GUN = { a: 56, bore: 0.026, l: 0.092, stroke: 0.05, open: 0.032 };
export const BASKET = { l: 0.13, w: 0.12, h: 0.055 };
export const F0 = { R: 0.18, rh: 0.021, rc: 0.045, k: 0.0036, cone: 1.2, wall: 0.03, tube: 0.045 };

export function piratesCourse({ seed = 0 } = {}) {
  const K = createKit({ open: OPEN, seed });
  const { movers, fixed } = K;
  const soap = { smooth: 0.05, rf: 0.006 };

  // ------------------------------------------------------------ shelf, slide of soap
  const A = K.run('A', buildRun([-0.24, 0.655, -0.9], 0, [
    { len: 0.25, slope: 4, w: 0.19, h: 0.026, tag: 'start' },
    { len: 0.2, slope: 7, w1: 0.092, h: 0.03, tag: 'slide' },
    { len: 0.18, slope: 15, w: 0.09, h: 0.034, tag: 'slide' },
    { turn: -180, r: 0.15, slope: 8, bank: 12, h: 0.042, tag: 'slide' },
    { len: 0.05, slope: 5, tag: 'slide' },
  ], soap), 'soap', 'ice');
  K.start(A);

  // ------------------------------------------------------------ the ship (its bow to the left)
  const S = SHIP;
  const left = qaxis([0, 1, 0], Math.PI);
  const a1 = A.at(-1).c;
  const deckAt = [a1[0] - S.l / 2 - 0.004, a1[1] - 0.02 - (S.l / 2) * Math.sin(S.pitch * DEG), a1[2]];
  const ship = (t) => {
    const roll = S.roll * Math.sin(S.w0 * t) * DEG;
    const pitch = (-S.pitch + 0.7 * Math.sin(S.w0 * 0.5 * t)) * DEG;
    return { pos: add(deckAt, [0, 0.003 * Math.sin(S.w0 * 0.5 * t + 1), 0]), quat: qmul(qmul(left, qaxis([0, 0, 1], pitch)), qaxis([1, 0, 0], roll)), roll };
  };
  const bw = (S.w - S.gap) / 2;
  const things = [{ x: -0.09, z: 0.0, r: 0.009, mast: 1 }, { x: 0.065, z: 0.0, r: 0.009, mast: 1 }, { x: -0.015, z: 0.048, r: 0.013 }, { x: -0.01, z: -0.05, r: 0.013 }];
  movers.push({
    id: 'ship', look: 'ship', mat: 'sledge', things,
    shapes: [
      ...tub({ ...S, ends: [] }),
      { t: 'box', half: [WALL, S.h / 2, S.w / 2], pos: [-S.l / 2 - WALL, S.h / 2 - 0.022, 0] },
      // the bulwark runs together towards the gap in the bow
      ...[-1, 1].map((e) => ({ t: 'box', half: [bw * 0.75, S.h / 2, WALL], pos: [S.l / 2 - bw * 0.52, S.h / 2, e * (S.gap / 2 + bw / 2)], quat: qaxis([0, 1, 0], e * 44 * DEG) })),
      ...things.map((q) => ({ t: 'cyl', r: q.r, hh: 0.014, pos: [q.x, 0.014, q.z] })),
    ],
    pose: ship,
  });

  // ------------------------------------------------------------ queue for the cannon
  const bow = [deckAt[0] - S.l / 2, deckAt[1] - (S.l / 2) * Math.sin(S.pitch * DEG) - 0.015, deckAt[2]];
  const B = K.run('B', buildRun(add(bow, [0.004, 0, 0]), Math.PI, [
    { len: 0.05, slope: 6, w: 0.13, w1: 0.12, h: 0.05, tag: 'bow' },
    { len: 0.13, slope: 6, w1: 0.027, h: 0.03, tag: 'narrow' },
    { turn: 180, r: 0.085, slope: 5, w: 0.027, h: 0.02, tag: 'queue' },
    { len: 0.09, slope: 8, tag: 'queue' },
  ], { smooth: 0.02, rf: 0.004 }), 'planks', 'wood');
  K.disc(B, tagRange(B, 'narrow')[0], 'helm');
  // two little sills let one marble through at a time
  const bl = B.at(-1).s;
  const cycle = (t) => (t - FIRE + 0.4) / EVERY; // whole number = the front sill goes down
  const down = (from, to) => (t) => {
    const c = cycle(t);
    if (c < 0 || c > SHOTS) return 0;
    const u = c - Math.floor(c);
    return smooth((u - from) / 0.07) * (1 - smooth((u - to) / 0.07));
  };
  const sill = (id, s, f, extra) => {
    const at = onRun(B, s, 0, 0);
    const up = sampleAt(B, s).up;
    movers.push({ id, look: 'sill', mat: 'arm', size: [0.0016, 0.0075, 0.025], shapes: [{ t: 'box', half: [0.0008, 0.00375, 0.0125] }], pose: (t) => ({ pos: add(at.pos, mul(up, 0.0033 - 0.0085 * f(t))), quat: at.quat }), ...extra });
  };
  const s1 = bl - 0.004;
  sill('sill1', s1, down(0, 0.36));
  sill('sill2', s1 - 0.0235, (t) => (cycle(t) < 0 || cycle(t) > SHOTS ? 1 : down(0.5, 0.86)(t)));

  // ------------------------------------------------------------ the cannon
  const G = GUN;
  const ga = G.a * DEG;
  const ax = [Math.cos(ga), Math.sin(ga), 0];
  const an = [-Math.sin(ga), Math.cos(ga), 0];
  const gq = qaxis([0, 0, 1], ga);
  const lip = B.at(-1).c;
  const D = G.bore;
  // breech: the piston's face (pulled back) in the middle of the bore; the queue ends on the upper wall, 5 mm above it
  const breech = sub(sub(lip, mul(ax, 0.006)), mul(an, D / 2));
  const onGun = (u, v, w = 0) => add(add(breech, add(mul(ax, u), mul(an, v))), [0, 0, w]);
  const bar = (u0, u1, v, hv, w, hw) => fixed.push({ look: 'barrel', mat: 'metal', pos: onGun((u0 + u1) / 2, v, w), quat: gq, shapes: [{ t: 'box', half: [(u1 - u0) / 2, hv, hw] }] });
  bar(-0.02, G.l, -D / 2 - 0.002, 0.002, 0, D / 2 + 0.004);
  bar(G.open, G.l, D / 2 + 0.002, 0.002, 0, D / 2 + 0.004);
  for (const e of [-1, 1]) bar(-0.02, G.l, 0.004, D / 2 + 0.006, e * (D / 2 + 0.002), 0.002);
  const M0 = onGun(0.011 + G.stroke * 0.9, 0);
  const C0 = add(M0, [0.5, 0, 0]);
  const land = add(C0, [0, -0.005, 0]); // where the marbles come down
  const dx = land[0] - M0[0];
  const v = Math.sqrt((4.905 * dx * dx) / (Math.cos(ga) ** 2 * (dx * Math.tan(ga) - (land[1] + 0.011 - M0[1]))));
  const push = v * 1.08; // a little is lost in the barrel
  const acc = (push * push) / (2 * G.stroke * 0.9);
  const piston = (t) => {
    const k = Math.floor((t - FIRE) / EVERY);
    if (t < FIRE || k >= SHOTS) return 0;
    const u = t - FIRE - k * EVERY;
    const t1 = push / acc;
    if (u < t1) return 0.5 * acc * u * u;
    return G.stroke * (0.9 + 0.1 * smooth((u - t1) / 0.01)) * (1 - smooth((u - t1 - 0.012) / 0.1));
  };
  movers.push({
    id: 'piston', look: 'piston', mat: 'sledge', shapes: [{ t: 'box', half: [0.0125, 0.0122, 0.0122] }],
    pose: (t) => ({ pos: onGun(piston(t) - 0.0125, 0), quat: gq }),
  });
  for (let k = 0; k < SHOTS; k++) {
    K.noise(FIRE + k * EVERY, 'pop', 0.75, M0);
    K.noise(FIRE + k * EVERY - 0.4, 'arm', 0.25, lip);
  }

  // ------------------------------------------------------------ baskets of the octopus
  const Q = BASKET;
  const b1 = add(land, [0.004, 0, 0]);
  const c1 = add(b1, [0.03, 0.05, 0.1]);
  const b2 = add(b1, [0.034, -0.045, 0.27]);
  const tip1 = track([[HAND + 0.75, 0], [HAND + 1.55, 118], [HAND + 2.3, 118], [HAND + 3.1, 0]]);
  const way1 = track([[HAND, b1], [HAND + 0.8, c1], [HAND + 2.4, c1], [HAND + 3.3, b1]]);
  const basket1 = (t) => hinged(way1(t), [0, 0, 0, 1], [0, Q.h, Q.w / 2], [1, 0, 0], tip1(t) * DEG);
  const T2 = HAND + 2.0;
  const c2 = add(b2, [-0.05, 0.07, 0.03]);
  const tip2 = track([[T2 + 0.7, 0], [T2 + 1.5, 118], [T2 + 2.6, 118], [T2 + 3.4, 0]]);
  const way2 = track([[T2, b2], [T2 + 0.8, c2], [T2 + 2.7, c2], [T2 + 3.6, b2]]);
  const basket2 = (t) => hinged(way2(t), [0, 0, 0, 1], [-Q.l / 2, Q.h, 0], [0, 0, 1], tip2(t) * DEG);
  movers.push({ id: 'basket1', look: 'basket', index: 0, mat: 'sledge', shapes: tub(Q), pose: basket1 });
  movers.push({ id: 'basket2', look: 'basket', index: 1, mat: 'sledge', shapes: tub({ ...Q, l: 0.14 }), pose: basket2 });
  K.noise(HAND, 'splash', 0.6, b1);
  K.noise(T2, 'splash', 0.6, b2);

  // ------------------------------------------------------------ chute into the whirlpool
  const C = K.run('C', buildRun(add(c2, [-Q.l / 2 - 0.004, 0.012, 0]), Math.PI, [
    { len: 0.09, slope: 12, w: 0.14, h: 0.05, tag: 'chute' },
    { len: 0.1, slope: 8, w1: 0.06, h: 0.036, tag: 'chute' },
    { len: 0.05, slope: 5, w: 0.06, tag: 'chute' },
  ], { smooth: 0.03, rf: 0.005 }), 'soap', 'plastic');
  fixed.push({ look: 'back', mat: 'plastic', ...onRun(C, 0.001, 0, 0.004), shapes: [{ t: 'box', half: [0.002, 0.012, 0.07] }] });
  const c9 = C.at(-1).c;
  const F = { ...F0 };
  const rIn = F.R - 0.034;
  F.center = [c9[0] - 0.02, c9[1] - F.wall - 0.008, c9[2] - rIn];
  fixed.push({ look: 'whirl', mat: 'plastic', F, pos: F.center, quat: [0, 0, 0, 1], shapes: [] });
  const fy = funnelShape(F);
  const bottom = F.center[1] + fy(F.rh) - F.tube;
  const turns = 3.2;
  const spiral = Array.from({ length: 160 }, (_, i) => {
    const u = i / 159;
    const r = rIn + (F.rh * 0.6 - rIn) * u;
    const a = Math.PI / 2 + u * turns * 2 * Math.PI;
    return [F.center[0] + r * Math.cos(a), F.center[1] + (r > F.rh ? fy(r) : fy(F.rh)) + 0.001, F.center[2] + r * Math.sin(a)];
  });

  // ------------------------------------------------------------ the drain pipe, finish on the bath mat
  const E = buildRun([F.center[0], bottom - 0.026, F.center[2] - 0.046], Math.PI / 2, [
    { len: 0.1, slope: 5, w: 0.08, h: 0.034, tag: 'pipe' },
    { len: 0.24, slope: 4, tag: 'pipe' },
    { turn: -90, r: 0.14, slope: 3.4, bank: 4, h: 0.026, tag: 'bend' },
    { len: 0.06, slope: 3, w1: 0.12, h: 0.02, tag: 'bend' },
    ...FINISH,
  ], { smooth: 0.04, rf: 0.005 });
  fixed.push({ look: 'back', mat: 'plastic', ...onRun(E, 0.006, 0, 0.03), shapes: [{ t: 'box', half: [0.002, 0.034, 0.04] }] });

  const arc = Array.from({ length: 16 }, (_, i) => {
    const tt = (i / 15) * (dx / (v * Math.cos(ga)));
    return [M0[0] + v * Math.cos(ga) * tt, M0[1] + v * Math.sin(ga) * tt - 4.905 * tt * tt, M0[2]];
  });
  // in the order of the race
  const at = (id) => K.runs.splice(K.runs.findIndex((r) => r.id === id), 1)[0];
  const [rA, rB, rC] = ['A', 'B', 'C'].map(at);
  K.runs.push(rA);
  K.way('H', [add(deckAt, [S.l / 2, (S.l / 2) * Math.sin(S.pitch * DEG), 0]), add(bow, [0, 0.015, 0])], 'deck');
  K.runs.push(rB);
  K.way('G', [lip, ...arc], 'flight');
  K.way('T', [b1, c1, add(c1, [0, Q.h, Q.w / 2])], 'basket');
  K.way('U', [b2, c2, add(c2, [-Q.l / 2, Q.h, 0])], 'basket2');
  K.runs.push(rC);
  K.way('V', spiral, 'whirl');
  K.run('E', E, 'pipe', 'plastic');
  return K.done(E, {
    ship: { at: deckAt, pose: ship, bow },
    gun: { onGun, quat: gq, lip, M0, v, ax, arc, piston },
    baskets: [{ pose: basket1, at: b1, up: c1 }, { pose: basket2, at: b2, up: c2 }],
    whirl: F,
    s1,
  });
}
