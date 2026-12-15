// How far along the course is a point? Nearest centreline sample, searched near the last known progress first, because
// the track passes over and beside itself. Shared by the camera and the bake report.
export function createProgress(course) {
  const C = []; // [x, y, z, progress, run index, s]
  let base = 0;
  const bases = [];
  course.runs.forEach(({ run }, r) => {
    bases.push(base);
    for (let i = 0; i < run.length; i += 2) C.push([...run[i].c, base + run[i].s, r, run[i].s]);
    const next = course.runs[r + 1]?.run[0].c;
    const e = run.at(-1).c;
    base += run.at(-1).s + (next ? Math.hypot(next[0] - e[0], next[1] - e[1], next[2] - e[2]) : 0);
  });
  const step = 0.008;
  const search = (p, a, b) => {
    let best = Infinity;
    let k = a;
    for (let i = a; i < b; i++) {
      const c = C[i];
      const d = (c[0] - p[0]) ** 2 + (c[1] - p[1]) ** 2 + (c[2] - p[2]) ** 2;
      if (d < best) {
        best = d;
        k = i;
      }
    }
    return [k, Math.sqrt(best)];
  };
  return {
    total: base,
    bases,
    /** progress [m] of point p; hint – index returned for the same marble a moment ago */
    at(p, hint = null) {
      let r = null;
      if (hint != null) r = search(p, Math.max(0, hint - Math.round(0.25 / step)), Math.min(C.length, hint + Math.round(0.45 / step)));
      if (!r || r[1] > 0.12) r = search(p, 0, C.length);
      const c = C[r[0]];
      return { s: c[3], run: c[4], rs: c[5], index: r[0], dist: r[1] };
    },
    /** progress of arclength s on run r */
    of: (r, s) => bases[r] + s,
  };
}
