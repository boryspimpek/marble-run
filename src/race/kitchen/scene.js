// The picture of the film "kitchen": the worktop (y = 0) of a mad chef, who works the rolling pin himself.
import { createStage, runMaterial, worldMaterial } from '../kit/scene.js';
import { lathe, funnelShape, sampleAt, runPoint, onRun } from '../geometry.js';
import { toon, PAL, rbox } from '../toon.js';
import { cyl, ball, brickPillar } from '../view/toys.js';
import { rod, rock } from '../candy/toys.js';
import { smooth, DEG } from '../kit/course.js';
import { SLOT, PIN, WHISK, PAN, POP, DROP, FLIP } from './course.js';
import { K, veg, jar, tin, bottle, fruit, chefHead } from './toys.js';

export const LOOK = { background: 0xffe9cf, sun: 2.35, sunColor: 0xfff0d2, shade: 0xc3bdf2, shadeK: 1.45, glow: 0.12 };

export function createMarbleScene(THREE, o) {
  const S = createStage(THREE, o, LOOK);
  const { b, s, course, root, every } = S;
  const T = THREE;
  const at = course.toaster.at;
  const bowl = course.bowl;
  const pan = course.pan.at;

  // ---------------------------------------------------------------- runs
  const board = runMaterial(T, 'board', [0xe8b478, 0xd0934f, 0xa9682f], `
    float g = noise2( vec2( s * 12.0, x * 130.0 ) );
    c = mix( uC1, uC2, aa( 0.6, g ) * 0.6 );
    if ( rim ) c = uC3; else if ( !inside ) c = uC2;`, { gloss: 0.2 });
  const dough = runMaterial(T, 'dough', [0xffeac2, 0xf6d49a, 0xd79a5c], `
    float n = noise2( vec2( s, x ) * 26.0 );
    c = inside ? mix( uC1, uC2, 0.6 * aa( 0.6, n ) ) : uC3;
    if ( inside ) c = mix( c, vec3( 1.0 ), aa( 0.8, noise2( vec2( s, x ) * 90.0 ) ) * 0.7 ); // flour
    if ( rim ) c = vec3( 0.68, 0.40, 0.19 );`, { gloss: 0.15 });
  const pasta = runMaterial(T, 'pasta', [0xffdc7c, 0xf2b63e, 0xe0492f], `
    float a = ( x + y * 1.1 * sign( x ) + 0.004 * sin( s * 40.0 ) ) / 0.0075;
    c = mix( uC1, uC2, aa( 0.3, abs( fract( a ) - 0.5 ) ) );
    float sauce = noise2( vec2( s * 13.0, x * 24.0 ) );
    if ( vFace < 0.5 ) c = mix( c, uC3, aa( 0.74, sauce ) );
    if ( rim ) c = uC2;`, { gloss: 0.6 });
  const cloth = runMaterial(T, 'cloth', [0xfff8ec, 0xe8433a, 0xffffff], `
    float a = step( 0.5, fract( s / 0.05 ) ), e = step( 0.5, fract( x / 0.05 + 0.25 ) );
    float la = aa( 0.25, abs( fract( s / 0.05 ) - 0.5 ) ), le = aa( 0.25, abs( fract( x / 0.05 + 0.25 ) - 0.5 ) );
    c = mix( uC1, uC2, 0.45 * la + 0.45 * le );
    if ( !inside ) c = uC2;
    if ( rim ) c = uC3;`, { gloss: 0.1 });
  S.road('A', board, {});
  S.road('B', dough, { dough: 0.016, funnel: 0.016, corner: 0.018 });
  S.road('C', pasta, { pasta: 0.02 });
  S.road('D', cloth, { plate: 0.022, bend: 0.016, finish: 0.014 });

  // ---------------------------------------------------------------- worktop, wall, cupboards
  const wood = worldMaterial(T, 'worktop', `
    float i = floor( q.z / 0.14 ); float g = noise2( vec2( q.x * 5.0 + i * 7.0, q.z * 110.0 ) );
    c = mix( vec3( 0.70, 0.41, 0.20 ), vec3( 0.80, 0.50, 0.26 ), hash1( i ) );
    c = mix( c, c * 0.86, aa( 0.6, g ) );
    c = mix( c * 0.6, c, aa( 0.012, 0.5 - abs( fract( q.z / 0.14 ) - 0.5 ) ) );`);
  const top = new T.Mesh(rbox(5, 0.06, 2.1, 0.02), wood);
  top.position.set(0.4, -0.03, -0.32);
  top.receiveShadow = true;
  root.add(top);
  for (let i = -5; i < 7; i++) {
    b.add(rbox(0.4, 0.8, 0.03, 0.02), i % 2 ? 0x55b8ae : 0x63c7bb, [0.4 + (i - 0.5) * 0.415, -0.48, 0.67]);
    s.add(ball(T, 0.02, 16), K.yellow, [0.4 + (i - 0.5) * 0.415 + 0.14, -0.3, 0.7]);
  }
  const tiles = worldMaterial(T, 'kitchentiles', `
    vec2 u = vec2( q.x, q.y ) / 0.15; vec2 i = floor( u ), f = abs( fract( u ) - 0.5 );
    c = mix( vec3( 0.98, 0.90, 0.74 ), vec3( 0.95, 0.82, 0.60 ), step( 0.6, hash2( i ) ) );
    if ( hash2( i + 3.0 ) > 0.9 ) c = mix( c, vec3( 0.98, 0.55, 0.36 ), 1.0 - aa( 0.3, length( f ) ) );
    c = mix( c, vec3( 1.0, 0.97, 0.9 ), aa( 0.47, max( f.x, f.y ) ) );
    c = mix( c, vec3( 0.55, 0.80, 0.78 ), aa( 1.8, q.y ) );`);
  const wall = new T.Mesh(new T.PlaneGeometry(9, 5), tiles);
  wall.position.set(0.4, 1.5, -1.75);
  wall.receiveShadow = true;
  root.add(wall);
  for (const e of [-1, 1]) {
    const w = new T.Mesh(new T.PlaneGeometry(8, 5), worldMaterial(T, 'sidewall', 'c = mix( vec3( 0.62, 0.83, 0.80 ), vec3( 0.55, 0.78, 0.76 ), aa( 0.0, sin( q.z * 18.0 ) ) );'));
    w.position.set(0.4 + e * 3.1, 1.5, 1);
    w.rotation.y = (-e * Math.PI) / 2;
    root.add(w);
  }
  const floor = new T.Mesh(new T.PlaneGeometry(9, 9), worldMaterial(T, 'kitchenfloor', 'vec2 i = floor( p / 0.4 ); c = mix( vec3( 0.95, 0.90, 0.80 ), vec3( 0.80, 0.36, 0.28 ), mod( i.x + i.y, 2.0 ) );'));
  floor.rotation.x = -Math.PI / 2;
  floor.position.set(0.4, -0.9, 2);
  root.add(floor);

  // shelf of the start
  const a0 = S.run('A')[0].c;
  s.add(rbox(0.5, 0.022, 0.3, 0.005), K.wood2, [a0[0] + 0.13, a0[1] - 0.045, a0[2] - 0.2]);
  for (const x of [-0.06, 0.3]) rod(s, [a0[0] + x, a0[1] - 0.03, -1.74], [a0[0] + x, a0[1] - 0.05, a0[2] - 0.04], 0.01, K.steel2);
  for (const u of [0.04, 0.4]) for (const e of [-1, 1]) {
    const p = runPoint(S.run('A'), u, e * 0.08, -0.006);
    rod(s, p, [p[0], a0[1] - 0.06 - (e > 0 ? 0.0 : 0), p[2]], 0.005, K.steel2);
    if (e > 0) rod(s, [p[0], p[1] - 0.01, p[2]], [p[0], 0, p[2]], 0.0085, K.steel, 14);
  }
  [[-0.06, K.red, K.yellow], [0.03, K.yellow, K.teal], [0.12, K.green, K.red], [0.21, K.purple, K.orange]].forEach(([x, c, l], i) => jar(s, null, [a0[0] + x, a0[1] - 0.034, a0[2] - 0.23], c, l, 0.95 + (i % 2) * 0.2));
  S.start(K.red, PAL.white, { wall: K.teal });

  // ---------------------------------------------------------------- toaster on a microwave oven
  {
    const [x, y, z] = at;
    const t1 = y + 0.024;
    const t0 = 0.4;
    const l = SLOT.l + 0.09;
    s.add(rbox(0.128, t1 - t0 - 0.015, l, 0.022), K.red, [x - 0.006, (t1 + t0) / 2, z]);
    for (const e of [-1, 1]) {
      s.add(rbox(0.134, t1 - t0 - 0.06, 0.02, 0.009), K.steel, [x - 0.006, (t1 + t0) / 2 - 0.005, z + e * (l / 2)]);
      s.add(rbox(0.05, 0.016, 0.03, 0.005), K.dark, [x - 0.006, t0 + 0.004, z + e * 0.09]);
    }
    s.add(rbox(0.012, 0.09, 0.012, 0.004), K.dark, [x + 0.02, t0 + 0.13, z + l / 2 + 0.008]);
    const lever = S.part((t) => t.add(rbox(0.04, 0.016, 0.03, 0.006), K.yellow));
    every.push((t) => lever.position.set(x + 0.02, t0 + 0.1 + 0.07 * smooth((t - POP) / 0.06), z + l / 2 + 0.022));
    for (let i = 0; i < 3; i++) s.add(cyl(T, 0.013, 0.013, 0.01, 22), [K.yellow, PAL.white, K.teal][i], [x - 0.045 + 0.0 * i, t0 + 0.06 + i * 0.04, z + l / 2 + 0.012], [Math.PI / 2, 0, 0]);
    // the slot: metal cheeks (as high as the physics needs at the back, low in front)
    for (const q of S.fixed('slotwall')) {
      for (let i = 0; i < 8; i++) s.add(rbox(0.004, q.half[1] * 2, 0.005, 0.0015), K.steel2, q.pos.map((v, k) => v + (k === 2 ? ((i + 0.5) / 8 - 0.5) * q.half[2] * 2 : 0)), q.quat);
      s.add(rbox(0.006, 0.006, q.half[2] * 2, 0.002), K.steel, [q.pos[0] + Math.sin(SLOT.lean * DEG) * q.half[1], q.pos[1] + Math.cos(SLOT.lean * DEG) * q.half[1], q.pos[2]]);
    }
    const hot = new T.Mesh(rbox(SLOT.w + 0.008, 0.004, SLOT.l + 0.008, 0.001), toon(T, { color: 0xff6a2a, glow: 'totalEmissiveRadiance += diffuseColor.rgb * 0.7;' }));
    hot.position.set(x, t1 + 0.0005, z);
    root.add(hot);
    // the toast under the marbles
    S.moving(S.mover('toast').pose, (t) => {
      const h = 0.1;
      t.add(rbox(SLOT.w * 0.8, h, SLOT.l - 0.012, 0.012), K.crust, [0, -h / 2 - 0.001, 0]);
      for (const e of [-1, 1]) t.add(rbox(0.002, h - 0.02, SLOT.l - 0.034, 0.001), K.toast, [e * (SLOT.w * 0.4 + 0.0002), -h / 2 - 0.001, 0]);
      for (const e of [-1, 1]) t.add(rbox(0.004, 0.012, SLOT.l, 0.0015), K.crust, [e * (SLOT.w / 2 + 0.001), 0.002, 0]);
      t.add(rbox(SLOT.w, 0.004, SLOT.l, 0.0015), K.toast, [0, -0.0024, 0]);
    });
    // microwave
    const W = 0.46;
    s.add(rbox(W, t0 - 0.02, 0.42, 0.02), PAL.white, [x - 0.1, t0 / 2, z]);
    s.add(rbox(W * 0.66, t0 * 0.66, 0.01, 0.012), K.dark, [x - 0.165, t0 / 2, z + 0.211]);
    s.add(rbox(W * 0.58, t0 * 0.54, 0.012, 0.01), 0xffb85a, [x - 0.165, t0 / 2, z + 0.212]);
    s.add(cyl(T, 0.085, 0.085, 0.008, 34), PAL.white, [x - 0.165, t0 * 0.3, z + 0.214], [0.25, 0, 0], [1, 1, 0.2]);
    s.add(ball(T, 0.06, 24), 0xc9803e, [x - 0.165, t0 * 0.45, z + 0.212], null, [1.2, 1, 0.15]);
    for (let i = 0; i < 6; i++) s.add(cyl(T, 0.013, 0.013, 0.01, 18), [K.red, K.yellow, K.teal][i % 3], [x + 0.055 + (i % 2) * 0.04, t0 * 0.72 - (i >> 1) * 0.05, z + 0.212], [Math.PI / 2, 0, 0]);
    s.add(rbox(0.085, 0.034, 0.008, 0.004), 0x9af0b0, [x + 0.075, t0 * 0.84, z + 0.212]);
  }
  // steam and crumbs when it pops
  {
    const mat = S.flat;
    const bits = Array.from({ length: 22 }, (_, i) => ({ m: S.part((t) => t.add(rbox(0.005, 0.004, 0.006, 0.001), i % 2 ? K.toast : K.crust), mat), i }));
    every.push((t) => {
      const u = t - POP;
      for (const { m, i } of bits) {
        m.visible = u > 0 && u < 0.9;
        if (!m.visible) continue;
        m.position.set(at[0] + (0.1 + 0.5 * Math.abs(Math.sin(i * 3.1))) * (i % 2 ? 1 : -0.4) * u, at[1] + 0.05 + (1 + 0.7 * Math.abs(Math.sin(i * 1.7))) * u - 4.9 * u * u, at[2] + (((i * 0.618) % 1) - 0.5) * 0.24 * (1 + u));
        m.rotation.set(u * 9 + i, u * 7, i);
      }
    });
  }

  // ---------------------------------------------------------------- cutters, rolling pin, chef
  S.fixed('cutter').forEach((q, i) => {
    const m = S.part((t) => {
      const c = [K.red, K.teal, K.yellow, K.blue, K.green][i % 5];
      t.add(cyl(T, q.r, q.r, 0.018, i % 2 ? 24 : 6), c, [0, 0.009, 0]);
      t.add(cyl(T, q.r * 1.12, q.r * 1.12, 0.0035, 24), K.steel, [0, 0.0185, 0]);
      t.add(new T.TorusGeometry(q.r * 0.55, 0.0024, 8, 20, Math.PI), K.steel, [0, 0.02, 0]);
    });
    S.place(m, q);
    S.jolt(m, q.id);
  });
  const pin = S.mover('pin');
  S.moving(pin.pose, (t) => {
    const w = PIN.w;
    t.add(cyl(T, PIN.r, PIN.r, w, 34), K.wood, [0, 0, 0], [Math.PI / 2, 0, 0]);
    for (const e of [-1, 1]) {
      t.add(cyl(T, PIN.r * 1.01, PIN.r * 1.01, 0.012, 34), K.red, [0, 0, e * w * 0.38], [Math.PI / 2, 0, 0]);
      t.add(cyl(T, 0.0095, 0.0095, 0.06, 18), K.red, [0, 0, e * (w / 2 + 0.03)], [Math.PI / 2, 0, 0]);
    }
    for (let i = 0; i < 3; i++) t.add(rbox(0.003, 0.004, w * 0.6, 0.001), K.wood2, [Math.cos(i * 2.1) * PIN.r, Math.sin(i * 2.1) * PIN.r, 0], [0, 0, i * 2.1]);
  });
  {
    // he stands behind the worktop, leans over the pin, then watches the marbles
    const C = [0.34, 1.08, -1.3];
    const body = S.part((t) => {
      t.add(ball(T, 0.24, 34), PAL.white, [0, -0.42, 0], null, [1, 1.25, 0.72]);
      t.add(cyl(T, 0.1, 0.13, 0.05, 30), K.red, [0, -0.145, 0.01]);
      t.add(ball(T, 0.03, 16), K.red, [0, -0.17, 0.11], null, [1.5, 0.9, 0.7]);
      for (const e of [-1, 1]) for (let i = 0; i < 4; i++) t.add(ball(T, 0.012, 12), K.yellow, [e * 0.045, -0.26 - i * 0.075, 0.145 + i * 0.008]);
    });
    const head = S.part(chefHead);
    const arms = [-1, 1].map(() => S.hose(18, (u) => 0.05 - 0.018 * u, (u) => (u > 0.86 ? 0xffc9a0 : 0xffffff), S.flat, 16));
    const hands = [-1, 1].map(() => S.part((t) => {
      t.add(ball(T, 0.027, 20), 0xffc9a0);
      for (let i = 0; i < 4; i++) t.add(ball(T, 0.0105, 12), 0xffc9a0, [0.012, -0.015, (i - 1.5) * 0.013]);
    }));
    every.push((t) => {
      const p = pin.pose(t).pos;
      const free = smooth((t - POP - 4) / 0.8); // lets the pin go
      const sway = 0.02 * Math.sin(t * 1.7);
      const lean = smooth((t - POP - 0.4) / 0.6) * (1 - free);
      const c = [C[0] + sway, C[1] + 0.012 * Math.sin(t * 3.4) - 0.03 * lean, C[2] + 0.1 * lean];
      body.position.set(...c);
      head.position.set(c[0], c[1], c[2] + 0.05);
      const aim = t < POP + 0.5 ? at : t < POP + 4 ? p : t < DROP ? bowl.center : t < FLIP + 1 ? pan : [0.8, 0.1, 0.17];
      const yaw = Math.atan2(aim[0] - c[0], aim[2] - c[2] + 0.5);
      head.rotation.set(0.42 + 0.05 * Math.sin(t * 2.3), yaw, 0.07 * Math.sin(t * 2.9));
      [-1, 1].forEach((e, i) => {
        const on = [p[0], p[1] + 0.004, p[2] + e * (PIN.w / 2 + 0.034)];
        const away = [c[0] + e * 0.34, c[1] - 0.16 + 0.08 * Math.sin(t * 4 + i * 2), c[2] + 0.34];
        const h = on.map((v, k) => v + (away[k] - v) * free);
        hands[i].position.set(...h);
        const sh = [c[0] + e * 0.19, c[1] - 0.25, c[2] + 0.06];
        const el = [(sh[0] + h[0]) / 2 + e * 0.16, (sh[1] + h[1]) / 2 - 0.07, (sh[2] + h[2]) / 2 + 0.02];
        arms[i].update((u) => sh.map((v, k) => (1 - u) ** 2 * v + 2 * u * (1 - u) * el[k] + u * u * h[k]));
      });
    });
  }
  S.supports('B', 0.17, (p, q, i) => {
    const r = 0.026;
    const n = Math.max(1, Math.round(p[1] / 0.085));
    for (let k = 0; k < n; k++) tin(s, [p[0], (p[1] / n) * k, p[2]], r, p[1] / n - 0.001, [K.red, K.green, K.yellow, K.blue, K.orange][(k + i * 2 + 20) % 5]);
  }, { taken: (x, z) => x < 0.16 || (Math.hypot(x - bowl.center[0], z - bowl.center[2]) < 0.2 && z > -0.66), inset: 0.03 });

  // ---------------------------------------------------------------- mixer and its bowl
  {
    const c = bowl.center;
    const fy = funnelShape(bowl);
    const prof = [];
    for (let i = 0; i <= 34; i++) {
      const u = i / 34;
      const r = bowl.R - (bowl.R - bowl.rh) * (1 - (1 - u) * (1 - u));
      prof.push({ r, y: fy(r) });
    }
    const low = 0.014; // the wall is low in the picture
    const inn = [{ r: bowl.R, y: low }, ...prof, { r: bowl.rh, y: fy(bowl.rh) - bowl.tube }];
    const batter = worldMaterial(T, 'batter', `
      vec2 k = p - vec2( ${c[0].toFixed(4)}, ${c[2].toFixed(4)} ); float r = length( k );
      float sp = atan( k.y, k.x ) * 3.0 / 6.2831853 + r * 14.0 - uTime * 0.9;
      c = mix( vec3( 1.0, 0.88, 0.62 ), vec3( 0.98, 0.76, 0.42 ), aa( 0.25, abs( fract( sp ) - 0.5 ) ) );
      c = mix( vec3( 0.50, 0.24, 0.16 ), c, aa( ${(bowl.rh + 0.001).toFixed(4)}, r ) );
      if ( r > ${(bowl.R - 0.012).toFixed(4)} ) c = vec3( 0.78, 0.92, 0.95 );`, { side: T.DoubleSide, gloss: 0.5 });
    const m = new T.Mesh(S.geom(lathe(c, inn, 80)), batter);
    m.receiveShadow = true;
    root.add(m);
    const out = [{ r: bowl.R + 0.007, y: low }, ...prof.map((q) => ({ r: q.r + 0.007, y: q.y - 0.006 })), { r: 0.034, y: fy(bowl.rh) - bowl.tube }];
    root.add(S.shadowy(new T.Mesh(S.geom(lathe(c, out, 60, { outward: true })), toon(T, { color: K.teal, gloss: 0.9 }))));
    s.add(new T.TorusGeometry(bowl.R + 0.003, 0.0052, 10, 70), PAL.white, [c[0], c[1] + low, c[2]], [Math.PI / 2, 0, 0]);
    // legs carry the bowl, the body of the mixer stands behind
    for (const a of [0.6, 2.54, -0.9, -2.24]) {
      const r = bowl.R - 0.004;
      rod(s, [c[0] + Math.cos(a) * r, c[1] + 0.004, c[2] + Math.sin(a) * r], [c[0] + Math.cos(a) * (r + 0.03), 0, c[2] + Math.sin(a) * (r + 0.03)], 0.007, K.steel2);
    }
    const back = c[2] - bowl.R - 0.1;
    s.add(rbox(0.13, c[1] + 0.2, 0.1, 0.03), K.pink, [c[0] + 0.1, (c[1] + 0.2) / 2, back]);
    s.add(rbox(0.2, 0.03, 0.16, 0.012), K.pink, [c[0] + 0.1, 0.015, back]);
    const hy = c[1] + 0.225;
    s.add(ball(T, 0.06, 28), K.pink, [c[0] + 0.09, hy, back + 0.01], null, [1.1, 0.85, 1.2]);
    rod(s, [c[0] + 0.09, hy, back], [c[0], hy, c[2] - 0.01], 0.034, K.pink, 22);
    s.add(ball(T, 0.04, 22), K.pink, [c[0], hy, c[2]], null, [1, 0.85, 1]);
    s.add(cyl(T, 0.02, 0.016, 0.04, 20), K.steel, [c[0], hy - 0.045, c[2]]);
    s.add(cyl(T, 0.013, 0.013, 0.01, 18), K.yellow, [c[0] + 0.1, hy - 0.05, back + 0.052], [Math.PI / 2, 0, 0]);
    const wy = course.wy;
    S.moving(S.mover('whisk').pose, (t) => {
      const H = hy - wy - 0.06;
      t.add(cyl(T, 0.005, 0.005, 0.06, 12), K.steel, [0, H - 0.02, 0]);
      for (let i = 0; i < 6; i++) {
        const a = (i * Math.PI) / 3;
        const p = (u) => [Math.cos(a) * WHISK.r * Math.sin(Math.min(1, u * 1.25) * Math.PI * 0.5) * (u > 0.8 ? 1 : 1), H - (H - 0.006) * u, Math.sin(a) * WHISK.r * Math.sin(Math.min(1, u * 1.25) * Math.PI * 0.5)];
        for (let k = 0; k < 9; k++) rod(t, p(k / 9), p((k + 1) / 9), i % 2 ? 0.0022 : 0.0036, K.steel, 8);
      }
    });
    S.moving(S.mover('plug').pose, (t) => {
      t.add(cyl(T, bowl.rh - 0.0015, bowl.rh - 0.004, 0.008, 26), K.red);
      rod(t, [0, -0.004, 0.02], [0, -0.004, 0.075], 0.004, K.red);
      t.add(ball(T, 0.008, 14), K.yellow, [0, -0.004, 0.078]);
    });
  }

  // ---------------------------------------------------------------- spaghetti on forks, pan on the stove
  S.supports('C', 0.12, (p, q, i) => {
    rod(s, [p[0], p[1] - 0.03, p[2]], [p[0], 0, p[2]], 0.0048, K.steel);
    s.add(rbox(0.03, 0.008, 0.005, 0.002), K.steel, [p[0], p[1] - 0.03, p[2]]);
    for (const e of [-1, 0, 1]) s.add(rbox(0.0035, 0.03, 0.004, 0.001), K.steel, [p[0] + e * 0.012, p[1] - 0.014, p[2]]);
    void i;
  }, { taken: (x, z) => Math.hypot(x - pan[0], z - pan[2]) < 0.13 || Math.hypot(x - bowl.center[0], z - bowl.center[2]) < 0.04 });
  {
    const [x, y, z] = pan;
    const h = y - 0.05;
    s.add(rbox(0.36, h - 0.02, 0.34, 0.016), PAL.white, [x - 0.02, (h - 0.02) / 2, z - 0.02]);
    s.add(rbox(0.35, 0.008, 0.33, 0.003), K.dark, [x - 0.02, h - 0.018, z - 0.02]);
    for (let i = 0; i < 4; i++) s.add(cyl(T, 0.016, 0.016, 0.018, 22), i % 2 ? K.yellow : K.red, [x - 0.14 + i * 0.08, h * 0.6, z + 0.155], [Math.PI / 2, 0, 0]);
    for (let i = 0; i < 4; i++) s.add(rbox(0.1, 0.006, 0.008, 0.002), K.steel2, [x + Math.cos(i * 1.571) * 0.075, h - 0.002, z + Math.sin(i * 1.571) * 0.075], [0, -i * 1.571, 0]);
    const flames = Array.from({ length: 14 }, (_, i) => {
      const m = S.part((t) => {
        t.add(cyl(T, 0.0004, 0.0085, 0.03, 10), 0x4aa8ff, [0, 0.015, 0]);
        t.add(cyl(T, 0.0004, 0.0045, 0.018, 8), 0xfff0a0, [0, 0.009, 0.002]);
      }, S.lit);
      const a = (i / 14) * 2 * Math.PI;
      m.position.set(x + Math.cos(a) * 0.055, h - 0.014, z + Math.sin(a) * 0.055);
      return { m, i };
    });
    every.push((t) => flames.forEach(({ m, i }) => m.scale.set(1, 0.8 + 0.3 * Math.sin(t * 13 + i * 2.1), 1)));
    S.moving(S.mover('pan').pose, (t) => {
      const R = Math.hypot(PAN.l, PAN.w) / 2 + 0.006;
      t.add(cyl(T, R, R * 0.92, 0.007, 50), K.dark, [0, -0.0075, 0]);
      t.add(new T.CylinderGeometry(R * 1.07, R, 0.022, 50, 1, true), 0x4a5166, [0, 0.005, 0]);
      t.add(new T.CylinderGeometry(R * 1.05, R * 0.98, 0.0218, 50, 1, true).scale(-1, 1, 1), 0x596178, [0, 0.005, 0]);
      t.add(new T.TorusGeometry(R * 1.06, 0.003, 8, 60), 0x6a738c, [0, 0.016, 0], [Math.PI / 2, 0, 0]);
      // pancake
      t.add(cyl(T, R * 0.93, R * 0.95, 0.004, 44), 0xf2b65a, [0, -0.0022, 0]);
      t.add(cyl(T, R * 0.84, R * 0.84, 0.0046, 44), 0xffd58a, [0, -0.0022, 0]);
      for (let i = 0; i < 12; i++) t.add(cyl(T, 0.004 + 0.004 * (i % 3), 0.004 + 0.004 * (i % 3), 0.005, 14), 0xe9a448, [Math.cos(i * 2.4) * R * 0.22 * Math.sqrt(i), -0.0022, Math.sin(i * 2.4) * R * 0.22 * Math.sqrt(i)]);
      // handle: to the left of the film = −z of the pan
      t.add(rbox(0.016, 0.012, 0.15, 0.005), K.red, [0, 0.006, -(R + 0.075)], [0.12, 0, 0]);
      t.add(cyl(T, 0.006, 0.006, 0.014, 14), K.steel, [0, 0.015, -(R + 0.135)]);
    });
  }

  // ---------------------------------------------------------------- finish
  S.supports('D', 0.1, (p, q, i) => {
    const n = Math.max(1, Math.round(p[1] / 0.024));
    for (let k = 0; k < n; k++) b.add(rbox(0.024, p[1] / n - 0.0006, 0.024, 0.003), k % 2 ? 0xffffff : 0xf3e6d0, [p[0], (p[1] / n) * (k + 0.5), p[2]], [0, 0.2 * Math.sin(k * 3 + i), 0]);
  }, { inset: 0.013 });
  S.finish({
    post: K.steel2, stop: K.red, guns: [K.yellow, K.teal],
    disc(t, r) {
      // a slice of orange
      t.add(cyl(T, r, r, 0.015, 40), K.orange, [0, 0.009, 0]);
      t.add(cyl(T, r * 0.9, r * 0.9, 0.0158, 40), K.cream, [0, 0.009, 0]);
      for (let i = 0; i < 8; i++) t.add(new T.CylinderGeometry(r * 0.76, r * 0.76, 0.0166, 10, 1, false, i * 0.7854 + 0.07, 0.65), 0xffa640, [0, 0.009, 0]);
    },
  });
  const pe = S.end.on(S.end.endS - 0.07, 0);
  s.add(cyl(T, 0.15, 0.1, 0.012, 60), PAL.white, [pe[0], 0.006, pe[2]]);
  s.add(new T.TorusGeometry(0.135, 0.0035, 8, 60), K.blue, [pe[0], 0.0115, pe[2]], [Math.PI / 2, 0, 0], [1, 1, 0.5]);
  // knife and fork beside the plate
  s.add(rbox(0.16, 0.005, 0.016, 0.002), K.steel, [pe[0] + 0.02, 0.003, pe[2] + 0.25]);
  s.add(rbox(0.09, 0.011, 0.019, 0.004), K.red, [pe[0] - 0.1, 0.0055, pe[2] + 0.25]);
  const people = S.crowd(16, (t, i) => veg(t, (i * 2 + (i >> 2)) % 5), { ground: (x, z) => (Math.hypot(x - pe[0], z - pe[2]) < 0.15 ? 0.012 : 0), side: 0.14 });

  // ---------------------------------------------------------------- what else stands about
  S.scatter.spots.push([at[0] - 0.1, at[2], 0.33], [bowl.center[0] + 0.05, bowl.center[2] - 0.1, 0.27], [pan[0] - 0.02, pan[2], 0.27], [pe[0], pe[2], 0.2], [pe[0] - 0.02, pe[2] + 0.25, 0.1], ...people.map(({ at: [x, z] }) => [x, z, 0.02]));
  const area = [-1.1, 1.9, -1.15, 0.62];
  const opt = { hides: o.hides };
  S.scatter(area, 4, 0.1, 0.12, (p, q, k) => {
    // bowl of fruit
    s.add(new T.CylinderGeometry(0.09, 0.05, 0.05, 36, 1, true), [K.blue, K.pink, K.teal, K.yellow][k], [p[0], 0.025, p[2]]);
    s.add(cyl(T, 0.086, 0.05, 0.046, 36), PAL.white, [p[0], 0.0235, p[2]]);
    for (let i = 0; i < 6; i++) fruit(s, [p[0] + Math.cos(i * 1.05) * (i ? 0.048 : 0), 0.036 + (i ? 0 : 0.02), p[2] + Math.sin(i * 1.05) * (i ? 0.048 : 0)], (i + k) % 3);
  }, opt);
  S.scatter(area, 9, 0.045, 0.16, (p, q, k) => bottle(s, p, [K.green, 0xb8452f, K.yellow, K.purple][k % 4], [K.yellow, K.red, K.dark][k % 3], 1 + 0.3 * q), opt);
  S.scatter(area, 10, 0.045, 0.1, (p, q, k) => jar(s, null, p, [K.red, K.orange, K.green, K.yellow, K.purple][k % 5], [K.teal, K.yellow, K.red][k % 3], 1 + 0.25 * q), opt);
  S.scatter(area, 6, 0.06, 0.06, (p, q, k) => {
    if (k % 2) {
      // cheese
      b.add(new T.CylinderGeometry(0.075, 0.075, 0.045, 3, 1, false, 0, 1.1), K.yellow, [p[0], 0.0225, p[2]], [0, q * 6, 0]);
      for (let i = 0; i < 4; i++) b.add(ball(T, 0.0075, 12), 0xf0a52a, [p[0] + 0.02 * Math.cos(i * 2 + q * 6), 0.045, p[2] + 0.02 * Math.sin(i * 2 + q * 6)], null, [1, 0.3, 1]);
    } else {
      // cup of tea
      s.add(cyl(T, 0.036, 0.028, 0.05, 30), [K.red, K.blue, K.teal][k >> 1], [p[0], 0.025, p[2]]);
      s.add(cyl(T, 0.032, 0.032, 0.002, 28), 0x9a5a2a, [p[0], 0.0505, p[2]]);
      s.add(new T.TorusGeometry(0.016, 0.0045, 8, 20), [K.red, K.blue, K.teal][k >> 1], [p[0] + 0.04, 0.028, p[2]]);
    }
  }, opt);
  S.scatter(area, 26, 0.03, 0.06, (p, q, k) => fruit(s, p, k % 4), opt);
  // clock, pans and a string of onions on the wall
  s.add(cyl(T, 0.2, 0.2, 0.04, 50), K.red, [-0.55, 1.45, -1.72], [Math.PI / 2, 0, 0]);
  s.add(cyl(T, 0.175, 0.175, 0.046, 50), PAL.white, [-0.55, 1.45, -1.72], [Math.PI / 2, 0, 0]);
  for (let i = 0; i < 12; i++) s.add(rbox(0.008, 0.026, 0.004, 0.001), K.dark, [-0.55 + Math.sin(i * 0.5236) * 0.15, 1.45 + Math.cos(i * 0.5236) * 0.15, -1.695], [0, 0, -i * 0.5236]);
  const hand = S.part((t) => t.add(rbox(0.008, 0.15, 0.004, 0.001), K.red, [0, 0.06, 0]));
  hand.position.set(-0.55, 1.45, -1.69);
  every.push((t) => (hand.rotation.z = -(Math.floor(t) + smooth((t % 1) * 6)) * 0.10472));
  rock(s, [0.75, 1.5, -1.66], [1.75, 1.5, -1.66], 0.014, K.red, PAL.white, 0.06);
  for (let i = 0; i < 4; i++) {
    const x = 0.87 + i * 0.25;
    const r = 0.06 + 0.016 * i;
    s.add(cyl(T, r, r * 0.9, 0.04, 34), [0xc97b4a, K.dark, 0xc97b4a, K.teal][i], [x, 1.22 - r, -1.68], [Math.PI / 2, 0, 0]);
    s.add(rbox(0.018, 0.24, 0.012, 0.004), K.dark, [x, 1.36, -1.67]);
  }
  void brickPillar;
  void sampleAt;
  void onRun;
  return S.done();
}
