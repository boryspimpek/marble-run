// The picture of the winter course: the same cartoon look as src/race/scene.js (toon.js materials, post.js outlines,
// the same room and finish), the course on snowy tables, candy-cane posts under the runs, the light of the zones from
// a cold morning on the slope to a warm afternoon in the village, a pink dusk over the rink and the room at the finish.
import { runVisual, sampleAt, runPoint, basisQuat, tagRange } from '../geometry.js';
import { N, SIM, createPlayback, createPropPlayback } from '../playback.js';
import { toon, ToyBuilder, PAL, U, rbox } from '../toon.js';
import { createPost } from '../post.js';
import { createMarbles } from '../view/marbles.js';
import { floorMaterial } from '../view/surfaces.js';
import { buildFinishView } from '../view/finish.js';
import { buildRoomView } from '../view/room.js';
import { snowRunMaterial, snowfieldMaterial, iceMaterial, giftMaterial, snowGroundMaterial } from './view/surfaces.js';
import { buildMountainView } from './view/mountain.js';
import { buildVillageView } from './view/village.js';
import { buildRinkView } from './view/rink.js';
import { cane, fir, snowman, present, SNOW } from './view/toys.js';
import { buildWinterCourse } from './course.js';

export const LOOK = { background: 0xbfe3f5, sun: 2.3, ambient: 1.55, ambientColor: 0xb8c4ea, line: 1, saturation: 1.08, glow: 0 };

const at = (tag, k = 0) => SIM.passes?.[tag]?.[k] ?? 1e9;
// the light of the zones: [colour, strength] of the sun and of the shade, where the sun stands; `from` = race time at
// which it begins to change and how long that takes
const MOODS = [
  { sun: [0xf4f8ff, LOOK.sun], shade: [LOOK.ambientColor, LOOK.ambient], dir: [-0.4, 1, 0.5] }, // the slope: a clear cold morning
  { from: [at('bendV'), 2.5], sun: [0xffe2b0, 2.5], shade: [0xc0b6e8, 1.5], dir: [0.3, 1, -0.45] }, // the village: warm afternoon sun
  { from: [at('toRink'), 2], sun: [0xffc6b4, 2.3], shade: [0xaaa4e6, 1.6], dir: [0.6, 0.8, 0.35] }, // the rink: pink dusk
  { from: [at('exit'), 1.5], sun: [0xfff0d6, 2.5], shade: [0xd3c2ea, 1.55], dir: [0.45, 1, 0.38] }, // the finish: the window of the room
];

/** a run drawn with low edges from piece `from` to piece `to`, so that the marbles show (the physics keeps the full walls) */
function lowWalls(run, [from, to, h = 0.0065], ease = 0.05) {
  const a = tagRange(run, from)[0];
  const b = tagRange(run, to)[1];
  return run.map((q) => {
    const u = Math.max(0, Math.min(1, Math.min(q.s - a, b - q.s) / ease));
    return { ...q, h: q.h + (h - q.h) * u * u * (3 - 2 * u) };
  });
}

