// Winter toys built from primitives into a ToyBuilder (one merged mesh per builder), like view/toys.js. Units: metres.
import { PAL, rbox } from '../../toon.js';
import { cyl, ball } from '../../view/toys.js';

export const SNOW = 0xf7faff;
export const SNOW2 = 0xdfe8f8;
export const FIR = [0x2f8f5b, 0x3fae66];
export const GOLD = 0xffc93a;

/** snowman, bottom ball radius r (stands at pos on its base); heading +x */
export function snowman(b, pos, r, k = 0, rot = null) {
  const T = b.T;
  const scarf = [PAL.red, PAL.blue, PAL.green, PAL.purple, PAL.orange][k % 5];
  b.at(pos, rot, r / 0.0155, () => {
    b.add(ball(T, 0.0155, 22), SNOW, [0, 0.0155, 0]);
    b.add(ball(T, 0.0115, 20), SNOW, [0, 0.0395, 0]);
    b.add(ball(T, 0.0085, 18), SNOW, [0, 0.0565, 0]);
    b.add(cyl(T, 0.0016, 0.0002, 0.011, 10), PAL.orange, [0.0135, 0.0565, 0], [0, 0, -Math.PI / 2]); // carrot
    for (const z of [-0.0032, 0.0032]) b.add(ball(T, 0.0012, 8), 0x2a2238, [0.0074, 0.0595, z]);
    for (const y of [0.034, 0.041, 0.048]) b.add(ball(T, 0.0013, 8), 0x2a2238, [0.0113 - Math.abs(y - 0.041) * 0.3, y, 0]);
    b.add(cyl(T, 0.0098, 0.0098, 0.004, 20), scarf, [0, 0.0488, 0]);
    b.add(rbox(0.004, 0.012, 0.005, 0.0015), scarf, [0.004, 0.044, 0.0075], [0.3, 0, 0.2]);
    if (k % 3 === 0) {
      b.add(cyl(T, 0.0095, 0.0095, 0.0015, 18), 0x2c2a38, [0, 0.0635, 0]); // top hat
      b.add(cyl(T, 0.0062, 0.0062, 0.009, 18), 0x2c2a38, [0, 0.068, 0]);
      b.add(cyl(T, 0.0064, 0.0064, 0.002, 18), PAL.red, [0, 0.065, 0]);
    } else {
      b.add(ball(T, 0.0074, 16), scarf, [0, 0.0615, 0], null, [1, 0.85, 1]); // bobble hat
      b.add(ball(T, 0.0028, 10), PAL.white, [0, 0.0688, 0]);
    }
    for (const z of [-1, 1]) b.add(cyl(T, 0.0007, 0.0006, 0.018, 6), 0x7a4a2a, [0, 0.042, z * 0.016], [z * 1.0, 0, 0]); // twig arms
  });
}

/** fir tree: trunk and stacked cones with snow caps, ~0.1·s high */
export function fir(b, pos, s = 1, snowy = true) {
  const T = b.T;
  const k = Math.abs(Math.sin(pos[0] * 91.7 + pos[2] * 47.3));
  b.at(pos, [0, k * 6, 0], s, () => {
    b.add(cyl(T, 0.0045, 0.006, 0.026, 10), PAL.woodDark, [0, 0.013, 0]);
    for (let i = 0; i < 4; i++) {
      const r = 0.027 - i * 0.0055;
      b.add(cyl(T, 0.0012, r, 0.028, 20), FIR[i % 2], [0, 0.03 + i * 0.015, 0]);
      if (snowy) b.add(cyl(T, 0.0012, r * 0.62, 0.012, 20), SNOW, [0, 0.0385 + i * 0.015, 0]);
    }
  });
}

