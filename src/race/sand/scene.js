// The picture of the film "sand": a sandpit in the garden on a sunny day. Same cartoon look, marbles and post-processing
// as scene.js; the sand lies at y = 0, the track is a groove in hills of sand (groundAt), no pillars.
import { buildCourse } from '../course.js';
import { runVisual, sampleAt, runPoint, basisQuat } from '../geometry.js';
import { N, FRAMES, FPS, SIM, createPlayback, createPropPlayback, framePos, wobble } from '../playback.js';
import { MARBLES } from '../lineup.js';
import { toon, ToyBuilder, PAL, U, rbox } from '../toon.js';
import { createPost } from '../post.js';
import { createMarbles } from '../view/marbles.js';
import { cyl, ball } from '../view/toys.js';
import { createConfetti } from '../view/confetti.js';
import { rod, rock } from '../candy/toys.js';
import { SCOOP, SIEVE, MOLE, PIN, GRAB, DUMP, GATE } from './course.js';
import { grooveMaterial, sandMaterial, lawnMaterial } from './surfaces.js';
import { TOY, MIX, SAND, SAND2, tower, bucket, spade, star, beachBall, lorry, duck, mole, crab, sails } from './toys.js';

export const LOOK = { background: 0x8fd6ff, sun: 2.5, sunColor: 0xfff0cf, shade: 0xb9c4ff, shadeK: 1.45, glow: 0.08, line: 1, saturation: 1.1, marbles: 0.05 };
const SUN_DIR = [0.5, 1, 0.45];
const BOX = { x: [-0.72, 2.0], z: [-1.62, 0.98] }; // inside of the wooden frame
const smooth = (u) => ((u = Math.min(1, Math.max(0, u))), u * u * (3 - 2 * u));
const STAND = 0.15; // height of the terrace under the digger
const frac = (x) => x - Math.floor(x);

