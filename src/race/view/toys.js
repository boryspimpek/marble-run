// Small toys built from primitives into a ToyBuilder (one merged mesh per builder). Units: metres.
import { PAL, BRICKS, rbox } from '../toon.js';

const cache = new Map();
const once = (k, f) => (cache.has(k) ? cache.get(k) : (cache.set(k, f()), cache.get(k)));
export const cyl = (T, r0, r1, h, n = 24) => once(`c${[r0, r1, h, n]}`, () => new T.CylinderGeometry(r0, r1, h, n));
export const ball = (T, r, n = 20) => once(`s${[r, n]}`, () => new T.SphereGeometry(r, n, Math.round(n * 0.7)));

/** traffic cone: square foot, orange body, two white bands; height h */
export function cone(b, pos, h = 0.035, rot = null) {
  const T = b.T;
  b.at(pos, rot, h / 0.035, () => {
    b.add(rbox(0.024, 0.003, 0.024, 0.001), PAL.orange, [0, 0.0015, 0]);
    const r = (y) => 0.0088 - (y / 0.035) * 0.0066;
    const bands = [[0.003, 0.011, PAL.orange], [0.011, 0.0165, PAL.white], [0.0165, 0.0225, PAL.orange], [0.0225, 0.0275, PAL.white], [0.0275, 0.035, PAL.orange]];
    for (const [y0, y1, c] of bands) b.add(cyl(T, r(y1), r(y0), y1 - y0), c, [0, (y0 + y1) / 2, 0]);
  });
}

/** pillar of toy bricks from yBottom to yTop, every brick another colour and a little turned */
export function brickPillar(b, [x, yTop, z], yBottom, size = 0.034, seed = 0) {
  const n = Math.max(1, Math.round((yTop - yBottom) / (size * 0.8)));
  const h = (yTop - yBottom) / n;
  for (let i = 0; i < n; i++) {
    const k = Math.abs(Math.sin((seed + 1) * 12.9 + i * 78.2)) * 43758.5;
    const c = BRICKS[Math.floor(k) % BRICKS.length];
    b.add(rbox(size, h * 0.985, size, size * 0.09), c, [x, yBottom + h * (i + 0.5), z], [0, ((k % 1) - 0.5) * 0.22 + seed, 0]);
  }
}

/** toy tree: wooden trunk and 2–3 stacked cones or a ball crown */
export function tree(b, pos, s = 1, kind = 0) {
  const T = b.T;
  b.at(pos, [0, pos[0] * 37, 0], s, () => {
    b.add(cyl(T, 0.006, 0.008, 0.03, 12), PAL.woodDark, [0, 0.015, 0]);
    if (kind) {
      b.add(ball(T, 0.026), PAL.leaf, [0, 0.05, 0]);
      b.add(ball(T, 0.016), PAL.leafDark, [0.016, 0.041, 0.01]);
    } else
      for (let i = 0; i < 3; i++) b.add(cyl(T, 0.004 - i * 0.0012, 0.03 - i * 0.007, 0.03, 20), i % 2 ? PAL.leaf : PAL.leafDark, [0, 0.038 + i * 0.018, 0]);
  });
}

/** wax crayon lying along x */
export function crayon(b, pos, yaw, color, s = 1) {
  const T = b.T;
  b.at(pos, [0, yaw, 0], s, () => {
    const r = [0, 0, Math.PI / 2];
    b.add(cyl(T, 0.02, 0.02, 0.2), color, [0, 0.02, 0], r);
    b.add(cyl(T, 0.0203, 0.0203, 0.02), PAL.dark, [0.075, 0.02, 0], r);
    b.add(cyl(T, 0.0203, 0.0203, 0.02), PAL.dark, [-0.075, 0.02, 0], r);
    b.add(cyl(T, 0.02, 0.007, 0.035), color, [-0.117, 0.02, 0], r);
  });
}

/** peg doll (toy spectator) standing at pos */
export function peg(b, pos, color, yaw = 0, s = 1) {
  const T = b.T;
  b.at(pos, [0, yaw, 0], s, () => {
    b.add(cyl(T, 0.0065, 0.0095, 0.024), color, [0, 0.012, 0]);
    b.add(ball(T, 0.0085), 0xffd9b0, [0, 0.0305, 0]);
    b.add(ball(T, 0.0088), [PAL.woodDark, PAL.dark, PAL.yellow, PAL.red][Math.floor(Math.abs(pos[0] * 971)) % 4], [-0.0022, 0.0335, 0], null, [0.92, 0.8, 1]);
    for (const z of [-0.003, 0.003]) b.add(ball(T, 0.0012, 8), 0x2a2238, [0.0083, 0.031, z]);
  });
}

