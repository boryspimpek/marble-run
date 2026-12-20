// Things of the winter village, built from primitives into a ToyBuilder (as view/toys.js). Units: metres.
// b – painted parts, g – parts that glow (lit windows, bulbs).
import { PAL, rbox } from '../toon.js';
import { cyl, ball } from '../view/toys.js';
import { rod } from '../candy/toys.js';

export const SNOW = 0xf4f8ff;
export const XMAS = { red: 0xe23b3b, green: 0x2f9e5f, gold: 0xffc93d, blue: 0x3f86ea, pink: 0xff7fb0, purple: 0x8f62e0, wood: 0xb9794a, dark: 0x6f4630, warm: 0xffd873 };
export const BULBS = [0xff5a50, 0xffd24a, 0x55d980, 0x58aaff, 0xff80c8];

/** fir with snow on its branches */
export function fir(b, pos, s = 1, tint = 0) {
  const T = b.T;
  b.at(pos, [0, tint * 2.1, 0], s, () => {
    b.add(cyl(T, 0.008, 0.01, 0.04, 12), XMAS.dark, [0, 0.015, 0]);
    const c = [0x2c8a5c, 0x37997a, 0x3d8f4f][tint % 3];
    for (let i = 0; i < 4; i++) {
      const r = 0.05 - i * 0.0105;
      const y = 0.052 + i * 0.03;
      b.add(cyl(T, 0.003, r, 0.05, 22), c, [0, y, 0]);
      b.add(cyl(T, 0.0015, r * 0.66, 0.033, 22), SNOW, [0, y + 0.0105, 0]);
    }
  });
}
/** cottage with lit windows, snow on the roof, a chimney */
export function cottage(b, g, pos, yaw, s, wall, trim = PAL.white) {
  const T = b.T;
  b.at(pos, [0, yaw, 0], s, () => {
    b.add(rbox(0.15, 0.11, 0.12, 0.004), wall, [0, 0.055, 0]);
    const tri = new T.Shape([new T.Vector2(-0.06, 0), new T.Vector2(0.06, 0), new T.Vector2(0, 0.062)]);
    b.add(new T.ExtrudeGeometry(tri, { depth: 0.148, bevelEnabled: false }), wall, [-0.074, 0.108, 0], [0, Math.PI / 2, 0]);
    for (const e of [-1, 1]) {
      b.add(rbox(0.18, 0.01, 0.1, 0.003), XMAS.dark, [0, 0.137, e * 0.036], [e * 0.8, 0, 0]);
      b.add(rbox(0.188, 0.018, 0.1, 0.008), SNOW, [0, 0.149, e * 0.0375], [e * 0.8, 0, 0]);
    }
    b.add(rbox(0.026, 0.06, 0.026, 0.003), 0xc65a4a, [0.045, 0.178, -0.022]);
    b.add(rbox(0.032, 0.012, 0.032, 0.005), SNOW, [0.045, 0.212, -0.022]);
    b.add(rbox(0.034, 0.062, 0.006, 0.002), XMAS.dark, [0, 0.033, 0.0605]);
    b.add(new T.TorusGeometry(0.01, 0.0032, 8, 20), XMAS.green, [0, 0.046, 0.065]);
    g.at(pos, [0, yaw, 0], s, () => {
      for (const x of [-0.047, 0.047]) g.add(rbox(0.026, 0.03, 0.004, 0.001), XMAS.warm, [x, 0.056, 0.061]);
      g.add(cyl(T, 0.012, 0.012, 0.004, 20), XMAS.warm, [0.0, 0.126, 0.0605], [Math.PI / 2, 0, 0]);
      for (const z of [-0.03, 0.03]) for (const e of [-1, 1]) g.add(rbox(0.004, 0.03, 0.024, 0.001), XMAS.warm, [e * 0.076, 0.056, z]);
    });
    for (const x of [-0.047, 0.047]) {
      b.add(rbox(0.032, 0.0035, 0.0075, 0.001), trim, [x, 0.039, 0.062]);
      b.add(rbox(0.003, 0.03, 0.0055, 0.0005), trim, [x, 0.056, 0.0625]);
      b.add(rbox(0.026, 0.003, 0.0055, 0.0005), trim, [x, 0.056, 0.0625]);
      b.add(rbox(0.034, 0.007, 0.011, 0.003), SNOW, [x, 0.0435, 0.064]);
    }
  });
}
/** street lamp */
export function streetLamp(b, g, pos, s = 1) {
  const T = b.T;
  rod(b, pos, [pos[0], pos[1] + 0.12 * s, pos[2]], 0.0035 * s, 0x31435f, 10);
  b.add(cyl(T, 0.006, 0.011, 0.014, 14), 0x31435f, [pos[0], pos[1] + 0.006 * s, pos[2]], null, s);
  g.add(ball(T, 0.0135, 18), XMAS.warm, [pos[0], pos[1] + 0.131 * s, pos[2]], null, s);
  b.add(cyl(T, 0.003, 0.015, 0.009, 18), 0x31435f, [pos[0], pos[1] + 0.146 * s, pos[2]], null, s);
  b.add(ball(T, 0.011, 14), SNOW, [pos[0], pos[1] + 0.151 * s, pos[2]], null, [s, 0.45 * s, s]);
}
/** snowman; head: false – it has lost it */
export function snowman(b, pos, yaw = 0, s = 1, { head = true, scarf = XMAS.red, hat = 0x3a3f5c } = {}) {
  const T = b.T;
  b.at(pos, [0, yaw, 0], s, () => {
    b.add(ball(T, 0.04, 28), SNOW, [0, 0.032, 0]);
    b.add(ball(T, 0.028, 24), SNOW, [0, 0.079, 0]);
    for (const y of [0.07, 0.083]) b.add(ball(T, 0.0032, 10), 0x2c2c3c, [0, y, 0.0275 - Math.abs(y - 0.079) * 0.1]);
    b.add(new T.TorusGeometry(0.0185, 0.006, 10, 26), scarf, [0, 0.1, 0], [Math.PI / 2, 0, 0]);
    b.add(rbox(0.011, 0.028, 0.006, 0.002), scarf, [0.013, 0.086, 0.021], [0.25, 0, 0.2]);
    for (const e of [-1, 1]) rod(b, [e * 0.024, 0.084, 0], [e * 0.056, 0.104, 0.008], 0.0022, XMAS.dark, 8);
    if (!head) return;
    b.add(ball(T, 0.0205, 22), SNOW, [0, 0.117, 0]);
    for (const e of [-1, 1]) b.add(ball(T, 0.0029, 10), 0x2c2c3c, [e * 0.0075, 0.1215, 0.0185]);
    b.add(cyl(T, 0.0005, 0.0038, 0.018, 10), 0xff8f2b, [0, 0.115, 0.027], [Math.PI / 2, 0, 0]);
    b.add(cyl(T, 0.021, 0.021, 0.003, 24), hat, [0, 0.1335, 0]);
    b.add(cyl(T, 0.0135, 0.0135, 0.021, 20), hat, [0, 0.145, 0]);
    b.add(cyl(T, 0.0139, 0.0139, 0.005, 20), scarf, [0, 0.138, 0]);
  });
}
/** present with a ribbon */
export function present(b, pos, yaw, [w, h, d], c, ribbon = XMAS.gold) {
  const T = b.T;
  b.at(pos, [0, yaw, 0], 1, () => {
    b.add(rbox(w, h, d, 0.004), c, [0, h / 2, 0]);
    b.add(rbox(w * 1.05, h * 0.2, d * 1.05, 0.004), c, [0, h * 0.91, 0]);
    b.add(rbox(w * 0.16, h * 1.025, d * 1.06, 0.001), ribbon, [0, h * 0.51, 0]);
    b.add(rbox(w * 1.06, h * 1.025, d * 0.16, 0.001), ribbon, [0, h * 0.51, 0]);
    bow(b, [0, h * 1.02, 0], w * 0.2, ribbon);
  });
}
export function bow(b, pos, s, c) {
  const T = b.T;
  for (let i = 0; i < 4; i++) b.add(new T.TorusGeometry(0.5, 0.17, 8, 20), c, [pos[0] + Math.cos(i * 1.57 + 0.78) * s * 0.55, pos[1] + s * 0.32, pos[2] + Math.sin(i * 1.57 + 0.78) * s * 0.55], [0, -(i * 1.57 + 0.78), 0.35], [s, s * 0.65, s]);
  b.add(ball(T, s * 0.28, 14), c, [pos[0], pos[1] + s * 0.25, pos[2]]);
}
/** penguin with a scarf, its feet at the origin, facing +z */
export function penguin(b, scarf) {
  const T = b.T;
  b.add(ball(T, 0.0165, 24), 0x4a5f96, [0, 0.0195, 0], null, [1, 1.2, 0.92]);
  b.add(ball(T, 0.0135, 22), PAL.white, [0, 0.017, 0.0052], null, [0.95, 1.12, 0.84]);
  b.add(ball(T, 0.0122, 22), 0x4a5f96, [0, 0.043, 0]);
  for (const e of [-1, 1]) {
    b.add(ball(T, 0.0052, 14), PAL.white, [e * 0.0042, 0.0435, 0.0086], null, [1, 1.2, 0.6]);
    b.add(ball(T, 0.0019, 10), 0x1a1a28, [e * 0.0042, 0.0445, 0.0117]);
    b.add(ball(T, 0.0062, 14), 0x4a5f96, [e * 0.0168, 0.022, 0], [0, 0, e * 0.45], [0.42, 1.7, 0.85]);
    b.add(ball(T, 0.0055, 12), 0xff9f2e, [e * 0.0068, 0.0022, 0.006], null, [0.9, 0.42, 1.3]);
  }
  b.add(cyl(T, 0.0004, 0.0034, 0.008, 10), 0xff9f2e, [0, 0.0405, 0.0145], [Math.PI / 2, 0, 0]);
  b.add(new T.TorusGeometry(0.0105, 0.0034, 8, 22), scarf, [0, 0.0335, 0], [Math.PI / 2, 0, 0]);
}
/** child in winter clothes, its feet at the origin, facing +z */
export function skater(b, coat, hat) {
  const T = b.T;
  for (const e of [-1, 1]) b.add(rbox(0.0032, 0.0045, 0.011, 0.001), 0x5a6488, [e * 0.0036, 0.0022, 0]);
  b.add(cyl(T, 0.0045, 0.0095, 0.019, 18), coat, [0, 0.0135, 0]);
  b.add(new T.TorusGeometry(0.0062, 0.0021, 8, 18), PAL.white, [0, 0.0225, 0], [Math.PI / 2, 0, 0]);
  b.add(ball(T, 0.0076, 18), 0xffd7b5, [0, 0.0292, 0]);
  b.add(new T.SphereGeometry(0.0081, 18, 10, 0, 6.2832, 0, 1.5), hat, [0, 0.0303, 0], [-0.2, 0, 0]);
  b.add(ball(T, 0.0027, 10), PAL.white, [0, 0.039, -0.0017]);
  for (const e of [-1, 1]) b.add(ball(T, 0.0011, 8), 0x2b2b3a, [e * 0.0028, 0.0292, 0.0071]);
}