/** reindeer, heading +x, standing on pos; nose – red for Rudolph */
export function reindeer(b, pos, rot, nose = 0x2a2238) {
  const T = b.T;
  const fur = 0xa8693a;
  b.at(pos, rot, 1, () => {
    b.add(rbox(0.05, 0.02, 0.022, 0.009), fur, [0, 0.03, 0]);
    b.add(rbox(0.016, 0.014, 0.0222, 0.005), 0xf1d9b5, [0.014, 0.026, 0]);
    for (const x of [-0.017, 0.017]) for (const z of [-0.007, 0.007]) {
      b.add(cyl(T, 0.0028, 0.0024, 0.022, 8), fur, [x, 0.011, z]);
      b.add(cyl(T, 0.003, 0.003, 0.003, 8), 0x3b2a2a, [x, 0.0015, z]);
    }
    b.add(rbox(0.012, 0.022, 0.012, 0.005), fur, [0.024, 0.044, 0], [0, 0, -0.4]); // neck
    b.add(rbox(0.022, 0.012, 0.013, 0.005), fur, [0.034, 0.056, 0]);
    b.add(ball(T, 0.0042, 12), nose, [0.046, 0.056, 0]);
    for (const z of [-1, 1]) {
      b.add(ball(T, 0.0016, 8), 0x2a2238, [0.038, 0.06, z * 0.0062]);
      b.add(ball(T, 0.004, 8), fur, [0.028, 0.064, z * 0.008], null, [0.6, 1, 0.5]);
      b.add(cyl(T, 0.001, 0.0013, 0.018, 6), 0x6b4630, [0.03, 0.07, z * 0.006], [z * 0.35, 0, 0.2]); // antlers
      b.add(cyl(T, 0.0009, 0.0011, 0.009, 6), 0x6b4630, [0.034, 0.074, z * 0.009], [z * 0.9, 0, -0.4]);
    }
    b.add(rbox(0.03, 0.004, 0.024, 0.0015), PAL.red, [0, 0.041, 0]); // harness
    for (const z of [-1, 1]) b.add(ball(T, 0.0024, 8), GOLD, [0.008, 0.038, z * 0.012]);
  });
}

/** Santa's sleigh with Santa and his sack, heading +x */
export function sleigh(b, pos, rot) {
  const T = b.T;
  b.at(pos, rot, 1, () => {
    for (const z of [-0.015, 0.015]) {
      b.add(rbox(0.08, 0.003, 0.003, 0.0012), GOLD, [0, 0.003, z]); // runners
      b.add(new T.TorusGeometry(0.008, 0.0015, 6, 14, Math.PI), GOLD, [0.04, 0.011, z], [0, 0, -Math.PI / 2]);
      for (const x of [-0.025, 0.02]) b.add(cyl(T, 0.0012, 0.0012, 0.01, 6), GOLD, [x, 0.008, z]);
    }
    b.add(rbox(0.07, 0.02, 0.036, 0.006), PAL.red, [-0.004, 0.022, 0]);
    b.add(rbox(0.026, 0.024, 0.036, 0.006), PAL.red, [-0.028, 0.036, 0]);
    b.add(rbox(0.071, 0.003, 0.037, 0.001), GOLD, [-0.004, 0.032, 0]);
    // Santa
    b.add(ball(T, 0.011, 16), PAL.red, [-0.006, 0.038, 0], null, [1, 1.1, 1]);
    b.add(ball(T, 0.0068, 14), 0xffd9b0, [-0.004, 0.054, 0]);
    b.add(ball(T, 0.006, 12), PAL.white, [0.0, 0.05, 0], null, [0.8, 1, 1.1]); // beard
    b.add(cyl(T, 0.0005, 0.0066, 0.012, 14), PAL.red, [-0.005, 0.064, 0], [0, 0, 0.3]);
    b.add(ball(T, 0.0022, 8), PAL.white, [-0.008, 0.07, 0]);
    b.add(cyl(T, 0.0068, 0.0068, 0.002, 14), PAL.white, [-0.004, 0.059, 0]);
    b.add(ball(T, 0.013, 16), 0xa8693a, [-0.03, 0.05, 0.004], null, [1, 1.1, 0.95]); // the sack, with presents
    b.add(rbox(0.01, 0.01, 0.01, 0.002), PAL.blue, [-0.028, 0.064, -0.006], [0.3, 0.4, 0]);
    b.add(rbox(0.009, 0.009, 0.009, 0.002), PAL.yellow, [-0.034, 0.062, 0.008], [0, 0.2, 0.3]);
  });
}

