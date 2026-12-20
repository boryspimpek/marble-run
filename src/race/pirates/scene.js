// The picture of the film "pirates": a bath full of water and foam in a tiled bathroom, a wooden pirate ship, a cannon
// on a sponge, an octopus, a whirlpool, rubber ducks.
import { createStage, runMaterial, worldMaterial } from '../kit/scene.js';
import { lathe, funnelShape, sampleAt, onRun, qmul, qaxis } from '../geometry.js';
import { toon, PAL, rbox } from '../toon.js';
import { cyl, ball, peg } from '../view/toys.js';
import { rod } from '../candy/toys.js';
import { duck } from '../sand/toys.js';
import { SHIP, GUN, BASKET, FIRE, EVERY, SHOTS } from './course.js';

export const LOOK = { background: 0xbfe6f2, sun: 2.2, shade: 0xb4cdf2, shadeK: 1.5 };
const C = { red: 0xf0443e, blue: 0x2f8ff0, yellow: 0xffc928, teal: 0x1fb5b0, orange: 0xff8a2b, pink: 0xff79b0, purple: 0x9560e6, green: 0x38b65a, wood: 0xb9774a, wood2: 0xd89a5f, dark: 0x343849, gold: 0xffc23a };
const MIX = [C.red, C.yellow, C.blue, C.green, C.orange, C.pink, C.purple, C.teal];

