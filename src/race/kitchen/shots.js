// The cut list of the film "kitchen" (fields: autocam.js; rules: docs/zasady-trasy.md).
import { OPEN, POP, DROP, FLIP } from './course.js';
import { keys, off, shotKit, ending } from '../kit/shots.js';

export function kitchenShots({ course, passes }) {
  const kit = shotKit({ course, passes });
  const { T, at } = kit;
  const S = course.toaster.at;
  const B = course.bowl.center;
  const P = course.pan.at;
  const home = T('podium', 6);
  return [
    { id: 'kitchen', from: 0, cam: keys([0, [0.5, 1.35, 2.15]], [2.1, [0.46, 1.2, 1.85]]), look: keys([0, [0.42, 0.42, -0.5]], [2.1, [0.4, 0.44, -0.55]]), fov: 56 },
    { id: 'start', from: 2, cam: keys([2, at('start', 0.9, 0.42, 0.36)], [OPEN + 0.5, at('start', 0.96, 0.5, 0.36)], [POP, off(S, 0.44, 0.42, 0.62)]), look: keys([2, at('start', 0.14, 0, 0)], [OPEN + 0.7, at('shelf', 0.1, 0, 0)], [POP - 0.6, off(S, 0, 0.05, 0)]), fov: 44, smooth: 0.45 },
    // up with the toast, on to the dough; the pin comes after them
    { id: 'pop', from: POP - 0.55, cam: keys([POP, off(S, 0.22, 0.34, 0.95)], [T('funnel', 1), off(S, 0.5, 0.48, 0.92)], [T('corner', 5), off(S, 0.66, 0.5, 0.94)]), look: keys([POP, off(S, 0.1, 0.1, 0)], [T('dough', 3), off(S, 0.22, 0.02, 0)], [T('funnel', 4), off(S, 0.56, -0.07, 0.02)]), fov: 50, smooth: 0.5 },
    { id: 'bowl', from: T('corner', 5, 0.1), cam: keys([T('corner', 3), off(B, -0.12, 0.6, 0.42)], [DROP + 0.2, off(B, -0.3, 0.5, 0.48)]), look: keys([T('corner', 3), off(B, 0.02, 0.0, -0.03)], [DROP, off(B, 0, -0.02, 0)]), fov: 40 },
    { id: 'pasta', from: DROP + 0.3, cam: keys([DROP, off(B, -0.12, 0.2, 0.86)], [T('flip', 5), off(P, 0.2, 0.46, 0.66)]), look: keys([T('pasta', 1), off(B, -0.12, -0.1, 0.02)], [T('pasta', 4), off(B, -0.3, -0.13, 0)], [T('flip', 4), off(P, 0.04, 0.03, 0)]), fov: 46, smooth: 0.5 },
    { id: 'flip', from: Math.max(T('flip', 6, 0.15), FLIP - 1.1), cam: keys([FLIP - 1, off(P, 0.42, 0.34, 0.88)], [FLIP + 0.8, off(P, 0.5, 0.46, 1.0)]), look: keys([FLIP - 0.6, off(P, 0, 0.05, 0.04)], [FLIP + 0.2, off(P, 0.01, 0.07, 0.14)], [FLIP + 0.9, off(P, 0.08, -0.02, 0.42)]), fov: 46, smooth: 0.35 },
    { id: 'finish', from: T('bend', 2, 0.1), cam: keys([T('bend', 1), at('finish', 0.56, 0.2, 0.34)], [T('finish', 6), at('finish', 0.7, 0.1, 0.36)]), look: keys([T('bend', 1), at('bend', 0.1, 0, 0)], [T('finish', 4), at('finish', 0.12, 0, 0)]), fov: 48, smooth: 0.5 },
    ...ending(kit, home),
  ];
}