export function createWinterScene(THREE, { scene, renderer, camera, settings, width, height, ss = 1, hides }) {
  const P = { ...LOOK };
  const root = new THREE.Group();
  scene.add(root);
  const course = buildWinterCourse();
  scene.background = new THREE.Color(P.background);
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFShadowMap;
  const post = createPost(THREE, renderer, width, height, { ss });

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
  root.add(ambient, sun, sun.target);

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
  const looks = { snowRun: snowRunMaterial(THREE), snowfield: snowfieldMaterial(THREE), ice: iceMaterial(THREE), gift: giftMaterial(THREE) };
  for (const r of course.runs) if (!r.ghost) root.add(shadowy(new THREE.Mesh(geomFrom(runVisual(r.railing ? lowWalls(r.run, r.railing) : r.run)), looks[r.look])));

  /** height of the ground under (x, z); y – only grounds below this height */
  const floorAt = (x, z, y = Infinity) => course.grounds.find((g) => g.y < y && x > g.x[0] && x < g.x[1] && z > g.z[0] && z < g.z[1])?.y ?? course.floorY;

  const views = [
    buildMountainView(THREE, { course, plastic, floorAt }),
    buildVillageView(THREE, { course, plastic, matte: flat, floorAt }),
    buildRinkView(THREE, { course, plastic, floorAt }),
    buildFinishView(THREE, { course, plastic, matte: flat }),
    buildRoomView(THREE, { plastic, matte: flat }),
  ];
  views.forEach((v) => root.add(v.group));

  // ---- candy-cane posts under the channels (skipped where they would pierce a lower one)
  const b = new ToyBuilder(THREE);
  const clear = (x, z, yTop, margin = 0.03) =>
    course.runs.every(({ run, ghost }) => ghost || run.every((s, i) => i % 3 || s.c[1] > yTop - 0.02 || s.c[1] < floorAt(x, z, yTop) - 0.02 || Math.hypot(s.c[0] - x, s.c[2] - z) > s.w / 2 + margin)) &&
    Math.hypot(x - course.zones.rink.F.center[0], z - course.zones.rink.F.center[2]) > course.zones.rink.F.R + 0.03;
  let k = 0;
  const stands = [];
  for (const { run, pillar } of course.runs) {
    if (!pillar) continue;
    const L = run.at(-1).s;
    const n = Math.max(1, Math.round(L / 0.26));
    for (let i = 0; i <= n; i++) {
      const s = sampleAt(run, (L * i) / n);
      if (s.tag === 'inrun' || s.tag === 'kicker' || s.tag === 'catch' || (s.tag === 'tree' && i < n - 1)) continue;
      const spots = s.w > 0.15 ? [-s.w / 2 + 0.02, s.w / 2 - 0.02] : [-s.w / 2 + 0.004, s.w / 2 - 0.004];
      for (const x of spots) {
        const p = runPoint(run, s.s, x, -0.007);
        const y = floorAt(p[0], p[2], p[1] - 0.01);
        if (p[1] - y < 0.012) continue;
        if (!clear(p[0], p[2], p[1]) || stands.some(([a, c]) => Math.hypot(a - p[0], c - p[2]) < 0.05)) continue;
        stands.push([p[0], p[2]]);
        cane(b, p, y, 0.0068, k++);
      }
    }
  }

  // ---- toys on the snowy tables, wherever they neither touch the track nor stand in the camera's way
  const rnd = ((seed) => () => (seed = (seed * 16807) % 2147483647) / 2147483647)(77);
  const free = [];
  const cols = [PAL.red, PAL.blue, PAL.green, PAL.purple, PAL.orange, PAL.pink, PAL.yellow];
  for (const g of course.grounds)
    for (let i = 0, n = 0; i < 500 && n < 26; i++) {
      const x = g.x[0] + 0.05 + rnd() * (g.x[1] - g.x[0] - 0.1);
      const z = g.z[0] + 0.05 + rnd() * (g.z[1] - g.z[0] - 0.1);
      if (floorAt(x, z) !== g.y || !clear(x, z, 9, 0.06) || free.some(([a, c]) => Math.hypot(a - x, c - z) < 0.11) || hides?.(x, z, 0.05, g.y + 0.15)) continue;
      const tr = course.zones.village.tree.centre;
      if (Math.hypot(x - tr[0], z - tr[2]) < 0.33) continue;
      free.push([x, z]);
      n++;
      const t = rnd();
      if (t < 0.55) fir(b, [x, g.y, z], 1.2 + rnd() * 1.6);
      else if (t < 0.7) snowman(b, [x, g.y, z], 0.014 + rnd() * 0.008, i, [0, rnd() * 6, 0]);
      else if (t < 0.85) present(b, [x, g.y, z], rnd() * 6, [0.04 + rnd() * 0.03, 0.03 + rnd() * 0.03, 0.04 + rnd() * 0.02], cols[i % 7], PAL.white);
      else b.add(rbox(0.05, 0.03, 0.04, 0.01), SNOW, [x, g.y + 0.012, z], [0, rnd() * 6, 0]);
    }
  root.add(b.mesh(plastic));

  // ---- finish line: checkered strip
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
  root.add(finish);

  // ---- the snowy tables: a white cloth over them down to the floor, like snow drifts
  for (const g of course.grounds) {
    const w = g.x[1] - g.x[0];
    const d = g.z[1] - g.z[0];
    const m = new THREE.Mesh(rbox(w, g.y, d, 0.03), snowGroundMaterial(THREE, g.y));
    m.position.set((g.x[0] + g.x[1]) / 2, g.y / 2, (g.z[0] + g.z[1]) / 2);
    root.add(shadowy(m));
  }
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(16, 16), floorMaterial(THREE));
  floor.rotation.x = -Math.PI / 2;
  floor.position.set(1, course.floorY, 1);
  floor.receiveShadow = true;
  root.add(floor);

  // ---- marbles
  const play = createPlayback(THREE);
  const playProp = createPropPlayback(THREE);
  const marbles = createMarbles(THREE);
  marbles.meshes.slice(0, N).forEach((m) => root.add(m));

  settings.folder('look', 'Look', P, {
    background: { label: 'background', kolor: true },
    line: { label: 'outline width', min: 0, max: 3, step: 0.05 },
    saturation: { label: 'saturation', min: 0, max: 2, step: 0.02 },
    glow: { label: 'glow', min: 0, max: 2, step: 0.02 },
  });

  const look = new THREE.Vector3();
  const dim = new THREE.Color();
  const dirV = new THREE.Vector3();
  const mix = { sun: new THREE.Color(), sunK: 0, shade: new THREE.Color(), shadeK: 0, dir: new THREE.Vector3() };
  const mood = (t) => {
    MOODS.forEach((m, i) => {
      const u = i ? Math.min(1, Math.max(0, (t - m.from[0]) / m.from[1])) : 1;
      const w = u * u * (3 - 2 * u);
      if (!w) return;
      mix.sun.lerp(dim.set(m.sun[0]), w);
      mix.sunK += (m.sun[1] - mix.sunK) * w;
      mix.shade.lerp(dim.set(m.shade[0]), w);
      mix.shadeK += (m.shade[1] - mix.shadeK) * w;
      mix.dir.lerp(dirV.set(...m.dir).normalize(), w);
    });
    mix.dir.normalize();
  };
  return {
    course,
    update(t, target) {
      U.uTime.value = t;
      scene.background.set(P.background);
      post.uniforms.uSat.value = P.saturation;
      marbles.meshes.forEach((m, i) => i < N && play.at(i, t, m.position, m.quaternion));
      look.copy(target ?? marbles.meshes[0].position);
      views.forEach((v) => v.update(t, playProp, look));
      mood(t);
      ambient.color.copy(mix.shade);
      ambient.intensity = mix.shadeK;
      sun.color.copy(mix.sun);
      sun.intensity = mix.sunK;
      marbles.uGlow.value = 0;
      const half = Math.min(4, Math.max(1, camera.position.distanceTo(look) * 0.9));
      if (sc.right !== half) {
        sc.left = sc.bottom = -half;
        sc.right = sc.top = half;
        sc.updateProjectionMatrix();
      }
      sun.target.position.copy(look);
      sun.position.copy(look).addScaledVector(mix.dir, 5);
    },
    render: () => post.render(scene, camera, { noInk: [finish], glow: P.glow, line: P.line }),
    dispose() {
      scene.remove(root);
      post.dispose();
    },
  };
}
