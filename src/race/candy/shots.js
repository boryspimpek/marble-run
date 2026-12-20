// The cut list of the film "candy" (fields: autocam.js; rules: docs/zasady-trasy.md).
import { OPEN, BURP } from './course.js';

const keys = (...K) => ({ keys: K });

export function candyShots({ course, passes }) {
  const T = (tag, k = 1, dt = 0) => passes[tag][Math.min(k, passes[tag].length) - 1] + dt;
  const at = (tag, along = 0, side = 0, up = 0) => {
    const q = course.runs.flatMap((r) => r.run).find((s) => s.tag === tag);
    const l = Math.hypot(q.f[0], q.f[2]);
    const f = [q.f[0] / l, q.f[2] / l];
    return [q.c[0] + f[0] * along - f[1] * side, q.c[1] + up, q.c[2] + f[1] * along + f[0] * side];
  };
  const L = course.loop.c;
  const H = course.wheel.hub;
  const S = course.stairs;
  const J = course.jelly.c;
  const off = (p, x, y, z) => [p[0] + x, p[1] + y, p[2] + z];
  return [
    { id: 'party', from: 0, cam: keys([0, [0.75, 1.7, 4.3]], [2.1, [0.55, 1.5, 3.75]]), look: keys([0, [0.36, 0.3, 1.0]], [2.1, [0.38, 0.34, 0.95]]), fov: 55 },
    { id: 'tour', from: 1.9, cam: keys([1.9, off(at('mouth'), 0.12, 0.5, 0.85)], [3.5, [0.5, 0.95, 1.45]]), look: keys([1.9, at('throat', -0.05, 0, 0.03)], [3.5, [0.62, 0.5, 0.3]]), fov: 54 },
    // from behind: down the ramp, then round the loop, seen through the hole of the doughnut; they go to the left
    { id: 'loop', from: 3.4, cam: keys([OPEN + 0.1, [0.66, 0.9, -0.36]], [T('loop', 1, -0.1), off(L, -0.05, 0.1, -0.47)], [T('climb', 4), off(L, 0.04, 0.07, -0.43)]), look: keys([OPEN + 0.1, [0.18, 0.74, 0.02]], [T('ramp', 3, 0.15), [0.42, 0.6, 0]], [T('loop', 1, -0.05), off(L, -0.02, 0.02, 0)], [T('climb', 4), off(L, 0.05, 0.01, 0.02)]), fov: 46, smooth: 0.2 },
    { id: 'wheel', from: T('bend', 1, 0.1), cam: keys([T('bend', 1), off(H, 0.2, 0.2, 0.72)], [T('top', 1), off(H, -0.06, 0.15, 0.66)]), look: keys([T('bend', 1), off(H, 0.06, -0.02, -0.06)], [T('top', 1), off(H, -0.04, -0.02, 0)]), fov: 42, smooth: 0.6 },
    // down the biscuits towards us, on to the jelly
    { id: 'stairs', from: T('top', 1, 0.2), cam: keys([T('stairs', 1), off(J, -0.36, 0.38, 0.27)], [T('catch', 6), off(J, -0.46, 0.36, 0.27)]), look: keys([T('stairs', 1), off(J, 0.16, 0.08, 0)], [T('catch', 6), off(J, 0.06, 0.03, 0)]), fov: 46, smooth: 0.35 },
    { id: 'board', from: T('jelly', 6, 0.3), cam: keys([T('board', 2), at('board', 0.74, -0.08, 0.5)], [T('throat', 1), at('board', 1.06, -0.06, 0.52)]), look: keys([T('board', 2), at('board', 0.2, 0, 0)], [T('throat', 1), at('board', 0.58, 0, 0)]), track: 0.6, group: ['board', 'throat'], fov: 40, fit: 56, smooth: 0.6 },
    { id: 'monster', from: Math.min(T('throat', 6, -0.2), BURP - 2), cam: keys([BURP - 1.5, at('tongue', 0.4, 0.07, 0.2)], [BURP + 0.6, at('tongue', 0.5, 0.04, 0.17)]), look: keys([BURP - 1.5, at('tongue', -0.06, 0, 0.05)], [BURP + 0.6, at('tongue', 0.02, 0, 0.04)]), fov: 44 },
    { id: 'tongue', from: BURP + 0.75, cam: keys([BURP + 0.8, at('finish', 0.5, 0.06, 0.3)], [T('finish', 3), at('finish', 0.58, 0.04, 0.36)]), look: keys([BURP + 0.8, at('tongue', 0.22, 0, 0.02)], [T('finish', 3), at('finish', 0.06, 0, 0)]), fov: 46, smooth: 0.5 },
    { id: 'podium', from: T('podium', 2, 0.2), cam: keys([T('podium', 2), at('podium', 0.46, -0.12, 0.24)], [T('podium', 6, 0.8), at('podium', 0.44, -0.05, 0.2)]), look: at('podium', 0.12, 0, 0.015), fov: 36 },
    { id: 'end', from: T('podium', 6, 1.1), cam: keys([T('podium', 6, 1.1), at('podium', 0.8, -0.04, 0.4)], [T('podium', 6, 4), at('podium', 1.5, 0.12, 0.8)]), look: keys([T('podium', 6, 1.1), at('podium', 0, 0, 0.06)], [T('podium', 6, 4), at('podium', -0.6, 0, 0.14)]), fov: 46, smooth: 0.6 },
  ];
}
