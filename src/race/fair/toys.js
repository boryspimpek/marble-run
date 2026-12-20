// Things of the night funfair, built from primitives into a ToyBuilder. Units: metres.
import { PAL, rbox } from '../toon.js';
import { cyl, ball } from '../view/toys.js';
import { rod } from '../candy/toys.js';

export const F = { red: 0xff3f4e, yellow: 0xffc933, blue: 0x3f8cff, teal: 0x22c7bb, pink: 0xff6fb5, purple: 0x8d55e8, orange: 0xff8a2b, green: 0x4fd06a, cream: 0xfff0d4, night: 0x2c2a5c, steel: 0xc9d2ec, wood: 0x9a6a48 };
export const BULBS = [0xffd870, 0xff6f9a, 0x6fd8ff];

/** wooden visitor, looks along +z */
export function peg(b, i) {
  const T = b.T;
  const c = [F.red, F.teal, F.yellow, F.purple, F.orange, F.blue, F.pink, F.green][(i * 3) % 8];
  const skin = [0xffcfa5, 0xc98a5e, 0xf2b98a, 0x8d5a3c][i % 4];
  const h = 0.026 + 0.004 * (i % 3);
  b.add(cyl(T, 0.0068, 0.0115, h, 20), c, [0, h / 2, 0]);
  b.add(ball(T, 0.0105, 20), skin, [0, h + 0.007, 0]);
  for (const e of [-1, 1]) b.add(ball(T, 0.0018, 8), 0x221d30, [e * 0.0042, h + 0.0085, 0.0094]);
  if (i % 3 === 0) {
    b.add(cyl(T, 0.0125, 0.0125, 0.0022, 20), F.night, [0, h + 0.0125, 0]);
    b.add(cyl(T, 0.0082, 0.0082, 0.011, 20), F.night, [0, h + 0.018, 0]);
  } else if (i % 3 === 1) b.add(cyl(T, 0.0004, 0.0085, 0.02, 16), [F.yellow, F.pink, F.teal][i % 3], [0, h + 0.025, 0]);
  else b.add(new T.SphereGeometry(0.0115, 18, 10, 0, Math.PI * 2, 0, 1.5), [0x5a3426, 0xd98a2e][i % 2], [0, h + 0.0078, -0.001]);
}
/** striped big top; r, height of the wall h, of the roof k */
export function tent(b, g, [x, y, z], r, h, k, c1, c2) {
  const T = b.T;
  const n = 12;
  for (let i = 0; i < n; i++) {
    const a = (i / n) * 2 * Math.PI;
    const d = (2 * Math.PI) / n;
    b.add(new T.CylinderGeometry(r, r, h, 3, 1, true, a, d), i % 2 ? c1 : c2, [x, y + h / 2, z]);
    b.add(new T.CylinderGeometry(0.004, r * 1.1, k, 3, 1, true, a, d), i % 2 ? c1 : c2, [x, y + h + k / 2, z]);
    b.add(ball(T, r * 0.13, 12), i % 2 ? c1 : c2, [x + Math.sin(a + d / 2) * r * 1.06, y + h - 0.002, z + Math.cos(a + d / 2) * r * 1.06], null, [1, 1, 1]);
  }
  rod(b, [x, y + h + k - 0.01, z], [x, y + h + k + 0.05, z], 0.003, F.cream, 8);
  b.add(rbox(0.04, 0.02, 0.002, 0.0008), c1, [x + 0.02, y + h + k + 0.038, z]);
  g.add(rbox(r * 0.5, h * 0.8, 0.01, 0.004), 0xffc46a, [x, y + h * 0.4, z + r * 0.985]);
}
export function stall(b, g, [x, y, z], c, k = 0) {
  const T = b.T;
  b.add(rbox(0.15, 0.06, 0.08, 0.006), c, [x, y + 0.03, z]);
  b.add(rbox(0.16, 0.007, 0.09, 0.002), F.cream, [x, y + 0.063, z]);
  for (const e of [-1, 1]) for (const f of [-1, 1]) rod(b, [x + e * 0.07, y, z + f * 0.034], [x + e * 0.07, y + 0.15, z + f * 0.034], 0.0035, F.cream, 8);
  for (let i = 0; i < 8; i++) b.add(rbox(0.0215, 0.006, 0.12, 0.002), i % 2 ? c : F.cream, [x + (i - 3.5) * 0.0212, y + 0.157, z + 0.006], [0.3, 0, 0]);
  g.add(rbox(0.13, 0.07, 0.004, 0.001), 0xffb85a, [x, y + 0.1, z - 0.036]);
  for (let i = 0; i < 5; i++) {
    const p = [x + (i - 2) * 0.026, y + 0.068, z + 0.01];
    if (k % 3 === 0) {
      b.add(cyl(T, 0.0085, 0.006, 0.02, 14), i % 2 ? F.red : F.cream, [p[0], p[1] + 0.01, p[2]]);
      for (let j = 0; j < 5; j++) b.add(ball(T, 0.0042, 8), 0xffefb8, [p[0] + 0.0045 * Math.cos(j * 2.4), p[1] + 0.022 + 0.002 * (j % 2), p[2] + 0.0045 * Math.sin(j * 2.4)]);
    } else if (k % 3 === 1) {
      rod(b, p, [p[0], p[1] + 0.022, p[2]], 0.0015, F.cream, 6);
      b.add(ball(T, 0.0125, 16), [F.pink, 0x9fd8ff][i % 2], [p[0], p[1] + 0.03, p[2]], null, [1, 1.1, 1]);
    } else {
      b.add(ball(T, 0.0095, 16), [F.orange, 0xa97848, F.teal][i % 3], [p[0], p[1] + 0.009, p[2]]);
      b.add(ball(T, 0.0072, 14), [F.orange, 0xa97848, F.teal][i % 3], [p[0], p[1] + 0.022, p[2]]);
      for (const e of [-1, 1]) b.add(ball(T, 0.003, 8), [F.orange, 0xa97848, F.teal][i % 3], [p[0] + e * 0.0055, p[1] + 0.028, p[2]]);
    }
  }
}
export function ghost(b, k = 0) {
  const T = b.T;
  const c = [0xb9c6f0, 0xa6e6c4, 0xe9b2dc][k % 3];
  b.add(ball(T, 0.022, 24), c, [0, 0.03, 0]);
  b.add(cyl(T, 0.022, 0.025, 0.034, 24), c, [0, 0.013, 0]);
  for (let i = 0; i < 7; i++) b.add(ball(T, 0.0085, 10), c, [Math.cos(i * 0.8976) * 0.0185, -0.004, Math.sin(i * 0.8976) * 0.0185]);
  for (const e of [-1, 1]) {
    b.add(ball(T, 0.0052, 12), 0x241d3d, [e * 0.008, 0.034, 0.0195], null, [1, 1.35, 0.6]);
    b.add(ball(T, 0.008, 12), c, [e * 0.027, 0.021, 0.008], [0, 0, e * 0.6], [0.8, 1.4, 0.8]);
  }
  b.add(ball(T, 0.0058, 12), 0x8a2350, [0, 0.0215, 0.022], null, [1, 1.3, 0.5]);
}
/** the haunted house, its front looks along +z */
export function haunted(b, g) {
  const T = b.T;
  const w1 = 0x5b4796;
  const w2 = 0x3c2f70;
  b.add(rbox(0.28, 0.22, 0.12, 0.004), w1, [0, 0.11, -0.06]);
  for (let i = 0; i < 9; i++) b.add(rbox(0.004, 0.21, 0.004, 0.001), w2, [-0.128 + i * 0.032, 0.11, 0.001]);
  b.add(cyl(T, 0.004, 0.135, 0.14, 4), w2, [0, 0.29, -0.06], [0, Math.PI / 4, 0.06], [1.5, 1, 0.8]);
  for (const e of [-1, 1]) {
    b.add(rbox(0.08, 0.31, 0.09, 0.004), w1, [e * 0.15, 0.155, -0.03], [0, 0, -e * 0.05]);
    b.add(cyl(T, 0.002, 0.075, 0.15, 4), 0xc33a6a, [e * 0.166, 0.383, -0.03], [0, Math.PI / 4, -e * 0.09]);
    g.add(cyl(T, 0.02, 0.02, 0.006, 20), 0xffc04a, [e * 0.155, 0.24, 0.016], [Math.PI / 2, 0, 0]);
    b.add(rbox(0.004, 0.04, 0.005, 0.001), w2, [e * 0.155, 0.24, 0.02]);
    b.add(rbox(0.04, 0.004, 0.005, 0.001), w2, [e * 0.155, 0.24, 0.02]);
    g.add(rbox(0.034, 0.05, 0.005, 0.006), 0x8dff9a, [e * 0.15, 0.13, 0.017]);
    // eyes of the house above its mouth
    g.add(ball(T, 0.026, 18), 0xffe45a, [e * 0.05, 0.178, 0.002], [0, 0, e * 0.35], [1, 0.75, 0.3]);
    b.add(ball(T, 0.009, 12), 0x1d1533, [e * 0.044, 0.174, 0.009], null, [0.6, 1.4, 0.4]);
  }
  g.add(rbox(0.14, 0.1, 0.004, 0.03), 0xc02a5e, [0, 0.075, 0.002]);
  for (let i = 0; i < 6; i++) {
    b.add(cyl(T, 0.0105, 0.0006, 0.03, 4), F.cream, [-0.055 + i * 0.022, 0.112, 0.008], [0, Math.PI / 4, 0]);
    b.add(cyl(T, 0.0006, 0.0105, 0.024, 4), F.cream, [-0.055 + i * 0.022, 0.036, 0.008], [0, Math.PI / 4, 0]);
  }
}
/** strong man without arms, looks along +z, feet at y = 0, shoulders at 0.235 */
export function strongman(b) {
  const T = b.T;
  const skin = 0xffbf94;
  for (const e of [-1, 1]) {
    b.add(cyl(T, 0.026, 0.018, 0.1, 18), skin, [e * 0.034, 0.055, 0]);
    b.add(rbox(0.036, 0.022, 0.056, 0.009), F.night, [e * 0.036, 0.011, 0.009]);
  }
  for (let i = 0; i < 7; i++) {
    const u = i / 6;
    const r = 0.046 + 0.032 * Math.sin(u * 2.2);
    b.add(cyl(T, 0.046 + 0.032 * Math.sin(Math.min(1, u + 0.1) * 2.2), r, 0.0215, 28), i % 2 ? F.cream : F.red, [0, 0.1 + i * 0.0208, 0], null, [1.1, 1, 0.8]);
  }
  for (const e of [-1, 1]) b.add(ball(T, 0.032, 18), skin, [e * 0.073, 0.232, 0]);
  b.add(ball(T, 0.045, 20), skin, [0, 0.235, 0], null, [1.3, 0.7, 0.8]);
  b.add(ball(T, 0.041, 26), skin, [0, 0.29, 0.005]);
  for (const e of [-1, 1]) {
    b.add(ball(T, 0.0105, 14), PAL.white, [e * 0.015, 0.299, 0.039]);
    b.add(ball(T, 0.005, 10), 0x1d1830, [e * 0.014, 0.299, 0.048]);
    b.add(rbox(0.023, 0.006, 0.008, 0.002), 0x3b2218, [e * 0.016, 0.315, 0.042], [0, 0, -e * 0.3]);
    for (let i = 0; i < 5; i++) b.add(ball(T, 0.009 - i * 0.0013, 12), 0x3b2218, [e * (0.006 + i * 0.0085), 0.277 + i * i * 0.0012, 0.044 - i * 0.003]);
  }
  b.add(ball(T, 0.0095, 14), 0xff9f7c, [0, 0.288, 0.047]);
}
