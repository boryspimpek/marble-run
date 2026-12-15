// The finish on the floor of the room: the track comes out from under the blanket over a round rug, between two stands
// full of peg dolls that jump when the winner comes in.
import { ToyBuilder, PAL, rbox } from '../toon.js';
import { sampleAt, runPoint } from '../geometry.js';
import { FINISH } from '../playback.js';
import { cyl, ball, peg, teddy } from './toys.js';
import { createConfetti } from './confetti.js';

export function buildFinishView(THREE, { course, plastic, matte }) {
  const group = new THREE.Group();
  const run = course.finish.run;
  const s = course.finish.s;
  const b = new ToyBuilder(THREE);
  const rug = new ToyBuilder(THREE);
  const pop = new ToyBuilder(THREE);
  const q = sampleAt(run, s);
  const yaw = Math.atan2(-q.f[2], q.f[0]);

  // arch with a checkered banner over the line; the camera stands beyond the podium, the marbles come through towards it
  const e = run.at(-1);
  b.at([q.c[0], q.c[1], q.c[2]], [0, yaw, 0], 1, () => {
    const w = q.w / 2 + 0.026;
    for (const z of [-1, 1]) {
      b.add(cyl(THREE, 0.0065, 0.0075, 0.145 + q.c[1], 16), PAL.red, [0, (0.145 - q.c[1]) / 2, z * w]);
      b.add(ball(THREE, 0.011, 16), PAL.yellow, [0, 0.15, z * w]);
    }
    const n = 14;
    const c = (2 * w) / n;
    for (let i = 0; i < n; i++) for (let j = 0; j < 3; j++) b.add(rbox(0.006, c, c, 0.0008), (i + j) % 2 ? 0x2a2638 : PAL.white, [0, 0.122 + j * c, (i + 0.5 - n / 2) * c]);
  });

  // places for the first three: gold, silver and bronze kerbs, a cup next to each
  const at = (ss, x, y = 0) => runPoint(run, ss, x, y);
  const cup = (p, c, k) => b.at(p, [0, yaw, 0], k, () => {
    b.add(rbox(0.02, 0.008, 0.02, 0.002), PAL.dark, [0, 0.004, 0]);
    b.add(cyl(THREE, 0.0025, 0.0065, 0.011, 18), c, [0, 0.0135, 0]);
    b.add(cyl(THREE, 0.0115, 0.005, 0.016, 26), c, [0, 0.027, 0]);
    b.add(cyl(THREE, 0.0125, 0.0115, 0.0025, 26), c, [0, 0.036, 0]);
    for (const e of [-1, 1]) b.add(new THREE.TorusGeometry(0.0055, 0.0014, 10, 20), c, [0, 0.028, e * 0.0125], [0, Math.PI / 2, 0]);
  });
  [[0xffc928, 0.85], [0xd5dbea, 0.7], [0xd98a4a, 0.6]].forEach(([c, k], i) => {
    const ss = e.s - 0.0085 - 0.011 - i * 0.0222;
    for (const side of [-1, 1]) b.add(rbox(0.0212, 0.02, 0.0115, 0.002), c, at(ss, side * (e.w / 2 + 0.0072), 0.0085), [0, yaw, 0]);
    const p = at(ss - 0.002, 0.05);
    const h = 0.034 - i * 0.008;
    b.add(rbox(0.0216, h + p[1], 0.03, 0.002), [PAL.red, PAL.blue, PAL.green][i], [p[0], (p[1] + h) / 2 - 0.004, p[2]], [0, yaw, 0]);
    cup([p[0], p[1] + h - 0.004, p[2]], c, k);
  });

  // stands: three steps of big bricks on both sides of the last metre
  const L = run.at(-1).s;
  const crowd = Array.from({ length: 5 }, () => new ToyBuilder(THREE));
  const cols = [PAL.red, PAL.blue, PAL.yellow, PAL.green, PAL.purple, PAL.teal, PAL.orange, PAL.pink];
  let k = 0;
  for (const side of [-1, 1])
    for (let row = 0; row < 3; row++) {
      const n = 7;
      const from = s - 0.1;
      const len = L - from + 0.04;
      for (let i = 0; i < n; i++) {
        const ss = from + (len * (i + 0.5)) / n;
        const p = runPoint(run, Math.min(L, ss), side * (0.092 + row * 0.034), 0);
        const over = Math.max(0, ss - L);
        const x = p[0] + q.f[0] * over;
        const z = p[2] + q.f[2] * over;
        const h = p[1] - 0.012 + row * 0.02;
        b.add(rbox(len / n - 0.0008, h, 0.0335, 0.002), cols[(i + row * 3 + (side > 0 ? 2 : 0)) % 7], [x, h / 2, z], [0, yaw, 0]);
        for (const d of [-0.25, 0.25]) {
          if (Math.sin(k * 17.3 + row) > 0.82) { k++; continue; } // an empty seat here and there
          peg(crowd[k % 5], [x + (q.f[0] * d * len) / n, h, z + (q.f[2] * d * len) / n], cols[(k * 5) % 8], yaw + side * Math.PI * 0.5 + 0.25 * Math.sin(k * 3.1), 0.94 + 0.12 * Math.abs(Math.sin(k * 5.3)));
          k++;
        }
      }
    }
  const hop = crowd.map((c) => {
    const m = c.mesh(plastic);
    group.add(m);
    return m;
  });

  // the rug
  const c = [e.c[0] + 0.25, 0, e.c[2]];
  [[1.05, PAL.cream], [1.0, PAL.blue], [0.84, PAL.cream], [0.78, PAL.orange], [0.6, PAL.cream], [0.54, PAL.teal], [0.36, PAL.cream], [0.3, PAL.pink]].forEach(([r, col], i) => rug.add(new THREE.CylinderGeometry(r, r, 0.006, 96), col, [c[0], i * 0.0007, c[2]]));
  group.add(b.mesh(plastic), rug.mesh(matte));

  // two party poppers by the line
  const guns = [-1, 1].map((side) => {
    const p = new THREE.Vector3(...at(s - 0.03, side * (q.w / 2 + 0.014), 0.012));
    const aim = new THREE.Vector3(...q.right).multiplyScalar(-side * 0.22).add(new THREE.Vector3(q.f[0] * 0.42, 1, q.f[2] * 0.42)).normalize();
    pop.add(cyl(THREE, 0.011, 0.004, 0.03, 20), side > 0 ? PAL.purple : PAL.teal, p.toArray(), new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), aim));
    pop.add(cyl(THREE, 0.0118, 0.0118, 0.004, 20), PAL.yellow, p.clone().addScaledVector(aim, 0.015).toArray(), new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), aim));
    return { pos: p.addScaledVector(aim, 0.018), dir: aim };
  });
  group.add(pop.mesh(plastic));
  const times = [FINISH[0]?.t, Math.max(...FINISH.map((f) => f.t ?? 0))].filter((t) => t > 0);
  const floor = (x, z) => {
    const ss = (x - run[0].c[0]) * q.f[0] + (z - run[0].c[2]) * q.f[2];
    const side = Math.abs((x - run[0].c[0]) * q.right[0] + (z - run[0].c[2]) * q.right[2]);
    if (ss > 0 && ss < L) {
      const r = sampleAt(run, ss);
      if (side < r.w / 2) return r.c[1];
      if (ss > s - 0.1 && side > 0.075 && side < 0.177) return r.c[1] - 0.012 + Math.floor((side - 0.075) / 0.034) * 0.02;
    }
    return 0.0085;
  };
  const confetti = times.length ? createConfetti(THREE, { guns, times, floor }) : null;
  if (confetti) group.add(confetti.mesh);

  // the teddy behind the stands: peeps over them and rocks for joy
  const bear = new THREE.Group();
  {
    const tb = new ToyBuilder(THREE);
    teddy(tb, [0, 0, 0], 0, 0.2);
    bear.add(tb.mesh(matte));
    const p = at(L, -0.1);
    bear.position.set(p[0] + q.f[0] * 0.26, 0.004, p[2] + q.f[2] * 0.26);
    group.add(bear);
  }

  const t0 = FINISH[0]?.t ?? 1e9;
  return {
    group,
    update(t) {
      confetti?.update(t);
      const joy = t < t0 - 0.4 ? 0 : Math.min(1, (t - t0 + 0.4) * 2) * (0.35 + 0.65 * Math.exp(-Math.max(0, t - t0 - 2) * 0.8));
      bear.rotation.set(joy * 0.13 * Math.sin((t - t0) * 7), yaw + Math.PI - 0.15, 0, 'YXZ');
      // a wave of hops for every marble that comes in, wildest for the first
      hop.forEach((m, i) => {
        let a = 0;
        FINISH.forEach((f, n) => {
          if (f.t == null) return;
          const u = t - f.t + 0.5;
          if (u > 0) a = Math.max(a, (n ? 0.55 : 1) * Math.exp(-Math.max(0, u - (n ? 0.8 : 2.2)) * 1.4) * Math.min(1, u * 3));
        });
        m.position.y = a * 0.016 * Math.abs(Math.sin((t - t0) * (6.2 + i * 0.7) + i * 1.3));
      });
    },
  };
}
