// The cut list of the film "cars" (fields: autocam.js; rules: docs/zasady-trasy.md).
import { OPEN, LIFT, LOWER, DRIVE, AHEAD, BACK, UNLOAD } from './course.js';

const keys = (...K) => ({ keys: K });

export function carsShots({ course, passes }) {
  const T = (tag, k = 1, dt = 0) => passes[tag][Math.min(k, passes[tag].length) - 1] + dt;
  const at = (tag, along = 0, side = 0, up = 0) => {
    const q = course.runs.flatMap((r) => r.run).find((s) => s.tag === tag);
    const l = Math.hypot(q.f[0], q.f[2]);
    const f = [q.f[0] / l, q.f[2] / l];
    return [q.c[0] + f[0] * along - f[1] * side, q.c[1] + up, q.c[2] + f[1] * along + f[0] * side];
  };
  const off = (p, x, y, z) => [p[0] + x, p[1] + y, p[2] + z];
  const B = course.cart.b0;
  const L = course.ladder.base;
  const K = (t) => course.lorry.at(t).pos;
  const home = T('podium', 6);
  const way = [0, 0.4, 0.8, 1.2, 1.6, 2.1, 2.6, 3.1, 3.6, 4].map((u) => DRIVE + u);
  return [
    { id: 'town', from: 0, cam: keys([0, [1.15, 1.5, 2.5]], [2.1, [1.05, 1.25, 2.1]]), look: keys([0, [0.85, 0.08, -0.2]], [2.1, [0.85, 0.1, -0.3]]), fov: 54 },
    // off the roof of the garage towards us, into the bin
    { id: 'start', from: 2.0, cam: keys([2.0, at('start', 0.72, 0.42, 0.34)], [OPEN + 0.3, at('start', 0.72, 0.38, 0.28)], [T('bin', 1), off(B, 0.1, 0.36, 0.42)]), look: keys([2.0, at('start', 0.14, 0, 0.02)], [OPEN + 0.5, at('start', 0.26, 0, 0)], [T('bin', 2), off(B, -0.03, 0.02, 0)]), fov: 44, smooth: 0.45 },
    // the dustcart swallows them
    { id: 'bin', from: LIFT - 0.4, cam: keys([LIFT, off(B, -0.16, 0.42, 0.64)], [LIFT + 2.2, off(B, 0.12, 0.46, 0.74)]), look: keys([LIFT + 0.2, off(B, 0.06, 0.0, 0)], [LIFT + 1.2, off(B, 0.08, 0.07, 0)], [LIFT + 2.3, off(B, 0.28, 0.05, 0)]), fov: 44, smooth: 0.35 },
    { id: 'street', from: T('slide', 2, 0.1), cam: keys([T('street', 1), at('street', 0.82, -0.1, 0.5)], [T('station', 3), at('street', 1.12, -0.06, 0.5)]), look: keys([T('street', 1), at('street', 0.1, 0, 0)], [T('station', 3), at('street', 0.5, 0, -0.02)]), fov: 44, smooth: 0.7 },
    // they wait on the fire engine, the ladder comes down
    { id: 'ladder', from: LOWER - 1.3, cam: keys([LOWER - 1.3, off(L, -0.52, 0.36, 0.72)], [LOWER + 1.6, off(L, -0.44, 0.34, 0.9)]), look: keys([LOWER - 0.6, off(L, 0, 0.0, 0.1)], [LOWER + 1.6, off(L, 0, -0.07, 0.33)]), fov: 46, smooth: 0.5 },
    // the lorry drives off with them and backs up
    { id: 'lorry', from: DRIVE - 0.25, cam: keys([DRIVE, [1.3, 0.5, 1.42]], [DRIVE + AHEAD, [1.55, 0.52, 1.6]], [DRIVE + AHEAD + BACK, [0.8, 0.46, 1.46]]), look: keys(...way.map((t) => [t, off(K(t), 0.02, 0.07, 0)])), fov: 44, smooth: 0.35 },
    // it tips its bed, they come towards us
    { id: 'finish', from: UNLOAD - 0.5, cam: keys([UNLOAD, at('finish', 0.36, 0.14, 0.26)], [T('finish', 6, 0.5), at('finish', 0.6, 0.08, 0.32)]), look: keys([UNLOAD, at('yard', -0.02, 0, 0.0)], [T('finish', 3), at('finish', 0.04, 0, 0)]), fov: 44, smooth: 0.5 },
    { id: 'podium', from: T('podium', 2, 0.25), cam: keys([T('podium', 2), at('podium', 0.5, 0.12, 0.26)], [home + 0.8, at('podium', 0.46, 0.05, 0.22)]), look: at('podium', 0.1, 0, 0.015), fov: 36 },
    { id: 'end', from: home + 1.1, cam: keys([home + 1.1, at('podium', 0.7, -0.16, 0.42)], [home + 4.5, at('podium', 1.0, -0.75, 0.95)]), look: keys([home + 1.1, at('podium', 0, 0, 0.06)], [home + 4.5, at('podium', -0.75, 0.4, 0.06)]), fov: 50, smooth: 0.6 },
  ];
}
