// The picture of the film "xmas": a winter village on the snow-white blanket under the Christmas tree, at dusk. Same
// cartoon look, marbles and post-processing as scene.js; the floor of the room is y = 0, the track lies on hills of snow.
import { buildCourse } from '../course.js';
import { runVisual, sampleAt, runPoint, basisQuat } from '../geometry.js';
import { N, FRAMES, FPS, SIM, createPlayback, createPropPlayback, framePos, wobble } from '../playback.js';
import { MARBLES } from '../lineup.js';
import { toon, ToyBuilder, PAL, U, rbox } from '../toon.js';
import { createPost } from '../post.js';
import { createMarbles } from '../view/marbles.js';
import { floorMaterial } from '../view/surfaces.js';
import { cyl, ball } from '../view/toys.js';
import { buildRoomView } from '../view/room.js';
import { createConfetti } from '../view/confetti.js';
import { rod, rock } from '../candy/toys.js';
import { SLED, GIFT, BALL, TOP, GO, RIDE, LID, BOING } from './course.js';
import { laneMaterial, hillMaterial, iceMaterial, groundMaterial, ballMaterial, paperMaterial } from './surfaces.js';
import { SNOW, XMAS, BULBS, fir, cottage, streetLamp, snowman, present, bow, penguin, skater } from './toys.js';

