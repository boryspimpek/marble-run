// The cut list of the film "xmas" (fields: autocam.js; rules: docs/zasady-trasy.md).
import { OPEN, GO, RIDE, LID, BOING } from './course.js';

const keys = (...K) => ({ keys: K });

export function xmasShots({ course, passes }) {
  const T = (tag, k = 1, dt = 0) => passes[tag][Math.min(k, passes[tag].length) - 1] + dt;
  const at = (tag, along = 0, side = 0, up = 0) => {
    const q = course.runs.flatMap((r) => r.run).find((s) => s.tag === tag);
    const l = Math.hypot(q.f[0], q.f[2]);
    const f = [q.f[0] / l, q.f[2] / l];
    return [q.c[0] + f[0] * along - f[1] * side, q.c[1] + up, q.c[2] + f[1] * along + f[0] * side];
  };
  const off = (p, x, y, z) => [p[0] + x, p[1] + y, p[2] + z];
  const S = (t) => course.sled(t).pos;
  const P = at('pond');
  const G = course.gift.c;
  const ride = [0, 0.3, 0.6, 0.9, 1.2, 1.5, 1.8, 2.1, RIDE].map((u) => GO + u);
  const home = T('podium', 6);
  return [
    { id: 'village', from: 0, cam: keys([0, [1.25, 1.75, 3.1]], [2.2, [1.15, 1.5, 2.5]]), look: keys([0, [0.95, 0.5, -0.7]], [2.2, [0.95, 0.5, -0.75]]), fov: 54 },
    // they come towards us and get into the sledge
    { id: 'start', from: 2.1, cam: keys([2.1, off(S(0), 0.42, 0.34, 0.42)], [GO, off(S(0), 0.3, 0.2, 0.34)]), look: keys([2.1, at('start', 0.22, 0, 0.02)], [OPEN + 0.5, at('start', 0.3, 0, 0)], [T('sled', 1), off(S(0), -0.04, 0.01, 0)]), fov: 44, smooth: 0.4 },
    // down the hill beside it
    { id: 'ride', from: GO - 0.35, cam: keys(...ride.map((t) => [t, off(S(t), 0.3 - 0.14 * ((t - GO) / RIDE), 0.2, 0.5)])), look: keys(...ride.map((t) => [t, off(S(t), 0.02, -0.01, 0)])), fov: 44, smooth: 0.25 },
    { id: 'pond', from: T('bend', 4, 0.1), cam: keys([T('bend', 4), off(P, -0.12, 0.52, 1.02)], [T('shore', 4), off(P, -0.06, 0.5, 1.12)]), look: keys([T('bend', 4), off(P, 0, 0, 0.2)], [T('shore', 4), off(P, 0, 0, 0.42)]), fov: 38, smooth: 0.6 },
    // the present leans back and throws them over to the tray; the snowball waits behind
    { id: 'gift', from: Math.max(T('gift', 4), LID - 1.5), cam: keys([LID - 1.5, off(G, -0.62, 0.36, 0.3)], [BOING, off(G, -0.72, 0.36, 0.42)], [BOING + 0.6, off(G, -0.82, 0.36, 0.62)]), look: keys([LID - 0.8, off(G, 0, 0.0, 0.02)], [BOING, off(G, 0.0, 0.07, 0.12)], [BOING + 0.45, off(G, 0.02, 0, 0.42)]), fov: 46, smooth: 0.12 },
    // the chase comes towards us
    { id: 'chase', from: BOING + 0.65, cam: keys([BOING + 0.75, at('chase', 0.92, 0.16, 0.36)], [T('goal', 1), at('chase', 0.98, 0.78, 0.38)]), look: keys([BOING + 0.75, at('tray', 0.28, 0, 0.0)], [T('chase', 6, 0.3), at('chase', 0.2, 0.06, 0)], [T('goal', 1, 0.2), at('chase', 0.42, 0.62, 0)]), fov: 50, smooth: 0.3 },
    { id: 'goal', from: T('goal', 1, -0.05), cam: keys([T('goal', 1), at('goal', 0.62, -0.1, 0.3)], [T('finish', 6), at('goal', 0.72, -0.08, 0.34)]), look: keys([T('goal', 1), at('goal', -0.12, 0, 0.02)], [T('finish', 6), at('goal', 0.1, 0, 0.0)]), fov: 46, smooth: 0.5 },
    { id: 'podium', from: T('podium', 2, 0.25), cam: keys([T('podium', 2), at('podium', 0.5, -0.12, 0.26)], [home + 0.8, at('podium', 0.46, -0.05, 0.22)]), look: at('podium', 0.1, 0, 0.015), fov: 36 },
    { id: 'end', from: home + 1.1, cam: keys([home + 1.1, at('podium', 0.75, -0.1, 0.42)], [home + 4.5, at('podium', 1.35, -0.45, 1.0)]), look: keys([home + 1.1, at('podium', 0, 0, 0.06)], [home + 4.5, at('podium', -0.6, 0.2, 0.2)]), fov: 50, smooth: 0.6 },
  ];
}
