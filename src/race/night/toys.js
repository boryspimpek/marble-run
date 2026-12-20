// Toys of the night forest, built from primitives into a ToyBuilder (as view/toys.js): the animals, lanterns, the tent and
// the shell of the great tree.
import { PAL, rbox } from '../toon.js';
import { cyl, ball } from '../view/toys.js';

export const ROPE = 0xe9cf9a;
export const BARK = 0x8a5a38;
export const BARK2 = 0x9d6a42;
export const WOODS = [0xefbd7c, 0xd99f5f, 0xc98a4d, 0xe6ae6c];

/** round bar from p to q */
export function rod(b, p, q, r, color, n = 10) {
  const T = b.T;
  const v = new T.Vector3(...q).sub(new T.Vector3(...p));
  b.add(cyl(T, 1, 1, 1, n), color, p.map((x, i) => (x + q[i]) / 2), new T.Quaternion().setFromUnitVectors(new T.Vector3(0, 1, 0), v.clone().normalize()), [r, v.length(), r]);
}

const KINDS = {
  fox: { fur: 0xf07a32, light: 0xfdf3e2, ear: 'point', tail: 'bushy' },
  bunny: { fur: 0xd9d3e6, light: 0xffffff, ear: 'long', tail: 'dot' },
  bear: { fur: 0xa06a3f, light: 0xeccb98, ear: 'round', tail: 'dot' },
  hedgehog: { fur: 0xf0cf9d, light: 0xffe7c2, ear: 'round', spikes: 0x7a5034 },
  frog: { fur: 0x5cc25a, light: 0xd9f2a6, ear: 'eyes' },
  badger: { fur: 0x6d7288, light: 0xfbf7ee, ear: 'round', stripe: 1, tail: 'dot' },
};
/** a sitting animal, 1 unit of s = 0.05 m tall, looking towards +x */
export function animal(b, kind, pos, yaw = 0, s = 1) {
  const T = b.T;
  const k = KINDS[kind];
  b.at(pos, [0, yaw, 0], s, () => {
    b.add(ball(T, 0.013, 22), k.fur, [0, 0.013, 0], null, [0.95, 1.1, 1]);
    b.add(ball(T, 0.01, 18), k.light, [0.0045, 0.0125, 0], null, [0.9, 1.05, 0.85]);
    for (const e of [-1, 1]) {
      b.add(ball(T, 0.0045, 12), k.fur, [0.012, 0.003, e * 0.0075], null, [1.4, 0.75, 1]);
      b.add(ball(T, 0.0036, 12), k.fur, [0.009, 0.0165, e * 0.0105], [0, 0, -0.6], [0.9, 1.6, 0.9]);
    }
    b.add(ball(T, 0.0125, 24), k.fur, [0.0015, 0.034, 0], null, [0.98, 0.92, 1.08]);
    b.add(ball(T, 0.0065, 16), k.light, [0.0105, 0.031, 0], null, [0.95, 0.75, 1.1]);
    b.add(ball(T, 0.002, 10), 0x2b2030, [0.0165, 0.0325, 0], null, [0.8, 0.8, 1.2]);
    if (k.ear !== 'eyes')
      for (const e of [-1, 1]) {
        b.add(ball(T, 0.0019, 10), 0x1d1626, [0.0122, 0.0372, e * 0.0052]);
        b.add(ball(T, 0.0007, 8), PAL.white, [0.0138, 0.0381, e * 0.0048]);
      }
    for (const e of [-1, 1]) {
      if (k.ear === 'point') b.add(cyl(T, 0.0004, 0.005, 0.0115, 4), k.fur, [0, 0.0475, e * 0.0075], [e * 0.2, 0, 0]), b.add(cyl(T, 0.0004, 0.0032, 0.0075, 4), k.light, [0.0018, 0.0465, e * 0.0075], [e * 0.2, 0, 0]);
      else if (k.ear === 'long') b.add(ball(T, 0.004, 14), k.fur, [-0.001, 0.0535, e * 0.0055], [e * 0.16, 0, 0], [0.6, 2.9, 1]), b.add(ball(T, 0.0027, 12), PAL.pink, [0.0008, 0.0535, e * 0.0055], [e * 0.16, 0, 0], [0.5, 2.9, 1]);
      else if (k.ear === 'round') b.add(ball(T, 0.0042, 14), k.fur, [0, 0.0445, e * 0.0092], null, [0.6, 1, 1]), b.add(ball(T, 0.0026, 12), k.light, [0.0018, 0.0445, e * 0.0092], null, [0.5, 1, 1]);
      else b.add(ball(T, 0.0052, 14), k.fur, [0.005, 0.0445, e * 0.007]), b.add(ball(T, 0.0036, 12), PAL.white, [0.0078, 0.0457, e * 0.0074]), b.add(ball(T, 0.002, 10), 0x1d1626, [0.0103, 0.0461, e * 0.0074]);
      if (k.stripe) b.add(ball(T, 0.0035, 12), 0x2c2a38, [0.007, 0.0395, e * 0.0053], [0, 0, 0.7], [1.5, 0.4, 0.7]);
    }
    if (k.tail === 'bushy') b.add(ball(T, 0.007, 16), k.fur, [-0.0155, 0.011, 0.005], [0, 0, 0.7], [0.85, 1.8, 0.85]), b.add(ball(T, 0.0045, 12), k.light, [-0.0225, 0.0205, 0.005]);
    if (k.tail === 'dot') b.add(ball(T, 0.0042, 12), k.light, [-0.0135, 0.008, 0]);
    if (k.spikes) {
      b.add(ball(T, 0.0155, 20), k.spikes, [-0.0055, 0.017, 0], null, [0.75, 1.15, 1.02]);
      b.add(ball(T, 0.0125, 20), k.spikes, [-0.0035, 0.037, 0], null, [0.85, 0.95, 1.06]);
      for (let i = 0; i < 26; i++) {
        const y = 0.006 + (i / 26) * 0.041;
        const a = Math.PI + Math.sin(i * 2.4) * 1.25;
        const r = y > 0.028 ? 0.0105 : 0.0125;
        b.add(cyl(T, 0.0001, 0.0021, 0.0075, 6), i % 2 ? 0x93643f : k.spikes, [-0.004 + Math.cos(a) * r, y, Math.sin(a) * r], new T.Quaternion().setFromUnitVectors(new T.Vector3(0, 1, 0), new T.Vector3(Math.cos(a), 0.45, Math.sin(a)).normalize()));
      }
    }
  });
}

