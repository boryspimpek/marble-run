// The stage of the short films (pirates, dino, kitchen, fair): light, marbles, post-processing, the drawn runs, the start
// with its lights, the finish with lamps in the colours of the marbles, a hopping crowd, confetti. The film adds its toys.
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
import { smooth } from './course.js';

const vPars = 'attribute vec4 trk; attribute float face; varying vec4 vTrk; varying float vFace;';
const vMain = 'vTrk = trk; vFace = face;';
const fPars = 'varying vec4 vTrk; varying float vFace; uniform vec3 uC1; uniform vec3 uC2; uniform vec3 uC3;';
/** surface of a run: GLSL with s along, x across, y up, w width, inside = on the floor, rim; sets vec3 c (and glow) */
export const runMaterial = (THREE, key, colors, body, { gloss = 0.5, glow = '' } = {}) =>
  toon(THREE, {
    key, gloss, vPars, vMain, fPars: `${fPars} vec3 shine;`, uniforms: Object.fromEntries(colors.map((v, i) => [`uC${i + 1}`, { value: new THREE.Color(v) }])),
    paint: `{ float s = vTrk.x, x = vTrk.y, y = vTrk.z, w = vTrk.w; bool rim = vFace > 1.5 && vFace < 2.5; bool inside = vFace < 0.5 && y < 0.004; vec3 c = uC1; shine = vec3( 0.0 ); ${body} diffuseColor.rgb = c; }`,
    glow: `totalEmissiveRadiance += shine;${glow}`,
  });
/** surface in world coordinates: GLSL with p = xz, q = xyz, up = normal.y; sets vec3 c */
export const worldMaterial = (THREE, key, body, opts = {}) =>
  toon(THREE, {
    key, vPars: 'varying vec3 vW; varying float vUp;', vMain: 'vW = ( modelMatrix * vec4( transformed, 1.0 ) ).xyz; vUp = normal.y;', fPars: 'varying vec3 vW; varying float vUp;',
    paint: `{ vec3 q = vW; vec2 p = vW.xz; float up = vUp; vec3 c = diffuseColor.rgb; ${body} diffuseColor.rgb = c; }`, ...opts,
  });

