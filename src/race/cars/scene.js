// The picture of the film "cars": a toy town on a carpet with streets in the child's room, by day. Same cartoon look,
// marbles and post-processing as scene.js; the carpet lies at y = 0, the track stands on pillars of toy bricks.
import { buildCourse } from '../course.js';
import { runVisual, sampleAt, runPoint, basisQuat } from '../geometry.js';
import { N, FRAMES, FPS, SIM, createPlayback, framePos, wobble } from '../playback.js';
import { MARBLES } from '../lineup.js';
import { toon, ToyBuilder, PAL, U, rbox } from '../toon.js';
import { createPost } from '../post.js';
import { createMarbles } from '../view/marbles.js';
import { roadMaterial, floorMaterial } from '../view/surfaces.js';
import { cyl, ball, cone, brickPillar, tree, peg, car, bus, house } from '../view/toys.js';
import { buildRoomView } from '../view/room.js';
import { createConfetti } from '../view/confetti.js';
import { rod, rock } from '../candy/toys.js';
import { BIN, RING, DIGGER, LADDER, BED, WHEEL, LIFT, DRIVE, UNLOAD } from './course.js';
import { carpetMaterial, roadDistance, CARPET, RING_ROAD } from './surfaces.js';
import { PAINT, MIX, tractor, dustcart, fireEngine, breakdown, tracks, digger, sign, flats } from './toys.js';