export const LOOK = { background: 0x2c3570, sun: 1.55, sunColor: 0xffe2bd, shade: 0x6b93f2, shadeK: 1.6, lamps: 1, glow: 0.4, line: 1, saturation: 1.1, marbles: 0.2 };
const SUN_DIR = [-0.65, 1, 0.6];
const TREE = [0.75, 0, -2.62];
const smooth = (u) => ((u = Math.min(1, Math.max(0, u))), u * u * (3 - 2 * u));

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
  const lamps = [];
  const lamp = (pos, power, reach) => {
    const l = new THREE.PointLight(0xffb060, 0, reach, 1.6);
    l.position.set(...pos);
    root.add(l);
    lamps.push({ l, power });
  };

  const plastic = toon(THREE, { vertexColors: true, gloss: 0.9 });
  const flat = toon(THREE, { vertexColors: true });
  const lit = toon(THREE, { key: 'lit', vertexColors: true, glow: 'totalEmissiveRadiance += diffuseColor.rgb * 0.95;' });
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
  const g = new ToyBuilder(THREE); // glowing
  const reacting = [];
  const place = (m, p) => {
    m.position.set(...p.pos);
    m.quaternion.set(...p.quat);
  };
  const mover = (id) => course.movers.find((m) => m.id === id);

  // ---------------------------------------------------------------- channels (low walls in the picture)
  const run = (id) => course.runs.find((r) => r.id === id).run;
  const [A, B, PO, C] = ['A', 'B', 'P', 'C'].map(run);
  const H = course.hill;
  const strip = (samples, mat) => root.add(shadowy(new THREE.Mesh(geomFrom(runVisual(samples)), mat)));
  const low = (R, h) => R.map((q) => ({ ...q, h: Math.min(q.h, typeof h === 'function' ? h(q) : h) }));
  const red = laneMaterial(THREE);
  const green = laneMaterial(THREE, 0xdfeaff, 0x2f9e5f);
  strip(low(A, (q) => (q.tag === 'ramp' ? 0.014 : 1)), red);
  strip(low(B, 0.018), green);
  strip(low(PO, 0.013), iceMaterial(THREE));
  strip(low(C, (q) => ({ tray: 0.03, chase: 0.02, goal: 0.02 })[q.tag] ?? 1), red);
  strip(H.map((q) => ({ ...q, c: [q.c[0], q.c[1] - 0.0105, q.c[2]], h: 0.002 })), hillMaterial(THREE, 0.044));

  // ---------------------------------------------------------------- the ground: hills of snow under the track
  const G = course.gift.c;
  const cloth = { c: [1.0, -0.55], r: [2.0, 1.95] };
  const edge = (x, z) => {
    const [u, v] = [(x - cloth.c[0]) / cloth.r[0], (z - cloth.c[1]) / cloth.r[1]];
    const a = Math.atan2(v, u);
    return Math.hypot(u, v) * (1 + 0.03 * Math.sin(a * 9) + 0.02 * Math.sin(a * 17 + 1));
  };
  // [x, y, z, half width] of everything that lies on the snow
  const bed = [];
  for (const [R, d] of [[A, 0.012], [H, 0.016], [B, 0.012], [PO, 0.012], [C, 0.012]]) R.forEach((q, i) => i % 4 === 0 && bed.push([q.c[0], q.c[1] - d, q.c[2], q.w / 2 + 0.006]));
  for (let x = 0; x <= course.ramp.l; x += 0.02) {
    const p = course.ramp.at(x, -0.012);
    if (x > 0.06) bed.push([p[0], p[1], p[2], BALL.r + 0.016]);
  }
  bed.push([G[0], G[1] - 0.13, G[2], 0.11]);
  const bedAt = (x, z) => {
    let top = 0;
    let cap = 9;
    for (const [px, py, pz, w] of bed) {
      const d = Math.hypot(px - x, pz - z);
      if (d < w + 0.016) cap = Math.min(cap, py);
      const e = Math.max(0, d - w);
      top = Math.max(top, py - e * 1.25 - 1.6 * e * e * Math.max(0, 0.5 - e));
    }
    return Math.min(top, cap);
  };
  const groundAt = (x, z) => {
    const e = edge(x, z);
    const rim = 0.007 + 0.011 * smooth((1 - e) * 16) - 0.06 * smooth((e - 1) * 45);
    const y = bedAt(x, z);
    return (y > 0.001 ? Math.max(rim, y) : rim) + (y > 0.02 ? 0 : 0.012 * smooth((1 - e) * 6) * (1 + Math.sin(x * 7.1 + 1) * Math.sin(z * 6.3)));
  };
  {
    const step = 0.0125;
    const [x0, x1, z0, z1] = [cloth.c[0] - cloth.r[0] * 1.12, cloth.c[0] + cloth.r[0] * 1.12, cloth.c[1] - cloth.r[1] * 1.12, cloth.c[1] + cloth.r[1] * 1.12];
    const [nx, nz] = [Math.round((x1 - x0) / step), Math.round((z1 - z0) / step)];
    const pos = new Float32Array((nx + 1) * (nz + 1) * 3);
    const idx = [];
    for (let j = 0, k = 0; j <= nz; j++)
      for (let i = 0; i <= nx; i++, k += 3) {
        const [x, z] = [x0 + i * step, z0 + j * step];
        pos.set([x, groundAt(x, z), z], k);
        if (i < nx && j < nz && edge(x, z) < 1.1) {
          const a = j * (nx + 1) + i;
          idx.push(a, a + nx + 1, a + 1, a + 1, a + nx + 1, a + nx + 2);
        }
      }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    geo.setIndex(idx);
    geo.computeVertexNormals();
    root.add(shadowy(new THREE.Mesh(geo, groundMaterial(THREE))));
  }

  // ---------------------------------------------------------------- start: a cottage on the summit, a gate, three bulbs
  const g0 = runPoint(A, 0.27, 0, 0);
  const z0 = A[0].c[2];
  cottage(b, g, [A[0].c[0] - 0.085, A[0].c[1] - 0.014, z0], Math.PI / 2, 1.25, 0xc8553d);
  {
    const w = course.fixed.find((f) => f.look === 'wall');
    b.add(rbox(...w.size, 0.002), XMAS.wood, w.pos, w.quat);
    for (const e of [-1, 1]) {
      rock(b, [g0[0], g0[1] - 0.03, z0 + e * 0.112], [g0[0], g0[1] + 0.1, z0 + e * 0.112], 0.005, XMAS.red);
      b.add(ball(THREE, 0.009, 18), XMAS.gold, [g0[0], g0[1] + 0.104, z0 + e * 0.112]);
    }
    rod(b, [g0[0], g0[1] + 0.092, z0 - 0.112], [g0[0], g0[1] + 0.092, z0 + 0.112], 0.0035, XMAS.dark);
    b.add(rbox(0.012, 0.008, 0.222, 0.004), SNOW, [g0[0], g0[1] + 0.098, z0]);
  }
  const lights = [-1, 0, 1].map((e) => {
    const t = new ToyBuilder(THREE);
    t.add(ball(THREE, 0.0125, 24), 0xffffff, [0, 0, 0]);
    b.add(cyl(THREE, 0.004, 0.006, 0.007, 14), XMAS.gold, [g0[0], g0[1] + 0.084, z0 + e * 0.055]);
    const m = t.mesh(toon(THREE, { key: 'bulb', gloss: 0.8, glow: 'totalEmissiveRadiance += diffuseColor.rgb * 0.75;' }));
    m.position.set(g0[0], g0[1] + 0.07, z0 + e * 0.055);
    root.add(m);
    return m.material;
  });
  {
    const it = mover('gate');
    const t = new ToyBuilder(THREE);
    const n = 9;
    for (let i = 0; i < n; i++) t.add(rbox(it.size[0], it.size[1], it.size[2] / n, 0.001), i % 2 ? PAL.white : XMAS.green, [0, 0, ((i + 0.5) / n - 0.5) * it.size[2]]);
    const m = t.mesh(plastic);
    root.add(m);
    reacting.push((t) => place(m, it.pose(t)));
  }

  // ---------------------------------------------------------------- the sledge
  {
    const { l, w, h } = SLED;
    const t = new ToyBuilder(THREE);
    for (let i = 0; i < 5; i++) t.add(rbox(l, 0.0035, w / 5 - 0.0012, 0.001), i % 2 ? 0xe0a05f : 0xeeb674, [0, -0.0019, ((i + 0.5) / 5 - 0.5) * w]);
    for (const e of [-1, 1]) {
      const z = e * (w / 2 + 0.002);
      t.add(rbox(l + 0.006, 0.0045, 0.0045, 0.0016), XMAS.red, [0, 0.013, z]);
      for (const x of [-0.42, 0, 0.42]) t.add(rbox(0.005, 0.016, 0.004, 0.001), XMAS.red, [x * l, 0.005, z]);
      // runners curl up in front
      const zr = e * 0.044;
      rod(t, [-l / 2 - 0.006, -0.0082, zr], [l / 2, -0.0082, zr], 0.0022, XMAS.gold, 10);
      const curl = Array.from({ length: 12 }, (_, i) => new THREE.Vector3(l / 2 + Math.sin(i * 0.3) * 0.015, -0.0082 + (1 - Math.cos(i * 0.3)) * 0.015, zr));
      t.add(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(curl), 24, 0.0022, 10), XMAS.gold);
    }
    const m = t.mesh(plastic);
    root.add(m);
    reacting.push((time) => place(m, course.sled(time)));
    for (const id of ['tailgate', 'nose']) {
      const it = mover(id);
      const k = new ToyBuilder(THREE);
      k.add(rbox(0.004, 0.014, w, 0.0015), XMAS.green, [0, -h / 2 + 0.007, 0]);
      const km = k.mesh(plastic);
      root.add(km);
      reacting.push((time) => place(km, it.pose(time)));
    }
  }

  // ---------------------------------------------------------------- pond: skaters hand in hand, little snowmen
  for (const it of course.movers.filter((m) => m.look === 'skaters')) {
    const t = new ToyBuilder(THREE);
    const c = [[0xff5f6d, 0x3f86ea], [0xffb52e, 0x8f62e0], [0x35b98a, 0xff7fb0], [0x3f86ea, 0xffd24a], [0x8f62e0, 0xff5f6d]][it.index];
    for (const e of [-1, 1]) t.at([e * it.arm, 0, 0], [0, e > 0 ? Math.PI : 0, 0], 1.05, () => skater(t, c[e > 0 ? 0 : 1], c[e > 0 ? 1 : 0]));
    for (const z of [-0.005, 0.005]) rod(t, [-it.arm + 0.005, 0.0185, z], [it.arm - 0.005, 0.0185, z], 0.0018, PAL.white, 8);
    const m = t.mesh(flat);
    root.add(m);
    reacting.push((time) => {
      place(m, it.pose(time));
      m.scale.y = 1 - 0.18 * Math.abs(wobble(it.id, time));
    });
  }
  for (const it of course.fixed.filter((f) => f.look === 'heap')) {
    const t = new ToyBuilder(THREE);
    t.add(ball(THREE, 0.0118, 22), SNOW, [0, 0.0085, 0]);
    t.add(ball(THREE, 0.0085, 20), SNOW, [0, 0.0235, 0]);
    t.add(cyl(THREE, 0.0003, 0.0018, 0.008, 8), 0xff8f2b, [0.0105, 0.0232, 0], [0, 0, -Math.PI / 2]);
    for (const e of [-1, 1]) t.add(ball(THREE, 0.0013, 8), 0x2c2c3c, [0.0072, 0.0262, e * 0.0032]);
    t.add(new THREE.TorusGeometry(0.0068, 0.0021, 8, 18), BULBS[it.index % 5], [0, 0.0172, 0], [Math.PI / 2, 0, 0]);
    t.add(cyl(THREE, 0.0002, 0.0072, 0.013, 16), BULBS[(it.index + 2) % 5], [0, 0.0348, 0]);
    const m = t.mesh(flat);
    place(m, it);
    root.add(m);
    reacting.push((time) => {
      const w = wobble(it.id, time);
      m.scale.set(1 + w * 0.2, 1 - w * 0.3, 1 + w * 0.2);
    });
  }

  // ---------------------------------------------------------------- the present with a spring in it
  {
    const { l, w, h } = GIFT;
    const top = G[1] - 0.009;
    const H0 = 0.17;
    const outer = [w + 0.036, l + 0.03];
    const paper = paperMaterial(THREE, XMAS.purple, 0xa77df0);
    const wall = (sx, sy, sz, p) => {
      const m = shadowy(new THREE.Mesh(rbox(sx, sy, sz, 0.002), paper));
      m.position.set(...p);
      root.add(m);
    };
    for (const e of [-1, 1]) {
      wall(0.005, H0, outer[1], [G[0] + (e * outer[0]) / 2, top - H0 / 2, G[2]]);
      wall(outer[0], H0, 0.005, [G[0], top - H0 / 2, G[2] + (e * outer[1]) / 2]);
      b.add(rbox(0.0065, H0, 0.022, 0.001), XMAS.gold, [G[0] + (e * outer[0]) / 2, top - H0 / 2, G[2]]);
      b.add(rbox(0.022, H0, 0.0065, 0.001), XMAS.gold, [G[0], top - H0 / 2, G[2] + (e * outer[1]) / 2]);
    }
    b.add(rbox(outer[0], 0.004, outer[1], 0.001), 0x3c2a66, [G[0], top - 0.075, G[2]]);
    // the lid leans against the far side
    b.at([G[0] + outer[0] / 2 + 0.05, top - 0.075, G[2] + 0.005], [0, 0, 1.15], 1, () => {
      b.add(rbox(outer[0] + 0.01, 0.026, outer[1] + 0.01, 0.003), XMAS.purple, [0, 0, 0]);
      b.add(rbox(0.024, 0.0275, outer[1] + 0.012, 0.001), XMAS.gold);
      b.add(rbox(outer[0] + 0.012, 0.0275, 0.024, 0.001), XMAS.gold);
      bow(b, [0, 0.012, 0], 0.034, XMAS.gold);
    });
    const t = new ToyBuilder(THREE);
    t.add(rbox(l, 0.004, w, 0.0015), XMAS.red, [0, -0.0021, 0]);
    for (const e of [-1, 1]) t.add(rbox(l, 0.012, 0.0035, 0.001), XMAS.gold, [0, 0.005, e * (w / 2 + 0.002)]);
    t.add(rbox(0.0035, 0.012, w, 0.001), XMAS.gold, [l / 2, 0.005, 0]);
    const m = t.mesh(plastic);
    const bk = new ToyBuilder(THREE);
    bk.add(rbox(0.0035, 0.014, w, 0.001), XMAS.gold, [0, -h / 2 + 0.007, 0]);
    const bm = bk.mesh(plastic);
    // spring: unit height, stretched between the bottom and the plate
    const pts = Array.from({ length: 121 }, (_, i) => new THREE.Vector3(Math.cos(i * 0.3142) * 0.03, i / 120, Math.sin(i * 0.3142) * 0.03));
    const spring = shadowy(new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 400, 0.0036, 8), toon(THREE, { key: 'spring', color: 0xdfe6f5, gloss: 1 })));
    root.add(m, bm, spring);
    const foot = V([G[0], top - 0.073, G[2]]);
    const up = new THREE.Vector3(0, 1, 0);
    reacting.push((time) => {
      const p = course.gift.plate(time);
      place(m, p);
      place(bm, mover('plateback').pose(time));
      const d = V(p.pos).sub(foot);
      const L = d.length() - 0.004;
      spring.position.copy(foot);
      spring.quaternion.setFromUnitVectors(up, d.normalize());
      spring.scale.set(1, L, 1);
      spring.visible = time > LID - 0.1;
    });
  }

  // ---------------------------------------------------------------- the snowball: a snowman's head
  {
    const t = new ToyBuilder(THREE);
    const R = BALL.r;
    const skin = new THREE.Mesh(new THREE.IcosahedronGeometry(R, 12), ballMaterial(THREE));
    const p = skin.geometry.attributes.position;
    const v = new THREE.Vector3();
    for (let i = 0; i < p.count; i++) {
      v.fromBufferAttribute(p, i).normalize();
      const k = 1 - 0.018 + 0.018 * Math.sin(v.x * 9 + 1) * Math.sin(v.y * 8 + 2) * Math.sin(v.z * 10);
      p.setXYZ(i, v.x * R * k, v.y * R * k, v.z * R * k);
    }
    skin.geometry.computeVertexNormals();
    // looks towards −x, where the ramp goes down
    const on = (y, z) => V([-1, y, z]).normalize().multiplyScalar(R * 0.985).toArray();
    for (const e of [-1, 1]) {
      t.add(ball(THREE, 0.0088, 18), 0x23232f, on(0.28, e * 0.34), null, [0.6, 1.15, 1]);
      t.add(ball(THREE, 0.0026, 10), PAL.white, V(on(0.36, e * 0.34 - 0.05)).multiplyScalar(1.09).toArray());
      rod(t, on(0.52, e * 0.2), on(0.66, e * 0.5), 0.0024, XMAS.dark, 8);
    }
    t.add(cyl(THREE, 0.0072, 0.0015, 0.012, 14), 0xff8f2b, [-R - 0.003, 0, 0], [0, 0, -Math.PI / 2]); // a stump of a carrot: it rolls on it
    for (let i = -3; i <= 3; i++) t.add(ball(THREE, 0.0036, 10), 0x23232f, on(-0.42 + i * i * 0.022, i * 0.125), null, 0.9);
    const grp = new THREE.Group();
    grp.add(shadowy(skin), t.mesh(flat));
    root.add(grp);
    const play = createPropPlayback(THREE);
    reacting.push((time) => {
      play('ball', time, grp.position, grp.quaternion);
      if (time < BOING) grp.rotation.x += 0.07 * Math.sin(time * 2.1); // it looks about while it waits
    });
    // its ramp and the bar that holds it
    const { at, l, quat } = course.ramp;
    b.add(rbox(l, 0.008, R * 2 + 0.03, 0.003), SNOW, at(l / 2, -0.0045), quat);
    for (const e of [-1, 1]) {
      b.add(rbox(l, 0.02, 0.006, 0.002), XMAS.red, at(l / 2, 0.008, e * (R + 0.012)), quat);
      b.add(rbox(l, 0.005, 0.009, 0.002), SNOW, at(l / 2, 0.019, e * (R + 0.012)), quat);
    }
    const it = mover('hold');
    const k = new ToyBuilder(THREE);
    for (let i = 0; i < 7; i++) k.add(rbox(0.005, 0.02, it.size[2] / 7, 0.001), i % 2 ? PAL.white : XMAS.red, [0, -0.005, ((i + 0.5) / 7 - 0.5) * it.size[2]]);
    const km = k.mesh(plastic);
    root.add(km);
    reacting.push((time) => place(km, it.pose(time)));
    // the rest of the snowman stands by and has lost its head
    const q = at(l + 0.02, 0, 0);
    snowman(b, [q[0] + 0.05, groundAt(q[0] + 0.05, q[2] + 0.06), q[2] + 0.06], -0.9, 1.25, { head: false, scarf: XMAS.green });
  }

  // ---------------------------------------------------------------- the gate at the finish, too narrow for the ball
  for (const e of course.fixed.filter((f) => f.look === 'post')) {
    const o = (x, y, z) => V([x, y, z]).applyQuaternion(new THREE.Quaternion(...e.quat)).add(V(e.pos)).toArray();
    b.add(rbox(0.016, 0.15, 0.016, 0.003), 0xe0a05f, o(0, 0.012, 0), e.quat);
    for (const y of [-0.02, 0.02, 0.06]) b.add(rbox(0.0175, 0.009, 0.0175, 0.002), XMAS.red, o(0, y, 0), e.quat);
    b.add(ball(THREE, 0.0105, 18), SNOW, o(0, 0.092, 0), null, [1, 0.6, 1]);
  }
  {
    const q = sampleAt(C, course.gateAt);
    const quat = basisQuat(q.f, q.up, q.right);
    const o = (x, y, z) => [0, 1, 2].map((i) => q.c[i] + q.f[i] * x + q.up[i] * y + q.right[i] * z);
    b.add(rbox(0.013, 0.02, 0.136, 0.004), XMAS.green, o(0, 0.127, 0), quat);
    b.add(rbox(0.018, 0.009, 0.142, 0.004), SNOW, o(0, 0.139, 0), quat);
    for (let i = 0; i < 7; i++) g.add(ball(THREE, 0.0052, 12), BULBS[i % 5], o(0.009, 0.122 - 0.004 * ((i % 2) * 2 - 1), (i - 3) * 0.0185));
  }
  const fq = sampleAt(C, course.finish.s);
  const yaw = Math.atan2(fq.f[0], fq.f[2]); // things made to face +z look along the track
  const endS = C.at(-1).s;
  const on = (u, x, y = 0) => runPoint(C, Math.min(endS, u), x, y).map((v, i) => v + fq.f[i] * Math.max(0, u - endS));
  const line = new ToyBuilder(THREE);
  for (let i = 0; i < 10; i++)
    for (let j = 0; j < 3; j++) line.add(new THREE.BoxGeometry(fq.w / 10, 0.0004, fq.w / 10), (i + j) % 2 ? 0x30384f : XMAS.red, on(course.finish.s + (j - 1) * (fq.w / 10), ((i + 0.5) / 10 - 0.5) * fq.w, 0.0004), basisQuat(fq.f, fq.up, fq.right));
  const lineMesh = line.mesh(flat);
  lineMesh.castShadow = false;
  root.add(lineMesh);
  const st = course.fixed.find((f) => f.look === 'stop');
  b.add(rbox(st.size[0] + 0.006, st.size[1], st.size[2] + 0.004, 0.003), XMAS.dark, st.pos, st.quat);
  // the bauble that turns before the podium
  {
    const it = mover('top');
    const t = new ToyBuilder(THREE);
    t.add(cyl(THREE, TOP.r, TOP.r, 0.017, 48), XMAS.gold, [0, 0.0085, 0]);
    for (let i = 0; i < 6; i++) {
      t.add(new THREE.CylinderGeometry(TOP.r + 0.0004, TOP.r + 0.0004, 0.0176, 10, 1, false, (i * Math.PI) / 3, Math.PI / 6), XMAS.red, [0, 0.0087, 0]);
    }
    t.add(ball(THREE, 0.011, 18), SNOW, [0, 0.019, 0], null, [1, 0.8, 1]);
    const m = t.mesh(plastic);
    root.add(m);
    reacting.push((time) => place(m, it.pose(time)));
  }
  // a little fir for every place on both sides: its star and bulbs light up in the colour of the marble
  const places = (() => {
    const p = [0, 0, 0];
    const last = Array.from({ length: N }, (_, i) => ({ i, at: [...framePos(i, FRAMES - 1, p)] }));
    const along = (q) => q[0] * fq.f[0] + q[1] * fq.f[1] + q[2] * fq.f[2];
    last.sort((a, c) => along(c.at) - along(a.at));
    return last.map(({ i, at }, k) => {
      let fr = FRAMES - 1;
      while (fr > 0 && Math.hypot(...framePos(i, fr - 1, p).map((v, j) => v - at[j])) < 0.006) fr--;
      const u = endS - 0.0195 - k * 0.0222;
      const color = MARBLES[i].color;
      const stars = [-1, 1].map((e) => {
        const q = on(u, e * 0.036, 0);
        q[1] = groundAt(q[0], q[2]);
        b.add(cyl(THREE, 0.002, 0.0098, 0.024, 16), XMAS.green, [q[0], q[1] + 0.016, q[2]]);
        b.add(cyl(THREE, 0.0008, 0.0072, 0.02, 16), 0x3bb573, [q[0], q[1] + 0.028, q[2]]);
        const t = new ToyBuilder(THREE);
        t.add(new THREE.OctahedronGeometry(0.0072), color, [0, 0, 0], null, [1, 1.25, 1]);
        for (let j = 0; j < 5; j++) t.add(ball(THREE, 0.0021, 10), color, [Math.cos(j * 2.5) * 0.0078, -0.016 - j * 0.0024, Math.sin(j * 2.5) * 0.0078]);
        const m = t.mesh(lit, { shadow: false });
        m.position.set(q[0], q[1] + 0.044, q[2]);
        root.add(m);
        return m;
      });
      return { t: fr / FPS, stars };
    });
  })();
  const snowy = [];
  {
    const q = on(endS + 0.16, 0.02);
    snowman(b, [q[0], groundAt(q[0], q[2]), q[2]], yaw + Math.PI, 1.7, {});
    snowy.push([q[0], q[2], 0.07]);
  }
  // spectators: penguins
  const crowd = Array.from({ length: 14 }, (_, i) => {
    const e = i % 2 ? 1 : -1;
    const row = i >> 1;
    const q = on(endS - 0.4 + row * 0.066, e * (0.12 + 0.012 * Math.sin(i * 2.1) + (row < 2 ? 0.025 : 0)));
    const t = new ToyBuilder(THREE);
    penguin(t, BULBS[(i * 3) % 5]);
    const m = t.mesh(flat);
    const y = groundAt(q[0], q[2]);
    m.position.set(q[0], y, q[2]);
    m.rotation.y = yaw + (e > 0 ? Math.PI / 2 : -Math.PI / 2) + e * 0.35;
    root.add(m);
    return { m, i, y, at: [q[0], q[2]] };
  });
  // confetti
  const guns = [-1, 1].map((side) => {
    const p = V(on(course.finish.s - 0.03, side * (fq.w / 2 + 0.016), 0.012));
    const aim = V(fq.right).multiplyScalar(-side * 0.22).add(V([fq.f[0] * 0.4, 1, fq.f[2] * 0.4])).normalize();
    s.add(cyl(THREE, 0.012, 0.0045, 0.032, 20), side > 0 ? XMAS.green : XMAS.gold, p.toArray(), new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), aim));
    return { pos: p.clone().addScaledVector(aim, 0.018), dir: aim };
  });
  const finished = SIM.finish.map((f) => f.t).filter((t) => t != null);
  const confetti = finished.length
    ? createConfetti(THREE, {
        guns,
        times: [finished[0], finished.at(-1)],
        floor: (x, z) => {
          const u = (x - fq.c[0]) * fq.f[0] + (z - fq.c[2]) * fq.f[2] + course.finish.s;
          const side = Math.abs((x - fq.c[0]) * fq.right[0] + (z - fq.c[2]) * fq.right[2]);
          const r = u < endS && u > 0 ? sampleAt(C, u) : null;
          return r && side < r.w / 2 ? r.c[1] : groundAt(x, z) + 0.001;
        },
      })
    : null;
  if (confetti) root.add(confetti.mesh);

  // ---------------------------------------------------------------- the village, where it hides nothing
  const rnd = ((seed) => () => (seed = (seed * 16807) % 2147483647) / 2147483647)(1224);
  const spots = [...snowy, [A[0].c[0] - 0.085, z0, 0.13], [G[0], G[2], 0.13], [G[0] + 0.14, G[2], 0.09]];
  const R0 = course.ramp.at(course.ramp.l + 0.07, 0, 0.06);
  spots.push([R0[0], R0[2], 0.1]);
  const free = (x, z, r) =>
    edge(x, z) < 0.93 - r * 0.3 && bed.every(([px, , pz, w]) => Math.hypot(px - x, pz - z) > w + r + 0.02) &&
    crowd.every(({ at: [p, q] }) => Math.hypot(p - x, q - z) > 0.03 + r) && spots.every(([p, q, w]) => Math.hypot(p - x, q - z) > (w + r) * 0.95) &&
    !(x > 1.5 && x < 1.92 && z > -0.5 && z < 0.2); // the flight
  const put = (n, r, h, fn) => {
    for (let i = 0, k = 0; i < 2500 && k < n; i++) {
      const a = rnd() * 2 * Math.PI;
      const u = Math.sqrt(rnd());
      const [x, z] = [cloth.c[0] + Math.cos(a) * u * cloth.r[0], cloth.c[1] + Math.sin(a) * u * cloth.r[1]];
      const y = groundAt(x, z);
      const q = rnd();
      if (!free(x, z, r) || hides?.(x, z, r, y + h)) continue;
      spots.push([x, z, r]);
      fn([x, y - 0.004, z], q, k++);
    }
  };
  const WALLS = [0xe8a13a, 0x3f86ea, 0xd8453f, 0x35a07a, 0xb066c8, 0xe27a4a];
  put(9, 0.125, 0.27, ([x, y, z], q, k) => {
    const s1 = 1.15 + q * 0.4;
    cottage(b, g, [x, Math.min(y, groundAt(x + 0.07, z + 0.07), groundAt(x - 0.07, z + 0.07)), z], (q - 0.5) * 1.3, s1, WALLS[k % 6]);
    if (k < 4) lamp([x, y + 0.13, z + 0.17], 0.02, 0.8);
  });
  put(11, 0.03, 0.2, (p, q) => streetLamp(b, g, p, 1.15 + q * 0.3));
  put(5, 0.07, 0.2, (p, q, k) => snowman(b, p, (q - 0.5) * 1.6, 1 + q * 0.4, { scarf: BULBS[k % 5] }));
  put(7, 0.06, 0.1, (p, q, k) => present(b, p, q * 3, [0.07 + q * 0.04, 0.06 + q * 0.03, 0.07 + q * 0.04], WALLS[(k + 1) % 6], k % 2 ? XMAS.gold : PAL.white));
  put(70, 0.065, 0.2, (p, q, k) => fir(b, p, 1.0 + q * 0.75, k));
  lamp([g0[0] + 0.1, g0[1] + 0.2, z0 + 0.1], 0.02, 0.8);
  lamp([fq.c[0] - 0.1, fq.c[1] + 0.3, fq.c[2] + 0.1], 0.025, 0.9);

  // ---------------------------------------------------------------- the Christmas tree
  const bulbs = [];
  {
    const [X, , Z] = TREE;
    b.add(cyl(THREE, 0.07, 0.09, 0.7, 20), XMAS.dark, [X, 0.35, Z]);
    b.add(cyl(THREE, 0.26, 0.2, 0.26, 30), XMAS.red, [X, 0.13, Z]);
    b.add(new THREE.TorusGeometry(0.26, 0.018, 10, 40), XMAS.gold, [X, 0.25, Z], [Math.PI / 2, 0, 0]);
    const tiers = 7;
    for (let i = 0; i < tiers; i++) {
      const r = 0.86 * (1 - i / (tiers + 0.6)) + 0.04;
      const y = 0.62 + i * 0.33;
      // every tier is a ring of drooping branches
      const n = Math.round(10 + r * 22);
      b.add(cyl(THREE, r * 0.3, r * 0.86, 0.42, 40), [0x1f6b48, 0x257a51][i % 2], [X, y + 0.16, Z]);
      for (let k = 0; k < n; k++) {
        const a = (k / n) * 6.2832 + i * 0.4;
        const L = r * (0.93 + 0.07 * Math.sin(k * 5.1 + i));
        const tip = [X + Math.cos(a) * L, y - 0.1, Z + Math.sin(a) * L];
        const q = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), V([Math.cos(a) * L * 0.62, -0.26, Math.sin(a) * L * 0.62]).normalize());
        b.add(cyl(THREE, 0.004, 0.085, L * 0.72, 9), [0x2a8558, 0x2f9363, 0x257a51][(k + i) % 3], [X + Math.cos(a) * L * 0.66, y + 0.035, Z + Math.sin(a) * L * 0.66], q, [1, 1, 0.55]);
        if (k % 2 === 0 && tip[2] > Z - 0.3) bulbs.push({ p: [tip[0], tip[1] - 0.005, tip[2]], c: (k / 2 + i * 2) % 5 });
        else if (k % 4 === 1 && tip[2] > Z - 0.2) {
          const R = 0.034 + 0.01 * Math.sin(k + i);
          s.add(ball(THREE, R, 22), [XMAS.red, XMAS.gold, XMAS.blue, XMAS.pink, XMAS.purple][(k + i) % 5], [tip[0], tip[1] - R - 0.012, tip[2]]);
          s.add(cyl(THREE, 0.008, 0.008, 0.012, 10), XMAS.gold, [tip[0], tip[1] - 0.012, tip[2]]);
        }
      }
    }
    const star = new THREE.Shape(Array.from({ length: 10 }, (_, i) => new THREE.Vector2(Math.sin(i * 0.6283) * (i % 2 ? 0.07 : 0.16), Math.cos(i * 0.6283) * (i % 2 ? 0.07 : 0.16))));
    g.add(new THREE.ExtrudeGeometry(star, { depth: 0.04, bevelEnabled: true, bevelSize: 0.01, bevelThickness: 0.01 }), XMAS.gold, [X, 3.02, Z]);
    for (const [x, z, w, h, c, r] of [[-0.55, 0.1, 0.34, 0.26, XMAS.red, 0.2], [0.62, 0.05, 0.3, 0.36, XMAS.blue, -0.3], [-0.95, -0.15, 0.3, 0.2, XMAS.gold, 0.5], [1.02, -0.1, 0.36, 0.22, XMAS.purple, 0.1]]) present(b, [X + x, 0, Z + z], r, [w, h, w], c, c === XMAS.gold ? XMAS.red : XMAS.gold);
  }
  // the bulbs of the tree blink in five groups
  const strings = BULBS.map((c, i) => {
    const t = new ToyBuilder(THREE);
    for (const u of bulbs.filter((x) => x.c === i)) t.add(ball(THREE, 0.017, 12), c, u.p, null, [1, 1.35, 1]);
    const m = t.mesh(toon(THREE, { key: 'lit', vertexColors: true, glow: 'totalEmissiveRadiance += diffuseColor.rgb * uLit;', fPars: 'uniform float uLit;', uniforms: { uLit: { value: 1 } } }), { shadow: false });
    root.add(m);
    return m.material;
  });
  root.add(b.mesh(flat), s.mesh(plastic), g.mesh(lit, { shadow: false }));

  // ---------------------------------------------------------------- the room; snow in the air
  root.add(buildRoomView(THREE, { plastic, matte: flat, night: true }).group);
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(16, 16), floorMaterial(THREE));
  floor.rotation.x = -Math.PI / 2;
  floor.position.set(1, 0, 1);
  floor.receiveShadow = true;
  root.add(floor);
  const FLAKES = 420;
  const flakes = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(0.0028, 1), new THREE.MeshBasicMaterial({ color: 0xffffff }), FLAKES);
  flakes.frustumCulled = false;
  root.add(flakes);
  const fo = new THREE.Object3D();
  const snowfall = (t) => {
    for (let i = 0; i < FLAKES; i++) {
      const [u, v, w] = [(i * 0.6180339) % 1, (i * 0.7548776) % 1, (i * 0.5698402) % 1];
      const x = cloth.c[0] + (u - 0.5) * 3.4 + 0.05 * Math.sin(t * 0.9 + i);
      const z = cloth.c[1] + (v - 0.5) * 3.2 + 0.05 * Math.cos(t * 0.7 + i * 2);
      const y = 1.7 * (1 - ((w + t * (0.05 + 0.025 * u)) % 1));
      fo.position.set(x, y, z);
      // none right before the lens
      fo.scale.setScalar(camera.position.distanceTo(fo.position) < 0.28 || edge(x, z) > 1 ? 0 : 0.7 + 0.6 * v);
      fo.updateMatrix();
      flakes.setMatrixAt(i, fo.matrix);
    }
    flakes.instanceMatrix.needsUpdate = true;
  };

  // ---------------------------------------------------------------- marbles
  const play = createPlayback(THREE);
  const marbles = createMarbles(THREE);
  marbles.meshes.slice(0, N).forEach((m) => root.add(m));

  settings.folder('look', 'Look', P, {
    sun: { label: 'sun', min: 0, max: 8, step: 0.05 },
    shade: { label: 'shadow colour', kolor: true },
    shadeK: { label: 'shadow light', min: 0, max: 4, step: 0.05 },
    lamps: { label: 'lamps', min: 0, max: 5, step: 0.05 },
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
      lights.forEach((m, i) => m.color.set(t > course.open ? 0x55e07a : t > course.open - 0.55 * (3 - i) ? 0xffb52e : 0x8f93b8));
      strings.forEach((m, i) => (m.uniforms ?? m.userData.uniforms ?? {}).uLit && ((m.uniforms ?? m.userData.uniforms).uLit.value = 0.75 + 0.5 * Math.sin(t * 2.2 + i * 1.257)));
      lamps.forEach(({ l, power }, i) => (l.intensity = power * P.lamps * (1 + 0.05 * Math.sin(t * 8 + i * 3))));
      for (const p of places) {
        const x = t > p.t ? Math.min(1, (t - p.t) * 6) : 0;
        p.stars.forEach((m, i) => {
          m.visible = x > 0;
          m.scale.setScalar(x * (1 + 0.7 * Math.exp(-(t - p.t) * 5)) * (1 + 0.06 * Math.sin(t * 9 + i * 2 + p.t * 7)));
          m.rotation.y = t * 1.5 + i;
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
        m.rotation.z = (1 - a) * 0.07 * Math.sin(t * 2.6 + i); // they shuffle from foot to foot
        m.scale.set(1.15 * (1 + a * 0.08 * (1 - h)), 1.15 * (1 - a * 0.14 * (1 - h)), 1.15 * (1 + a * 0.08 * (1 - h)));
      }
      confetti?.update(t);
      snowfall(t);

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
    render: () => post.render(scene, camera, { noInk: [lineMesh, flakes, ...(confetti ? [confetti.mesh] : [])], glow: P.glow, line: P.line }),
    dispose() {
      scene.remove(root);
      post.dispose();
    },
  };
}
