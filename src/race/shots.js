// The cut list of the film: which shot when, where the camera stands, what it looks at. Played by autocam.js (the fields
// are explained there). Times follow the race: T('plaza', 3) = when the third marble gets to that piece of the track, so
// the list fits any other race too; places follow the track: at('plaza', along, side, up) = metres from the beginning of
// that piece. Rules, so that nobody gets lost: the film only ever moves on along the track; before a cut the next piece
// of the track is already in the picture, after it a bit of the last one still is; a shot waits for the marbles behind.
import { START } from './zones/race.js';

const keys = (...K) => ({ keys: K });

export function buildShots({ course, passes }) {
  const T = (tag, k = 1, dt = 0) => passes[tag][Math.min(k, passes[tag].length) - 1] + dt;
  const at = (tag, along = 0, side = 0, up = 0) => {
    const q = course.runs.flatMap((r) => r.run).find((s) => s.tag === tag);
    const l = Math.hypot(q.f[0], q.f[2]);
    const f = [q.f[0] / l, q.f[2] / l];
    return [q.c[0] + f[0] * along - f[1] * side, q.c[1] + up, q.c[2] + f[1] * along + f[0] * side];
  };
  const { planet, F } = course.zones.space;
  const { centre, yTop, yBot } = course.zones.forest.tree;
  const go = START.open;

  const shots = [
    // ---- before the start: the whole course from the forest side, where it ends, where it begins
    { id: 'room', from: 0, cam: keys([0, [7.1, 3.35, 2.9]], [2.5, [6.7, 2.9, 2.7]]), look: keys([0, [2.7, 0.3, 1.75]], [2.5, [2.8, 0.4, 1.8]]), fov: 60 },
    { id: 'goal', from: 2.3, cam: keys([2.3, [-3.9, 2.7, 2.5]], [4, [-3.6, 2.3, 2.3]]), look: keys([2.3, [0.6, 0.2, 1.75]], [4, [0.5, 0.25, 1.75]]), fov: 56 },
    { id: 'circuit', from: 3.9, cam: keys([3.9, [-1.9, 2.3, -1.6]], [6.2, [-0.7, 1.55, -0.6]]), look: keys([3.9, [1.6, 0.6, 1.2]], [6.2, [1.3, 0.85, 0.8]]), fov: 56 },

    // ---- zone 1, the race
    // the start from the front: the marbles come at us and knock the cones over; then from beyond the gantry, backing away
    { id: 'start', from: 6.1, cam: keys([go, at('start', 0.6, 0, 0.24)], [go + 1.4, at('start', 0.61, 0, 0.16)]), look: keys([go, at('start', 0.2, 0, 0.01)], [go + 1.4, at('start', 0.36, 0, 0.01)]), fov: 54 },
    { id: 'slalom', from: T('slalom', 1, -0.6), cam: keys([T('slalom', 1), at('start', 0.88, 0, 0.1)], [T('slalom', 4), at('start', 1.12, 0, 0.14)], [T('narrow', 1), at('start', 1.45, 0, 0.3)]), look: keys([T('slalom', 1), at('start', 0.4, 0, 0.01)], [T('narrow', 1), at('start', 0.95, 0, 0)]), track: 0.6, group: ['start', 'slalom'], fov: 44, fit: 54 },
    { id: 'tyres', from: T('narrow', 1, 0.6), cam: at('tyres', 0.78, 0.27, 0.52), look: at('tyres', -0.05, 0.2, 0), track: 0.75, group: ['slalom', 'toRail'], fov: 42, fit: 50 },
    { id: 'crossing', from: T('toRail', 2, 0.8), cam: at('rail', 0.5, 0.2, 0.22), look: at('rail', -0.05, 0, 0.01), track: 0.5, group: ['toRail', 'hairpin'], fov: 42, fit: 54 },
    // over the bend first, then down to the booths
    { id: 'plaza', from: T('hairpin', 4, 0.2), cam: keys([T('hairpin', 4, 0.8), at('toPlaza', -0.62, -0.36, 0.5)], [T('plaza', 1), at('toPlaza', -0.35, -0.1, 0.42)]), look: keys([T('hairpin', 4, 0.8), at('toPlaza', -0.05, -0.3, 0)], [T('plaza', 1), at('plaza', 0.12, 0, 0)]), track: 0.5, group: ['hairpin', 'merge'], fov: 46, fit: 56, smooth: 0.6 },
    { id: 'jump', from: T('downhill', 1, -0.5), cam: at('landing', 0.75, 0.04, 0.32), look: at('kicker', 0.1, 0, 0.02), track: 0.3, group: ['downhill', 'settle'], fov: 40, fit: 50 },
    { id: 'bridge', from: T('bend', 5), cam: at('out', 0.32, 0.03, 0.17), look: at('bridge', 0.25, 0, 0), track: 0.5, group: ['bend', 'out'], fov: 42, fit: 54 },

    // ---- zone 2, the forest
    { id: 'logs', from: T('portal', 2, 0.2), cam: at('walk', 1.2, -0.18, 0.42), look: at('walk', 0.45, 0, 0), track: 0.5, group: ['portal', 'turnA'], fov: 42, fit: 54 },
    { id: 'rope', from: T('deckA', 2, -0.4), cam: at('rope', 1.08, 0.42, 0.3), look: at('rope', 0.36, 0, 0), track: keys([T('deckB', 1, -0.5), 0.5], [T('deckB', 3), 0.95]), group: ['deckA', 'turnB'], fov: 42, fit: 54 },
    // from here to the hole in the blanket the camera stays on the same side, the marbles always go to the right: the meadow
    // with the bend before it … and the mill coming into view, the mill with the spiral behind it, the spiral … and the log
    { id: 'meadow', from: T('meadow', 1, -0.7), cam: keys([T('meadow', 2), at('meadow', 0.26, 0.74, 0.66)], [T('mill', 1, -0.6), at('meadow', 0.68, 0.72, 0.58)], [T('mill', 2, -0.7), at('meadow', 0.9, 0.74, 0.58)]), look: keys([T('meadow', 2), at('meadow', 0.02, -0.08, 0)], [T('mill', 1, -0.6), at('meadow', 0.62, -0.08, 0)], [T('mill', 2, -0.7), at('meadow', 0.98, -0.08, 0)]), track: 0.3, group: ['turnB', 'merge2'], fov: 48, fit: 55, smooth: 0.8 },
    { id: 'mill', from: T('mill', 2, -0.6), cam: keys([T('mill', 2), at('mill', -0.14, 0.62, 0.52)], [T('mill', 5), at('mill', 0.02, 0.62, 0.54)]), look: keys([T('mill', 2), at('mill', 0.05, -0.08, 0.02)], [T('mill', 5), at('mill', 0.16, -0.12, 0.01)]), track: 0.25, group: ['merge2', 'toHelix'], fov: 48, fit: 54, smooth: 0.8 },
    {
      id: 'tree', from: T('mill', 5, 0.4),
      cam: keys([T('mill', 5), [centre[0] + 0.86, yTop + 0.62, centre[2] - 0.1]], [T('fromHelix', 1, -1), [centre[0] + 0.74, yTop + 0.62, centre[2] - 0.42]], [T('airlock', 1, -0.4), [centre[0] + 0.2, yTop + 0.47, centre[2] - 0.7]]),
      look: keys([T('mill', 5), [centre[0] + 0.06, (yTop + yBot) / 2, centre[2] + 0.1]], [T('fromHelix', 1, -1), [centre[0] + 0.04, (yTop + yBot) / 2, centre[2] + 0.02]], [T('airlock', 1, -0.4), at('airlock', 0.12, 0, 0)]),
      fov: keys([T('fromHelix', 1, -1), 45], [T('airlock', 1, -0.4), 50]), smooth: 0.8,
    },

    // ---- under the blanket: wide from the room, the first two roll in, then the camera flies in after them
    (() => {
      const t = T('launch', 2, -1);
      return {
        id: 'dive', from: T('airlock', 1, 0.9),
        cam: keys([t, at('airlock', -0.65, -0.25, 0.5)], [t + 1.1, at('airlock', 0.3, -0.08, 0.2)], [t + 1.8, at('airlock', 0.72, 0, 0.085)], [t + 2.5, at('airlock', 0.95, 0, 0.1)], [t + 3.9, at('airlock', 0.86, 0, 0.42)], [t + 5.8, [planet[0] + 0.7, planet[1] + 0.8, planet[2] + 0.58]], [T('drift', 1, -0.6), [planet[0] + 0.6, planet[1] + 0.84, planet[2] + 0.66]], [T('dock', 1), at('dock', -1.15, -0.2, 0.82)]),
        look: keys([t, at('airlock', 0.6, 0, 0.05)], [t + 1.8, at('airlock', 1.3, 0, 0.04)], [t + 2.6, at('ringIn', -0.1, 0, 0.02)], [t + 3.6, at('ringIn', 0, 0, 0)], [t + 5.8, planet], [T('drift', 1, -0.6), planet], [T('dock', 1), at('dock', 0.06, 0, 0)]),
        track: keys([t + 1.6, 0], [t + 2.8, 0.5], [t + 4.4, 0.5], [t + 6, 0.3]), group: ['launch', 'drift'],
        inside: keys([t + 1.7, 0], [t + 2.6, 1]), fov: keys([t, 46], [t + 2, 52], [t + 5, 46]), smooth: 0.35,
      };
    })(),

    // ---- zone 3, space
    // the satellites from the front; the camera backs away before the marbles until the black hole opens in front of it
    {
      id: 'dock', from: T('dock', 1, 0.7), inside: 1,
      cam: keys([T('undock', 1), at('dock', 1.0, -0.1, 0.5)], [T('hole', 1, 0.8), [F.center[0] - 0.62, F.center[1] + 0.7, F.center[2] + 0.42]]),
      look: keys([T('undock', 1), at('dock', 0.22, 0, 0)], [T('hole', 1, 0.8), [F.center[0] + 0.14, F.center[1] - 0.02, F.center[2] - 0.03]]),
      track: keys([T('undock', 1), 0.4], [T('hole', 1), 0.1]), group: ['drift', 'hole'], fov: 46, fit: 54, smooth: 0.8,
    },
    // under the hole: they drop out of it and roll on to the light at the far end
    { id: 'below', from: T('catch', 2, -1.2), inside: 1, cam: keys([T('catch', 2), at('catch', 0.62, 0.8, 0.5)], [T('exit', 2), at('catch', 0.78, 0.78, 0.5)]), look: keys([T('catch', 2, -0.3), at('catch', 0.16, 0.02, 0.06)], [T('catch', 3, 0.2), at('return', 0.1, 0, 0.03)], [T('exit', 2, 0.1), at('exit', 0.56, 0, 0)]), fov: 50, smooth: 0.8 },

    // ---- out on the other side: from the room, the marbles come at us
    { id: 'exit', from: T('exit', 2, 0.3), cam: keys([T('last', 1, 0.3), at('last', 0.72, 0.08, 0.12)], [T('finish', 1), at('last', 0.84, 0.06, 0.13)]), look: at('last', 0.02, 0, 0.04), track: 0.4, group: ['exit', 'last'], fov: 44, fit: 54 },
    // beyond the podium: through the arch towards us, then the queue; a marble left far behind gets a shot of its own
    { id: 'finish', from: T('finish', 1, -0.2), cam: keys([T('podium', 1, -0.3), at('podium', 0.62, -0.03, 0.42)], [T('podium', 2, 0.5), at('podium', 0.56, 0, 0.44)]), look: keys([T('podium', 1, -0.3), at('finish', 0.14, 0, 0)], [T('podium', 2, 0.5), at('lane', 0.1, 0, 0)]), fov: 38, smooth: 0.6 },
    { id: 'podium', from: T('podium', 2, 0.3), cam: keys([T('podium', 2), at('podium', 0.5, -0.12, 0.2)], [T('podium', 5, 0.3), at('podium', 0.48, -0.08, 0.175)]), look: at('podium', 0.16, 0, 0.012), fov: 35 },
    ...(T('last', 6) > T('podium', 5, -0.4) ? [{ id: 'last', from: T('last', 6, -0.25), cam: keys([T('last', 6), at('last', 0.5, 0.02, 0.1)], [T('finish', 6), at('last', 0.83, 0.03, 0.115)]), look: at('last', 0.3, 0, 0.01), track: 0.8, group: ['exit', 'finish'], fov: 46 }] : []),
    { id: 'end', from: Math.max(T('finish', 6, -0.35), T('podium', 5, 0.4)), cam: keys([T('podium', 6, 0.5), at('podium', 0.55, -0.06, 0.3)], [T('podium', 6, 4), at('podium', 0.85, 0.02, 0.52)]), look: keys([T('podium', 6, 0.5), at('podium', 0.1, 0, 0.01)], [T('podium', 6, 4), at('podium', 0.0, 0, 0.01)]), fov: 38, smooth: 0.6 },
  ];
  return shots;
}
