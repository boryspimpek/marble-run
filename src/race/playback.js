// Marble Run – playback of the baked physics (data/<film>.json from tools/bake.mjs): marble i at time t,
// interpolated between the recorded frames (120 fps; positions lerped, rotations slerped). Before 0 – the first
// frame, after the end – the last one.
import { FILM } from './film.js';

// one import per film, so that only its own recording is loaded
const { default: SIM } = await { pirates: () => import('./data/pirates.js'), dino: () => import('./data/dino.js'), kitchen: () => import('./data/kitchen.js'), fair: () => import('./data/fair.js'), cars: () => import('./data/cars.js'), sand: () => import('./data/sand.js'), xmas: () => import('./data/xmas.js'), candy: () => import('./data/candy.js'), night: () => import('./data/night.js'), race: () => import('./data/race.js') }[FILM]();

const bytes = (b64) => {
  const s = atob(b64);
  const out = new Uint8Array(s.length);
  for (let i = 0; i < s.length; i++) out[i] = s.charCodeAt(i);
  return new Int16Array(out.buffer);
};
const POS = bytes(SIM.pos);
const ROT = bytes(SIM.rot);
const PROP = bytes(SIM.propData);
export const N = SIM.balls;
export const FPS = SIM.fps;
export const FRAMES = SIM.frames;
export const DURATION = SIM.duration;
export const FINISH = SIM.finish; // [{ ball, t }] in finishing order
export { SIM };
/** damped wobble (−1…1) of a thing that was hit, at time t */
export function wobble(id, t, { f = 7, tau = 0.22 } = {}) {
  let w = 0;
  for (const [t0, v] of SIM.hits?.[id] ?? []) if (t > t0 && t < t0 + tau * 6) w += Math.min(1, v) * Math.exp(-(t - t0) / tau) * Math.sin((t - t0) * f * 2 * Math.PI);
  return Math.max(-1, Math.min(1, w));
}

/** recorded position of marble i in frame f → out [x,y,z] */
export function framePos(i, f, out) {
  const k = (Math.max(0, Math.min(FRAMES - 1, f)) * N + i) * 3;
  out[0] = POS[k] / SIM.posScale;
  out[1] = POS[k + 1] / SIM.posScale;
  out[2] = POS[k + 2] / SIM.posScale;
  return out;
}

const PROP_INDEX = new Map(SIM.props.map((p) => [p.id, p]));
/** recorded props (cones, booms) by id: sets position and quaternion at time t */
export function createPropPlayback(THREE) {
  const qb = new THREE.Quaternion();
  return (id, t, position, quaternion) => {
    const p = PROP_INDEX.get(id);
    if (!p) return false;
    const x = Math.max(0, Math.min(p.n - 1, t * SIM.propFps - p.f0));
    const f = Math.floor(x);
    const u = x - f;
    const a = (p.at + f) * 7;
    const b = (p.at + Math.min(p.n - 1, f + 1)) * 7;
    const v = (k) => (PROP[a + k] + (PROP[b + k] - PROP[a + k]) * u) / SIM.posScale;
    position.set(v(0), v(1), v(2));
    quaternion.set(PROP[a + 3], PROP[a + 4], PROP[a + 5], PROP[a + 6]).normalize();
    qb.set(PROP[b + 3], PROP[b + 4], PROP[b + 5], PROP[b + 6]).normalize();
    quaternion.slerp(qb, u);
    return true;
  };
}

export function createPlayback(THREE) {
  const qa = new THREE.Quaternion();
  const qb = new THREE.Quaternion();
  const a = [0, 0, 0];
  const b = [0, 0, 0];
  const quat = (i, f, q) => {
    const k = (Math.max(0, Math.min(FRAMES - 1, f)) * N + i) * 4;
    return q.set(ROT[k] / 32767, ROT[k + 1] / 32767, ROT[k + 2] / 32767, ROT[k + 3] / 32767).normalize();
  };
  return {
    /** marble i at time t → sets position (Vector3) and quaternion */
    at(i, t, position, quaternion) {
      const x = Math.max(0, Math.min(FRAMES - 1, t * FPS));
      const f = Math.floor(x);
      const u = x - f;
      framePos(i, f, a);
      framePos(i, f + 1, b);
      position.set(a[0] + (b[0] - a[0]) * u, a[1] + (b[1] - a[1]) * u, a[2] + (b[2] - a[2]) * u);
      if (quaternion) quaternion.slerpQuaternions(quat(i, f, qa), quat(i, f + 1, qb), u);
    },
  };
}
