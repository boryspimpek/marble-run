// The winter course: the slope (zones/mountain.js) → the village (zones/village.js) → the rink (zones/rink.js) → the
// finish on the rug by the Christmas tree. Pure data like src/race/course.js (same fields), shared by the physics and
// the picture.
import { buildRun, runPoint, onRun, tagRange, BALL_R } from '../geometry.js';
import { START } from '../zones/race.js';
import { MARBLES } from '../course.js';
import { mountainZone } from './zones/mountain.js';
import { villageZone } from './zones/village.js';
import { rinkZone } from './zones/rink.js';

export const START_Y = 0.95; // the finish ends up a little above the floor
export const YAW0 = 0;

export function buildWinterCourse({ seed = 0, zone = null } = {}) {
  const mountain = mountainZone([0, START_Y, 0], YAW0);
  const village = villageZone(mountain.end.c, mountain.end.yaw);
  const rink = rinkZone(village.end.c, village.end.yaw);
  const zones = [mountain, village, rink];
  const last = zones.at(-1).end;

  // the finish straight on the rug
  const E = buildRun(last.c, last.yaw, [
    { len: 0.5, slope: 1, w: 0.1, h: 0.024, tag: 'last' },
    { len: 0.32, slope: 1, w: 0.1, h: 0.024, tag: 'finish' },
    { len: 0.3, slope: 1, w1: 0.027, tag: 'lane' }, // one behind the other: they line up in the order they came in
    { len: 0.24, slope: 1, w: 0.027, h: 0.014, tag: 'podium' },
  ], { rf: 0.005 });
  const finishS = tagRange(E, 'finish')[0] + 0.2;
  const endW = E.at(-1).w;
  const all = (k) => zones.flatMap((z) => z[k] ?? []);
  const fixed = [
    ...all('fixed'),
    { look: 'wall', mat: 'snowman', ...onRun(E, E.at(-1).s - 0.004, 0, 0.006), size: [0.008, 0.018, endW + 0.02], shapes: [{ t: 'box', half: [0.004, 0.009, endW / 2 + 0.01] }] },
  ];
  const runs = [...all('runs'), { id: 'E', run: E, look: 'snowRun', mat: 'wood', pillar: 'cane' }];

  // marbles in a loose row behind the gate
  const jit = (i, k) => Math.sin((i + 1) * 12.9898 + (seed + 1) * 78.233 * (k + 1)) * 0.0016;
  const row = mountain.startRow;
  const balls = MARBLES.map((m, i) => ({
    ...m,
    pos: runPoint(row.run, row.s - ((i * 7) % 3) * 0.004 + jit(i, 1), (i - (MARBLES.length - 1) / 2) * 0.029 + jit(i, 0), BALL_R + 0.0005),
  }));
  const first = zones.find((z) => z.id === zone)?.runs[0].run;
  if (first) balls.forEach((b, i) => (b.pos = runPoint(first, 0.04 + i * 0.03 + jit(i, 1), jit(i, 0) * 8, BALL_R + 0.0005)));

  return {
    id: 'winter',
    zones: { mountain, village, rink },
    runs,
    fixed,
    movers: all('movers'),
    props: all('props'),
    chains: [],
    sounds: (T) => zones.flatMap((z) => z.sounds(T)),
    grounds: all('grounds'),
    balls,
    finish: { run: E, s: finishS },
    floorY: 0,
    start: START,
  };
}
