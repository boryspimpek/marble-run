// Marble Run – re-runs the race in the page (⚙ Track): the same physics and sound as `npm run bake`, off the
// main thread. In: { track } (TRACK overrides). Out: { progress } …, then { rec, sound, log } or { error }.
import R from '@dimforge/rapier3d-compat';
import { buildCourse } from './track.js';
import { simulate, synthSound } from './sim.js';

onmessage = async ({ data: { track } }) => {
  try {
    await R.init();
    const log = [];
    const sim = simulate(R, buildCourse(track), {
      log: (l) => log.push(l),
      onProgress: (t, doneAt) => postMessage({ progress: { t, doneAt } }),
    });
    postMessage({ progress: { sound: true } });
    const sound = synthSound(sim);
    const { rec } = sim;
    postMessage({ rec, sound, log, order: sim.order }, [rec.pos.buffer, rec.rot.buffer, sound.L.buffer, sound.R.buffer]);
  } catch (e) {
    postMessage({ error: String(e?.stack ?? e) });
  }
};
