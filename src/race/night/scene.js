// The picture of the film "night": a forest of felt and wood on the floor of the child's room, lit by the moon in the window,
// lanterns, glowing mushrooms, fireflies and a camp fire. Same cartoon look, marbles and post-processing as scene.js.
import { buildCourse } from '../course.js';
import { runVisual, sampleAt, runPoint, basisQuat, tagRange } from '../geometry.js';
import { N, FRAMES, FPS, SIM, createPlayback, createPropPlayback, framePos } from '../playback.js';
import { MARBLES } from '../lineup.js';
import { toon, ToyBuilder, PAL, U, rbox } from '../toon.js';
import { createPost } from '../post.js';
import { createMarbles } from '../view/marbles.js';
import { plankMaterial, logMaterial, floorMaterial, waterMaterial } from '../view/surfaces.js';
import { cyl, ball, pine, mushroom } from '../view/toys.js';
import { buildRoomView } from '../view/room.js';
import { LEAF, CAROUSEL, DRAW, TREE } from './course.js';
import { animal, lantern, tent, rod, treeShell, ROPE, BARK, BARK2, WOODS } from './toys.js';

export const LOOK = { background: 0x0b1030, moon: 0.75, moonColor: 0x9db4ff, shade: 0x5663c0, shadeK: 0.95, lamps: 2.1, glow: 0.45, line: 1, saturation: 1.1, marbles: 0.4 };
const MOON_DIR = [-0.62, 1, 0.5]; // from the window
const WARM = 0xffb860;

