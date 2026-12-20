// The cut list of the film "night" (fields: autocam.js; rules: docs/zasady-trasy.md). From the first bend to the tree
// the marbles go to the left and the camera stays in front of the forest.
import { OPEN } from './course.js';

const keys = (...K) => ({ keys: K });

export function nightShots({ course, passes }) {
  const T = (tag, k = 1, dt = 0) => passes[tag][Math.min(k, passes[tag].length) - 1] + dt;
  const at = (tag, along = 0, side = 0, up = 0) => {
    const q = course.runs.flatMap((r) => r.run).find((s) => s.tag === tag);
    const l = Math.hypot(q.f[0], q.f[2]);
    const f = [q.f[0] / l, q.f[2] / l];
    return [q.c[0] + f[0] * along - f[1] * side, q.c[1] + up, q.c[2] + f[1] * along + f[0] * side];
  };
  const { x, z, yIn, yOut } = course.tree;
  const mid = (yIn + yOut) / 2;
  const down = T('root4', 1);
  return [
    // the whole forest, then up from the camp fire along the tree to the start
    { id: 'forest', from: 0, cam: keys([0, [1.0, 1.75, 3.5]], [1.9, [0.75, 1.45, 3.1]]), look: keys([0, [0.58, 0.4, 0.5]], [1.9, [0.55, 0.38, 0.5]]), fov: 54 },
    { id: 'way', from: 1.5, cam: keys([1.6, [-0.35, 0.62, 2.25]], [3.1, [0.3, 1.0, 1.75]]), look: keys([1.6, [0.0, 0.3, 0.7]], [3.1, [0.35, 0.42, 0.2]]), fov: 54 },
    { id: 'start', from: 3.0, cam: keys([OPEN, at('start', 0.62, 0.05, 0.2)], [OPEN + 1.3, at('start', 0.66, 0.03, 0.16)]), look: keys([OPEN, at('start', 0.18, 0, 0.015)], [OPEN + 1.3, at('start', 0.34, 0, 0.01)]), fov: 50 },
    // the alley from its far end: they come at us, bending the leaves
    { id: 'leaves', from: T('leaves', 1, 0.5), cam: keys([T('leaves', 1), at('leaves', 0.85, 0.08, 0.28)], [T('bend', 1), at('leaves', 1.2, 0.2, 0.34)], [T('bend', 3), at('leaves', 1.32, 0.44, 0.42)]), look: keys([T('leaves', 1), at('leaves', 0.2, 0, 0)], [T('bend', 1), at('leaves', 0.72, 0.03, 0)], [T('bend', 3), at('leaves', 0.9, 0.2, 0)]), track: 0.45, group: ['leaves', 'bend'], fov: 44, fit: 54, smooth: 0.7 },
    // from over the bridge: those who wait in front, the merry-go-round, the bend far behind – they all come at us
    { id: 'field', from: T('fork', 1, -0.3), cam: keys([T('fork', 1), at('draw', 0.16, -0.3, 0.5)], [T('fork', 3), at('draw', 0.08, -0.36, 0.42)]), look: keys([T('fork', 1), at('carousel', -0.1, 0.12, 0)], [T('fork', 3), at('carousel', 0.02, 0.06, 0)]), track: 0.25, group: ['bend', 'wait'], fov: 50, fit: 58, smooth: 0.7 },
    { id: 'carousel', from: T('fork', 3, -0.35), cam: keys([T('fork', 3), at('carousel', -0.02, -0.5, 0.38)], [T('wait', 4), at('carousel', 0.14, -0.54, 0.4)]), look: keys([T('fork', 3), at('carousel', -0.03, 0.03, 0.01)], [T('wait', 4), at('carousel', 0.17, 0.02, 0.01)]), track: 0.25, group: ['fork', 'join'], fov: 48, fit: 54, smooth: 0.6 },
    { id: 'bridge', from: course.bridge.at - 0.5, cam: keys([course.bridge.at + 0.4, at('draw', 0.08, -0.5, 0.36)], [T('door', 1), at('draw', 0.5, -0.52, 0.3)]), look: keys([course.bridge.at + 0.6, at('draw', -0.02, 0, 0.02)], [T('door', 1), at('draw', 0.3, 0, 0.01)]), track: 0.3, group: ['join', 'door'], fov: 46, fit: 54, smooth: 0.6 },
    // the tree: the whole hollow in one picture, the way in at the top, the way out at the bottom
    { id: 'tree', from: T('root1', 1, -0.75), cam: keys([T('root1', 1), [x + 0.16, mid + 0.2, z + 1.0]], [down, [x + 0.04, mid + 0.12, z + 0.9]], [T('out', 1), [x + 0.14, mid + 0.12, z + 1.02]]), look: keys([T('root1', 1), [x + 0.04, mid + 0.1, z]], [down, [x + 0.01, mid + 0.08, z]], [T('out', 1), [x + 0.07, mid - 0.02, z + 0.04]]), fov: 40, smooth: 0.7 },
    { id: 'out', from: T('out', 2, 0.1), cam: keys([T('last', 1), at('last', 1.02, 0.14, 0.34)], [T('finish', 1), at('last', 1.08, 0.08, 0.36)]), look: keys([T('last', 1), at('last', 0.1, 0, 0.02)], [T('finish', 1), at('last', 0.45, 0, 0)]), track: 0.4, group: ['out', 'podium'], fov: 46, fit: 54, smooth: 0.6 },
    { id: 'podium', from: T('podium', 3, 0.1), cam: keys([T('podium', 2), at('podium', 0.5, -0.14, 0.2)], [T('podium', 6, 0.8), at('podium', 0.47, -0.06, 0.17)]), look: at('podium', 0.12, 0, 0.012), fov: 34 },
    { id: 'end', from: T('podium', 6, 0.9), cam: keys([T('podium', 6, 1), at('podium', 0.75, -0.04, 0.34)], [T('podium', 6, 3.4), at('podium', 1.3, 0.06, 0.66)]), look: keys([T('podium', 6, 1), at('podium', 0, 0, 0.06)], [T('podium', 6, 3.4), at('podium', -0.5, 0.05, 0.2)]), fov: 44, smooth: 0.6 },
  ];
}
