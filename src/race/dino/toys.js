// Dinosaurs, plants and stones of the valley, built from primitives into a ToyBuilder. Units: metres.
import { PAL, rbox } from '../toon.js';
import { cyl, ball } from '../view/toys.js';
import { rod } from '../candy/toys.js';

export const D = { green: 0x4fb56a, green2: 0x83d67d, belly: 0xf5e7a8, red: 0xe8543f, red2: 0xffa052, blue: 0x4f8ff0, blue2: 0xa7d0ff, purple: 0x9a6be0, pink: 0xff86b4, teal: 0x22b0a4, bone: 0xfff2d6, rock: 0xb98a68, rock2: 0xd3a57d, dark: 0x3a2f45, grey: 0x9c93a4, grey2: 0xb9b0bf, wood: 0xa8703f, leaf: 0x3fa35a, leaf2: 0x74c95b };
export const MIX = [D.green, D.red, D.blue, D.purple, D.pink, D.teal, D.red2];

export const eye = (b, p, r, dir, pupil = 0x201826) => {
  b.add(ball(b.T, r, 18), PAL.white, p);
  b.add(ball(b.T, r * 0.55, 14), pupil, p.map((v, i) => v + dir[i] * r * 0.62));
  b.add(ball(b.T, r * 0.2, 8), PAL.white, p.map((v, i) => v + dir[i] * r * 1.0 + (i === 1 ? r * 0.35 : 0)));
};
/** baby dinosaur looking along +z, ~45 mm high; in an egg shell */
export function baby(b, c, egg = true) {
  const T = b.T;
  if (egg) {
    b.add(new T.SphereGeometry(0.017, 20, 10, 0, Math.PI * 2, Math.PI * 0.45, Math.PI * 0.55), D.bone, [0, 0.019, 0], null, [1, 1.15, 1]);
    for (let i = 0; i < 9; i++) b.add(cyl(T, 0.0004, 0.0052, 0.008, 4), D.bone, [Math.cos(i * 0.698) * 0.0157, 0.0245, Math.sin(i * 0.698) * 0.0157]);
    for (let i = 0; i < 5; i++) b.add(ball(T, 0.0035, 8), c, [Math.cos(i * 1.3) * 0.0155, 0.011 + 0.003 * (i % 2), Math.sin(i * 1.3) * 0.0155], null, [0.8, 0.8, 0.8]);
  } else {
    b.add(ball(T, 0.0135, 18), c, [0, 0.0135, 0], null, [1, 1, 1.2]);
    b.add(ball(T, 0.009, 12), c, [0, 0.009, -0.018], [0.4, 0, 0], [0.6, 0.6, 1.7]);
  }
  b.add(ball(T, 0.0115, 20), c, [0, 0.037, 0.001]);
  b.add(ball(T, 0.0085, 16), c, [0, 0.0335, 0.0105], null, [1, 0.72, 1]);
  for (const e of [-1, 1]) eye(b, [e * 0.0065, 0.0425, 0.0065], 0.0037, [0, 0, 1]);
  for (let i = 0; i < 4; i++) b.add(cyl(T, 0.0002, 0.0034, 0.0075, 6), D.red2, [0, 0.0475 - i * 0.0035, -0.002 - i * 0.0035], [-0.35 - i * 0.4, 0, 0]);
}
/** palm, ~0.2·s high */
export function palm(b, pos, s, k = 0) {
  const T = b.T;
  const lean = 0.35 * Math.sin(k * 7.1);
  b.at(pos, [0, k * 6.28, 0], s, () => {
    const at = (u) => [lean * 0.12 * u * u, 0.17 * u, 0];
    for (let i = 0; i < 7; i++) b.add(cyl(T, 0.0095 - i * 0.0006, 0.0075 - i * 0.0005, 0.026, 12), i % 2 ? 0xb07a48 : 0xc98f58, at((i + 0.5) / 7), [0, 0, -lean * 0.25 * ((i + 0.5) / 7) * 2]);
    const top = at(1);
    for (let i = 0; i < 8; i++) {
      const a = i * 0.785 + 0.2;
      for (let j = 0; j < 4; j++) {
        const u = (j + 0.5) / 4;
        b.add(ball(T, 0.014, 10), i % 2 ? D.leaf : D.leaf2, [top[0] + Math.cos(a) * 0.078 * u, top[1] + 0.018 * Math.sin(u * 2.6) - 0.034 * u * u + 0.004, Math.sin(a) * 0.078 * u], [0, -a, -0.5 * (u - 0.35) * 2], [1.15, 0.22, 0.75 - 0.4 * u]);
      }
    }
    for (let i = 0; i < 3; i++) b.add(ball(T, 0.0062, 10), 0x8a5a34, [top[0] + Math.cos(i * 2.1) * 0.009, top[1] - 0.004, Math.sin(i * 2.1) * 0.009]);
  });
}
export function fern(b, pos, s, k = 0) {
  b.at(pos, [0, k * 6, 0], s, () => {
    for (let i = 0; i < 7; i++) b.add(cyl(b.T, 0.0006, 0.0065, 0.044, 5), i % 2 ? D.leaf : D.leaf2, [Math.cos(i * 0.9) * 0.013, 0.015, Math.sin(i * 0.9) * 0.013], [Math.sin(i * 0.9) * 0.8, 0, -Math.cos(i * 0.9) * 0.8], [1, 1, 0.5]);
  });
}
let stone = null;
export function rockAt(b, pos, r, k = 0, c = D.rock) {
  stone ??= new b.T.DodecahedronGeometry(1, 0);
  b.add(stone, c, pos, [k * 3, k * 5, k * 7], [r * 1.15, r * 0.85, r]);
}
/** column of stones from y0 to y1 */
export function column(b, [x, y1, z], y0, r, k = 0) {
  const n = Math.max(1, Math.round((y1 - y0) / (r * 1.5)));
  const h = (y1 - y0) / n;
  for (let i = 0; i < n; i++) b.add(cyl(b.T, r * (0.9 + 0.12 * Math.sin(i * 2.3 + k)), r * (1 + 0.1 * Math.sin(i * 1.7 + k)), h * 0.98, 9), (i + k) & 1 ? D.rock : D.rock2, [x, y0 + (i + 0.5) * h, z], [0, i + k, 0]);
}
export function bone(b, p, q, r) {
  rod(b, p, q, r, D.bone, 10);
  for (const e of [p, q]) for (const k of [-1, 1]) b.add(ball(b.T, r * 1.5, 12), D.bone, [e[0], e[1], e[2] + k * r]);
}
/** leg from hip to the ground */
export function leg(b, [x, y, z], y0, r, c, toe = 0) {
  const T = b.T;
  b.add(ball(T, r * 1.35, 18), c, [x, y, z]);
  b.add(cyl(T, r * 1.05, r * 0.82, y - y0, 18), c, [x, (y + y0) / 2, z]);
  b.add(cyl(T, r * 0.9, r * 1.15, r * 0.7, 18), c, [x, y0 + r * 0.35, z]);
  for (let i = -1; i < 2; i++) b.add(ball(T, r * 0.3, 10), D.bone, [x + Math.cos(toe + i * 0.5) * r * 1.02, y0 + r * 0.25, z + Math.sin(toe + i * 0.5) * r * 1.02]);
}
/** flying reptile, looks along +x; the wings are separate so that they can flap */
export function pteroBody(b) {
  const T = b.T;
  b.add(ball(T, 0.016, 18), D.purple, [0, 0, 0], null, [1.9, 0.9, 0.9]);
  b.add(ball(T, 0.011, 16), D.purple, [0.035, 0.008, 0]);
  b.add(cyl(T, 0.0005, 0.0065, 0.036, 10), D.red2, [0.058, 0.006, 0], [0, 0, -Math.PI / 2]);
  b.add(cyl(T, 0.0005, 0.006, 0.03, 10), D.red, [0.018, 0.016, 0], [0, 0, 1.25]);
  for (const e of [-1, 1]) eye(b, [0.039, 0.012, e * 0.0085], 0.0034, [0.3, 0, e * 0.9]);
}
export function pteroWing(b, e) {
  b.add(rbox(0.036, 0.003, 0.055, 0.0012), 0xc7a2ff, [-0.002, 0, e * 0.034], [0, e * 0.2, 0]);
  b.add(rbox(0.024, 0.0028, 0.05, 0.0012), 0xc7a2ff, [-0.012, 0, e * 0.078], [0, e * 0.55, 0]);
  rod(b, [0.014, 0.001, 0], [0.006, 0.001, e * 0.066], 0.0026, D.purple, 8);
  rod(b, [0.006, 0.001, e * 0.066], [-0.02, 0.001, e * 0.108], 0.0022, D.purple, 8);
}
