// The whole course: zones put one after another (each starts where the last one ends), the marbles, the finish.
// Pure data, shared by the physics (tools/sim.mjs) and the picture (scene.js, view/*). See zones/race.js for items.
import { buildRun, runPoint, onRun, sampleAt, tagRange, BALL_R } from './geometry.js';
import { raceZone } from './zones/race.js';
import { forestZone } from './zones/forest.js';
import { spaceZone } from './zones/space.js';
import { START } from './zones/race.js';
import { COURSE } from './pick.js';
import { buildWinterCourse } from './winter/course.js';

export const MARBLES = [
  { name: 'red', color: '#e8322e' },
  { name: 'orange', color: '#ff8a1c' },
  { name: 'yellow', color: '#f7d21e' },
  { name: 'green', color: '#2fae4a' },
  { name: 'blue', color: '#1f7ee8' },
  { name: 'purple', color: '#9a3bd0' },
];

const START_Y = 1.064; // the finish ends up just above the floor

/**
 * seed – tiny differences of the starting positions (another race with the same course);
 * zone – start at the beginning of this zone instead, one behind the other (for tuning)
 */
export function buildCourse(o = {}) {
  return COURSE === 'winter' ? buildWinterCourse(o) : buildToyCourse(o);
}

function buildToyCourse({ seed = 0, zone = null } = {}) {
  const race = raceZone([0, START_Y, 0], 0);
  const forest = forestZone(race.end.c, race.end.yaw);
  const space = spaceZone([forest.end.c[0], forest.end.c[1] - 0.05, forest.end.c[2]], forest.end.yaw); // a little step down out of the log
  const zones = [race, forest, space];
  const last = zones.at(-1).end;

  // the finish straight: out from under the blanket, on the floor of the room
  const E = buildRun(last.c, last.yaw, [
    { len: 0.7, slope: 1, w: 0.1, h: 0.024, tag: 'last' },
    { len: 0.32, slope: 1, w: 0.1, h: 0.024, tag: 'finish' },
    { len: 0.3, slope: 1, w1: 0.027, tag: 'lane' }, // one behind the other: they line up in the order they came in
    { len: 0.24, slope: 1, w: 0.027, h: 0.014, tag: 'podium' },
  ], { rf: 0.005 });
  const finishS = tagRange(E, 'finish')[0] + 0.2;
  const endW = E.at(-1).w;
  const all = (k) => zones.flatMap((z) => z[k] ?? []);
  const fixed = [
    ...all('fixed'),
    // low: the camera looks at the winner over it
    { look: 'wall', mat: 'swing', ...onRun(E, E.at(-1).s - 0.004, 0, 0.006), size: [0.008, 0.018, endW + 0.02], shapes: [{ t: 'box', half: [0.004, 0.009, endW / 2 + 0.01] }] },
  ];
  const runs = [...all('runs'), { id: 'E', run: E, look: 'road', mat: 'asphalt', pillar: 'bricks' }];

  // marbles in a loose row behind the gate
  const jit = (i, k) => Math.sin((i + 1) * 12.9898 + (seed + 1) * 78.233 * (k + 1)) * 0.0016;
  const balls = MARBLES.map((m, i) => ({
    ...m,
    pos: runPoint(race.startRow.run, race.startRow.s - ((i * 7) % 3) * 0.004 + jit(i, 1), (i - (MARBLES.length - 1) / 2) * 0.029 + jit(i, 0), BALL_R + 0.0005),
  }));

  const first = zones.find((z) => z.id === zone)?.runs[0].run;
  if (first) balls.forEach((b, i) => (b.pos = runPoint(first, 0.04 + i * 0.03 + jit(i, 1), jit(i, 0) * 8, BALL_R + 0.0005)));

  const low = (z) => Math.min(...z.runs.map((r) => Math.min(...r.run.map((q) => q.c[1]))));
  return {
    zones: { race, forest, space },
    runs,
    fixed,
    movers: all('movers'),
    props: all('props'),
    chains: all('chains'),
    sounds: (T) => zones.flatMap((z) => z.sounds(T)),
    // solid tops of the furniture and terraces, highest first
    grounds: [{ look: 'desk', y: low(race) - 0.035, x: [-0.55, 3.35], z: [-1.0, 3.4] }, ...all('grounds')],
    balls,
    finish: { run: E, s: finishS },
    floorY: 0,
    start: START,
  };
}
