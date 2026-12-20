// The cut list of the film "pirates" (fields: autocam.js; rules: docs/zasady-trasy.md).
import { OPEN, FIRE, HAND } from './course.js';
import { keys, off, shotKit, ending } from '../kit/shots.js';

export function piratesShots({ course, passes }) {
  const kit = shotKit({ course, passes });
  const { T, at } = kit;
  const D = course.ship.at;
  const [B1, B2] = course.baskets;
  const W = course.whirl.center;
  const L = course.gun.lip;
  const home = T('podium', 6);
  return [
    { id: 'bath', from: 0, cam: keys([0, [0.14, 1.5, 1.75]], [2.1, [0.1, 1.25, 1.5]]), look: keys([0, [0.12, 0.22, -0.4]], [2.1, [0.1, 0.28, -0.42]]), fov: 54 },
    { id: 'start', from: 2, cam: keys([2, at('start', 0.78, 0.4, 0.34)], [OPEN + 0.3, at('start', 0.8, 0.42, 0.28)], [T('deck', 1), at('start', 0.62, 0.86, 0.3)]), look: keys([2, at('start', 0.16, 0, 0)], [OPEN + 0.5, at('start', 0.3, 0.02, -0.02)], [T('deck', 1), off(D, 0.14, 0, 0.0)]), fov: 46, smooth: 0.45 },
    { id: 'ship', from: T('deck', 1, 0.1), cam: keys([T('deck', 1), off(D, -0.36, 0.5, 0.56)], [FIRE - 0.5, off(D, -0.4, 0.5, 0.66)]), look: keys([T('deck', 1), off(D, 0.02, -0.02, 0)], [T('bow', 4), off(D, -0.14, -0.02, 0.04)], [FIRE - 0.5, off(D, -0.26, -0.04, 0.1)]), fov: 44, smooth: 0.6 },
    { id: 'cannon', from: FIRE - 0.45, cam: keys([FIRE, off(L, 0.12, 0.46, 0.96)], [FIRE + 2, off(L, 0.26, 0.5, 1.12)], [HAND, off(L, 0.34, 0.52, 1.08)]), look: keys([FIRE, off(L, 0.16, 0.1, 0)], [FIRE + 2, off(L, 0.27, 0.1, 0)], [HAND, off(L, 0.36, 0.03, 0.05)]), fov: 48, smooth: 0.8 },
    { id: 'octopus', from: HAND - 0.15, cam: keys([HAND, off(B1.at, -0.34, 0.5, 0.82)], [HAND + 4.6, off(B2.at, -0.34, 0.56, 0.74)]), look: keys([HAND, off(B1.at, 0, 0.02, 0.06)], [HAND + 2, off(B2.at, -0.02, 0.04, -0.02)], [HAND + 4.4, off(W, 0.22, 0.03, 0.06)]), fov: 42, smooth: 0.5 },
    { id: 'whirl', from: T('whirl', 1, 0.5), cam: keys([T('whirl', 1), off(W, -0.1, 0.6, 0.42)], [T('pipe', 1), off(W, 0.06, 0.5, 0.36)], [T('pipe', 1) + 1, off(W, 0.0, 0.52, 0.44)]), look: off(W, 0, -0.03, 0.0), fov: 42 },
    { id: 'drain', from: T('pipe', 1, 0.5), cam: keys([T('pipe', 1), [W[0] - 0.5, 0.5, 0.78]], [T('finish', 4), at('finish', 0.72, 0.16, 0.36)]), look: keys([T('pipe', 1), [W[0] - 0.02, 0.18, 0.02]], [T('finish', 1), at('finish', -0.08, 0, 0.02)], [T('finish', 4), at('finish', 0.12, 0, 0)]), fov: 46, smooth: 0.6 },
    ...ending(kit, home),
  ];
}
