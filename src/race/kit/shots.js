// Helpers for the cut lists of the short films (fields of a shot: autocam.js).
export const keys = (...K) => ({ keys: K });
export const off = (p, x, y, z) => [p[0] + x, p[1] + y, p[2] + z];
export const shotKit = ({ course, passes }) => ({
  /** when the k-th marble came to this piece */
  T: (tag, k = 1, dt = 0) => passes[tag][Math.min(k, passes[tag].length) - 1] + dt,
  /** place relative to a piece: along, to the right, up */
  at: (tag, along = 0, side = 0, up = 0) => {
    const q = course.runs.flatMap((r) => r.run).find((s) => s.tag === tag);
    const l = Math.hypot(q.f[0], q.f[2]) || 1;
    const f = [q.f[0] / l, q.f[2] / l];
    return [q.c[0] + f[0] * along - f[1] * side, q.c[1] + up, q.c[2] + f[1] * along + f[0] * side];
  },
});
/** the last two shots are the same in every film: the podium, then the whole set from further away */
export const ending = ({ T, at }, home) => [
  { id: 'podium', from: T('podium', 2, 0.25), cam: keys([T('podium', 2), at('podium', 0.5, 0.12, 0.26)], [home + 1.4, at('podium', 0.46, 0.05, 0.22)]), look: at('podium', 0.1, 0, 0.015), fov: 36 },
  { id: 'end', from: home + 1.7, cam: keys([home + 1.7, at('podium', 0.7, -0.16, 0.42)], [home + 4.5, at('podium', 1.05, -0.6, 0.85)]), look: keys([home + 1.7, at('podium', 0, 0, 0.06)], [home + 4.5, at('podium', -0.6, 0.3, 0.12)]), fov: 50, smooth: 0.6 },
];
