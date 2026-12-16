// The cut list of the winter film, as src/race/shots.js (fields explained in autocam.js): times follow the race –
// T('cave', 3) = when the third marble gets to that piece –, places follow the track – at('cave', along, side, up) =
// metres from the beginning of that piece, side + = to the right of the direction of travel. The film only moves on
// along the track; before a cut the next piece is already in the picture, after it a bit of the last one still is.
import { START } from '../zones/race.js';

const keys = (...K) => ({ keys: K });

export function buildWinterShots({ course, passes }) {
  const T = (tag, k = 1, dt = 0) => passes[tag][Math.min(k, passes[tag].length) - 1] + dt;
  const at = (tag, along = 0, side = 0, up = 0) => {
    const q = course.runs.flatMap((r) => r.run).find((s) => s.tag === tag);
    const l = Math.hypot(q.f[0], q.f[2]);
    const f = [q.f[0] / l, q.f[2] / l];
    return [q.c[0] + f[0] * along - f[1] * side, q.c[1] + up, q.c[2] + f[1] * along + f[0] * side];
  };
  const { centre, yTop, yBot } = course.zones.village.tree;
  const { F } = course.zones.rink;
  const go = START.open;

  return [
    // ---- before the start: the whole course, the village and the rink, then the mountain with the start hut
    { id: 'room', from: 0, cam: keys([0, [1.2, 4.2, -1.9]], [2.6, [1.2, 3.9, -1.6]]), look: keys([0, [1.2, 0.3, 1.75]], [2.6, [1.2, 0.35, 1.75]]), fov: 58 },
    { id: 'village', from: 2.4, cam: keys([2.4, [0.2, 1.5, 4.9]], [4.4, [0.5, 1.35, 4.7]]), look: keys([2.4, [1.8, 0.45, 2.6]], [4.4, [1.9, 0.45, 2.5]]), fov: 52 },
    { id: 'slope', from: 4.2, cam: keys([4.2, [3.5, 1.5, 2.2]], [6.3, [3.0, 1.25, 1.75]]), look: keys([4.2, [1.0, 0.65, 0.5]], [6.3, [0.6, 0.75, 0.3]]), fov: 52 },

    // ---- zone 1, the slope
    // the start from the front: the marbles come at us through the first flags
    { id: 'start', from: 6.1, cam: keys([go, at('start', 0.62, 0, 0.22)], [go + 1.6, at('start', 0.64, 0, 0.16)]), look: keys([go, at('start', 0.2, 0, 0.01)], [go + 1.6, at('chute', 0.2, 0, 0.01)]), fov: 54 },
    { id: 'slalomA', from: T('slalomA', 1, 0.2), cam: keys([T('slalomA', 1, 1), at('slalomA', 0.55, -0.42, 0.34)], [T('turnA', 1), at('slalomA', 1.15, -0.4, 0.34)]), look: at('slalomA', 0.8, 0, 0), track: 0.75, group: ['chute', 'slalomA'], fov: 44, fit: 54, smooth: 0.7 },
    // the hairpin from the outside: both terraces in the picture
    { id: 'turnA', from: T('turnA', 1, -0.5), cam: at('turnA', 0.85, 0.3, 0.42), look: at('turnA', -0.35, 0.3, 0), track: 0.6, group: ['slalomA', 'slalomB'], fov: 44, fit: 56 },
    // the second slalom from the front: they come at us
    { id: 'slalomB', from: T('slalomB', 2, 0.6), cam: keys([T('slalomB', 2, 1), at('slalomB', 1.75, 0.05, 0.22)], [T('turnB', 3), at('slalomB', 1.85, 0.05, 0.2)]), look: at('slalomB', 1.0, 0, 0), track: 0.5, group: ['slalomB', 'turnB'], fov: 46, fit: 56, smooth: 0.7 },
    // the sleigh crossing from the outside: the reindeer come out of the drift right in front of us
    { id: 'sleigh', from: T('turnB', 4, 0.4), cam: at('sleigh', 0.42, 0.06, 0.15), look: at('sleigh', -0.2, 0, 0.02), track: 0.4, group: ['turnB', 'afterSleigh'], fov: 44, fit: 56 },
    { id: 'jump', from: T('afterSleigh', 1, 0.1), cam: at('landing', 0.75, -0.04, 0.32), look: at('kicker', 0.1, 0, 0.02), track: 0.3, group: ['inrun', 'outrun'], fov: 42, fit: 52 },

    // ---- zone 2, the village
    { id: 'snowmen', from: T('bendV', 4, 0.3), cam: keys([T('snowfield', 1), at('snowfield', 0.05, -0.46, 0.4)], [T('merge2', 3), at('snowfield', 0.6, -0.46, 0.38)]), look: keys([T('snowfield', 1), at('snowfield', 0.15, 0.05, 0)], [T('merge2', 3), at('snowfield', 0.72, 0.05, 0)]), track: 0.35, group: ['widen', 'merge2'], fov: 48, fit: 56, smooth: 0.8 },
    // the ice cave from the outer side, low: the bells swing out over the wall
    { id: 'cave', from: T('bendC', 2, 0.2), cam: keys([T('cave', 1), at('cave', 0.2, -0.26, 0.34)], [T('fromCave', 4), at('cave', 0.7, -0.26, 0.34)]), look: keys([T('cave', 1), at('cave', 0.25, 0, 0.02)], [T('fromCave', 4), at('cave', 0.8, 0, 0.02)]), track: 0.4, group: ['bendC', 'toTree'], fov: 44, fit: 54, smooth: 0.8 },
    {
      id: 'tree', from: T('tree', 2, 0.2),
      cam: keys([T('tree', 2), [centre[0] - 0.9, yTop + 0.5, centre[2] + 0.55]], [T('fromTree', 2), [centre[0] - 0.75, yTop + 0.45, centre[2] + 0.8]]),
      look: keys([T('tree', 2), [centre[0], (yTop + yBot) / 2 + 0.03, centre[2]]], [T('fromTree', 2), [centre[0] - 0.1, (yTop + yBot) / 2, centre[2] + 0.05]]),
      fov: 46, smooth: 0.8,
    },
    // ---- zone 3, the rink: out of the presents, round the pond and down through the hole
    { id: 'rink', from: T('fromTree', 3, 0.4), cam: keys([T('gifts', 3), [F.center[0] + 0.55, F.center[1] + 0.62, F.center[2] + 0.75]], [T('hole', 4), [F.center[0] + 0.45, F.center[1] + 0.55, F.center[2] + 0.58]]), look: keys([T('gifts', 3), at('toRink', 0.6, 0, 0)], [T('hole', 1), [F.center[0], F.center[1], F.center[2]]]), track: keys([T('gifts', 3), 0.4], [T('hole', 1), 0.15]), group: ['gifts', 'hole'], fov: 48, fit: 56, smooth: 0.8 },
    { id: 'below', from: T('catch', 2, -1.0), cam: keys([T('catch', 2), at('catch', 0.25, -0.55, 0.32)], [T('exit', 2), at('return', 0.2, -0.6, 0.3)]), look: keys([T('catch', 2, -0.3), at('catch', 0.1, 0, 0.06)], [T('exit', 2, 0.1), at('return', 0.4, 0, 0.02)]), fov: 48, smooth: 0.8 },

    // ---- the finish: the marbles come at us, then beyond the podium
    { id: 'exit', from: T('exit', 2, 0.3), cam: keys([T('last', 1, 0.3), at('last', 0.62, 0.08, 0.12)], [T('finish', 1), at('last', 0.74, 0.06, 0.13)]), look: at('exit', 0.1, 0, 0.04), track: 0.4, group: ['exit', 'last'], fov: 44, fit: 54 },
    { id: 'finish', from: T('finish', 1, -0.2), cam: keys([T('podium', 1, -0.3), at('podium', 0.62, -0.03, 0.42)], [T('podium', 2, 0.5), at('podium', 0.56, 0, 0.44)]), look: keys([T('podium', 1, -0.3), at('finish', 0.14, 0, 0)], [T('podium', 2, 0.5), at('lane', 0.1, 0, 0)]), fov: 38, smooth: 0.6 },
    { id: 'podium', from: T('podium', 2, 0.3), cam: keys([T('podium', 2), at('podium', 0.5, -0.12, 0.2)], [T('podium', 5, 0.3), at('podium', 0.48, -0.08, 0.175)]), look: at('podium', 0.16, 0, 0.012), fov: 35 },
    ...(T('last', 6) > T('podium', 5, -0.4) ? [{ id: 'last', from: T('last', 6, -0.25), cam: keys([T('last', 6), at('last', 0.4, 0.02, 0.1)], [T('finish', 6), at('last', 0.5, 0.03, 0.115)]), look: at('last', 0.2, 0, 0.01), track: 0.8, group: ['exit', 'finish'], fov: 46 }] : []),
    { id: 'end', from: Math.max(T('finish', 6, -0.35), T('podium', 5, 0.4)), cam: keys([T('podium', 6, 0.5), at('podium', 0.55, -0.06, 0.3)], [T('podium', 6, 4), at('podium', 0.85, 0.02, 0.52)]), look: keys([T('podium', 6, 0.5), at('podium', 0.1, 0, 0.01)], [T('podium', 6, 4), at('podium', 0.0, 0, 0.01)]), fov: 38, smooth: 0.6 },
  ];
}