/** lantern: the frame goes to b, the light (glowing) to g; pos = its top ring */
export function lantern(b, g, pos, s = 1, color = 0xffc65a) {
  const T = b.T;
  b.at(pos, null, s, () => {
    b.add(new T.TorusGeometry(0.0032, 0.0008, 8, 16), PAL.dark, [0, -0.0015, 0]);
    b.add(cyl(T, 0.002, 0.0085, 0.0055, 16), PAL.dark, [0, -0.0065, 0]);
    b.add(cyl(T, 0.0078, 0.0078, 0.0028, 16), PAL.dark, [0, -0.0255, 0]);
    for (let i = 0; i < 4; i++) b.add(cyl(T, 0.0007, 0.0007, 0.016, 6), PAL.dark, [Math.cos(i * 1.571 + 0.785) * 0.0068, -0.0165, Math.sin(i * 1.571 + 0.785) * 0.0068]);
  });
  g.at(pos, null, s, () => g.add(cyl(T, 0.0055, 0.0055, 0.015, 16), color, [0, -0.0165, 0]));
}

/** a little tent, the open end towards +x */
export function tent(b, g, pos, yaw, s = 1) {
  const T = b.T;
  b.at(pos, [0, yaw, 0], s, () => {
    const w = 0.12;
    const h = 0.13;
    const l = Math.hypot(w, h);
    for (const e of [-1, 1])
      for (let i = 0; i < 5; i++) b.add(rbox(0.0405, l + 0.008, 0.004, 0.0015), i % 2 ? PAL.cream : PAL.orange, [(i - 2) * 0.04, h / 2, (e * w) / 2], [e * -Math.atan2(w, h), 0, 0]);
    b.add(cyl(T, 0.003, 0.003, 0.23, 10), WOODS[2], [0, h + 0.004, 0], [0, 0, Math.PI / 2]);
    for (const x of [-0.1, 0.1]) for (const e of [-1, 1]) rod(b, [x, 0, e * w * 1.02], [x, h + 0.022, -e * 0.012], 0.003, WOODS[1]);
    for (let i = 0; i < 7; i++) b.add(cyl(T, 0.009, 0.0004, 0.014, 3), [PAL.red, PAL.yellow, PAL.teal, PAL.blue][i % 4], [0.104, 0.104 - Math.abs(i - 3) * 0.026, (i - 3) * 0.024], [0, 0, 0], [0.12, 1, 1]);
  });
  g.at(pos, [0, yaw, 0], s, () => {
    const sh = new T.Shape([new T.Vector2(-0.1, 0.002), new T.Vector2(0.1, 0.002), new T.Vector2(0, 0.112)]);
    g.add(new T.ShapeGeometry(sh), 0xffb04a, [-0.06, 0, 0], [0, Math.PI / 2, 0]);
  });
}

/**
 * Shell of the great tree as one surface: a bark cylinder with spreading roots and three round openings – the hollow at the
 * front (angle 0 = +z), the way in and the way out on the side the marbles come from. Returns geometries { bark, inner, rim }.
 */
