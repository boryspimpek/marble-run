// Things of the sandpit, built from primitives into a ToyBuilder (as view/toys.js). Units: metres. s – shiny plastic, b – matt.
import { PAL, rbox } from '../toon.js';
import { cyl, ball } from '../view/toys.js';
import { rod } from '../candy/toys.js';

export const TOY = { red: 0xf0443e, blue: 0x2f8ff0, yellow: 0xffc928, green: 0x35b95c, orange: 0xff8a2b, pink: 0xff79b0, purple: 0x9560e6, teal: 0x22b8b0, dark: 0x3c4254, wood: 0xdca066, wood2: 0xc98a50 };
export const MIX = [TOY.red, TOY.blue, TOY.yellow, TOY.green, TOY.orange, TOY.purple];
export const SAND = 0xf3cb82;
export const SAND2 = 0xe2b368;

/** tower of sand, as turned out of a bucket, with battlements and a flag */
export function tower(b, pos, r, h, flag = null) {
  const T = b.T;
  b.at(pos, null, 1, () => {
    b.add(cyl(T, r * 0.86, r, h, 30), SAND, [0, h / 2, 0]);
    b.add(cyl(T, r * 0.97, r * 0.97, r * 0.22, 30), SAND2, [0, h * 0.62, 0]);
    b.add(cyl(T, r * 1.02, r * 0.88, r * 0.3, 30), SAND, [0, h + r * 0.12, 0]);
    for (let i = 0; i < 7; i++) b.add(rbox(r * 0.42, r * 0.4, r * 0.3, r * 0.06), SAND, [Math.cos(i * 0.8976) * r * 0.82, h + r * 0.42, Math.sin(i * 0.8976) * r * 0.82], [0, -i * 0.8976 + Math.PI / 2, 0]);
    if (flag == null) return;
    rod(b, [0, h, 0], [0, h + r * 3.2, 0], r * 0.07, 0xfff3dc, 8);
    const tri = new T.Shape([new T.Vector2(0, 0), new T.Vector2(r * 1.5, -r * 0.45), new T.Vector2(0, -r * 0.9)]);
    b.add(new T.ExtrudeGeometry(tri, { depth: 0.0018, bevelEnabled: false }), flag, [0, h + r * 3.15, 0]);
  });
}
/** bucket with a handle */
export function bucket(s, pos, sc, c, c2 = PAL.white, lying = 0) {
  const T = s.T;
  s.at(pos, [0, lying * 3, lying ? 1.75 : 0], sc, () => {
    s.at([0, lying ? -0.0 : 0, 0], null, 1, () => {
      s.add(new T.CylinderGeometry(0.048, 0.036, 0.085, 32, 1, true), c, [0, 0.0425, 0]);
      s.add(new T.CylinderGeometry(0.0455, 0.034, 0.083, 32, 1, true).scale(-1, 1, 1), c, [0, 0.0425, 0]);
      s.add(cyl(T, 0.036, 0.036, 0.004, 32), c, [0, 0.003, 0]);
      s.add(new T.TorusGeometry(0.048, 0.0036, 10, 36), c2, [0, 0.084, 0], [Math.PI / 2, 0, 0]);
      s.add(new T.TorusGeometry(0.049, 0.0024, 8, 30, Math.PI), c2, [0, 0.083, 0], [0.9, 0, 0]);
    });
  });
}
/** spade stuck in the sand */
export function spade(s, pos, yaw, c, sc = 1) {
  const T = s.T;
  s.at(pos, [0.18, yaw, 0.1], sc, () => {
    s.add(rbox(0.056, 0.07, 0.006, 0.003), c, [0, 0.02, 0]);
    rod(s, [0, 0.05, 0], [0, 0.19, 0], 0.0065, c, 14);
    s.add(new T.TorusGeometry(0.018, 0.006, 10, 24), c, [0, 0.205, 0]);
  });
}
/** mould turned over: starfish of sand, with the plastic one beside it */
export function star(b, pos, r, c, yaw = 0) {
  const T = b.T;
  const p = Array.from({ length: 10 }, (_, i) => new T.Vector2(Math.sin(i * 0.6283) * (i % 2 ? r * 0.52 : r), Math.cos(i * 0.6283) * (i % 2 ? r * 0.52 : r)));
  b.add(new T.ExtrudeGeometry(new T.Shape(p), { depth: r * 0.3, bevelEnabled: true, bevelSize: r * 0.1, bevelThickness: r * 0.1, bevelSegments: 3 }), c, pos, [-Math.PI / 2, 0, yaw]);
}
export function beachBall(s, pos, r) {
  const T = s.T;
  for (let i = 0; i < 6; i++) s.add(new T.SphereGeometry(r, 12, 24, (i * Math.PI) / 3, Math.PI / 3), [PAL.white, TOY.red, PAL.white, TOY.blue, PAL.white, TOY.yellow][i], pos, [0.5, 0.4, 0.35]);
}
/** toy lorry */
export function lorry(s, pos, yaw, sc, c, c2) {
  const T = s.T;
  s.at(pos, [0, yaw, 0], sc, () => {
    s.add(rbox(0.16, 0.012, 0.06, 0.004), TOY.dark, [0, 0.024, 0]);
    s.add(rbox(0.045, 0.055, 0.062, 0.008), c, [0.056, 0.056, 0]);
    s.add(rbox(0.003, 0.022, 0.048, 0.001), 0xbfe8ff, [0.0795, 0.066, 0]);
    for (const e of [-1, 1]) {
      s.add(rbox(0.024, 0.02, 0.003, 0.001), 0xbfe8ff, [0.06, 0.066, e * 0.0312]);
      s.add(rbox(0.098, 0.034, 0.005, 0.002), c2, [-0.028, 0.05, e * 0.031]);
      for (const x of [-0.055, -0.015, 0.055]) {
        s.add(cyl(T, 0.0165, 0.0165, 0.014, 24), TOY.dark, [x, 0.0165, e * 0.031], [Math.PI / 2, 0, 0]);
        s.add(cyl(T, 0.008, 0.008, 0.016, 18), TOY.yellow, [x, 0.0165, e * 0.031], [Math.PI / 2, 0, 0]);
      }
    }
    for (const x of [-0.076, 0.02]) s.add(rbox(0.005, 0.034, 0.064, 0.002), c2, [x, 0.05, 0]);
    s.add(ball(T, 0.03, 20), SAND, [-0.028, 0.054, 0], null, [1.45, 0.75, 0.9]);
  });
}
/** rubber duck, facing +z, bottom at the origin */
export function duck(s, c = TOY.yellow) {
  const T = s.T;
  s.add(ball(T, 0.0185, 24), c, [0, 0.0145, 0], null, [0.92, 0.78, 1.15]);
  s.add(ball(T, 0.0075, 14), c, [0, 0.022, -0.019], [0.7, 0, 0], [0.9, 0.7, 1.5]);
  s.add(ball(T, 0.0125, 22), c, [0, 0.036, 0.0085]);
  s.add(ball(T, 0.0062, 14), TOY.orange, [0, 0.0335, 0.0205], null, [1.15, 0.45, 1]);
  for (const e of [-1, 1]) {
    s.add(ball(T, 0.003, 12), PAL.white, [e * 0.0062, 0.0395, 0.0178]);
    s.add(ball(T, 0.0018, 10), 0x1c1c28, [e * 0.0064, 0.0397, 0.0201]);
    s.add(ball(T, 0.009, 14), c, [e * 0.0165, 0.0165, -0.002], [0.25, 0, 0], [0.4, 0.7, 1.2]);
  }
}
/** mole in its hole: looks along +x; no higher than h */
export function mole(b, r, h, hat) {
  const T = b.T;
  const fur = 0x7a5a4c;
  b.add(cyl(T, r * 0.92, r, h * 0.62, 24), fur, [0, -h * 0.69, 0]);
  b.add(new T.SphereGeometry(r * 0.95, 24, 12, 0, 6.2832, 0, Math.PI / 2), fur, [0, -h * 0.4, 0], null, [1, 0.62, 1]);
  b.add(ball(T, r * 0.36, 14), 0xffb3a7, [r * 0.8, -h * 0.4, 0], null, [1.1, 0.8, 1]);
  b.add(ball(T, r * 0.17, 12), TOY.red, [r * 1.16, -h * 0.36, 0]);
  for (const e of [-1, 1]) {
    b.add(ball(T, r * 0.15, 10), 0x17131c, [r * 0.8, -h * 0.19, e * r * 0.34]);
    b.add(ball(T, r * 0.25, 12), 0xffb3a7, [r * 0.72, -h * 0.72, e * r * 0.66], null, [0.8, 1.1, 1]);
  }
  b.add(new T.SphereGeometry(r * 0.72, 22, 10, 0, 6.2832, 0, Math.PI / 2), hat, [-r * 0.12, -h * 0.17, 0], [0, 0, 0.12], [1, 0.42, 1]);
}
/** crab, looks along +x */
export function crab(b) {
  const T = b.T;
  b.add(ball(T, 0.014, 22), TOY.red, [0, 0.012, 0], null, [0.75, 0.62, 1.25]);
  for (const e of [-1, 1]) {
    rod(b, [0.006, 0.017, e * 0.006], [0.0075, 0.0255, e * 0.0065], 0.0012, TOY.red, 8);
    b.add(ball(T, 0.0034, 12), PAL.white, [0.008, 0.027, e * 0.0065]);
    b.add(ball(T, 0.0018, 10), 0x17131c, [0.0108, 0.0272, e * 0.0065]);
    rod(b, [0.004, 0.013, e * 0.015], [0.014, 0.017, e * 0.0135], 0.0021, TOY.red, 8);
    b.add(ball(T, 0.0062, 14), TOY.orange, [0.0185, 0.018, e * 0.011], null, [1.2, 0.8, 0.8]);
    for (const x of [-0.006, 0, 0.006]) rod(b, [x, 0.01, e * 0.014], [x * 1.5, 0, e * 0.023], 0.0013, TOY.red, 6);
  }
}
/** sails of a pinwheel, they face +z, middle at the origin */
export function sails(b, r, c, c2 = PAL.white) {
  const T = b.T;
  for (let i = 0; i < 4; i++) {
    const tri = new T.Shape([new T.Vector2(0, 0), new T.Vector2(r, 0), new T.Vector2(r * 0.72, r * 0.62)]);
    b.add(new T.ExtrudeGeometry(tri, { depth: 0.0012, bevelEnabled: false }), i % 2 ? c2 : c, [0, 0, 0], [0.16, 0, (i * Math.PI) / 2]);
  }
  b.add(ball(T, r * 0.16, 12), TOY.yellow, [0, 0, 0.002]);
}
