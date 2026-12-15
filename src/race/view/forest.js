// The picture of zone 2 (zones/forest.js): one builder per `look`, like view/race.js. Wood, felt and rope: gate of
// books, swinging logs, rope bridge, mushrooms that wobble when hit, the mill with its stream, the hollow tree with an
// owl that watches the leaders.
import { ToyBuilder, PAL, rbox } from '../toon.js';
import { PLANK, SWING, MILL, TRUNK_R } from '../zones/forest.js';
import { sampleAt, runPoint, tagRange } from '../geometry.js';
import { wobble } from '../playback.js';
import { cyl, ball, book, pine, mushroom } from './toys.js';
import { waterMaterial } from './surfaces.js';

const ROPE = 0xe9cf9a;
const BARK = 0x8a5a38;
const WOODS = [0xefbd7c, 0xd99f5f, 0xc98a4d, 0xe6ae6c];

export function buildForestView(THREE, { course, plastic, matte, floorAt, hides }) {
  const group = new THREE.Group();
  const b = new ToyBuilder(THREE);
  const V = (p) => new THREE.Vector3(...p);
  const rod = (bb, p, q, r, color, n = 10) => {
    const v = V(q).sub(V(p));
    bb.add(cyl(THREE, 1, 1, 1, n), color, p.map((x, i) => (x + q[i]) / 2), new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), v.clone().normalize()), [r, v.length(), r]);
  };
  const run = (id) => course.runs.find((r) => r.id === id).run;
  const react = [];

  const build = {
    bookGate: (it) => {
      const g = floorAt(it.pos[0], it.pos[2]);
      const w = it.width / 2 + 0.03;
      const cols = [PAL.blue, PAL.red, PAL.yellow, PAL.purple, PAL.green, PAL.orange, PAL.teal, PAL.pink];
      const e = new THREE.Euler().setFromQuaternion(new THREE.Quaternion(...it.quat), 'YXZ').y;
      for (const z of [-1, 1]) {
        const c = new THREE.Vector3(0, 0, z * (w + 0.055)).applyAxisAngle(new THREE.Vector3(0, 1, 0), e).add(V(it.pos));
        let y = g;
        let i = z > 0 ? 3 : 0;
        while (y < it.pos[1] + 0.25) {
          const h = Math.min(0.024 + ((i * 7) % 5) * 0.005, it.pos[1] + 0.26 - y + 0.01);
          book(b, [c.x, y, c.z], e + (z > 0 ? Math.PI / 2 : -Math.PI / 2) + Math.sin(i * 5.1) * 0.09, [0.108, h, 0.15], cols[i % 8]);
          y += h + 0.0004;
          i++;
        }
        it.top = y;
      }
      const p = V(it.pos);
      book(b, [p.x, it.top, p.z], e + Math.PI / 2, [0.34, 0.03, 0.14], PAL.teal);
      b.at([p.x, it.top + 0.03, p.z], [0, e, 0], 1, () => {
        pine(b, [0.0, 0, -0.085], 1.3);
        pine(b, [0.01, 0, 0.07], 1.75);
        mushroom(b, [-0.03, 0, 0.0], 0.02, 0);
        mushroom(b, [-0.035, 0, 0.034], 0.013, 1);
      });
    },
    gallows: (it) => b.at(it.pos, it.quat, 1, () => {
      const w = it.width / 2 + 0.024;
      const down = it.pos[1] - it.floor[1];
      for (const z of [-1, 1]) {
        for (const x of [-1, 1]) rod(b, [x * 0.034, -down - 0.02, z * w], [0, 0.012, z * (w - 0.008)], 0.0055, BARK);
        b.add(ball(THREE, 0.0075, 12), ROPE, [0, 0.006, z * (w - 0.006)]);
      }
      rod(b, [0, 0.006, -w - 0.01], [0, 0.006, w + 0.01], 0.0065, BARK, 14);
      for (const x of [-0.012, 0.012]) b.add(new THREE.TorusGeometry(0.0075, 0.002, 8, 16), ROPE, [x, 0.006, 0], [0, Math.PI / 2, 0]);
    }),
    fence: (it) => b.at(it.pos, it.quat, 1, () => {
      const n = 9;
      const z = it.side * 0.003;
      const x = (i) => (i / (n - 1) - 0.5) * it.len;
      for (let i = 0; i < n; i++) {
        b.add(cyl(THREE, 0.0032, 0.0038, 0.066, 10), WOODS[i % 4], [x(i), 0.026, z]);
        b.add(ball(THREE, 0.0042, 10), BARK, [x(i), 0.059, z]);
      }
      for (const y of [0.039, 0.052])
        for (let i = 0; i < n - 1; i++) {
          const m = [(x(i) + x(i + 1)) / 2, y - 0.0035, z];
          rod(b, [x(i), y, z], m, 0.0013, ROPE, 8);
          rod(b, m, [x(i + 1), y, z], 0.0013, ROPE, 8);
        }
    }),
    mushroom: (it) => {
      const g = new ToyBuilder(THREE);
      mushroom(g, [0, 0, 0], it.r, it.tint, true);
      const m = g.mesh(plastic);
      m.position.set(...it.pos);
      m.quaternion.set(...it.quat);
      group.add(m);
      react.push((t) => {
        const w = wobble(it.id, t);
        m.quaternion.set(...it.pose(t).quat);
        m.scale.set(1 + w * 0.22, 1 - w * 0.3, 1 + w * 0.22);
      });
    },
    millHouse: (it) => {
      b.at(it.pos, it.quat, 1, () => {
        const w = MILL.w / 2 + 0.016;
        // A-frames carrying the axle
        for (const z of [-1, 1]) {
          for (const x of [-1, 1]) rod(b, [x * 0.052, -0.11, z * (w + 0.012)], [0, 0.004, z * (w + 0.004)], 0.005, WOODS[2]);
          b.add(cyl(THREE, 0.0095, 0.0095, 0.008, 18), PAL.red, [0, 0, z * (w + 0.009)], [Math.PI / 2, 0, 0]);
        }
        rod(b, [0, 0, -w - 0.012], [0, 0, w + 0.012], 0.0045, PAL.dark, 14);
      });
    },
    hollowTree: (it) => {
      const r = TRUNK_R - 0.002;
      const g = floorAt(it.pos[0], it.pos[2]);
      const [x, , z] = it.pos;
      const top = it.pos[1] + it.height + 0.045;
      b.add(cyl(THREE, r, r * 1.02, top - g, 40), 0xa9744a, [x, (top + g) / 2, z]);
      for (let i = 0; i < 12; i++) {
        // ridges of bark and roots
        const a = (i / 12) * Math.PI * 2 + 0.2;
        b.add(cyl(THREE, 0.006, 0.006, top - g, 8), i % 3 ? BARK : 0x9a6640, [x + Math.cos(a) * (r - 0.0025), (top + g) / 2, z + Math.sin(a) * (r - 0.0025)]);
        if (i % 2) b.add(ball(THREE, 0.03, 14), 0x9a6640, [x + Math.cos(a) * r * 1.02, g + 0.004, z + Math.sin(a) * r * 1.02], [0, -a, 0], [1.5, 0.75, 0.6]);
      }
      // beams carry the walkway
      const H3 = run('F3');
      const c = V([x, 0, z]);
      let last = 0;
      for (const q of H3) {
        if (q.tag !== 'helix' || q.s - last < 0.19) continue;
        last = q.s;
        const p = V(q.c).addScaledVector(V(q.up), -0.011);
        const inw = c.clone().setY(p.y).sub(p).normalize();
        rod(b, p.clone().addScaledVector(inw, -0.034).toArray(), p.clone().addScaledVector(inw, 0.14).toArray(), 0.0048, BARK);
        rod(b, p.clone().addScaledVector(inw, 0.02).toArray(), p.clone().addScaledVector(inw, 0.133).add(V([0, -0.05, 0])).toArray(), 0.0035, BARK);
      }
      // cut top with rings
      for (const [k, c] of [[1.06, BARK], [0.93, 0xf3cf95], [0.7, 0xdfae6e], [0.5, 0xf3cf95], [0.3, 0xdfae6e], [0.12, 0xf3cf95]].entries()) b.add(cyl(THREE, r * c[0], r * c[0], 0.012, 40), c[1], [x, top + 0.002 + k * 0.0007, z]);
      // door and lit windows looking at the camera
      const cam = -0.9; // the shots of the spiral are taken from this side (race/shots.js)
      const stick = (a, y, make) => b.at([x + Math.cos(a) * r, y, z + Math.sin(a) * r], [0, -a, 0], 1, make);
      stick(cam + 0.15, g + 0.028, () => {
        b.add(rbox(0.01, 0.05, 0.034, 0.003), PAL.red, [0, 0, 0]);
        b.add(cyl(THREE, 0.017, 0.017, 0.0098, 24), PAL.red, [0, 0.025, 0], [0, 0, Math.PI / 2]);
        b.add(ball(THREE, 0.003, 10), PAL.yellow, [0.006, 0, 0.011]);
      });
      for (const [da, y] of [[-0.55, 0.3], [0.45, 0.52], [-0.25, 0.8]])
        stick(cam + da, it.pos[1] + it.height * y + 0.034, () => {
          b.add(cyl(THREE, 0.0125, 0.0125, 0.007, 24), BARK, [0, 0, 0], [0, 0, Math.PI / 2]);
          b.add(cyl(THREE, 0.0098, 0.0098, 0.0082, 24), 0xffe27a, [0, 0, 0], [0, 0, Math.PI / 2]);
          b.add(rbox(0.0092, 0.0195, 0.0016, 0.0005), BARK, [0, 0, 0]);
          b.add(rbox(0.0092, 0.0016, 0.0195, 0.0005), BARK, [0, 0, 0]);
        });
      for (const [a, s, t] of [[cam + 0.9, 0.018, 0], [cam + 1.15, 0.012, 1], [cam - 1.0, 0.014, 2]]) mushroom(b, [x + Math.cos(a) * r * 0.75, top + 0.008, z + Math.sin(a) * r * 0.75], s, t);
      // the owl
      const o = new ToyBuilder(THREE);
      o.add(ball(THREE, 0.026, 22), 0xb98552, [0, 0.028, 0], null, [0.9, 1.15, 1]);
      o.add(ball(THREE, 0.02, 18), 0xf6e3bd, [0.0085, 0.024, 0], null, [0.9, 1.1, 0.85]);
      for (const s of [-1, 1]) {
        o.add(ball(THREE, 0.015, 14), 0x8a5a38, [-0.002, 0.028, s * 0.0235], null, [0.8, 1.25, 0.4]);
        o.add(ball(THREE, 0.005, 10), PAL.orange, [0.014, 0.001, s * 0.009], null, [1.4, 0.6, 1]);
      }
      const body = o.mesh(matte);
      const h = new ToyBuilder(THREE);
      h.add(ball(THREE, 0.0225, 22), 0xb98552, [0, 0.012, 0], null, [0.95, 0.88, 1.08]);
      for (const s of [-1, 1]) {
        h.add(cyl(THREE, 0.0005, 0.007, 0.016, 10), 0x8a5a38, [0.002, 0.031, s * 0.014], [s * 0.35, 0, 0]);
        h.add(ball(THREE, 0.0098, 18), PAL.white, [0.0155, 0.014, s * 0.0092], null, [0.5, 1, 1]);
        h.add(ball(THREE, 0.0052, 14), 0x221a30, [0.0195, 0.014, s * 0.0082], null, [0.5, 1, 1]);
      }
      h.add(cyl(THREE, 0.0005, 0.004, 0.009, 10), PAL.orange, [0.0235, 0.0065, 0], [0, 0, -2.3]);
      const head = h.mesh(matte);
      body.position.set(x, top + 0.008, z);
      head.position.set(x, top + 0.008 + 0.053, z);
      body.rotation.y = -cam;
      group.add(body, head);
      const d = new THREE.Vector3();
      react.push((t, look) => {
        d.copy(look).sub(head.position);
        head.rotation.set(0, Math.atan2(-d.z, d.x), 0, 'YXZ');
        const blink = (t % 3.1) < 0.12;
        head.scale.y = blink ? 0.94 : 1;
      });
    },
  };
  const zone = course.zones.forest;
  [...zone.fixed, ...zone.movers].forEach((it) => build[it.look]?.(it));

  // ---- frames at both ends of the rope bridge
  const G = run('G');
  for (const [s, dir] of [[0, -1], [G.at(-1).s, 1]]) {
    const q = sampleAt(G, s);
    const f = V([q.f[0], 0, q.f[2]]).normalize();
    for (const z of [-1, 1]) {
      const p = V(q.c).addScaledVector(V(q.right), z * (PLANK.w / 2 + 0.01)).addScaledVector(f, dir * 0.012);
      const g = floorAt(p.x, p.z);
      b.add(cyl(THREE, 0.0075, 0.0085, p.y + 0.058 - g, 14), BARK, [p.x, (p.y + 0.058 + g) / 2, p.z]);
      b.add(ball(THREE, 0.0095, 14), ROPE, [p.x, p.y + 0.058, p.z]);
      for (const y of [0.028, 0.034]) b.add(new THREE.TorusGeometry(0.0088, 0.002, 8, 18), ROPE, [p.x, p.y + y, p.z], [Math.PI / 2, 0, 0]);
    }
  }

  // ---- railing from the mill to the end of the spiral: posts and a handrail where the (physical) walls are, so the marbles show through
  const F3 = run('F3');
  const [h0, h1] = [tagRange(F3, 'mill')[0], tagRange(F3, 'helix')[1]];
  for (const side of [-1, 1]) {
    const at = (s, y) => {
      const q = sampleAt(F3, s);
      return runPoint(F3, s, side * (q.w / 2 + 0.003), y * q.h);
    };
    const rail = [];
    for (let s = h0; s <= h1; s += 0.012) rail.push(V(at(s, 1)));
    b.add(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(rail), rail.length * 2, 0.0028, 8), BARK);
    for (let s = h0 + 0.05, i = 0; s < h1 - 0.03; s += side > 0 ? 0.034 : 0.026, i++) rod(b, at(s, 0.1), at(s, 1), 0.0019, WOODS[i % 4], 8);
  }

  // ---- the stream: from the canyon past the mill, with a chute that turns the wheel
  const water = waterMaterial(THREE);
  const base = zone.grounds.find((g) => g.base);
  const canyon = [zone.grounds[0].x[1], zone.grounds[1].x[0]];
  const wx = (canyon[0] + canyon[1]) / 2;
  const mk = (w, d, x, z, y) => {
    const m = new THREE.Mesh(rbox(w, 0.008, d, 0.003), water);
    m.position.set(x, y, z);
    m.receiveShadow = true;
    group.add(m);
    return m;
  };
  mk(0.26, base.z[1] - base.z[0] - 0.03, wx, (base.z[0] + base.z[1]) / 2, base.y + 0.001);
  for (let i = 0; i < 34; i++) {
    // stones on the banks
    const side = i % 2 ? 1 : -1;
    const z = base.z[0] + 0.04 + (i / 34) * (base.z[1] - base.z[0] - 0.08);
    b.add(ball(THREE, 0.018, 12), [PAL.grey, 0xb9bfce, 0x8089a0][i % 3], [wx + side * (0.135 + 0.012 * Math.sin(i * 3.3)), base.y + 0.005, z], [0, i, 0], [1 + (i % 3) * 0.25, 0.65, 0.9]);
  }

  // ---- trees, mushrooms and bushes wherever they neither touch the track nor hide it from the camera
  const rnd = ((seed) => () => (seed = (seed * 16807) % 2147483647) / 2147483647)(4711);
  const runs = course.runs.map((r) => r.run);
  const clear = (x, z, r, y1) => runs.every((q) => q.every((s, i) => i % 4 || s.c[1] > y1 + 0.06 || s.c[1] < floorAt(x, z) - 0.02 || Math.hypot(s.c[0] - x, s.c[2] - z) > s.w / 2 + r + 0.012));
  const spots = [];
  for (const g of zone.grounds)
    for (let i = 0, n = 0; i < 900 && n < (g.base ? 70 : 46); i++) {
      const x = g.x[0] + 0.03 + rnd() * (g.x[1] - g.x[0] - 0.06);
      const z = g.z[0] + 0.03 + rnd() * (g.z[1] - g.z[0] - 0.06);
      if (floorAt(x, z) !== g.y || (g.base && Math.abs(x - wx) < 0.17)) continue;
      const big = rnd();
      const size = big > 0.45 ? 2.2 + rnd() * 3.4 : 0;
      const r = size ? 0.027 * size : 0.022;
      const h = size ? 0.092 * size : 0.03;
      if (spots.some(([a, c, q]) => Math.hypot(a - x, c - z) < (q + r) * 0.8) || !clear(x, z, r, g.y + h)) continue;
      if (zone.tree && Math.hypot(x - zone.tree.centre[0], z - zone.tree.centre[2]) < 0.2 + r) continue;
      if (hides?.(x, z, r, g.y + h)) continue;
      spots.push([x, z, r]);
      n++;
      if (size) pine(b, [x, g.y, z], size, rnd() > 0.75);
      else if (big > 0.2) mushroom(b, [x, g.y, z], 0.011 + rnd() * 0.012, Math.floor(rnd() * 3));
      else for (let k = 0; k < 3; k++) b.add(ball(THREE, 0.017, 14), k % 2 ? PAL.leaf : PAL.leafDark, [x + (k - 1) * 0.016, g.y + 0.009 + (k === 1 ? 0.006 : 0), z + (k % 2) * 0.01], null, [1, 0.85, 1]);
    }
  group.add(b.mesh(matte));

  // ---- moving things
  const props = zone.props.map((p) => {
    const g = new ToyBuilder(THREE);
    if (p.look === 'plank') {
      const { pitch, w, h, rail } = PLANK;
      const i = p.index;
      g.add(rbox(pitch * 0.9, h, w, 0.0012), WOODS[(i * 7) % 4], [0, 0, 0]);
      for (const z of [-1, 1]) {
        const zz = (z * w) / 2;
        g.add(cyl(THREE, 0.0017, 0.0017, pitch * 1.06, 8), ROPE, [0, 0.0005, zz + z * 0.0015], [0, 0, Math.PI / 2]);
        g.add(cyl(THREE, 0.0019, 0.0019, pitch * 1.08, 8), ROPE, [0, rail, zz + z * 0.0015], [0, 0, Math.PI / 2]);
        // the net between the ropes: one strand per plank, leaning to and fro
        g.add(cyl(THREE, 0.0009, 0.0009, Math.hypot(rail, pitch), 6), ROPE, [0, rail / 2, zz + z * 0.0015], [0, 0, (i % 2 ? 1 : -1) * Math.atan2(pitch, rail)]);
      }
    } else if (p.look === 'swingLog') {
      const { l, r, rope } = SWING;
      g.add(cyl(THREE, r, r, l, 22), BARK, [0, -rope, 0], [0, 0, Math.PI / 2]);
      for (const x of [-1, 1]) {
        g.add(ball(THREE, r, 22), 0xf3cf95, [(x * l) / 2, -rope, 0]);
        g.add(new THREE.TorusGeometry(r + 0.0006, 0.0017, 8, 22), ROPE, [x * l * 0.3, -rope, 0], [0, Math.PI / 2, 0]);
        rod(g, [x * 0.012, 0, 0], [x * l * 0.3, -rope + r, 0], 0.0013, ROPE, 8);
      }
    } else if (p.look === 'mill') {
      const { r, w, paddles, hub } = MILL;
      g.add(cyl(THREE, hub, hub, w * 0.8, 26), WOODS[1], [0, 0, 0], [Math.PI / 2, 0, 0]);
      for (let i = 0; i < paddles; i++) {
        const a = (i / paddles) * 2 * Math.PI + 0.3;
        const rm = (r + hub) / 2;
        g.add(rbox(r - hub + 0.006, 0.0044, w, 0.0012), i % 2 ? WOODS[0] : WOODS[3], [Math.cos(a) * rm, Math.sin(a) * rm, 0], [0, 0, a]);
      }
      for (const z of [-1, 1]) {
        const n = 20;
        for (let i = 0; i < n; i++) {
          const a = ((i + 0.5) / n) * 2 * Math.PI;
          g.add(rbox((2 * Math.PI * r * 0.8) / n + 0.0015, 0.008, 0.005, 0.0012), i % 2 ? PAL.red : PAL.white, [Math.cos(a) * r * 0.8, Math.sin(a) * r * 0.8, z * (w / 2 + 0.002)], [0, 0, a + Math.PI / 2]);
        }
        g.add(cyl(THREE, 0.011, 0.011, 0.006, 18), PAL.yellow, [0, 0, z * (w / 2 + 0.001)], [Math.PI / 2, 0, 0]);
      }
    }
    const mesh = g.mesh(matte);
    group.add(mesh);
    return { id: p.id, mesh };
  });

  return {
    group,
    update(t, playProp, look) {
      for (const { id, mesh } of props) playProp(id, t, mesh.position, mesh.quaternion);
      for (const f of react) f(t, look);
    },
  };
}
