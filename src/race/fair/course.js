// Film "fair" – a funfair at night: from the roof of the ticket booth down a roller coaster → the ferris wheel stops for
// every pair of marbles and carries them over the top → the tea cups → the strong man's hammer throws the whole pack up →
// through the haunted house → finish under the fireworks.
import { buildRun } from '../geometry.js';
import { createKit, thrower, FINISH, DEG, add, sub, mul, smooth, clamp, tub, hinged, onRun, qaxis, qmul, sampleAt, tagRange } from '../kit/course.js';

export const OPEN = 3.6;
export const BOARD = OPEN + 4.6; // the first pair gets in [s]
export const WHEEL = { r: 0.165, n: 8, every: 1.15, move: 0.62 };
export const GOND = { l: 0.056, w: 0.05, h: 0.022, hang: 0.036 };
export const CUPS = { r: 0.03, orbit: 0.075, w: 1.0, spin: -3.4, at: 0.24 };
export const HIT = BOARD + WHEEL.every * 6 + 4; // the hammer
export const PAD = { l: 0.1, w: 0.146, h: 0.042, lean: 22, v: 2.0, travel: 0.06 };

export function fairCourse({ seed = 0 } = {}) {
  const K = createKit({ open: OPEN, seed });
  const { movers, fixed } = K;

  // ------------------------------------------------------------ roller coaster
  const A = K.run('A', buildRun([-0.42, 0.8, -0.95], 0, [
    { len: 0.25, slope: 4, w: 0.19, h: 0.026, tag: 'start' },
    { len: 0.14, slope: 8, w1: 0.084, h: 0.03, tag: 'coaster' },
    { len: 0.17, slope: 24, w: 0.08, h: 0.034, tag: 'coaster' },
    { len: 0.1, slope: -9, tag: 'coaster' },
    { len: 0.07, slope: 2, tag: 'coaster' },
    { len: 0.12, slope: 17, h: 0.04, tag: 'coaster' },
    { turn: -180, r: 0.16, slope: 5, bank: 18, h: 0.046, tag: 'curve' },
    { len: 0.05, slope: 3, w1: 0.12, h: 0.034, tag: 'curve' },
    { len: 0.13, slope: 5, w: 0.12, w1: 0.027, h: 0.03, tag: 'narrow' },
    { len: 0.2, slope: 7, w: 0.027, h: 0.02, tag: 'queue' },
  ], { smooth: 0.035, rf: 0.005 }), 'coaster', 'neon');
  K.start(A);
  K.disc(A, tagRange(A, 'narrow')[0], 'stile');

  // two sills let two marbles at a time into a gondola
  const al = A.at(-1).s;
  const E = WHEEL.every;
  const loads = 4; // one to spare
  const cyc = (t) => (t - BOARD) / E;
  const during = (from, to) => (t) => {
    const c = cyc(t);
    if (c < 0 || c > loads) return 0;
    const u = (c - Math.floor(c)) * E;
    return smooth((u - from) / 0.05) * (1 - smooth((u - to) / 0.05));
  };
  const sill = (id, s, f) => {
    const at = onRun(A, s, 0, 0);
    const up = sampleAt(A, s).up;
    movers.push({ id, look: 'sill', mat: 'arm', size: [0.0016, 0.0075, 0.025], shapes: [{ t: 'box', half: [0.0008, 0.00375, 0.0125] }], pose: (t) => ({ pos: add(at.pos, mul(up, 0.0033 - 0.0085 * f(t))), quat: at.quat }) });
  };
  sill('sill1', al - 0.004, during(0, 0.36));
  sill('sill2', al - 0.004 - 0.0455, (t) => (cyc(t) < 0 || cyc(t) > loads ? 1 : during(0.46, 0.95)(t)));

  // ------------------------------------------------------------ ferris wheel: turns by an eighth, waits, turns…
  const W = WHEEL;
  const G = GOND;
  const ae = A.at(-1).c;
  const floorAt = [ae[0] - G.l / 2 - 0.007, ae[1] - G.h - 0.006, ae[2]]; // gondola at the platform
  const hub = [floorAt[0] - W.r, floorAt[1] + G.hang, floorAt[2]];
  const step = (2 * Math.PI) / W.n;
  // it waits from k·E − 0.02 to k·E + (E − move)
  const angle = (t) => {
    const c = cyc(t);
    const k = Math.floor(c);
    return step * (k + smooth(((c - k) * E - (E - W.move)) / W.move));
  };
  const gondola = (i) => (t) => {
    const a = angle(t) + i * step;
    const b = ((a % (2 * Math.PI)) + 2 * Math.PI) % (2 * Math.PI); // 0 – platform, π – the other side
    const tilt = 118 * DEG * smooth((b - Math.PI * 0.86) / (Math.PI * 0.13)) * (1 - smooth((b - Math.PI * 1.08) / (Math.PI * 0.2)));
    const c = add(hub, [W.r * Math.cos(a), W.r * Math.sin(a) - G.hang, 0]);
    return hinged(c, [0, 0, 0, 1], [-G.l / 2, G.h, 0], [0, 0, 1], tilt);
  };
  for (let i = 0; i < W.n; i++) movers.push({ id: `gondola${i}`, look: 'gondola', index: i, mat: 'sledge', shapes: tub(G), pose: gondola(i) });
  for (let k = -3; k < 16; k++) K.motor(BOARD + k * E + E - W.move, BOARD + (k + 1) * E - 0.05, 0.14, hub, 0.08);

  // ------------------------------------------------------------ down to the tea cups
  const out = [hub[0] - W.r - G.l / 2 - 0.01, hub[1] - G.hang - 0.03, hub[2]];
  const C = K.run('C', buildRun(out, Math.PI, [
    { len: 0.1, slope: 8, w: 0.12, h: 0.06, tag: 'exit' },
    { turn: 180, r: 0.13, slope: 6, bank: 8, w1: 0.09, h: 0.044, tag: 'exit' },
    { len: 0.1, slope: 6, w1: 0.34, h: 0.03, tag: 'cups' },
    { len: 0.34, slope: 5.5, w: 0.34, tag: 'cups' },
    { len: 0.16, slope: 8, w1: 0.1, tag: 'gather' },
    { len: 0.03, slope: 6, w: 0.096, tag: 'gather' },
  ], { smooth: 0.04, rf: 0.005 }), 'neon', 'neon');
  fixed.push({ look: 'back', mat: 'plastic', ...onRun(C, 0.001, 0, 0.006), shapes: [{ t: 'box', half: [0.001, 0.01, 0.06] }] });
  const [cs] = tagRange(C, 'cups');
  const centre = onRun(C, cs + CUPS.at, 0, 0.0008);
  for (let i = 0; i < 3; i++) {
    const a0 = (i * 2 * Math.PI) / 3;
    movers.push({
      id: `cup${i}`, look: 'cup', index: i, react: true, mat: 'toy',
      shapes: [{ t: 'cyl', r: CUPS.r, hh: 0.014, pos: [0, 0.014, 0] }, { t: 'cyl', r: 0.007, hh: 0.009, pos: [CUPS.r + 0.005, 0.013, 0] }],
      pose: (t) => {
        const a = a0 + CUPS.w * t;
        const p = onRun(C, cs + CUPS.at + Math.cos(a) * CUPS.orbit, Math.sin(a) * CUPS.orbit, 0.0008);
        return { pos: p.pos, quat: qmul(centre.quat, qaxis([0, 1, 0], CUPS.spin * t + a0)) };
      },
    });
  }

  // ------------------------------------------------------------ strong man: the hammer hits, the pad throws
  const P = PAD;
  const ce = C.at(-1).c;
  const padAt = [ce[0] + P.w / 2 + 0.006, ce[1] - P.h - 0.004, ce[2]];
  const hit = thrower(padAt, -Math.PI / 2, P, HIT - 0.8, HIT);
  movers.push({ id: 'pad', look: 'pad', mat: 'sledge', shapes: tub(P), pose: hit.pose });
  K.box('padback', 'wood', { pos: add(padAt, [P.w / 2 + 0.008, 0.045, 0]), quat: [0, 0, 0, 1] }, [0.002, 0.045, P.l / 2 + 0.01]);
  K.noise(HIT - 0.01, 'swing', 1.2, padAt);
  K.noise(HIT + 0.2, 'metal', 1, add(padAt, [0, 0.3, 0]));
  const y1 = padAt[1] - 0.03;
  const fl = hit.flight(y1);
  const down = hit.fly(fl);
  const D = buildRun([down[0], y1 + 0.016, down[2] - 0.15], Math.PI / 2, [
    { len: 0.24, slope: 8, w: 0.23, h: 0.075, tag: 'land' },
    { len: 0.1, slope: 7, w1: 0.1, h: 0.05, tag: 'land' },
    { turn: -90, r: 0.15, slope: 4, bank: 6, w: 0.095, h: 0.046, tag: 'ghosts' },
    { len: 0.14, slope: 4, h: 0.036, tag: 'ghosts' },
    { len: 0.1, slope: 3, w1: 0.12, h: 0.03, tag: 'ghosts' },
    ...FINISH,
  ], { smooth: 0.04, rf: 0.005 });

  const [rA, rC] = K.runs.splice(0);
  const over = Array.from({ length: 17 }, (_, i) => add(hub, [W.r * Math.cos((i / 16) * Math.PI), W.r * Math.sin((i / 16) * Math.PI) - G.hang + 0.011, 0]));
  K.runs.push(rA);
  K.way('W', over, 'wheel');
  K.runs.push(rC);
  K.way('P', [padAt, ...Array.from({ length: 14 }, (_, i) => hit.fly((i / 13) * fl))], 'throw');
  K.run('D', D, 'neon', 'neon');
  return K.done(D, { wheel: { hub, angle, gondola }, cups: centre, pad: { at: padAt, ...hit } });
}