export const LOOK = { background: 0xcfe9ff, sun: 2.3, sunColor: 0xfff1d8, shade: 0xbcc6f5, shadeK: 1.5, glow: 0.1, line: 1, saturation: 1.08, marbles: 0.05 };
const SUN_DIR = [-0.45, 1, 0.5];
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

  const plastic = toon(THREE, { vertexColors: true, gloss: 0.9 });
  const flat = toon(THREE, { vertexColors: true });
  const bulb = () => toon(THREE, { key: 'bulb', gloss: 0.8, glow: 'totalEmissiveRadiance += diffuseColor.rgb * 0.6;' });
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
  const add = (t, mat = plastic, parent = root) => {
    const m = t.mesh(mat);
    parent.add(m);
    return m;
  };
  /** something moving: fill(builder), then it follows pose(t) */
  const moving = (pose, fill, mat = plastic) => {
    const t = new ToyBuilder(THREE);
    fill(t);
    const m = add(t, mat);
    reacting.push((time) => place(m, pose(time)));
    return m;
  };

  // ---------------------------------------------------------------- roads (low walls in the picture)
  const run = (id) => course.runs.find((r) => r.id === id).run;
  const [A, C, F] = ['A', 'C', 'F'].map(run);
  const road = roadMaterial(THREE);
  const LOW = { ramp: 0.014, cart: 0.016, slide: 0.016, street: 0.012, station: 0.014, yard: 0.012 };
  for (const R of [A, C, F]) root.add(shadowy(new THREE.Mesh(geomFrom(runVisual(R.map((q) => ({ ...q, h: Math.min(q.h, LOW[q.tag] ?? 1) })))), road)));

  // pillars of bricks, where nothing else stands below
  const L0 = course.ladder.base;
  const B0 = course.cart.b0;
  const cartX = [B0[0] + BIN.l / 2 + 0.012, B0[0] + BIN.l / 2 + 0.235];
  const taken = (x, z) => (Math.abs(z - B0[2]) < 0.11 && x > B0[0] - 0.09 && x < cartX[1] + 0.16) || (Math.abs(x - L0[0]) < 0.1 && z > L0[2] - 0.15) || (x < 0.17 && z < -0.85);
  for (const [R, step] of [[A, 0.16], [C, 0.15]]) {
    const len = R.at(-1).s;
    const n = Math.round(len / step);
    for (let i = 0; i <= n; i++) {
      const q = sampleAt(R, (len * i) / n);
      if (q.tag === 'cart') continue;
      for (const e of q.w > 0.2 ? [-1, 0, 1] : q.w > 0.12 ? [-1, 1] : [0]) {
        const p = runPoint(R, q.s, e * (q.w / 2 - 0.024), -0.007);
        if (!taken(p[0], p[2])) brickPillar(b, p, 0, 0.034, i + e);
      }
    }
  }

  // ---------------------------------------------------------------- start: the roof of a multi-storey garage
  const a0 = A[0].c;
  const g0 = runPoint(A, 0.27, 0, 0);
  {
    const y = a0[1] - 0.012;
    const [w, d] = [0.36, 0.3];
    const mx = a0[0] + 0.085;
    const floors = 4;
    for (let i = 0; i < floors; i++) {
      const h = (y * i) / floors;
      const last = i === floors - 1;
      // the top one ends where the track begins
      b.add(rbox(last ? 0.11 : w, 0.014, d, 0.004), last ? PAINT.yellow : PAINT.steel, [last ? a0[0] - 0.055 : mx, last ? y + 0.005 : h + y / floors - 0.007, a0[2]]);
      b.add(rbox(last ? 0.112 : w + 0.004, 0.02, 0.006, 0.002), MIX[i % 4], [last ? a0[0] - 0.055 : mx, (last ? y + 0.02 : h + y / floors + 0.006), a0[2] + d / 2]);
      for (const x of [-1, 0, 1]) for (const z of [-1, 1]) b.add(rbox(0.018, y / floors, 0.018, 0.003), PAINT.blue, [mx + x * (w / 2 - 0.016), (i + 0.5) * (y / floors), a0[2] + z * (d / 2 - 0.016)]);
      for (let k = 0; k < 3; k++) if ((i * 2 + k) % 4 !== 3) car(s, [mx + (k - 1) * 0.1, i ? h : 0.001, a0[2] + 0.085], [0, Math.PI / 2 + (k % 2) * Math.PI, 0], MIX[(i * 3 + k * 2) % 8], 1.15);
    }
    const wl = course.fixed.find((f) => f.look === 'wall');
    b.add(rbox(...wl.size, 0.002), PAINT.red, wl.pos, wl.quat);
    sign(b, [a0[0] - 0.075, y + 0.012, a0[2] + 0.1], 0.5, 2, 1.2);
    for (const z of [-0.05, 0.03]) car(s, [a0[0] - 0.056, y + 0.012, a0[2] + z], [0, 0.2, 0], z > 0 ? PAINT.pink : PAINT.teal, 1.1);
    for (const e of [-1, 1]) rock(b, [g0[0], g0[1] - 0.02, a0[2] + e * 0.108], [g0[0], g0[1] + 0.098, a0[2] + e * 0.108], 0.005, PAINT.yellow, PAINT.dark, 0.014);
    b.add(rbox(0.014, 0.03, 0.226, 0.005), PAINT.dark, [g0[0], g0[1] + 0.098, a0[2]]);
  }
  const lights = [-1, 0, 1].map((e) => {
    const t = new ToyBuilder(THREE);
    t.add(ball(THREE, 0.0125, 24), 0xffffff, [0, 0, 0], null, [0.7, 1, 1]);
    const m = add(t, bulb());
    m.position.set(g0[0] + 0.006, g0[1] + 0.098, a0[2] + e * 0.06);
    return m.material;
  });
  {
    const it = mover('gate');
    moving(it.pose, (t) => {
      for (let i = 0; i < 9; i++) t.add(rbox(it.size[0], it.size[1], it.size[2] / 9, 0.001), i % 2 ? PAL.white : PAINT.red, [0, 0, ((i + 0.5) / 9 - 0.5) * it.size[2]]);
    });
  }

  // ---------------------------------------------------------------- dustcart and its bin
  dustcart(b, s, { x0: cartX[0], x1: cartX[1], z: B0[2], w: 0.152, top: sampleAt(C, 0.235).c[1] - 0.008 });
  {
    // its body follows the slope of the track
    const q = sampleAt(C, 0.12);
    s.add(rbox(0.232, 0.03, 0.152, 0.006), PAINT.green, [q.c[0] - 0.002, q.c[1] - 0.023, q.c[2]], basisQuat(q.f, q.up, q.right));
    const { l, w, h } = BIN;
    const low = h * 0.7;
    moving(course.cart.bin, (t) => {
      t.add(rbox(l, 0.005, w, 0.002), PAINT.teal, [0, -0.0025, 0]);
      for (const e of [-1, 1]) {
        t.add(rbox(l + 0.008, low, 0.004, 0.0015), PAINT.teal, [0, low / 2 - 0.004, e * (w / 2 + 0.002)]);
        t.add(rbox(0.004, low, w + 0.004, 0.0015), PAINT.teal, [e * (l / 2 + 0.002), low / 2 - 0.004, 0]);
        t.add(rbox(l + 0.014, 0.005, 0.009, 0.002), PAINT.dark, [0, low - 0.005, e * (w / 2 + 0.003)]);
        t.add(rbox(0.009, 0.005, w + 0.014, 0.002), PAINT.dark, [e * (l / 2 + 0.003), low - 0.005, 0]);
        for (const x of [-1, 1]) t.add(cyl(THREE, 0.008, 0.008, 0.006, 16), PAINT.dark, [x * l * 0.36, -0.008, e * w * 0.42], [Math.PI / 2, 0, 0]);
      }
      t.add(rbox(0.018, 0.012, 0.05, 0.003), PAINT.steel, [l / 2 + 0.008, 0.018, 0]);
    });
    // the bin waits on a post of bricks
    brickPillar(b, [B0[0] - 0.01, B0[1] - 0.017, B0[2]], 0, 0.06, 4);
    const beacon = new ToyBuilder(THREE);
    beacon.add(ball(THREE, 0.011, 18), 0xffffff, [0, 0, 0], null, [1, 0.8, 1]);
    for (const e of [-1, 1]) {
      const m = add(beacon, bulb());
      m.position.set(cartX[1] + 0.07, 0.226, B0[2] + e * 0.055);
      reacting.push((t) => m.material.color.set(t > LIFT - 0.3 && t < LIFT + 2.6 && Math.sin(t * 14 + e) > 0 ? 0xffa51f : 0xb5793a));
    }
  }

  // ---------------------------------------------------------------- the street: roundabout, traffic, road works
  const island = course.fixed.find((f) => f.look === 'island');
  b.at(island.pos, island.quat, 1, () => {
    for (let i = 0; i < 12; i++) b.add(new THREE.CylinderGeometry(RING.island, RING.island, 0.007, 4, 1, false, (i * Math.PI) / 6, Math.PI / 6), i % 2 ? PAL.white : PAINT.red, [0, 0.0035, 0]);
    b.add(cyl(THREE, RING.island * 0.86, RING.island * 0.86, 0.012, 30), PAL.leaf, [0, 0.006, 0]);
    for (let i = 0; i < 7; i++) b.add(ball(THREE, 0.0034, 10), MIX[i % 8], [Math.cos(i * 0.9) * 0.017, 0.014, Math.sin(i * 0.9) * 0.017]);
    tree(b, [0, 0.011, 0], 0.72, 1);
  });
  for (const it of course.movers.filter((m) => m.look === 'traffic')) {
    const [l, h, w] = it.size;
    const m = moving(it.pose, (t) => {
      if (it.kind === 'bus') bus(t, [0, 0, 0], null, PAINT.yellow, { l, w, h });
      else if (it.kind === 'tractor') tractor(t, [0, 0, 0], null, it.index === 1 ? PAINT.green : PAINT.red, 1.05);
      else car(t, [0, 0, 0], null, it.index === 2 ? PAINT.blue : PAINT.orange, 0.9);
    });
    reacting.push((time) => {
      const k = wobble(it.id, time);
      m.scale.set(1 - k * 0.06, 1 + k * 0.16, 1 - k * 0.06);
    });
  }
  {
    const it = mover('digger');
    b.at(it.pos, it.quat, 1, () => {
      b.add(cyl(THREE, 0.15, 0.15, 0.0008, 48), 0xc79a63, [0, 0.0001, 0]); // dug up
      tracks(b);
    });
    moving(it.pose, (t) => digger(t, DIGGER.reach));
  }
  for (const it of course.fixed.filter((f) => f.look === 'cone')) {
    const t = new ToyBuilder(THREE);
    cone(t, [0, 0, 0], 0.031);
    const m = add(t, flat);
    place(m, it);
    reacting.push((time) => {
      const w = wobble(it.id, time);
      m.scale.set(1 + w * 0.15, 1 - w * 0.25, 1 + w * 0.15);
    });
  }

  // ---------------------------------------------------------------- fire engine and its ladder
  {
    fireEngine(b, s, [L0[0], 0, L0[2]], [0, -Math.PI / 2, 0], L0[1] - 0.034);
    const { l, w, h } = LADDER;
    moving(course.ladder.pose, (t) => {
      t.add(rbox(l, 0.003, w, 0.001), PAINT.steel, [l / 2, -0.0018, 0]);
      for (let i = 0; i < 18; i++) t.add(rbox(0.007, 0.0012, w - 0.004, 0.0004), PAINT.blue, [((i + 0.5) / 18) * l, 0.0002, 0]);
      for (const e of [-1, 1]) {
        const z = e * (w / 2 + 0.002);
        t.add(rbox(l, 0.004, 0.005, 0.0015), PAL.white, [l / 2, 0.013, z]);
        t.add(rbox(l, 0.005, 0.005, 0.0015), PAL.white, [l / 2, 0.0005, z]);
        for (let i = 0; i <= 12; i++) t.add(rbox(0.004, 0.014, 0.004, 0.001), PAL.white, [0.003 + (i / 12) * (l - 0.006), 0.006, z]);
      }
      t.add(rbox(0.016, 0.02, w + 0.012, 0.004), PAINT.red, [0.004, -0.014, 0]);
    });
    const lamps = [-1, 1].map((e) => {
      const t = new ToyBuilder(THREE);
      t.add(rbox(0.024, 0.013, 0.036, 0.005), 0xffffff);
      const k = add(t, bulb());
      k.position.set(L0[0] + e * 0.033, L0[1] - 0.034 + 0.026, L0[2] + 0.272);
      return k;
    });
    reacting.push((t) => lamps.forEach((k, i) => k.material.color.set(Math.sin(t * 12) * (i ? 1 : -1) > 0 ? 0x2f7dff : 0x24406f)));
  }

  // ---------------------------------------------------------------- breakdown lorry
  {
    const body = new THREE.Group();
    root.add(body);
    const t = new ToyBuilder(THREE);
    breakdown(t, BED.floor, BED);
    add(t, plastic, body);
    const bk = new ToyBuilder(THREE);
    bk.add(rbox(0.018, 0.01, 0.044, 0.004), 0xffffff);
    const beacon = add(bk, bulb(), body);
    beacon.position.set(BED.l / 2 + 0.062, 0.145, 0);
    const wl = [-1, 1].map((e) => {
      const k = new ToyBuilder(THREE);
      k.add(ball(THREE, 0.005, 12), 0xffffff);
      const m = add(k, bulb(), body);
      m.position.set(-BED.l / 2 - 0.007, BED.floor - 0.034, e * 0.04);
      return m;
    });
    reacting.push((time) => {
      const p = course.lorry.at(time);
      body.position.set(...p.pos);
      body.position.y = time > DRIVE && time < UNLOAD ? 0.0008 * Math.sin(time * 47) : 0;
      body.rotation.y = -p.a;
      const on = time > DRIVE - 0.5 && Math.sin(time * 13) > 0;
      beacon.material.color.set(on ? 0xffa51f : 0xb5793a);
      wl.forEach((m) => m.material.color.set(p.back && Math.sin(time * 16) > -0.2 ? 0xffffff : 0xb04038));
    });
    const { l, w, h } = BED;
    moving(course.lorry.bed, (k) => {
      for (let i = 0; i < 6; i++) k.add(rbox(l, 0.0045, w / 6 - 0.0008, 0.001), i % 2 ? 0xd7dde8 : 0xe7ebf3, [0, -0.0024, ((i + 0.5) / 6 - 0.5) * w]);
      k.add(rbox(l + 0.004, 0.014, 0.004, 0.0015), PAINT.red, [0, 0.004, -(w / 2 + 0.002)]);
      k.add(rbox(l + 0.004, 0.012, 0.004, 0.0015), PAINT.red, [0, 0.003, w / 2 + 0.002]);
      // a high railing on our side, thin, so that the marbles show
      for (const y of [0.03, 0.056]) k.add(rbox(l + 0.004, 0.0022, 0.0022, 0.0008), PAL.white, [0, y, w / 2 + 0.002]);
      for (const x of [-1, 0, 1]) k.add(rbox(0.0028, 0.056, 0.0028, 0.0008), PAL.white, [x * (l / 2), 0.028, w / 2 + 0.002]);
      k.add(rbox(0.005, 0.05, w + 0.004, 0.002), PAINT.red, [l / 2 + 0.0025, 0.023, 0]);
    });
    moving(mover('flap').pose, (k) => {
      for (let i = 0; i < 6; i++) k.add(rbox(0.004, 0.014, w / 6, 0.001), i % 2 ? PAL.white : PAINT.red, [0, -h / 2 + 0.007, ((i + 0.5) / 6 - 0.5) * w]);
    });
  }

  // ---------------------------------------------------------------- finish
  const fq = sampleAt(F, course.finish.s);
  const yaw = Math.atan2(fq.f[0], fq.f[2]); // things made to face +z look along the track
  const endS = F.at(-1).s;
  const on = (u, x, y = 0) => runPoint(F, Math.min(endS, u), x, y).map((v, i) => v + fq.f[i] * Math.max(0, u - endS));
  // a low ramp under it
  for (let u = 0.02; u < endS; u += 0.05) {
    const q = sampleAt(F, u);
    const p = runPoint(F, u, 0, -0.008);
    b.add(rbox(0.04, p[1], Math.max(0.026, q.w - 0.012), 0.003), Math.round(u / 0.05) % 2 ? PAINT.yellow : PAINT.dark, [p[0], p[1] / 2, p[2]], [0, yaw - Math.PI / 2, 0]);
  }
  const line = new ToyBuilder(THREE);
  for (let i = 0; i < 10; i++)
    for (let j = 0; j < 3; j++) line.add(new THREE.BoxGeometry(fq.w / 10, 0.0004, fq.w / 10), (i + j) % 2 ? 0x22252f : PAL.white, on(course.finish.s + (j - 1) * (fq.w / 10), ((i + 0.5) / 10 - 0.5) * fq.w, 0.0004), basisQuat(fq.f, fq.up, fq.right));
  const lineMesh = line.mesh(flat);
  lineMesh.castShadow = false;
  root.add(lineMesh);
  const st = course.fixed.find((f) => f.look === 'stop');
  b.add(rbox(st.size[0] + 0.006, st.size[1], st.size[2] + 0.004, 0.003), PAINT.red, st.pos, st.quat);
  // the wheel that turns before the podium
  moving(mover('disc').pose, (t) => {
    const r = WHEEL.r;
    t.add(cyl(THREE, r, r, 0.016, 44), 0x2c2a38, [0, 0.009, 0]);
    for (let i = 0; i < 18; i++) t.add(rbox(0.003, 0.0155, 0.006, 0.001), 0x45434f, [Math.cos(i * 0.349) * (r - 0.001), 0.009, Math.sin(i * 0.349) * (r - 0.001)], [0, -i * 0.349, 0]);
    t.add(cyl(THREE, r * 0.66, r * 0.66, 0.0175, 34), PAINT.steel, [0, 0.009, 0]);
    for (let i = 0; i < 5; i++) t.add(rbox(r * 0.5, 0.003, 0.007, 0.001), PAINT.blue, [Math.cos(i * 1.2566) * r * 0.36, 0.0185, Math.sin(i * 1.2566) * r * 0.36], [0, -i * 1.2566, 0]);
    t.add(ball(THREE, 0.006, 14), PAINT.red, [0, 0.019, 0]);
  });
  // traffic lights for every place on both sides: they light up in the colour of the marble
  const places = (() => {
    const p = [0, 0, 0];
    const last = Array.from({ length: N }, (_, i) => ({ i, at: [...framePos(i, FRAMES - 1, p)] }));
    const along = (q) => q[0] * fq.f[0] + q[1] * fq.f[1] + q[2] * fq.f[2];
    last.sort((a, c) => along(c.at) - along(a.at));
    return last.map(({ i, at }, k) => {
      let fr = FRAMES - 1;
      while (fr > 0 && Math.hypot(...framePos(i, fr - 1, p).map((v, j) => v - at[j])) < 0.006) fr--;
      const u = endS - 0.0195 - k * 0.0222;
      const lamps = [-1, 1].map((e) => {
        const q = on(u, e * 0.033, 0);
        const y = q[1] + 0.028 + k * 0.004;
        rod(b, [q[0], 0, q[2]], [q[0], y, q[2]], 0.0022, PAINT.dark, 10);
        b.add(cyl(THREE, 0.0075, 0.0055, 0.006, 18), PAINT.dark, [q[0], y + 0.002, q[2]]);
        const t = new ToyBuilder(THREE);
        t.add(ball(THREE, 0.0082, 18), 0xffffff, [0, 0.0105, 0]);
        const m = add(t, bulb());
        m.position.set(q[0] + fq.f[0] * 0.0015, y, q[2] + fq.f[2] * 0.0015);
        m.rotation.y = yaw;
        return m;
      });
      return { t: fr / FPS, lamps, color: MARBLES[i].color };
    });
  })();
  // spectators: cars, tractors and drivers; they hop
  const crowd = Array.from({ length: 16 }, (_, i) => {
    const e = i % 2 ? 1 : -1;
    const row = i >> 1;
    const q = on(endS - 0.4 + row * 0.062, e * (0.125 + 0.01 * Math.sin(i * 2.1) + (row < 2 ? 0.03 : 0)));
    const t = new ToyBuilder(THREE);
    const c = MIX[(i * 3) % 8];
    if (i % 4 < 2) car(t, [0, 0, 0], null, c, 0.95);
    else if (i % 8 < 5) tractor(t, [0, 0, 0], null, c, 1.1);
    else peg(t, [0, 0, 0], c, 0, 1.15);
    const m = add(t);
    m.position.set(q[0], 0.004, q[2]);
    m.rotation.y = yaw - Math.PI / 2 + (e > 0 ? Math.PI / 2 : -Math.PI / 2) + e * 0.3;
    return { m, i, at: [q[0], q[2]] };
  });
  const guns = [-1, 1].map((side) => {
    const p = V(on(course.finish.s - 0.03, side * (fq.w / 2 + 0.018), 0.012));
    const aim = V(fq.right).multiplyScalar(-side * 0.22).add(V([fq.f[0] * 0.4, 1, fq.f[2] * 0.4])).normalize();
    s.add(cyl(THREE, 0.012, 0.0055, 0.032, 20), side > 0 ? PAINT.green : PAINT.purple, p.toArray(), new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), aim));
    return { pos: p.clone().addScaledVector(aim, 0.018), dir: aim };
  });
  const finished = SIM.finish.map((f) => f.t).filter((t) => t != null);
  const confetti = finished.length
    ? createConfetti(THREE, {
        guns,
        times: [finished[0], Math.max(finished[0] + 0.8, finished.at(-1))],
        floor: (x, z) => {
          const u = (x - fq.c[0]) * fq.f[0] + (z - fq.c[2]) * fq.f[2] + course.finish.s;
          const side = Math.abs((x - fq.c[0]) * fq.right[0] + (z - fq.c[2]) * fq.right[2]);
          const r = u < endS && u > 0 ? sampleAt(F, u) : null;
          return r && side < r.w / 2 ? r.c[1] : 0.005;
        },
      })
    : null;
  if (confetti) root.add(confetti.mesh);

  // ---------------------------------------------------------------- the carpet and the town on it
  {
    const m = new THREE.Mesh(new THREE.BoxGeometry(CARPET.h[0] * 2, 0.02, CARPET.h[1] * 2), carpetMaterial(THREE));
    m.position.set(CARPET.c[0], -0.006, CARPET.c[1]);
    m.receiveShadow = true;
    root.add(m);
    for (const e of [-1, 1]) for (let i = 0; i < 62; i++) b.add(rbox(0.07, 0.004, 0.012, 0.002), i % 2 ? PAL.cream : PAINT.yellow, [CARPET.c[0] + e * (CARPET.h[0] + 0.03), 0, CARPET.c[1] + (i / 61 - 0.5) * 2 * (CARPET.h[1] - 0.02)], [0, Math.sin(i * 5.3) * 0.12, 0]);
  }
  const Y = 0.004;
  const rnd = ((seed) => () => (seed = (seed * 16807) % 2147483647) / 2147483647)(4711);
  const keep = [];
  for (const { run: R } of course.runs) R.forEach((q, i) => i % 5 === 0 && keep.push([q.c[0], q.c[2], q.w / 2 + 0.012]));
  for (let t = DRIVE; t < UNLOAD; t += 0.1) keep.push([course.lorry.at(t).pos[0] + 0.06, course.lorry.at(t).pos[2], 0.16]);
  const spots = [[a0[0] + 0.08, a0[2], 0.24], [(cartX[0] + cartX[1]) / 2 + 0.06, B0[2], 0.2], [L0[0], L0[2] + 0.1, 0.2], [0.42, -0.2, 0.27], [0.62, -0.62, 0.2]];
  /** street: 1 = only on the road, −1 = only beside it */
  const free = (x, z, r, street) => {
    const d = Math.abs(roadDistance(x, z));
    if (street > 0 ? d > 0.15 : d < RING_ROAD.w + 0.02 + r) return false;
    return Math.abs(x - CARPET.c[0]) < CARPET.h[0] - 0.06 - r && Math.abs(z - CARPET.c[1]) < CARPET.h[1] - 0.06 - r &&
      keep.every(([p, q, w]) => Math.hypot(p - x, q - z) > w + r + 0.015) && spots.every(([p, q, w]) => Math.hypot(p - x, q - z) > (w + r) * 0.98) &&
      crowd.every(({ at: [p, q] }) => Math.hypot(p - x, q - z) > 0.04 + r);
  };
  const put = (n, r, h, fn, street = -1) => {
    for (let i = 0, k = 0; i < 2500 && k < n; i++) {
      const [x, z] = [CARPET.c[0] + (rnd() - 0.5) * 2 * CARPET.h[0], CARPET.c[1] + (rnd() - 0.5) * 2 * CARPET.h[1]];
      const q = rnd();
      if (!free(x, z, r, street) || hides?.(x, z, r, h)) continue;
      spots.push([x, z, r]);
      fn([x, Y, z], q, k++);
    }
  };
  // vehicles wait on the ring road, in their lane
  const laneYaw = ([x, , z]) => {
    const e = 0.004;
    const d = roadDistance(x, z);
    const gx = roadDistance(x + e, z) - d;
    const gz = roadDistance(x, z + e) - d;
    return Math.atan2(gx, gz) + (d > 0 ? 0 : Math.PI); // along the road, on the right
  };
  put(3, 0.11, 0.1, (p, q, k) => bus(s, p, [0, laneYaw(p), 0], [PAINT.blue, PAINT.red, PAINT.teal][k], { l: 0.17, w: 0.056, h: 0.066 + (k % 2) * 0.026, decks: 1 + (k % 2) }), 1);
  put(5, 0.07, 0.08, (p, q, k) => tractor(s, p, [0, laneYaw(p), 0], [PAINT.green, PAINT.red, PAINT.blue, PAINT.orange, PAINT.teal][k], 2.1), 1);
  put(16, 0.055, 0.05, (p, q, k) => car(s, p, [0, laneYaw(p), 0], MIX[k % 8], 1.45), 1);
  put(6, 0.1, 0.3, (p, q, k) => flats(b, p, Math.round(q * 4) * 1.5708, [0.13 + q * 0.04, 0.17 + 0.1 * ((k * 0.618) % 1), 0.11], [0xffd27a, 0xff9d8a, 0x9ad4ff, 0xc9b1ff, 0xa8e6a1, 0xffc1dc][k], [PAINT.red, PAINT.blue, PAINT.orange, PAINT.purple, PAINT.teal, PAINT.red][k]));
  put(11, 0.075, 0.18, (p, q, k) => house(b, p, Math.round(q * 4) * 1.5708 + 0.1, [0xffe1a8, 0xffb3a1, 0xbfe3ff, 0xe1d0ff][k % 4], [PAINT.red, PAINT.teal, PAINT.orange, PAINT.blue][k % 4], 1.45));
  put(9, 0.025, 0.13, (p, q, k) => sign(b, p, (q - 0.5) * 1.2, k % 3, 1.1));
  put(48, 0.045, 0.12, (p, q, k) => tree(b, p, 1.25 + q * 0.6, k % 3 ? 1 : 0));
  put(20, 0.015, 0.05, (p, q, k) => peg(b, p, MIX[k % 8], q * 6, 1.1));
  root.add(b.mesh(flat), s.mesh(plastic));

  // ---------------------------------------------------------------- the room
  const roomView = buildRoomView(THREE, { plastic, matte: flat }).group;
  root.add(roomView);
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(16, 16), floorMaterial(THREE));
  floor.rotation.x = -Math.PI / 2;
  floor.position.set(1, -0.012, 1);
  floor.receiveShadow = true;
  root.add(floor);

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
      lights.forEach((m, i) => m.color.set(t > course.open ? 0x45e070 : t > course.open - 0.55 * (3 - i) ? 0xff4a3d : 0x6d7080));
      for (const p of places) {
        const x = smooth((t - p.t) * 6);
        p.lamps.forEach((m) => {
          m.material.color.set(x > 0.3 ? p.color : 0x6d7080);
          m.scale.setScalar(1 + (x > 0 ? 0.8 * Math.exp(-(t - p.t) * 4) : 0));
        });
      }
      for (const { m, i } of crowd) {
        let a = 0;
        SIM.finish.forEach((f, k) => {
          const x = t - (f.t ?? 1e9) + 0.5;
          if (x > 0) a = Math.max(a, (k ? 0.6 : 1) * Math.min(1, x * 3) * Math.exp(-Math.max(0, x - 3) * 0.5));
        });
        const h = Math.abs(Math.sin(t * (6 + (i % 5) * 0.5) + i * 1.3));
        m.position.y = 0.004 + a * 0.018 * h;
        m.rotation.z = a * 0.12 * Math.sin(t * 9 + i);
        m.scale.set(1 + a * 0.08 * (1 - h), 1 - a * 0.14 * (1 - h), 1 + a * 0.08 * (1 - h));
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
    render: () => post.render(scene, camera, { noInk: [lineMesh, ...(confetti ? [confetti.mesh] : [])], glow: P.glow, line: P.line }),
    dispose() {
      scene.remove(root);
      post.dispose();
    },
  };
}
