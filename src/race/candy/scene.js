// The picture of the film "candy": a sweets factory on the birthday table in the child's room, by day. Same cartoon look,
// marbles and post-processing as scene.js; the table top is at y = 0, the floor of the room below it.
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
import { LOOP, WHEEL, STAIR, JELLY, MINT } from './course.js';
import { rideMaterial, icingMaterial, tongueMaterial, clothMaterial, swirlMaterial, jellyMaterial } from './surfaces.js';
import { SWEET, MIX, rod, rock, donut, lollipop, cupcake, macaron, cane, cone, bonbon, gummy } from './toys.js';
import { createMonster } from './monster.js';

export const LOOK = { background: 0xffd9e8, sun: 2.05, sunColor: 0xfff1dc, shade: 0xd9bfea, shadeK: 1.42, glow: 0.12, line: 1, saturation: 1.1, marbles: 0.05 };
const SUN_DIR = [-0.5, 1, 0.5];
const TABLE = 0.78; // height of the table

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
  const lit = toon(THREE, { key: 'lit', vertexColors: true, glow: 'totalEmissiveRadiance += diffuseColor.rgb * 0.8;' });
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
  const b = new ToyBuilder(THREE); // matt: biscuit, icing
  const s = new ToyBuilder(THREE); // shiny: sugar

  // ---------------------------------------------------------------- channels: every piece of the factory its own sweet
  const run = (id) => course.runs.find((r) => r.id === id).run;
  const [A, B, W, O, C] = ['A', 'B', 'W', 'O', 'C'].map(run);
  const strip = (samples, mat) => root.add(shadowy(new THREE.Mesh(geomFrom(runVisual(samples)), mat)));
  const rides = [rideMaterial(THREE, 0xfff0d9, SWEET.rose, SWEET.red), rideMaterial(THREE, 0xe4fbf2, 0x3cc7a2, 0x1fa987), rideMaterial(THREE, 0xfff6cf, 0xffb52e, 0xff8f2b)];
  // low edges round the loop, so that the marbles show from the side (the physics keeps the full walls)
  strip(A.map((q) => ({ ...q, h: q.tag === 'loop' ? 0.007 : ['ramp', 'climb'].includes(q.tag) ? 0.011 : q.h })), rides[0]);
  strip(B, rides[1]);
  strip(W.map((q) => ({ ...q, h: 0.007 })), rides[2]);
  strip(O, rides[2]);
  const cut = (from, to, low = Infinity) => {
    const a = C.findIndex((q) => q.tag === from);
    const z = C.findLastIndex((q) => q.tag === to);
    return C.slice(a, Math.min(C.length, z + 2)).map((q) => ({ ...q, h: Math.min(q.h, low) }));
  };
  // the catching tray is drawn lower than it is: otherwise its wall hides the marbles
  strip(cut('catch', 'corner', 0.028), rides[1]);
  strip(cut('board', 'throat', 0.02), icingMaterial(THREE, 0xffe3ee, SWEET.biscuit));
  strip(cut('mouth', 'tongue'), tongueMaterial(THREE));
  strip(cut('finish', 'podium'), rides[0]);

  // ---------------------------------------------------------------- pillars of rock
  const under = (x, z, y, m) => course.runs.every(({ run: r }) => r.every((q, i) => i % 3 || q.c[1] > y - 0.015 || Math.hypot(q.c[0] - x, q.c[2] - z) > q.w / 2 + m));
  const COLS = [SWEET.red, 0x2fb593, 0xff9f2e, 0x5b9df0];
  const pillar = (p, k) => p[1] > 0.012 && under(p[0], p[2], p[1], 0.014) && rock(b, [p[0], 0, p[2]], p, 0.0075, COLS[k], PAL.white, 0.018);
  for (const [r, step, k] of [[A, 0.21, 0], [B, 0.17, 1], [O, 0.13, 2], [C, 0.24, 3]]) {
    const L = r.at(-1).s;
    const n = Math.max(1, Math.round(L / step));
    for (let i = 0; i <= n; i++) {
      const q = sampleAt(r, (L * i) / n);
      if (q.tag === 'loop' || q.tag === 'mouth' || q.up[1] < 0.8) continue;
      for (const e of q.w > 0.1 ? [-1, 1] : [0]) pillar(runPoint(r, q.s, e * (q.w / 2 - 0.012), -0.006), k);
    }
  }

  // ---------------------------------------------------------------- start: a box of chocolates, a gate, three jelly lights
  const g0 = runPoint(A, 0.27, 0, 0);
  {
    const y = A[0].c[1];
    b.add(rbox(0.09, 0.07, 0.23, 0.008), SWEET.rose, [-0.055, y + 0.02, 0]);
    b.add(rbox(0.1, 0.014, 0.24, 0.005), SWEET.cream, [-0.055, y + 0.06, 0]);
    for (let i = 0; i < 3; i++) cupcake(b, [-0.055, y + 0.066, (i - 1) * 0.072], 0.95, [SWEET.pink, SWEET.lemon, SWEET.sky][i], [SWEET.mint, SWEET.lilac, SWEET.peach][i]);
    const w = course.fixed.find((f) => f.look === 'wall');
    b.add(rbox(...w.size, 0.002), SWEET.waffle, w.pos, w.quat);
    for (const e of [-1, 1]) rock(b, [g0[0], g0[1] - 0.02, e * 0.115], [g0[0], g0[1] + 0.105, e * 0.112], 0.0055);
    rock(b, [g0[0], g0[1] + 0.103, -0.12], [g0[0], g0[1] + 0.103, 0.12], 0.0055);
    for (const e of [-1, 1]) lollipop(s, [g0[0], g0[1] + 0.1, e * 0.113], 0.03, 0.017, e > 0 ? SWEET.sky : SWEET.lemon, PAL.white, Math.PI / 2);
  }
  const lights = [-1, 0, 1].map((e) => {
    const t = new ToyBuilder(THREE);
    t.add(ball(THREE, 0.0125, 24), 0xffffff, [0, 0, 0]);
    b.add(cyl(THREE, 0.0055, 0.008, 0.006, 14), SWEET.choc, [g0[0], g0[1] + 0.094, e * 0.055]);
    const m = t.mesh(toon(THREE, { key: 'bulb', gloss: 0.8, glow: 'totalEmissiveRadiance += diffuseColor.rgb * 0.55;' }));
    m.position.set(g0[0], g0[1] + 0.082, e * 0.055);
    root.add(m);
    return m.material;
  });
  const gate = (() => {
    const it = course.movers.find((m) => m.id === 'gate');
    const t = new ToyBuilder(THREE);
    const n = 9;
    for (let i = 0; i < n; i++) t.add(rbox(it.size[0], it.size[1], it.size[2] / n, 0.001), i % 2 ? PAL.white : SWEET.red, [0, 0, ((i + 0.5) / n - 0.5) * it.size[2]]);
    const m = t.mesh(plastic);
    root.add(m);
    return { m, it };
  })();

  // ---------------------------------------------------------------- the giant doughnut behind the loop
  {
    const L = course.loop.c;
    const z = -0.072;
    donut(b, [L[0], L[1], z], [Math.PI / 2, 0, 0], LOOP.r + 0.052, 0.034, SWEET.pink, 130);
    for (const e of [-1, 1]) {
      rock(b, [L[0] + e * 0.12, 0, z - 0.03], [L[0] + e * 0.05, L[1] - LOOP.r - 0.058, z], 0.011, SWEET.lilac, PAL.white, 0.022);
      macaron(b, [L[0] + e * 0.12, -0.002, z - 0.03], SWEET.lilac, 1.1);
    }
  }

  // ---------------------------------------------------------------- lollipop wheel
  const hub = course.wheel.hub;
  const wheel = (() => {
    const t = new ToyBuilder(THREE);
    const it = course.props.find((p) => p.id === 'wheel');
    const len = it.shapes[0].half[0];
    it.shapes.slice(0, WHEEL.paddles).forEach((p, i) => {
      t.add(rbox(len * 2, 0.0046, WHEEL.w - 0.003, 0.0015), MIX[i % 6], p.pos, p.quat);
      t.add(rbox(len * 1.7, 0.0052, WHEEL.w * 0.45, 0.001), PAL.white, p.pos, p.quat);
    });
    t.add(cyl(THREE, WHEEL.hub, WHEEL.hub, WHEEL.w - 0.002, 36), SWEET.rose, [0, 0, 0], [Math.PI / 2, 0, 0]);
    // the object is turned by 180°: its −z looks at the camera
    const f = -(WHEEL.w / 2 + 0.003);
    t.add(cyl(THREE, 0.02, 0.02, 0.006, 30), PAL.white, [0, 0, f + 0.003], [Math.PI / 2, 0, 0]);
    t.add(ball(THREE, 0.0135, 22), SWEET.lemon, [0, 0, f], null, [1, 1, 0.6]);
    const m = t.mesh(plastic);
    const R = WHEEL.r + 0.012;
    const disc = shadowy(new THREE.Mesh(new THREE.CylinderGeometry(R, R, 0.012, 72).rotateX(Math.PI / 2), swirlMaterial(THREE, R, SWEET.rose, 0xff5f95)));
    disc.position.z = WHEEL.w / 2 + 0.0105;
    m.add(disc);
    root.add(m);
    // a ring in front, the stick of the lollipop behind
    const zf = hub[2] + WHEEL.w / 2 + 0.003;
    s.add(new THREE.TorusGeometry(WHEEL.r + 0.007, 0.0045, 14, 72), SWEET.red, [hub[0], hub[1], zf]);
    for (let i = 0; i < 26; i++) {
      const a = (i / 26) * 6.2832;
      s.add(ball(THREE, 0.0049, 12), PAL.white, [hub[0] + Math.cos(a) * (WHEEL.r + 0.007), hub[1] + Math.sin(a) * (WHEEL.r + 0.007), zf], [0, 0, a], [1, 1.7, 1]);
    }
    for (const h of course.fixed.filter((x) => x.look === 'hood')) s.add(rbox(0.004, 0.029, WHEEL.w, 0.0012), SWEET.lemon, h.pos, h.quat);
    rod(b, [hub[0], 0, hub[2] - 0.055], [hub[0], hub[1], hub[2] - 0.055], 0.0105, PAL.white, 18);
    macaron(b, [hub[0], -0.004, hub[2] - 0.055], SWEET.rose, 2);
    return m;
  })();
  // sugar glass: the marbles show through it
  const glass = new THREE.Mesh(new THREE.CircleGeometry(WHEEL.r + 0.004, 64), new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.09, depthWrite: false }));
  glass.position.set(hub[0], hub[1], hub[2] + WHEEL.w / 2 + 0.003);
  root.add(glass);

  // ---------------------------------------------------------------- stairs of biscuits: they dip when a marble lands
  const reacting = [];
  course.fixed.filter((f) => f.look === 'step').forEach((it, i) => {
    const t = new ToyBuilder(THREE);
    const [l, h, w] = [STAIR.l, STAIR.h, STAIR.w];
    const kind = i % 3;
    t.add(rbox(l - 0.001, h, w, 0.003), [SWEET.biscuit, SWEET.choc, SWEET.waffle][kind], [0, 0, 0]);
    if (kind === 0) for (let k = 0; k < 12; k++) t.add(ball(THREE, 0.0042, 10), SWEET.choc, [(((k * 0.618) % 1) - 0.5) * l * 0.8, h / 2 - 0.0012, (((k * 0.414 + 0.2) % 1) - 0.5) * w * 0.86], null, [1, 0.32, 1]);
    if (kind === 1) for (let x = 0; x < 2; x++) for (let z = 0; z < 4; z++) t.add(rbox(l * 0.4, 0.0012, w * 0.2, 0.0005), 0x8f5638, [(x - 0.5) * l * 0.46, h / 2, (z - 1.5) * w * 0.235]);
    if (kind === 2) t.add(rbox(l, h * 0.36, w + 0.001, 0.001), SWEET.pink, [0, 0, 0]);
    const m = t.mesh(flat);
    m.position.set(...it.pos);
    m.quaternion.set(...it.quat);
    root.add(m);
    reacting.push((time) => (m.position.y = it.pos[1] - 0.0022 * Math.abs(wobble(it.id, time, { f: 5, tau: 0.12 }))));
    if (i % 2 === 0) for (const e of [-1, 1]) rock(b, [it.pos[0], 0, it.pos[2] + e * 0.04], [it.pos[0], it.pos[1] - h / 2, it.pos[2] + e * 0.04], 0.0065, COLS[3]);
  });
  for (const r of course.fixed.filter((f) => f.look === 'rail')) {
    const d = V([1, 0, 0]).applyQuaternion(new THREE.Quaternion(...r.quat));
    const at = (u, y) => V(r.pos).addScaledVector(d, u * r.half[0]).add(V([0, y, 0])).toArray();
    rock(b, at(-1, 0.014), at(1, 0.014), 0.0035, SWEET.red, PAL.white, 0.02);
    for (let i = 0; i < 9; i++) rod(b, at(-1 + i * 0.25, -0.026), at(-1 + i * 0.25, 0.014), 0.0022, PAL.white, 8);
  }

  // ---------------------------------------------------------------- jelly on a tray
  {
    const it = course.fixed.find((f) => f.look === 'jelly');
    const m = shadowy(new THREE.Mesh(rbox(JELLY.l, JELLY.h, JELLY.w, 0.012), jellyMaterial(THREE, 0x58d977, [JELLY.l / 2, JELLY.h / 2, JELLY.w / 2])));
    const grp = new THREE.Group();
    grp.position.set(...it.pos);
    grp.quaternion.set(...it.quat);
    const base = new THREE.Group(); // it stands on its bottom, so it squashes downwards
    base.position.y = -JELLY.h / 2;
    m.position.y = JELLY.h / 2;
    base.add(m);
    grp.add(base);
    root.add(grp);
    reacting.push((t) => {
      const w = wobble('jelly', t, { f: 6, tau: 0.28 });
      base.scale.set(1 + w * 0.035, 1 - w * 0.11 + 0.012 * Math.sin(t * 5), 1 + w * 0.035);
      base.rotation.z = w * 0.02;
    });
    b.at(it.pos, it.quat, 1, () => b.add(rbox(JELLY.l + 0.04, 0.008, JELLY.w + 0.04, 0.004), PAL.white, [0, -JELLY.h / 2 - 0.004, 0]));
    for (const x of [-1, 1])
      for (const z of [-1, 1]) {
        const p = V([x * (JELLY.l / 2 - 0.01), -JELLY.h / 2 - 0.008, z * (JELLY.w / 2 - 0.01)]).applyQuaternion(grp.quaternion).add(grp.position);
        rock(b, [p.x, 0, p.z], p.toArray(), 0.008, COLS[1]);
      }
    // wafers behind, low sugar sticks in front, so that the hops show
    for (const f of course.fixed.filter((x) => x.look === 'fence')) {
      const n = 9;
      const back = f.side < 0;
      const h = back ? JELLY.wall : 0.022;
      b.at(f.pos, f.quat, 1, () => {
        for (let i = 0; i < n; i++) b.add(rbox((f.half[0] * 2) / n - 0.002, h, 0.006, 0.0016), back ? (i % 2 ? SWEET.waffle : SWEET.pink) : i % 2 ? PAL.white : SWEET.mint, [((i + 0.5) / n - 0.5) * f.half[0] * 2, -JELLY.wall / 2 + h / 2, -f.side * 0.0032]);
      });
    }
  }

  // ---------------------------------------------------------------- pinball board: gumdrops and spinning doughnuts
  const dome = new THREE.SphereGeometry(0.0098, 22, 10, 0, Math.PI * 2, 0, Math.PI / 2);
  for (const it of course.fixed.filter((f) => f.look === 'gum')) {
    const t = new ToyBuilder(THREE);
    const c = [0xfff6ea, 0xffd3e4, 0xe6dcff][it.tint % 3]; // pale: only the marbles are colourful here
    t.add(cyl(THREE, 0.0092, 0.0105, 0.012, 22), c, [0, 0.006, 0]);
    t.add(dome, c, [0, 0.0118, 0], null, [0.95, 1.05, 0.95]);
    for (let k = 0; k < 12; k++) {
      const a = k * 2.4;
      const e = 0.3 + (k / 12) * 1.15;
      t.add(ball(THREE, 0.0009, 6), PAL.white, [Math.cos(a) * Math.sin(e) * 0.0094, 0.0118 + Math.cos(e) * 0.0103, Math.sin(a) * Math.sin(e) * 0.0094]);
    }
    const m = t.mesh(flat);
    m.position.set(...it.pos);
    m.quaternion.set(...it.quat);
    root.add(m);
    reacting.push((time) => {
      const w = wobble(it.id, time);
      m.scale.set(1 + w * 0.25, 1 - w * 0.32, 1 + w * 0.25);
    });
  }
  for (const it of course.movers.filter((m) => m.look === 'donut')) {
    const t = new ToyBuilder(THREE);
    donut(t, [0, 0.011, 0], null, 0.0198, 0.0108, [SWEET.rose, SWEET.sky, SWEET.lilac, SWEET.lemon][it.index], 26);
    t.add(cyl(THREE, 0.0105, 0.0105, 0.008, 22), SWEET.cream, [0, 0.005, 0]);
    t.add(ball(THREE, 0.0055, 14), SWEET.red, [0, 0.011, 0]);
    const m = t.mesh(plastic);
    root.add(m);
    reacting.push((time) => {
      const p = it.pose(time);
      const w = wobble(it.id, time);
      m.position.set(...p.pos);
      m.quaternion.set(...p.quat);
      m.scale.set(1 + w * 0.1, 1 - w * 0.2, 1 + w * 0.1);
    });
  }
  // the mint that keeps the marbles apart before the podium
  {
    const it = course.movers.find((m) => m.look === 'mint');
    const t = new ToyBuilder(THREE);
    t.add(cyl(THREE, MINT.r, MINT.r, 0.017, 48), PAL.white, [0, 0.0085, 0]);
    for (let i = 0; i < 6; i++) {
      const wedge = new THREE.CylinderGeometry(MINT.r + 0.0004, MINT.r + 0.0004, 0.0178, 10, 1, false, (i * Math.PI) / 3, Math.PI / 6);
      t.add(wedge, SWEET.red, [0, 0.0087, 0]);
    }
    t.add(cyl(THREE, 0.008, 0.009, 0.004, 20), PAL.white, [0, 0.019, 0]);
    const m = t.mesh(plastic);
    root.add(m);
    reacting.push((time) => {
      const p = it.pose(time);
      m.position.set(...p.pos);
      m.quaternion.set(...p.quat);
    });
    rock(b, [it.pos[0], 0, it.pos[2]], it.pos, 0.009, COLS[0]);
  }
  const monster = createMonster(THREE, { course, run: C, plastic, flat });
  root.add(monster.group);

  // ---------------------------------------------------------------- finish
  const fq = sampleAt(C, course.finish.s);
  const yaw = Math.atan2(-fq.f[2], fq.f[0]);
  const endS = C.at(-1).s;
  const on = (u, x, y = 0) => runPoint(C, Math.min(endS, u), x, y).map((v, i) => v + fq.f[i] * Math.max(0, u - endS));
  const line = new ToyBuilder(THREE);
  for (let i = 0; i < 10; i++)
    for (let j = 0; j < 3; j++) line.add(new THREE.BoxGeometry(fq.w / 10, 0.0004, fq.w / 10), (i + j) % 2 ? SWEET.choc : PAL.white, on(course.finish.s + (j - 1) * (fq.w / 10), ((i + 0.5) / 10 - 0.5) * fq.w, 0.0004), basisQuat(fq.f, fq.up, fq.right));
  const lineMesh = line.mesh(flat);
  lineMesh.castShadow = false;
  root.add(lineMesh);
  const st = course.fixed.find((f) => f.look === 'stop');
  b.add(rbox(st.size[0] + 0.006, st.size[1], st.size[2] + 0.004, 0.003), SWEET.choc, st.pos, st.quat);
  for (const e of [-1, 1]) {
    const p = on(course.finish.s, e * (fq.w / 2 + 0.02));
    cane(b, [p[0], 0, p[2]], 0.15 + fq.c[1], yaw + (e > 0 ? Math.PI / 2 : -Math.PI / 2));
  }
  // a candle for every place on both sides; the marble lights it in its own colour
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
      const flames = [-1, 1].map((e) => {
        const q = on(u, e * 0.034, 0);
        rock(b, [q[0], 0, q[2]], [q[0], q[1] + 0.026, q[2]], 0.0052, color, PAL.white, 0.009);
        rod(b, [q[0], q[1] + 0.026, q[2]], [q[0], q[1] + 0.031, q[2]], 0.0007, SWEET.choc, 6);
        const t = new ToyBuilder(THREE);
        t.add(ball(THREE, 0.0054, 16), color, [0, 0.0054, 0]);
        t.add(cyl(THREE, 0.0002, 0.005, 0.0125, 16), color, [0, 0.0125, 0]);
        t.add(ball(THREE, 0.0032, 12), 0xfff3b0, [0, 0.0045, 0.0032]);
        const m = t.mesh(lit, { shadow: false });
        m.position.set(q[0], q[1] + 0.029, q[2]);
        root.add(m);
        return m;
      });
      return { t: fr / FPS, flames };
    });
  })();

  // the birthday cake beyond the podium
  const cakeAt = on(endS + 0.23, 0);
  {
    const [x, , z] = cakeAt;
    s.add(cyl(THREE, 0.15, 0.15, 0.006, 60), PAL.white, [x, 0.003, z]);
    for (const [y, r, h, c, ic] of [[0.006, 0.118, 0.05, SWEET.pink, PAL.white], [0.056, 0.078, 0.044, SWEET.lemon, SWEET.rose]]) {
      b.add(cyl(THREE, r, r, h, 60), c, [x, y + h / 2, z]);
      b.add(new THREE.TorusGeometry(r, 0.0062, 12, 60), ic, [x, y + h, z], [Math.PI / 2, 0, 0]);
      const n = Math.round(r * 230);
      for (let i = 0; i < n; i++) {
        const a = (i / n) * 6.2832;
        const drip = Math.abs(Math.sin(i * 1.9));
        b.add(ball(THREE, 0.0075, 12), ic, [x + Math.cos(a) * r, y + h - 0.006 - 0.006 * drip, z + Math.sin(a) * r], null, [0.8, 1.5 + 0.6 * drip, 0.8]);
        b.add(ball(THREE, 0.0065, 12), i % 2 ? SWEET.rose : PAL.white, [x + Math.cos(a) * (r + 0.004), y + 0.006, z + Math.sin(a) * (r + 0.004)]);
      }
    }
    for (let i = 0; i < 9; i++) s.add(ball(THREE, 0.0085, 16), SWEET.red, [x + Math.cos(i * 0.698) * 0.058, 0.111, z + Math.sin(i * 0.698) * 0.058]);
    cupcake(b, [x, 0.1, z], 1.15, SWEET.sky, SWEET.lilac);
  }
  // spectators: gummy bears
  const gummyMat = toon(THREE, { key: 'gummy', vertexColors: true, gloss: 1, glow: 'totalEmissiveRadiance += diffuseColor.rgb * 0.16;' });
  const crowd = Array.from({ length: 14 }, (_, i) => {
    const e = i % 2 ? 1 : -1;
    const row = i >> 1;
    const q = on(endS - 0.4 + row * 0.072, e * (0.116 + 0.01 * Math.sin(i * 2.1) + (row < 2 ? 0.02 : 0)));
    const t = new ToyBuilder(THREE);
    gummy(t, [0xff4f5e, 0xffa62e, 0xffd93b, 0x55cf6a, 0x4fa8f5, 0xb06ff0, 0xff7fc0][(i * 3) % 7]);
    const m = t.mesh(gummyMat);
    m.position.set(q[0], 0, q[2]);
    m.rotation.y = yaw + (e * Math.PI) / 2 + e * 0.3;
    root.add(m);
    return { m, i, at: [q[0], q[2]] };
  });
  // sugar cannons
  const guns = [-1, 1].map((side) => {
    const p = V(on(course.finish.s - 0.03, side * (fq.w / 2 + 0.016), 0.012));
    const aim = V(fq.right).multiplyScalar(-side * 0.22).add(V([fq.f[0] * 0.4, 1, fq.f[2] * 0.4])).normalize();
    s.add(cyl(THREE, 0.012, 0.0045, 0.032, 20), side > 0 ? SWEET.mint : SWEET.lemon, p.toArray(), new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), aim));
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
          const r = u < endS ? sampleAt(C, u) : null;
          return r && side < r.w / 2 ? r.c[1] : 0;
        },
      })
    : null;
  if (confetti) root.add(confetti.mesh);

  // ---------------------------------------------------------------- the table with its cloth
  const TC = [0.35, 1.28];
  {
    const R = [1.62, 1.95];
    const cloth = clothMaterial(THREE);
    cloth.side = THREE.DoubleSide;
    const m = new THREE.Mesh(new THREE.CylinderGeometry(1, 1, 0.02, 160), cloth);
    m.scale.set(R[0], 1, R[1]);
    m.position.set(TC[0], -0.01, TC[1]);
    m.receiveShadow = true;
    root.add(m);
    const pos = [];
    const idx = [];
    const n = 480;
    for (let i = 0; i <= n; i++) {
      const a = (i / n) * 2 * Math.PI;
      for (let k = 0; k <= 8; k++) {
        const v = k / 8;
        const fold = 1 + 0.035 * v * (1 + Math.sin(a * 24));
        pos.push(TC[0] + Math.cos(a) * R[0] * fold, -0.005 - v * (0.34 + 0.035 * Math.abs(Math.sin(a * 24))), TC[1] + Math.sin(a) * R[1] * fold);
      }
    }
    for (let i = 0; i < n; i++) for (let k = 0; k < 8; k++) idx.push(i * 9 + k, i * 9 + 9 + k, i * 9 + k + 1, i * 9 + k + 1, i * 9 + 9 + k, i * 9 + 10 + k);
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(pos), 3));
    g.setIndex(idx);
    g.computeVertexNormals();
    root.add(shadowy(new THREE.Mesh(g, cloth)));
    b.add(cyl(THREE, 0.16, 0.3, TABLE, 30), PAL.wood, [TC[0], -TABLE / 2 - 0.025, TC[1]]);
  }

  // ---------------------------------------------------------------- sweets all over the table, where they hide nothing
  const rnd = ((seed) => () => (seed = (seed * 16807) % 2147483647) / 2147483647)(808);
  const spots = [];
  const J = course.jelly.c;
  const mouthAt = monster.at;
  const free = (x, z, r, h) =>
    course.runs.every(({ run: q }) => q.every((p, i) => i % 4 || p.c[1] > h + 0.05 || Math.hypot(p.c[0] - x, p.c[2] - z) > p.w / 2 + r + 0.018)) &&
    Math.hypot(x - mouthAt.x, z - mouthAt.z) > 0.2 + r && Math.hypot(x - cakeAt[0], z - cakeAt[2]) > 0.17 + r && Math.hypot(x - hub[0], z - hub[2]) > 0.07 + r &&
    Math.hypot(x - course.loop.c[0], z + 0.08) > 0.15 + r && crowd.every(({ at: [p, q] }) => Math.hypot(p - x, q - z) > 0.035 + r) &&
    !(Math.abs(x - J[0]) < JELLY.l / 2 + 0.03 + r && Math.abs(z - J[2]) < JELLY.w / 2 + 0.03 + r);
  for (let i = 0, n = 0; i < 3000 && n < 125; i++) {
    const a = rnd() * 2 * Math.PI;
    const k = Math.sqrt(rnd()) * 0.95;
    const x = TC[0] + Math.cos(a) * 1.58 * k;
    const z = TC[1] + Math.sin(a) * 1.9 * k;
    const u = rnd();
    const q = rnd();
    const kind = [0.2, 0.36, 0.5, 0.62, 0.76, 0.9, 1].findIndex((v) => u <= v);
    const [r, h] = [[0.045, 0.1], [0.06, 0.3], [0.035, 0.18], [0.05, 0.2], [0.035, 0.1], [0.035, 0.03], [0.07, 0.04]][kind];
    if (spots.some(([p, c, w]) => Math.hypot(p - x, c - z) < (w + r) * 1.05) || !free(x, z, r, h) || hides?.(x, z, r, h)) continue;
    spots.push([x, z, r]);
    n++;
    const [c1, c2] = [MIX[Math.floor(q * 6)], MIX[Math.floor(q * 36) % 6]];
    if (kind === 0) cupcake(b, [x, 0, z], 1.5 + q * 0.5, c1, c2);
    else if (kind === 1) lollipop(s, [x, -0.01, z], 0.13 + q * 0.08, 0.045 + q * 0.012, c1, PAL.white, q * 1.6 - 0.8);
    else if (kind === 2) cane(b, [x, -0.005, z], 0.1 + q * 0.05, q * 6, [SWEET.red, 0x2fb593, 0x5b9df0][Math.floor(q * 3)]);
    else if (kind === 3) cone(b, [x, 0, z], 1.5, c1, c2);
    else if (kind === 4) for (let j = 0; j < 1 + Math.floor(q * 2.9); j++) macaron(b, [x + Math.sin(j * 3) * 0.004, j * 0.034, z], MIX[(Math.floor(q * 6) + j) % 6], 1.4);
    else if (kind === 5) bonbon(s, [x, 0, z], c1, q * 6, 1.25);
    else donut(b, [x, 0.02, z], null, 0.045, 0.021, c1, 40);
  }
  root.add(b.mesh(flat), s.mesh(plastic));

  // ---------------------------------------------------------------- the room, one table lower; balloons
  const house = new THREE.Group();
  house.position.y = -TABLE;
  house.add(buildRoomView(THREE, { plastic, matte: flat }).group);
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(16, 16), floorMaterial(THREE));
  floor.rotation.x = -Math.PI / 2;
  floor.position.set(1, 0, 1);
  floor.receiveShadow = true;
  house.add(floor);
  root.add(house);
  const balloons = [[-1.5, 1.15, -1.1, 0], [-1.15, 1.5, -1.3, 1], [-1.75, 1.6, -0.8, 2], [2.4, 1.25, -1.2, 3], [2.75, 1.6, -0.9, 4], [2.1, 1.65, -1.4, 0], [0.2, 1.75, -2.0, 5], [0.65, 1.55, -2.1, 2], [-1.6, 1.2, 2.6, 4], [2.5, 1.3, 2.5, 1]].map(([x, y, z, c], i) => {
    const t = new ToyBuilder(THREE);
    t.add(ball(THREE, 0.17, 32), MIX[c], [0, 0, 0], null, [1, 1.18, 1]);
    t.add(cyl(THREE, 0.004, 0.02, 0.03, 12), MIX[c], [0, -0.21, 0]);
    rod(t, [0, -0.22, 0], [0.03, -1.3, 0.02], 0.0022, PAL.white, 6);
    const m = t.mesh(plastic);
    root.add(m);
    return { m, at: [x, y, z], i };
  });

  // ---------------------------------------------------------------- marbles
  const play = createPlayback(THREE);
  const playProp = createPropPlayback(THREE);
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
  const mid = new THREE.Vector3();
  return {
    course,
    update(t, target) {
      U.uTime.value = t;
      scene.background.set(P.background);
      post.uniforms.uSat.value = P.saturation;
      marbles.meshes.forEach((m, i) => i < N && play.at(i, t, m.position, m.quaternion));
      marbles.uGlow.value = P.marbles;
      look.copy(target ?? marbles.meshes[0].position);
      const g = gate.it.pose(t);
      gate.m.position.set(...g.pos);
      gate.m.quaternion.set(...g.quat);
      playProp('wheel', t, wheel.position, wheel.quaternion);
      for (const f of reacting) f(t);
      lights.forEach((m, i) => m.color.set(t > course.open ? 0x55e07a : t > course.open - 0.55 * (3 - i) ? 0xffb52e : 0xb9a7b8));
      mid.set(0, 0, 0);
      marbles.meshes.forEach((m) => mid.add(m.position));
      monster.update(t, mid.multiplyScalar(1 / N));

      for (const p of places) {
        const x = t > p.t ? Math.min(1, (t - p.t) * 6) : 0;
        p.flames.forEach((m, i) => {
          m.visible = x > 0;
          const w = Math.sin(t * 13 + i * 2 + p.t * 9) * 0.1;
          const pop = x * (1 + 0.6 * Math.exp(-(t - p.t) * 5));
          m.scale.set(pop * (1 - w * 0.5), pop * (1 + w), pop * (1 - w * 0.5));
          m.rotation.z = 0.1 * Math.sin(t * 7 + i + p.t);
        });
      }
      for (const { m, i } of crowd) {
        let a = 0;
        SIM.finish.forEach((f, k) => {
          const x = t - (f.t ?? 1e9) + 0.5;
          if (x > 0) a = Math.max(a, (k ? 0.6 : 1) * Math.min(1, x * 3) * Math.exp(-Math.max(0, x - 3) * 0.5));
        });
        const h = Math.abs(Math.sin(t * (6 + (i % 5) * 0.5) + i * 1.3));
        m.position.y = a * 0.022 * h;
        m.scale.set(1.15 * (1 + a * 0.08 * (1 - h)), 1.15 * (1 - a * 0.14 * (1 - h)), 1.15 * (1 + a * 0.08 * (1 - h)));
      }
      for (const { m, at, i } of balloons) {
        m.position.set(at[0] + 0.02 * Math.sin(t * 0.7 + i), at[1] + 0.03 * Math.sin(t * 0.9 + i * 2), at[2]);
        m.rotation.z = 0.05 * Math.sin(t * 0.8 + i);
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
    render: () => post.render(scene, camera, { noInk: [lineMesh, glass, ...(confetti ? [confetti.mesh] : [])], glow: P.glow, line: P.line }),
    dispose() {
      scene.remove(root);
      post.dispose();
    },
  };
}
