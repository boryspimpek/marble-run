// The picture of zone 3 (zones/space.js): a blanket with stars hangs round the desk; inside is a deep night sky with a
// neon track, toy planets, satellites, the black hole and the light at the far end. Which side of the blanket we are on
// follows from where the camera is (mode()), so it is the same in any frame order.
import { ToyBuilder, PAL, rbox } from '../toon.js';
import { SAT } from '../zones/space.js';
import { funnelSurface } from '../geometry.js';
import { cyl, ball } from './toys.js';
import { skyMaterial, blanketMaterial, planetMaterial, vortexMaterial } from './surfaces.js';

const HOLE = 0.12; // radius of the openings in the blanket
const step = (a, b, x) => ((x = Math.min(1, Math.max(0, (x - a) / (b - a)))), x * x * (3 - 2 * x));

export function buildSpaceView(THREE, { course, plastic, matte }) {
  const zone = course.zones.space;
  const desk = course.grounds[0];
  const [X0, X1] = desk.x;
  const [Z0, Z1] = desk.z;
  const top = desk.y - 0.055;
  const inside = new THREE.Group(); // the space toys
  const shell = new THREE.Group(); // blanket and the sky on its inner side, as seen from the room or through the openings
  const noInk = [];
  const react = [];
  const basic = (r, g, b, o = {}) => new THREE.MeshBasicMaterial({ color: new THREE.Color(r, g, b), ...o });

  // ---- where the track goes through the blanket
  const through = (run, x) => {
    const q = run.reduce((a, s) => (Math.abs(s.c[0] - x) < Math.abs(a.c[0] - x) ? s : a));
    return [x, q.c[1] + 0.05, q.c[2]];
  };
  const S1 = zone.runs[0].run;
  const S2 = zone.runs.at(-1).run;
  const entry = S1[0].c;
  const gates = [through(S1, X1), through(S2, X0)];

  // ---- blanket: folded cloth all round, openings cut out of the two short sides
  const sky = skyMaterial(THREE, THREE.BackSide);
  const cloth = blanketMaterial(THREE);
  const wall = (along, at, dir, from, to, gate) => {
    const n = Math.round((to - from) / 0.014);
    const m = Math.round(top / 0.014);
    const pos = [];
    const idx = [];
    for (let i = 0; i <= n; i++)
      for (let j = 0; j <= m; j++) {
        const u = from + ((to - from) * i) / n;
        const y = (top * j) / m;
        const g = gate ? Math.hypot(u - gate[2], y - gate[1]) : 9;
        const calm = step(HOLE, HOLE + 0.1, g) * (0.35 + 0.65 * (1 - y / top));
        const fold = at + dir * (0.004 + calm * (0.014 * (1 + Math.sin(u * 37 + 0.6 * Math.sin(u * 9))) + 0.005 * (1 + Math.sin(u * 83 + 1))));
        pos.push(...(along === 'z' ? [fold, y, u] : [u, y, fold]));
      }
    const open = (k) => gate && Math.hypot(pos[k * 3 + 2] - gate[2], pos[k * 3 + 1] - gate[1]) < HOLE;
    const flip = (along === 'z') === dir > 0;
    for (let i = 0; i < n; i++)
      for (let j = 0; j < m; j++) {
        const a = i * (m + 1) + j;
        const q = [a, a + 1, a + m + 1, a + m + 2];
        if (q.every(open)) continue;
        idx.push(...(flip ? [q[0], q[1], q[2], q[2], q[1], q[3]] : [q[0], q[2], q[1], q[2], q[3], q[1]]));
      }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    geo.setIndex(idx);
    geo.computeVertexNormals();
    const out = new THREE.Mesh(geo, cloth);
    out.castShadow = out.receiveShadow = true;
    const inn = new THREE.Mesh(geo, sky);
    noInk.push(inn);
    shell.add(out, inn);
  };
  wall('z', X1, 1, Z0, Z1, gates[0]);
  wall('z', X0, -1, Z0, Z1, gates[1]);
  wall('x', Z0, -1, X0, X1);
  wall('x', Z1, 1, X0, X1);
  const lidGeo = new THREE.BoxGeometry(X1 - X0, top - 0.02, Z1 - Z0);
  lidGeo.setIndex([...lidGeo.index.array].slice(12, 24)); // only ceiling and floor
  const lid = new THREE.Mesh(lidGeo, sky);
  lid.position.set((X0 + X1) / 2, top / 2, (Z0 + Z1) / 2);
  shell.add(lid);
  noInk.push(lid);
  // deep inside there is no blanket, only sky
  const deep = new THREE.Mesh(new THREE.BoxGeometry(12, 12, 12), sky);
  noInk.push(deep);

  // ---- the two openings: padded rings with bulbs, like air locks of a toy rocket
  const ringB = new ToyBuilder(THREE);
  const bulbs = [];
  gates.forEach((g, k) => {
    ringB.add(new THREE.TorusGeometry(HOLE + 0.004, 0.0155, 16, 64), k ? PAL.orange : PAL.white, g, [0, Math.PI / 2, 0]);
    for (const s of [-1, 1]) ringB.add(new THREE.TorusGeometry(HOLE + 0.02, 0.006, 10, 64), k ? PAL.yellow : PAL.red, [g[0] + s * 0.011, g[1], g[2]], [0, Math.PI / 2, 0]);
    for (let i = 0; i < 14; i++) {
      const a = (i / 14) * 2 * Math.PI;
      for (const s of [-1, 1]) {
        const m = new THREE.Mesh(ball(THREE, 0.0055, 12), basic(1, 1, 1));
        m.position.set(g[0] + s * 0.0165, g[1] + Math.sin(a) * (HOLE + 0.005), g[2] + Math.cos(a) * (HOLE + 0.005));
        shell.add(m);
        bulbs.push([m.material.color, i]);
      }
    }
  });
  shell.add(ringB.mesh(plastic));
  react.push((t) => bulbs.forEach(([c, i]) => ((Math.floor(t * 5) + i) % 2 ? c.setRGB(1.6, 1.25, 0.5) : c.setRGB(0.6, 0.36, 0.12))));

  // the light at the far end: bright from a distance, gone when the camera comes through
  const light = new THREE.Mesh(new THREE.CircleGeometry(HOLE + 0.003, 48), new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    side: THREE.DoubleSide,
    uniforms: { uA: { value: 1 } },
    vertexShader: 'varying vec2 vUv; void main() { vUv = uv * 2.0 - 1.0; gl_Position = projectionMatrix * modelViewMatrix * vec4( position, 1.0 ); }',
    fragmentShader: 'varying vec2 vUv; uniform float uA; void main() { float r = length( vUv ); gl_FragColor = vec4( mix( vec3( 2.2, 2.0, 1.6 ), vec3( 1.5, 1.05, 0.5 ), r ), uA ); }',
  }));
  light.position.set(X0 + 0.004, gates[1][1], gates[1][2]);
  light.rotation.y = Math.PI / 2;
  inside.add(light);
  noInk.push(light);

  // ---- planets
  const sphere = new THREE.SphereGeometry(1, 64, 40);
  const planet = (p, r, mat, spin = 0.15, tilt = 0.3) => {
    const m = new THREE.Mesh(sphere, mat);
    m.position.set(...p);
    m.scale.setScalar(r);
    inside.add(m);
    react.push((t) => m.rotation.set(tilt, t * spin, 0));
    return m;
  };
  const dust = (p, r0, r1, colors, tilt = [0, 0]) => {
    const g = new ToyBuilder(THREE);
    colors.forEach((c, i) => {
      const a = r0 + ((r1 - r0) * i) / colors.length;
      const b = r0 + ((r1 - r0) * (i + 0.8)) / colors.length;
      g.add(new THREE.RingGeometry(a, b, 96), c, [0, 0, 0], [-Math.PI / 2, 0, 0]);
    });
    const m = g.mesh(new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.DoubleSide }), { shadow: false });
    m.position.set(...p);
    m.rotation.set(tilt[0], 0, tilt[1]);
    inside.add(m);
  };
  const c0 = zone.planet;
  planet(c0, 0.15, planetMaterial(THREE, 0, 0xffa94d, 0xff7a3c, 0xffe0a0, 0.3), 0.35, 0.12);
  dust(c0, 0.178, 0.235, [0xc9854a, 0x8d5fd0, 0xe0b070, 0x6a4fb8]);
  const H = zone.F.center;
  planet([2.0, 0.2, 1.1], 0.19, planetMaterial(THREE, 2, 0x2f8df0, 0x57c266, 0xd9c27a), 0.12);
  planet([1.15, 0.2, 2.85], 0.14, planetMaterial(THREE, 1, 0xc9b6e8, 0x7d68b0, 0x9c87cc), 0.1);
  planet([1.75, 0.16, 2.6], 0.07, planetMaterial(THREE, 3, 0xff7fb0, 0xffc2d8, 0xffffff), 0.5);
  planet([0.1, 0.3, 1.35], 0.16, planetMaterial(THREE, 3, 0x22b8b0, 0x8ff0d8, 0xffffff), 0.2);
  planet([0.45, 0.1, 2.75], 0.1, planetMaterial(THREE, 0, 0xe8584a, 0xb83a52, 0xffb36b), 0.3);
  dust([0.45, 0.1, 2.75], 0.125, 0.17, [0xffcf8a, 0xd07050], [0.35, 0.2]);
  planet([2.9, 0.12, 2.3], 0.11, planetMaterial(THREE, 1, 0xffd45e, 0xc98a2b, 0xe0a63e), 0.1);
  planet([-0.3, 0.12, 2.5], 0.07, planetMaterial(THREE, 2, 0x8f5be8, 0xffa0d0, 0xffe0f0), 0.3);

  // ---- the black hole
  const g = new THREE.BufferGeometry();
  const f = funnelSurface(zone.F);
  g.setAttribute('position', new THREE.BufferAttribute(f.positions, 3));
  g.setIndex(new THREE.BufferAttribute(f.indices, 1));
  g.computeVertexNormals();
  inside.add(new THREE.Mesh(g, vortexMaterial(THREE, zone.F)));
  const rim = new THREE.Mesh(new THREE.TorusGeometry(zone.F.R + 0.002, 0.0042, 12, 120), basic(1.7, 0.62, 1.15));
  rim.rotation.x = Math.PI / 2;
  rim.position.set(H[0], H[1] + zone.F.wall, H[2]);
  inside.add(rim);
  // rubble drifting round under the rim
  for (const [n, r0, r1, w, y] of [[26, 0.2, 0.3, 0.5, -0.07], [20, 0.16, 0.24, 0.8, -0.12]]) {
    const b = new ToyBuilder(THREE);
    for (let i = 0; i < n; i++) {
      const a = (i / n) * 2 * Math.PI + Math.sin(i * 7) * 0.1;
      const r = r0 + (r1 - r0) * Math.abs(Math.sin(i * 12.9));
      const s = 0.006 + 0.009 * Math.abs(Math.sin(i * 4.7));
      b.add(new THREE.IcosahedronGeometry(1, 0), [0x8d84b8, 0x6f66a0, 0xb0a4d8][i % 3], [Math.cos(a) * r, Math.sin(i * 3.1) * 0.02, Math.sin(a) * r], [i, i * 2, 0], [s, s * 0.8, s * 1.1]);
    }
    const m = b.mesh(matte, { shadow: false });
    m.position.set(H[0], H[1] + y, H[2]);
    inside.add(m);
    react.push((t) => (m.rotation.y = t * w));
  }
  const back = zone.fixed.find((i) => i.look === 'backstop');
  const bs = new ToyBuilder(THREE);
  bs.add(rbox(...back.size, 0.002), PAL.purple, back.pos, back.quat);
  inside.add(bs.mesh(plastic, { shadow: false }));

  // ---- a toy astronaut being pulled round the hole, a rocket circling the big planet, a curious flying saucer
  const toy = (make) => {
    const b = new ToyBuilder(THREE);
    make(b);
    const m = b.mesh(plastic, { shadow: false });
    inside.add(m);
    return m;
  };
  const astro = toy((b) => {
    b.add(cyl(THREE, 0.0085, 0.011, 0.024, 18), PAL.white, [0, 0.004, 0]);
    b.add(ball(THREE, 0.0118, 20), PAL.white, [0, 0.026, 0]);
    b.add(ball(THREE, 0.0095, 18), 0xffb347, [0.0045, 0.026, 0], null, [0.9, 0.8, 1]);
    b.add(rbox(0.008, 0.02, 0.017, 0.002), PAL.grey, [-0.0115, 0.008, 0]);
    for (const s of [-1, 1]) {
      b.add(cyl(THREE, 0.0034, 0.0034, 0.018, 10), PAL.white, [0.002, 0.012, s * 0.0145], [s * 1.0, 0, 0]);
      b.add(cyl(THREE, 0.0038, 0.0042, 0.014, 10), PAL.white, [0, -0.013, s * 0.0052], [s * 0.2, 0, 0]);
      b.add(ball(THREE, 0.0046, 10), PAL.red, [0.001, -0.021, s * 0.0066]);
    }
  });
  react.push((t) => {
    const a = -t * 0.55;
    astro.position.set(H[0] + Math.cos(a) * 0.235, H[1] + 0.085 + 0.01 * Math.sin(t * 0.9), H[2] + Math.sin(a) * 0.235);
    astro.rotation.set(t * 0.7, -a, 0.5 * Math.sin(t * 0.6));
  });
  const rocket = toy((b) => {
    b.add(cyl(THREE, 0.011, 0.0095, 0.03, 22), PAL.white, [0, 0, 0]);
    b.add(cyl(THREE, 0.0015, 0.011, 0.02, 22), PAL.red, [0, 0.025, 0]);
    b.add(cyl(THREE, 0.0075, 0.0095, 0.005, 18), PAL.dark, [0, -0.0175, 0]);
    b.add(ball(THREE, 0.0048, 14), PAL.blue, [0.0095, 0.006, 0]);
    for (let i = 0; i < 3; i++) {
      const a = (i / 3) * 2 * Math.PI + 1;
      b.add(rbox(0.012, 0.018, 0.0026, 0.001), PAL.red, [Math.cos(a) * 0.0135, -0.0125, Math.sin(a) * 0.0135], [0, -a, -0.35]);
    }
  });
  const flame = new THREE.Mesh(cyl(THREE, 0.006, 0.0005, 0.026, 14), basic(1.9, 0.95, 0.25));
  flame.position.y = -0.033;
  rocket.add(flame);
  noInk.push(flame);
  const up = new THREE.Vector3(0, 1, 0);
  const dir = new THREE.Vector3();
  react.push((t) => {
    const a = t * 1.5;
    const at = (q) => [Math.cos(q) * 0.2, 0.115 * Math.sin(q * 1 + 0.6), Math.sin(q) * 0.2];
    const p = at(a);
    const q = at(a + 0.02);
    rocket.position.set(c0[0] + p[0], c0[1] + p[1], c0[2] + p[2]);
    rocket.quaternion.setFromUnitVectors(up, dir.set(q[0] - p[0], q[1] - p[1], q[2] - p[2]).normalize());
    flame.scale.set(1, 0.8 + 0.25 * Math.sin(t * 47) + 0.15 * Math.sin(t * 71), 1);
  });
  const ufo = toy((b) => {
    b.add(ball(THREE, 0.042, 32), PAL.grey, [0, 0, 0], null, [1, 0.26, 1]);
    b.add(cyl(THREE, 0.026, 0.044, 0.007, 36), PAL.teal, [0, 0.0045, 0]);
    b.add(ball(THREE, 0.0125, 18), 0x8fe05a, [0, 0.022, 0], null, [1, 1.1, 1]);
    for (const s of [-1, 1]) {
      b.add(ball(THREE, 0.0048, 12), PAL.white, [0.0105, 0.0245, s * 0.0052]);
      b.add(ball(THREE, 0.0026, 10), 0x1c1430, [0.0146, 0.024, s * 0.0049]);
      b.add(cyl(THREE, 0.0009, 0.0009, 0.013, 8), 0x8fe05a, [0, 0.038, s * 0.005], [s * 0.35, 0, 0]);
      b.add(ball(THREE, 0.0028, 10), PAL.yellow, [0, 0.0445, s * 0.0073]);
    }
  });
  const ufoL = [];
  for (let i = 0; i < 10; i++) {
    const a = (i / 10) * 2 * Math.PI;
    const m = new THREE.Mesh(ball(THREE, 0.0036, 10), basic(1, 1, 1));
    m.position.set(Math.cos(a) * 0.0385, 0, Math.sin(a) * 0.0385);
    ufo.add(m);
    ufoL.push(m.material.color);
  }
  const [dockX, dockY, dockZ] = S1.find((q) => q.tag === 'dock').c;
  react.push((t, look) => {
    // it waits by the docking bay and follows the leaders along it
    const w = step(dockX + 0.5, dockX + 0.1, look.x) * step(dockX - 1.0, dockX - 0.6, look.x);
    const px = dockX - 0.3;
    ufo.position.set(px + (look.x - 0.3 - px) * 0.8 * w, dockY + 0.1 + 0.012 * Math.sin(t * 2.1), dockZ - 0.17 + 0.03 * Math.sin(t * 0.8));
    ufo.rotation.set(0.12 * Math.sin(t * 1.7), Math.atan2(-(look.z - ufo.position.z), look.x - ufo.position.x), 0.1 * Math.sin(t * 2.3));
    ufoL.forEach((c, i) => ((i + Math.floor(t * 8)) % 5 ? c.setRGB(0.45, 0.2, 0.5) : c.setRGB(1.8, 0.7, 1.6)));
  });

  // ---- satellites
  const props = zone.props.map((p) => {
    const b = new ToyBuilder(THREE);
    const gold = p.index ? 0xffb02e : 0xe8e6f5;
    b.add(cyl(THREE, SAT.hub, SAT.hub, 0.02, 24), gold, [0, 0, 0]);
    b.add(cyl(THREE, 0.011, 0.015, 0.014, 20), PAL.red, [0, 0.017, 0]);
    b.add(cyl(THREE, 0.015, 0.004, 0.009, 24), PAL.white, [0, 0.031, 0], [0.5, 0, 0]);
    b.add(cyl(THREE, 0.0012, 0.0012, 0.02, 8), PAL.grey, [0, 0.038, 0.004], [0.5, 0, 0]);
    for (let k = 0; k < SAT.arms; k++) {
      const an = (k / SAT.arms) * 2 * Math.PI + p.index * 0.5;
      b.at([0, 0, 0], [0, an, 0], 1, () => {
        b.add(rbox(SAT.r - SAT.hub, 0.0022, 0.0034, 0.0006), PAL.white, [(SAT.r + SAT.hub) / 2, 0.0058, 0]);
        b.add(rbox(SAT.r - SAT.hub, 0.0018, 0.0034, 0.0006), PAL.white, [(SAT.r + SAT.hub) / 2, -0.0058, 0]);
        for (let i = 0; i < 5; i++) b.add(rbox(0.0158, 0.0102, 0.0026, 0.0005), i % 2 ? 0x2f6df0 : 0x4b8cff, [SAT.hub + 0.0095 + i * 0.0171, 0, 0]);
      });
    }
    const m = b.mesh(plastic, { shadow: false });
    inside.add(m);
    const lamp = new THREE.Mesh(ball(THREE, 0.0032, 10), basic(1, 1, 1));
    lamp.position.set(0, 0.047, 0.009);
    m.add(lamp);
    react.push((t) => (Math.floor(t * 2 + p.index * 0.5) % 2 ? lamp.material.color.setRGB(2, 0.3, 0.2) : lamp.material.color.setRGB(0.4, 0.06, 0.06)));
    return { id: p.id, m };
  });

  return {
    inside,
    shell,
    deep,
    noInk,
    /** inside: 0…1 from the shot, or null (free camera) = from the point the camera looks at → dark: 0…1, how much the
     * eyes have got used to the dark; room: is the room, or a bit of it through an opening, to be seen */
    mode(look, inside = null) {
      if (inside != null) return { dark: inside, room: inside < 0.6 };
      if (look.y > entry[1] + 0.06) return { dark: 0, room: true };
      return {
        dark: step(X1 + 0.12, X1 - 0.24, look.x) * step(X0 - 0.56, X0 - 0.2, look.x),
        room: (look.x > X1 - 0.4 && Math.abs(look.z - entry[2]) < 0.12) || look.x < X0 + 0.65,
      };
    },
    update(t, playProp, look, cam) {
      for (const { id, m } of props) playProp(id, t, m.position, m.quaternion);
      for (const r of react) r(t, look);
      deep.position.copy(cam);
      const a = step(0.4, 1.0, cam.x - X0);
      light.material.uniforms.uA.value = a;
      light.visible = a > 0.01 && cam.x < X1;
    },
  };
}
