// Film "dino" – the valley of the dinosaurs: down the neck, over the back and the tail of a diplodocus → between the jaws
// of a T-rex → a triceratops tosses them over the gap → a canyon with a boulder rolling after them → into the volcano,
// which carries them up and spits them out → down the lava to the finish in the nest.
import { buildRun } from '../geometry.js';
import { createKit, thrower, FINISH, DEG, add, sub, mul, smooth, tub, onRun, qaxis, qmul, sampleAt, tagRange } from '../kit/course.js';

export const OPEN = 3.6;
export const TOSS = OPEN + 7.6; // the triceratops
export const ERUPT = TOSS + 4.6; // the volcano throws
export const RISE = 1.5; // … after carrying them up for this long
export const BITE = { every: 1.35, open: 0.42 };
export const HEAD = { l: 0.09, w: 0.146, h: 0.042, lean: 29, v: 1.95, travel: 0.06 };
export const LAVA = { l: 0.09, w: 0.146, h: 0.042, lean: 22, v: 1.85, travel: 0.06, up: 0.2 };
export const ROCK = { r: 0.05, wait: 0.1 };

/** how far the jaws are open, 0…1 */
export const jaws = (t) => {
  const u = (((t - OPEN - 2.2) % BITE.every) + BITE.every) % BITE.every;
  return smooth(u / 0.22) * (1 - smooth((u - BITE.open) / 0.12));
};