export function createMarbleScene(THREE, o) {
  const S = createStage(THREE, o, LOOK);
  const { b, s, course, root, every } = S;
  const T = THREE;
  const W = course.whirl;
  const Y = W.center[1]; // water
  const BATH = { x: [-0.62, 0.98], z: [-1.1, -0.062], rim: Y + 0.05 };
  const bx = (BATH.x[0] + BATH.x[1]) / 2;
  const bz = (BATH.z[0] + BATH.z[1]) / 2;
  const bw = BATH.x[1] - BATH.x[0];
  const bd = BATH.z[1] - BATH.z[0];

  // ---------------------------------------------------------------- slides
  const soap = runMaterial(T, 'soap', [0xffb6d5, 0xff8fbd, 0xffffff], `
    c = mix( uC1, uC2, 0.5 * aa( 0.0, sin( s * 52.0 + x * 30.0 ) ) );
    if ( inside ) { float n = noise2( vec2( s, x ) * 60.0 ); c = mix( c, uC3, aa( 0.72, n ) * 0.8 ); }
    if ( rim ) c = uC3;`, { gloss: 0.9 });
  const planks = runMaterial(T, 'deckwood', [0xdfa56a, 0xb9774a, 0x7c4a2e], `
    float i = floor( s / 0.022 ); float f = fract( s / 0.022 );
    c = mix( uC1, uC2, 0.5 * hash1( i ) );
    if ( inside ) c = mix( uC3, c, aa( 0.06, min( f, 1.0 - f ) ) ); else c = uC2;
    if ( rim ) c = uC3;`);
  const pipe = runMaterial(T, 'pipe', [0xeaf4fb, 0x57c3e8, 0xffc23a], `
    c = mix( uC1, uC2, aa( 0.0, sin( s * 6.2831853 / 0.09 ) ) * ( inside ? 0.35 : 1.0 ) );
    if ( inside ) c = mix( c, vec3( 1.0 ), 0.6 * ( 1.0 - aa( 0.06, abs( fract( ( s + abs( x ) * 0.8 ) / 0.1 ) - 0.5 ) ) ) );
    if ( rim ) c = uC3;`, { gloss: 0.8 });
  S.road('A', soap, { slide: 0.02 });
  S.road('B', planks, { bow: 0.02, narrow: 0.014, queue: 0.012 });
  S.road('C', soap, { chute: 0.014 });
  S.road('E', pipe, { pipe: 0.02, bend: 0.014 });
  for (const m of course.movers.filter((q) => q.look === 'sill')) S.moving(m.pose, (t) => t.add(rbox(...m.size, 0.0006), C.gold));

  // ---------------------------------------------------------------- the bath
  const white = 0xf7fbff;
  const t0 = 0.045;
  s.add(rbox(bw + 2 * t0, BATH.rim - 0.06, t0, 0.02), white, [bx, 0.06 + (BATH.rim - 0.06) / 2, BATH.z[1] + t0 / 2]);
  s.add(rbox(bw + 2 * t0, BATH.rim - 0.06, t0, 0.02), white, [bx, 0.06 + (BATH.rim - 0.06) / 2, BATH.z[0] - t0 / 2]);
  for (const e of [0, 1]) s.add(rbox(t0, BATH.rim - 0.06, bd + 2 * t0, 0.02), white, [BATH.x[e] + (e ? t0 / 2 : -t0 / 2), 0.06 + (BATH.rim - 0.06) / 2, bz]);
  s.add(rbox(bw + 0.02, 0.04, bd + 0.02, 0.01), white, [bx, 0.08, bz]);
  const R = 0.026;
  for (const e of [0, 1]) {
    s.add(cyl(T, R, R, bw + t0, 20), white, [bx, BATH.rim, BATH.z[e] + (e ? t0 / 2 : -t0 / 2)], [0, 0, Math.PI / 2]);
    s.add(cyl(T, R, R, bd + t0, 20), white, [BATH.x[e] + (e ? t0 / 2 : -t0 / 2), BATH.rim, bz], [Math.PI / 2, 0, 0]);
    for (const f of [0, 1]) {
      s.add(ball(T, R * 1.05, 18), white, [BATH.x[e] + (e ? t0 / 2 : -t0 / 2), BATH.rim, BATH.z[f] + (f ? t0 / 2 : -t0 / 2)]);
      s.add(ball(T, 0.045, 18), C.gold, [BATH.x[e] + (e ? -0.05 : 0.05), 0.042, BATH.z[f] + (f ? -0.02 : 0.02)]);
    }
  }
  // a line of waves on the front
  for (let i = 0; i < 24; i++) s.add(new T.TorusGeometry(0.026, 0.006, 8, 18, Math.PI), i % 2 ? C.blue : C.teal, [BATH.x[0] + 0.04 + (i * (bw - 0.08)) / 23, 0.25, BATH.z[1] + t0 + 0.0005], [0, 0, i % 2 ? Math.PI : 0], [1, 1, 0.5]);
  {
    const q = sampleAt(S.run('E'), 0.3);
    const z = BATH.z[1] + t0;
    s.add(new T.TorusGeometry(0.058, 0.01, 12, 34), C.gold, [q.c[0], q.c[1] + 0.02, z]);
    s.add(cyl(T, 0.056, 0.056, 0.003, 34), 0x1d2a40, [q.c[0], q.c[1] + 0.02, z + 0.0005], [Math.PI / 2, 0, 0]);
    for (let i = 0; i < 8; i++) s.add(ball(T, 0.0055, 10), 0xe09a22, [q.c[0] + Math.cos(i * 0.785) * 0.058, q.c[1] + 0.02 + Math.sin(i * 0.785) * 0.058, z + 0.009]);
  }
  // taps on the left end
  s.add(cyl(T, 0.016, 0.016, 0.16, 18), 0xd6dfe8, [BATH.x[0] + 0.02, BATH.rim + 0.07, -0.85]);
  s.add(cyl(T, 0.014, 0.014, 0.1, 18), 0xd6dfe8, [BATH.x[0] + 0.06, BATH.rim + 0.14, -0.85], [0, 0, Math.PI / 2]);
  s.add(cyl(T, 0.014, 0.018, 0.04, 18), 0xd6dfe8, [BATH.x[0] + 0.105, BATH.rim + 0.125, -0.85]);
  for (const e of [-1, 1]) {
    s.add(cyl(T, 0.02, 0.02, 0.014, 6), e > 0 ? C.red : C.blue, [BATH.x[0] + 0.0, BATH.rim + 0.06, -0.85 + e * 0.08]);
    s.add(cyl(T, 0.007, 0.007, 0.07, 10), 0xd6dfe8, [BATH.x[0] + 0.0, BATH.rim + 0.025, -0.85 + e * 0.08]);
  }

  // ---------------------------------------------------------------- water with a hole for the whirlpool
  {
    const sh = new T.Shape([[0, 0], [1, 0], [1, 1], [0, 1]].map(([u, v]) => new T.Vector2(BATH.x[0] + bw * u, -(BATH.z[0] + bd * v))));
    const hole = new T.Path();
    hole.absarc(W.center[0], -W.center[2], W.R, 0, Math.PI * 2, true);
    sh.holes.push(hole);
    const geo = new T.ShapeGeometry(sh, 60);
    geo.rotateX(-Math.PI / 2);
    const ship = course.ship.at;
    const water = new T.Mesh(geo, worldMaterial(T, 'bathwater', `
      vec2 k = p - vec2( ${W.center[0].toFixed(4)}, ${W.center[2].toFixed(4)} );
      float r = length( k );
      float n = noise2( p * 13.0 + vec2( uTime * 0.25, sin( uTime * 0.5 + p.x * 9.0 ) * 0.3 ) );
      c = mix( vec3( 0.14, 0.58, 0.90 ), vec3( 0.26, 0.70, 0.96 ), aa( 0.5, n ) );
      float l = abs( noise2( p * 21.0 - vec2( uTime * 0.3, uTime * 0.14 ) ) - 0.5 );
      c = mix( c, vec3( 0.80, 0.95, 1.0 ), 1.0 - aa( 0.022, l ) );
      float sp = atan( k.y, k.x ) * 4.0 / 6.2831853 + log( r * 60.0 ) * 1.4 + uTime * 0.9;
      c = mix( c, vec3( 0.93, 0.99, 1.0 ), ( 1.0 - aa( 0.12, abs( fract( sp ) - 0.5 ) ) ) * ( 1.0 - aa( ${(W.R + 0.06).toFixed(3)}, r ) ) );
      vec2 h = ( p - vec2( ${ship[0].toFixed(3)}, ${ship[2].toFixed(3)} ) ) * vec2( 0.62, 1.35 );
      float hr = length( h ) + 0.006 * sin( uTime * 3.0 + atan( h.y, h.x ) * 7.0 );
      c = mix( c, vec3( 0.95, 1.0, 1.0 ), 1.0 - aa( 0.008, abs( hr - 0.172 ) ) );`, { gloss: 0.3 }));
    water.position.y = Y;
    water.receiveShadow = true;
    root.add(water);
    const fy = funnelShape(W);
    const rs = [];
    for (let i = 0; i <= 40; i++) {
      const u = i / 40;
      const r = W.R - (W.R - W.rh) * (1 - (1 - u) * (1 - u));
      rs.push({ r, y: fy(r) });
    }
    rs.push({ r: W.rh, y: fy(W.rh) - W.tube });
    const whirl = new T.Mesh(S.geom(lathe(W.center, rs, 96)), worldMaterial(T, 'whirl', `
      vec2 k = p - vec2( ${W.center[0].toFixed(4)}, ${W.center[2].toFixed(4)} );
      float r = length( k );
      float sp = atan( k.y, k.x ) * 4.0 / 6.2831853 + log( r * 60.0 ) * 1.4 + uTime * 0.9;
      float arm = abs( fract( sp ) - 0.5 );
      c = mix( vec3( 0.06, 0.34, 0.70 ), vec3( 0.16, 0.60, 0.92 ), smoothstep( 0.03, 0.15, r ) );
      c = mix( c, c * 1.28, aa( 0.3, arm ) );
      c = mix( c, vec3( 0.93, 0.99, 1.0 ), 1.0 - aa( 0.1, arm ) );
      c = mix( vec3( 0.02, 0.09, 0.22 ), c, aa( 0.026, r ) );`, { side: T.DoubleSide }));
    whirl.receiveShadow = true;
    root.add(whirl);
  }
  // foam
  const foam = (x, z, n, r) => {
    for (let i = 0; i < n; i++) {
      const a = i * 2.4;
      const d = r * Math.sqrt(i / n);
      const q = r * (0.3 + 0.28 * Math.abs(Math.sin(i * 5.1 + x * 40)));
      const [px, pz] = [x + Math.cos(a) * d * 1.3, z + Math.sin(a) * d];
      if (px < BATH.x[0] + q || px > BATH.x[1] - q || pz < BATH.z[0] + q || pz > BATH.z[1] - q * 0.8) continue;
      s.add(ball(T, 1, 14), i % 4 ? 0xffffff : 0xe3f4ff, [px, Y + q * 0.25, pz], null, q);
    }
  };
  [[-0.55, -1.02, 14, 0.08], [-0.52, -0.2, 14, 0.075], [0.9, -1.02, 16, 0.09], [0.9, -0.14, 12, 0.06], [0.45, -1.03, 12, 0.06], [-0.1, -1.04, 12, 0.055], [-0.56, -0.62, 10, 0.055], [-0.3, -0.12, 9, 0.04], [0.62, -0.11, 8, 0.036], [0.93, -0.62, 8, 0.05], [0.24, -1.04, 8, 0.045]].forEach((q) => foam(...q));

  // ---------------------------------------------------------------- shelf with the start
  const a0 = S.run('A')[0].c;
  s.add(rbox(0.34, 0.02, 0.5, 0.005), 0xffffff, [a0[0] + 0.06, a0[1] - 0.026, a0[2] - 0.13]);
  for (const e of [-1, 1]) s.add(rbox(0.016, 0.1, 0.2, 0.005), C.gold, [a0[0] + 0.06 + e * 0.12, a0[1] - 0.08, -1.26]);
  const bottle = (x, y, z, c, c2, k = 1) => {
    s.add(cyl(T, 0.024 * k, 0.026 * k, 0.085 * k, 22), c, [x, y + 0.0425 * k, z]);
    s.add(cyl(T, 0.0265 * k, 0.0265 * k, 0.03 * k, 22), PAL.white, [x, y + 0.04 * k, z]);
    s.add(cyl(T, 0.011 * k, 0.022 * k, 0.014 * k, 20), c, [x, y + 0.092 * k, z]);
    s.add(cyl(T, 0.011 * k, 0.011 * k, 0.02 * k, 18), c2, [x, y + 0.108 * k, z]);
  };
  [[-0.07, C.teal, C.yellow], [0.01, C.pink, C.purple], [0.09, C.orange, C.blue], [0.17, C.green, C.red]].forEach(([x, c, d], i) => bottle(a0[0] + x - 0.02, a0[1] - 0.016, a0[2] - 0.25, c, d, 1 + 0.15 * (i % 2)));
  S.start(C.red, PAL.white, { wall: C.teal });
  // the slide hangs on chains of bubbles… and leans on a back brush
  for (const u of [0.5, 0.72, 0.92]) {
    const q = sampleAt(S.run('A'), u);
    rod(s, [q.c[0], q.c[1] - 0.01, q.c[2]], [q.c[0], Y - 0.02, q.c[2]], 0.009, u > 0.7 ? C.teal : C.purple, 14);
    s.add(ball(T, 0.016, 16), PAL.white, [q.c[0], q.c[1] - 0.016, q.c[2]]);
  }

  // ---------------------------------------------------------------- the ship
  const ship = S.mover('ship');
  {
    const { l, w, h, gap } = SHIP;
    const hull = new T.SphereGeometry(1, 40, 14, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2);
    S.moving(ship.pose, (t) => {
      t.add(hull, C.wood, [0.012, -0.004, 0], null, [l * 0.6, 0.1, w * 0.64]);
      t.add(new T.TorusGeometry(1, 0.035, 8, 60), C.gold, [0.012, -0.004, 0], [Math.PI / 2, 0, 0], [l * 0.6, w * 0.64, 0.16]);
      t.add(cyl(T, 1, 1, 0.004, 50), C.wood2, [0.012, -0.0045, 0], null, [l * 0.59, 1, w * 0.63]);
      for (let i = 0; i < 8; i++) t.add(rbox(l, 0.004, w / 8 - 0.0012, 0.0008), i % 2 ? 0xe4ad72 : 0xd99c5f, [0, -0.0021, ((i + 0.5) / 8 - 0.5) * w]);
      for (const e of [-1, 1]) {
        const z = e * (w / 2 + 0.002);
        t.add(rbox(l, 0.005, 0.006, 0.002), C.wood, [0, 0.0165, z]);
        for (let i = 0; i < 13; i++) t.add(cyl(T, 0.0022, 0.0022, 0.016, 8), PAL.white, [(i / 12 - 0.5) * (l - 0.01), 0.008, z]);
        const bw2 = (w - gap) / 2;
        t.add(rbox(bw2 * 1.5, 0.016, 0.005, 0.002), C.red, [l / 2 - bw2 * 0.52, 0.008, e * (gap / 2 + bw2 / 2)], [0, e * 0.768, 0]);
        // port holes
        for (let i = 0; i < 5; i++) t.add(new T.TorusGeometry(0.009, 0.003, 8, 18), C.gold, [(i - 2) * 0.072, -0.03, e * w * (0.6 - Math.abs(i - 2) * 0.035)], [e * 0.3, 0, 0]);
      }
      t.add(rbox(0.006, 0.02, w, 0.002), C.red, [-l / 2 - 0.003, -0.012, 0]);
      for (const q of ship.things) {
        if (!q.mast) {
          t.add(cyl(T, 0.0105, 0.0105, 0.024, 18), C.wood, [q.x, 0.012, q.z]);
          t.add(ball(T, 0.0132, 18), C.wood2, [q.x, 0.012, q.z], null, [1, 0.72, 1]);
          for (const y of [0.005, 0.019]) t.add(new T.TorusGeometry(0.0117, 0.0013, 6, 22), C.dark, [q.x, y, q.z], [Math.PI / 2, 0, 0]);
          continue;
        }
        const H = q.x > 0 ? 0.265 : 0.22;
        t.add(cyl(T, 0.0055, 0.009, H, 14), 0x8a5636, [q.x, H / 2, q.z]);
        const sail = (y, sw, sh2, c) => {
          t.add(cyl(T, 0.003, 0.003, sw * 1.12, 10), 0x8a5636, [q.x + 0.006, y + sh2 / 2 + 0.003, 0], [Math.PI / 2, 0, 0]);
          for (let i = 0; i < 5; i++) t.add(rbox(0.0035, sh2, sw / 5, 0.0015), i % 2 ? PAL.white : c, [q.x + 0.011 + 0.012 * Math.cos(((i - 2) / 2.6) * 1.2), y, ((i + 0.5) / 5 - 0.5) * sw], [0, -(i - 2) * 0.22, 0]);
        };
        sail(0.125, 0.12, 0.062, q.x > 0 ? C.red : C.teal);
        if (q.x > 0) sail(0.19, 0.085, 0.045, C.red);
        t.add(rbox(0.04, 0.024, 0.002, 0.0008), C.dark, [q.x - 0.022, H - 0.008, 0], [0, 0.15, 0]);
        t.add(ball(T, 0.0062, 12), PAL.white, [q.x - 0.022, H - 0.006, 0], null, [1, 1, 0.35]);
        for (const e of [-1, 1]) t.add(cyl(T, 0.001, 0.001, 0.02, 6), PAL.white, [q.x - 0.022, H - 0.013, 0], [0, 0, 1.57 + e * 0.5], [1.4, 1, 1.8]);
      }
      rod(t, [l * 0.52, -0.02, 0], [l * 0.72, 0.03, 0], 0.005, 0x8a5636, 10);
    });
  }

  // ---------------------------------------------------------------- pier, sponge, cannon
  S.supports('B', 0.1, (p) => rod(b, p, [p[0], Y - 0.05, p[2]], 0.006, C.wood, 10), { taken: (x, z) => Math.hypot(x - course.gun.lip[0], z - course.gun.lip[2]) < 0.07 || (x > -0.11 && z < -0.5) });
  const gun = course.gun;
  const G = GUN;
  {
    const m = gun.onGun(0.02, -0.02);
    const hs = 0.034;
    b.add(rbox(0.2, hs, 0.16, 0.014), 0xffd84f, [m[0] + 0.02, Y - 0.02 + hs / 2, m[2]]);
    for (let i = 0; i < 26; i++) b.add(ball(T, 0.005 + 0.004 * Math.abs(Math.sin(i * 3.3)), 10), 0xe5b32e, [m[0] + 0.02 + Math.sin(i * 7.7) * 0.09, Y + 0.001 + 0.009 * Math.abs(Math.sin(i * 2.9)), m[2] + 0.0795], null, [1, 1, 0.25]);
    const q = new T.Quaternion(...gun.quat).multiply(new T.Quaternion().setFromAxisAngle(new T.Vector3(0, 0, 1), -Math.PI / 2));
    const tube = (u0, u1, r0, r1, c) => s.add(cyl(T, r1, r0, u1 - u0, 30), c, gun.onGun((u0 + u1) / 2, 0), q);
    tube(G.open + 0.004, G.l - 0.006, 0.0225, 0.0195, C.dark);
    tube(G.l - 0.016, G.l, 0.0235, 0.0245, C.gold);
    tube(G.open + 0.002, G.open + 0.01, 0.0245, 0.0245, C.gold);
    tube(G.l - 0.001, G.l + 0.0006, 0.0165, 0.0165, 0x0d0f18);
    for (const e of [-1, 1]) {
      s.add(rbox(0.06, 0.03, 0.005, 0.002), C.dark, gun.onGun(0.012, -0.006, e * 0.0165), gun.quat);
      const c = gun.onGun(0.03, -0.028, e * 0.034);
      s.add(new T.TorusGeometry(0.022, 0.0045, 10, 28), C.red, c);
      for (let i = 0; i < 3; i++) s.add(rbox(0.042, 0.005, 0.004, 0.001), C.gold, c, [0, 0, (i * Math.PI) / 3]);
      s.add(cyl(T, 0.006, 0.006, 0.008, 14), C.gold, c, [Math.PI / 2, 0, 0]);
    }
    s.add(rbox(0.06, 0.005, 0.034, 0.002), C.dark, gun.onGun(0.012, -0.0165), gun.quat);
    S.moving(S.mover('piston').pose, (t) => t.add(rbox(0.024, 0.024, 0.024, 0.003), C.red));
    // soap bubbles instead of smoke
    const mat = toon(T, { gloss: 1, transparent: true, opacity: 0.75, color: 0xeaf8ff });
    const tip = gun.onGun(G.l, 0);
    const puffs = Array.from({ length: 14 }, (_, i) => {
      const k = new T.Mesh(ball(T, 1, 18), mat);
      root.add(k);
      S.noInk.push(k);
      return { k, i };
    });
    every.push((t) => {
      const n = Math.floor((t - FIRE) / EVERY);
      const u = t - FIRE - Math.max(0, Math.min(SHOTS - 1, n)) * EVERY;
      for (const { k, i } of puffs) {
        const a = u - 0.03;
        k.visible = t > FIRE && a > 0 && a < 1.1;
        if (!k.visible) continue;
        const sp = 0.05 + 0.2 * (1 - Math.exp(-a * (3 + (i % 5))));
        const w = i * 2.4 + n;
        k.position.set(tip[0] + gun.ax[0] * sp * 0.6 + Math.cos(w) * sp * 0.28, tip[1] + gun.ax[1] * sp * 0.5 + a * 0.05 + Math.sin(w) * sp * 0.2, tip[2] + Math.sin(w * 1.7) * sp * 0.3);
        k.scale.setScalar((0.007 + 0.0035 * (i % 4)) * Math.min(1, a * 10) * (1 - smooth01((a - 0.75) / 0.35)));
      }
    });
  }
  // life ring at the top of the flight
  {
    const i = 7;
    const p = gun.arc[i];
    const a = Math.atan2(gun.arc[i + 1][1] - gun.arc[i - 1][1], gun.arc[i + 1][0] - gun.arc[i - 1][0]);
    for (let k = 0; k < 8; k++) s.add(new T.TorusGeometry(0.05, 0.0115, 14, 12, Math.PI / 4), k % 2 ? PAL.white : C.red, p, qmul(qaxis([0, 0, 1], a), qmul(qaxis([0, 1, 0], Math.PI / 2), qaxis([0, 0, 1], (k * Math.PI) / 4))));
    rod(s, [p[0], p[1] - 0.06, p[2]], [p[0], Y - 0.04, p[2]], 0.0065, C.blue, 14);
    s.add(cyl(T, 0.05, 0.06, 0.02, 28), C.yellow, [p[0], Y + 0.006, p[2]]);
  }

  // ---------------------------------------------------------------- octopus
  const O = [course.baskets[0].at[0] + 0.33, Y, course.baskets[0].at[2] + 0.02];
  {
    const skin = 0xa765e8;
    const pale = 0xf3c9ff;
    const face = -0.75; // towards the cannon and us
    const body = S.part((t) => {
      t.add(ball(T, 0.09, 36), skin, [0, 0.115, 0], null, [1, 1.12, 1]);
      t.add(ball(T, 0.085, 30), skin, [0, 0.03, 0], null, [1.15, 0.7, 1.15]);
      t.at([0, 0.115, 0], [0, face, 0], 1, () => {
        for (const e of [-1, 1]) {
          t.add(ball(T, 0.027, 24), PAL.white, [e * 0.033, 0.02, 0.076]);
          t.add(ball(T, 0.0135, 18), 0x1c1c2c, [e * 0.031, 0.02, 0.0945]);
          t.add(ball(T, 0.0045, 10), PAL.white, [e * 0.031 + 0.004, 0.026, 0.1065]);
          t.add(ball(T, 0.013, 14), 0xff8fc0, [e * 0.056, -0.02, 0.07], null, [1, 0.6, 0.5]);
          t.add(rbox(0.03, 0.006, 0.008, 0.003), 0x7a3fc0, [e * 0.034, 0.054, 0.08], [0, 0, e * 0.25]);
        }
        t.add(new T.TorusGeometry(0.018, 0.004, 8, 20, Math.PI), 0x4d2286, [0, -0.012, 0.0905], [0, 0, Math.PI]);
        // a captain's hat
        t.add(cyl(T, 0.05, 0.062, 0.03, 30), C.dark, [0, 0.108, 0]);
        t.add(ball(T, 0.062, 24), C.dark, [0, 0.114, 0], null, [1.5, 0.45, 0.62]);
        t.add(ball(T, 0.013, 14), PAL.white, [0, 0.116, 0.04], null, [1, 1, 0.4]);
        t.add(rbox(0.15, 0.005, 0.07, 0.002), C.gold, [0, 0.094, 0], null, [1, 1, 1]);
      });
      for (let i = 0; i < 9; i++) t.add(ball(T, 0.007 + 0.004 * (i % 3), 12), pale, [Math.cos(i * 2.2 + 2.4) * 0.083, 0.13 + 0.05 * Math.sin(i * 1.7), Math.sin(i * 2.2 + 2.4) * 0.083], null, [0.8, 1, 0.8]);
    });
    body.position.set(...O);
    every.push((t) => {
      const k = Math.sin(t * 2.6);
      body.position.y = O[1] + 0.006 * k;
      body.scale.set(1 - 0.02 * k, 1 + 0.03 * k, 1 - 0.02 * k);
    });
    const tone = (u, v) => (v > 0.6 && v < 0.9 ? pale : skin);
    const bend = (p0, p1, p2, p3) => (u) => {
      const w = 1 - u;
      return p0.map((_, i) => w * w * w * p0[i] + 3 * w * w * u * p1[i] + 3 * w * u * u * p2[i] + u * u * u * p3[i]);
    };
    const taper = (u) => 0.019 * (1 - u) + 0.0085;
    course.baskets.forEach((k, i) => {
      const arm = S.hose(26, taper, tone);
      every.push((t) => {
        const p = k.pose(t).pos;
        const up = new T.Vector3(0, -1, 0).applyQuaternion(new T.Quaternion(...k.pose(t).quat));
        const hold = [p[0] + up.x * 0.007, p[1] + up.y * 0.007, p[2] + up.z * 0.007];
        const r = i ? 0.05 : -0.02;
        arm.update(bend([O[0] - 0.05, Y + 0.03, O[2] + r], [O[0] - 0.12, Y + 0.0, O[2] + r * 2], [hold[0] + up.x * 0.06 + 0.06, hold[1] + up.y * 0.07, hold[2] + up.z * 0.06], hold));
      });
    });
    [[0.9, 0], [2.0, 1], [-0.6, 2], [3.2, 3]].forEach(([a, i]) => {
      const arm = S.hose(22, (u) => 0.017 * (1 - u) + 0.004, tone);
      every.push((t) => {
        const w = Math.sin(t * 1.7 + i * 1.9);
        const [cx, cz] = [Math.cos(a), Math.sin(a) * 0.8];
        const q = [O[0] + cx * 0.15, O[2] + cz * 0.15];
        arm.update(bend([O[0] + cx * 0.06, Y, O[2] + cz * 0.06], [q[0] + cx * 0.03, Y - 0.05, q[1] + cz * 0.03], [q[0] + cx * 0.04, Y + 0.14, q[1] + cz * 0.04 + w * 0.02], [q[0] - cx * 0.05 + w * 0.03, Y + 0.12 + 0.02 * w, q[1] - cz * 0.04]));
      });
    });
    const Q = BASKET;
    course.baskets.forEach((k, i) =>
      S.moving(k.pose, (t) => {
        const l = i ? 0.14 : Q.l;
        const c = i ? C.orange : C.teal;
        t.add(rbox(l + 0.004, 0.005, Q.w + 0.004, 0.002), c, [0, -0.0028, 0]);
        for (const [y, hh] of [[0.008, 0.016], [0.03, 0.005], [0.052, 0.007]]) {
          for (const e of [-1, 1]) {
            t.add(rbox(l + 0.01, hh, 0.005, 0.002), y > 0.05 ? PAL.white : c, [0, y, e * (Q.w / 2 + 0.002)]);
            t.add(rbox(0.005, hh, Q.w + 0.008, 0.002), y > 0.05 ? PAL.white : c, [e * (l / 2 + 0.002), y, 0]);
          }
        }
        for (const e of [-1, 1]) {
          for (let j = 0; j <= 6; j++) t.add(rbox(0.005, 0.05, 0.004, 0.0015), c, [(j / 6 - 0.5) * l, 0.026, e * (Q.w / 2 + 0.002)]);
          for (let j = 0; j <= 5; j++) t.add(rbox(0.004, 0.05, 0.005, 0.0015), c, [e * (l / 2 + 0.002), 0.026, (j / 5 - 0.5) * Q.w]);
        }
      }));
  }
  // the chute stands on two tooth brushes
  for (const [u, x, c] of [[0.02, -0.06, C.blue], [0.02, 0.06, C.pink]]) {
    const p = onRun(S.run('C'), u, x, -0.008).pos;
    rod(s, p, [p[0] + 0.01, Y - 0.04, p[2]], 0.006, c, 12);
  }

  // ---------------------------------------------------------------- finish on the bath mat
  S.finish({
    post: C.wood, stop: C.red, guns: [C.teal, C.pink], ground: () => 0.012,
    disc(t, r) {
      // a ship's wheel
      t.add(cyl(T, r, r, 0.014, 40), C.wood, [0, 0.009, 0]);
      t.add(new T.TorusGeometry(r * 0.86, 0.004, 8, 34), C.gold, [0, 0.017, 0], [Math.PI / 2, 0, 0]);
      for (let i = 0; i < 4; i++) t.add(rbox(r * 1.9, 0.005, 0.006, 0.002), C.wood2, [0, 0.0185, 0], [0, (i * Math.PI) / 4, 0]);
      t.add(ball(T, 0.0085, 16), C.gold, [0, 0.02, 0], null, [1, 0.6, 1]);
    },
  });
  // little barrels carry the last pieces
  S.supports('E', 0.09, (p, q, i) => {
    if (p[1] < 0.03) return;
    b.add(cyl(T, 0.013, 0.013, p[1] - 0.01, 16), i % 3 ? C.wood2 : C.wood, [p[0], 0.01 + (p[1] - 0.01) / 2, p[2]]);
    b.add(cyl(T, 0.0145, 0.0145, 0.006, 16), C.dark, [p[0], p[1] * 0.6, p[2]]);
  }, { taken: (x, z) => z < BATH.z[1] + t0 + 0.02, inset: 0.012 });
  S.crowd(16, (t, i) => {
    if (i % 4 === 3) return peg(t, [0, 0, 0], MIX[(i * 3) % 8], 0, 1.15);
    t.at([0, 0, 0], null, 0.95, () => {
      duck(t, MIX[(i * 5 + 1) % 8]);
      if (i % 2) {
        t.add(ball(T, 0.0115, 16), C.dark, [0, 0.047, 0.006], null, [1.35, 0.42, 0.8]);
        t.add(ball(T, 0.003, 8), PAL.white, [0, 0.049, 0.0145], null, [1, 1, 0.5]);
      }
    });
  }, { ground: () => 0.012 });

  // ---------------------------------------------------------------- floating things
  const float = (x, z, sc, fill, k) => {
    const m = S.part(fill);
    m.scale.setScalar(sc);
    every.push((t) => {
      m.position.set(x + 0.008 * Math.sin(t * 0.7 + k), Y - 0.004 + 0.005 * Math.sin(t * 2.3 + k * 2), z + 0.006 * Math.cos(t * 0.6 + k));
      m.rotation.set(0.07 * Math.sin(t * 2 + k), k * 1.1 + 0.25 * Math.sin(t * 0.5 + k), 0.08 * Math.sin(t * 1.7 + k));
    });
  };
  [[-0.44, -0.36, 2.1, 0], [0.62, -0.92, 2.4, 5.6], [-0.42, -0.86, 1.7, 1.2], [0.8, -0.16, 1.5, 4.6]].forEach(([x, z, k, w], i) => float(x, z, k, (t) => duck(t, [PAL.yellow, PAL.yellow, C.pink, C.blue][i]), w));
  float(0.36, -0.88, 1, (t) => {
    t.add(rbox(0.11, 0.03, 0.05, 0.014), C.red, [0, 0.012, 0]);
    t.add(rbox(0.045, 0.026, 0.034, 0.006), PAL.white, [-0.012, 0.038, 0]);
    t.add(cyl(T, 0.009, 0.009, 0.03, 16), C.yellow, [-0.016, 0.062, 0]);
    t.add(cyl(T, 0.0095, 0.0095, 0.007, 16), C.dark, [-0.016, 0.073, 0]);
  }, 0.4);

  // ---------------------------------------------------------------- bathroom
  const tiles = worldMaterial(T, 'tiles', `
    vec2 u = q.y < 0.01 ? p : vec2( q.x + q.z, q.y );
    float sz = q.y < 0.01 ? 0.16 : 0.13;
    vec2 i = floor( u / sz ), f = abs( fract( u / sz ) - 0.5 );
    if ( q.y < 0.01 ) c = mix( vec3( 0.86, 0.91, 0.93 ), vec3( 0.30, 0.62, 0.74 ), mod( i.x + i.y, 2.0 ) );
    else c = q.y > 1.04 && q.y < 1.17 ? mix( vec3( 0.25, 0.62, 0.78 ), vec3( 0.95, 0.75, 0.3 ), mod( i.x, 2.0 ) ) : mix( vec3( 0.80, 0.92, 0.95 ), vec3( 0.72, 0.88, 0.93 ), step( 0.6, hash2( i ) ) );
    c = mix( c, vec3( 0.99 ), aa( 0.48, max( f.x, f.y ) ) );`);
  const plane = (w, h, at, rot) => {
    const m = new T.Mesh(new T.PlaneGeometry(w, h), tiles);
    m.position.set(...at);
    m.rotation.set(...rot);
    m.receiveShadow = true;
    root.add(m);
  };
  plane(12, 12, [0, 0, 1], [-Math.PI / 2, 0, 0]);
  plane(6, 4, [0.2, 2, -1.36], [0, 0, 0]);
  plane(6, 4, [-2.2, 2, 0], [0, Math.PI / 2, 0]);
  plane(6, 4, [2.6, 2, 0], [0, -Math.PI / 2, 0]);
  plane(6, 4, [0.2, 2, 3.2], [0, Math.PI, 0]);
  // mat
  const mat = new T.Mesh(rbox(1.24, 0.014, 0.56, 0.006), worldMaterial(T, 'bathmat', `
    vec2 k = abs( p - vec2( -0.42, 0.3 ) ); float e = min( 0.62 - k.x, 0.28 - k.y );
    c = mix( vec3( 0.99, 0.55, 0.50 ), vec3( 1.0, 0.64, 0.58 ), aa( 0.0, sin( p.x * 60.0 + sin( p.y * 40.0 ) ) ) );
    c = mix( vec3( 1.0, 0.95, 0.88 ), c, aa( 0.03, e ) );
    c *= 0.96 + 0.06 * step( 0.5, noise2( p * 300.0 ) );`));
  mat.position.set(-0.42, 0.005, 0.3);
  S.shadowy(mat);
  root.add(mat);
  // mirror, towels, basket, bottles on the floor
  s.add(cyl(T, 0.34, 0.34, 0.03, 60), C.gold, [0.75, 1.6, -1.34], [Math.PI / 2, 0, 0]);
  s.add(cyl(T, 0.3, 0.3, 0.034, 60), 0xdff4ff, [0.75, 1.6, -1.338], [Math.PI / 2, 0, 0]);
  rod(s, [-0.95, 1.2, -1.28], [-0.25 - 0.2, 1.2, -1.28], 0.012, 0xd6dfe8, 14);
  for (const [x, c] of [[-0.82, C.orange], [-0.6, C.teal]]) for (let i = 0; i < 5; i++) b.add(rbox(0.18, 0.1, 0.03, 0.008), i % 2 ? PAL.white : c, [x, 1.16 - i * 0.098, -1.265]);
  bottle(0.72, 0, 0.28, C.purple, C.yellow, 2.4);
  bottle(0.9, 0, 0.2, C.green, PAL.white, 2);
  s.add(cyl(T, 0.09, 0.075, 0.2, 30), C.yellow, [1.16, 0.1, 0.16]);
  for (let i = 0; i < 3; i++) rod(s, [1.16, 0.12, 0.16], [1.16 + Math.cos(i * 2.1) * 0.07, 0.36, 0.16 + Math.sin(i * 2.1) * 0.06], 0.01, MIX[i + 1], 12);
  for (let i = 0; i < 3; i++) {
    const p = [-1.35 + (i % 2) * 0.2 + (i > 1 ? 0.1 : 0), 0.075 + (i > 1 ? 0.14 : 0), -0.7];
    b.add(cyl(T, 0.075, 0.075, 0.16, 34), PAL.white, p, [Math.PI / 2, 0, 0]);
    b.add(cyl(T, 0.025, 0.025, 0.162, 20), 0xc9a27a, p, [Math.PI / 2, 0, 0]);
  }
  for (let i = 0; i < 4; i++) b.add(rbox(0.3, 0.06, 0.24, 0.025), [C.teal, PAL.white, C.pink, C.yellow][i], [1.6, 0.03 + i * 0.06, -0.5], [0, i * 0.06, 0]);
  // bubbles in the air
  const air = toon(T, { gloss: 1, transparent: true, opacity: 0.45, color: 0xf2fbff });
  for (let i = 0; i < 22; i++) {
    const m = new T.Mesh(ball(T, 1, 18), air);
    const r = 0.008 + 0.014 * Math.abs(Math.sin(i * 4.1));
    m.scale.setScalar(r);
    root.add(m);
    S.noInk.push(m);
    const [x, z] = [BATH.x[0] + bw * Math.abs(Math.sin(i * 12.9)), BATH.z[0] + bd * 0.35 * Math.abs(Math.sin(i * 7.3))];
    every.push((t) => {
      const u = (t * 0.045 * (1 + (i % 3) * 0.4) + i * 0.137) % 1;
      m.position.set(x + 0.03 * Math.sin(t + i), Y + 0.04 + u * 0.75, z + 0.02 * Math.cos(t * 0.8 + i));
      m.scale.setScalar(r * Math.min(1, u * 12) * (u > 0.97 ? 0 : 1));
    });
  }
  return S.done();
}
const smooth01 = (u) => ((u = Math.min(1, Math.max(0, u))), u * u * (3 - 2 * u));
