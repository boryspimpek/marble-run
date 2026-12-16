// The picture of winter zone 1 (zones/mountain.js): one builder per `look`, as in view/race.js. Things that never move
// are merged into one mesh, movers and props get their own small meshes posed every frame.
import { ToyBuilder, PAL, rbox } from '../../toon.js';
import { ARM_OPEN } from '../../zones/race.js';
import { FLAP, SLEIGH } from '../zones/mountain.js';
import { sampleAt, runPoint, onRun, tagRange } from '../../geometry.js';
import { cyl, ball, peg } from '../../view/toys.js';
import { SNOW, SNOW2, GOLD, fir, reindeer, sleigh, penguin, snowman } from './toys.js';

/** lamps whose colour is a function of time */
export function lamps(THREE, group) {
  const list = [];
  const bulb = new THREE.SphereGeometry(1, 16, 12);
  return {
    add(pos, r, color) {
      const mat = new THREE.MeshBasicMaterial();
      const m = new THREE.Mesh(bulb, mat);
      m.position.set(...pos);
      m.scale.setScalar(r);
      group.add(m);
      list.push([mat, color]);
    },
    update(t) {
      for (const [mat, color] of list) mat.color.set(color(t));
    },
  };
}

export function buildMountainView(THREE, { course, plastic, floorAt }) {
  const zone = course.zones.mountain;
  const group = new THREE.Group();
  const b = new ToyBuilder(THREE);
  const light = lamps(THREE, group);
  const local = (it, p) => new THREE.Vector3(...p).applyQuaternion(new THREE.Quaternion(...it.quat)).add(new THREE.Vector3(...it.pos)).toArray();
  const W1 = course.runs.find((r) => r.id === 'W1').run;
  const W2 = course.runs.find((r) => r.id === 'W2').run;
  const V = (p) => new THREE.Vector3(...p);
  const rod = (bb, p, q, r, color, n = 10) => {
    const v = V(q).sub(V(p));
    bb.add(cyl(THREE, 1, 1, 1, n), color, p.map((x, i) => (x + q[i]) / 2), new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), v.clone().normalize()), [r, v.length(), r]);
  };

  const build = {
    wall: (it) => b.at(it.pos, it.quat, 1, () => {
      const n = Math.max(3, Math.round(it.size[2] / 0.024));
      for (let i = 0; i < n; i++) b.add(rbox(it.size[0], it.size[1], it.size[2] / n, 0.0018), i % 2 ? PAL.white : PAL.red, [0, 0, (i + 0.5 - n / 2) * (it.size[2] / n)]);
    }),
    // a wooden chalet over the start with the four start lights under its gable
    startHut: (it) => {
      const w = it.width / 2 + 0.02;
      b.at(it.pos, it.quat, 1, () => {
        for (const z of [-1, 1]) {
          b.add(rbox(0.11, 0.1, 0.012, 0.002), 0xc98a4d, [0.02, 0.05, z * w]);
          for (let i = 0; i < 5; i++) b.add(rbox(0.112, 0.003, 0.0125, 0.001), 0x9a6436, [0.02, 0.012 + i * 0.02, z * w]);
          b.add(rbox(0.024, 0.03, 0.002, 0.001), 0xaee6f7, [0.02, 0.062, z * (w + 0.006)]);
        }
        for (const z of [-1, 1]) b.add(rbox(0.13, 0.007, w * 1.18, 0.002), PAL.red, [0.02, 0.122 + 0.03 * 0, z * w * 0.55], [z * 0.5, 0, 0]);
        for (const z of [-1, 1]) b.add(rbox(0.134, 0.007, w * 1.15, 0.003), SNOW, [0.02, 0.128, z * w * 0.53], [z * 0.5, 0, 0]);
        b.add(rbox(0.012, 0.03, 2 * w, 0.003), 0x9a6436, [0.07, 0.098, 0]);
        b.add(rbox(0.004, 0.022, 0.12, 0.004), 0x2c2a38, [0.077, 0.098, 0]);
      });
      // the reds come on one by one, then all green
      for (let i = 0; i < 4; i++) light.add(local(it, [0.081, 0.098, (i - 1.5) * 0.027]), 0.0085, (t) => (t >= course.start.open ? 0x52f06a : t > course.start.open - 4 + i * 0.9 ? 0xff3a30 : 0x571f2a));
    },
    signal: (it) => {
      b.at(it.pos, it.quat, 1, () => {
        b.add(cyl(THREE, 0.0035, 0.0035, 0.09, 14), PAL.white, [0, 0.035, 0]);
        for (const a of [-0.7, 0.7]) b.add(rbox(0.002, 0.008, 0.044, 0.0008), a > 0 ? PAL.white : PAL.red, [-0.004, 0.086, 0], [a, 0, 0]);
        b.add(rbox(0.006, 0.016, 0.036, 0.003), 0x2c2a38, [-0.003, 0.056, 0]);
        b.add(ball(THREE, 0.007, 12), SNOW, [0, 0.083, 0], null, [1.3, 0.5, 1.3]);
      });
      for (const k of [0, 1]) light.add(local(it, [-0.007, 0.056, (k - 0.5) * 0.018]), 0.006, (t) => (it.closed(t) > 0.02 && Math.floor(t * 4) % 2 === k ? 0xff3a30 : 0x571f2a));
    },
    // a trodden path across the track and the two snowdrifts the sleigh comes out of and drives into
    sleighTrail: (it) => b.at(it.pos, it.quat, 1, () => {
      const hw = it.road / 2 + 0.012;
      for (const [a, c] of [[it.from - 0.05, -hw], [hw, it.to + 0.05]]) b.add(rbox(c - a, 0.004, 0.06, 0.0015), SNOW2, [(a + c) / 2, -0.004, 0]);
      for (const [x0, dir, l] of [[it.from, -1, it.drift[0]], [it.to, 1, it.drift[1]]]) {
        const n = 6;
        for (let i = 0; i < n; i++) {
          const xx = x0 + dir * l * ((i + 0.5) / n);
          const r = 0.05 + 0.012 * Math.sin(i * 2.3 + dir);
          b.add(ball(THREE, r, 18), i % 2 ? SNOW : 0xeef4ff, [xx, -0.01, (i % 2 ? 1 : -1) * 0.006], null, [1.1, 1.05, 1.05]);
        }
        b.add(cyl(THREE, 0.032, 0.032, 0.004, 22), 0x24304a, [x0 - dir * 0.012, 0.022, 0], [0, 0, Math.PI / 2], [1, 1, 0.9]); // the dark opening
        b.add(rbox(0.004, 0.034, 0.064, 0.002), 0x24304a, [x0 - dir * 0.012, 0.006, 0]);
        for (let i = 0; i < 7; i++) {
          const a = (i / 6) * Math.PI;
          b.add(ball(THREE, 0.006, 10), i % 2 ? PAL.red : GOLD, [x0 - dir * 0.016, 0.022 + Math.sin(a) * 0.035, Math.cos(a) * 0.036]); // a string of lights round it
        }
      }
    }),
    // the inrun stands on a wooden tower; a judges' hut beside the landing
    jumpTower: (it) => {
      const [i0, i1] = tagRange(W1, 'inrun');
      for (let s = i0; s <= i1 + 0.12; s += 0.09) {
        const q = sampleAt(W1, s);
        const y0 = floorAt(q.c[0], q.c[2], q.c[1]);
        for (const z of [-1, 1]) {
          const p = runPoint(W1, s, z * (q.w / 2 + 0.008), -0.006);
          rod(b, [p[0], y0, p[2]], p, 0.0042, 0x9a6436, 8);
        }
        const l = runPoint(W1, s, -q.w / 2 - 0.008, -0.03);
        const r = runPoint(W1, s, q.w / 2 + 0.008, -0.03);
        rod(b, l, r, 0.003, 0xc98a4d, 8);
      }
      const q = sampleAt(W1, i0);
      b.at(it.pos, it.quat, 1, () => {
        for (const z of [-1, 1]) b.add(cyl(THREE, 0.0025, 0.0025, 0.1, 8), PAL.white, [0, 0.05, z * (q.w / 2 + 0.012)]);
        for (let i = 0; i < 6; i++) b.add(rbox(0.002, 0.012, 0.018, 0.0008), [PAL.red, PAL.yellow, PAL.blue, PAL.green, PAL.purple, PAL.orange][i], [0, 0.088 - (i % 2) * 0.003, ((i + 0.5) / 6 - 0.5) * (q.w + 0.024)], [0.2 * (i % 2 ? 1 : -1), 0, 0]);
        b.add(cyl(THREE, 0.0008, 0.0008, q.w + 0.024, 6), 0xd7c08f, [0, 0.095, 0], [Math.PI / 2, 0, 0]);
      });
      // judges' hut by the landing
      const l = onRun(W2, 0.12, -(W2[0].w / 2 + 0.07), 0);
      const g = floorAt(l.pos[0], l.pos[2], l.pos[1]);
      b.at([l.pos[0], g, l.pos[2]], l.quat, 1, () => {
        const h = l.pos[1] - g + 0.05;
        for (const x of [-1, 1]) for (const z of [-1, 1]) b.add(cyl(THREE, 0.003, 0.003, h, 8), 0x9a6436, [x * 0.022, h / 2, z * 0.022]);
        b.add(rbox(0.06, 0.04, 0.06, 0.004), 0xc98a4d, [0, h + 0.02, 0]);
        b.add(rbox(0.062, 0.016, 0.062, 0.003), 0xaee6f7, [0, h + 0.026, 0]);
        b.add(rbox(0.074, 0.008, 0.074, 0.004), SNOW, [0, h + 0.044, 0]);
        for (let i = 0; i < 3; i++) peg(b, [0.005, h + 0.004, (i - 1) * 0.017], [PAL.red, PAL.blue, PAL.yellow][i], Math.PI / 2, 0.8);
      });
    },
    // a frozen stream under the jump, with penguins sliding on it and two snowmen watching
    stream: (it) => {
      const yaw = Math.atan2(-it.dir[2], it.dir[0]);
      const g = floorAt(it.pos[0], it.pos[2], it.pos[1] - 0.01);
      b.at([it.pos[0], g, it.pos[2]], [0, yaw, 0], 1, () => {
        b.add(rbox(0.11, 0.006, 0.5, 0.003), 0xa6dcf4, [0, 0.003, 0]);
        for (let i = 0; i < 9; i++) for (const x of [-1, 1]) b.add(ball(THREE, 0.02, 12), i % 2 ? SNOW : SNOW2, [x * (0.062 + 0.006 * Math.sin(i * 3)), 0.002, -0.24 + i * 0.06], null, [1.2, 0.6, 1.3]);
        penguin(b, [0.012, 0.006, -0.12], [0, 0.4, -0.5], 0.9, PAL.blue);
        penguin(b, [-0.02, 0.006, 0.1], [0, -2.4, 0], 0.85, PAL.red);
        penguin(b, [0.025, 0.006, 0.17], [0, 2.8, 0], 0.7, PAL.green);
        snowman(b, [0.095, 0.004, -0.16], 0.014, 1, [0, Math.PI / 2, 0]);
        fir(b, [-0.1, 0.004, 0.2], 1.3);
        fir(b, [0.1, 0.004, 0.24], 1.0);
      });
    },
  };
  for (const it of course.fixed) if (it.look === 'wall' && !zone.fixed.includes(it)) build.wall(it);
  zone.fixed.forEach((it, i) => build[it.look]?.(it, i));

  // posts the barrier turns on
  for (const p of zone.props.filter((q) => q.hinge && q.target)) b.at(p.pos, p.quat, 1, () => b.add(rbox(0.009, 0.02, 0.008, 0.0015), PAL.yellow, [0, -0.004, -p.dir * 0.004]));

  // spectators along the first slalom straight, on snow walls
  for (const z of [-1, 1])
    for (let i = 0; i < 8; i++) {
      const s = 0.62 + i * 0.12;
      const at = onRun(W1, s, z * (0.07 + 0.035 + (i % 2) * 0.014), -0.004);
      if (i % 3 === 1) penguin(b, at.pos, [0, z * Math.PI * 0.5 + Math.PI, 0], 1.05, [PAL.red, PAL.blue, PAL.green][i % 3]);
      else peg(b, at.pos, [PAL.red, PAL.blue, PAL.yellow, PAL.green, PAL.purple, PAL.teal][(i * 5 + z + 6) % 6], z * Math.PI * 0.5, 0.95 + (i % 3) * 0.08);
    }
  for (const z of [-1, 1]) {
    const at = onRun(W1, 1.04, z * 0.112, -0.01);
    b.add(rbox(1.0, 0.012, 0.05, 0.004), SNOW, at.pos, at.quat);
  }

  group.add(b.mesh(plastic));

  // ---- movers: the start gate, reindeer and the sleigh
  const movers = [];
  for (const m of zone.movers) {
    const g = new ToyBuilder(THREE);
    if (m.look === 'gate') {
      const n = 9;
      for (let i = 0; i < n; i++) g.add(rbox(m.size[0], 0.011, m.size[2] / n, 0.0012), i % 2 ? PAL.white : PAL.red, [0, 0, (i + 0.5) * (m.size[2] / n) - m.size[2] / 2]);
      for (const z of [-1, 1]) g.add(rbox(0.01, 0.018, 0.008, 0.002), PAL.yellow, [0, 0, z * (m.size[2] / 2 + 0.008)]);
    } else if (m.look === 'sleigh') {
      // car 0 runs first: Rudolph and a second reindeer pull the sleigh (car 2)
      if (m.car < 2) reindeer(g, [0, 0.004, 0], [0, 0, 0], m.car === 0 ? PAL.red : 0x2a2238);
      else sleigh(g, [0, 0.004, 0], [0, 0, 0]);
      if (m.car > 0) for (const z of [-1, 1]) g.add(cyl(THREE, 0.0009, 0.0009, SLEIGH.pitch - 0.03, 6), 0xd7c08f, [SLEIGH.pitch / 2 - 0.004, 0.03, z * 0.008], [0, 0, Math.PI / 2]); // reins
    }
    const mesh = g.mesh(plastic);
    group.add(mesh);
    movers.push({ m, mesh });
  }

  // ---- props: slalom flags (flaps) and the barrier
  const props = zone.props.map((p) => {
    const g = new ToyBuilder(THREE);
    if (p.look === 'flag') {
      // a pole at the hinge, a stiff flag panel out to the tip; red and blue as in a real slalom
      const c = p.index % 2 ? PAL.blue : PAL.red;
      g.add(cyl(THREE, 0.0022, 0.0022, 0.05, 10), c, [0, 0.025, 0]);
      g.add(ball(THREE, 0.003, 10), PAL.white, [0, 0.05, 0]);
      g.add(rbox(FLAP.t, FLAP.h, FLAP.len - 0.004, 0.0012), c, [0, 0.0012 + FLAP.h / 2, FLAP.len / 2 + 0.002]);
      g.add(rbox(FLAP.t * 1.05, FLAP.h * 0.3, FLAP.len * 0.5, 0.0008), PAL.white, [0, 0.0012 + FLAP.h / 2, FLAP.len * 0.55]);
      g.add(cyl(THREE, 0.002, 0.002, FLAP.h + 0.004, 8), PAL.white, [0, 0.0012 + FLAP.h / 2, FLAP.len - 0.001]);
    } else {
      const n = Math.max(3, Math.round(p.len / 0.013));
      for (let i = 0; i < n; i++) g.add(rbox(0.0046, 0.0062, p.len / n, 0.0014), i % 2 ? PAL.white : PAL.red, [0, 0, p.dir * (i + 0.5) * (p.len / n)]);
      g.add(rbox(0.008, 0.012, 0.012, 0.002), PAL.dark, [0, 0, -p.dir * 0.006]);
      g.add(ball(THREE, 0.0042, 12), PAL.yellow, [0, 0, p.dir * p.len]);
    }
    const mesh = g.mesh(plastic);
    group.add(mesh);
    return { id: p.id, mesh };
  });

  return {
    group,
    update(t, playProp) {
      light.update(t);
      for (const { m, mesh } of movers) {
        const p = m.pose(t);
        mesh.position.set(...p.pos);
        mesh.quaternion.set(...p.quat);
        if (m.range) mesh.visible = p.x > m.range[0] - 0.36 && p.x < m.range[1] + 0.11; // inside a snowdrift
      }
      for (const { id, mesh } of props) playProp(id, t, mesh.position, mesh.quaternion);
    },
  };
}
