// The picture of zone 1 (zones/race.js): one builder per `look`. Things that never move are merged into one mesh,
// movers and props get their own small meshes posed every frame.
import { toon, ToyBuilder, PAL, rbox } from '../toon.js';
import { BLOCK, CONE, TRAIN, ARM_OPEN } from '../zones/race.js';
import { sampleAt, runPoint, onRun } from '../geometry.js';
import { cone, cyl, ball, tyres, peg, bus, wheel, brickPillar } from './toys.js';

/** a lamp whose colour is a function of time */
class Lamps {
  constructor(THREE, group) {
    this.T = THREE;
    this.group = group;
    this.list = [];
  }
  add(geo, pos, quat, color) {
    const mat = new this.T.MeshBasicMaterial();
    const m = new this.T.Mesh(geo, mat);
    m.position.set(...pos);
    if (quat) m.quaternion.set(...quat);
    this.group.add(m);
    this.list.push([mat, color]);
  }
  update(t) {
    for (const [mat, color] of this.list) mat.color.set(color(t));
  }
}

export function buildRaceView(THREE, { course, plastic, floorAt }) {
  const zone = course.zones.race;
  const group = new THREE.Group();
  const b = new ToyBuilder(THREE);
  const lamps = new Lamps(THREE, group);
  const local = (it, p) => new THREE.Vector3(...p).applyQuaternion(new THREE.Quaternion(...it.quat)).add(new THREE.Vector3(...it.pos)).toArray();
  const bulb = new THREE.SphereGeometry(1, 16, 12);
  const lampAt = (it, p, r, color) => {
    const g = bulb.clone().scale(r, r, r);
    lamps.add(g, local(it, p), it.quat, color);
  };
  const striped = (bb, len, n, size, make) => {
    for (let i = 0; i < n; i++) bb.add(rbox(size[0], size[1], len / n, Math.min(size[0], size[1]) * 0.25), i % 2 ? PAL.white : PAL.red, make((i + 0.5) * (len / n)));
  };

  const build = {
    wall: (it) => b.at(it.pos, it.quat, 1, () => {
      const n = Math.max(3, Math.round(it.size[2] / 0.024));
      for (let i = 0; i < n; i++) b.add(rbox(it.size[0], it.size[1], it.size[2] / n, 0.0018), it.mat === 'swing' ? (i % 2 ? PAL.white : PAL.red) : i % 2 ? PAL.yellow : PAL.dark, [0, 0, (i + 0.5 - n / 2) * (it.size[2] / n)]);
    }),
    block: (it) => b.at(it.pos, it.quat, 1, () => {
      const { l, h, d } = BLOCK;
      const n = 4;
      for (let i = 0; i < n; i++) b.add(rbox(l / n, h * 0.62, d * 0.72, 0.0016), i % 2 ? PAL.white : PAL.red, [(i + 0.5 - n / 2) * (l / n), h * 0.67, 0]);
      b.add(rbox(l, h * 0.4, d, 0.003), PAL.orange, [0, h * 0.2, 0]);
      for (const x of [-l * 0.32, l * 0.32]) b.add(cyl(THREE, 0.0035, 0.0035, 0.005, 14), PAL.yellow, [x, h + 0.0015, 0]);
    }),
    tyres: (it, i) => tyres(b, it.pos, it.quat, i),
    gantry: (it) => {
      const w = it.width;
      b.at(it.pos, it.quat, 1, () => {
        for (const z of [-1, 1]) {
          b.add(rbox(0.014, 0.17, 0.014, 0.002), PAL.blue, [0, 0.06, z * (w / 2 + 0.016)]);
          b.add(ball(THREE, 0.009, 14), PAL.yellow, [0, 0.15, z * (w / 2 + 0.016)]);
        }
        b.add(rbox(0.012, 0.024, w + 0.046, 0.003), PAL.blue, [0, 0.128, 0]);
        b.add(rbox(0.01, 0.03, 0.12, 0.005), 0x2c2a38, [-0.007, 0.128, 0]);
        for (const z of [-1, 1]) for (let i = 0; i < 6; i++) b.add(new THREE.BoxGeometry(0.0006, 0.009, 0.009), i % 2 ? 0x22202c : PAL.white, [-0.0064, 0.1235 + (i % 2 ? 1 : 0) * 0 + Math.floor(i / 3) * 0.009, z * (0.072 + (i % 3) * 0.009)]);
      });
      // the reds come on one by one, then all green
      for (let i = 0; i < 4; i++)
        lampAt(it, [-0.0125, 0.128, (i - 1.5) * 0.0265], 0.0098, (t) => (t >= 1.22 ? 0x52f06a : t > 0.05 + i * 0.28 ? 0xff3a30 : 0x571f2a));
    },
    signal: (it) => {
      b.at(it.pos, it.quat, 1, () => {
        b.add(cyl(THREE, 0.0035, 0.0035, 0.09, 14), PAL.white, [0, 0.035, 0]);
        for (const a of [-0.7, 0.7]) b.add(rbox(0.002, 0.008, 0.044, 0.0008), a > 0 ? PAL.white : PAL.red, [-0.004, 0.086, 0], [a, 0, 0]);
        b.add(rbox(0.006, 0.016, 0.036, 0.003), 0x2c2a38, [-0.003, 0.056, 0]);
      });
      for (const k of [0, 1]) lampAt(it, [-0.007, 0.056, (k - 0.5) * 0.018], 0.006, (t) => (it.closed(t) > 0.02 && Math.floor(t * 4) % 2 === k ? 0xff3a30 : 0x571f2a));
    },
    railway: (it) => b.at(it.pos, it.quat, 1, () => {
      const L = it.to - it.from;
      const mid = (it.to + it.from) / 2;
      const hw = it.road / 2 + 0.012;
      for (const z of [-0.011, 0.011]) b.add(rbox(L, 0.0035, 0.0026, 0.0007), 0x9aa3b5, [mid, 0.0005, z]);
      for (let x = it.from + 0.01; x < it.to; x += 0.022) if (Math.abs(x) > hw) b.add(rbox(0.008, 0.004, 0.042, 0.001), PAL.woodDark, [x, -0.003, 0]);
      // girder under the sleepers, left and right of the road
      for (const [a, z] of [[it.from, -hw], [hw, it.to]]) for (const s of [-1, 1]) b.add(rbox(z - a, 0.012, 0.005, 0.0015), PAL.red, [(a + z) / 2, -0.0105, s * 0.015]);
      // the tunnels the train comes out of and goes into: painted cardboard arches
      for (const [x0, dir, c, l] of [[it.from, -1, PAL.teal, it.tunnel[0]], [it.to, 1, PAL.purple, it.tunnel[1]]]) {
        const n = 7; // painted cardboard: slices of two colours with a rounded roof
        for (let i = 0; i < n; i++) {
          const q = i % 2 ? PAL.cream : c;
          const xx = x0 + dir * l * ((i + 0.5) / n);
          b.add(rbox(l / n, 0.052, 0.084, 0.0015), q, [xx, 0.008, 0]);
          b.add(cyl(THREE, 0.042, 0.042, l / n, 36), q, [xx, 0.034, 0], [0, 0, Math.PI / 2]);
        }
        b.add(rbox(0.004, 0.058, 0.05, 0.0018), 0x1d1830, [x0 - dir * 0.001, 0.026, 0]);
        for (let i = 0; i < 7; i++) {
          const a = (i / 6) * Math.PI;
          b.add(rbox(0.008, 0.011, 0.014, 0.002), i % 2 ? PAL.white : PAL.yellow, [x0 - dir * 0.003, 0.034 + Math.sin(a) * 0.03, Math.cos(a) * 0.031], [-a + Math.PI / 2, 0, 0]);
        }
      }
    }),
    booth: (it) => b.at(it.pos, it.quat, 1, () => {
      const { len: l, width: w } = it;
      b.add(rbox(l, 0.018, w, 0.002), PAL.white, [0, 0.009, 0]);
      for (const x of [-l / 2, l / 2]) {
        b.add(cyl(THREE, w / 2, w / 2, 0.018, 18), PAL.yellow, [x, 0.009, 0]);
        b.add(ball(THREE, w * 0.36, 12), x < 0 ? PAL.red : PAL.green, [x, 0.021, 0]);
      }
      const c = [PAL.red, PAL.blue, PAL.green, PAL.orange][it.index % 4];
      b.add(rbox(0.036, 0.014, 0.0124, 0.002), c, [-0.012, 0.023, 0]);
      for (const x of [-0.029, 0.005]) b.add(rbox(0.003, 0.026, 0.0116, 0.0008), PAL.white, [x, 0.04, 0]);
      b.add(ball(THREE, 0.0055, 12), 0xffd9b0, [-0.013, 0.038, 0]); // the cashier
      b.add(cyl(THREE, 0.0052, 0.0058, 0.004, 14), c, [-0.013, 0.0435, 0]);
      b.add(rbox(0.044, 0.005, 0.02, 0.002), c, [-0.012, 0.054, 0]);
    }),
    plazaRoof: (it) => {
      const w = it.width;
      b.at(it.pos, it.quat, 1, () => {
        for (const z of [-1, 1]) b.add(rbox(0.012, 0.12, 0.012, 0.002), PAL.yellow, [0.05, 0.045, z * (w / 2 + 0.014)]);
        b.add(rbox(0.012, 0.018, w + 0.044, 0.003), PAL.yellow, [0.05, 0.096, 0]);
        for (let i = 0; i < it.lanes; i++) b.add(rbox(0.006, 0.02, 0.03, 0.003), 0x2c2a38, [0.0425, 0.096, ((i + 0.5) / it.lanes - 0.5) * w]);
      });
      it.targets.forEach((f, i) => lampAt(it, [0.039, 0.096, ((i + 0.5) / it.lanes - 0.5) * w], 0.0068, (t) => (f(t) > ARM_OPEN * 0.6 ? 0x46e05a : 0xff3a30)));
    },
    buses: (it) => {
      const top = it.pos[1] - 0.004;
      const yaw = Math.atan2(-it.dir[2], it.dir[0]);
      const n = it.gap > 0.15 ? 3 : 2;
      b.at([it.pos[0], it.pos[1], it.pos[2]], [0, yaw, 0], 1, () => {
        b.add(rbox(it.gap + 0.06, 0.012, 0.24, 0.004), PAL.teal, [0, -0.006, 0]);
        for (let i = 0; i < n; i++) bus(b, [(i - (n - 1) / 2) * (it.gap / n + 0.002), 0, (i - 1) * 0.008], [0, Math.PI / 2 + (i ? Math.PI : 0), 0], [PAL.red, PAL.yellow, PAL.blue][i], { w: it.gap / n - 0.001, h: i ? 0.044 : 0.06, decks: i ? 1 : 2 }); // the high one first: it must not hide the landing
      });
      for (const [x, z] of [[-0.08, -0.09], [0.08, -0.09], [-0.08, 0.09], [0.08, 0.09]]) {
        const p = new THREE.Vector3(x, 0, z).applyAxisAngle(new THREE.Vector3(0, 1, 0), yaw).add(new THREE.Vector3(...it.pos));
        brickPillar(b, [p.x, top - 0.008, p.z], floorAt(p.x, p.z), 0.034, x * 100 + z * 10);
      }
    },
    bridge: (it) => {
      const run = course.runs.find((r) => r.id === it.run).run;
      const [s0, s1] = it.range;
      const L = s1 - s0;
      const a = s0 + L * 0.09; // clear of the space track that passes below
      const c = s0 + L * 0.91;
      const H = 0.17;
      const side = (s, z, y) => runPoint(run, s, z * (sampleAt(run, s).w / 2 + 0.012), y);
      const rod = (p, q, r, color) => {
        const v = new THREE.Vector3().subVectors(new THREE.Vector3(...q), new THREE.Vector3(...p));
        const quat = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), v.clone().normalize());
        b.add(cyl(THREE, 1, 1, 1, 10), color, p.map((x, i) => (x + q[i]) / 2), quat, [r, v.length(), r]);
      };
      const cable = (s) => (s < a ? (H * (s - s0)) / (a - s0) : s > c ? (H * (s1 - s)) / (s1 - c) : H * (0.2 + 0.8 * (1 - 4 * ((s - a) / (c - a)) * (1 - (s - a) / (c - a))))) + 0.012;
      for (const s of [a, c]) {
        const { pos, quat } = onRun(run, s);
        const w = sampleAt(run, s).w / 2 + 0.012;
        const g = floorAt(pos[0], pos[2]);
        b.at(pos, quat, 1, () => {
          for (const z of [-w, w]) b.add(rbox(0.016, H + 0.03, 0.013, 0.002), PAL.red, [0, H / 2, z]);
          b.add(rbox(0.012, 0.014, 2 * w, 0.002), PAL.red, [0, H, 0]);
          for (const z of [-w, w]) b.add(ball(THREE, 0.008, 12), PAL.yellow, [0, H + 0.02, z]);
        });
        for (const z of [-1, 1]) {
          const p = side(s, z, 0);
          brickPillar(b, [p[0], p[1] - 0.002, p[2]], g, 0.026, z * 3 + s);
        }
      }
      for (const z of [-1, 1]) {
        const n = 36;
        for (let i = 0; i < n; i++) {
          const u = s0 + (L * i) / n;
          const v = s0 + (L * (i + 1)) / n;
          rod(side(u, z, cable(u)), side(v, z, cable(v)), 0.0021, PAL.orange);
          if (i && i % 2 === 0 && cable(u) > 0.03) rod(side(u, z, 0.01), side(u, z, cable(u)), 0.0009, PAL.white);
        }
      }
    },
  };
  for (const it of course.fixed) if (it.look === 'wall' && !zone.fixed.includes(it)) build.wall(it);
  zone.fixed.forEach((it, i) => build[it.look]?.(it, i));

  // posts the booms turn on
  for (const p of zone.props.filter((q) => q.hinge))
    b.at(p.pos, p.quat, 1, () => b.add(rbox(0.009, 0.02, 0.008, 0.0015), PAL.yellow, [0, -0.004, -p.dir * 0.004]));

  // spectators on a small stand by the start
  const R1 = course.runs[0].run;
  for (const z of [-1, 1])
    for (let i = 0; i < 9; i++) {
      const s = 0.36 + i * 0.05;
      const at = onRun(R1, s, z * (0.095 + 0.03 + (i % 2) * 0.016), -0.006);
      peg(b, at.pos, [PAL.red, PAL.blue, PAL.yellow, PAL.green, PAL.purple, PAL.teal][(i * 5 + z) & 5], z * Math.PI * 0.5, 0.95 + (i % 3) * 0.08);
    }
  for (const z of [-1, 1]) {
    const at = onRun(R1, 0.56, z * 0.135, -0.012);
    b.add(rbox(0.47, 0.012, 0.052, 0.003), z > 0 ? PAL.teal : PAL.orange, at.pos, at.quat);
  }

  group.add(b.mesh(plastic));

  // ---- movers
  const movers = [];
  for (const m of zone.movers) {
    const g = new ToyBuilder(THREE);
    if (m.look === 'gate') {
      const n = 9;
      striped(g, m.size[2], n, [m.size[0], 0.011], (z) => [0, 0, z - m.size[2] / 2]);
      for (const z of [-1, 1]) g.add(rbox(0.01, 0.018, 0.008, 0.002), PAL.yellow, [0, 0, z * (m.size[2] / 2 + 0.008)]);
    } else if (m.look === 'train') {
      const { l, w, h } = TRAIN;
      const c = [PAL.red, PAL.yellow, PAL.green, PAL.blue][m.car];
      const y0 = 0.008;
      g.add(rbox(l, 0.007, w, 0.002), PAL.dark, [0, y0 + 0.004, 0]);
      for (const x of [-l * 0.3, 0, l * 0.3]) for (const z of [-w / 2 + 0.002, w / 2 - 0.002]) wheel(g, [x, 0.0085, z], 0.0075, 0.004, m.car ? PAL.yellow : PAL.red);
      if (m.car === 0) {
        g.add(cyl(THREE, 0.0125, 0.0125, l * 0.58, 22), c, [l * 0.18, y0 + 0.02, 0], [0, 0, Math.PI / 2]);
        g.add(cyl(THREE, 0.0132, 0.0132, 0.005, 22), PAL.yellow, [l * 0.46, y0 + 0.02, 0], [0, 0, Math.PI / 2]);
        g.add(rbox(l * 0.34, 0.034, w * 0.95, 0.004), PAL.blue, [-l * 0.3, y0 + 0.024, 0]);
        g.add(rbox(l * 0.42, 0.005, w * 1.12, 0.002), PAL.yellow, [-l * 0.3, y0 + 0.043, 0]);
        g.add(rbox(l * 0.2, 0.014, w * 0.97, 0.002), 0xaee6f7, [-l * 0.3, y0 + 0.029, 0]);
        g.add(cyl(THREE, 0.0065, 0.0042, 0.016, 18), PAL.dark, [l * 0.32, y0 + 0.037, 0]);
        g.add(ball(THREE, 0.005, 14), PAL.yellow, [l * 0.08, y0 + 0.034, 0]);
      } else {
        g.add(rbox(l * 0.94, 0.018, w * 0.95, 0.003), c, [0, y0 + 0.016, 0]);
        const load = [null, PAL.woodDark, PAL.orange, PAL.pink][m.car];
        for (let i = 0; i < 4; i++) m.car === 1 ? g.add(cyl(THREE, 0.006, 0.006, l * 0.84, 14), i % 2 ? PAL.wood : load, [0, y0 + 0.03 + (i === 3 ? 0.009 : 0), (i === 3 ? 0 : i - 1) * 0.0105], [0, 0, Math.PI / 2]) : g.add(m.car === 2 ? ball(THREE, 0.0095, 16) : rbox(0.016, 0.016, 0.016, 0.002), m.car === 2 ? load : [PAL.pink, PAL.teal, PAL.yellow, PAL.purple][i], [(i - 1.5) * 0.0185, y0 + 0.03, (i % 2 ? 1 : -1) * 0.004], [0, i, 0]);
      }
    }
    const mesh = g.mesh(plastic);
    group.add(mesh);
    movers.push({ m, mesh });
  }

  // ---- props: cones and booms
  const coneB = new ToyBuilder(THREE);
  cone(coneB, [0, 0, 0], CONE.h);
  const coneGeo = coneB.geometry();
  const props = zone.props.map((p) => {
    let mesh;
    if (p.look === 'cone') {
      mesh = new THREE.Mesh(coneGeo, plastic);
      mesh.castShadow = mesh.receiveShadow = true;
    } else {
      const g = new ToyBuilder(THREE);
      striped(g, p.len, Math.max(3, Math.round(p.len / 0.013)), [0.0046, 0.0062], (z) => [0, 0, p.dir * z]);
      g.add(rbox(0.008, 0.012, 0.012, 0.002), PAL.dark, [0, 0, -p.dir * 0.006]);
      g.add(ball(THREE, 0.0042, 12), PAL.yellow, [0, 0, p.dir * p.len]);
      mesh = g.mesh(plastic);
    }
    group.add(mesh);
    return { id: p.id, mesh };
  });

  return {
    group,
    update(t, playProp) {
      lamps.update(t);
      for (const { m, mesh } of movers) {
        const p = m.pose(t);
        mesh.position.set(...p.pos);
        mesh.quaternion.set(...p.quat);
        if (m.range) mesh.visible = p.x > m.range[0] - 0.25 && p.x < m.range[1] + 0.11; // inside a tunnel
      }
      for (const { id, mesh } of props) playProp(id, t, mesh.position, mesh.quaternion);
    },
  };
}