export function createMarbleScene(THREE, { scene, renderer, camera, settings, width, height, ss = 1, hides }) {
  const P = { ...LOOK };
  const root = new THREE.Group();
  scene.add(root);
  scene.background = new THREE.Color(P.background);
  const course = buildCourse();
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFShadowMap;
  const post = createPost(THREE, renderer, width, height, { ss });
  const V = (p) => new THREE.Vector3(...p);

  const ambient = new THREE.AmbientLight(P.shade, P.shadeK);
  const sun = new THREE.DirectionalLight(P.sunColor, P.sun);
  sun.castShadow = true;
  sun.shadow.mapSize.set(4096, 4096);
  sun.shadow.bias = -0.0002;
  sun.shadow.normalBias = 0.0012;
  sun.shadow.radius = 1.2;
  const sc = sun.shadow.camera;
  sc.near = 0.1;
  sc.far = 12;
  root.add(ambient, sun, sun.target);

  const plastic = toon(THREE, { vertexColors: true, gloss: 0.9 });
  const flat = toon(THREE, { vertexColors: true });
  const lit = toon(THREE, { key: 'lit', vertexColors: true, glow: 'totalEmissiveRadiance += diffuseColor.rgb * 0.5;' });
  const shadowy = (m) => ((m.castShadow = m.receiveShadow = true), m);
  const geomFrom = ({ positions, trk, face, indices }) => {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    g.setAttribute('trk', new THREE.BufferAttribute(trk, 4));
    g.setAttribute('face', new THREE.BufferAttribute(face, 1));
    g.setIndex(new THREE.BufferAttribute(indices, 1));
    g.computeVertexNormals();
    return g;
  };
  const b = new ToyBuilder(THREE); // matt
  const s = new ToyBuilder(THREE); // shiny
  const reacting = [];
  const place = (m, p) => {
    m.position.set(...p.pos);
    m.quaternion.set(...p.quat);
  };
  const mover = (id) => course.movers.find((m) => m.id === id);
  const add = (t, mat, opt) => {
    const m = t.mesh(mat, opt);
    root.add(m);
    return m;
  };

  // ---------------------------------------------------------------- groove (low walls in the picture)
  const run = (id) => course.runs.find((r) => r.id === id).run;
  const [A, C] = ['A', 'C'].map(run);
  const groove = grooveMaterial(THREE);
  const LOW = { groove: 0.018, edge: 0.016, tray: 0.02, moles: 0.016, bend: 0.018, queue: 0.016 };
  for (const R of [A, C]) root.add(shadowy(new THREE.Mesh(geomFrom(runVisual(R.map((q) => ({ ...q, h: Math.min(q.h, LOW[q.tag] ?? 1) })))), groove)));

  // ---------------------------------------------------------------- hills of sand under the track
  const hub = course.digger.hub;
  const inside = (x, z, m = 0) => Math.min(x - BOX.x[0], BOX.x[1] - x, z - BOX.z[0], BOX.z[1] - z) - m;
  const bed = []; // [x, y, z, half width] of everything that lies on the sand
  for (const R of [A, C]) R.forEach((q, i) => i % 4 === 0 && bed.push([q.c[0], q.c[1] - (R === C ? 0.004 : 0.004) + (LOW[q.tag] ? 0.006 : -0.008), q.c[2], q.w / 2 + 0.004, q.c[1] - 0.013]));
  for (const l of course.fixed.filter((f) => f.look === 'ledge')) bed.push([l.pos[0], l.pos[1] - 0.004, l.pos[2], 0.022, l.pos[1] - 0.004]);
  const rest = course.digger.scoop(0).pos;
  const bedAt = (x, z) => {
    let top = 0;
    let cap = 9;
    for (const [px, py, pz, w, under] of bed) {
      const d = Math.hypot(px - x, pz - z);
      if (d < w + 0.004) cap = Math.min(cap, under);
      const e = Math.max(0, d - w - 0.012);
      top = Math.max(top, py - e * 1.15 - 1.3 * e * e * Math.max(0, 0.6 - e));
    }
    // the digger stands on a terrace
    const h = Math.hypot(x - hub[0], z - hub[2]);
    top = Math.max(top, STAND - Math.max(0, h - 0.15) * 1.15);
    if (h < 0.28) cap = Math.min(cap, STAND + 1.6 * Math.max(0, h - 0.15));
    // … and its bucket waits in a pit
    const r = Math.hypot(x - rest[0], z - rest[2]);
    cap = Math.min(cap, rest[1] - 0.016 + 1.7 * Math.max(0, r - 0.092));
    return Math.min(top, cap);
  };
  const groundAt = (x, z) => {
    const y = bedAt(x, z);
    return Math.max(y, 0.012 + 0.011 * Math.sin(x * 6.1 + 1) * Math.sin(z * 5.3) * smooth(1 - y * 20));
  };
  {
    const step = 0.009;
    const [nx, nz] = [Math.round((BOX.x[1] - BOX.x[0]) / step), Math.round((BOX.z[1] - BOX.z[0]) / step)];
    const pos = new Float32Array((nx + 1) * (nz + 1) * 3);
    const idx = [];
    for (let j = 0, k = 0; j <= nz; j++)
      for (let i = 0; i <= nx; i++, k += 3) {
        const [x, z] = [BOX.x[0] + i * step, BOX.z[0] + j * step];
        pos.set([x, groundAt(x, z), z], k);
        if (i < nx && j < nz) {
          const a = j * (nx + 1) + i;
          idx.push(a, a + nx + 1, a + 1, a + 1, a + nx + 1, a + nx + 2);
        }
      }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    geo.setIndex(idx);
    geo.computeVertexNormals();
    root.add(shadowy(new THREE.Mesh(geo, sandMaterial(THREE))));
  }

  // ---------------------------------------------------------------- start: the sandcastle
  const a0 = A[0].c;
  const g0 = runPoint(A, 0.27, 0, 0);
  {
    const y = a0[1] - 0.014;
    b.add(rbox(0.2, 0.3, 0.33, 0.01), SAND, [a0[0] + 0.095, y - 0.06, a0[2]]);
    for (let i = 0; i < 7; i++) b.add(rbox(0.026, 0.026, 0.026, 0.004), SAND2, [a0[0] + 0.008, y + 0.1, a0[2] + (i - 3) * 0.044]);
    for (const e of [-1, 1]) {
      tower(b, [a0[0] + 0.02, y - 0.08, a0[2] + e * 0.17], 0.05, 0.22, e > 0 ? TOY.red : TOY.blue);
      tower(b, [g0[0] + 0.012, g0[1] - 0.1, a0[2] + e * 0.14], 0.028, 0.17, e > 0 ? TOY.yellow : TOY.green);
      // shells on the wall
      star(s, [a0[0] + 0.197, y - 0.02, a0[2] + e * 0.08], 0.02, TOY.orange);
    }
    tower(b, [a0[0] + 0.12, y + 0.06, a0[2]], 0.07, 0.12, TOY.purple);
    const w = course.fixed.find((f) => f.look === 'wall');
    b.add(rbox(...w.size, 0.002), SAND2, w.pos, w.quat);
    rod(b, [g0[0] + 0.012, g0[1] + 0.088, a0[2] - 0.12], [g0[0] + 0.012, g0[1] + 0.088, a0[2] + 0.12], 0.004, TOY.wood);
  }
  const lights = [-1, 0, 1].map((e) => {
    const t = new ToyBuilder(THREE);
    t.add(ball(THREE, 0.0125, 24), 0xffffff, [0, 0, 0]);
    b.add(cyl(THREE, 0.005, 0.007, 0.007, 14), TOY.dark, [g0[0] + 0.012, g0[1] + 0.08, a0[2] + e * 0.05]);
    const m = add(t, toon(THREE, { key: 'bulb', gloss: 0.8, glow: 'totalEmissiveRadiance += diffuseColor.rgb * 0.55;' }));
    m.position.set(g0[0] + 0.012, g0[1] + 0.066, a0[2] + e * 0.05);
    return m.material;
  });
  for (const [id, c] of [['gate', TOY.red], ['barrier', TOY.blue]]) {
    const it = mover(id);
    const t = new ToyBuilder(THREE);
    const n = id === 'gate' ? 9 : 5;
    for (let i = 0; i < n; i++) t.add(rbox(it.size[0], it.size[1], it.size[2] / n, 0.001), i % 2 ? PAL.white : c, [0, 0, ((i + 0.5) / n - 0.5) * it.size[2]]);
    const m = add(t, plastic);
    reacting.push((time) => place(m, it.pose(time)));
  }

  // ---------------------------------------------------------------- digger
  {
    const gy = groundAt(hub[0], hub[2]);
    for (const e of [-1, 1]) {
      s.add(rbox(0.22, 0.05, 0.05, 0.022), TOY.dark, [hub[0], gy + 0.024, hub[2] + e * 0.066]);
      for (let i = 0; i < 4; i++) s.add(cyl(THREE, 0.016, 0.016, 0.054, 20), TOY.orange, [hub[0] + (i - 1.5) * 0.05, gy + 0.024, hub[2] + e * 0.066], [Math.PI / 2, 0, 0]);
    }
    s.add(cyl(THREE, 0.05, 0.056, 0.03, 30), TOY.dark, [hub[0], gy + 0.052, hub[2]]);
    const shoulder = [0.05, gy + 0.14];
    const t = new ToyBuilder(THREE); // turns about y; its x points along the arm
    t.add(rbox(0.19, 0.05, 0.13, 0.014), TOY.yellow, [-0.02, gy + 0.088, 0]);
    t.add(rbox(0.06, 0.052, 0.136, 0.018), TOY.orange, [-0.1, gy + 0.11, 0]);
    t.add(rbox(0.086, 0.1, 0.07, 0.012), TOY.yellow, [0.012, gy + 0.158, 0.034]);
    t.add(rbox(0.07, 0.055, 0.0745, 0.006), 0xbfe8ff, [0.012, gy + 0.17, 0.034]);
    t.add(rbox(0.0885, 0.05, 0.052, 0.006), 0xbfe8ff, [0.012, gy + 0.168, 0.034]);
    t.add(rbox(0.1, 0.012, 0.082, 0.006), TOY.orange, [0.012, gy + 0.212, 0.034]);
    for (const e of [-1, 1]) t.add(rbox(0.05, 0.07, 0.01, 0.004), TOY.orange, [shoulder[0], gy + 0.13, -0.034 + e * 0.02]);
    t.add(cyl(THREE, 0.007, 0.007, 0.05, 14), TOY.dark, [-0.085, gy + 0.155, -0.04]);
    const cab = add(t, plastic);
    cab.position.set(hub[0], 0, hub[2]);
    const limb = (L, r0, c) => {
      const k = new ToyBuilder(THREE);
      k.add(rbox(L + 0.02, r0, 0.026, 0.008), c, [L / 2, 0, 0]);
      for (const x of [0, L]) k.add(cyl(THREE, 0.0125, 0.0125, 0.034, 20), TOY.dark, [x, 0, 0], [Math.PI / 2, 0, 0]);
      const m = k.mesh(plastic);
      cab.add(m);
      return m;
    };
    const [L1, L2] = [0.31, 0.29];
    const boom = limb(L1, 0.034, TOY.yellow);
    const stick = limb(L2, 0.026, TOY.yellow);
    const { l, w, h } = SCOOP;
    const k = new ToyBuilder(THREE);
    const low = h * 0.72; // lower in the picture, so that the marbles show
    k.add(rbox(l, 0.005, w, 0.002), TOY.orange, [0, -0.0025, 0]);
    for (const e of [-1, 1]) {
      k.add(rbox(l + 0.008, low, 0.004, 0.0015), TOY.orange, [0, low / 2 - 0.004, e * (w / 2 + 0.002)]);
      k.add(rbox(0.004, low, w + 0.004, 0.0015), TOY.orange, [e * (l / 2 + 0.002), low / 2 - 0.004, 0]);
    }
    for (let i = 0; i < 5; i++) k.add(rbox(0.006, 0.012, 0.011, 0.002), PAL.white, [l / 2 + 0.003, low - 0.001, (i - 2) * 0.0215], [0, 0, -0.25]);
    for (const e of [-1, 1]) k.add(rbox(0.02, 0.03, 0.005, 0.002), TOY.dark, [-l / 2 - 0.01, low - 0.004, e * 0.016]);
    const pan = add(k, plastic);
    const hinge = new THREE.Vector3();
    reacting.push((time) => {
      const p = course.digger.scoop(time);
      place(pan, p);
      cab.rotation.y = -p.a;
      hinge.set(-l / 2 - 0.014, low + 0.004, 0).applyQuaternion(pan.quaternion).add(pan.position);
      // two-bone chain in the plane of the arm
      const x = Math.hypot(hinge.x - hub[0], hinge.z - hub[2]) - shoulder[0];
      const y = hinge.y - shoulder[1];
      const d = Math.min(L1 + L2 - 1e-3, Math.hypot(x, y));
      const base = Math.atan2(y, x);
      const a1 = base + Math.acos((L1 * L1 + d * d - L2 * L2) / (2 * L1 * d));
      boom.position.set(shoulder[0], shoulder[1], 0);
      boom.rotation.z = a1;
      const e = [shoulder[0] + Math.cos(a1) * L1, shoulder[1] + Math.sin(a1) * L1];
      stick.position.set(e[0], e[1], 0);
      stick.rotation.z = Math.atan2(shoulder[1] + y - e[1], shoulder[0] + x - e[0]);
    });
  }

  // ---------------------------------------------------------------- sieve on four posts; sand runs through it
  const S = course.sieve.c;
  {
    const it = mover('sieve');
    const t = new ToyBuilder(THREE);
    const { w, n, bar } = SIEVE;
    for (let i = 1; i < n; i++) {
      const x = -w / 2 + (i * w) / n;
      t.add(rbox(bar, 0.004, w, 0.0015), PAL.white, [x, -0.002, 0]);
      t.add(rbox(w, 0.0036, bar, 0.0015), PAL.white, [0, -0.002, x]);
    }
    for (const e of [-1, 1]) {
      // only a low rim towards us
      const h = e > 0 ? 0.016 : 0.04;
      t.add(rbox(w + 0.014, h + 0.006, 0.006, 0.0025), TOY.teal, [0, h / 2 - 0.006, e * (w / 2 + 0.003)]);
      t.add(rbox(0.006, 0.034, w + 0.012, 0.0025), TOY.teal, [e * (w / 2 + 0.003), 0.011, 0]);
      for (const z of [-1, 1]) t.add(cyl(THREE, 0.009, 0.009, 0.014, 18), TOY.yellow, [e * (w / 2 + 0.012), 0, z * 0.07]);
    }
    const m = add(t, plastic);
    reacting.push((time) => place(m, it.pose(time)));
    for (const e of [-1, 1])
      for (const z of [-1, 1]) {
        const p = [S[0] + e * (w / 2 + 0.028), 0, S[2] + z * 0.07];
        rod(b, p, [p[0], S[1] + 0.02, p[2]], 0.0075, TOY.wood, 12);
        b.add(ball(THREE, 0.0095, 14), TOY.red, [p[0], S[1] + 0.022, p[2]]);
        s.add(new THREE.TorusGeometry(0.0095, 0.0022, 8, 18), TOY.dark, [p[0], S[1], p[2]], [Math.PI / 2, 0, 0]);
      }
  }
  // grains: out of the bucket, through the sieve
  const GRAINS = 420;
  const grains = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(0.0021, 0), toon(THREE, { key: 'grain', color: 0xf0c473 }), GRAINS);
  grains.frustumCulled = false;
  root.add(grains);
  {
    const o = new THREE.Object3D();
    const floorY = runPoint(C, 0.125, 0, 0)[1];
    const lip = [hub[0] - SCOOP.reach - SCOOP.l / 2, course.digger.y0 + SCOOP.lift + SCOOP.h, hub[2]];
    reacting.push((time) => {
      for (let i = 0; i < GRAINS; i++) {
        const [u, v, w] = [frac(i * 0.6180339), frac(i * 0.7548776), frac(i * 0.5698402)];
        let k = 0;
        if (i < 150) {
          const t0 = DUMP + 0.35 + u * 0.75;
          const x = time - t0;
          const y = lip[1] - 4.9 * x * x;
          if (x > 0 && y > S[1]) (k = 1), o.position.set(lip[0] - 0.005 - x * (0.05 + 0.2 * v), y, lip[2] + (w - 0.5) * 0.09);
        } else {
          // falls again and again while the sieve shakes, ever fewer
          const T = 0.42 + 0.1 * v;
          const n = Math.floor((time - u * T) / T);
          const x = time - u * T - n * T;
          const start = time - x - DUMP - 0.75;
          const y = S[1] - 0.004 - 4.9 * x * x;
          const keep = frac(i * 0.37 + n * 0.618) > start / 3.6;
          if (start > 0 && keep && y > floorY) (k = 1), o.position.set(S[0] + (frac(v * 7 + n * 0.31) - 0.5) * 0.17, y, S[2] + (frac(w * 5 + n * 0.73) - 0.5) * 0.17);
        }
        o.scale.setScalar(k * (0.7 + 0.8 * w));
        o.updateMatrix();
        grains.setMatrixAt(i, o.matrix);
      }
      grains.instanceMatrix.needsUpdate = true;
    });
  }

  // ---------------------------------------------------------------- moles
  for (const it of course.movers.filter((m) => m.look === 'mole')) {
    const t = new ToyBuilder(THREE);
    mole(t, MOLE.r, MOLE.h, [TOY.yellow, TOY.red, TOY.blue, TOY.green][it.index % 4]);
    const m = add(t, flat);
    b.at(it.pos, it.quat, 1, () => {
      b.add(cyl(THREE, MOLE.r + 0.0015, MOLE.r + 0.0015, 0.0006, 28), 0x5d4028, [0, 0.0002, 0]);
      b.add(new THREE.TorusGeometry(MOLE.r + 0.0026, 0.0022, 8, 30), SAND2, [0, 0.0002, 0], [Math.PI / 2, 0, 0], [1, 1, 0.8]);
    });
    reacting.push((time) => {
      place(m, it.pose(time));
      m.visible = it.out(time) > 0.04;
      m.scale.y = 1 - 0.2 * Math.abs(wobble(it.id, time));
      m.rotateY(0.35 * Math.sin(time * 5 + it.index));
    });
  }

  // ---------------------------------------------------------------- dominoes, the crab that starts them, the button
  const playProp = createPropPlayback(THREE);
  for (const it of course.props.filter((p) => p.look === 'domino')) {
    const [d, h, w] = it.size;
    const t = new ToyBuilder(THREE);
    const c = it.big ? TOY.red : MIX[it.index % 6];
    t.add(rbox(d, h, w, 0.0016), c, [0, 0, 0]);
    for (const e of [-1, 1]) {
      const x = (e * d) / 2;
      if (it.big) {
        const pts = Array.from({ length: 10 }, (_, i) => new THREE.Vector2(Math.sin(i * 0.6283) * (i % 2 ? 0.0065 : 0.015), Math.cos(i * 0.6283) * (i % 2 ? 0.0065 : 0.015)));
        t.add(new THREE.ExtrudeGeometry(new THREE.Shape(pts), { depth: 0.0008, bevelEnabled: false }), TOY.yellow, [x - 0.0004, 0.022, 0], [0, Math.PI / 2, 0]);
        continue;
      }
      t.add(rbox(0.0008, 0.0018, w * 0.8, 0.0002), PAL.white, [x, 0, 0]);
      for (const half of [-1, 1]) {
        const k = 1 + ((it.index * (half > 0 ? 1 : 3)) % 3);
        for (let i = 0; i < k; i++) t.add(cyl(THREE, 0.0029, 0.0029, 0.0008, 14), PAL.white, [x, half * h * 0.25 + (i - (k - 1) / 2) * 0.0085, (i - (k - 1) / 2) * 0.0085], [0, 0, Math.PI / 2]);
      }
    }
    const m = add(t, plastic);
    reacting.push((time) => playProp(it.id, time, m.position, m.quaternion));
  }
  for (const l of course.fixed.filter((f) => f.look === 'ledge')) b.add(rbox(l.half[0] * 2, 0.01, l.half[2] * 2, 0.002), l.index % 2 ? TOY.wood : TOY.wood2, l.pos, l.quat);
  {
    const it = mover('kick');
    const t = new ToyBuilder(THREE);
    t.at([-0.022, -0.024, 0], null, 1.15, () => crab(t));
    const m = add(t, plastic);
    // it sits on a little heap of sand
    const p = it.pose(0).pos;
    b.add(cyl(THREE, 0.02, 0.036, 0.05, 24), SAND, [p[0], p[1] - 0.048, p[2]]);
    reacting.push((time) => {
      place(m, it.pose(time));
      m.position.y += 0.002 * Math.abs(Math.sin(time * 7));
    });
  }
  const signal = (() => {
    const it = course.fixed.find((f) => f.look === 'button');
    b.add(rbox(0.126, 0.012, 0.062, 0.004), TOY.dark, [it.pos[0], it.pos[1] - 0.0045, it.pos[2]], it.quat);
    const t = new ToyBuilder(THREE);
    t.add(rbox(0.108, 0.006, 0.044, 0.003), 0xffffff, [0, 0.002, 0]);
    const m = add(t, toon(THREE, { key: 'bulb', gloss: 0.8, glow: 'totalEmissiveRadiance += diffuseColor.rgb * 0.55;' }));
    place(m, it);
    // the arch of the gate with a lamp
    const it2 = mover('barrier');
    const q = new THREE.Quaternion(...it2.quat);
    const o = (x, y, z) => V([x, y, z]).applyQuaternion(q).add(V(it2.pos)).toArray();
    for (const e of [-1, 1]) {
      const p = o(0.004, 0, e * 0.06);
      rock(b, [p[0], p[1] - 0.06, p[2]], [p[0], p[1] + 0.085, p[2]], 0.0062, TOY.blue, PAL.white, 0.018);
    }
    const [p, r] = [o(0.004, 0.085, -0.068), o(0.004, 0.085, 0.068)];
    rod(b, p, r, 0.0055, TOY.wood);
    const l = new ToyBuilder(THREE);
    l.add(ball(THREE, 0.011, 22), 0xffffff, [0, 0, 0]);
    const lm = add(l, m.material);
    lm.position.set(...o(0.006, 0.07, 0));
    return m.material;
  })();

  // ---------------------------------------------------------------- finish
  const fq = sampleAt(C, course.finish.s);
  const yaw = Math.atan2(fq.f[0], fq.f[2]); // things made to face +z look along the track
  const endS = C.at(-1).s;
  const on = (u, x, y = 0) => runPoint(C, Math.min(endS, u), x, y).map((v, i) => v + fq.f[i] * Math.max(0, u - endS));
  const line = new ToyBuilder(THREE);
  for (let i = 0; i < 10; i++)
    for (let j = 0; j < 3; j++) line.add(new THREE.BoxGeometry(fq.w / 10, 0.0004, fq.w / 10), (i + j) % 2 ? TOY.dark : PAL.white, on(course.finish.s + (j - 1) * (fq.w / 10), ((i + 0.5) / 10 - 0.5) * fq.w, 0.0004), basisQuat(fq.f, fq.up, fq.right));
  const lineMesh = line.mesh(flat);
  lineMesh.castShadow = false;
  root.add(lineMesh);
  const st = course.fixed.find((f) => f.look === 'stop');
  b.add(rbox(st.size[0] + 0.006, st.size[1], st.size[2] + 0.004, 0.003), TOY.red, st.pos, st.quat);
  {
    const it = mover('disc');
    const t = new ToyBuilder(THREE);
    for (let i = 0; i < 6; i++) t.add(new THREE.CylinderGeometry(PIN.r, PIN.r, 0.0175, 10, 1, false, (i * Math.PI) / 3, Math.PI / 3), MIX[i], [0, 0.0087, 0]);
    t.add(ball(THREE, 0.01, 18), PAL.white, [0, 0.018, 0], null, [1, 0.7, 1]);
    const m = add(t, plastic);
    reacting.push((time) => place(m, it.pose(time)));
  }
  // a pinwheel for every place on both sides: it starts to spin when its marble has arrived
  const places = (() => {
    const p = [0, 0, 0];
    const last = Array.from({ length: N }, (_, i) => ({ i, at: [...framePos(i, FRAMES - 1, p)] }));
    const along = (q) => q[0] * fq.f[0] + q[1] * fq.f[1] + q[2] * fq.f[2];
    last.sort((a, c) => along(c.at) - along(a.at));
    return last.map(({ i, at }, k) => {
      let fr = FRAMES - 1;
      while (fr > 0 && Math.hypot(...framePos(i, fr - 1, p).map((v, j) => v - at[j])) < 0.006) fr--;
      const u = endS - 0.0195 - k * 0.0222;
      const wheels = [-1, 1].map((e) => {
        const q = on(u, e * (0.034 + 0.0035 * (k % 2)), 0);
        const gy = groundAt(q[0], q[2]);
        const y = q[1] + 0.034 + k * 0.0035;
        rod(b, [q[0], gy - 0.01, q[2]], [q[0], y, q[2]], 0.0016, PAL.white, 8);
        const t = new ToyBuilder(THREE);
        sails(t, 0.0138, MARBLES[i].color);
        const grey = new ToyBuilder(THREE);
        sails(grey, 0.0098, 0xe9d9bd);
        const g = new THREE.Group();
        g.position.set(q[0] + fq.f[0] * 0.003, y, q[2] + fq.f[2] * 0.003);
        g.rotation.y = yaw;
        const [col, pale] = [t.mesh(flat), grey.mesh(flat)];
        g.add(col, pale);
        root.add(g);
        return { col, pale };
      });
      return { t: fr / FPS, wheels };
    });
  })();
  // spectators: rubber ducks
  const crowd = Array.from({ length: 12 }, (_, i) => {
    const e = i % 2 ? 1 : -1;
    const row = i >> 1;
    const q = on(endS - 0.36 + row * 0.07, e * (0.145 + 0.012 * Math.sin(i * 2.1) + (row < 2 ? 0.03 : 0)));
    const t = new ToyBuilder(THREE);
    duck(t, [TOY.yellow, TOY.yellow, TOY.orange, TOY.yellow, TOY.pink, TOY.yellow, TOY.teal][(i * 3) % 7]);
    const m = add(t, plastic);
    const y = groundAt(q[0], q[2]) - 0.001;
    m.position.set(q[0], y, q[2]);
    m.rotation.y = yaw + (e > 0 ? Math.PI / 2 : -Math.PI / 2) + e * 0.35;
    return { m, i, y, at: [q[0], q[2]] };
  });
  const guns = [-1, 1].map((side) => {
    const p = V(on(course.finish.s - 0.03, side * (fq.w / 2 + 0.018), 0.012));
    const aim = V(fq.right).multiplyScalar(-side * 0.22).add(V([fq.f[0] * 0.4, 1, fq.f[2] * 0.4])).normalize();
    s.add(cyl(THREE, 0.012, 0.0055, 0.032, 20), side > 0 ? TOY.green : TOY.purple, p.toArray(), new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), aim));
    return { pos: p.clone().addScaledVector(aim, 0.018), dir: aim };
  });
  const finished = SIM.finish.map((f) => f.t).filter((t) => t != null);
  const confetti = finished.length
    ? createConfetti(THREE, {
        guns,
        times: [finished[0], finished.at(-1) - finished[0] < 0.8 ? finished[0] + 0.8 : finished.at(-1)],
        floor: (x, z) => {
          const u = (x - fq.c[0]) * fq.f[0] + (z - fq.c[2]) * fq.f[2] + course.finish.s;
          const side = Math.abs((x - fq.c[0]) * fq.right[0] + (z - fq.c[2]) * fq.right[2]);
          const r = u < endS && u > 0 ? sampleAt(C, u) : null;
          return r && side < r.w / 2 ? r.c[1] : groundAt(x, z) + 0.001;
        },
      })
    : null;
  if (confetti) root.add(confetti.mesh);

  // ---------------------------------------------------------------- toys in the sand, where they hide nothing
  const rnd = ((seed) => () => (seed = (seed * 16807) % 2147483647) / 2147483647)(715);
  const spots = [[a0[0] + 0.1, a0[2], 0.2], [hub[0], hub[2], 0.2], [S[0], S[2], 0.17]];
  const free = (x, z, r) =>
    inside(x, z, r + 0.03) > 0 && bed.every(([px, , pz, w]) => Math.hypot(px - x, pz - z) > w + r + 0.025) && Math.hypot(x - hub[0], z - hub[2] - 0.2) > 0.2 + r &&
    crowd.every(({ at: [p, q] }) => Math.hypot(p - x, q - z) > 0.035 + r) && spots.every(([p, q, w]) => Math.hypot(p - x, q - z) > (w + r) * 0.97);
  const put = (n, r, h, fn) => {
    for (let i = 0, k = 0; i < 2500 && k < n; i++) {
      const [x, z] = [BOX.x[0] + rnd() * (BOX.x[1] - BOX.x[0]), BOX.z[0] + rnd() * (BOX.z[1] - BOX.z[0])];
      const y = groundAt(x, z);
      const q = rnd();
      if (!free(x, z, r) || y > 0.2 || hides?.(x, z, r, y + h)) continue;
      spots.push([x, z, r]);
      fn([x, y - 0.004, z], q, k++);
    }
  };
  put(2, 0.16, 0.14, (p, q, k) => lorry(s, p, 0.5 + q * 2.4, 1.5, [TOY.blue, TOY.red][k], [TOY.yellow, TOY.green][k]));
  put(1, 0.13, 0.26, ([x, y, z]) => beachBall(s, [x, y + 0.11, z], 0.115));
  put(3, 0.13, 0.25, ([x, y, z], q, k) => {
    tower(b, [x, y, z], 0.055, 0.11, MIX[k + 1]);
    for (let i = 0; i < 3; i++) tower(b, [x + Math.cos(i * 2.1 + q) * 0.085, y, z + Math.sin(i * 2.1 + q) * 0.085], 0.03, 0.06);
  });
  put(4, 0.08, 0.16, (p, q, k) => bucket(s, p, 1.35, MIX[(k + 1) % 6], PAL.white));
  put(4, 0.05, 0.22, (p, q, k) => spade(s, p, q * 6, MIX[(k * 2 + 3) % 6], 1));
  put(9, 0.045, 0.04, (p, q, k) => star(k % 2 ? b : s, p, 0.034, k % 2 ? SAND2 : MIX[k % 6], q * 6));
  put(12, 0.04, 0.05, ([x, y, z], q) => {
    b.add(cyl(THREE, 0.018, 0.028, 0.03, 24), SAND, [x, y + 0.014, z]); // sand pies
    b.add(ball(THREE, 0.006, 12), MIX[Math.floor(q * 6)], [x, y + 0.033, z]);
  });
  put(26, 0.016, 0.02, ([x, y, z], q) => b.add(ball(THREE, 0.008 + q * 0.006, 12), [0xd9d4cc, 0xb9b3ab, 0xf6efe2][Math.floor(q * 3)], [x, y + 0.005, z], [0, q * 6, 0], [1.2, 0.65, 0.9]));

  // ---------------------------------------------------------------- wooden frame, lawn, fence, trees, clouds
  {
    const [x0, x1] = BOX.x;
    const [z0, z1] = BOX.z;
    const [mx, mz] = [(x0 + x1) / 2, (z0 + z1) / 2];
    for (const e of [-1, 1]) {
      b.add(rbox(x1 - x0 + 0.16, 0.12, 0.08, 0.016), TOY.wood, [mx, 0.02, e > 0 ? z1 + 0.04 : z0 - 0.04]);
      b.add(rbox(0.08, 0.119, z1 - z0, 0.016), TOY.wood2, [e > 0 ? x1 + 0.04 : x0 - 0.04, 0.02, mz]);
      for (const f of [-1, 1]) b.add(cyl(THREE, 0.15, 0.15, 0.03, 4), [TOY.red, TOY.blue][(e * f + 1) / 2], [e > 0 ? x1 - 0.005 : x0 + 0.005, 0.095, f > 0 ? z1 - 0.005 : z0 + 0.005], [0, 0, 0]);
    }
    const lawn = new THREE.Mesh(new THREE.PlaneGeometry(30, 30), lawnMaterial(THREE));
    lawn.rotation.x = -Math.PI / 2;
    lawn.position.set(1, -0.03, 1);
    lawn.receiveShadow = true;
    root.add(lawn);
    // daisies and tufts
    for (let i = 0; i < 260; i++) {
      const [x, z] = [mx + (rnd() - 0.5) * 6.5, mz + (rnd() - 0.5) * 6];
      if (inside(x, z) > -0.16) continue;
      const q = rnd();
      if (i % 3 === 0) {
        rod(b, [x, -0.03, z], [x, 0.03 + q * 0.03, z], 0.0022, 0x3f9a3c, 6);
        for (let k = 0; k < 6; k++) b.add(ball(THREE, 0.0085, 8), [PAL.white, 0xffd0e6, 0xfff2a8][i % 9 === 0 ? 1 : i % 2 ? 0 : 2], [x + Math.cos(k * 1.047) * 0.011, 0.034 + q * 0.03, z + Math.sin(k * 1.047) * 0.011], null, [1, 0.45, 1]);
        b.add(ball(THREE, 0.007, 10), TOY.yellow, [x, 0.037 + q * 0.03, z]);
      } else for (let k = 0; k < 4; k++) b.add(cyl(THREE, 0.0004, 0.005, 0.05 + q * 0.04, 5), k % 2 ? 0x4fae3f : 0x65c24c, [x + (k - 1.5) * 0.009, -0.01, z + (k % 2) * 0.008], [0.2 * (k - 1.5), 0, -0.22 * (k - 1.5)]);
    }
    // picket fence behind and at the sides
    const pale = (x, z, ry) => {
      b.add(rbox(0.1, 0.62, 0.022, 0.006), PAL.white, [x, 0.28, z], [0, ry, 0]);
      b.add(cyl(THREE, 0.0005, 0.07, 0.08, 4), PAL.white, [x, 0.625, z], [0, ry + Math.PI / 4, 0], [1, 1, 1]);
    };
    for (let i = 0; i < 48; i++) pale(mx - 3.3 + i * 0.14, -3.0, 0);
    for (const e of [-1, 1]) for (let i = 0; i < 40; i++) pale(mx + e * 3.3, -2.95 + i * 0.14, Math.PI / 2);
    for (const y of [0.14, 0.44]) {
      b.add(rbox(6.7, 0.06, 0.02, 0.005), 0xe4ecf5, [mx, y, -3.02]);
      for (const e of [-1, 1]) b.add(rbox(0.02, 0.06, 5.6, 0.005), 0xe4ecf5, [mx + e * 3.32, y, -0.2]);
    }
    for (let i = 0; i < 26; i++) b.add(ball(THREE, 0.42, 20), [0x3f9a4a, 0x4dac52, 0x358c45][i % 3], [mx - 3.9 + i * 0.32, 0.35 + 0.12 * Math.sin(i * 2.3), -3.55 - 0.1 * (i % 2)], null, [1, 1.15, 0.7]);
    for (const [x, z, k] of [[-1.6, -4.6, 1], [0.35, -5.2, 1.25], [2.3, -4.7, 1.05], [4.6, -3.6, 1.1], [-3.4, -3.2, 0.95]]) {
      b.add(cyl(THREE, 0.1 * k, 0.15 * k, 1.5 * k, 16), 0x9a6a44, [x, 0.7 * k, z]);
      for (const [u, v, w, r] of [[0, 1.9, 0, 0.75], [-0.5, 1.6, 0.1, 0.52], [0.52, 1.65, 0.05, 0.55], [0.1, 2.35, 0, 0.5]]) b.add(ball(THREE, r * k, 24), [0x52b255, 0x47a34f, 0x62c25d][Math.round(r * 10) % 3], [x + u * k, v * k, z + w]);
      for (let i = 0; i < 9; i++) b.add(ball(THREE, 0.05 * k, 12), TOY.red, [x + Math.cos(i * 2.4) * 0.6 * k, (1.6 + 0.1 * (i % 5)) * k, z + 0.62 * k - Math.abs(Math.cos(i * 2.4)) * 0.22]);
    }
  }
  root.add(b.mesh(flat), s.mesh(plastic));
  const clouds = [[-4.5, 5.2, -11, 1], [0.6, 6.3, -12, 1.3], [5.6, 5.0, -11, 0.9], [-8, 4.4, -6, 1.1], [9.5, 4.8, -5, 1.2]].map(([x, y, z, k], i) => {
    const t = new ToyBuilder(THREE);
    for (const [u, v, r] of [[-0.9, 0, 0.5], [-0.3, 0.25, 0.7], [0.45, 0.15, 0.62], [1, -0.02, 0.42], [0, -0.1, 0.6]]) t.add(ball(THREE, r * k, 22), PAL.white, [u * k, v * k, 0], null, [1, 0.8, 0.6]);
    const m = add(t, lit, { shadow: false });
    m.position.set(x, y, z);
    return { m, x, i };
  });
  // butterflies
  const flies = [TOY.pink, TOY.orange, 0x7cc8ff, TOY.yellow].map((c, i) => {
    const g = new THREE.Group();
    const wings = [-1, 1].map((e) => {
      const t = new ToyBuilder(THREE);
      t.add(ball(THREE, 0.011, 14), c, [e * 0.011, 0, 0.004], null, [1, 0.12, 0.9]);
      t.add(ball(THREE, 0.008, 12), PAL.white, [e * 0.009, 0, -0.008], null, [1, 0.14, 0.9]);
      const m = t.mesh(flat);
      g.add(m);
      return m;
    });
    const t = new ToyBuilder(THREE);
    t.add(ball(THREE, 0.0028, 10), TOY.dark, [0, 0, 0], null, [1, 1, 3.6]);
    g.add(t.mesh(flat));
    root.add(g);
    return { g, wings, i };
  });

  // ---------------------------------------------------------------- marbles
  const play = createPlayback(THREE);
  const marbles = createMarbles(THREE);
  marbles.meshes.slice(0, N).forEach((m) => root.add(m));

  settings.folder('look', 'Look', P, {
    sun: { label: 'sun', min: 0, max: 8, step: 0.1 },
    shade: { label: 'shadow colour', kolor: true },
    shadeK: { label: 'shadow light', min: 0, max: 4, step: 0.05 },
    glow: { label: 'glow', min: 0, max: 2, step: 0.02 },
    line: { label: 'outline width', min: 0, max: 3, step: 0.05 },
    saturation: { label: 'saturation', min: 0, max: 2, step: 0.02 },
  });

  const look = new THREE.Vector3();
  const dir = V(SUN_DIR).normalize();
  return {
    course,
    update(t, target) {
      U.uTime.value = t;
      scene.background.set(P.background);
      post.uniforms.uSat.value = P.saturation;
      marbles.meshes.forEach((m, i) => i < N && play.at(i, t, m.position, m.quaternion));
      marbles.uGlow.value = P.marbles;
      look.copy(target ?? marbles.meshes[0].position);
      for (const f of reacting) f(t);
      lights.forEach((m, i) => m.color.set(t > course.open ? 0x55e07a : t > course.open - 0.55 * (3 - i) ? 0xffb52e : 0xb9b3ab));
      signal.color.set(t > GATE - 0.02 ? 0x45e070 : 0xff4a3d);
      for (const p of places) {
        const x = smooth((t - p.t) * 4);
        p.wheels.forEach(({ col, pale }, i) => {
          col.visible = x > 0;
          pale.visible = x < 1;
          col.scale.setScalar(Math.max(0.001, x * (1 + 0.5 * Math.exp(-(t - p.t) * 4))));
          col.rotation.z = (i ? 1 : -1) * 9 * Math.max(0, t - p.t);
          pale.rotation.z = (i ? 1 : -1) * 0.8 * t;
        });
      }
      for (const { m, i, y } of crowd) {
        let a = 0;
        SIM.finish.forEach((f, k) => {
          const x = t - (f.t ?? 1e9) + 0.5;
          if (x > 0) a = Math.max(a, (k ? 0.6 : 1) * Math.min(1, x * 3) * Math.exp(-Math.max(0, x - 3) * 0.5));
        });
        const h = Math.abs(Math.sin(t * (6 + (i % 5) * 0.5) + i * 1.3));
        m.position.y = y + a * 0.02 * h;
        m.rotation.z = (1 - a) * 0.08 * Math.sin(t * 2.6 + i);
        m.scale.set(1.15 * (1 + a * 0.08 * (1 - h)), 1.15 * (1 - a * 0.14 * (1 - h)), 1.15 * (1 + a * 0.08 * (1 - h)));
      }
      for (const { m, x, i } of clouds) m.position.x = x + t * 0.03 * (1 + i * 0.2);
      for (const { g, wings, i } of flies) {
        const a = t * (0.5 + 0.1 * i) + i * 1.7;
        g.position.set(0.7 + Math.sin(a) * (0.75 + 0.15 * i), 0.42 + 0.06 * i + 0.05 * Math.sin(t * 2.1 + i), -0.95 + Math.sin(a * 2) * 0.28 - 0.1 * i);
        g.rotation.y = Math.atan2(Math.cos(a) * 0.9, Math.cos(a * 2) * 0.56);
        wings.forEach((m, k) => (m.rotation.z = (k ? 1 : -1) * (0.35 + 0.75 * Math.sin(t * 19 + i))));
      }
      confetti?.update(t);

      ambient.color.set(P.shade);
      ambient.intensity = P.shadeK;
      sun.intensity = P.sun;
      const half = Math.min(3.2, Math.max(0.9, camera.position.distanceTo(look) * 0.95));
      if (sc.right !== half) {
        sc.left = sc.bottom = -half;
        sc.right = sc.top = half;
        sc.updateProjectionMatrix();
      }
      sun.target.position.copy(look);
      sun.position.copy(look).addScaledVector(dir, 5);
    },
    render: () => post.render(scene, camera, { noInk: [lineMesh, grains, ...(confetti ? [confetti.mesh] : [])], glow: P.glow, line: P.line }),
    dispose() {
      scene.remove(root);
      post.dispose();
    },
  };
}
