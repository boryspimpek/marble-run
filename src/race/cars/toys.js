// The vehicles of the town, built from primitives into a ToyBuilder; all drive along +x, wheels on y = 0. Units: metres.
import { PAL, rbox } from '../toon.js';
import { cyl, ball, wheel } from '../view/toys.js';
import { rod } from '../candy/toys.js';

export const PAINT = { red: 0xf0413c, blue: 0x2f8ff0, yellow: 0xffc928, green: 0x38b65a, orange: 0xff8a2b, pink: 0xff79b0, purple: 0x9560e6, teal: 0x22b8b0, dark: 0x3a3f52, glass: 0xaee6f7, steel: 0xdfe5ef };
export const MIX = [PAINT.red, PAINT.blue, PAINT.yellow, PAINT.green, PAINT.orange, PAINT.purple, PAINT.teal, PAINT.pink];

/** tractor, 46 mm long at s = 1 */
export function tractor(b, pos, rot, color, s = 1) {
  const T = b.T;
  b.at(pos, rot, s, () => {
    b.add(rbox(0.024, 0.012, 0.0135, 0.003), color, [0.009, 0.0165, 0]);
    b.add(rbox(0.0035, 0.0095, 0.0115, 0.001), PAINT.dark, [0.0212, 0.0165, 0]);
    b.add(rbox(0.017, 0.007, 0.016, 0.002), color, [-0.0095, 0.0135, 0]);
    b.add(rbox(0.013, 0.0125, 0.014, 0.002), PAINT.glass, [-0.0095, 0.0235, 0]);
    b.add(rbox(0.0165, 0.003, 0.0175, 0.0012), color, [-0.0095, 0.031, 0]);
    b.add(cyl(T, 0.0013, 0.0013, 0.013, 10), PAINT.dark, [0.012, 0.028, 0.003]);
    for (const e of [-1, 1]) {
      wheel(b, [-0.0105, 0.0108, e * 0.0118], 0.0108, 0.0062, PAINT.yellow);
      wheel(b, [0.0145, 0.0066, e * 0.0105], 0.0066, 0.0048, PAINT.yellow);
      b.add(rbox(0.019, 0.0022, 0.0062, 0.001), color, [-0.0105, 0.0232, e * 0.0108]);
    }
  });
}
/** the big dustcart: container with its top at y = top (the track runs through it), cab in front */
export function dustcart(b, s, { x0, x1, z, w, top }) {
  const T = b.T;
  const l = x1 - x0;
  const m = (x0 + x1) / 2;
  const hb = top - 0.085;
  s.add(rbox(l, hb, w, 0.012), PAINT.green, [m, 0.085 + hb / 2, z]);
  for (let i = 0; i < 5; i++) for (const e of [-1, 1]) s.add(rbox(0.012, hb * 0.82, 0.006, 0.002), 0x2c9a4b, [x0 + ((i + 0.5) / 5) * l, 0.085 + hb / 2, z + e * (w / 2 + 0.001)]);
  for (const e of [-1, 1]) {
    s.add(rbox(l * 0.98, 0.018, 0.005, 0.002), PAL.white, [m, 0.085 + hb * 0.5, z + e * (w / 2 + 0.005)]);
    // three arrows in a ring
    for (let i = 0; i < 3; i++) {
      const a = (i * 2 * Math.PI) / 3 + 0.5;
      b.add(new T.TorusGeometry(0.034, 0.006, 8, 16, 1.45), PAL.white, [m, 0.085 + hb * 0.5, z + e * (w / 2 + 0.0075)], [0, 0, a], [1, 1, 0.5]);
      b.add(cyl(T, 0.0005, 0.0125, 0.018, 3), PAL.white, [m + Math.cos(a + 1.62) * 0.034, 0.085 + hb * 0.5 + Math.sin(a + 1.62) * 0.034, z + e * (w / 2 + 0.0075)], [0, 0, a + 1.62], [1, 1, 0.3]);
    }
  }
  s.add(rbox(l + 0.14, 0.03, w * 0.7, 0.006), PAINT.dark, [m + 0.06, 0.07, z]);
  const cx = x1 + 0.068;
  s.add(rbox(0.115, 0.15, w * 0.98, 0.018), PAINT.orange, [cx, 0.145, z]);
  s.add(rbox(0.006, 0.062, w * 0.82, 0.003), PAINT.glass, [cx + 0.056, 0.172, z]);
  for (const e of [-1, 1]) {
    s.add(rbox(0.066, 0.055, 0.005, 0.003), PAINT.glass, [cx + 0.008, 0.173, z + e * w * 0.49]);
    b.add(ball(T, 0.0105, 16), PAINT.yellow, [cx + 0.057, 0.1, z + e * w * 0.35], null, [0.5, 1, 1]);
    for (const x of [x0 + 0.05, x0 + 0.125, cx]) wheel(s, [x, 0.038, z + e * w * 0.44], 0.038, 0.026, PAINT.yellow);
  }
  s.add(rbox(0.008, 0.02, w * 0.9, 0.003), PAINT.steel, [cx + 0.058, 0.072, z]);
  // rails of the lift
  for (const e of [-1, 1]) s.add(rbox(0.008, top - 0.1, 0.01, 0.002), PAINT.steel, [x0 - 0.006, 0.1 + (top - 0.1) / 2, z + e * 0.03]);
}
/** the big fire engine; origin: middle of its turntable on the ground, the cab lies towards +x, deck at height h */
export function fireEngine(b, s, pos, rot, h) {
  const T = b.T;
  for (const k of [b, s])
    k.at(pos, rot, 1, () => {
      if (k === b) {
        for (const e of [-1, 1]) {
          b.add(ball(T, 0.0095, 16), PAINT.yellow, [0.327, 0.062, e * 0.045], null, [0.5, 1, 1]);
          b.add(rbox(0.4, 0.01, 0.003, 0.001), PAL.white, [0.085, 0.088, e * 0.0665]);
          // hose reel, lockers
          b.add(cyl(T, 0.021, 0.021, 0.004, 24), PAINT.steel, [-0.06, 0.062, e * 0.0665], [Math.PI / 2, 0, 0]);
          b.add(new T.TorusGeometry(0.013, 0.005, 8, 22), PAINT.yellow, [-0.06, 0.062, e * 0.0685]);
        }
        return;
      }
      s.add(rbox(0.36, h - 0.05, 0.13, 0.01), PAINT.red, [0.06, 0.035 + (h - 0.05) / 2, 0]);
      s.add(rbox(0.1, h - 0.03, 0.132, 0.016), PAINT.red, [0.276, 0.035 + (h - 0.03) / 2, 0]);
      s.add(rbox(0.005, 0.045, 0.108, 0.002), PAINT.glass, [0.3255, h * 0.72, 0]);
      s.add(rbox(0.008, 0.02, 0.12, 0.003), PAINT.steel, [0.328, 0.036, 0]);
      for (const e of [-1, 1]) {
        s.add(rbox(0.056, 0.042, 0.004, 0.002), PAINT.glass, [0.285, h * 0.72, e * 0.0658]);
        for (let i = 0; i < 3; i++) s.add(rbox(0.056, 0.045, 0.004, 0.002), PAINT.steel, [0.02 + i * 0.07, 0.063, e * 0.0645]);
        for (const x of [-0.065, 0.02, 0.265]) wheel(s, [x, 0.03, e * 0.06], 0.03, 0.02, PAINT.yellow);
      }
      s.add(cyl(T, 0.05, 0.054, 0.022, 34), PAINT.steel, [0, h + 0.002, 0]);
    });
}
/** breakdown lorry without its bed; origin on the ground below the middle of the bed */
export function breakdown(b, floor, { l, w }) {
  const T = b.T;
  const cx = l / 2 + 0.062;
  b.add(rbox(l + 0.12, 0.016, w * 0.6, 0.004), PAINT.dark, [0.045, floor - 0.038, 0]);
  b.add(rbox(0.088, 0.1, w + 0.006, 0.014), PAINT.yellow, [cx, 0.09, 0]);
  b.add(rbox(0.006, 0.036, w * 0.84, 0.002), PAINT.glass, [cx + 0.043, 0.108, 0]);
  b.add(rbox(0.008, 0.018, w * 0.95, 0.003), PAINT.steel, [cx + 0.044, 0.042, 0]);
  for (const e of [-1, 1]) {
    b.add(rbox(0.05, 0.034, 0.004, 0.002), PAINT.glass, [cx + 0.006, 0.108, e * (w / 2 + 0.003)]);
    b.add(ball(T, 0.0075, 14), PAL.white, [cx + 0.0445, 0.066, e * w * 0.36], null, [0.5, 1, 1]);
    for (const x of [-l * 0.3, l * 0.12, cx]) wheel(b, [x, 0.024, e * w * 0.45], 0.024, 0.018, PAINT.red);
    b.add(rbox(0.004, 0.01, 0.012, 0.001), PAINT.red, [-l / 2 - 0.004, floor - 0.036, e * w * 0.24]);
  }
  for (let i = 0; i < 6; i++) b.add(rbox(0.0045, 0.012, w / 6, 0.001), i % 2 ? PAL.white : PAINT.red, [-l / 2 + 0.002, floor - 0.02, ((i + 0.5) / 6 - 0.5) * w]);
}
/** digger: tracks (do not turn) */
export function tracks(b) {
  for (const e of [-1, 1]) {
    b.add(rbox(0.062, 0.013, 0.015, 0.006), PAINT.dark, [0, 0.0068, e * 0.0235]);
    for (let i = 0; i < 4; i++) b.add(cyl(b.T, 0.0044, 0.0044, 0.0165, 12), PAINT.orange, [(i - 1.5) * 0.0135, 0.0068, e * 0.0235], [Math.PI / 2, 0, 0]);
  }
}
/** … and what turns: cab, arm, bucket `reach` away on the ground */
export function digger(b, reach) {
  b.add(cyl(b.T, 0.026, 0.028, 0.009, 24), PAINT.dark, [0, 0.0165, 0]);
  b.add(rbox(0.066, 0.019, 0.05, 0.006), PAINT.yellow, [-0.006, 0.0285, 0]);
  b.add(rbox(0.02, 0.018, 0.05, 0.007), PAINT.orange, [-0.032, 0.0325, 0]);
  b.add(rbox(0.028, 0.031, 0.024, 0.004), PAINT.yellow, [0.008, 0.05, 0.012]);
  b.add(rbox(0.0288, 0.0165, 0.018, 0.002), PAINT.glass, [0.008, 0.0535, 0.012]);
  b.add(rbox(0.021, 0.0165, 0.0248, 0.002), PAINT.glass, [0.008, 0.0535, 0.012]);
  b.add(rbox(0.033, 0.004, 0.028, 0.002), PAINT.orange, [0.008, 0.067, 0.012]);
  const p = [[0.016, 0.038], [0.06, 0.094], [reach - 0.006, 0.034]];
  for (let i = 0; i < 2; i++) {
    const [u, v] = [p[i], p[i + 1]];
    const d = [v[0] - u[0], v[1] - u[1]];
    b.add(rbox(Math.hypot(...d) + 0.008, 0.0115, 0.0105, 0.003), PAINT.yellow, [(u[0] + v[0]) / 2, (u[1] + v[1]) / 2, -0.012], [0, 0, Math.atan2(d[1], d[0])]);
    b.add(cyl(b.T, 0.0058, 0.0058, 0.0135, 16), PAINT.dark, [v[0], v[1], -0.012], [Math.PI / 2, 0, 0]);
  }
  b.add(rbox(0.034, 0.026, 0.04, 0.005), PAINT.orange, [reach, 0.0145, 0]);
  b.add(rbox(0.026, 0.004, 0.033, 0.001), PAINT.dark, [reach + 0.001, 0.0265, 0]);
  for (let i = 0; i < 4; i++) b.add(rbox(0.008, 0.005, 0.0055, 0.001), PAINT.steel, [reach + 0.018, 0.005, (i - 1.5) * 0.0105]);
}
/** road sign: 0 – stop, 1 – warning, 2 – parking */
export function sign(b, pos, yaw, kind, s = 1) {
  const T = b.T;
  b.at(pos, [0, yaw, 0], s, () => {
    rod(b, [0, 0, 0], [0, 0.085, 0], 0.0026, PAINT.steel, 10);
    const r = [Math.PI / 2, kind === 0 ? Math.PI / 8 : 0, 0];
    if (kind === 1) {
      b.add(cyl(T, 0.021, 0.021, 0.0035, 3), PAINT.red, [0, 0.094, 0.003], [Math.PI / 2, Math.PI, 0]);
      b.add(cyl(T, 0.014, 0.014, 0.0045, 3), PAINT.yellow, [0, 0.094, 0.003], [Math.PI / 2, Math.PI, 0]);
    } else if (kind === 2) b.add(rbox(0.034, 0.034, 0.004, 0.003), PAINT.blue, [0, 0.095, 0.003]);
    else b.add(cyl(T, 0.02, 0.02, 0.0035, 8), PAINT.red, [0, 0.095, 0.003], r);
    if (kind !== 1) b.add(rbox(0.021, 0.0055, 0.006, 0.001), PAL.white, [0, 0.095, 0.003]);
  });
}
/** block of flats with windows */
export function flats(b, pos, yaw, [w, h, d], wall, roof) {
  b.at(pos, [0, yaw, 0], 1, () => {
    b.add(rbox(w, h, d, 0.005), wall, [0, h / 2, 0]);
    b.add(rbox(w * 1.06, 0.016, d * 1.06, 0.005), roof, [0, h + 0.006, 0]);
    b.add(rbox(w * 0.3, 0.02, d * 0.3, 0.004), roof, [w * 0.15, h + 0.022, 0]);
    const n = Math.max(2, Math.round(w / 0.045));
    const m = Math.max(2, Math.round(h / 0.05));
    for (let j = 0; j < m; j++)
      for (let i = 0; i < n; i++)
        for (const e of [-1, 1]) {
          const door = j === 0 && i === Math.floor(n / 2);
          b.add(rbox((w / n) * 0.55, door ? 0.034 : 0.024, 0.004, 0.0015), door ? PAINT.dark : PAINT.glass, [((i + 0.5) / n - 0.5) * w * 0.92, door ? 0.018 : ((j + 0.55) / m) * h, (e * d) / 2]);
          if (i === 0) b.add(rbox(0.004, 0.024, d * 0.3, 0.0015), PAINT.glass, [(e * w) / 2, ((j + 0.55) / m) * h, 0]);
        }
  });
}
