// Film "kitchen" – the mad chef's worktop: off the shelf into a toaster, which pops them up with the toast → a board of
// dough with a rolling pin after them → round and round in the mixing bowl, until the bottom opens → down the spaghetti →
// a pancake tosses them out of the frying pan → finish on the laid table.
import { buildRun, funnelShape } from '../geometry.js';
import { createKit, thrower, FINISH, DEG, add, sub, mul, smooth, tub, onRun, qaxis, qmul, qrot, sampleAt, tagRange } from '../kit/course.js';

export const OPEN = 3.6;
export const POP = OPEN + 3.3; // the toaster
export const PIN = { wait: 1.0, r: 0.026, w: 0.2, speed: 0.3 };
export const DROP = POP + 7; // the bowl opens
export const FLIP = DROP + 4; // the pan
export const SLOT = { l: 0.19, w: 0.034, h: 0.05, lean: 17, v: 1.85, travel: 0.07 };
export const PAN = { l: 0.1, w: 0.146, h: 0.04, lean: 30, v: 1.8, travel: 0.055 };
export const BOWL = { R: 0.135, rh: 0.0285, rc: 0.04, k: 0.0018, cone: 1, wall: 0.05, tube: 0.03 };
export const WHISK = { w: 5.2, r: 0.07 };

