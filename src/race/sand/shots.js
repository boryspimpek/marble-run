// The cut list of the film "sand" (fields: autocam.js; rules: docs/zasady-trasy.md).
import { OPEN, GRAB, DUMP, TIP, GATE } from './course.js';

const keys = (...K) => ({ keys: K });

export function sandShots({ course, passes }) {
  const T = (tag, k = 1, dt = 0) => passes[tag][Math.min(k, passes[tag].length) - 1] + dt;
  const at = (tag, along = 0, side = 0, up = 0) => {
    const q = course.runs.flatMap((r) => r.run).find((s) => s.tag === tag);
    const l = Math.hypot(q.f[0], q.f[2]);
    const f = [q.f[0] / l, q.f[2] / l];
    return [q.c[0] + f[0] * along - f[1] * side, q.c[1] + up, q.c[2] + f[1] * along + f[0] * side];
  };
  const off = (p, x, y, z) => [p[0] + x, p[1] + y, p[2] + z];
  const H = course.digger.hub;
  const D = course.digger.scoop;
  const S = course.sieve.c;
  const home = T('podium', 6);
  return [
    { id: 'garden', from: 0, cam: keys([0, [1.0, 1.35, 2.35]], [2.1, [0.9, 1.15, 1.9]]), look: keys([0, [0.8, 0.1, -0.25]], [2.1, [0.8, 0.12, -0.3]]), fov: 54 },
    // down from the castle towards us, through the groove
    { id: 'start', from: 2.0, cam: keys([2.0, at('start', 0.62, -0.5, 0.36)], [OPEN + 0.3, at('start', 0.62, -0.44, 0.3)], [T('edge', 1), off(at('edge'), 0.02, 0.36, 0.5)]), look: keys([2.0, at('start', 0.12, 0, 0.03)], [OPEN + 0.5, at('start', 0.26, 0, 0)], [T('edge', 1), off(at('edge'), 0.1, 0, 0)]), fov: 44, smooth: 0.5 },
    // the digger takes them
    { id: 'digger', from: T('edge', 1, 0.15), cam: keys([GRAB - 0.5, off(H, -0.26, 0.86, 0.86)], [DUMP, off(H, -0.42, 0.96, 0.74)]), look: keys([GRAB - 0.3, off(D(GRAB).pos, 0.04, -0.02, -0.06)], [GRAB + 1, off(D(GRAB + 1).pos, 0.04, -0.06, -0.06)], [DUMP, off(D(DUMP).pos, 0.06, -0.06, 0.02)]), fov: 46, smooth: 0.4 },
    { id: 'sieve', from: DUMP + 0.15, cam: keys([DUMP, off(S, 0.17, 0.2, 0.6)], [DUMP + 2, off(S, 0.1, 0.24, 0.68)]), look: keys([DUMP, off(S, 0, 0.03, 0)], [DUMP + 0.9, off(S, 0, 0.01, 0)], [DUMP + 2, off(S, 0, -0.04, 0.14)]), fov: 42, smooth: 0.3 },
    { id: 'moles', from: T('moles', 2, 0.05), cam: keys([T('moles', 1), at('moles', 0.92, 0.06, 0.4)], [T('bend', 4), at('moles', 1.08, 0.02, 0.42)]), look: keys([T('moles', 1), at('moles', 0.16, 0, 0)], [T('bend', 4), at('moles', 0.48, 0, 0)]), fov: 40, smooth: 0.5 },
    // the dominoes run beside them
    { id: 'dominoes', from: Math.min(T('bend', 5, 0.2), TIP - 0.5), cam: keys([TIP - 0.4, at('bend', 0.75, 0.12, 0.42)], [TIP + 0.8, at('queue', 0.12, 0.44, 0.32)], [GATE, at('queue', 0.36, 0.42, 0.27)]), look: keys([TIP - 0.4, at('moles', 0.28, -0.12, 0)], [TIP + 0.7, at('bend', 0.5, -0.16, 0)], [GATE - 0.2, at('queue', 0.26, -0.02, 0.01)]), fov: 48, smooth: 0.35 },
    { id: 'gate', from: GATE - 0.4, cam: keys([GATE, at('finish', 0.42, 0.14, 0.24)], [GATE + 0.6, at('finish', 0.56, 0.1, 0.26)], [T('finish', 6, 0.8), at('finish', 0.76, 0.06, 0.34)]), look: keys([GATE, at('finish', -0.06, -0.02, 0.02)], [T('finish', 6, 0.8), at('finish', 0.14, 0, 0)]), fov: 44, smooth: 0.35 },
    { id: 'podium', from: T('podium', 2, 0.25), cam: keys([T('podium', 2), at('podium', 0.5, 0.12, 0.26)], [home + 0.8, at('podium', 0.46, 0.05, 0.22)]), look: at('podium', 0.1, 0, 0.015), fov: 36 },
    { id: 'end', from: home + 1.1, cam: keys([home + 1.1, at('podium', 0.7, 0.2, 0.42)], [home + 4.5, at('podium', 1.1, 0.8, 0.95)]), look: keys([home + 1.1, at('podium', 0, 0, 0.06)], [home + 4.5, at('podium', -0.7, -0.35, 0.1)]), fov: 50, smooth: 0.6 },
  ];
}