export function dinoCourse({ seed = 0 } = {}) {
  const K = createKit({ open: OPEN, seed });
  const { movers, fixed, props } = K;
  const skin = { smooth: 0.06, rf: 0.006 };

  // ------------------------------------------------------------ diplodocus
  const A = K.run('A', buildRun([-0.52, 0.68, -0.85], 0, [
    { len: 0.25, slope: 4, w: 0.19, h: 0.026, tag: 'start' },
    { len: 0.12, slope: 9, w1: 0.092, h: 0.03, tag: 'neck' },
    { len: 0.26, slope: 17, w: 0.085, h: 0.032, tag: 'neck' },
    { len: 0.26, slope: 2, w1: 0.11, h: 0.026, tag: 'spine' },
    { len: 0.12, slope: 10, w1: 0.085, h: 0.034, tag: 'tail' },
    { turn: -180, r: 0.15, slope: 7, bank: 10, h: 0.04, tag: 'tail' },
    { len: 0.05, slope: 5, h: 0.03, tag: 'tail' },
  ], skin), 'skin', 'moss');
  K.start(A);

  // ------------------------------------------------------------ T-rex: its lower teeth come up through the road
  const B = K.run('B', buildRun(add(A.at(-1).c, [-0.004, -0.004, 0]), Math.PI, [
    { len: 0.16, slope: 4, w: 0.1, h: 0.03, tag: 'jaws' },
    { len: 0.12, slope: 4, w: 0.1, h: 0.02, tag: 'jaws' },
    { len: 0.1, slope: 4, w1: 0.09, h: 0.026, tag: 'after' },
    { turn: 180, r: 0.2, slope: 4, bank: 4, w: 0.09, h: 0.032, tag: 'after' },
    { len: 0.1, slope: 5, w1: 0.14, tag: 'after' },
  ], skin), 'path', 'sand');
  const jawS = 0.19;
  const jq = onRun(B, jawS, 0, 0);
  const ju = sampleAt(B, jawS).up;
  movers.push({
    id: 'teeth', look: 'teeth', mat: 'arm', ...jq, width: 0.096, shapes: [{ t: 'box', half: [0.0012, 0.005, 0.048] }],
    pose: (t) => ({ pos: add(jq.pos, mul(ju, 0.0045 - 0.011 * jaws(t))), quat: jq.quat }),
  });
  for (let t = OPEN - 2; t < OPEN + 9; t += BITE.every) K.noise(t + 2.2 + BITE.open + 0.1, 'swing', 0.6, jq.pos);

  // ------------------------------------------------------------ triceratops
  const H = HEAD;
  const be = B.at(-1).c;
  const headAt = [be[0] + H.l / 2 + 0.006, be[1] - H.h - 0.004, be[2]];
  const toss = thrower(headAt, 0, H, TOSS - 0.6, TOSS);
  movers.push({ id: 'head', look: 'head', mat: 'sledge', shapes: tub(H), pose: toss.pose });
  for (let k = 0; k < 3; k++) K.noise(TOSS + k * 0.09, 'rubber', 1 - k * 0.3, headAt);

  // ------------------------------------------------------------ canyon, boulder
  const y0 = headAt[1] - 0.02;
  const fl = toss.flight(y0);
  const land = toss.fly(fl);
  const W = 0.17;
  const C = K.run('C', buildRun([land[0] - 0.13, y0 + 0.012, land[2]], 0, [
    { len: 0.2, slope: 5, w: 0.22, h: 0.07, tag: 'canyon' },
    { len: 0.12, slope: 6, w1: W, h: 0.06, tag: 'canyon' },
    { turn: 38, r: 0.3, slope: 6, bank: 3, w: W, tag: 'canyon' },
    { turn: -38, r: 0.3, slope: 6, bank: 3, tag: 'canyon' },
    { len: 0.2, slope: 5, w1: 0.086, h: 0.066, tag: 'gorge' },
    { len: 0.08, slope: 6, h: 0.05, tag: 'cave' },
    { len: 0.02, slope: 6, h: 0.04, tag: 'cave' },
  ], { smooth: 0.04, rf: 0.006 }), 'canyon', 'sand');
  // it waits on a ledge above the landing
  const R = ROCK.r;
  const c0 = C[0].c;
  const ramp = { l: 0.2, a: 16 };
  // the ledge lies beside the flight: behind the landing and higher than the triceratops' horns would be in the way,
  // so the boulder comes from the side of the hill: across the canyon wall, just behind the marbles
  const side = { x: c0[0] + 0.07, z: c0[2] - 0.11 - 0.002 };
  const sq = qaxis([1, 0, 0], ramp.a * DEG);
  const su = [0, Math.cos(ramp.a * DEG), Math.sin(ramp.a * DEG)];
  const sf = [0, -Math.sin(ramp.a * DEG), Math.cos(ramp.a * DEG)];
  const lip = [side.x, c0[1] + 0.07 - 0.004, side.z];
  const ledge = (u, v) => add(add(lip, mul(sf, -u)), mul(su, v));
  K.box('ledge', 'sand', { pos: ledge(ramp.l / 2, -0.004), quat: sq }, [R + 0.012, 0.004, ramp.l / 2]);
  for (const e of [-1, 1]) K.box('ledgeSide', 'sand', { pos: add(ledge(ramp.l / 2, 0.012), [e * (R + 0.012), 0, 0]), quat: sq }, [0.002, 0.016, ramp.l / 2]);
  K.box('ledgeBack', 'sand', { pos: ledge(ramp.l, 0.03), quat: sq }, [R + 0.012, 0.034, 0.002]);
  const holdU = 0.075;
  props.push({ id: 'rock', look: 'rock', mat: 'snow', pos: ledge(holdU + R + 0.002, R + 0.0006), quat: [0, 0, 0, 1], shapes: [{ t: 'ball', r: R, density: 130 }] });
  const holdGo = TOSS + fl + ROCK.wait;
  movers.push({
    id: 'hold', look: 'hold', mat: 'arm', size: [R * 2 + 0.01, 0.05, 0.005], shapes: [{ t: 'box', half: [R + 0.005, 0.025, 0.0025] }],
    pose: (t) => ({ pos: add(ledge(holdU, 0.026), mul(su, -0.06 * smooth((t - holdGo) / 0.12))), quat: sq }),
  });
  K.noise(holdGo, 'swing', 0.9, lip);
  // the gorge is too narrow for it
  const [gs] = tagRange(C, 'gorge');

  // ------------------------------------------------------------ volcano
  const L = LAVA;
  const ce = C.at(-1).c;
  const base = [ce[0] + L.w / 2 + 0.006, ce[1] - L.h - 0.004, ce[2]];
  const rise = (t) => [0, L.up * smooth((t - ERUPT + RISE + 0.2) / RISE) * (1 - smooth((t - ERUPT - 2.4) / 1.6)), 0];
  const spit = thrower(base, -Math.PI / 2, L, ERUPT - 0.7, ERUPT, { rise, back: 1.4 });
  movers.push({ id: 'lift', look: 'lift', mat: 'sledge', shapes: tub({ ...L, l: L.l, w: L.w }), pose: spit.pose });
  K.box('shaft', 'sand', { pos: add(base, [L.w / 2 + 0.008, 0.055, 0]), quat: [0, 0, 0, 1] }, [0.002, 0.055, L.l / 2 + 0.01]);
  for (const e of [-1, 1]) K.box('shaft', 'sand', { pos: add(base, [0, 0.055, e * (L.l / 2 + 0.008)]), quat: [0, 0, 0, 1] }, [L.w / 2 + 0.01, 0.055, 0.002]);
  K.motor(ERUPT - RISE - 0.2, ERUPT - 0.2, 0.18, base);
  for (let k = 0; k < 5; k++) K.noise(ERUPT + k * 0.07, 'pop', 1 - k * 0.15, add(base, [0, L.up, 0]));
  const y1 = base[1] + L.up - 0.035;
  const f2 = spit.flight(y1);
  const down = spit.fly(f2);
  const D = buildRun([down[0], y1 + 0.016, down[2] - 0.15], Math.PI / 2, [
    { len: 0.22, slope: 9, w: 0.23, h: 0.075, tag: 'lava' },
    { len: 0.12, slope: 11, w1: 0.1, h: 0.05, tag: 'lava' },
    { turn: -90, r: 0.16, slope: 9, bank: 10, w: 0.095, h: 0.04, tag: 'lava' },
    { turn: -35, r: 0.2, slope: 6, bank: 5, h: 0.032, tag: 'flow' },
    { turn: 35, r: 0.2, slope: 4, bank: 5, tag: 'flow' },
    { len: 0.08, slope: 3, w1: 0.12, h: 0.032, tag: 'flow' },
    ...FINISH,
  ], { smooth: 0.04, rf: 0.005 });

  const arc = (th, T) => Array.from({ length: 14 }, (_, i) => th.fly((i / 13) * T));
  const [rA, rB, rC] = K.runs.splice(0);
  K.runs.push(rA, rB);
  K.way('T', [headAt, ...arc(toss, fl)], 'toss');
  K.runs.push(rC);
  K.way('L', [base, add(base, [0, L.up, 0])], 'shaft');
  K.way('U', arc(spit, f2), 'spit');
  K.run('D', D, 'lava', 'sledge');
  return K.done(D, {
    jaw: jq, head: { at: headAt, ...toss }, rock: { r: R, lip, ledge, go: holdGo, quat: sq, l: ramp.l }, gorge: onRun(C, gs + 0.11),
    volcano: { base, top: add(base, [0, L.up, 0]), ...spit, rise },
  });
}
