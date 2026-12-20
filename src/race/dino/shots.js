// The cut list of the film "dino" (fields: autocam.js; rules: docs/zasady-trasy.md).
import { OPEN, TOSS, ERUPT, RISE } from './course.js';
import { keys, off, shotKit, ending } from '../kit/shots.js';

export function dinoShots({ course, passes }) {
  const kit = shotKit({ course, passes });
  const { T, at } = kit;
  const J = course.jaw.pos;
  const H = course.head.at;
  const V = course.volcano.top;
  const G = course.gorge.pos;
  const home = T('podium', 6);
  return [
    { id: 'valley', from: 0, cam: keys([0, [0.55, 1.3, 2.35]], [2.1, [0.5, 1.12, 2.05]]), look: keys([0, [0.5, 0.3, -0.2]], [2.1, [0.48, 0.32, -0.25]]), fov: 56 },
    { id: 'start', from: 2, cam: keys([2, at('start', 0.84, 0.46, 0.3)], [OPEN + 0.2, at('start', 0.86, 0.46, 0.26)], [T('tail', 1), [0.82, 0.86, -0.1]]), look: keys([2, at('start', 0.14, 0, -0.01)], [OPEN + 0.4, at('start', 0.3, 0.02, -0.05)], [T('tail', 1), [0.34, 0.52, -0.75]]), fov: 46, smooth: 0.4 },
    { id: 'jaws', from: T('tail', 1, 0.15), cam: keys([T('tail', 1), off(J, 0.4, 0.2, 0.64)], [T('after', 4), off(J, 0.2, 0.26, 0.74)]), look: keys([T('tail', 1), off(J, 0.1, 0.02, 0)], [T('after', 3), off(J, 0.0, 0.0, 0.06)]), fov: 42, smooth: 0.5 },
    { id: 'toss', from: T('after', 5, 0.35), cam: keys([T('toss', 1), off(H, 0.2, 0.36, 0.78)], [TOSS - 0.3, off(H, 0.34, 0.3, 0.82)], [TOSS + 0.5, off(H, 0.42, 0.34, 0.96)]), look: keys([T('toss', 1), off(H, -0.08, 0.04, -0.06)], [TOSS - 0.3, off(H, 0.08, 0.06, 0)], [TOSS + 0.4, off(H, 0.26, 0.04, 0)]), fov: 42, smooth: 0.35 },
    { id: 'boulder', from: T('canyon', 5, 0.05), cam: keys([T('canyon', 1), [1.02, 0.72, 0.56]], [T('cave', 6) + 0.6, [1.3, 0.7, 0.6]]), look: keys([T('canyon', 1), [0.78, 0.32, -0.2]], [T('gorge', 4) + 0.3, [0.8, 0.31, -0.22]], [T('cave', 6) + 0.6, off(G, -0.1, 0.03, 0)]), fov: 58, smooth: 0.45 },
    { id: 'volcano', from: T('shaft', 6, 0.75), cam: keys([ERUPT - RISE, off(V, -0.3, 0.42, 0.98)], [ERUPT, off(V, -0.16, 0.5, 1.02)], [ERUPT + 1.4, off(V, -0.5, 0.42, 1.15)]), look: keys([ERUPT - RISE, off(V, 0, -0.03, 0)], [ERUPT, off(V, 0, 0.06, 0.08)], [ERUPT + 1.2, off(V, -0.16, -0.08, 0.36)]), fov: 44, smooth: 0.4 },
    { id: 'finish', from: T('flow', 2, 0.1), cam: keys([T('flow', 2), at('finish', 0.5, 0.16, 0.34)], [T('finish', 6), at('finish', 0.66, 0.1, 0.36)]), look: keys([T('flow', 2), at('flow', 0.12, 0, 0)], [T('finish', 4), at('finish', 0.1, 0, 0)]), fov: 48, smooth: 0.5 },
    ...ending(kit, home),
  ];
}