/** penguin, heading +x */
export function penguin(b, pos, rot, s = 1, scarf = PAL.red) {
  const T = b.T;
  b.at(pos, rot, s, () => {
    b.add(ball(T, 0.011, 18), 0x2c2a38, [0, 0.014, 0], null, [0.9, 1.25, 0.95]);
    b.add(ball(T, 0.0085, 16), PAL.white, [0.0035, 0.0135, 0], null, [0.8, 1.2, 0.95]);
    b.add(ball(T, 0.0078, 16), 0x2c2a38, [0, 0.03, 0]);
    for (const z of [-1, 1]) {
      b.add(ball(T, 0.0015, 8), PAL.white, [0.0062, 0.032, z * 0.003]);
      b.add(ball(T, 0.0007, 6), 0x101018, [0.0074, 0.032, z * 0.003]);
      b.add(ball(T, 0.005, 10), 0x2c2a38, [-0.001, 0.016, z * 0.0105], [z * 0.3, 0, 0], [0.5, 1.4, 0.3]); // flippers
      b.add(rbox(0.008, 0.002, 0.0045, 0.001), PAL.orange, [0.003, 0.001, z * 0.004]);
    }
    b.add(cyl(T, 0.0001, 0.0024, 0.006, 8), PAL.orange, [0.0095, 0.029, 0], [0, 0, -Math.PI / 2]);
    b.add(cyl(T, 0.0075, 0.0078, 0.003, 14), scarf, [0, 0.023, 0]);
  });
}

/** candy cane post from y0 to y1, stripes twisting up */
export function cane(b, [x, y1, z], y0, r = 0.0085, seed = 0) {
  const T = b.T;
  const h = y1 - y0;
  const n = Math.max(2, Math.round(h / 0.016));
  for (let i = 0; i < n; i++) b.add(cyl(T, r, r, h / n, 14), i % 2 ? PAL.white : PAL.red, [x, y0 + (h * (i + 0.5)) / n, z], [0.09 * (i % 2 ? 1 : -1), seed, 0]);
  b.add(ball(T, r * 1.05, 12), PAL.white, [x, y1, z]);
}

/** present: box with a ribbon and a bow; origin = middle of its bottom */
export function present(b, pos, yaw, [w, h, d], color, ribbon) {
  const T = b.T;
  b.at(pos, [0, yaw, 0], 1, () => {
    b.add(rbox(w, h, d, Math.min(w, h, d) * 0.08), color, [0, h / 2, 0]);
    b.add(rbox(w * 0.16, h * 1.01, d * 1.01, 0.001), ribbon, [0, h / 2, 0]);
    b.add(rbox(w * 1.01, h * 1.01, d * 0.16, 0.001), ribbon, [0, h / 2, 0]);
    const s = Math.min(w, d) * 0.22;
    for (const e of [-1, 1]) b.add(ball(T, s, 12), ribbon, [e * s * 0.8, h + s * 0.35, 0], [0, 0, e * 0.6], [1, 0.55, 0.7]);
    b.add(ball(T, s * 0.4, 10), ribbon, [0, h + s * 0.25, 0]);
  });
}

/** jingle bell (hanging point at the origin, the ball below), with its red bow */
export function bell(b, rope, r) {
  const T = b.T;
  b.add(cyl(T, 0.0008, 0.0008, rope, 6), 0xd7c08f, [0, -rope / 2, 0]);
  b.add(ball(T, r, 22), GOLD, [0, -rope - r, 0]);
  b.add(rbox(r * 1.3, r * 0.22, 0.0016, 0.0006), 0x6b4a10, [0, -rope - r * 1.45, 0]); // the slit
  b.add(ball(T, r * 0.2, 8), 0x6b4a10, [0, -rope - r * 1.68, 0]);
  b.add(cyl(T, r * 0.3, r * 0.3, r * 0.3, 10), GOLD, [0, -rope + r * 0.05, 0]);
  for (const e of [-1, 1]) b.add(ball(T, r * 0.45, 10), PAL.red, [e * r * 0.45, -rope + r * 0.15, 0], [0, 0, e * 0.6], [1, 0.5, 0.45]);
}