/** closed book lying flat; origin = middle of its bottom */
export function book(b, pos, yaw, [l, h, d], color, pages = PAL.white) {
  b.at(pos, [0, yaw, 0], 1, () => {
    const c = Math.min(0.004, h * 0.16);
    b.add(rbox(l, c, d, c * 0.45), color, [0, c / 2, 0]);
    b.add(rbox(l, c, d, c * 0.45), color, [0, h - c / 2, 0]);
    b.add(rbox(c, h, d, c * 0.45), color, [-l / 2 + c / 2, h / 2, 0]);
    b.add(rbox(l - c * 2.5, h - 2 * c, d - c * 2.5, 0.001), pages, [0, h / 2, 0]);
    for (const z of [-0.36, 0.36]) b.add(rbox(c * 1.1, h * 1.005, d * 0.05, 0.0006), PAL.yellow, [-l / 2 + c * 0.48, h / 2, z * d]);
  });
}

/** toy car, heading +x */
export function car(b, pos, rot, color, s = 1) {
  const T = b.T;
  b.at(pos, rot, s, () => {
    b.add(rbox(0.056, 0.013, 0.027, 0.005), color, [0, 0.0125, 0]);
    b.add(rbox(0.028, 0.013, 0.023, 0.005), PAL.white, [-0.003, 0.0225, 0]);
    b.add(rbox(0.0285, 0.0065, 0.0235, 0.002), 0x7fd0ee, [-0.003, 0.0225, 0]);
    for (const x of [-0.017, 0.017]) for (const z of [-0.0135, 0.0135]) wheel(b, [x, 0.0065, z], 0.0065, 0.005);
    for (const z of [-0.008, 0.008]) b.add(ball(T, 0.003, 10), PAL.yellow, [0.028, 0.013, z]);
  });
}
/** wheel with a light hub, axle along z */
export function wheel(b, pos, r, w, hub = PAL.white) {
  b.add(cyl(b.T, r, r, w, 20), 0x2c2a38, pos, [Math.PI / 2, 0, 0]);
  b.add(cyl(b.T, r * 0.5, r * 0.5, w * 1.12, 14), hub, pos, [Math.PI / 2, 0, 0]);
}

/** toy bus along +x, `decks` 1 or 2 */
export function bus(b, pos, rot, color, { l = 0.15, w = 0.05, h = 0.056, decks = 1 } = {}) {
  b.at(pos, rot, 1, () => {
    const y0 = 0.008;
    b.add(rbox(l, h - y0, w, 0.0065), color, [0, y0 + (h - y0) / 2, 0]);
    for (let d = 0; d < decks; d++) {
      const y = decks === 1 ? h * 0.66 : h * (0.44 + d * 0.34);
      const wh = decks === 1 ? 0.017 : 0.0125;
      const n = 5;
      for (let i = 0; i < n; i++) b.add(rbox((l - 0.03) / n - 0.004, wh, w + 0.0012, 0.0018), 0xaee6f7, [-l / 2 + 0.012 + ((i + 0.5) * (l - 0.03)) / n, y, 0]);
      b.add(rbox(0.004, wh * 1.1, w - 0.01, 0.0015), 0xaee6f7, [l / 2 - 0.001, y, 0]);
    }
    b.add(rbox(l * 0.98, 0.003, w + 0.0014, 0.001), PAL.white, [0, h * (decks === 1 ? 0.4 : 0.6), 0]);
    b.add(rbox(l * 0.7, 0.004, w * 0.6, 0.002), PAL.white, [0, h + 0.001, 0]);
    for (const x of [-l * 0.3, l * 0.3]) for (const z of [-w / 2 + 0.002, w / 2 - 0.002]) wheel(b, [x, 0.011, z], 0.011, 0.007);
    for (const z of [-w * 0.32, w * 0.32]) b.add(ball(b.T, 0.0035, 10), PAL.yellow, [l / 2, 0.018, z]);
  });
}

/** little house: block + prism roof */
export function house(b, pos, yaw, color, roof, s = 1) {
  const T = b.T;
  b.at(pos, [0, yaw, 0], s, () => {
    b.add(rbox(0.07, 0.06, 0.06, 0.003), color, [0, 0.03, 0]);
    const g = once('roof', () => new T.CylinderGeometry(0.052, 0.052, 0.074, 3, 1).rotateX(-Math.PI / 2));
    b.add(g, roof, [0, 0.0855, 0]);
    b.add(rbox(0.002, 0.03, 0.016, 0.001), PAL.woodDark, [0.0352, 0.016, 0.012]);
    for (const [x, z] of [[0.0352, -0.013]]) b.add(rbox(0.002, 0.016, 0.016, 0.001), 0xaee6f7, [x, 0.034, z]);
    for (const x of [-0.016, 0.016]) for (const z of [-0.0302, 0.0302]) b.add(rbox(0.015, 0.016, 0.002, 0.001), 0xaee6f7, [x, 0.034, z]);
  });
}

/** tyre stack: two painted tyres */
export function tyres(b, pos, quat, i) {
  const T = b.T;
  const g = once('tyre', () => new T.TorusGeometry(0.0083, 0.0052, 10, 22));
  b.at(pos, quat, 1, () => {
    const c = i % 2 ? [0x35323f, PAL.white] : [PAL.red, 0x35323f];
    for (const k of [0, 1]) b.add(g, c[k], [0, -0.0078 + k * 0.0125, 0], [Math.PI / 2, 0, 0], [1, 1, 1.25]);
  });
}