export function kitchenCourse({ seed = 0 } = {}) {
  const K = createKit({ open: OPEN, seed });
  const { movers, fixed } = K;

  // ------------------------------------------------------------ shelf → toaster: they fall side by side into its slot
  const A = K.run('A', buildRun([-0.5, 0.74, -0.75], 0, [
    { len: 0.25, slope: 4, w: 0.19, h: 0.026, tag: 'start' },
    { len: 0.22, slope: 4, w: 0.19, h: 0.03, tag: 'shelf' },
  ], { smooth: 0.05, rf: 0.005 }), 'board', 'wood');
  K.start(A);
  const S = SLOT;
  const ae = A.at(-1).c;
  // the slot lies across their way; its far wall stops them
  const slotAt = [ae[0] + S.w / 2 + 0.005, ae[1] - 0.075, ae[2]];
  const toast = thrower(slotAt, 0, { ...S, l: S.w, w: S.l }, POP - 0.35, POP, { rest: 0, back: 1 });
  movers.push({ id: 'toast', look: 'toast', mat: 'sledge', shapes: tub({ l: S.w, w: S.l, h: 0.03 }), pose: toast.pose });
  K.box('slotwall', 'metal', { pos: add(slotAt, [S.w / 2 + 0.03, 0.066, 0]), quat: qaxis([0, 0, 1], -S.lean * DEG) }, [0.002, 0.04, S.l / 2 + 0.01]);
  K.box('slotback', 'metal', { pos: add(slotAt, [-S.w / 2 - 0.0035, 0.05, 0]), quat: [0, 0, 0, 1] }, [0.001, 0.0245, S.l / 2 + 0.01]);
  for (const e of [-1, 1]) K.box('slotside', 'metal', { pos: add(slotAt, [0.006, 0.058, e * (S.l / 2 + 0.004)]), quat: [0, 0, 0, 1] }, [S.w / 2 + 0.03, 0.045, 0.002]);
  for (let k = 0; k < 4; k++) K.noise(POP + k * 0.06, k ? 'metal' : 'swing', 1 - k * 0.2, slotAt);

  // ------------------------------------------------------------ dough board, rolling pin
  const y0 = slotAt[1] - 0.05;
  const fl = toast.flight(y0);
  const land = toast.fly(fl);
  const B = K.run('B', buildRun([land[0] - 0.16, y0 + 0.012, land[2]], 0, [
    { len: 0.28, slope: 6, w: 0.22, h: 0.07, tag: 'dough' },
    { len: 0.34, slope: 5, w: 0.22, h: 0.034, tag: 'dough' },
    { len: 0.14, slope: 6, w1: 0.1, h: 0.034, tag: 'funnel' },
    { turn: -90, r: 0.15, slope: 5, bank: 6, w: 0.09, h: 0.036, tag: 'corner' },
    { len: 0.06, slope: 5, w1: 0.06, h: 0.034, tag: 'corner' },
  ], { smooth: 0.04, rf: 0.005 }), 'dough', 'sand');
  // cookie cutters in the way
  [[0.36, -0.055], [0.39, 0.05], [0.46, -0.005], [0.52, 0.052], [0.54, -0.055]].forEach(([s, x], i) => K.post('cutter', 'metal', onRun(B, s, x, 0), 0.0125, 0.02, { id: `cutter${i}`, react: true, index: i }));
  // the pin follows them as far as the cutters and stops there
  const pinGo = POP + fl + PIN.wait;
  const pinTo = 0.325;
  const pinS = (t) => 0.03 + (pinTo - 0.03) * smooth((t - pinGo) / 1.1);
  const bq = onRun(B, 0.1, 0, 0).quat;
  movers.push({
    id: 'pin', look: 'pin', mat: 'arm', shapes: [{ t: 'cyl', r: PIN.r, hh: PIN.w / 2, quat: qaxis([1, 0, 0], Math.PI / 2) }],
    pose: (t) => {
      const s = pinS(t);
      const p = onRun(B, s, 0, PIN.r + 0.001 + 0.36 * (1 - smooth((t - pinGo + 0.55) / 0.45)));
      return { pos: p.pos, quat: qmul(bq, qaxis([0, 0, 1], -(s - 0.03) / PIN.r)), s };
    },
  });
  K.noise(pinGo - 0.1, 'swing', 1, onRun(B, 0.03).pos);

  // ------------------------------------------------------------ mixing bowl
  const be = B.at(-1);
  const F = { ...BOWL };
  const rIn = F.R - 0.036;
  // it comes in along the rim, heading +z: the middle of the bowl is to the right of the road (−x)
  F.center = [be.c[0] - rIn, be.c[1] - F.wall - 0.006, be.c[2] + 0.02];
  fixed.push({ look: 'bowl', mat: 'plastic', F, pos: F.center, quat: [0, 0, 0, 1], shapes: [] });
  const fy = funnelShape(F);
  const hole = F.center[1] + fy(F.rh);
  // the plug: sinks out of the way
  movers.push({
    id: 'plug', look: 'plug', mat: 'plastic', shapes: [{ t: 'cyl', r: F.rh - 0.0015, hh: 0.004 }],
    pose: (t) => {
      const u = smooth((t - DROP) / 0.16);
      return { pos: [F.center[0], hole - 0.004, F.center[2] + 0.057 * u], quat: [0, 0, 0, 1] };
    },
  });
  // the whisk: wires that go round and drive the marbles along
  const W = WHISK;
  const wq = (t) => qaxis([0, 1, 0], -W.w * t + 0);
  const wy = F.center[1] + fy(W.r);
  movers.push({
    id: 'whisk', look: 'whisk', mat: 'rubber',
    shapes: [0, 1, 2].flatMap((i) => {
      const a = (i * 2 * Math.PI) / 3;
      const at = (r, y) => [Math.cos(a) * r, y, Math.sin(a) * r];
      return [{ t: 'cyl', r: 0.004, hh: 0.03, pos: at(W.r, 0.034) }];
    }),
    pose: (t) => ({ pos: [F.center[0], wy, F.center[2]], quat: wq(t) }),
  });
  K.motor(OPEN, DROP + 1.2, 0.12, F.center, 0.07);

  // ------------------------------------------------------------ spaghetti
  const bottom = hole - F.tube;
  const C = K.run('C', buildRun([F.center[0] + 0.05, bottom - 0.034, F.center[2]], Math.PI, [
    { len: 0.12, slope: 6, w: 0.08, h: 0.036, tag: 'pasta' },
    { turn: 50, r: 0.16, slope: 8, bank: 8, w: 0.075, h: 0.036, tag: 'pasta' },
    { turn: -100, r: 0.16, slope: 8, bank: 8, tag: 'pasta' },
    { turn: 50, r: 0.16, slope: 7, bank: 8, tag: 'pasta' },
    { len: 0.05, slope: 5, w1: 0.09, tag: 'pasta' },
  ], { smooth: 0.05, rf: 0.006 }), 'pasta', 'plastic');
  fixed.push({ look: 'back', mat: 'plastic', ...onRun(C, 0.004, 0, 0.022), shapes: [{ t: 'box', half: [0.002, 0.022, 0.04] }] });

  // ------------------------------------------------------------ frying pan with a pancake
  const P = PAN;
  const ce = C.at(-1).c;
  const panAt = [ce[0] - P.w / 2 - 0.006, ce[1] - P.h - 0.004, ce[2]];
  // it throws towards us (+z)
  const flip = thrower(panAt, -Math.PI / 2, P, FLIP - 0.6, FLIP);
  movers.push({ id: 'pan', look: 'pan', mat: 'sledge', shapes: tub(P), pose: flip.pose });
  for (let k = 0; k < 3; k++) K.noise(FLIP + k * 0.08, 'jelly', 0.8 - k * 0.2, panAt);
  const y1 = panAt[1] - 0.03;
  const f2 = flip.flight(y1);
  const down = flip.fly(f2);
  const D = buildRun([down[0], y1 + 0.016, down[2] - 0.16], Math.PI / 2, [
    { len: 0.24, slope: 8, w: 0.23, h: 0.07, tag: 'plate' },
    { len: 0.1, slope: 6, w1: 0.1, h: 0.05, tag: 'plate' },
    { turn: 90, r: 0.15, slope: 4, bank: 6, w: 0.095, h: 0.048, tag: 'bend' },
    { len: 0.1, slope: 3, w1: 0.12, h: 0.036, tag: 'bend' },
    ...FINISH,
  ], { smooth: 0.04, rf: 0.005 });

  const arc = (th, T) => Array.from({ length: 14 }, (_, i) => th.fly((i / 13) * T));
  const [rA, rB, rC] = K.runs.splice(0);
  K.runs.push(rA);
  K.way('T', [slotAt, ...arc(toast, fl)], 'pop');
  K.runs.push(rB);
  const ring = Array.from({ length: 150 }, (_, i) => {
    const u = i / 149;
    const r = rIn + (F.rh * 0.6 - rIn) * u;
    const a = u * 3 * 2 * Math.PI;
    return [F.center[0] + r * Math.cos(a), F.center[1] + (r > F.rh ? fy(r) : fy(F.rh)) + 0.002, F.center[2] + r * Math.sin(a)];
  });
  K.way('V', ring, 'bowl');
  K.runs.push(rC);
  K.way('P', [panAt, ...arc(flip, f2)], 'flip');
  K.run('D', D, 'cloth', 'plastic');
  return K.done(D, { toaster: { at: slotAt, ...toast }, bowl: F, hole, wy, pin: { s: pinS, go: pinGo }, pan: { at: panAt, ...flip } });
}
