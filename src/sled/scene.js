// Sled ride, stage 1 – the sketch: the whole route with simple blocks where the attractions will be (each with a label).
// Everything is a function of time: update(t, look) → same picture for play, scrubbing and screenshots.
import * as THREE from 'three';
import { buildTrack, indexAt, DS } from './track.js';

const clamp = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x));
const smooth = (a, b, x) => ((x = clamp((x - a) / (b - a))), x * x * (3 - 2 * x));
const mix = (a, b, u) => a + (b - a) * u;
let seed = 7;
const rnd = () => ((seed = (seed * 16807) % 2147483647) - 1) / 2147483646;
const V = (x, y, z) => new THREE.Vector3(x, y, z);
const UP = V(0, 1, 0);

export function createRide(renderer) {
  const track = buildTrack();
  const { P, spans } = track;
  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(74, 9 / 16, 0.05, 900);
  const FOG = 0x7a76ad;
  scene.fog = new THREE.FogExp2(FOG, 0.0052);
  scene.add(new THREE.HemisphereLight(0xb9c4ff, 0x6a5f9a, 2.1));
  const sun = new THREE.DirectionalLight(0xffc08a, 1.9);
  sun.position.set(-60, 45, 30);
  scene.add(sun);
  const mat = (color, more = {}) => new THREE.MeshLambertMaterial({ color, ...more });
  const glow = (color) => new THREE.MeshBasicMaterial({ color, fog: false });
  const add = (geo, m, pos, parent = scene) => {
    const o = new THREE.Mesh(geo, m);
    if (pos) o.position.copy(pos);
    parent.add(o);
    return o;
  };

  // ------------------------------------------------------------ the line
  const S = P.map((q) => {
    const fwd = V(Math.sin(q.h) * Math.cos(q.p), Math.sin(q.p), Math.cos(q.h) * Math.cos(q.p));
    const left0 = V(Math.cos(q.h), 0, -Math.sin(q.h));
    const up0 = fwd.clone().cross(left0);
    const c = Math.cos(q.bank);
    const s = Math.sin(q.bank);
    // leaning into a left bend (bank > 0): the left side goes down
    const left = left0.clone().multiplyScalar(c).addScaledVector(up0, -s);
    const up = up0.multiplyScalar(c).addScaledVector(left0, s);
    return { pos: V(q.x, q.y, q.z), fwd, left, up, left0 };
  });
  const posAt = (i) => {
    i = clamp(i, 0, S.length - 1);
    const a = Math.floor(i);
    return S[a].pos.clone().lerp(S[Math.min(a + 1, S.length - 1)].pos, i - a);
  };
  const vecAt = (i, k) => {
    i = clamp(i, 0, S.length - 1);
    const a = Math.floor(i);
    return S[a][k].clone().lerp(S[Math.min(a + 1, S.length - 1)][k], i - a).normalize();
  };
  const idx = (id, u) => Math.round(mix(spans[id].i0, spans[id].i1, u));
  const timeOf = (id, u) => P[idx(id, u)].t;

  // ------------------------------------------------------------ ground: follows the track, a gorge under the jump
  const pts = [];
  for (let i = 0; i < P.length; i += 10) {
    const q = P[i];
    pts.push([q.x, q.z, q.y - (q.id === 'jump' ? 13 * Math.sin(Math.PI * q.u) : 0)]);
  }
  const noise = (x, z) => Math.sin(x * 0.051 + 1.3) * Math.cos(z * 0.043) + 0.5 * Math.sin(x * 0.11 + z * 0.09);
  const ground = (x, z) => {
    let [w, y, near] = [0, 0, 1e9];
    for (const [a, b, h] of pts) {
      const d2 = (x - a) ** 2 + (z - b) ** 2;
      const k = 1 / (d2 + 0.6) ** 2;
      w += k;
      y += k * h;
      if (d2 < near) near = d2;
    }
    const d = Math.sqrt(near);
    return { y: y / w - 0.75 + 0.55 * smooth(3, 8, d) + smooth(9, 45, d) * (3 + 3.5 * noise(x, z)), d };
  };
  const box = new THREE.Box3().setFromPoints(S.map((s) => s.pos)).expandByScalar(90);
  {
    const nx = Math.round((box.max.x - box.min.x) / 2.2);
    const nz = Math.round((box.max.z - box.min.z) / 2.2);
    const g = new THREE.PlaneGeometry(1, 1, nx, nz);
    const a = g.attributes.position;
    for (let i = 0; i < a.count; i++) {
      const x = mix(box.min.x, box.max.x, a.getX(i) + 0.5);
      const z = mix(box.min.z, box.max.z, 0.5 - a.getY(i));
      a.setXYZ(i, x, ground(x, z).y, z);
    }
    // the plane's winding is seen from +z before; after the mapping (y → −z) it faces up
    g.computeVertexNormals();
    add(g, mat(0xdfe4ff, { side: THREE.DoubleSide }));
  }
  /** a place beside the track: on the ground (or `up` metres above the track when air = true) */
  const beside = (id, u, left, up = 0, air = false) => {
    const s = S[idx(id, u)];
    const p = s.pos.clone().addScaledVector(s.left0, left);
    p.y = (air ? s.pos.y : ground(p.x, p.z).y) + up;
    return p;
  };

  // ------------------------------------------------------------ ice chute
  const flight = [spans.jump.i0, spans.jump.i1];
  const ribbon = (profile, i0, i1, m, step = 3) => {
    const pos = [];
    const ind = [];
    const n = profile.length;
    let rows = 0;
    for (let i = i0; ; i = Math.min(i + step, i1)) {
      const s = S[i];
      for (const [a, b] of profile) pos.push(...s.pos.clone().addScaledVector(s.left, a).addScaledVector(s.up, b).toArray());
      rows++;
      if (i === i1) break;
    }
    for (let r = 0; r < rows - 1; r++)
      for (let k = 0; k < n - 1; k++) {
        const a = r * n + k;
        ind.push(a, a + n, a + 1, a + 1, a + n, a + n + 1);
      }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    g.setIndex(ind);
    g.computeVertexNormals();
    return add(g, m);
  };
  const ice = mat(0x8fd0f5, { side: THREE.DoubleSide, emissive: 0x1c4a72 });
  const wood = mat(0x9a6238, { side: THREE.DoubleSide });
  const snow = mat(0xffffff, { side: THREE.DoubleSide, emissive: 0x30304a });
  const trough = [];
  for (let k = -8; k <= 8; k++) trough.push([1.45 * Math.sin((k / 8) * 1.25), 1.45 * (1 - Math.cos((k / 8) * 1.25)) * 0.95]);
  const [ex, ey] = trough[16];
  for (const [a, b] of [[0, flight[0]], [flight[1], S.length - 1]]) {
    ribbon(trough, a, b, ice);
    for (const s of [1, -1]) {
      ribbon([[ex, ey], [ex + 0.03, ey + 0.13], [ex + 0.17, ey + 0.17], [ex + 0.31, ey + 0.09], [ex + 0.33, ey - 0.08]].map(([x, y]) => [x * s, y]), a, b, snow);
      ribbon([[ex + 0.29, ey], [ex + 0.29, -1.7]].map(([x, y]) => [x * s, y]), a, b, wood);
    }
  }
  // cross planks in the ice: the eye reads speed from them
  {
    const g = new THREE.BoxGeometry(1.5, 0.015, 0.1);
    const m = new THREE.InstancedMesh(g, mat(0xc9ecff), Math.floor(S.length / 10));
    const M = new THREE.Matrix4();
    let n = 0;
    for (let i = 0; i < S.length; i += 10) {
      if (i > flight[0] && i < flight[1]) continue;
      const s = S[i];
      M.makeBasis(s.left, s.up, s.fwd).setPosition(s.pos.clone().addScaledVector(s.up, 0.03));
      m.setMatrixAt(n++, M);
    }
    m.count = n;
    m.frustumCulled = false;
    scene.add(m);
  }

  // ------------------------------------------------------------ sky, mountains, trees, lamps, falling snow
  const sky = add(
    new THREE.SphereGeometry(700, 32, 24),
    new THREE.ShaderMaterial({
      side: THREE.BackSide,
      depthWrite: false,
      fog: false,
      vertexShader: 'varying vec3 d; void main(){ d = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }',
      fragmentShader: `varying vec3 d;
        float h(vec3 p){ return fract(sin(dot(p,vec3(12.9,78.2,37.7)))*43758.5); }
        void main(){ vec3 n = normalize(d); float y = n.y;
          vec3 c = mix(vec3(1.0,.62,.45), vec3(.62,.45,.72), smoothstep(-.05,.12,y));
          c = mix(c, vec3(.09,.12,.33), smoothstep(.08,.6,y));
          vec3 q = n*90.0; vec3 f = fract(q)-.5; float s = h(floor(q));
          c += step(.985,s)*smoothstep(.16,.0,length(f))*smoothstep(.15,.5,y);
          gl_FragColor = vec4(c,1.0); 
          #include <colorspace_fragment>
        }`,
    }),
  );
  sky.renderOrder = -1;
  const mid = box.getCenter(V());
  for (let k = 0; k < 34; k++) {
    const a = (k / 34) * Math.PI * 2 + rnd() * 0.1;
    const r = 330 + rnd() * 90;
    const h = 90 + rnd() * 110;
    const m = add(new THREE.ConeGeometry(h * 0.75, h, 5 + Math.floor(rnd() * 3)), mat(0x8f8cc4, { flatShading: true }), V(mid.x + Math.cos(a) * r, box.min.y + 90 + h * 0.2, mid.z + Math.sin(a) * r));
    m.rotation.y = rnd() * 6;
  }
  const keep = [[beside('bend', 0.6, 24), 21], [posAt(idx('tunnel', 0)), 15], [beside('climb', 0.6, 0), 9], [posAt(idx('finish', 0.7)), 13]];
  {
    const N = 1500;
    const parts = [
      new THREE.InstancedMesh(new THREE.ConeGeometry(0.36, 0.62, 8).translate(0, 0.42, 0), mat(0x2f7a62, { flatShading: true }), N),
      new THREE.InstancedMesh(new THREE.ConeGeometry(0.27, 0.5, 8).translate(0, 0.76, 0), mat(0xe9f0ff, { flatShading: true }), N),
      new THREE.InstancedMesh(new THREE.CylinderGeometry(0.05, 0.06, 0.2, 6).translate(0, 0.05, 0), wood, N),
    ];
    const M = new THREE.Matrix4();
    const q = new THREE.Quaternion();
    let n = 0;
    for (let tries = 0; n < N && tries < 9000; tries++) {
      // most trees stand near the track, that is where they are seen
      let x, z;
      if (rnd() < 0.68) {
        const s = S[Math.floor(rnd() * S.length)];
        const d = (rnd() < 0.5 ? -1 : 1) * (4.6 + rnd() ** 2 * 32);
        [x, z] = [s.pos.x + s.left0.x * d, s.pos.z + s.left0.z * d];
      } else [x, z] = [mix(box.min.x, box.max.x, rnd()), mix(box.min.z, box.max.z, rnd())];
      if (keep.some(([c, r]) => Math.hypot(x - c.x, z - c.z) < r)) continue;
      const g = ground(x, z);
      const h = 3.5 + rnd() * 5.5;
      if (g.d < 2.4 + h * 0.36) continue;
      M.compose(V(x, g.y - 0.2, z), q.setFromAxisAngle(UP, rnd() * 6), V(h, h, h));
      parts.forEach((p) => p.setMatrixAt(n, M));
      n++;
    }
    parts.forEach((p) => ((p.count = n), (p.frustumCulled = false), scene.add(p)));
  }
  const dot = (() => {
    const c = document.createElement('canvas');
    c.width = c.height = 64;
    const x = c.getContext('2d');
    const g = x.createRadialGradient(32, 32, 0, 32, 32, 32);
    g.addColorStop(0, 'rgba(255,255,255,1)');
    g.addColorStop(0.25, 'rgba(255,255,255,.45)');
    g.addColorStop(1, 'rgba(255,255,255,0)');
    x.fillStyle = g;
    x.fillRect(0, 0, 64, 64);
    return new THREE.CanvasTexture(c);
  })();
  const lights = [];
  const lamp = (p, color = 0xffc35a, size = 1.7) => lights.push([p, color, size]);
  const pole = new THREE.CylinderGeometry(0.05, 0.07, 1, 6);
  for (const id of ['top', 'drop', 'bend', 'climb', 'run', 'esses1', 'esses2', 'esses3', 'tree', 'finish']) {
    const step = id === 'run' ? 18 : 44;
    for (let i = spans[id].i0 + 8; i < spans[id].i1; i += step)
      for (const s of id === 'run' || (i / step) % 2 < 1 ? [1, -1] : [1]) {
        const p = S[i].pos.clone().addScaledVector(S[i].left0, 2.35 * s);
        const o = add(pole, wood, p.clone().addScaledVector(UP, 0.2));
        o.scale.y = 3.4;
        lamp(p.addScaledVector(UP, 2));
      }
  }
  const flakes = new THREE.Points(
    new THREE.BufferGeometry().setAttribute('position', new THREE.Float32BufferAttribute(Array.from({ length: 2100 }, () => rnd() * 30), 3)),
    new THREE.PointsMaterial({ size: 0.09, map: dot, transparent: true, depthWrite: false, color: 0xffffff }),
  );
  flakes.frustumCulled = false;
  const flake0 = flakes.geometry.attributes.position.array.slice();
  scene.add(flakes);

  // ------------------------------------------------------------ attractions (blocks for now)
  const labels = new THREE.Group();
  scene.add(labels);
  const label = (text, p, size = 1) => {
    const c = document.createElement('canvas');
    c.width = 512;
    c.height = 112;
    const x = c.getContext('2d');
    x.fillStyle = 'rgba(24,22,60,.82)';
    x.beginPath();
    x.roundRect(4, 4, 504, 104, 30);
    x.fill();
    x.fillStyle = '#fff';
    x.font = '600 52px system-ui, sans-serif';
    x.textAlign = 'center';
    x.fillText(text, 256, 75, 480);
    const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: new THREE.CanvasTexture(c), fog: false, depthTest: false, transparent: true }));
    s.position.copy(p);
    s.scale.set(4.6 * size, size, 1);
    labels.add(s);
    return s;
  };
  const red = mat(0xe23b3b);
  const white = mat(0xffffff, { emissive: 0x2a2a44 });
  const dark = mat(0x2b2b45);
  const orange = mat(0xff9a3c);
  const facing = (o, id, u) => (o.rotation.y = P[idx(id, u)].h + Math.PI);
  const arch = (id, u, color, w = 2.6, h = 4) => {
    const s = S[idx(id, u)];
    const g = new THREE.Group();
    g.position.copy(s.pos);
    g.rotation.y = P[idx(id, u)].h;
    for (const k of [1, -1]) add(new THREE.BoxGeometry(0.35, h + 2, 0.35), color, V(w * k, h / 2 - 1, 0), g);
    add(new THREE.BoxGeometry(w * 2 + 0.8, 0.7, 0.45), color, V(0, h, 0), g);
    scene.add(g);
    for (let k = -4; k <= 4; k++) lamp(s.pos.clone().addScaledVector(s.left0, (k * w) / 4).addScaledVector(UP, h + 0.5), [0xffd36b, 0xff6b6b, 0x7dff9a][(k + 6) % 3], 1);
    return g;
  };
  const snowman = (p, h, size = 1) => {
    const g = new THREE.Group();
    g.position.copy(p);
    g.rotation.y = h;
    g.scale.setScalar(size);
    [[0.75, 0.6], [0.55, 1.6], [0.4, 2.4]].forEach(([r, y]) => add(new THREE.SphereGeometry(r, 16, 12), white, V(0, y, 0), g));
    add(new THREE.ConeGeometry(0.09, 0.5, 8).rotateX(Math.PI / 2), orange, V(0, 2.4, 0.55), g);
    for (const s of [1, -1]) add(new THREE.SphereGeometry(0.06, 8, 6), dark, V(0.15 * s, 2.52, 0.36), g);
    add(new THREE.CylinderGeometry(0.32, 0.32, 0.5, 14), dark, V(0, 2.95, 0), g);
    const arm = new THREE.Group();
    arm.position.set(0.45, 1.8, 0);
    add(new THREE.BoxGeometry(1.1, 0.08, 0.08), wood, V(0.55, 0, 0), arm);
    g.add(arm);
    scene.add(g);
    return arm;
  };

  // start gate
  arch('top', 0.3, red);
  const bar = new THREE.Group();
  {
    const s = S[idx('top', 0.3)];
    bar.position.copy(s.pos).addScaledVector(s.left0, 2.2).addScaledVector(UP, 1.15);
    bar.rotation.y = P[idx('top', 0.3)].h;
    for (let k = 0; k < 6; k++) add(new THREE.BoxGeometry(0.72, 0.14, 0.14), k % 2 ? red : white, V(-0.36 - k * 0.72, 0, 0), bar);
    scene.add(bar);
  }
  // a branch across the first descent
  {
    const s = S[idx('drop', 0.62)];
    const a = s.pos.clone().addScaledVector(s.left0, 4.2);
    add(new THREE.CylinderGeometry(0.5, 0.7, 11, 8), wood, a.clone().addScaledVector(UP, 1));
    const b = add(new THREE.CylinderGeometry(0.16, 0.36, 9, 8), wood, s.pos.clone().addScaledVector(UP, 3.1));
    b.quaternion.setFromUnitVectors(UP, s.left0.clone().negate().addScaledVector(UP, -0.05).normalize());
    label('gałąź ze śniegiem', s.pos.clone().addScaledVector(UP, 4.6), 0.9);
  }
  // village inside the long bend
  const village = beside('bend', 0.6, 22);
  for (let k = 0; k < 9; k++) {
    const p = village.clone().add(V((rnd() - 0.5) * 24, 0, (rnd() - 0.5) * 24));
    const g0 = ground(p.x, p.z);
    if (g0.d < 7) continue;
    const g = new THREE.Group();
    g.position.set(p.x, g0.y, p.z);
    g.rotation.y = rnd() * 3;
    const [w, h] = [3 + rnd(), 2.6 + rnd()];
    add(new THREE.BoxGeometry(w, h, w), mat([0xc8553d, 0xe0a458, 0x5b8e7d, 0x7d6bb0][k % 4]), V(0, h / 2, 0), g);
    add(new THREE.ConeGeometry(w * 0.95, 2.2, 4).rotateY(Math.PI / 4), white, V(0, h + 1.05, 0), g);
    for (const r of [0, 1, 2, 3]) {
      const win = add(new THREE.PlaneGeometry(0.8, 0.9), glow(0xffd070), null, g);
      win.position.set(Math.sin((r * Math.PI) / 2) * (w / 2 + 0.02), h * 0.5, Math.cos((r * Math.PI) / 2) * (w / 2 + 0.02));
      win.rotation.y = (r * Math.PI) / 2;
    }
    scene.add(g);
    lamp(g.position.clone().addScaledVector(UP, h * 0.6), 0xffb04a, 8);
  }
  label('wioska', village.clone().addScaledVector(UP, 9), 2);
  const waver = beside('bend', 0.8, 5.2);
  const wave = [snowman(waver, P[idx('bend', 0.6)].h + Math.PI, 1.1)];
  label('bałwan macha', waver.clone().addScaledVector(UP, 4.6), 0.9);
  // penguins cheering on the climb
  const penguins = [];
  for (let k = 0; k < 14; k++) {
    const side = k % 2 ? 1 : -1;
    const u = 0.32 + (k >> 1) * 0.075;
    const g = new THREE.Group();
    g.userData.y = 0;
    g.position.copy(beside('climb', u, side * (3.1 + rnd() * 0.8), 0.1));
    g.userData.y = g.position.y;
    g.rotation.y = P[idx('climb', u)].h + Math.PI + side * 0.6;
    add(new THREE.CapsuleGeometry(0.4, 0.6, 6, 14), dark, V(0, 0.7, 0), g);
    add(new THREE.SphereGeometry(0.34, 12, 10), white, V(0, 0.62, 0.15), g).scale.y = 1.3;
    add(new THREE.ConeGeometry(0.1, 0.25, 8).rotateX(Math.PI / 2), orange, V(0, 1.08, 0.45), g);
    scene.add(g);
    penguins.push(g);
  }
  label('pingwiny', beside('climb', 0.62, -5.5, 3.2), 1);
  for (const u of [0.35, 0.55, 0.75, 0.95]) arch('run', u, mat(0x3f7f5b));
  // reindeer flying beside the sled
  const deer = [0, 1, 2].map(() => {
    const g = new THREE.Group();
    const m = mat(0xa9713f);
    add(new THREE.BoxGeometry(0.6, 0.7, 1.5), m, null, g);
    add(new THREE.BoxGeometry(0.35, 0.8, 0.35), m, V(0, 0.55, 0.75), g);
    add(new THREE.BoxGeometry(0.34, 0.34, 0.65), m, V(0, 0.95, 0.95), g);
    add(new THREE.SphereGeometry(0.1, 8, 6), glow(0xff4040), V(0, 0.95, 1.32), g);
    for (const s of [1, -1]) add(new THREE.BoxGeometry(0.06, 0.6, 0.06), wood, V(0.16 * s, 1.35, 0.8), g).rotation.z = -0.4 * s;
    g.userData.legs = [];
    for (const [x, z] of [[0.2, 0.6], [-0.2, 0.6], [0.2, -0.6], [-0.2, -0.6]]) {
      const l = new THREE.Group();
      l.position.set(x, -0.3, z);
      add(new THREE.BoxGeometry(0.13, 0.8, 0.13), m, V(0, -0.4, 0), l);
      g.add(l);
      g.userData.legs.push(l);
    }
    scene.add(g);
    return g;
  });
  const deerLabel = label('renifery', V(0, 0, 0), 0.7);
  // the great snowball
  const ball = add(new THREE.IcosahedronGeometry(1.35, 2), mat(0xf4f6ff, { flatShading: true, emissive: 0x222238 }));
  const ballLabel = label('wielka śnieżka', V(0, 0, 0), 0.7);
  // the great tree: the track runs into its mouth
  const treeI = idx('tunnel', 0);
  const tree = new THREE.Group();
  tree.position.copy(S[treeI].pos);
  tree.rotation.y = P[treeI].h + Math.PI; // local +z looks at the sled
  scene.add(tree);
  const R = 7.5;
  const mouth = { value: 0 };
  const bark = mat(0x8a5a36, { flatShading: true, side: THREE.DoubleSide });
  bark.onBeforeCompile = (sh) => {
    sh.uniforms.uMouth = mouth;
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vL;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvL = position;');
    sh.fragmentShader = sh.fragmentShader
      .replace('#include <common>', '#include <common>\nvarying vec3 vL; uniform float uMouth;')
      .replace('#include <clipping_planes_fragment>', '#include <clipping_planes_fragment>\nif ( length( vec2( vL.x / 3.3, ( vL.y - 1.3 ) / 3.4 ) ) < ( vL.z > 0.0 ? uMouth : 1.2 ) ) discard;');
  };
  add(new THREE.CylinderGeometry(R * 0.8, R * 1.12, 30, 22, 6).translate(0, 11, 0), bark, null, tree);
  const zAt = (y) => R * (1.12 - (0.32 * (y + 4)) / 30);
  for (const s of [1, -1]) {
    const b = add(new THREE.CylinderGeometry(0.4, 1.3, 13, 8), wood, V(s * 10, 17, 0), tree);
    b.rotation.z = -s * 0.95;
    add(new THREE.SphereGeometry(1.75, 24, 18), white, V(s * 2.5, 11, zAt(11) - 0.9), tree);
  }
  const pupils = [1, -1].map((s) => add(new THREE.SphereGeometry(0.75, 18, 14), dark, V(s * 2.5, 11, zAt(11) + 0.45), tree));
  const lids = [1, -1].map((s) => {
    const g = new THREE.Group();
    g.position.set(s * 2.5, 11, zAt(11) - 0.9);
    add(new THREE.SphereGeometry(1.9, 24, 12, 0, Math.PI * 2, 0, Math.PI / 2), bark, null, g);
    tree.add(g);
    return g;
  });
  const lip = add(new THREE.TorusGeometry(1, 0.13, 8, 36), mat(0x5e3a22), V(0, 1.3, zAt(1.3) - 0.25), tree);
  add(new THREE.CylinderGeometry(R * 0.86, R * 1.0, 2.2, 24), white, V(0, 24.5, 0), tree);
  add(new THREE.ConeGeometry(R * 0.8, 10, 24), red, V(0, 30.5, 0), tree);
  add(new THREE.SphereGeometry(1.7, 16, 12), white, V(0, 36, 0), tree);
  label('wielkie drzewo', tree.position.clone().addScaledVector(UP, 20), 2.2);
  // the tunnel: starts inside the trunk
  {
    const a = treeI - Math.round((R - 1.2) / DS);
    const b = idx('tunnel', 1);
    const ring = [];
    for (let k = 0; k <= 18; k++) ring.push([2.75 * Math.sin((k / 18) * Math.PI * 2), 1.3 + 2.75 * Math.cos((k / 18) * Math.PI * 2)]);
    ribbon(ring, a, b, mat(0x4a3270, { side: THREE.DoubleSide, emissive: 0x24104a, flatShading: true }));
    for (let i = a + 6, n = 0; i < b; i += 13, n++) {
      const s = S[i];
      const c = [0xff5fa2, 0xffc94d, 0x4fe0ff, 0x8cff8a][n % 4];
      const r = add(new THREE.TorusGeometry(2.6, 0.07, 6, 36), glow(c), s.pos.clone().addScaledVector(UP, 1.3));
      r.quaternion.setFromUnitVectors(V(0, 0, 1), s.fwd);
      for (let k = 0; k < 7; k++) {
        const w = (k / 7) * Math.PI * 1.3 - 0.65 * Math.PI + n * 0.3;
        lamp(s.pos.clone().addScaledVector(UP, 1.3 + 2.45 * Math.cos(w)).addScaledVector(s.left0, 2.45 * Math.sin(w)), c, 1);
      }
    }
    label('świecący tunel', posAt(idx('tunnel', 0.55)).addScaledVector(UP, 2.9), 0.5);
  }
  // finish
  arch('finish', 0.5, red, 2.9, 4.6);
  label('META', posAt(idx('finish', 0.5)).addScaledVector(UP, 6.4), 1.4);
  for (let k = 0; k < 6; k++) wave.push(snowman(beside('finish', 0.58 + 0.13 * (k >> 1), k % 2 ? 3.7 : -3.7), P[idx('finish', 0.5)].h + Math.PI, 0.85));
  const T0 = timeOf('finish', 0.35);
  const bursts = Array.from({ length: 10 }, (_, k) => {
    const n = 90;
    const g = new THREE.BufferGeometry().setAttribute('position', new THREE.Float32BufferAttribute(new Float32Array(n * 3), 3));
    const m = new THREE.Points(g, new THREE.PointsMaterial({ size: 1.1, map: dot, transparent: true, depthWrite: false, fog: false, blending: THREE.AdditiveBlending, color: [0xff5a5a, 0xffd34d, 0x6dff9c, 0x67c8ff, 0xff7de0][k % 5] }));
    m.frustumCulled = false;
    scene.add(m);
    const dir = Array.from({ length: n }, () => V(rnd() - 0.5, rnd() - 0.5, rnd() - 0.5).normalize().multiplyScalar(5 + rnd() * 2));
    const s = S[S.length - 1];
    const at = s.pos.clone().addScaledVector(s.fwd, 26 + rnd() * 8).addScaledVector(s.left0, (rnd() - 0.5) * 20).addScaledVector(UP, 11 + rnd() * 9);
    return { m, dir, at, t: T0 + 0.8 + k * 0.55 };
  });
  // all small lamps in one draw per size
  for (const size of new Set(lights.map((l) => l[2]))) {
    const L = lights.filter((l) => l[2] === size);
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(L.flatMap((l) => l[0].toArray()), 3));
    g.setAttribute('color', new THREE.Float32BufferAttribute(L.flatMap((l) => new THREE.Color(l[1]).toArray()), 3));
    const m = new THREE.Points(g, new THREE.PointsMaterial({ size, map: dot, vertexColors: true, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: false }));
    m.frustumCulled = false;
    scene.add(m);
  }

  // ------------------------------------------------------------ the sled: handle bar and two red mittens
  const sled = new THREE.Group();
  scene.add(sled);
  {
    const plank = mat(0xb9773f);
    for (const x of [-0.24, 0, 0.24]) add(new THREE.BoxGeometry(0.21, 0.05, 1.5), plank, V(x, 0.34, 0.25), sled);
    for (const s of [1, -1]) {
      const c = new THREE.CatmullRomCurve3([V(0.4 * s, 0.1, -0.7), V(0.4 * s, 0.1, 0.9), V(0.4 * s, 0.22, 1.35), V(0.36 * s, 0.5, 1.5), V(0.3 * s, 0.62, 1.3)]);
      add(new THREE.TubeGeometry(c, 30, 0.04, 8), red, null, sled);
      add(new THREE.CylinderGeometry(0.03, 0.03, 0.42, 8), plank, V(0.3 * s, 0.53, 0.92), sled).rotation.x = -0.25;
    }
    add(new THREE.CylinderGeometry(0.035, 0.035, 0.86, 12).rotateZ(Math.PI / 2), wood, V(0, 0.74, 0.86), sled);
    const wool = mat(0xe0262e, { emissive: 0x3a0508 });
    for (const s of [1, -1]) {
      const g = new THREE.Group();
      g.position.set(0.2 * s, 0.78, 0.84);
      add(new THREE.SphereGeometry(0.095, 20, 16), wool, null, g).scale.set(0.95, 0.85, 1.05);
      add(new THREE.SphereGeometry(0.045, 14, 10), wool, V(-0.095 * s, -0.01, -0.01), g).scale.set(1.35, 0.9, 1);
      const cuff = add(new THREE.CylinderGeometry(0.078, 0.09, 0.09, 18), white, V(0.012 * s, 0.0, -0.125), g);
      cuff.rotation.x = Math.PI / 2 - 0.15;
      const sleeve = add(new THREE.CylinderGeometry(0.075, 0.12, 0.5, 16), mat(0x2f5fb8), V(0.05 * s, -0.05, -0.4), g);
      sleeve.rotation.set(Math.PI / 2 - 0.15, 0, -0.16 * s);
      sled.add(g);
    }
  }

  // ------------------------------------------------------------ where the rider glances: [from, to, target, how much]
  const glances = [
    [-1, 4.6, () => posAt(idx('drop', 0.5)).addScaledVector(UP, 12), 0.8],
    [timeOf('bend', 0.18), timeOf('bend', 0.72), () => village.clone().addScaledVector(UP, 1), 0.52],
    [timeOf('climb', 0.25), timeOf('climb', 0.7), () => beside('climb', 0.9, -3.4, 1), 0.7],
    [timeOf('jump', 0.12), timeOf('jump', 0.75), () => deer[1].position.clone(), 0.36],
    [timeOf('tree', 0.05), timeOf('tree', 0.8), () => tree.position.clone().addScaledVector(UP, 7.5), 0.9],
    [timeOf('finish', 0.45), track.end + 9, () => S[S.length - 1].pos.clone().addScaledVector(S[S.length - 1].fwd, 28).addScaledVector(UP, 6), 0.75],
  ];
  const [landT, mouthT] = [spans.land.t0, timeOf('tree', 0.35)];
  const [ballA, ballB] = [timeOf('esses1', 0.35), timeOf('esses3', 0.62)];
  const duration = track.end + 3;

  function update(t, look = { yaw: 0, pitch: 0 }) {
    const i = indexAt(track, t);
    const q = P[Math.round(i)];
    const pos = posAt(i);
    const [fwd, left, up] = [vecAt(i, 'fwd'), vecAt(i, 'left'), vecAt(i, 'up')];
    const v = t < track.start || t > track.end ? 0 : q.v;
    const flying = q.id === 'jump';
    const since = t - landT;
    const bump = since > 0 && since < 1.2 ? -0.3 * Math.exp(-since * 5) * Math.sin(since * 13) : 0;
    const shake = flying ? 0 : v * 0.00045;
    const jig = V(Math.sin(t * 31) * shake, Math.sin(t * 43 + 1) * shake, 0);
    const base = pos.clone().addScaledVector(up, 0.04 + jig.y).addScaledVector(left, jig.x);
    sled.matrixAutoUpdate = false;
    sled.matrix.makeBasis(left, up, fwd).setPosition(base);
    sled.updateMatrixWorld(true);

    // moving things first: glances follow them
    bar.rotation.z = -1.35 * smooth(1.2, 2.1, t);
    wave.forEach((a, k) => (a.rotation.z = 0.7 + 0.5 * Math.sin(t * 7 + k)));
    penguins.forEach((g, k) => (g.position.y = g.userData.y + 0.45 * Math.abs(Math.sin(t * 5 + k * 1.7))));
    const [j0, j1] = [spans.jump.t0, spans.jump.t1];
    const js = smooth(j0 - 0.7, j0 + 0.5, t);
    const jEnd = smooth(j1 - 0.35, j1 + 1, t);
    deer.forEach((g, k) => {
      g.visible = t > j0 - 0.7 && t < j1 + 1;
      const o = posAt(clamp(i, spans.jump.i0, spans.jump.i1));
      g.position.copy(o).addScaledVector(left, 4.6 + k * 1.1 + 6 * jEnd).addScaledVector(UP, 0.6 + 0.3 * Math.sin(t * 5 + k) + 9 * jEnd).addScaledVector(fwd, mix(-9, 5.5 + k * 2.3, js) + 10 * jEnd);
      g.rotation.y = q.h;
      g.userData.legs.forEach((l, n) => (l.rotation.x = 0.8 * Math.sin(t * 14 + (n % 3) * 2 + k)));
    });
    deerLabel.visible = deer[0].visible;
    deerLabel.position.copy(deer[1].position).addScaledVector(UP, 2.2);
    ball.visible = t > ballA - 1 && t < ballB + 2;
    if (ball.visible) {
      const bi = Math.min(i + mix(52, 36, smooth(ballA, ballB, t)), S.length - 1);
      const s = S[Math.round(bi)];
      const [inn, off] = [1 - smooth(ballA - 1, ballA + 0.2, t), smooth(ballB, ballB + 2, t)];
      ball.position.copy(posAt(bi)).addScaledVector(s.up, 1.38 + 5 * inn).addScaledVector(s.left0, 17 * inn + 22 * off);
      ball.quaternion.setFromAxisAngle(s.left, (bi * DS) / 1.35);
    }
    ballLabel.visible = ball.visible;
    ballLabel.position.copy(ball.position).addScaledVector(UP, 2.1);
    const wake = smooth(mouthT - 1.7, mouthT - 0.9, t);
    mouth.value = smooth(mouthT - 0.2, mouthT + 0.9, t);
    lip.scale.set(3.3 * Math.max(mouth.value, 0.35), 3.4 * Math.max(mouth.value, 0.06), 1);
    lids.forEach((l) => (l.rotation.x = mix(1.45, -0.55, wake) + 1.6 * Math.exp(-(((t - mouthT - 1.5) / 0.09) ** 2))));
    pupils.forEach((o) => (o.position.y = 11 - 0.75 * wake));
    for (const b of bursts) {
      const a = t - b.t;
      b.m.visible = a > 0 && a < 1.9;
      if (!b.m.visible) continue;
      const arr = b.m.geometry.attributes.position;
      const k = 1 - Math.exp(-a * 2.6);
      b.dir.forEach((d, n) => arr.setXYZ(n, b.at.x + d.x * k, b.at.y + d.y * k - a * a * 0.9, b.at.z + d.z * k));
      arr.needsUpdate = true;
      b.m.material.opacity = 1 - smooth(0.9, 1.9, a);
    }

    // the eye: looks into the bend, glances, plus what the viewer adds
    const eye = base.clone().addScaledVector(up, 1.24 + bump).addScaledVector(fwd, 0.02);
    const far = posAt(i + (5 + v * 0.4) / DS).addScaledVector(UP, 0.9);
    let dir = i > S.length - 30 ? fwd.clone() : far.sub(eye).normalize().lerp(fwd, 0.35).normalize();
    for (const [a, b, target, amount] of glances) {
      const w = amount * smooth(a, a + 0.7, t) * (1 - smooth(b - 0.6, b + 0.2, t));
      if (w < 0.001) continue;
      const g = target().sub(eye).normalize();
      const rot = new THREE.Quaternion().setFromUnitVectors(dir, g);
      const angle = 2 * Math.acos(clamp(rot.w, -1, 1));
      dir.applyQuaternion(new THREE.Quaternion().slerp(rot, w * Math.min(1, 0.85 / Math.max(angle * w, 1e-4))));
    }
    camera.position.copy(eye);
    camera.up.copy(UP).lerp(up, 0.6).normalize();
    camera.lookAt(eye.clone().add(dir));
    camera.rotateOnWorldAxis(UP, look.yaw);
    camera.rotateX(look.pitch);
    const fov = 74 + 9 * smooth(8, 21, v);
    if (Math.abs(camera.fov - fov) > 0.01) {
      camera.fov = fov;
      camera.updateProjectionMatrix();
    }
    for (const s of labels.children) s.material.opacity = 1 - smooth(45, 65, s.position.distanceTo(eye));
    sky.position.copy(eye);
    const f = flakes.geometry.attributes.position;
    const inside = t > timeOf('tunnel', 0) - 0.3 && t < timeOf('tunnel', 1);
    flakes.visible = !inside;
    for (let k = 0; k < f.count; k++) {
      const w = (p, c) => ((((p - c) % 30) + 30) % 30) - 15 + c;
      f.setXYZ(k, w(flake0[k * 3] + Math.sin(t + k) * 0.4, eye.x), w(flake0[k * 3 + 1] - t * 1.3, eye.y), w(flake0[k * 3 + 2], eye.z));
    }
    f.needsUpdate = true;
    renderer.render(scene, camera);
    return { v, id: q.id, flying, landed: since, inside };
  }
  return { update, camera, track, duration, labels };
}
