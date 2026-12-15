// Film time ↔ race time. The race itself is never changed; the film could play a moment of it slower. Shared by the page
// and by the sound (tools/audio.mjs), so picture and sound stay together.

/** slow motions: [{ at, before, after, easeIn, easeOut, rate }] in race time [s], rate = speed while it lasts.
 *  None, on purpose: only the marble in front is in the picture then, so it seems to brake while the others rush on.
 *  The marbles are slowed by the shape of the track only. */
export const slowMotions = () => [];

export function createTimeline(duration, slows = []) {
  const smooth = (u) => ((u = Math.min(1, Math.max(0, u))), u * u * (3 - 2 * u));
  /** speed of the film at race time r */
  const rate = (r) => slows.reduce((m, s) => Math.min(m, 1 - (1 - s.rate) * smooth((r - (s.at - s.before - s.easeIn)) / s.easeIn) * smooth((s.at + s.after + s.easeOut - r) / s.easeOut)), 1);
  const STEP = 1 / 480;
  const n = Math.ceil(duration / STEP);
  const film = new Float64Array(n + 1);
  for (let i = 1; i <= n; i++) film[i] = film[i - 1] + STEP / rate((i - 0.5) * STEP);
  const toFilm = (r) => {
    const x = Math.min(n, Math.max(0, r / STEP));
    const i = Math.min(n - 1, Math.floor(x));
    return film[i] + (film[i + 1] - film[i]) * (x - i);
  };
  const toRace = (f) => {
    if (f <= 0) return 0;
    if (f >= film[n]) return duration;
    let a = 0;
    let b = n;
    while (b - a > 1) {
      const m = (a + b) >> 1;
      if (film[m] <= f) a = m;
      else b = m;
    }
    return (a + (f - film[a]) / (film[b] - film[a])) * STEP;
  };
  return { duration: film[n], rate, toFilm, toRace };
}