export function treeShell(THREE, { R, wall, top, holes }) {
  const cols = 360;
  const rows = [26, 20, 16]; // rings between: bottom–first opening, first–second, second–top
  const wrap = (a) => Math.atan2(Math.sin(a), Math.cos(a));
  const span = (h, a) => {
    const u = wrap(a - h.a) / h.da;
    return Math.abs(u) >= 1 ? null : h.dy * (1 - Math.abs(u) ** h.n) ** (1 / h.n);
  };
  const rad = (a, y, inside) => {
    if (inside) return R - wall + 0.035 * Math.exp(-y / 0.03);
    const root = 0.5 + 0.5 * Math.cos(a * 7 + 0.8 + 0.5 * Math.sin(a * 2));
    return R + 0.0035 * Math.sin(a * 23 + 3 * Math.sin(a * 3) + 2.2 * Math.sin(y * 17)) + (0.02 + 0.1 * root ** 2) * Math.exp(-y / 0.045) + 0.05 * Math.max(0, (y - top + 0.12) / 0.12) ** 2;
  };
  const P = (a, y, inside) => {
    const r = rad(a, y, inside);
    return [Math.sin(a) * r, y, Math.cos(a) * r];
  };
  const [front, out, into] = holes;
  const bounds = []; // per column: [0, hole1 low, hole1 high, hole2 low, hole2 high, top]
  for (let j = 0; j <= cols; j++) {
    const a = (j / cols) * 2 * Math.PI;
    const f = span(front, a);
    const o = span(out, a);
    const i = span(into, a);
    const h1 = f != null ? [front.y - f, front.y + f] : o != null ? [out.y - o, out.y + o] : null;
    const near = Math.abs(wrap(a - front.a)) / front.da < Math.abs(wrap(a - out.a)) / out.da;
    const y1 = near ? front.y : out.y;
    const lo = h1 ?? [y1, y1];
    const h2 = i != null ? [into.y - i, into.y + i] : [0, 0].fill(Math.max(into.y, lo[1] + 0.01));
    bounds.push([0, Math.max(0.001, lo[0]), lo[1], h2[0], h2[1], top]);
  }
  const make = (inside) => {
    const pos = [];
    const idx = [];
    for (let band = 0; band < 3; band++) {
      const m = rows[band];
      const base = pos.length / 3;
      for (let j = 0; j <= cols; j++) {
        const [y0, y1] = [bounds[j][band * 2], bounds[j][band * 2 + 1]];
        for (let k = 0; k <= m; k++) pos.push(...P((j / cols) * 2 * Math.PI, y0 + ((y1 - y0) * k) / m, inside));
      }
      for (let j = 0; j < cols; j++)
        for (let k = 0; k < m; k++) {
          const q = base + j * (m + 1) + k;
          const r = q + m + 1;
          inside ? idx.push(q, q + 1, r, r, q + 1, r + 1) : idx.push(q, r, q + 1, r, r + 1, q + 1);
        }
    }
    return finish(pos, idx);
  };
  const finish = (pos, idx) => {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(pos), 3));
    g.setIndex(idx);
    g.computeVertexNormals();
    return g;
  };
  // the cut edges of the openings, pale wood standing out a little
  const rim = (h) => {
    const pos = [];
    const idx = [];
    const n = 160;
    for (let j = 0; j <= n; j++) {
      const u = (j / n) * 2 * Math.PI;
      const e = 2 / h.n;
      const c = Math.sign(Math.cos(u)) * Math.abs(Math.cos(u)) ** e;
      const s = Math.sign(Math.sin(u)) * Math.abs(Math.sin(u)) ** e;
      const ring = (k, d, inside) => {
        const a = h.a + c * h.da * k;
        const y = Math.max(0.001, h.y + s * h.dy * k);
        const q = P(a, y, inside);
        const l = Math.hypot(q[0], q[2]);
        pos.push(q[0] * (1 + d / l), q[1], q[2] * (1 + d / l));
      };
      ring(0.98, -0.001, true);
      ring(0.98, 0.0035, false);
      ring(1.035, 0.0045, false);
      ring(1.05, -0.001, false);
    }
    for (let j = 0; j < n; j++) for (let k = 0; k < 3; k++) {
      const q = j * 4 + k;
      idx.push(q, q + 1, q + 4, q + 4, q + 1, q + 5);
    }
    return finish(pos, idx);
  };
  return { bark: make(false), inner: make(true), rims: holes.map(rim), surface: (a, y, out_ = 0) => {
    const q = P(a, y, false);
    const l = Math.hypot(q[0], q[2]);
    return [q[0] * (1 + out_ / l), y, q[2] * (1 + out_ / l)];
  } };
}
