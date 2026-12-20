// Sweets, built from primitives into a ToyBuilder (as view/toys.js). Units: metres.
import { PAL, rbox } from '../toon.js';
import { cyl, ball } from '../view/toys.js';

export const SWEET = { pink: 0xff8fc0, rose: 0xff5f95, mint: 0x7fe0c0, lemon: 0xffe066, sky: 0x7cc8ff, lilac: 0xc39bff, peach: 0xffb27a, cream: 0xfff3dc, choc: 0x7b4630, biscuit: 0xe9b269, waffle: 0xf0bd72, red: 0xf0423c };
export const MIX = [SWEET.rose, SWEET.lemon, SWEET.mint, SWEET.sky, SWEET.lilac, SWEET.peach];

const quat = (T, dir) => new T.Quaternion().setFromUnitVectors(new T.Vector3(0, 1, 0), dir.clone().normalize());
/** round bar from p to q */
export function rod(b, p, q, r, color, n = 12) {
  const T = b.T;
  const v = new T.Vector3(...q).sub(new T.Vector3(...p));
  b.add(cyl(T, 1, 1, 1, n), color, p.map((x, i) => (x + q[i]) / 2), quat(T, v), [r, v.length(), r]);
}
/** bar of rock candy: rings of two colours */
export function rock(b, p, q, r, c1 = SWEET.red, c2 = PAL.white, ring = 0.016) {
  const n = Math.max(1, Math.round(Math.hypot(...p.map((v, i) => q[i] - v)) / ring));
  const at = (u) => p.map((v, i) => v + (q[i] - v) * u);
  for (let i = 0; i < n; i++) rod(b, at(i / n), at((i + 1) / n), r, i % 2 ? c2 : c1, 14);
}
/** hundreds and thousands on a surface: place(i) → { p, n } */
export function sprinkles(b, count, place, l = 0.006, r = 0.0011) {
  const T = b.T;
  for (let i = 0; i < count; i++) {
    const { p, n } = place(i);
    const t = new T.Vector3(Math.sin(i * 12.9), Math.sin(i * 7.3 + 1), Math.sin(i * 3.7 + 2)).projectOnPlane(new T.Vector3(...n));
    b.add(cyl(T, r, r, l, 7), MIX[i % 6], p, quat(T, t));
  }
}
/** doughnut lying flat: ring radius R, tube r */
export function donut(b, pos, rot, R, r, icing, n = 34) {
  const T = b.T;
  b.at(pos, rot, 1, () => {
    b.add(new T.TorusGeometry(R, r, 18, 48), SWEET.biscuit, [0, 0, 0], [Math.PI / 2, 0, 0]);
    b.add(new T.TorusGeometry(R, r * 1.04, 18, 60), icing, [0, r * 0.16, 0], [Math.PI / 2, 0, 0], [1, 1, 0.93]);
    sprinkles(b, n, (i) => {
      const a = i * 2.4;
      const e = (((i * 0.618) % 1) - 0.5) * 2.2;
      const k = [Math.cos(a) * Math.sin(e), Math.cos(e), Math.sin(a) * Math.sin(e)];
      return { p: [Math.cos(a) * R + k[0] * r * 1.05, r * 0.16 + k[1] * r * 0.99, Math.sin(a) * R + k[2] * r * 1.05], n: k };
    }, r * 0.42, r * 0.08);
  });
}
export function lollipop(b, pos, h, r, c1, c2, yaw = 0) {
  const T = b.T;
  b.at(pos, [0, yaw, 0], 1, () => {
    b.add(cyl(T, 0.0032, 0.0032, h, 10), PAL.white, [0, h / 2, 0]);
    b.add(cyl(T, r, r, r * 0.42, 34), c1, [0, h + r * 0.8, 0], [Math.PI / 2, 0, 0]);
    for (const e of [-1, 1])
      for (let i = 0; i < 16; i++) {
        const a = i * 0.72;
        const d = (r * 0.94 * (i + 1.2)) / 17.2;
        b.add(ball(T, r * 0.115, 10), c2, [Math.cos(a) * d, h + r * 0.8 + Math.sin(a) * d, e * r * 0.2], [0, 0, a + Math.PI / 2], [1.75, 0.9, 0.35]);
      }
  });
}
export function cupcake(b, pos, s = 1, c = SWEET.pink, paper = SWEET.mint) {
  const T = b.T;
  b.at(pos, [0, pos[0] * 31, 0], s, () => {
    b.add(cyl(T, 0.026, 0.019, 0.026, 16), paper, [0, 0.013, 0]);
    for (let i = 0; i < 14; i++) b.add(cyl(T, 0.0016, 0.0014, 0.026, 5), PAL.white, [Math.cos(i * 0.449) * 0.0235, 0.013, Math.sin(i * 0.449) * 0.0235], [Math.sin(i * 0.449) * 0.26, 0, -Math.cos(i * 0.449) * 0.26]);
    for (const [y, r] of [[0.031, 0.027], [0.0415, 0.021], [0.051, 0.0135]]) b.add(ball(T, r, 24), c, [0, y, 0], null, [1, 0.42, 1]);
    b.add(ball(T, 0.0068, 16), SWEET.red, [0, 0.061, 0]);
    sprinkles(b, 12, (i) => ({ p: [Math.cos(i * 2.4) * 0.0205, 0.0385, Math.sin(i * 2.4) * 0.0205], n: [Math.cos(i * 2.4), 1, Math.sin(i * 2.4)] }), 0.0055, 0.001);
  });
}
export function macaron(b, pos, c, s = 1) {
  const T = b.T;
  for (const [y, col, k] of [[0.0065, c, 1], [0.0125, SWEET.cream, 0.93], [0.0185, c, 1]]) b.add(ball(T, 0.02 * s, 24), col, [pos[0], pos[1] + y * s, pos[2]], null, [k, 0.34, k]);
}
export function cane(b, pos, h, yaw = 0, c = SWEET.red) {
  const T = b.T;
  b.at(pos, [0, yaw, 0], 1, () => {
    rock(b, [0, 0, 0], [0, h, 0], 0.0058, c, PAL.white, 0.014);
    const R = 0.02;
    for (let i = 0; i < 7; i++) {
      const p = (k) => [R - Math.cos((k / 6) * Math.PI) * R, h + Math.sin((k / 6) * Math.PI) * R, 0];
      if (i < 6) rod(b, p(i), p(i + 1), 0.0058, i % 2 ? PAL.white : c, 14);
      b.add(ball(T, 0.0058, 12), i % 2 ? PAL.white : c, p(i));
    }
  });
}
export function cone(b, pos, s, c1, c2) {
  const T = b.T;
  b.at(pos, [0, pos[2] * 20, 0], s, () => {
    b.add(cyl(T, 0.021, 0.021, 0.004, 24), PAL.white, [0, 0.002, 0]);
    b.add(cyl(T, 0.019, 0.004, 0.056, 20), SWEET.waffle, [0, 0.03, 0]);
    for (let i = 0; i < 4; i++) b.add(cyl(T, 0.0083 + i * 0.0034, 0.0079 + i * 0.0034, 0.0016, 20), 0xc98a46, [0, 0.014 + i * 0.012, 0]);
    b.add(ball(T, 0.0215, 24), c1, [0, 0.067, 0]);
    b.add(ball(T, 0.0175, 24), c2, [0.002, 0.092, 0]);
    b.add(ball(T, 0.006, 14), SWEET.red, [0.002, 0.111, 0]);
  });
}
/** wrapped sweet */
export function bonbon(b, pos, c, yaw, s = 1) {
  const T = b.T;
  b.at([pos[0], pos[1] + 0.012 * s, pos[2]], [0, yaw, 0], s, () => {
    b.add(ball(T, 0.012, 20), c, [0, 0, 0], null, [1.2, 1, 1]);
    for (const e of [-1, 1]) b.add(cyl(T, e > 0 ? 0.011 : 0.002, e > 0 ? 0.002 : 0.011, 0.012, 9), PAL.white, [e * 0.0195, 0, 0], [0, 0, -Math.PI / 2], [1, 1, 0.75]);
    b.add(cyl(T, 0.0123, 0.0123, 0.0045, 20), PAL.white, [0, 0, 0], [0, 0, Math.PI / 2]);
  });
}
/** gummy bear looking towards +x */
export function gummy(b, color) {
  const T = b.T;
  b.add(ball(T, 0.0155, 22), color, [0, 0.0165, 0], null, [0.85, 1.1, 1]);
  b.add(ball(T, 0.0125, 22), color, [0.001, 0.039, 0], null, [0.95, 0.92, 1.05]);
  b.add(ball(T, 0.0055, 14), color, [0.011, 0.0365, 0], null, [1, 0.8, 1.1]);
  for (const e of [-1, 1]) {
    b.add(ball(T, 0.005, 14), color, [0, 0.05, e * 0.009], null, [0.7, 1, 1]);
    b.add(ball(T, 0.0055, 14), color, [0.011, 0.023, e * 0.011], null, [1.35, 0.85, 0.85]);
    b.add(ball(T, 0.0063, 14), color, [0.011, 0.0055, e * 0.0085], null, [1.35, 0.85, 1]);
    b.add(ball(T, 0.0016, 8), 0x2a1a2c, [0.0122, 0.0425, e * 0.0045]);
  }
}