export function createMarbleScene(THREE, { scene, renderer, camera, settings, width, height, ss = 1, hides }) {
  const P = { ...LOOK };
  const root = new THREE.Group();
  scene.add(root);
  scene.background = new THREE.Color(P.background);
  const course = buildCourse();
  const passes = SIM.passes;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFShadowMap;
  const post = createPost(THREE, renderer, width, height, { ss });
  const V = (p) => new THREE.Vector3(...p);

  // ---------------------------------------------------------------- light
  const ambient = new THREE.AmbientLight(P.shade, P.shadeK);
  const moon = new THREE.DirectionalLight(P.moonColor, P.moon);
  moon.castShadow = true;
  moon.shadow.mapSize.set(4096, 4096);
  moon.shadow.bias = -0.0002;
  moon.shadow.normalBias = 0.0012;
  moon.shadow.radius = 1.2;
  const sc = moon.shadow.camera;
  sc.near = 0.1;
  sc.far = 12;
  root.add(ambient, moon, moon.target);
  const lamps = [];
  /** a small warm light; k(t) – brightness over time */
  const lamp = (pos, power, reach, color = WARM, k = (t) => 1 + 0.04 * Math.sin(t * 9 + pos[0] * 50)) => {
    const l = new THREE.PointLight(color, 0, reach, 1.6);
    l.position.set(...pos);
    root.add(l);
    lamps.push({ l, power, k });
  };

  // ---------------------------------------------------------------- materials, channels
  const plastic = toon(THREE, { vertexColors: true, gloss: 0.7 });
  const flat = toon(THREE, { vertexColors: true });
  const lit = toon(THREE, { key: 'lit', vertexColors: true, side: THREE.DoubleSide, glow: 'totalEmissiveRadiance += diffuseColor.rgb * 1.15;' }); // things that shine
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
  const looks = { planks: plankMaterial(THREE), log: logMaterial(THREE), root: logMaterial(THREE, 0x8fc65a, 0x6fae49, 0x9d6a42) };
  for (const r of course.runs) {
    if (r.ghost) continue;
    // the roots in the tree: drawn with a low front edge, so the marbles show (the physics keeps it)
    root.add(shadowy(new THREE.Mesh(geomFrom(runVisual(r.look === 'root' ? r.run.map((q) => ({ ...q, h: 0.011 })) : r.run.map((q) => (q.tag === `root${TREE.shelves}` ? { ...q, h: 0.011 } : q)))), looks[r.look])));
  }

  const b = new ToyBuilder(THREE); // felt and wood
  const s = new ToyBuilder(THREE); // shiny things
  const g = new ToyBuilder(THREE); // shining things
  const tree = course.tree;
  const stream = course.stream;

  // ---------------------------------------------------------------- hills: slabs of felt, one on another
  const hills = [];
  const slab = (x, z, a, c, y0, y1, color, turn = 0) => hills.push({ x, z, a, c, y0, y1, color, turn });
  const GREENS = [0x4f9d58, 0x5aad5c, 0x66bb5e, 0x74c763, 0x82d069, 0x8fd872];
  for (let i = 0; i < 6; i++) slab(1.02 + i * 0.012, 0.14 + i * 0.006, 0.86 - i * 0.055, 0.64 - i * 0.04, i * 0.055, (i + 1) * 0.055, GREENS[i]);
  slab(0.02, -0.08, 0.36, 0.26, 0, 0.055, GREENS[1]);
  slab(0.0, -0.09, 0.28, 0.2, 0.055, 0.11, GREENS[2]);
  slab(-0.95, 0.1, 0.4, 0.34, 0, 0.055, GREENS[0]);
  slab(-0.97, 0.06, 0.28, 0.24, 0.055, 0.11, GREENS[2]);
  slab(1.35, 1.2, 0.42, 0.3, 0, 0.045, GREENS[0]);
  slab(1.4, 1.17, 0.28, 0.2, 0.045, 0.09, GREENS[2]);
  const inSlab = (h, x, z) => ((x - h.x) / h.a) ** 2 + ((z - h.z) / h.c) ** 2 < 1;
  const groundAt = (x, z) => hills.reduce((m, h) => (inSlab(h, x, z) ? Math.max(m, h.y1) : m), 0.012);
  const felt = toon(THREE, {
    key: 'nightfelt',
    vertexColors: true,
    vPars: 'varying vec3 vW; varying float vUp;',
    vMain: 'vW = ( modelMatrix * vec4( transformed, 1.0 ) ).xyz; vUp = normal.y;',
    fPars: 'varying vec3 vW; varying float vUp;',
    paint: /* glsl */ `
    {
      vec2 p = vW.xz;
      vec3 c = diffuseColor.rgb * mix( vec3( 1.0 ), vec3( 0.80, 0.90, 0.84 ), aa( 0.52, noise2( p * 11.0 ) ) );
      vec2 gr = p * 46.0; vec2 gi = floor( gr ); vec2 gf = fract( gr ) - 0.5; float h = hash2( gi );
      if ( h > 0.93 ) c = mix( c, h > 0.965 ? vec3( 0.98, 0.95, 0.85 ) : vec3( 1.0, 0.75, 0.4 ), 1.0 - smoothstep( 0.17, 0.23, length( gf ) ) ); // little flowers
      if ( vUp < 0.5 ) c = mix( vec3( 0.50, 0.31, 0.20 ), vec3( 0.62, 0.40, 0.25 ), aa( 0.5, noise2( vec2( ( p.x + p.y ) * 30.0, vW.y * 130.0 ) ) ) );
      diffuseColor.rgb = c;
    }`,
  });
  const f = new ToyBuilder(THREE);
  for (const h of hills) f.add(new THREE.CylinderGeometry(1, 1, h.y1 - h.y0, 96), h.color, [h.x, (h.y0 + h.y1) / 2, h.z], null, [h.a, 1, h.c]);
  f.add(new THREE.CylinderGeometry(1, 1, 0.012, 128), 0x3f8a55, [0.42, 0.006, 0.68], null, [1.78, 1, 1.42]); // the rug the forest stands on
  root.add(f.mesh(felt));
  for (let i = 0; i < 180; i++) {
    const a = (i / 180) * 2 * Math.PI; // fringe of the rug
    b.add(rbox(0.05, 0.006, 0.016, 0.002), i % 2 ? 0x68b56a : 0x4b9a5c, [0.42 + Math.cos(a) * 1.795, 0.004, 0.68 + Math.sin(a) * 1.435], [0, -a, 0]);
  }

  // ---------------------------------------------------------------- the stream: over the hill, down its steps, into a pond
  const water = waterMaterial(THREE);
  const path = (z) => [stream.x + 0.012 * Math.sin(z * 14) * Math.min(1, Math.abs(z - stream.z) * 6) + Math.max(0, z - 0.72) * 0.35, stream.w * 0.42];
  {
    const pos = [];
    const idx = [];
    let k = 0;
    const row = (z, y) => {
      const [x, w] = path(z);
      pos.push(x - w, y, z, x + w, y, z);
      if (k++) idx.push(2 * k - 4, 2 * k - 2, 2 * k - 3, 2 * k - 3, 2 * k - 2, 2 * k - 1);
    };
    let last = null;
    for (let z = 0.2; z <= 1.02; z += 0.01) {
      const [x, w] = path(z);
      const y = Math.max(groundAt(x - w, z), groundAt(x + w, z), groundAt(x, z)) + 0.004;
      if (last != null && y < last - 0.01) row(z, last), row(z + 0.004, y);
      else row(z, y);
      last = y;
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(new Float32Array(pos), 3));
    geo.setIndex(idx);
    const m = new THREE.Mesh(geo.toNonIndexed(), water);
    m.geometry.computeVertexNormals();
    m.receiveShadow = true;
    root.add(m);
    const pond = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.2, 0.006, 64), water);
    pond.position.set(path(1.06)[0] + 0.05, 0.0145, 1.12);
    pond.scale.z = 0.75;
    pond.receiveShadow = true;
    root.add(pond);
    for (let i = 0; i < 26; i++) {
      const a = (i / 26) * 2 * Math.PI;
      if (Math.sin(a) < -0.78) continue;
      b.add(ball(THREE, 0.017, 12), [PAL.grey, 0xb9bfce, 0x8089a0][i % 3], [pond.position.x + Math.cos(a) * 0.205, 0.016, 1.12 + Math.sin(a) * 0.157], [0, i, 0], [1 + (i % 3) * 0.25, 0.65, 0.9]);
    }
    for (let i = 0; i < 24; i++) {
      const z = 0.2 + (i >> 1) * 0.066;
      const [x, w] = path(z);
      const e = i % 2 ? 1 : -1;
      b.add(ball(THREE, 0.014, 12), [PAL.grey, 0xb9bfce, 0x8089a0][i % 3], [x + e * (w + 0.004), groundAt(x + e * w, z) + 0.004, z], [0, i, 0], [1.2, 0.7, 0.9 + (i % 3) * 0.2]);
    }
    // a frog on a lily pad
    b.add(cyl(THREE, 0.03, 0.03, 0.003, 28), 0x4fae55, [pond.position.x + 0.07, 0.019, 1.14]);
    animal(b, 'frog', [pond.position.x + 0.07, 0.02, 1.14], -2.2, 0.8);
  }

  // ---------------------------------------------------------------- posts under the channels
  const under = (x, z, y, m) => course.runs.every(({ run }) => run.every((q, i) => i % 3 || q.c[1] > y - 0.015 || Math.hypot(q.c[0] - x, q.c[2] - z) > q.w / 2 + m));
  for (const { id, run } of course.runs) {
    if (!['A', 'B', 'E'].includes(id)) continue;
    const L = run.at(-1).s;
    const n = Math.max(2, Math.round(L / 0.19));
    for (let i = 0; i <= n; i++) {
      const q = sampleAt(run, (L * i) / n);
      if (Math.hypot(q.c[0] - tree.x, q.c[2] - tree.z) < TREE.r + 0.07 || (id === 'A' && q.s < 0.2)) continue;
      for (const e of [-1, 1]) {
        const p = runPoint(run, q.s, e * (q.w / 2 - 0.004), -0.006);
        const y = groundAt(p[0], p[2]);
        if (p[1] - y < 0.004 || !under(p[0], p[2], p[1], 0.012)) continue;
        b.add(cyl(THREE, 0.0058, 0.0072, p[1] - y + 0.01, 12), (i + e) % 3 ? BARK : 0xa9744a, [p[0], (p[1] + y - 0.01) / 2, p[2]]);
      }
    }
  }

  // ---------------------------------------------------------------- start: a tree house on a stump, three lanterns count down
  const A = course.runs[0].run;
  {
    const q = sampleAt(A, 0.1);
    const y0 = groundAt(q.c[0], q.c[2]);
    const r = 0.105;
    const top = q.c[1] - 0.012;
    b.add(cyl(THREE, r, r * 1.06, top - y0, 40), BARK2, [q.c[0] - 0.02, (top + y0) / 2, q.c[2]]);
    b.add(cyl(THREE, r * 1.1, r * 1.1, 0.008, 40), WOODS[0], [q.c[0] - 0.02, top - 0.001, q.c[2]]);
    for (let i = 0; i < 16; i++) {
      const a = (i / 16) * 2 * Math.PI;
      b.add(cyl(THREE, 0.006, 0.0075, top - y0, 8), i % 3 ? BARK : 0x7b4f31, [q.c[0] - 0.02 + Math.cos(a) * r * 1.01, (top + y0) / 2, q.c[2] + Math.sin(a) * r * 1.01]);
    }
    for (const [a, yy] of [[0.5, 0.3], [1.5, 0.22], [1.0, 0.13]]) {
      const p = [q.c[0] - 0.02 + Math.cos(a) * (r + 0.004), y0 + yy, q.c[2] + Math.sin(a) * (r + 0.004)];
      b.add(cyl(THREE, 0.021, 0.021, 0.008, 24), BARK, p, [0, -a, Math.PI / 2, 'XYZ'].slice(0, 3));
      g.add(cyl(THREE, 0.016, 0.016, 0.0095, 24), 0xffc24a, p, [0, -a, Math.PI / 2]);
    }
    // the hut behind the marbles
    b.at([-0.062, A[0].c[1] - 0.008, 0], null, 1, () => {
      b.add(rbox(0.1, 0.08, 0.15, 0.006), WOODS[1], [0, 0.04, 0]);
      for (let i = 0; i < 5; i++) b.add(rbox(0.102, 0.0025, 0.152, 0.001), BARK, [0, 0.015 * (i + 1), 0]);
      for (const e of [-1, 1]) b.add(rbox(0.13, 0.008, 0.118, 0.003), PAL.red, [0, 0.107, e * 0.046], [e * 0.62, 0, 0]);
      b.add(rbox(0.004, 0.044, 0.06, 0.002), 0x3c2a3e, [0.05, 0.042, 0]);
    });
    for (const z of [-0.055, 0.055]) g.add(rbox(0.004, 0.02, 0.02, 0.003), 0xffc24a, [-0.0115, A[0].c[1] + 0.045, z]);
    animal(b, 'hedgehog', [-0.02, A[0].c[1] + 0.12, 0], 0, 1.05);
    lamp([0.1, A[0].c[1] + 0.13, 0.06], 0.1, 0.7);
  }
  const gate = (() => {
    const it = course.movers.find((m) => m.id === 'gate');
    const t = new ToyBuilder(THREE);
    t.add(rbox(...it.size, 0.0015), PAL.red, [0, 0, 0]);
    for (let i = 0; i < 4; i++) t.add(rbox(it.size[0] * 1.04, it.size[1] * 1.04, it.size[2] / 9, 0.001), PAL.white, [0, 0, (i - 1.5) * (it.size[2] / 4.5)]);
    const m = t.mesh(plastic);
    root.add(m);
    return { m, it };
  })();
  const bulbs = [];
  {
    const at = runPoint(A, 0.25, 0, 0);
    const w = 0.112;
    for (const e of [-1, 1]) rod(b, [at[0], at[1] - 0.02, at[2] + e * w], [at[0], at[1] + 0.12, at[2] + e * (w - 0.006)], 0.005, BARK);
    rod(b, [at[0], at[1] + 0.117, at[2] - w - 0.008], [at[0], at[1] + 0.117, at[2] + w + 0.008], 0.0055, BARK, 12);
    for (const e of [-1, 1]) mushroom(s, [at[0], at[1] + 0.122, at[2] + e * w], 0.013, e > 0 ? 0 : 1);
    for (let i = 0; i < 3; i++) {
      const p = [at[0], at[1] + 0.107, at[2] + (i - 1) * 0.055];
      const t = new ToyBuilder(THREE);
      t.add(ball(THREE, 0.0115, 22), 0xffffff, [0, 0, 0], null, [1, 1.15, 1]);
      b.add(cyl(THREE, 0.005, 0.0075, 0.006, 14), PAL.dark, [p[0], p[1] + 0.012, p[2]]);
      const mat = toon(THREE, { key: 'bulb', glow: 'totalEmissiveRadiance += diffuseColor.rgb * 1.1;' });
      const m = t.mesh(mat);
      m.position.set(...p);
      root.add(m);
      bulbs.push(mat);
    }
  }

  // ---------------------------------------------------------------- strings of lights on poles along the alley and the bend
  const COLORS = [0xffc65a, 0xff7a6b, 0x7be0a0, 0x7ac6ff, 0xffa0d0];
  let nBulb = 0;
  const garland = (p, q, sag, n, colored = true) => {
    const at = (u) => [p[0] + (q[0] - p[0]) * u, p[1] + (q[1] - p[1]) * u - 4 * sag * u * (1 - u), p[2] + (q[2] - p[2]) * u];
    for (let i = 0; i < 14; i++) rod(b, at(i / 14), at((i + 1) / 14), 0.0009, 0x2e2b40, 6);
    for (let i = 0; i < n; i++) {
      const c = at((i + 0.5) / n);
      g.add(ball(THREE, 0.0056, 12), colored ? COLORS[nBulb++ % 5] : 0xffc65a, [c[0], c[1] - 0.007, c[2]], null, [1, 1.3, 1]);
    }
  };
  const [l0, l1] = tagRange(A, 'leaves');
  const [b0, b1] = tagRange(A, 'bend');
  {
    const poles = [];
    const pole = (sAt, side, h = 0.15) => {
      const q = sampleAt(A, sAt);
      const p = runPoint(A, sAt, side * (q.w / 2 + 0.022), 0);
      const y = groundAt(p[0], p[2]);
      rod(b, [p[0], y - 0.005, p[2]], [p[0], p[1] + h, p[2]], 0.0042, BARK);
      b.add(ball(THREE, 0.0062, 12), ROPE, [p[0], p[1] + h, p[2]]);
      poles.push([p[0], p[1] + h, p[2]]);
      return poles.at(-1);
    };
    // behind the track only: the camera stands in front
    const back = [l0 - 0.06, l0 + 0.3, l0 + 0.66, l1 + 0.02, b0 + (b1 - b0) * 0.3, b0 + (b1 - b0) * 0.55, b0 + (b1 - b0) * 0.8].map((x) => pole(x, -1));
    for (let i = 1; i < back.length; i++) garland(back[i - 1], back[i], 0.035, 8);
    for (const [i, k] of [[1, 0.075], [3, 0.09], [5, 0.085]]) lamp([back[i][0], back[i][1] - 0.01, back[i][2] + 0.05], k, 0.75);
  }

  // ---------------------------------------------------------------- leaves
  const leafShape = new THREE.SphereGeometry(1, 28, 16);
  const leafMeshes = course.props.filter((p) => p.look === 'leaf').map((p, i) => {
    const t = new ToyBuilder(THREE);
    const [c, d] = [[0xffa53a, 0xd86f1f], [0x8fd45c, 0x4b9c45], [0xf26a4a, 0xb23c34]][i % 3];
    t.add(leafShape, c, [LEAF.l * 0.53, 0, 0], null, [LEAF.l * 0.5, LEAF.h * 0.62, 0.0021]);
    t.add(cyl(THREE, 0.0011, 0.0019, LEAF.l * 0.96, 8), d, [LEAF.l * 0.48, 0, 0], [0, 0, -Math.PI / 2]);
    for (let k = 0; k < 4; k++) for (const e of [-1, 1]) for (const z of [-1, 1]) rod(t, [LEAF.l * (0.2 + k * 0.17), 0, z * 0.0019], [LEAF.l * (0.31 + k * 0.17), e * LEAF.h * (k > 2 ? 0.28 : 0.42), z * 0.0013], 0.0007, d, 6);
    t.add(cyl(THREE, 0.0036, 0.0036, LEAF.h * 1.25, 14), BARK, [0, 0, 0]);
    const m = t.mesh(flat);
    root.add(m);
    return { id: p.id, m };
  });

  // ---------------------------------------------------------------- merry-go-round on the stump
  const ride = (() => {
    const it = course.movers.find((m) => m.id === 'carousel');
    const t = new ToyBuilder(THREE);
    const { r, h } = CAROUSEL;
    t.add(cyl(THREE, r, r, h, 48), BARK2, [0, h / 2, 0]);
    for (let i = 0; i < 18; i++) t.add(cyl(THREE, 0.0035, 0.0035, h * 0.98, 6), i % 2 ? BARK : 0x7b4f31, [Math.cos((i / 18) * 6.2832) * (r - 0.0022), h / 2, Math.sin((i / 18) * 6.2832) * (r - 0.0022)]);
    for (const [k, [u, c]] of [[0.96, 0xf3cf95], [0.74, 0xdfae6e], [0.66, 0xf3cf95], [0.4, 0xdfae6e], [0.32, 0xf3cf95]].entries()) t.add(cyl(THREE, r * u, r * u, 0.002, 40), c, [0, h + k * 0.0004, 0]);
    t.add(cyl(THREE, 0.0055, 0.0085, 0.085, 18), PAL.cream, [0, h + 0.042, 0]);
    t.add(new THREE.SphereGeometry(0.047, 40, 14, 0, Math.PI * 2, 0, Math.PI * 0.5), PAL.red, [0, h + 0.079, 0], null, [1, 0.72, 1]);
    t.add(cyl(THREE, 0.0465, 0.041, 0.004, 40), PAL.cream, [0, h + 0.0775, 0]);
    for (let i = 0; i < 9; i++) {
      const a = (i / 9) * 6.2832;
      const e = i % 2 ? 0.62 : 1.12;
      t.add(ball(THREE, i % 2 ? 0.0075 : 0.0055, 14), PAL.white, [Math.cos(a) * Math.sin(e) * 0.0455, h + 0.079 + Math.cos(e) * 0.0328, Math.sin(a) * Math.sin(e) * 0.0455], null, [1, 0.8, 1]);
    }
    ['fox', 'bunny', 'bear', 'badger'].forEach((k, i) => {
      const a = (i / 4) * 6.2832 + 0.4;
      animal(t, k, [Math.cos(a) * 0.031, h + 0.001, Math.sin(a) * 0.031], -a, 0.78);
    });
    const l = new ToyBuilder(THREE);
    for (let i = 0; i < 12; i++) l.add(ball(THREE, 0.0035, 10), COLORS[i % 5], [Math.cos((i / 12) * 6.2832) * 0.0465, h + 0.0735, Math.sin((i / 12) * 6.2832) * 0.0465]);
    const m = t.mesh(plastic);
    m.add(l.mesh(lit, { shadow: false }));
    root.add(m);
    lamp([it.pos[0], it.pos[1] + 0.17, it.pos[2] + 0.09], 0.085, 0.6);
    return { m, it };
  })();

  // ---------------------------------------------------------------- drawbridge: posts with lanterns, ropes that follow the board
  const draw = (() => {
    const it = course.movers.find((m) => m.id === 'draw');
    const t = new ToyBuilder(THREE);
    const n = 8;
    for (let i = 0; i < n; i++) t.add(rbox((DRAW.l / n) * 0.94, DRAW.d, DRAW.w, 0.0012), WOODS[(i * 3) % 4], [((i + 0.5) * DRAW.l) / n, -DRAW.d / 2, 0]);
    for (const e of [-1, 1]) {
      t.add(rbox(DRAW.l, 0.004, 0.004, 0.0015), BARK, [DRAW.l / 2, DRAW.rail, e * (DRAW.w / 2 - 0.001)]);
      for (let i = 0; i < 5; i++) t.add(cyl(THREE, 0.0018, 0.0018, DRAW.rail, 8), BARK, [0.01 + (i * (DRAW.l - 0.02)) / 4, DRAW.rail / 2, e * (DRAW.w / 2 - 0.001)]);
    }
    const m = t.mesh(flat);
    root.add(m);
    const near = course.bridge.near;
    const tops = [-1, 1].map((e) => {
      const p = [near[0] + 0.012, near[1], near[2] + e * (DRAW.w / 2 + 0.016)];
      const y = groundAt(p[0], p[2]);
      const top = near[1] + 0.135;
      b.add(cyl(THREE, 0.0075, 0.009, top - y, 14), BARK, [p[0], (top + y) / 2, p[2]]);
      b.add(cyl(THREE, 0.001, 0.014, 0.02, 14), PAL.red, [p[0], top + 0.009, p[2]]);
      for (const k of [0.03, 0.036]) b.add(new THREE.TorusGeometry(0.0088, 0.002, 8, 18), ROPE, [p[0], near[1] + k, p[2]], [Math.PI / 2, 0, 0]);
      rod(b, [p[0], top - 0.03, p[2]], [p[0], top - 0.03, p[2] + e * 0.03], 0.003, BARK);
      lantern(b, g, [p[0], top - 0.032, p[2] + e * 0.026], 1.25);
      return [p[0], top - 0.012, p[2]];
    });
    lamp([near[0] - 0.02, near[1] + 0.12, near[2] + 0.1], 0.085, 0.6);
    const ropeGeo = new THREE.CylinderGeometry(0.0017, 0.0017, 1, 8);
    const ropes = tops.map((p, i) => {
      const r = new THREE.Mesh(ropeGeo, toon(THREE, { color: ROPE }));
      r.castShadow = true;
      root.add(r);
      return { r, p: V(p), z: (i ? 1 : -1) * (DRAW.w / 2 - 0.002) };
    });
    return { m, it, ropes };
  })();

  // ---------------------------------------------------------------- the great tree
  const eyes = [];
  const crownTop = 0.62;
  {
    const front = 0;
    const side = (tree.side * Math.PI) / 2;
    const mid = (tree.yIn + tree.yOut) / 2 + 0.018;
    const shell = treeShell(THREE, {
      R: TREE.r, wall: TREE.wall, top: crownTop,
      holes: [
        { a: front, da: 1.08, y: mid, dy: (tree.yIn - tree.yOut) / 2 + 0.062, n: 2.6 },
        { a: side, da: 0.33, y: tree.yOut + 0.02, dy: 0.05, n: 2.2 },
        { a: side, da: 0.33, y: tree.yIn + 0.022, dy: 0.05, n: 2.2 },
      ],
    });
    const bark = toon(THREE, {
      key: 'bark',
      vPars: 'varying vec3 vO;',
      vMain: 'vO = position;',
      fPars: 'varying vec3 vO;',
      paint: /* glsl */ `
      {
        float a = atan( vO.x, vO.z );
        float n = noise2( vec2( a * 11.0 + 0.5 * sin( vO.y * 14.0 ), vO.y * 5.0 ) );
        vec3 c = mix( vec3( 0.50, 0.31, 0.19 ), vec3( 0.62, 0.40, 0.24 ), aa( 0.48, n ) );
        c = mix( c, vec3( 0.40, 0.24, 0.16 ), aa( 0.76, n ) );
        c = mix( c, vec3( 0.36, 0.62, 0.32 ), aa( 0.62 + vO.y * 1.1, noise2( vec2( a * 5.0, vO.y * 14.0 ) ) ) );        // moss near the ground
        diffuseColor.rgb = c;
      }`,
    });
    const put = (geo, mat) => {
      const m = shadowy(new THREE.Mesh(geo, mat));
      m.position.set(tree.x, 0.01, tree.z);
      root.add(m);
      return m;
    };
    put(shell.bark, bark);
    put(shell.inner, toon(THREE, { key: 'inner', color: 0xc98d52, side: THREE.DoubleSide, vPars: 'varying vec3 vO;', vMain: 'vO = position;', fPars: 'varying vec3 vO;', paint: 'diffuseColor.rgb *= 1.0 - 0.16 * aa( 0.55, noise2( vec2( atan( vO.x, vO.z ) * 16.0, vO.y * 9.0 ) ) );' }));
    for (const r of shell.rims) put(r, toon(THREE, { color: 0xe9b876, side: THREE.DoubleSide }));
    // light in the hollow, as if fireflies lived there
    for (const [y, k] of [[tree.yIn + 0.02, 0.042], [mid - 0.03, 0.046], [tree.yOut + 0.035, 0.036]]) lamp([tree.x, y, tree.z + 0.115], k, 0.42, 0xffc070);

    // a sleepy face over the hollow; it wakes up when the marbles come
    for (const e of [-1, 1]) {
      const a = e * 0.33;
      const p = shell.surface(a, 0.545, 0.004);
      const grp = new THREE.Group();
      grp.position.set(tree.x + p[0], p[1] + 0.01, tree.z + p[2]);
      grp.rotation.y = a;
      const w = new ToyBuilder(THREE);
      w.add(ball(THREE, 0.027, 28), PAL.white, [0, 0, 0], null, [1, 1.1, 0.5]);
      const pupil = new ToyBuilder(THREE);
      pupil.add(ball(THREE, 0.0145, 22), 0x2a1a2c, [0, 0, 0.0095], null, [1, 1.1, 0.5]);
      pupil.add(ball(THREE, 0.0045, 12), PAL.white, [-0.005, 0.006, 0.0158], null, [1, 1, 0.5]);
      const lid = new ToyBuilder(THREE);
      lid.add(new THREE.SphereGeometry(0.0295, 30, 12, 0, Math.PI * 2, 0, Math.PI / 2), BARK2, [0, 0, 0], null, [1, 1.1, 0.62]);
      const [mw, mp, ml] = [w.mesh(flat), pupil.mesh(flat), lid.mesh(flat)];
      grp.add(mw, mp, ml);
      root.add(grp);
      const brow = shell.surface(a * 1.05, 0.59, 0.006);
      b.add(ball(THREE, 0.012, 16), 0x4f9d58, [tree.x + brow[0], brow[1] + 0.008, tree.z + brow[2]], [0, a, e * -0.25], [2.5, 0.8, 0.8]);
      eyes.push({ mp, ml });
    }
    // crown: clouds of leaves
    const leafs = [0x2f8f5b, 0x3aa064, 0x4bb069, 0x2b7f5c];
    const clumps = [[0, 0.8, -0.02, 0.2], [-0.2, 0.72, 0.0, 0.15], [0.19, 0.74, -0.02, 0.14], [-0.1, 0.72, 0.15, 0.115], [0.11, 0.72, 0.145, 0.11], [0.02, 0.74, -0.18, 0.16], [-0.15, 0.87, 0.04, 0.13], [0.13, 0.89, 0.02, 0.13], [0, 0.95, 0, 0.13], [-0.28, 0.68, -0.08, 0.1], [0.0, 0.78, 0.16, 0.11]];
    for (const [i, [x, y, z, r]] of clumps.entries()) {
      b.add(ball(THREE, r, 36), leafs[i % 4], [tree.x + x, y, tree.z + z], null, [1, 0.84, 1]);
      for (let k = 0; k < 9; k++) {
        const a = k * 2.4 + i;
        const e = 0.5 + (k % 4) * 0.4;
        b.add(ball(THREE, r * 0.2, 14), leafs[(i + 1 + (k % 2)) % 4], [tree.x + x + Math.cos(a) * Math.sin(e) * r * 0.93, y + Math.cos(e) * r * 0.78, tree.z + z + Math.sin(a) * Math.sin(e) * r * 0.93]);
      }
    }
    for (const e of [-1, 1]) rod(b, [tree.x + e * 0.1, 0.56, tree.z], [tree.x + e * 0.22, 0.72, tree.z - 0.02], 0.022, BARK2, 16);
    // a string of lights in the crown
    const ring = Array.from({ length: 9 }, (_, i) => {
      const a = -0.35 + (i / 8) * (Math.PI + 0.7);
      return [tree.x + Math.cos(a) * 0.3, 0.765 - 0.02 * (i % 2), tree.z + 0.02 + Math.sin(a) * 0.265];
    });
    for (let i = 1; i < ring.length; i++) garland(ring[i - 1], ring[i], 0.022, 4);
    // toadstools and roots' moss
    for (const [a, y, k] of [[0.98, 0.1, 0.016], [-1.35, 0.21, 0.019], [-1.28, 0.255, 0.014]]) {
      const p = shell.surface(a, y, 0.004);
      mushroom(s, [tree.x + p[0] * 1.03, p[1], tree.z + p[2] * 1.03], k, 1);
    }
    b.add(cyl(THREE, 0.15, 0.15, 0.004, 40), 0x6a4a35, [tree.x, 0.013, tree.z]);
  }
  for (const it of course.fixed) {
    if (it.look === 'endWall') b.add(rbox(it.size[0], it.size[1] * 0.8, it.size[2], 0.002), BARK2, it.pos);
    else if (it.look === 'wall') b.add(rbox(...it.size, 0.002), WOODS[1], it.pos, it.quat);
    else if (it.look === 'stop') b.add(rbox(it.size[0] + 0.006, it.size[1], it.size[2] + 0.004, 0.003), WOODS[0], it.pos, it.quat);
  }

  // ---------------------------------------------------------------- finish: line, arch of twigs, a lamp for every place, camp fire, animals
  const E = course.finish.run;
  const fq = sampleAt(E, course.finish.s);
  const yaw = Math.atan2(-fq.f[2], fq.f[0]);
  const on = (ss, x, y = 0) => runPoint(E, Math.min(E.at(-1).s, ss), x, y).map((v, i) => v + fq.f[i] * Math.max(0, ss - E.at(-1).s));
  const line = new ToyBuilder(THREE);
  for (let i = 0; i < 10; i++)
    for (let j = 0; j < 3; j++) line.add(new THREE.BoxGeometry(fq.w / 10, 0.0004, fq.w / 10), (i + j) % 2 ? 0x22202c : PAL.white, on(course.finish.s + (j - 1) * (fq.w / 10), ((i + 0.5) / 10 - 0.5) * fq.w, 0.0004), basisQuat(fq.f, fq.up, fq.right));
  const lineMesh = line.mesh(flat);
  lineMesh.castShadow = false;
  root.add(lineMesh);
  {
    const w = fq.w / 2 + 0.02;
    const p = [-1, 1].map((e) => on(course.finish.s, e * w));
    for (const q of p) {
      rod(b, [q[0], 0.01, q[2]], [q[0], fq.c[1] + 0.15, q[2]], 0.0055, BARK, 12);
      mushroom(s, [q[0], fq.c[1] + 0.152, q[2]], 0.015, 0);
    }
    rod(b, [p[0][0], fq.c[1] + 0.145, p[0][2]], [p[1][0], fq.c[1] + 0.145, p[1][2]], 0.005, BARK, 12);
    for (let i = 0; i < 9; i++) b.add(cyl(THREE, 0.0105, 0.0004, 0.02, 3), i % 2 ? 0x2a2638 : PAL.white, [0, 1, 2].map((k) => p[0][k] + (p[1][k] - p[0][k]) * ((i + 0.5) / 9) + (k === 1 ? 0.0 : 0)).map((v, k) => (k === 1 ? fq.c[1] + 0.13 : v)), [0, yaw, 0], [0.15, 1, 1]);
    for (const e of [-1, 1]) lantern(b, g, [p[e > 0 ? 1 : 0][0] + e * -0.0, fq.c[1] + 0.135, p[0][2] + 0.016], 1.1);
  }
  // places: the marbles stand in the order they came in; each lights its own toadstool
  const endS = E.at(-1).s;
  const places = (() => {
    const p = [0, 0, 0];
    const last = Array.from({ length: N }, (_, i) => ({ i, at: [...framePos(i, FRAMES - 1, p)] }));
    const along = (q) => q[0] * fq.f[0] + q[1] * fq.f[1] + q[2] * fq.f[2];
    last.sort((a, c) => along(c.at) - along(a.at));
    return last.map(({ i, at }, k) => {
      let fr = FRAMES - 1;
      while (fr > 0 && Math.hypot(...framePos(i, fr - 1, p).map((v, j) => v - at[j])) < 0.006) fr--;
      const ss = endS - 0.0085 - 0.011 - k * 0.0222;
      const caps = [-1, 1].map((e) => {
        const q = on(ss, e * 0.034, -0.004);
        b.add(cyl(THREE, 0.0048, 0.0068, q[1] + 0.012, 14), PAL.cream, [q[0], (q[1] + 0.012) / 2, q[2]]);
        const t = new ToyBuilder(THREE);
        t.add(new THREE.SphereGeometry(0.0108, 26, 10, 0, Math.PI * 2, 0, Math.PI * 0.55), 0xffffff, [0, 0, 0], null, [1, 0.95, 1]);
        const mat = toon(THREE, { key: 'cap', uniforms: { uOn: { value: 0 } }, fPars: 'uniform float uOn;', glow: 'totalEmissiveRadiance += diffuseColor.rgb * uOn;' });
        const m = t.mesh(mat);
        m.position.set(q[0], q[1] + 0.012, q[2]);
        root.add(m);
        return m;
      });
      return { t: fr / FPS, caps, color: new THREE.Color(MARBLES[i].color) };
    });
  })();
  const off = new THREE.Color(0x77718f);

  // camp fire beyond the podium, logs to sit on, the spectators
  const fire = on(endS + 0.2, 0.0);
  fire[1] = 0.012;
  const flames = [];
  {
    for (let i = 0; i < 11; i++) b.add(ball(THREE, 0.014, 12), [PAL.grey, 0x8089a0, 0xb9bfce][i % 3], [fire[0] + Math.cos(i * 0.571) * 0.05, 0.016, fire[2] + Math.sin(i * 0.571) * 0.05], [0, i, 0], [1, 0.7, 1]);
    for (let i = 0; i < 5; i++) rod(b, [fire[0] + Math.cos(i * 1.257) * 0.036, 0.016, fire[2] + Math.sin(i * 1.257) * 0.036], [fire[0] - Math.cos(i * 1.257) * 0.006, 0.04, fire[2] - Math.sin(i * 1.257) * 0.006], 0.0055, i % 2 ? BARK : BARK2);
    for (const [i, [x, z, k, c]] of [[0, 0, 1, 0xff7a1e], [0.013, 0.006, 0.7, 0xff9a2a], [-0.012, 0.008, 0.75, 0xff8a20], [0.002, 0.012, 0.62, 0xffd34a]].entries()) {
      const t = new ToyBuilder(THREE);
      t.add(ball(THREE, 0.015, 18), c, [0, 0.012, 0], null, [1, 1, 1]);
      t.add(cyl(THREE, 0.0003, 0.0138, 0.036, 18), c, [0, 0.0345, 0]);
      const m = t.mesh(lit, { shadow: false });
      m.position.set(fire[0] + x, 0.022, fire[2] + z);
      root.add(m);
      flames.push({ m, k, i });
    }
    lamp([fire[0], 0.12, fire[2] - 0.02], 0.17, 1.1, 0xff9a48, (t) => 1 + 0.12 * Math.sin(t * 11) + 0.08 * Math.sin(t * 17.3 + 1));
    lamp(on(course.finish.s, 0.1, 0.16), 0.07, 0.6);
  }
  const crowd = [];
  const spect = [];
  {
    const kinds = ['fox', 'bear', 'bunny', 'badger', 'hedgehog', 'frog', 'bunny', 'fox', 'bear', 'hedgehog'];
    for (let i = 0; i < 10; i++) {
      const e = i % 2 ? 1 : -1;
      const row = i >> 1;
      const ss = endS - 0.26 + row * 0.085;
      const q = on(ss, e * (0.118 + 0.012 * Math.sin(i * 2.1)), 0);
      const t = new ToyBuilder(THREE);
      animal(t, kinds[i], [0, 0, 0], 0, 1.25);
      const m = t.mesh(flat);
      m.position.set(q[0], 0.034, q[2]);
      m.rotation.y = yaw + e * (Math.PI / 2 + 0.35 - row * 0.05);
      root.add(m);
      crowd.push({ m, i });
      spect.push([q[0], q[2]]);
      b.add(cyl(THREE, 0.022, 0.024, 0.024, 22), BARK2, [q[0], 0.022, q[2]]);
      b.add(cyl(THREE, 0.0195, 0.0195, 0.0015, 22), 0xf3cf95, [q[0], 0.0343, q[2]]);
    }
  }
  const camp = [tree.x - 0.52, 0.012, 0.98];
  tent(b, g, camp, -0.15, 1.55);
  lamp([camp[0] + 0.12, 0.09, camp[2] + 0.02], 0.06, 0.5);

  // ---------------------------------------------------------------- trees, toadstools, glowing mushrooms wherever they neither touch nor hide the track
  const rnd = ((seed) => () => (seed = (seed * 16807) % 2147483647) / 2147483647)(2024);
  const spots = [];
  const free = (x, z, r, y1) =>
    course.runs.every(({ run }) => run.every((q, i) => i % 4 || q.c[1] > y1 + 0.05 || Math.hypot(q.c[0] - x, q.c[2] - z) > q.w / 2 + r + 0.016)) &&
    Math.hypot(x - tree.x, z - tree.z) > TREE.r + 0.12 + r && Math.hypot(x - fire[0], z - fire[2]) > 0.1 + r && Math.hypot(x - camp[0], z - camp[2]) > 0.24 + r && Math.hypot(x - 0.0, z) > 0.13 + r &&
    spect.every(([a, c]) => Math.hypot(a - x, c - z) > 0.03 + r) && !(z > 0.17 && z < 1.3 && Math.abs(x - path(Math.min(z, 1.05))[0]) < stream.w * 0.5 + r + (z > 0.95 ? 0.13 : 0));
  for (let i = 0, n = 0; i < 2600 && n < 190; i++) {
    const a = rnd() * 2 * Math.PI;
    const k = Math.sqrt(rnd()) * 0.97;
    const x = 0.42 + Math.cos(a) * 1.7 * k;
    const z = 0.68 + Math.sin(a) * 1.35 * k;
    const kind = rnd();
    const size = kind > 0.5 ? 1.7 + rnd() * 3.2 : 0;
    const r = size ? 0.026 * size : 0.02;
    const h = size ? 0.094 * size : 0.034;
    const y = groundAt(x, z);
    if (Math.abs(groundAt(x + r * 0.7, z) - y) + Math.abs(groundAt(x - r * 0.7, z) - y) + Math.abs(groundAt(x, z + r * 0.7) - y) + Math.abs(groundAt(x, z - r * 0.7) - y) > 0.001) continue;
    if (spots.some(([p, q, c]) => Math.hypot(p - x, q - z) < (c + r) * 0.85) || !free(x, z, r, y + h) || hides?.(x, z, r, y + h)) continue;
    spots.push([x, z, r]);
    n++;
    if (size) pine(b, [x, y, z], size, false);
    else if (kind > 0.3) {
      // a lit mushroom: shining cap, dark spots
      const m = 0.010 + rnd() * 0.008;
      const c = [0x6fe8d8, 0xff9ad8, 0xffd070, 0x9fc4ff][Math.floor(rnd() * 4)];
      b.add(cyl(THREE, m * 0.36, m * 0.5, m * 1.5, 14), PAL.cream, [x, y + m * 0.75, z]);
      g.add(new THREE.SphereGeometry(m, 22, 10, 0, Math.PI * 2, 0, Math.PI * 0.55), c, [x, y + m * 1.35, z], null, [1, 0.85, 1]);
    } else if (kind > 0.15) mushroom(s, [x, y, z], 0.012 + rnd() * 0.012, Math.floor(rnd() * 3));
    else for (let j = 0; j < 3; j++) b.add(ball(THREE, 0.018, 14), j % 2 ? 0x4bb069 : 0x2f8f5b, [x + (j - 1) * 0.017, y + 0.009 + (j === 1 ? 0.006 : 0), z + (j % 2) * 0.01], null, [1, 0.85, 1]);
  }
  root.add(b.mesh(flat), s.mesh(plastic), g.mesh(lit, { shadow: false }));

  // ---------------------------------------------------------------- fireflies: drift about; a swarm rises over the winner
  const FLY = 120;
  const SWARM = 70;
  const flies = new THREE.InstancedMesh(new THREE.SphereGeometry(0.0028, 8, 6), new THREE.MeshBasicMaterial({ color: new THREE.Color(1.5, 1.35, 0.5) }), FLY + SWARM);
  flies.frustumCulled = false;
  const fly = Array.from({ length: FLY }, () => {
    const a = rnd() * 2 * Math.PI;
    const k = Math.sqrt(rnd());
    const x = 0.42 + Math.cos(a) * 1.6 * k;
    const z = 0.68 + Math.sin(a) * 1.3 * k;
    return { x, z, y: groundAt(x, z) + 0.05 + rnd() * 0.3, p: rnd() * 6.28, w: 0.4 + rnd() * 0.6, r: 0.02 + rnd() * 0.05 };
  });
  const tWin = SIM.finish[0]?.t ?? 1e9;
  const swarm = Array.from({ length: SWARM }, () => ({ a: rnd() * 6.28, r: 0.06 + rnd() * 0.2, v: 0.05 + rnd() * 0.16, d: rnd() * 1.3, w: 0.8 + rnd() * 1.4, p: rnd() * 6.28 }));
  root.add(flies);

  // ---------------------------------------------------------------- the room
  const room = buildRoomView(THREE, { plastic, matte: flat, night: true });
  root.add(room.group);
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(16, 16), floorMaterial(THREE));
  floor.rotation.x = -Math.PI / 2;
  floor.position.set(1, 0, 1);
  floor.receiveShadow = true;
  root.add(floor);

  // ---------------------------------------------------------------- marbles
  const play = createPlayback(THREE);
  const playProp = createPropPlayback(THREE);
  const marbles = createMarbles(THREE);
  marbles.meshes.slice(0, N).forEach((m) => root.add(m));

  settings.folder('look', 'Look', P, {
    moon: { label: 'moon', min: 0, max: 5, step: 0.05 },
    moonColor: { label: 'moon colour', kolor: true },
    shade: { label: 'night colour', kolor: true },
    shadeK: { label: 'night light', min: 0, max: 4, step: 0.05 },
    lamps: { label: 'lamps', min: 0, max: 4, step: 0.05 },
    marbles: { label: 'marbles shine', min: 0, max: 1, step: 0.02 },
    glow: { label: 'glow', min: 0, max: 2, step: 0.02 },
    line: { label: 'outline width', min: 0, max: 3, step: 0.05 },
    saturation: { label: 'saturation', min: 0, max: 2, step: 0.02 },
  });

  const look = new THREE.Vector3();
  const dir = V(MOON_DIR).normalize();
  const M = new THREE.Matrix4();
  const c = new THREE.Color();
  const v = new THREE.Vector3();
  const u1 = new THREE.Vector3();
  const up = new THREE.Vector3(0, 1, 0);
  const ease = (x) => ((x = Math.min(1, Math.max(0, x))), x * x * (3 - 2 * x));
  const wake = passes.draw?.[0] ?? 1e9;
  const place = (m, pose) => (m.position.set(...pose.pos), m.quaternion.set(...pose.quat));
  return {
    course,
    update(t, target) {
      U.uTime.value = t;
      scene.background.set(P.background);
      post.uniforms.uSat.value = P.saturation;
      marbles.meshes.forEach((m, i) => i < N && play.at(i, t, m.position, m.quaternion));
      marbles.uGlow.value = P.marbles;
      look.copy(target ?? marbles.meshes[0].position);

      for (const x of [gate, ride, draw]) place(x.m, x.it.pose(t));
      for (const { id, m } of leafMeshes) playProp(id, t, m.position, m.quaternion);
      draw.m.updateMatrixWorld();
      for (const r of draw.ropes) {
        v.set(DRAW.l * 0.93, DRAW.rail, r.z).applyMatrix4(draw.m.matrixWorld);
        r.r.position.copy(v).add(r.p).multiplyScalar(0.5);
        u1.copy(v).sub(r.p);
        r.r.scale.set(1, u1.length(), 1);
        r.r.quaternion.setFromUnitVectors(up, u1.normalize());
      }
      // start lanterns: one, two, three – green
      bulbs.forEach((m, i) => m.color.set(t > course.open ? 0x6dff8a : t > course.open - 0.55 * (3 - i) ? 0xffb03a : 0x4b405c));

      // the tree opens its eyes, follows the marbles, blinks
      const n = marbles.meshes.reduce((a, m) => a.add(m.position), v.set(0, 0, 0)).multiplyScalar(1 / N);
      const open = 0.1 + 0.16 * Math.max(0, Math.sin(t * 1.1)) + 0.8 * ease((t - wake + 0.6) / 0.5);
      const blink = t > wake && (t + 0.6) % 2.7 < 0.13 ? 0.1 : 1;
      const gx = Math.max(-1, Math.min(1, (n.x - tree.x) * 4));
      const gy = Math.max(-1, Math.min(1, (n.y - 0.5) * 3.5));
      for (const { mp, ml } of eyes) {
        mp.position.set(gx * 0.0085, gy * 0.0095, 0.001);
        ml.rotation.x = -1.75 * Math.min(1, open) * blink + 1.35 * (1 - Math.min(1, open) * blink);
      }

      for (const { l, power, k } of lamps) l.intensity = power * k(t) * P.lamps;
      for (const { m, k, i } of flames) {
        const w = Math.sin(t * (9 + i * 2.3) + i * 2) * 0.12 + Math.sin(t * (15 + i) + i) * 0.07;
        m.scale.set(k * (1 - w * 0.4), k * (1.05 + w), k * (1 - w * 0.4));
        m.rotation.set(0.1 * Math.sin(t * 7 + i), 0, 0.12 * Math.sin(t * 6.1 + i * 2));
      }
      for (const p of places) {
        const x = ease((t - p.t) / 0.15);
        const pop = t > p.t ? 1 + 0.35 * Math.exp(-(t - p.t) * 6) * Math.cos((t - p.t) * 22) : 1;
        for (const m of p.caps) {
          m.material.color.copy(off).lerp(c.copy(p.color), x);
          m.material.userData.uniforms.uOn.value = 1.15 * x;
          m.scale.setScalar(pop);
        }
      }
      for (const { m, i } of crowd) {
        let a = 0;
        SIM.finish.forEach((fi, k) => {
          const x = t - (fi.t ?? 1e9) + 0.4;
          if (x > 0) a = Math.max(a, (k ? 0.6 : 1) * Math.min(1, x * 3) * Math.exp(-Math.max(0, x - 2) * 0.7));
        });
        m.position.y = 0.034 + a * 0.018 * Math.abs(Math.sin(t * (6 + (i % 5) * 0.5) + i * 1.3));
      }
      for (let i = 0; i < FLY; i++) {
        const q = fly[i];
        const on_ = Math.max(0, Math.sin(t * 1.7 * q.w + q.p * 3)) ** 0.5;
        M.makeScale(on_, on_, on_).setPosition(q.x + q.r * Math.sin(t * q.w + q.p), q.y + q.r * 0.6 * Math.sin(t * q.w * 1.3 + q.p * 2), q.z + q.r * Math.cos(t * q.w * 0.8 + q.p));
        flies.setMatrixAt(i, M);
      }
      for (let i = 0; i < SWARM; i++) {
        const q = swarm[i];
        const x = t - tWin - q.d;
        const k = x > 0 ? Math.min(1, x * 4) * (0.6 + 0.4 * Math.sin(t * 5 + q.p)) : 0;
        const a = q.a + q.w * x;
        const r = q.r * (0.5 + 0.5 * ease(x));
        M.makeScale(k, k, k).setPosition(fq.c[0] + fq.f[0] * 0.2 + Math.cos(a) * r, fq.c[1] + 0.02 + q.v * Math.max(0, x), fq.c[2] + fq.f[2] * 0.2 + Math.sin(a) * r);
        flies.setMatrixAt(FLY + i, M);
      }
      flies.instanceMatrix.needsUpdate = true;

      ambient.color.set(P.shade);
      ambient.intensity = P.shadeK;
      moon.color.set(P.moonColor);
      moon.intensity = P.moon;
      const half = Math.min(3, Math.max(0.9, camera.position.distanceTo(look) * 0.95));
      if (sc.right !== half) {
        sc.left = sc.bottom = -half;
        sc.right = sc.top = half;
        sc.updateProjectionMatrix();
      }
      moon.target.position.copy(look);
      moon.position.copy(look).addScaledVector(dir, 5);
    },
    render: () => post.render(scene, camera, { noInk: [lineMesh, flies], glow: P.glow, line: P.line }),
    dispose() {
      scene.remove(root);
      post.dispose();
    },
  };
}