export function createStage(THREE, { scene, renderer, camera, settings, width, height, ss = 1 }, look) {
  const P = { background: 0xcfe9ff, sun: 2.3, sunColor: 0xfff1d8, shade: 0xbcc6f5, shadeK: 1.5, glow: 0.1, line: 1, saturation: 1.08, marbles: 0.05, sunDir: [-0.45, 1, 0.5], reach: 3.2, ...look };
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
  const lit = toon(THREE, { key: 'lit', vertexColors: true, side: THREE.DoubleSide, glow: 'totalEmissiveRadiance += diffuseColor.rgb * 1.1;' });
  const bulb = () => toon(THREE, { key: 'bulb', gloss: 0.8, glow: 'totalEmissiveRadiance += diffuseColor.rgb * 0.6;' });
  const shadowy = (m) => ((m.castShadow = m.receiveShadow = true), m);
  const b = new ToyBuilder(THREE); // matt
  const s = new ToyBuilder(THREE); // shiny
  const g = new ToyBuilder(THREE); // shining
  const every = []; // f(t)
  const noInk = [];
  const place = (m, p) => {
    m.position.set(...p.pos);
    m.quaternion.set(...p.quat);
  };
  const run = (id) => course.runs.find((r) => r.id === id).run;

  const S = {
    THREE, P, root, course, plastic, flat, lit, bulb, b, s, g, every, noInk, place, run, V, SIM, wobble, shadowy,
    mover: (id) => course.movers.find((m) => m.id === id),
    fixed: (look) => course.fixed.filter((f) => f.look === look),
    add(t, mat = plastic, parent = root) {
      const m = t.mesh(mat);
      parent.add(m);
      return m;
    },
    part(fill, mat = plastic, parent = root) {
      const t = new ToyBuilder(THREE);
      fill(t);
      return S.add(t, mat, parent);
    },
    /** something that follows pose(t) */
    moving(pose, fill, mat = plastic) {
      const m = S.part(fill, mat);
      every.push((t) => place(m, pose(t)));
      return m;
    },
    /** the same for a recorded prop */
    prop(id, fill, mat = flat) {
      const m = S.part(fill, mat);
      const at = (S.props ??= createPropPlayback(THREE));
      const p0 = course.props.find((p) => p.id === id);
      every.push((t) => at(id, t, m.position, m.quaternion) || place(m, p0));
      return m;
    },
    /** squashes when it is hit */
    jolt(m, id, k = 0.14) {
      every.push((t) => {
        const w = wobble(id, t);
        m.scale.set(1 - k * 0.5 * w, 1 + k * w, 1 - k * 0.5 * w);
      });
      return m;
    },
    geom({ positions, trk, face, indices }) {
      const q = new THREE.BufferGeometry();
      q.setAttribute('position', new THREE.BufferAttribute(positions, 3));
      if (trk) q.setAttribute('trk', new THREE.BufferAttribute(trk, 4));
      if (face) q.setAttribute('face', new THREE.BufferAttribute(face, 1));
      q.setIndex(new THREE.BufferAttribute(indices, 1));
      q.computeVertexNormals();
      return q;
    },
    /** draws a run; low: wall height per tag (the physics keeps the real one) */
    road(id, mat, low = {}, pick = null) {
      const R = run(id);
      const part = pick ? R.filter(pick) : R;
      const m = shadowy(new THREE.Mesh(S.geom(runVisual(part.map((q) => ({ ...q, h: Math.min(q.h, low[q.tag] ?? low.all ?? 1) })))), mat));
      root.add(m);
      return m;
    },
    /** tube through points that may change: update(pts); radius r(u) */
    hose(n, radius, color, mat = flat, sides = 12) {
      const q = new THREE.BufferGeometry();
      const pos = new Float32Array((n + 1) * sides * 3);
      const col = new Float32Array((n + 1) * sides * 3);
      const part = new Float32Array((n + 1) * sides).fill(500 + every.length);
      const idx = [];
      const c = new THREE.Color();
      for (let i = 0; i <= n; i++)
        for (let j = 0; j < sides; j++) {
          c.set(typeof color === 'function' ? color(i / n, j / sides) : color);
          col.set([c.r, c.g, c.b], (i * sides + j) * 3);
          const j1 = (j + 1) % sides;
          if (i < n) idx.push(i * sides + j, i * sides + j1, (i + 1) * sides + j, (i + 1) * sides + j, i * sides + j1, (i + 1) * sides + j1);
        }
      q.setAttribute('position', new THREE.BufferAttribute(pos, 3));
      q.setAttribute('color', new THREE.BufferAttribute(col, 3));
      q.setAttribute('part', new THREE.BufferAttribute(part, 1));
      q.setIndex(idx);
      const m = shadowy(new THREE.Mesh(q, mat));
      m.frustumCulled = false;
      root.add(m);
      const t = new THREE.Vector3();
      const a = new THREE.Vector3();
      const e = new THREE.Vector3();
      const up = new THREE.Vector3();
      return {
        m,
        update(at) {
          const C = Array.from({ length: n + 1 }, (_, i) => at(i / n));
          up.set(0.3, 0.2, 1).normalize();
          C.forEach((p, i) => {
            const [u, v] = [C[Math.max(0, i - 1)], C[Math.min(n, i + 1)]];
            t.set(v[0] - u[0], v[1] - u[1], v[2] - u[2]).normalize();
            a.crossVectors(up, t).normalize();
            e.crossVectors(t, a);
            up.copy(e);
            const r = radius(i / n);
            for (let j = 0; j < sides; j++) {
              const w = (j / sides) * Math.PI * 2;
              const [x, y] = [Math.cos(w) * r, Math.sin(w) * r];
              pos.set([p[0] + a.x * x + e.x * y, p[1] + a.y * x + e.y * y, p[2] + a.z * x + e.z * y], (i * sides + j) * 3);
            }
          });
          q.attributes.position.needsUpdate = true;
          q.computeVertexNormals();
        },
      };
    },
    /** gate with three lights; colours of posts and bar */
    start(c1 = PAL.yellow, c2 = PAL.dark, { wall = PAL.red } = {}) {
      const R = course.runs[0].run;
      const g0 = runPoint(R, course.gateS + 0.07, 0, 0);
      const half = sampleAt(R, course.gateS + 0.07).w / 2 + 0.014;
      const z = R[0].c[2];
      const w = course.fixed.find((f) => f.look === 'wall');
      b.add(rbox(...w.size, 0.002), wall, w.pos, w.quat);
      for (const e of [-1, 1]) rock(b, [g0[0], g0[1] - 0.02, z + e * half], [g0[0], g0[1] + 0.098, z + e * half], 0.005, c1, c2, 0.014);
      b.add(rbox(0.014, 0.03, half * 2 + 0.012, 0.005), c2, [g0[0], g0[1] + 0.098, z]);
      const lights = [-1, 0, 1].map((e) => {
        const m = S.part((t) => t.add(ball(THREE, 0.0125, 24), 0xffffff, [0, 0, 0], null, [0.7, 1, 1]), bulb());
        m.position.set(g0[0] + 0.006, g0[1] + 0.098, z + e * half * 0.56);
        return m.material;
      });
      every.push((t) => lights.forEach((m, i) => m.color.set(t > course.open ? 0x45e070 : t > course.open - 0.55 * (3 - i) ? 0xff4a3d : 0x6d7080)));
      const it = S.mover('gate');
      S.moving(it.pose, (t) => {
        for (let i = 0; i < 9; i++) t.add(rbox(it.size[0], it.size[1], it.size[2] / 9, 0.001), i % 2 ? PAL.white : PAL.red, [0, 0, ((i + 0.5) / 9 - 0.5) * it.size[2]]);
      });
    },
    /** line, disc, lamps, confetti; disc(t, r) and lamp(b, at, yaw) draw the film's own; ground(x, z) – height under the finish */
    finish({ disc, post: c0 = PAL.dark, stop = PAL.red, confetti = true, ground = () => 0, lampY = 0.028, guns: gc = [PAL.teal, PAL.purple] } = {}) {
      const F = course.finish.run;
      const fq = sampleAt(F, course.finish.s);
      const yaw = Math.atan2(fq.f[0], fq.f[2]); // things made to face +z look along the track
      const endS = F.at(-1).s;
      const on = (u, x, y = 0) => runPoint(F, Math.min(endS, u), x, y).map((v, i) => v + fq.f[i] * Math.max(0, u - endS));
      S.end = { fq, yaw, endS, on };
      const line = S.part((t) => {
        for (let i = 0; i < 10; i++) for (let j = 0; j < 3; j++) t.add(new THREE.BoxGeometry(fq.w / 10, 0.0004, fq.w / 10), (i + j) % 2 ? 0x22252f : PAL.white, on(course.finish.s + (j - 1) * (fq.w / 10), ((i + 0.5) / 10 - 0.5) * fq.w, 0.0004), basisQuat(fq.f, fq.up, fq.right));
      }, flat);
      line.castShadow = false;
      noInk.push(line);
      const st = course.fixed.find((f) => f.look === 'stop');
      b.add(rbox(st.size[0] + 0.006, st.size[1], st.size[2] + 0.004, 0.003), stop, st.pos, st.quat);
      for (const d of course.movers.filter((m) => m.look === 'disc')) S.moving(d.pose, (t) => disc(t, 0.034, d.id));
      // lamps for every place: they light up in the colour of the marble
      const p = [0, 0, 0];
      const last = Array.from({ length: N }, (_, i) => ({ i, at: [...framePos(i, FRAMES - 1, p)] }));
      const along = (q) => q[0] * fq.f[0] + q[1] * fq.f[1] + q[2] * fq.f[2];
      last.sort((u, v) => along(v.at) - along(u.at));
      last.forEach(({ i, at }, k) => {
        let fr = FRAMES - 1;
        while (fr > 0 && Math.hypot(...framePos(i, fr - 1, p).map((v, j) => v - at[j])) < 0.006) fr--;
        const when = fr / FPS;
        const u = endS - 0.0195 - k * 0.0222;
        for (const e of [-1, 1]) {
          const q = on(u, e * 0.033, 0);
          const y = q[1] + lampY + k * 0.004;
          rod(b, [q[0], ground(q[0], q[2]), q[2]], [q[0], y, q[2]], 0.0022, c0, 10);
          b.add(cyl(THREE, 0.0075, 0.0055, 0.006, 18), c0, [q[0], y + 0.002, q[2]]);
          const m = S.part((t) => t.add(ball(THREE, 0.0082, 18), 0xffffff), bulb());
          m.position.set(q[0], y + 0.0105, q[2]);
          every.push((t) => {
            const x = smooth((t - when) * 6);
            m.material.color.set(x > 0.3 ? MARBLES[i].color : 0x6d7080);
            m.scale.setScalar(1 + (x > 0 ? 0.8 * Math.exp(-(t - when) * 4) : 0));
          });
        }
      });
      if (confetti) {
        const guns = [-1, 1].map((side) => {
          const q = V(on(course.finish.s - 0.03, side * (fq.w / 2 + 0.018), 0.012));
          const aim = V(fq.right).multiplyScalar(-side * 0.22).add(V([fq.f[0] * 0.4, 1, fq.f[2] * 0.4])).normalize();
          s.add(cyl(THREE, 0.012, 0.0055, 0.032, 20), gc[side > 0 ? 1 : 0], q.toArray(), new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), aim));
          return { pos: q.clone().addScaledVector(aim, 0.018), dir: aim };
        });
        const home = SIM.finish.map((f) => f.t).filter((t) => t != null);
        if (home.length) {
          const c = createConfetti(THREE, {
            guns, times: [home[0], Math.max(home[0] + 0.8, home.at(-1))],
            floor: (x, z) => {
              const u = (x - fq.c[0]) * fq.f[0] + (z - fq.c[2]) * fq.f[2] + course.finish.s;
              const side = Math.abs((x - fq.c[0]) * fq.right[0] + (z - fq.c[2]) * fq.right[2]);
              const r = u < endS && u > 0 ? sampleAt(F, u) : null;
              return r && side < r.w / 2 ? r.c[1] : ground(x, z) + 0.003;
            },
          });
          root.add(c.mesh);
          noInk.push(c.mesh);
          every.push((t) => c.update(t));
        }
      }
      return S.end;
    },
    /** spectators along the lane: fill(builder, i) draws one facing +z; they hop when the marbles come home */
    crowd(n, fill, { ground = () => 0, from = 0.42, pitch = 0.062, side = 0.125, skip = () => false, mat = plastic } = {}) {
      const { on, yaw, endS } = S.end;
      return Array.from({ length: n }, (_, i) => {
        const e = i % 2 ? 1 : -1;
        const row = i >> 1;
        const q = on(endS - from + row * pitch, e * (side + 0.012 * Math.sin(i * 2.1) + (row < 2 ? 0.03 : 0)));
        if (skip(q, i, e)) return null;
        const y = ground(q[0], q[2]);
        const m = S.part((t) => fill(t, i), mat);
        m.position.set(q[0], y, q[2]);
        m.rotation.y = yaw + (e > 0 ? 1 : -1) * 1.2 + (e > 0 ? 0 : 0);
        every.push((t) => {
          let a = 0;
          SIM.finish.forEach((f, k) => {
            const x = t - (f.t ?? 1e9) + 0.5;
            if (x > 0) a = Math.max(a, (k ? 0.6 : 1) * Math.min(1, x * 3) * Math.exp(-Math.max(0, x - 3) * 0.5));
          });
          const h = Math.abs(Math.sin(t * (6 + (i % 5) * 0.5) + i * 1.3));
          m.position.y = y + a * 0.018 * h;
          m.rotation.z = a * 0.12 * Math.sin(t * 9 + i);
          m.scale.set(1 + a * 0.08 * (1 - h), 1 - a * 0.14 * (1 - h), 1 + a * 0.08 * (1 - h));
        });
        return { m, at: [q[0], q[2]] };
      }).filter(Boolean);
    },
    /** supports under a run every `step` m: fn(p, q, i) with p – point under its edge, unless taken(x, z) */
    supports(id, step, fn, { taken = () => false, tags = null, inset = 0.02 } = {}) {
      const R = run(id);
      const len = R.at(-1).s;
      const n = Math.max(1, Math.round(len / step));
      for (let i = 0; i <= n; i++) {
        const q = sampleAt(R, (len * i) / n);
        if (tags && !tags.includes(q.tag)) continue;
        for (const e of q.w > 0.1 ? [-1, 1] : [0]) {
          const p = runPoint(R, q.s, e * (q.w / 2 - inset), -0.007);
          if (!taken(p[0], p[2], p[1])) fn(p, q, i * 2 + e);
        }
      }
    },
    /** scattered things: n of them, radius r, height h, fn(pos, random, k); free(x, z, r), y(x, z) */
    scatter: (() => {
      let seed = 4711;
      const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
      const spots = [];
      const keep = [];
      for (const { run: R } of course.runs) R.forEach((q, i) => i % 5 === 0 && keep.push([q.c[0], q.c[2], q.w / 2 + 0.012]));
      const put = ([x0, x1, z0, z1], n, r, h, fn, { y = () => 0, free = () => true, hides, gap = 1 } = {}) => {
        for (let i = 0, k = 0; i < 2500 && k < n; i++) {
          const [x, z] = [x0 + rnd() * (x1 - x0), z0 + rnd() * (z1 - z0)];
          const q = rnd();
          if (!keep.every(([u, v, w]) => Math.hypot(u - x, v - z) > w + r + 0.012) || !spots.every(([u, v, w]) => Math.hypot(u - x, v - z) > (w + r) * gap)) continue;
          const at = y(x, z);
          if (!free(x, z, r) || hides?.(x, z, r, at + h)) continue;
          spots.push([x, z, r]);
          fn([x, at, z], q, k++);
        }
      };
      put.spots = spots;
      put.keep = keep;
      return put;
    })(),
    /** lanterns: small point lights without shadows */
    lamp(pos, power, reach, color = 0xffc873, k = (t) => 1 + 0.04 * Math.sin(t * 9 + pos[0] * 50)) {
      const l = new THREE.PointLight(color, power, reach, 1.6);
      l.position.set(...pos);
      root.add(l);
      every.push((t) => (l.intensity = power * k(t)));
      return l;
    },
    /** after all toys are added → the scene object for main.js */
    done() {
      for (const [t, mat] of [[b, flat], [s, plastic], [g, lit]]) if (t.parts.length) root.add(t.mesh(mat));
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
      const aim = new THREE.Vector3();
      const dir = V(P.sunDir).normalize();
      return {
        course,
        update(t, target) {
          U.uTime.value = t;
          scene.background.set(P.background);
          post.uniforms.uSat.value = P.saturation;
          marbles.meshes.forEach((m, i) => i < N && play.at(i, t, m.position, m.quaternion));
          marbles.uGlow.value = P.marbles;
          aim.copy(target ?? marbles.meshes[0].position);
          for (const f of every) f(t, marbles.meshes);
          ambient.color.set(P.shade);
          ambient.intensity = P.shadeK;
          sun.intensity = P.sun;
          const half = Math.min(P.reach, Math.max(0.9, camera.position.distanceTo(aim) * 0.95));
          if (sc.right !== half) {
            sc.left = sc.bottom = -half;
            sc.right = sc.top = half;
            sc.updateProjectionMatrix();
          }
          sun.target.position.copy(aim);
          sun.position.copy(aim).addScaledVector(dir, 5);
        },
        render: () => post.render(scene, camera, { noInk, glow: P.glow, line: P.line }),
        dispose() {
          scene.remove(root);
          post.dispose();
        },
      };
    },
  };
  return S;
}

