// Marble Run – the camera crew. The film is a list of shots (shots.js) with hard cuts between them; this file turns the
// list into a camera for every moment t. Every shot is computed for itself, so the cut is sharp and the movement within
// a shot is smooth. A pure function of t. A shot:
//   { id, from [s], cam: point | keys, look: point | keys,         camera and aim in the world
//     track: 0…1, group: [tag, tag], hold,                         how much the aim follows the marbles between these two
//                                                                  pieces; hold = weight of `look` among them
//     fov, fit,                                                    lens [°]; fit = may widen to this to keep the group in frame
//     inside: 0…1, smooth [s] }                                    1 = in the space under the blanket (view/space.js)
// keys([t, v], [t, v], …) = a value changing in time (numbers or points).
import { N, FPS, FRAMES, SIM, DURATION, framePos } from './playback.js';
import { buildCourse } from './course.js';
import { createProgress } from './progress.js';
import { buildShots } from './shots.js';
import { nightShots } from './night/shots.js';
import { candyShots } from './candy/shots.js';
import { xmasShots } from './xmas/shots.js';
import { sandShots } from './sand/shots.js';
import { carsShots } from './cars/shots.js';
import { piratesShots } from './pirates/shots.js';
import { dinoShots } from './dino/shots.js';
import { kitchenShots } from './kitchen/shots.js';
import { fairShots } from './fair/shots.js';
import { FILM } from './film.js';

const RATE = 30; // camera samples per second
const PAD = 60; // samples before and after a shot, so that its ends are as smooth as its middle
const ASPECT = 9 / 16;

