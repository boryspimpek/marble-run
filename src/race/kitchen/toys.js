// Things of the mad chef's kitchen, built from primitives into a ToyBuilder. Units: metres.
import { PAL, rbox } from '../toon.js';
import { cyl, ball } from '../view/toys.js';
import { rod } from '../candy/toys.js';

export const K = { red: 0xf0463c, blue: 0x3a8ff0, yellow: 0xffcb3a, green: 0x57b84a, orange: 0xff8d2e, pink: 0xff8fb4, teal: 0x2bb7ad, purple: 0x8a55c8, steel: 0xd9e1ec, steel2: 0xaab6c8, dark: 0x343a4c, wood: 0xd79a5c, wood2: 0xb87842, toast: 0xe0a050, crust: 0xa9682f, cream: 0xfff1d6, glass: 0xbfeaf5 };

const face = (b, [x, y, z], r, happy = true) => {
  const T = b.T;
  for (const e of [-1, 1]) {
    b.add(ball(T, r * 0.3, 14), PAL.white, [x + e * r * 0.36, y + r * 0.22, z]);
    b.add(ball(T, r * 0.16, 10), 0x22202c, [x + e * r * 0.34, y + r * 0.22, z + r * 0.21]);
  }
  if (happy) b.add(new T.TorusGeometry(r * 0.27, r * 0.065, 6, 14, Math.PI), 0x5a2030, [x, y - r * 0.08, z + r * 0.06], [0, 0, Math.PI]);
};
/** vegetables that watch, looking along +z, ~45 mm high */
export function veg(b, k) {
  const T = b.T;
  if (k === 0) {
    // tomato
    b.add(ball(T, 0.019, 24), K.red, [0, 0.0165, 0], null, [1.08, 0.88, 1.08]);
    for (let i = 0; i < 5; i++) b.add(cyl(T, 0.0004, 0.0045, 0.014, 5), K.green, [Math.cos(i * 1.257) * 0.0065, 0.0335, Math.sin(i * 1.257) * 0.0065], [Math.sin(i * 1.257) * 1.3, 0, -Math.cos(i * 1.257) * 1.3], [1, 1, 0.5]);
    face(b, [0, 0.0175, 0.0178], 0.014);
  } else if (k === 1) {
    // carrot
    b.add(cyl(T, 0.0135, 0.0035, 0.042, 18), K.orange, [0, 0.0215, 0]);
    b.add(ball(T, 0.0135, 18), K.orange, [0, 0.0425, 0], null, [1, 0.55, 1]);
    for (let i = 0; i < 5; i++) b.add(cyl(T, 0.0006, 0.0034, 0.026, 6), K.green, [Math.cos(i * 1.257) * 0.0045, 0.06, Math.sin(i * 1.257) * 0.0045], [Math.sin(i * 1.257) * 0.4, 0, -Math.cos(i * 1.257) * 0.4]);
    face(b, [0, 0.034, 0.0108], 0.0125);
  } else if (k === 2) {
    // egg in a cup
    b.add(ball(T, 0.0155, 22), K.cream, [0, 0.0315, 0], null, [1, 1.3, 1]);
    b.add(cyl(T, 0.0165, 0.0085, 0.0165, 22), K.blue, [0, 0.0185, 0]);
    b.add(cyl(T, 0.006, 0.013, 0.011, 18), K.blue, [0, 0.0055, 0]);
    face(b, [0, 0.0375, 0.0138], 0.0125);
  } else if (k === 3) {
    // mushroom
    b.add(cyl(T, 0.0085, 0.0115, 0.026, 18), K.cream, [0, 0.013, 0]);
    b.add(new T.SphereGeometry(0.0205, 24, 12, 0, Math.PI * 2, 0, Math.PI * 0.55), 0xc98a5a, [0, 0.0245, 0], null, [1, 0.85, 1]);
    b.add(cyl(T, 0.0198, 0.017, 0.003, 22), K.cream, [0, 0.0222, 0]);
    face(b, [0, 0.0125, 0.0092], 0.011);
  } else {
    // aubergine
    b.add(ball(T, 0.0165, 22), K.purple, [0, 0.0165, 0], null, [1, 1, 1]);
    b.add(ball(T, 0.0118, 20), K.purple, [0.001, 0.0345, 0], null, [1, 1.25, 1]);
    b.add(cyl(T, 0.0035, 0.0105, 0.006, 8), K.green, [0.0015, 0.0485, 0]);
    rod(b, [0.0015, 0.049, 0], [0.004, 0.0585, 0], 0.0022, K.green, 8);
    face(b, [0, 0.0235, 0.0148], 0.013);
  }
}
/** jar with a lid; content colour */
export function jar(b, g, pos, c, lid = K.red, s = 1) {
  b.at(pos, null, s, () => {
    b.add(cyl(b.T, 0.034, 0.034, 0.07, 26), c, [0, 0.036, 0]);
    b.add(cyl(b.T, 0.0348, 0.0348, 0.022, 26), PAL.white, [0, 0.036, 0]);
    b.add(cyl(b.T, 0.031, 0.034, 0.008, 26), K.glass, [0, 0.0745, 0]);
    b.add(cyl(b.T, 0.033, 0.033, 0.016, 26), lid, [0, 0.086, 0]);
  });
  void g;
}
export function tin(b, [x, y, z], r, h, c, c2 = PAL.white) {
  b.add(cyl(b.T, r, r, h, 28), K.steel, [x, y + h / 2, z]);
  b.add(cyl(b.T, r * 1.015, r * 1.015, h * 0.8, 28), c, [x, y + h / 2, z]);
  b.add(cyl(b.T, r * 1.03, r * 1.03, h * 0.28, 28), c2, [x, y + h / 2, z]);
}
export function bottle(b, pos, c, cap, s = 1) {
  const T = b.T;
  b.at(pos, null, s, () => {
    b.add(cyl(T, 0.024, 0.024, 0.1, 22), c, [0, 0.05, 0]);
    b.add(cyl(T, 0.0095, 0.024, 0.026, 22), c, [0, 0.113, 0]);
    b.add(cyl(T, 0.0085, 0.0095, 0.034, 16), c, [0, 0.142, 0]);
    b.add(cyl(T, 0.0105, 0.0105, 0.013, 16), cap, [0, 0.163, 0]);
    b.add(cyl(T, 0.0245, 0.0245, 0.044, 22), K.cream, [0, 0.052, 0]);
  });
}
export function fruit(b, pos, k) {
  const T = b.T;
  if (k === 0) {
    b.add(ball(T, 0.028, 22), K.red, [pos[0], pos[1] + 0.025, pos[2]], null, [1, 0.92, 1]);
    rod(b, [pos[0], pos[1] + 0.046, pos[2]], [pos[0] + 0.004, pos[1] + 0.062, pos[2]], 0.002, K.wood2, 8);
    b.add(ball(T, 0.008, 10), K.green, [pos[0] + 0.012, pos[1] + 0.057, pos[2]], [0, 0, 0.5], [1.3, 0.3, 0.7]);
  } else if (k === 1) b.add(ball(T, 0.027, 22), K.orange, [pos[0], pos[1] + 0.026, pos[2]]);
  else if (k === 2) {
    b.add(ball(T, 0.021, 20), K.yellow, [pos[0], pos[1] + 0.019, pos[2]], null, [1.35, 0.95, 0.95]);
    b.add(ball(T, 0.007, 10), K.yellow, [pos[0] + 0.029, pos[1] + 0.019, pos[2]]);
  } else {
    for (let i = 0; i < 9; i++) b.add(ball(T, 0.0105, 12), K.purple, [pos[0] + Math.cos(i * 2.4) * 0.016 * (1 - (i > 5 ? 0.6 : 0)), pos[1] + 0.01 + (i > 5 ? 0.016 : 0), pos[2] + Math.sin(i * 2.4) * 0.016]);
  }
}
/** the chef's head, looks along +z; the origin is between his eyes */
export function chefHead(b) {
  const T = b.T;
  const skin = 0xffc9a0;
  b.add(ball(T, 0.115, 34), skin, [0, -0.01, 0], null, [1, 1.08, 0.95]);
  for (const e of [-1, 1]) {
    b.add(ball(T, 0.036, 24), PAL.white, [e * 0.04, 0.018, 0.09]);
    b.add(ball(T, e > 0 ? 0.016 : 0.011, 16), 0x2a2438, [e * 0.038, 0.016, 0.118]);
    b.add(rbox(0.06, 0.015, 0.018, 0.006), 0x5a3426, [e * 0.044, 0.07, 0.092], [0, 0, e * 0.34]);
    b.add(ball(T, 0.028, 18), 0xff9f8a, [e * 0.075, -0.035, 0.074], null, [1, 0.8, 0.6]);
    b.add(ball(T, 0.028, 16), skin, [e * 0.115, 0, 0], null, [0.55, 1, 0.8]);
    // moustache
    for (let i = 0; i < 4; i++) b.add(ball(T, 0.021 - i * 0.0042, 14), 0x5a3426, [e * (0.016 + i * 0.02), -0.052 + i * i * 0.0036, 0.1 - i * 0.008]);
  }
  b.add(ball(T, 0.026, 20), 0xffab84, [0, -0.02, 0.117]);
  b.add(ball(T, 0.02, 16), 0x8a2a3a, [0, -0.085, 0.086], null, [1.3, 0.7, 0.5]);
  b.add(cyl(T, 0.1, 0.1, 0.08, 34), PAL.white, [0, 0.12, -0.01]);
  for (let i = 0; i < 7; i++) b.add(ball(T, 0.066, 22), PAL.white, [Math.cos(i * 0.9) * 0.072, 0.2 + 0.01 * Math.sin(i * 2), -0.01 + Math.sin(i * 0.9) * 0.072]);
  b.add(ball(T, 0.088, 22), PAL.white, [0, 0.235, -0.01]);
}