/**
 * ground that comes up under the runs: beds – [{ x, z, y, r }] (flat within r), base(x, z) – the land far from them, fall –
 * how far a bed reaches. → h(x, z)
 */
export function terrain(beds, base, fall = 0.3) {
  return (x, z) => {
    let w = 1;
    let v = base(x, z);
    let top = Infinity;
    for (const q of beds) {
      const d = Math.max(0, Math.hypot(x - q.x, z - q.z) - q.r);
      top = Math.min(top, q.y + d * 1.1);
      if (d > fall) continue;
      const k = ((1 - d / fall) ** 2 / (d + 0.004)) * 0.06;
      w += k;
      v += k * q.y;
    }
    return Math.min(v / w, top);
  };
}
/** beds from the runs: pick = { A: ['tag', …], B: true }; below – how far under the floor */
export const bedsOf = (course, pick, below = 0.012, step = 6) =>
  course.runs.flatMap(({ id, run }) => (pick[id] ? run.filter((q, i) => i % step === 0 && (pick[id] === true || pick[id].includes(q.tag))).map((q) => ({ x: q.c[0], z: q.c[2], y: q.c[1] - below, r: q.w / 2 + 0.012 })) : []));
export function terrainMesh(THREE, h, [x0, x1, z0, z1], step, mat) {
  const nx = Math.round((x1 - x0) / step);
  const nz = Math.round((z1 - z0) / step);
  const g = new THREE.PlaneGeometry(x1 - x0, z1 - z0, nx, nz);
  g.rotateX(-Math.PI / 2);
  g.translate((x0 + x1) / 2, 0, (z0 + z1) / 2);
  const p = g.attributes.position;
  for (let i = 0; i < p.count; i++) p.setY(i, h(p.getX(i), p.getZ(i)));
  g.computeVertexNormals();
  const m = new THREE.Mesh(g, mat);
  m.castShadow = m.receiveShadow = true;
  return m;
}