/** track – the camera set by hand (camtrack.js): where it has something to say, it goes first */
export function createAutoCam(THREE, P, track = null) {
  const course = buildCourse();
  const prog = createProgress(course);
  const n = Math.ceil((FRAMES / FPS) * RATE) + 1;

  // position and progress of every marble per sample
  const raw = [];
  {
    const hints = new Array(N).fill(null);
    const p = [0, 0, 0];
    for (let k = 0; k < n; k++)
      raw.push(
        hints.map((h, i) => {
          framePos(i, Math.round((k / RATE) * FPS), p);
          const r = prog.at(p, h);
          hints[i] = r.index;
          return { p: [...p], s: r.dist > 0.25 ? -1e9 : r.s };
        }),
      );
  }

  const shots = { pirates: piratesShots, dino: dinoShots, kitchen: kitchenShots, fair: fairShots, cars: carsShots, sand: sandShots, xmas: xmasShots, night: nightShots, candy: candyShots, race: buildShots }[FILM]({ course, passes: SIM.passes });
  shots.forEach((s, i) => (s.to = shots[i + 1]?.from ?? DURATION));
  const sOf = {}; // tag → progress where it begins and ends
  course.runs.forEach(({ run }, r) => run.forEach((q) => q.tag && (sOf[q.tag] = [sOf[q.tag]?.[0] ?? prog.of(r, q.s), prog.of(r, q.s)])));

  const val = (v, t) => {
    if (!Array.isArray(v?.keys)) return v;
    const K = v.keys;
    if (t <= K[0][0]) return K[0][1];
    for (let i = 1; i < K.length; i++) {
      if (t > K[i][0]) continue;
      const u = (t - K[i - 1][0]) / (K[i][0] - K[i - 1][0]);
      const [a, b] = [K[i - 1][1], K[i][1]];
      return Array.isArray(a) ? a.map((x, j) => x + (b[j] - x) * u) : a + (b - a) * u;
    }
    return K.at(-1)[1];
  };
  const ramp = (u) => ((u = Math.min(1, Math.max(0, u))), u * u * (3 - 2 * u));

  for (const shot of shots) {
    const k0 = Math.floor(shot.from * RATE) - PAD;
    const m = Math.ceil(shot.to * RATE) + PAD - k0 + 1;
    const A = () => new Float32Array(m);
    const [cx, cy, cz, lx, ly, lz, fov, ins] = Array.from({ length: 8 }, A);
    const [g0, g1] = shot.group ? [sOf[shot.group[0]][0], sOf[shot.group[1]][1]] : [-1, 1e9];
    const at = (j) => Math.max(0, Math.min(n - 1, k0 + j));
    /** weight of a marble: 1 in the pieces the shot is about, fading over 15 cm at both ends */
    const weight = (b) => ramp((b.s - g0) / 0.15) * ramp((g1 - b.s) / 0.15);
    for (let j = 0; j < m; j++) {
      const t = (k0 + j) / RATE;
      [cx[j], cy[j], cz[j]] = val(shot.cam, t);
      const follow = val(shot.track ?? 0, t);
      const aim = [0, 0, 0];
      const still = shot.look ? val(shot.look, t) : null;
      let ws = still ? (shot.hold ?? 0.5) : 0;
      if (still) still.forEach((v, a) => (aim[a] += v * ws));
      if (follow)
        for (const b of raw[at(j)]) {
          const w = Math.max(still ? 0 : 1e-4, weight(b));
          b.p.forEach((v, a) => (aim[a] += v * w));
          ws += w;
        }
      [lx[j], ly[j], lz[j]] = aim.map((v, a) => (still ? still[a] + (v / ws - still[a]) * follow : v / ws));
      fov[j] = val(shot.fov ?? 40, t);
      ins[j] = val(shot.inside ?? 0, t);
    }
    const sg = shot.smooth ?? 0.45;
    const c = (shot.data = { k0, x: smooth(cx, sg), y: smooth(cy, sg), z: smooth(cz, sg), lx: smooth(lx, sg), ly: smooth(ly, sg), lz: smooth(lz, sg), fov: smooth(fov, sg), ins });
    shot.seen = (j) => raw[at(j)].filter((b) => weight(b) > 0.3).map((b) => b.p);
    if (shot.fit) {
      const need = A();
      for (let j = 0; j < m; j++) {
        const f = unit([c.lx[j] - c.x[j], c.ly[j] - c.y[j], c.lz[j] - c.z[j]]);
        const r = unit([-f[2], 0, f[0]]);
        const u = [r[1] * f[2] - r[2] * f[1], r[2] * f[0] - r[0] * f[2], r[0] * f[1] - r[1] * f[0]];
        for (const p of shot.seen(j)) {
          const d = [p[0] - c.x[j], p[1] - c.y[j], p[2] - c.z[j]];
          const z = dot(d, f);
          if (z > 0.05) need[j] = Math.max(need[j], Math.abs(dot(d, r)) / z / 0.82 / ASPECT, Math.abs(dot(d, u)) / z / 0.82);
        }
      }
      const wide = fov.map((v, j) => {
        let w = 0;
        for (let i = Math.max(0, j - 15); i <= Math.min(m - 1, j + 15); i++) w = Math.max(w, need[i]);
        return Math.max(v, Math.min(shot.fit, (Math.atan(w) * 360) / Math.PI));
      });
      c.fov = smooth(wide, 0.5);
    }
  }

  function smooth(a, sigma) {
    const r = Math.ceil(sigma * 3 * RATE);
    const w = Array.from({ length: 2 * r + 1 }, (_, i) => Math.exp(-0.5 * ((i - r) / (sigma * RATE)) ** 2));
    const out = new Float32Array(a.length);
    for (let k = 0; k < a.length; k++) {
      let s = 0;
      let ws = 0;
      for (let j = -r; j <= r; j++) {
        s += a[Math.min(a.length - 1, Math.max(0, k + j))] * w[j + r];
        ws += w[j + r];
      }
      out[k] = s / ws;
    }
    return out;
  }
  function dot(a, b) {
    return a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
  }
  function unit(a) {
    const l = Math.hypot(...a) || 1;
    return a.map((v) => v / l);
  }

  // ---- would a standing thing (x, z, radius r, top y1) ever hide the marbles or stand in front of the lens? – where to put toys
  const rays = []; // [camera, point it looks at]
  for (const s of shots) {
    const c = s.data;
    for (let j = PAD; j < c.x.length - PAD; j += 6) {
      if (c.ins[j] > 0.5) continue;
      const cam = [c.x[j], c.y[j], c.z[j]];
      rays.push([cam, [c.lx[j], c.ly[j], c.lz[j]]]);
      const f = unit([c.lx[j] - cam[0], c.ly[j] - cam[1], c.lz[j] - cam[2]]);
      const cone = Math.cos((Math.hypot(1, ASPECT) * Math.max(c.fov[j], 30) * Math.PI) / 360);
      for (const p of s.seen(j)) if (dot(unit(p.map((v, a) => v - cam[a])), f) > cone) rays.push([cam, p]);
    }
  }
  const hides = (x, z, r, y1) =>
    rays.some(([a, b]) => {
      const dx = b[0] - a[0];
      const dz = b[2] - a[2];
      const u = Math.max(0, Math.min(1, ((x - a[0]) * dx + (z - a[2]) * dz) / (dx * dx + dz * dz || 1)));
      return Math.hypot(a[0] + dx * u - x, a[2] + dz * u - z) < r + 0.02 + 0.12 * (1 - u) ** 4 && a[1] + (b[1] - a[1]) * u < y1 + 0.012;
    });

  const pos = new THREE.Vector3();
  const look = new THREE.Vector3();
  return {
    hides,
    /** [{ id, from, to }] */
    shots,
    /** camera position, target, lens and place for time t */
    at(t) {
      const own = track?.at(t);
      if (own) return { pos: pos.set(...own.pos), look: look.set(...own.look), fov: own.fov, inside: null, shot: -1 };
      let i = shots.length - 1;
      while (i > 0 && shots[i].from > t + 1e-6) i--;
      const c = shots[i].data;
      const x = t * RATE - c.k0;
      const i0 = Math.max(0, Math.min(c.x.length - 2, Math.floor(x)));
      const u = Math.min(1, x - i0);
      const v = (a) => a[i0] + (a[i0 + 1] - a[i0]) * u;
      pos.set(v(c.x), v(c.y), v(c.z));
      look.set(v(c.lx), v(c.ly), v(c.lz));
      return { pos, look, fov: (Math.atan(Math.tan((v(c.fov) * Math.PI) / 360) / P.zoom) * 360) / Math.PI, inside: v(c.ins), shot: i };
    },
  };
}
