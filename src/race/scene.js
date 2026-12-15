// The picture: the course as cartoon toys (toon.js materials, post.js outlines) in a child's room, glass marbles and
// moving props placed from the baked recording. Every zone has its own builder in view/.
import { buildCourse } from './course.js';
import { runVisual, sampleAt, runPoint, basisQuat, tagRange } from './geometry.js';
import { N, SIM, createPlayback, createPropPlayback } from './playback.js';
import { toon, ToyBuilder, PAL, U, rbox } from './toon.js';
import { createPost } from './post.js';
import { createMarbles } from './view/marbles.js';
import { roadMaterial, plankMaterial, meadowMaterial, logMaterial, neonMaterial, floorMaterial, deskMaterial, feltMaterial } from './view/surfaces.js';
import { brickPillar, tree, crayon, house, car, book, cyl } from './view/toys.js';
import { buildRaceView } from './view/race.js';
import { buildForestView } from './view/forest.js';
import { buildSpaceView } from './view/space.js';
import { buildFinishView } from './view/finish.js';
import { buildRoomView } from './view/room.js';

export const LOOK = { background: 0x9fd4e8, sun: 2.35, ambient: 1.5, ambientColor: 0xcabfe6, line: 1, saturation: 1.08, glow: 0, spaceAmbient: 0x8478e0, spaceLight: 1.15, spaceGlow: 0.5 };

// the light of the single zones: [colour, strength] of the sun and of the shade, where the sun stands. `from` = the race
// time at which it begins to change and how long that takes (hidden by the book gate and by the dark of the space zone)
const MOODS = [
  { dir: [-0.5, 1, 0.42] }, // race: clear morning (the values of LOOK)
  { from: [SIM.passes?.out?.[0] ?? 1e9, 2.6], sun: [0xffdf9c, 2.55], shade: [0xb3b2ec, 1.5], dir: [0.1, 1, -0.5] }, // forest: warm low sun
  { from: [SIM.passes?.toHole?.[0] ?? 1e9, 1], sun: [0xfff0d6, 2.5], shade: [0xd3c2ea, 1.55], dir: [0.45, 1, 0.38] }, // finish: the window of the room
];

/** a run drawn with low edges from piece `from` to piece `to`, so that the marbles show (the physics keeps the full walls);
 *  in the forest the zone draws a see-through railing there instead */
function lowWalls(run, [from, to, h = 0.0065], ease = 0.05) {
  const a = tagRange(run, from)[0];
  const b = tagRange(run, to)[1];
  return run.map((q) => {
    const u = Math.max(0, Math.min(1, Math.min(q.s - a, b - q.s) / ease));
    return { ...q, h: q.h + (h - q.h) * u * u * (3 - 2 * u) };
  });
}