/** toy pine: trunk and stacked cones, ~0.092·s high; kind true = round birch-like tree */
export function pine(b, pos, s = 1, round = false) {
  const T = b.T;
  const k = Math.abs(Math.sin(pos[0] * 91.7 + pos[2] * 47.3));
  b.at(pos, [0, k * 6, 0], s, () => {
    b.add(cyl(T, 0.0045, 0.006, 0.03, 12), round ? PAL.white : PAL.woodDark, [0, 0.015, 0]);
    if (round) {
      b.add(ball(T, 0.025), k > 0.5 ? 0xffb347 : PAL.leaf, [0, 0.052, 0], null, [1, 1.15, 1]);
      return;
    }
    const c = k > 0.6 ? [0x2f8f5b, 0x3fae66] : k > 0.3 ? [PAL.leafDark, PAL.leaf] : [0x3a9d7a, 0x55b98f];
    for (let i = 0; i < 4; i++) b.add(cyl(T, 0.0012, 0.026 - i * 0.0052, 0.027, 22), c[i % 2], [0, 0.032 + i * 0.0145, 0]);
  });
}

/** mushroom with a spotted cap of radius r; bumper = low and wide (the marbles bounce off the cap) */
export function mushroom(b, pos, r, tint = 0, bumper = false) {
  const T = b.T;
  const c = [PAL.red, PAL.orange, PAL.pink][tint % 3];
  b.at(pos, null, r / 0.016, () => {
    const y = bumper ? 0.0105 : 0.02;
    b.add(cyl(T, 0.0062, 0.0085, y, 16), PAL.cream, [0, y / 2, 0]);
    b.add(once('cap', () => new T.SphereGeometry(0.016, 28, 12, 0, Math.PI * 2, 0, Math.PI * 0.62)), c, [0, y, 0], null, [1, 0.92, 1]);
    b.add(cyl(T, 0.0148, 0.0132, 0.002, 26), PAL.cream, [0, y - 0.0052, 0]);
    for (let i = 0; i < 6; i++) {
      const a = (i / 5) * Math.PI * 2 + 0.4;
      const e = i === 5 ? 0 : 0.95;
      const d = [Math.cos(a) * Math.sin(e), Math.cos(e) * 0.92, Math.sin(a) * Math.sin(e)];
      b.add(ball(T, i === 5 ? 0.0045 : 0.0033, 12), PAL.white, [d[0] * 0.0148, y + d[1] * 0.0148, d[2] * 0.0148]);
    }
  });
}

/** a sitting teddy bear, 1.2 × s tall, looking towards +x */
export function teddy(b, pos, yaw = 0, s = 1, bow = PAL.red) {
  const T = b.T;
  const fur = 0xc98a4d;
  const light = 0xf0cfa0;
  b.at(pos, [0, yaw, 0], s, () => {
    b.add(ball(T, 0.36, 36), fur, [0, 0.36, 0], null, [0.9, 1.08, 1]);
    b.add(ball(T, 0.26, 32), light, [0.13, 0.36, 0], null, [0.8, 1.1, 0.95]);
    b.add(ball(T, 0.29, 36), fur, [0.04, 0.86, 0], null, [0.95, 0.92, 1.06]);
    b.add(ball(T, 0.125, 24), light, [0.27, 0.79, 0], null, [0.85, 0.78, 1.1]);
    b.add(ball(T, 0.042, 16), 0x3b2a2a, [0.375, 0.83, 0], null, [0.7, 0.8, 1.2]);
    for (const e of [-1, 1]) {
      b.add(ball(T, 0.105, 22), fur, [0, 1.1, e * 0.215], null, [0.55, 1, 1]);
      b.add(ball(T, 0.068, 18), light, [0.04, 1.1, e * 0.215], null, [0.5, 1, 1]);
      b.add(ball(T, 0.036, 14), 0x2a1f2a, [0.295, 0.925, e * 0.105]);
      b.add(ball(T, 0.011, 10), PAL.white, [0.325, 0.94, e * 0.1]);
      b.add(ball(T, 0.14, 22), fur, [0.16, 0.48, e * 0.36], [e * 0.5, 0, -0.5], [0.8, 1.6, 0.8]); // arms
      b.add(ball(T, 0.16, 24), fur, [0.36, 0.14, e * 0.25], [0, -e * 0.25, 0], [1.75, 0.95, 0.95]); // legs
      b.add(ball(T, 0.1, 20), light, [0.6, 0.16, e * 0.31], [0, -e * 0.25, 0], [0.4, 1.1, 1]);
      b.add(cyl(T, 0.02, 0.095, 0.16, 16), bow, [0.25, 0.62, e * 0.1], [(e * -Math.PI) / 2, 0, 0], [0.5, 1, 1]);
    }
    b.add(ball(T, 0.07, 18), bow, [0.27, 0.62, 0], null, [0.7, 0.8, 0.8]);
  });
}
