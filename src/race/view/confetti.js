// Confetti from two party poppers by the finish line: once for the winner, once when everybody is home. Every piece
// follows a formula (shot up, slowed by the air, then fluttering down to wherever it lands), so it is a pure function of t.
import { toon, PAL } from '../toon.js';

const K = 2.6; // how quickly the air stops a piece [1/s]
const FALL = 0.3; // falling speed of a fluttering piece [m/s]

/** guns: [{ pos, dir }], times: [s], floor(x, z) → height where a piece comes to rest */
export function createConfetti(THREE, { guns, times, floor, per = 170 }) {
  const n = per * guns.length * times.length;
  const mesh = new THREE.InstancedMesh(new THREE.BoxGeometry(0.0085, 0.0004, 0.0055), toon(THREE, { key: 'confetti', glow: 'totalEmissiveRadiance += diffuseColor.rgb * 0.18;' }), n);
  mesh.geometry.setAttribute('part', new THREE.BufferAttribute(new Float32Array(mesh.geometry.attributes.position.count), 1));
  mesh.frustumCulled = false;
  mesh.castShadow = true;
  let seed = 99;
  const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  const colors = [PAL.red, PAL.orange, PAL.yellow, PAL.green, PAL.teal, PAL.blue, PAL.purple, PAL.pink, PAL.white];
  const side = new THREE.Vector3();
  const up = new THREE.Vector3(0, 1, 0);
  const list = [];
  for (const t0 of times)
    for (const g of guns) {
      side.crossVectors(g.dir, up).normalize();
      const up2 = new THREE.Vector3().crossVectors(side, g.dir).normalize();
      for (let i = 0; i < per; i++) {
        const a = rnd() * 2 * Math.PI;
        const r = Math.sqrt(rnd()) * 0.36;
        const v = g.dir.clone().addScaledVector(side, Math.cos(a) * r).addScaledVector(up2, Math.sin(a) * r).multiplyScalar(1.1 + 1.5 * rnd());
        const p = { t0, p: g.pos, v, w: 3 + rnd() * 6, f: rnd() * 6.28, sway: 0.006 + rnd() * 0.012, ax: new THREE.Vector3(rnd() - 0.5, rnd() * 0.4, rnd() - 0.5).normalize(), spin: 5 + rnd() * 12, yaw: rnd() * 6.28 };
        // where and when it lands
        p.x = g.pos.x + v.x / K;
        p.z = g.pos.z + v.z / K;
        p.y = floor(p.x, p.z) + 0.0008 + rnd() * 0.0012;
        let land = 0.2;
        while (height(p, land) > p.y && land < 12) land += 0.02;
        p.land = land;
        list.push(p);
      }
    }
  list.forEach((_, i) => mesh.setColorAt(i, new THREE.Color(colors[i % colors.length])));
  function height(p, u) {
    return p.p.y - FALL * u + ((p.v.y + FALL) * (1 - Math.exp(-K * u))) / K;
  }
  const m = new THREE.Matrix4();
  const q = new THREE.Quaternion();
  const flat = new THREE.Quaternion();
  const pos = new THREE.Vector3();
  const one = new THREE.Vector3(1, 1, 1);
  const none = new THREE.Vector3(0, 0, 0);
  return {
    mesh,
    update(t) {
      mesh.visible = t > times[0];
      if (!mesh.visible) return;
      list.forEach((p, i) => {
        const u = t - p.t0;
        if (u < 0) {
          m.compose(p.p, q.identity(), none);
        } else {
          const e = (1 - Math.exp(-K * u)) / K;
          const down = Math.min(1, Math.max(0, (u - p.land + 0.25) / 0.25)); // settles flat
          const s = p.sway * Math.min(1, u * 1.5) * (1 - down);
          pos.set(p.p.x + p.v.x * e + s * Math.sin(p.w * u + p.f), Math.max(p.y, height(p, u)), p.p.z + p.v.z * e + s * Math.cos(p.w * u * 0.8 + p.f));
          flat.setFromAxisAngle(up, p.yaw);
          q.setFromAxisAngle(p.ax, p.f + p.spin * Math.min(u, p.land)).slerp(flat, down);
          m.compose(pos, q, one);
        }
        mesh.setMatrixAt(i, m);
      });
      mesh.instanceMatrix.needsUpdate = true;
    },
  };
}