export function createMarbleScene(THREE, { scene, renderer, camera, settings, width, height, ss = 1, hides }) {
  const P = { ...LOOK };
  const root = new THREE.Group();
  const group = new THREE.Group(); // the room with the first two zones; the space zone is separate (view/space.js)
  root.add(group);
  scene.add(root);
  const course = buildCourse();
  scene.background = new THREE.Color(P.background);
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFShadowMap;
  const post = createPost(THREE, renderer, width, height, { ss });

  // flat coloured ambient (= the colour of the shadows) and one sun
  const ambient = new THREE.AmbientLight(P.ambientColor, P.ambient);
  const sun = new THREE.DirectionalLight(0xfff3dc, P.sun);
  sun.castShadow = true;
  sun.shadow.mapSize.set(4096, 4096);
  sun.shadow.bias = -0.0002;
  sun.shadow.normalBias = 0.0012;
  sun.shadow.radius = 1.2;
  const sc = sun.shadow.camera;
  sc.left = sc.bottom = -1;
  sc.right = sc.top = 1;
  sc.near = 0.1;
  sc.far = 12;
  // in the dark under the desk: a cool light without shadows
  const moon = new THREE.DirectionalLight(0xc4ccff, 0);
  root.add(ambient, sun, sun.target, moon, moon.target);

  const shadowy = (m) => ((m.castShadow = true), (m.receiveShadow = true), m);
  const geomFrom = ({ positions, trk, face, indices }) => {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    g.setAttribute('trk', new THREE.BufferAttribute(trk, 4));
    g.setAttribute('face', new THREE.BufferAttribute(face, 1));
    g.setIndex(new THREE.BufferAttribute(indices, 1));
    g.computeVertexNormals();
    return g;
  };
  const plastic = toon(THREE, { vertexColors: true, gloss: 0.9 });
  const flat = toon(THREE, { vertexColors: true });

  // channels
  const looks = { road: roadMaterial(THREE), planks: plankMaterial(THREE), meadow: meadowMaterial(THREE), log: logMaterial(THREE), neon: neonMaterial(THREE) };
  for (const r of course.runs) if (!r.ghost) (r.space ? root : group).add(shadowy(new THREE.Mesh(geomFrom(runVisual(r.railing ? lowWalls(r.run, r.railing) : r.run)), looks[r.look])));

  /** solid top (desk, shelf, floor) under a point */
  /** height of the ground under (x, z); y – only grounds below this height (the last straight starts under the desk) */
  const floorAt = (x, z, y = Infinity) => course.grounds.find((g) => g.y < y && x > g.x[0] && x < g.x[1] && z > g.z[0] && z < g.z[1])?.y ?? course.floorY;

  const views = [buildRaceView(THREE, { course, plastic, floorAt }), buildForestView(THREE, { course, plastic, matte: flat, floorAt, hides }), buildFinishView(THREE, { course, plastic, matte: flat }), buildRoomView(THREE, { plastic, matte: flat })];
  views.forEach((v) => group.add(v.group));
  const space = buildSpaceView(THREE, { course, plastic, matte: flat });
  root.add(space.inside, space.shell, space.deep);

  // pillars of bricks under the channels (skipped where they would pierce a lower one or the railway)
  const b = new ToyBuilder(THREE);
  const rail = course.fixed.find((f) => f.look === 'railway');
  const clear = (x, z, yTop, margin = 0.032) =>
    course.runs.every(({ run, space: wide }) => run.every((s, i) => i % 3 || s.c[1] > yTop - 0.02 || s.c[1] < floorAt(x, z) - 0.02 || Math.hypot(s.c[0] - x, s.c[2] - z) > s.w / 2 + margin + (wide ? 0.09 : 0))) &&
    !(Math.abs(x - rail.pos[0]) < 0.06 && z < 2 && floorAt(x, z) > 0.1 && yTop > rail.pos[1] - 0.02);
  const desk = course.grounds[0];
  let k = 0;
  const stands = [];
  for (const { run, pillar } of course.runs) {
    if (!pillar) continue;
    const L = run.at(-1).s;
    const n = Math.max(1, Math.round(L / (pillar === 'trunk' ? 0.22 : 0.36)));
    for (let i = 0; i <= n; i++) {
      const s = sampleAt(run, (L * i) / n);
      if (s.tag === 'bridge' || (s.tag === 'helix' && i < n - 1)) continue;
      const spots = s.w > 0.15 ? [-s.w / 2 + 0.02, s.w / 2 - 0.02] : pillar === 'trunk' ? [-s.w / 2 + 0.006, s.w / 2 - 0.006] : [0];
      for (const x of spots) {
        const p = runPoint(run, s.s, x, -0.007);
        if (floorAt(p[0], p[2]) > p[1]) continue; // under the desk: space
        if (!clear(p[0], p[2], p[1]) || stands.some(([a, c]) => Math.hypot(a - p[0], c - p[2]) < (pillar === 'trunk' ? 0.05 : 0.1))) continue;
        stands.push([p[0], p[2]]);
        const y = floorAt(p[0], p[2], p[1]);
        if (pillar === 'trunk') b.add(cyl(THREE, 0.0068, 0.0085, p[1] - y, 12), k++ % 3 ? 0x8a5a38 : 0xa9744a, [p[0], (p[1] + y) / 2, p[2]]);
        else brickPillar(b, p, y, 0.034, k++);
      }
    }
  }
  for (const x of [-0.4, -0.2, 0.3]) {
    const p = [rail.pos[0], rail.pos[1] - 0.016, rail.pos[2] - x];
    if (course.runs.every(({ run }) => run.every((s) => s.c[1] > p[1] || s.c[1] < desk.y || Math.hypot(s.c[0] - p[0], s.c[2] - p[2]) > s.w / 2 + 0.03))) brickPillar(b, p, floorAt(p[0], p[2]), 0.034, k++);
  }

  // toys left around on the desk
  const rnd = ((seed) => () => (seed = (seed * 16807) % 2147483647) / 2147483647)(77);
  const cols = [PAL.red, PAL.blue, PAL.green, PAL.purple, PAL.orange, PAL.pink, PAL.yellow];
  const free = [];
  for (let i = 0; i < 260 && free.length < 90; i++) {
    const x = desk.x[0] + 0.1 + rnd() * (desk.x[1] - desk.x[0] - 0.2);
    const z = desk.z[0] + 0.1 + rnd() * (desk.z[1] - desk.z[0] - 0.2);
    if (!clear(x, z, 9, 0.07) || free.some(([a, c]) => Math.hypot(a - x, c - z) < 0.14) || hides?.(x, z, 0.06, desk.y + 0.2)) continue;
    free.push([x, z]);
    const t = rnd();
    const y = desk.y;
    const c = cols[i % 7];
    if (t < 0.3) tree(b, [x, y, z], 1.5 + rnd() * 0.9, rnd() > 0.5);
    else if (t < 0.5) house(b, [x, y, z], rnd() * 6, i % 2 ? PAL.cream : c, i % 2 ? c : PAL.red, 1.2 + rnd() * 0.5);
    else if (t < 0.68) car(b, [x, y, z], [0, rnd() * 6, 0], c, 1.5);
    else if (t < 0.8) crayon(b, [x, y, z], rnd() * 6, c, 1);
    else if (t < 0.88) book(b, [x, y, z], rnd() * 6, [0.2, 0.03 + rnd() * 0.02, 0.15], c);
    else b.add(rbox(0.06, 0.06, 0.06, 0.006), c, [x, y + 0.03, z], [0, rnd() * 6, 0]);
  }
  group.add(b.mesh(plastic));

  // finish line: checkered strip
  const fq = sampleAt(course.finish.run, course.finish.s);
  const f = new ToyBuilder(THREE);
  const cells = 6;
  const fquat = basisQuat(fq.f, fq.up, fq.right);
  for (let i = 0; i < cells; i++)
    for (let j = 0; j < 3; j++) {
      const p = runPoint(course.finish.run, course.finish.s + (j - 1) * (fq.w / cells), ((i + 0.5) / cells - 0.5) * fq.w, 0.0004);
      f.add(new THREE.BoxGeometry(fq.w / cells, 0.0004, fq.w / cells), (i + j) % 2 ? 0x22202c : PAL.white, p, fquat);
    }
  const finish = f.mesh(flat);
  finish.castShadow = false;
  group.add(finish);

  // furniture tops and the floor of the room
  for (const g of course.grounds) {
    const w = g.x[1] - g.x[0];
    const d = g.z[1] - g.z[0];
    const under = g.look === 'desk' ? 0.06 : Math.max(0.06, g.base ? 0.06 : g.y - course.grounds.find((q) => q.base).y);
    const mat = g.look === 'desk' ? deskMaterial(THREE, [g.x[0] + 0.12, g.x[1] - 0.12, g.z[0] + 0.12, g.z[1] - 0.12]) : feltMaterial(THREE, [...g.x, ...g.z], g.y, g.base ? 0x6cba55 : 0x86cf5c);
    const m = new THREE.Mesh(rbox(w, under, d, g.look === 'desk' ? 0.02 : 0.012), mat);
    m.position.set((g.x[0] + g.x[1]) / 2, g.y - under / 2, (g.z[0] + g.z[1]) / 2);
    group.add(shadowy(m));
    if (g.look !== 'desk' && !g.base) m.castShadow = false; // the spiral stands right behind the terraces: keep it in the sun
  }
  // the forest stands on a chest of drawers
  const base = course.grounds.find((g) => g.base);
  const chest = new ToyBuilder(THREE);
  const [cw, cd, ch] = [base.x[1] - base.x[0] - 0.03, base.z[1] - base.z[0] - 0.03, base.y - 0.06];
  const cc = [(base.x[0] + base.x[1]) / 2, (base.z[0] + base.z[1]) / 2];
  chest.add(rbox(cw, ch, cd, 0.012), PAL.cream, [cc[0], ch / 2, cc[1]]);
  for (let i = 0; i < 2; i++)
    for (let j = 0; j < 4; j++) {
      const [w, h] = [cw / 2 - 0.03, ch / 2 - 0.03];
      const side = [[0, -1], [0, 1], [1, 0], [-1, 0]][j]; // drawers all round, whatever side the camera sees
      const long = side[0] ? cd / 2 - 0.03 : w;
      for (const u of [-1, 1]) {
        const p = side[0] ? [cc[0] + (side[0] * cw) / 2, 0, cc[1] + (u * cd) / 4] : [cc[0] + (u * cw) / 4, 0, cc[1] + (side[1] * cd) / 2];
        p[1] = ch * (0.25 + 0.5 * i);
        chest.add(rbox(side[0] ? 0.02 : long, h, side[0] ? long : 0.02, 0.006), [PAL.teal, PAL.orange, PAL.blue, PAL.pink][(i * 2 + (u > 0 ? 1 : 0)) % 4], p);
        chest.add(cyl(THREE, 0.02, 0.016, 0.03, 20), PAL.white, [p[0] + side[0] * 0.022, p[1], p[2] + side[1] * 0.022], side[0] ? [0, 0, Math.PI / 2] : [Math.PI / 2, 0, 0]);
      }
    }
  group.add(chest.mesh(flat));

  const floor = new THREE.Mesh(new THREE.PlaneGeometry(16, 16), floorMaterial(THREE));
  floor.rotation.x = -Math.PI / 2;
  floor.position.set(1, course.floorY, 1);
  floor.receiveShadow = true;
  group.add(floor);

  // marbles
  const play = createPlayback(THREE);
  const playProp = createPropPlayback(THREE);
  const marbles = createMarbles(THREE);
  marbles.meshes.slice(0, N).forEach((m) => root.add(m));

  // ⚙
  settings.folder('look', 'Look', P, {
    background: { label: 'background', kolor: true },
    ambientColor: { label: 'shadow colour', kolor: true },
    ambient: { label: 'shadow light', min: 0, max: 4, step: 0.05 },
    sun: { label: 'sun', min: 0, max: 8, step: 0.1 },
    line: { label: 'outline width', min: 0, max: 3, step: 0.05 },
    saturation: { label: 'saturation', min: 0, max: 2, step: 0.02 },
    glow: { label: 'glow', min: 0, max: 2, step: 0.02 },
    spaceAmbient: { label: 'space: shade', kolor: true },
    spaceLight: { label: 'space: light', min: 0, max: 4, step: 0.05 },
    spaceGlow: { label: 'space: glow', min: 0, max: 2, step: 0.02 },
  });

  const look = new THREE.Vector3();
  const noInk = [finish, ...space.noInk];
  const dim = new THREE.Color();
  const mix = { sun: new THREE.Color(), sunK: 0, shade: new THREE.Color(), shadeK: 0, dir: new THREE.Vector3() };
  /** light of the room at race time t */
  const mood = (t) => {
    MOODS.forEach((m, i) => {
      const u = i ? Math.min(1, Math.max(0, (t - m.from[0]) / m.from[1])) : 1;
      const w = u * u * (3 - 2 * u);
      if (!w) return;
      const [sc, sk] = m.sun ?? [0xfff3dc, P.sun];
      const [ac, ak] = m.shade ?? [P.ambientColor, P.ambient];
      mix.sun.lerp(dim.set(sc), w);
      mix.sunK += (sk - mix.sunK) * w;
      mix.shade.lerp(dim.set(ac), w);
      mix.shadeK += (ak - mix.shadeK) * w;
      mix.dir.lerp(dirV.set(...m.dir).normalize(), w);
    });
    mix.dir.normalize();
  };
  const dirV = new THREE.Vector3();
  const MOON_DIR = new THREE.Vector3(0.45, 1, 0.5).normalize();
  let glow = 0;
  return {
    course,
    /** target – the point the camera looks at; inside – 0…1 in the space under the blanket, null = find out from the target */
    update(t, target, inside = null) {
      U.uTime.value = t;
      scene.background.set(P.background);
      post.uniforms.uSat.value = P.saturation;
      marbles.meshes.forEach((m, i) => i < N && play.at(i, t, m.position, m.quaternion));
      look.copy(target ?? marbles.meshes[0].position);
      views.forEach((v) => v.update(t, playProp, look));
      space.update(t, playProp, look, camera.position);
      // on which side of the blanket are we? (below the desk = in space)
      const { dark, room } = space.mode(look, inside);
      group.visible = space.shell.visible = room;
      space.deep.visible = !room;
      mood(t);
      ambient.color.copy(mix.shade).lerp(dim.set(P.spaceAmbient), dark);
      ambient.intensity = mix.shadeK + (1 - mix.shadeK) * dark;
      sun.color.copy(mix.sun);
      sun.intensity = mix.sunK * (1 - dark);
      moon.intensity = P.spaceLight * dark;
      moon.target.position.copy(look);
      moon.position.copy(look).add(MOON_DIR);
      marbles.uGlow.value = dark * 0.55;
      glow = P.glow + (P.spaceGlow - P.glow) * dark;
      // the sun's shadow box follows the point the camera looks at (crisp shadows where it matters), wider in wide shots
      const half = Math.min(4, Math.max(1, camera.position.distanceTo(look) * 0.9));
      if (sc.right !== half) {
        sc.left = sc.bottom = -half;
        sc.right = sc.top = half;
        sc.updateProjectionMatrix();
      }
      sun.target.position.copy(look);
      sun.position.copy(look).addScaledVector(mix.dir, 5);
    },
    render: () => post.render(scene, camera, { noInk, glow, line: P.line }),
    dispose() {
      scene.remove(root);
      post.dispose();
    },
  };
}
