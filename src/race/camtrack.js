// The camera set by hand in the page (src/editor.js), saved in public/<film>.camera.json. A list of keys in time:
//   { t [s, race time], pos, look, fov, next }   next = what happens until the next key:
//     'glide' – the camera travels to the next key (smoothly through keys in a row, at rest at both ends)
//     'cut'   – it stays, the next key comes with a hard cut
//     'film'  – the automatic shots of the film (race/shots.js, night/shots.js) come back
// Before the first key the automatic shots play. Pure function of t, shared by page, render and sound.
const CH = 7;
const unpack = (a) => {
  const d = Math.exp(a[5]);
  const look = [a[0], a[1], a[2]];
  return { look, pos: [look[0] + d * Math.cos(a[4]) * Math.cos(a[3]), look[1] + d * Math.sin(a[4]), look[2] + d * Math.cos(a[4]) * Math.sin(a[3])], fov: a[6] };
};
// aim, direction and distance are interpolated, not the position: the camera goes round things instead of through them
const pack = (k, before) => {
  const v = k.pos.map((x, i) => x - k.look[i]);
  const d = Math.max(1e-3, Math.hypot(...v));
  let yaw = Math.atan2(v[2], v[0]);
  if (before != null) yaw += 2 * Math.PI * Math.round((before - yaw) / (2 * Math.PI)); // the shorter way round
  return [...k.look, yaw, Math.asin(Math.max(-1, Math.min(1, v[1] / d))), Math.log(d), k.fov];
};

export const NEXT = ['glide', 'cut', 'film'];
/** only sound keys, in order of time */
export function cleanKeys(list) {
  const p3 = (p) => Array.isArray(p) && p.length === 3 && p.every(Number.isFinite);
  return (Array.isArray(list) ? list : [])
    .filter((k) => Number.isFinite(k?.t) && p3(k.pos) && p3(k.look) && Number.isFinite(k.fov))
    .map(({ t, pos, look, fov, next }) => ({ t, pos: [...pos], look: [...look], fov, next: NEXT.includes(next) ? next : 'glide' }))
    .sort((a, b) => a.t - b.t);
}

export function createCamTrack(list = []) {
  let keys = [];
  let vals = [];
  let tans = [];
  const set = (l) => {
    keys = cleanKeys(l);
    vals = [];
    keys.forEach((k, i) => vals.push(pack(k, i ? vals[i - 1][3] : null)));
    // tangents that never overshoot (Fritsch–Carlson); 0 where a movement begins or ends
    tans = keys.map((k, i) => {
      if (!i || i === keys.length - 1 || keys[i - 1].next !== 'glide' || k.next !== 'glide') return new Array(CH).fill(0);
      const h0 = Math.max(1e-3, k.t - keys[i - 1].t);
      const h1 = Math.max(1e-3, keys[i + 1].t - k.t);
      return vals[i].map((v, c) => {
        const d0 = (v - vals[i - 1][c]) / h0;
        const d1 = (vals[i + 1][c] - v) / h1;
        return d0 * d1 <= 0 ? 0 : (3 * (h0 + h1)) / ((2 * h1 + h0) / d0 + (h1 + 2 * h0) / d1);
      });
    });
  };
  set(list);
  /** index of the key that rules at time t (−1 = before the first) */
  const index = (t) => keys.findLastIndex((k) => k.t <= t + 1e-6);
  return {
    set,
    get keys() {
      return keys;
    },
    index,
    /** { pos, look, fov } or null = the automatic film */
    at(t) {
      const i = index(t);
      if (i < 0 || keys[i].next === 'film') return null;
      const b = keys[i + 1];
      if (!b || keys[i].next === 'cut') return unpack(vals[i]);
      const h = Math.max(1e-3, b.t - keys[i].t);
      const u = Math.min(1, Math.max(0, (t - keys[i].t) / h));
      const [u2, u3] = [u * u, u * u * u];
      return unpack(vals[i].map((v, c) => v * (2 * u3 - 3 * u2 + 1) + vals[i + 1][c] * (3 * u2 - 2 * u3) + h * (tans[i][c] * (u3 - 2 * u2 + u) + tans[i + 1][c] * (u3 - u2))));
    },
  };
}
