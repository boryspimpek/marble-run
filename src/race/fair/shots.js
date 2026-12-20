// The cut list of the film "fair" (fields: autocam.js; rules: docs/zasady-trasy.md).
import { OPEN, BOARD, HIT } from './course.js';
import { keys, off, shotKit, ending } from '../kit/shots.js';

export function fairShots({ course, passes }) {
  const kit = shotKit({ course, passes });
  const { T, at } = kit;
  const H = course.wheel.hub;
  const C = course.cups.pos;
  const P = course.pad.at;
  const home = T('podium', 6);
  const [podium] = ending(kit, home);
  return [
    { id: 'fair', from: 0, cam: keys([0, [-0.15, 1.15, 1.75]], [2.1, [-0.05, 1.0, 1.5]]), look: keys([0, [-0.02, 0.6, -0.5]], [2.1, [0.0, 0.58, -0.5]]), fov: 52 },
    { id: 'start', from: 2, cam: keys([2, at('start', 0.62, 0.34, 0.2)], [OPEN + 0.6, at('start', 0.7, 0.44, 0.2)]), look: keys([2, at('start', 0.14, 0, 0)], [OPEN + 0.7, at('coaster', 0.06, 0, -0.02)]), fov: 46 },
    { id: 'coaster', from: T('coaster', 3, 0.15), cam: keys([T('coaster', 1), [-0.06, 1.04, -0.2]], [T('queue', 5), [-0.02, 1.0, -0.08]]), look: keys([T('coaster', 1), at('coaster', 0.2, 0, -0.04)], [T('curve', 3), at('curve', 0.06, 0.12, 0)], [T('queue', 2), at('narrow', 0.05, 0, 0)]), fov: 50, smooth: 0.35 },
    // in pairs into the gondolas, over the top
    { id: 'board', from: Math.max(T('narrow', 6, 0.5), BOARD - 1), cam: keys([BOARD - 1, off(H, 0.4, 0.2, 0.42)], [BOARD + 2.2, off(H, 0.3, 0.24, 0.52)]), look: keys([BOARD - 1, off(H, 0.2, -0.01, 0)], [BOARD + 2.2, off(H, 0.1, 0.04, 0)]), fov: 44 },
    { id: 'wheel', from: BOARD + 1.9, cam: keys([BOARD + 1.9, off(H, 0.05, 0.14, 0.74)], [T('cups', 2), off(H, -0.1, 0.2, 0.78)]), look: keys([BOARD + 1.9, off(H, 0, 0, 0)], [T('exit', 2), off(H, -0.06, -0.05, 0)]), fov: 46 },
    { id: 'cups', from: T('cups', 2, 0.25), cam: keys([T('cups', 2), off(C, 0.06, 0.46, 0.56)], [T('gather', 5), off(C, 0.2, 0.44, 0.58)]), look: keys([T('cups', 2), off(C, -0.04, 0.0, 0)], [T('gather', 5), off(C, 0.12, -0.02, 0)]), fov: 48 },
    { id: 'hammer', from: T('throw', 5, 0.1), cam: keys([HIT - 1.4, off(P, -0.3, 0.3, 0.6)], [HIT + 0.6, off(P, -0.34, 0.34, 0.64)]), look: keys([HIT - 1, off(P, 0.08, 0.08, 0)], [HIT + 0.15, off(P, 0.11, 0.1, 0.05)], [HIT + 0.8, off(P, 0.08, -0.02, 0.28)]), fov: 48, smooth: 0.3 },
    { id: 'ghosts', from: T('land', 1, 0.1), cam: keys([T('land', 1), [-0.26, 0.6, 0.5]], [T('finish', 4), [-0.4, 0.56, 0.6]]), look: keys([T('land', 1), [0.24, 0.35, 0.08]], [T('finish', 1), [0.12, 0.31, 0.24]]), fov: 46, smooth: 0.4 },
    { id: 'finish', from: T('finish', 4, 0.1), cam: keys([T('finish', 1), at('finish', 0.62, -0.2, 0.3)], [T('finish', 6), at('finish', 0.7, -0.14, 0.32)]), look: keys([T('finish', 1), at('finish', 0.02, 0, 0.02)], [T('finish', 5), at('finish', 0.18, 0, 0)]), fov: 48, smooth: 0.5 },
    podium,
    { id: 'end', from: home + 1.5, cam: keys([home + 1.5, at('podium', 0.5, -0.4, 0.16)], [home + 5, at('podium', 0.62, -0.95, 0.26)]), look: keys([home + 1.5, at('podium', -0.2, 0.22, 0.22)], [home + 5, at('podium', -0.36, 0.5, 0.36)]), fov: 56, smooth: 0.6 },
  ];
}
