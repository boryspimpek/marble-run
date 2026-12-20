// The picture of the film "fair": a funfair at night. The fairground lies at y = Y0, the rides stand on it.
import { createStage, runMaterial, worldMaterial } from '../kit/scene.js';
import { runPoint, sampleAt } from '../geometry.js';
import { toon, PAL, rbox } from '../toon.js';
import { cyl, ball } from '../view/toys.js';
import { rod, rock } from '../candy/toys.js';
import { smooth, tub, tagRange } from '../kit/course.js';
import { OPEN, WHEEL, GOND, CUPS, HIT, PAD } from './course.js';
import { F, BULBS, peg, tent, stall, ghost, haunted, strongman } from './toys.js';

export const LOOK = { background: 0x171442, sun: 1.05, sunColor: 0xb9c4ff, shade: 0x7a74d8, shadeK: 1.3, glow: 0.42, marbles: 0.35, sunDir: [-0.4, 1, 0.7] };
export const Y0 = 0.17;

export function createMarbleScene(THREE, o) {
  const S = createStage(THREE, o, LOOK);
  const { b, s, g, course, root, every, SIM } = S;
  const T = THREE;
  const hub = course.wheel.hub;
  const pad = course.pad.at;
  const when = (tag, k) => SIM.passes[tag]?.[k] ?? 1e9;

  // bulbs in three groups that blink one after another
  const chase = [0, 1, 2].map((k) => {
    const m = toon(T, { key: 'lit', vertexColors: true, side: T.DoubleSide, glow: 'totalEmissiveRadiance += diffuseColor.rgb * 1.1;' });
    every.push((t) => m.color.setScalar(0.42 + 0.95 * Math.max(0, Math.sin(t * 5 - k * 2.094)) ** 0.7));
    return m;
  });
  const strings = chase.map(() => []);
  const bulb = (p, i, r = 0.006) => strings[i % 3].push([p, i, r]);
  const garland = (p, q, n, sag, r = 0.0065) => {
    const at = (u) => p.map((v, k) => v + (q[k] - v) * u - (k === 1 ? sag * 4 * u * (1 - u) : 0));
    for (let i = 0; i < n; i++) rod(b, at(i / n), at((i + 1) / n), 0.0012, F.night, 5);
    for (let i = 0; i < n; i++) {
      const c = at((i + 0.5) / n);
      bulb([c[0], c[1] - r, c[2]], i, r);
    }
  };

  // ---------------------------------------------------------------- runs
  const coaster = runMaterial(T, 'coaster', [0xc98a55, 0x8a5636, 0xff4658], `
    float k = abs( fract( s / 0.022 ) - 0.5 );
    c = mix( uC2 * 0.55, uC1, aa( 0.2, k ) );
    c = mix( c, uC3, aa( w * 0.5 - 0.013, abs( x ) ) * ( 1.0 - aa( w * 0.5 - 0.006, abs( x ) ) ) );
    if ( !inside ) c = uC3;
    if ( rim ) { c = vec3( 1.0, 0.85, 0.35 ); shine = c * 0.55; }`, { gloss: 0.6 });
  const neon = runMaterial(T, 'neon', [0x5a49b8, 0x7562dc, 0x2ee6e0], `
    float k = aa( 0.25, abs( fract( s / 0.05 + abs( x ) / 0.07 ) - 0.5 ) );
    c = mix( uC1, uC2, k );
    float e = aa( w * 0.5 - 0.011, abs( x ) ) * ( 1.0 - aa( w * 0.5 - 0.0075, abs( x ) ) );
    if ( inside ) { c = mix( c, uC3, e ); shine = uC3 * e * 0.9; }
    else c = uC1 * 0.8;
    if ( rim ) { float f = aa( 0.2, abs( fract( s / 0.04 - uTime * 0.8 ) - 0.5 ) ); c = mix( vec3( 1.0, 0.30, 0.62 ), vec3( 1.0, 0.85, 0.5 ), f ); shine = c * 0.7; }`, { gloss: 0.6 });
  S.road('A', coaster, { curve: 0.02, coaster: 0.018, narrow: 0.016, queue: 0.012 });
  S.road('C', neon, { exit: 0.02, cups: 0.02, gather: 0.02 });
  S.road('D', neon, { land: 0.018, ghosts: 0.018 });

  // ---------------------------------------------------------------- night sky, ground
  const sky = new T.Mesh(new T.SphereGeometry(6, 40, 24), worldMaterial(T, 'fairsky', `
    vec3 d = normalize( q ); float h = d.y;
    c = mix( vec3( 0.36, 0.17, 0.46 ), vec3( 0.10, 0.09, 0.30 ), smoothstep( 0.0, 0.35, h ) );
    c = mix( c, vec3( 0.04, 0.04, 0.16 ), smoothstep( 0.3, 0.9, h ) );
    vec2 u = vec2( atan( d.z, d.x ) * 16.0, h * 22.0 ); vec2 i = floor( u ); vec2 f = fract( u ) - 0.5;
    float a = hash2( i ); vec2 o = vec2( hash2( i + 7.0 ), hash2( i + 13.0 ) ) * 0.7 - 0.35;
    float st = ( 1.0 - smoothstep( 0.02, 0.05 + 0.05 * a, length( f - o ) ) ) * step( 0.62, a );
    c += vec3( 1.0, 0.95, 0.8 ) * st * ( 0.7 + 0.3 * sin( uTime * 3.0 + a * 60.0 ) );
    vec3 mo = normalize( vec3( -0.42, 0.42, -0.9 ) ); float r = distance( d, mo );
    c = mix( vec3( 1.0, 0.93, 0.72 ), c, aa( 0.1, r ) ); c += vec3( 0.30, 0.26, 0.22 ) * ( 1.0 - smoothstep( 0.1, 0.3, r ) );
    float hill = 0.05 + 0.03 * sin( u.x * 0.45 ) + 0.02 * sin( u.x * 1.1 + 2.0 );
    c = mix( vec3( 0.13, 0.10, 0.28 ), c, aa( hill, h ) );
    vec2 w = vec2( u.x * 2.2, h * 90.0 ); vec2 wi = floor( w ), wf = abs( fract( w ) - 0.5 );
    if ( h < hill - 0.012 && h > 0.0 && hash2( wi ) > 0.72 && max( wf.x, wf.y ) < 0.2 ) c = vec3( 1.0, 0.78, 0.36 );`,
  { side: T.BackSide, glow: 'totalEmissiveRadiance += diffuseColor.rgb * 0.75;' }));
  sky.position.set(0, Y0, 0);
  root.add(sky);
  S.noInk.push(sky);
  const ground = new T.Mesh(new T.CircleGeometry(5.9, 70), worldMaterial(T, 'fairground', `
    float n = noise2( p * 5.0 );
    c = mix( vec3( 0.24, 0.40, 0.36 ), vec3( 0.19, 0.33, 0.33 ), aa( 0.5, n ) );
    float path = min( abs( p.y - 0.62 - 0.07 * sin( p.x * 4.0 ) ) - 0.11, length( p - vec2( 0.0, -0.5 ) ) - 0.72 );
    vec2 g = p / 0.05; g.x += 0.5 * mod( floor( g.y ), 2.0 ); vec2 f = abs( fract( g ) - 0.5 );
    vec3 st = mix( vec3( 0.50, 0.43, 0.62 ), vec3( 0.58, 0.50, 0.68 ), hash2( floor( g ) ) ); st = mix( st, vec3( 0.36, 0.31, 0.52 ), aa( 0.44, max( f.x, f.y ) ) );
    c = mix( st, c, aa( 0.0, path ) );`));
  ground.rotation.x = -Math.PI / 2;
  ground.position.y = Y0;
  ground.receiveShadow = true;
  root.add(ground);

  // ---------------------------------------------------------------- start on the ticket booth, trestles
  const a0 = S.run('A')[0].c;
  {
    const [x, y, z] = [a0[0] + 0.1, a0[1] - 0.03, a0[2]];
    s.add(rbox(0.26, 0.016, 0.27, 0.004), F.teal, [x, y - 0.016, z]);
    for (let i = 0; i < 10; i++) s.add(rbox(0.0262, 0.034, 0.01, 0.004), i % 2 ? F.red : F.cream, [x + (i - 4.5) * 0.026, y - 0.034, z + 0.138]);
    b.add(rbox(0.22, y - 0.03 - Y0, 0.21, 0.006), F.purple, [x, (y - 0.03 + Y0) / 2, z]);
    for (const e of [-1, 1]) s.add(rbox(0.018, y - 0.03 - Y0, 0.018, 0.004), F.yellow, [x + e * 0.11, (y - 0.03 + Y0) / 2, z + 0.106]);
    for (let k = 0; k < 3; k++) if (k !== 1) g.add(rbox(0.11, 0.09, 0.006, 0.01), 0xd98a3a, [x, Y0 + 0.12 + k * 0.17, z + 0.105]);
    S.part((t) => peg(t, 4)).position.set(x, Y0 + 0.075, z + 0.112);
    for (let i = 0; i < 9; i++) bulb([x - 0.12 + i * 0.03, y - 0.056, z + 0.142], i);
  }
  S.start(F.red, PAL.white, { wall: F.purple });
  {
    const A = S.run('A');
    let last = null;
    S.supports('A', 0.1, (p, q, i) => {
      void i;
      for (const e of [-1, 1]) {
        const at = runPoint(A, q.s, e * (q.w / 2 + 0.006), -0.008);
        const foot = [at[0] - q.right[0] * -e * 0.012, Y0, at[2] + q.right[2] * e * 0.012];
        rod(b, at, foot, 0.0032, F.cream, 8);
        if (last?.[e]) {
          const [u, v] = last[e];
          for (const k of [0.22, 0.46]) {
            const lo = (m) => [m[0], Y0 + k, m[2]];
            if (Math.min(u[1], at[1]) > Y0 + k + 0.03) rod(b, lo(v), lo(foot), 0.0022, F.cream, 6);
          }
        }
        (last ??= {})[e] = [at, foot];
      }
    }, { taken: (x, z) => (x < a0[0] + 0.25 && z < -0.85) || (x < hub[0] + WHEEL.r + 0.05) && z > -0.7, tags: ['coaster', 'curve', 'narrow', 'queue'] });
  }
  for (const m of ['sill1', 'sill2']) S.moving(S.mover(m).pose, (t) => t.add(rbox(0.0022, 0.0075, 0.025, 0.0006), F.yellow));

  // ---------------------------------------------------------------- ferris wheel
  {
    const { r, n } = WHEEL;
    const wheel = new T.Group();
    wheel.position.set(...hub);
    root.add(wheel);
    every.push((t) => (wheel.rotation.z = course.wheel.angle(t)));
    S.part((t) => {
      for (const e of [-1, 1]) {
        const z = e * 0.04;
        t.add(new T.TorusGeometry(r, 0.0036, 8, 80), F.pink, [0, 0, z]);
        t.add(new T.TorusGeometry(r * 0.55, 0.0022, 8, 60), F.teal, [0, 0, z]);
        for (let i = 0; i < n; i++) {
          const a = (i / n) * 2 * Math.PI;
          rod(t, [0, 0, z], [Math.cos(a) * r, Math.sin(a) * r, z], 0.0024, F.cream, 8);
          const a2 = a + Math.PI / n;
          rod(t, [Math.cos(a2) * r * 0.55, Math.sin(a2) * r * 0.55, z], [Math.cos(a2) * r, Math.sin(a2) * r, z], 0.0014, F.yellow, 6);
        }
        t.add(cyl(T, 0.03, 0.03, 0.008, 30), F.red, [0, 0, z * 1.15], [Math.PI / 2, 0, 0]);
        for (let i = 0; i < 5; i++) t.add(cyl(T, 0.0005, 0.01, 0.026, 3), F.yellow, [Math.cos(i * 1.257) * 0.012, Math.sin(i * 1.257) * 0.012, z * 1.28], [0, 0, i * 1.257 - Math.PI / 2], [1, 1, 0.3]);
      }
      for (let i = 0; i < n; i++) rod(t, [Math.cos((i / n) * 2 * Math.PI) * r, Math.sin((i / n) * 2 * Math.PI) * r, -0.04], [Math.cos((i / n) * 2 * Math.PI) * r, Math.sin((i / n) * 2 * Math.PI) * r, 0.04], 0.002, F.steel, 8);
      rod(t, [0, 0, -0.075], [0, 0, 0.075], 0.009, F.steel, 16);
    }, S.plastic, wheel);
    chase.forEach((mat, k) => S.part((t) => {
      for (let i = k; i < 48; i += 3) t.add(ball(T, 0.0046, 10), BULBS[k], [Math.cos((i / 48) * 2 * Math.PI) * r, Math.sin((i / 48) * 2 * Math.PI) * r, 0.0445]);
      for (let i = 0; i < n; i++) t.add(ball(T, 0.0038, 8), BULBS[(i + k) % 3], [Math.cos((i / n) * 2 * Math.PI) * r * (0.35 + 0.2 * k), Math.sin((i / n) * 2 * Math.PI) * r * (0.35 + 0.2 * k), 0.0435]);
    }, mat, wheel));
    for (const e of [-1, 1]) for (const d of [-1, 1]) rock(b, [hub[0], hub[1], hub[2] + e * 0.063], [hub[0] + d * 0.13, Y0, hub[2] + e * 0.066], 0.0062, F.red, F.cream, 0.03);
    for (let i = 0; i < n; i++)
      S.moving(S.mover(`gondola${i}`).pose, (t) => {
        const c = [F.red, F.yellow, F.teal, F.orange, F.blue, F.pink, F.green, F.purple][i];
        const { l, w, h, hang } = GOND;
        t.add(rbox(l + 0.004, 0.004, w + 0.004, 0.0015), c, [0, -0.0022, 0]);
        t.add(rbox(l * 0.7, 0.005, w * 0.7, 0.002), F.cream, [0, -0.006, 0]);
        for (const e of [-1, 1]) {
          t.add(rbox(l + 0.004, 0.009, 0.002, 0.0008), c, [0, 0.0035, e * (w / 2 + 0.001)]);
          t.add(rbox(l + 0.004, 0.0022, 0.0022, 0.0008), F.cream, [0, 0.0165, e * (w / 2 + 0.001)]);
          for (const d of [-1, 1]) rod(t, [d * l * 0.46, 0, e * (w / 2 + 0.001)], [0, hang, e * (w / 2 + 0.001)], 0.0012, F.cream, 6);
        }
        t.add(cyl(T, 0.001, 0.034, 0.014, 8), c, [0, hang + 0.013, 0]);
        t.add(ball(T, 0.0035, 10), F.yellow, [0, hang + 0.021, 0]);
      });
  }

  // ---------------------------------------------------------------- tea cups
  for (let i = 0; i < 3; i++) {
    const it = S.mover(`cup${i}`);
    const m = S.moving(it.pose, (t) => {
      const c = [F.red, F.yellow, F.teal][i];
      const R = CUPS.r;
      t.add(cyl(T, R * 1.16, R * 0.9, 0.0035, 34), F.cream, [0, 0.0018, 0]);
      t.add(cyl(T, R, R * 0.72, 0.026, 34), c, [0, 0.016, 0]);
      for (let k = 0; k < 8; k++) t.add(ball(T, 0.0042, 10), F.cream, [Math.cos(k * 0.785) * R * 0.91, 0.0165, Math.sin(k * 0.785) * R * 0.91], null, [1, 1, 1]);
      t.add(new T.TorusGeometry(R * 0.98, 0.0016, 8, 40), F.cream, [0, 0.029, 0], [Math.PI / 2, 0, 0]);
      t.add(cyl(T, R * 0.93, R * 0.93, 0.002, 30), 0x8a4a2a, [0, 0.0265, 0]);
      t.add(new T.TorusGeometry(0.0088, 0.0026, 8, 20), c, [R + 0.003, 0.0155, 0]);
      for (const [k, x] of [[i * 2, -0.011], [i * 2 + 3, 0.012]]) t.at([x, 0.012, 0], [0, k, 0], 1, () => peg(t, k));
    });
    S.jolt(m, it.id);
  }
  S.supports('C', 0.14, (p) => rock(b, [p[0], Y0, p[2]], p, 0.0065, F.purple, F.cream, 0.035), { taken: (x, z) => Math.abs(z - hub[2]) < 0.1 && x > hub[0] - 0.16, inset: 0.016 });
  S.supports('D', 0.12, (p) => rock(b, [p[0], Y0, p[2]], p, 0.0065, F.purple, F.cream, 0.035), { inset: 0.014 });

  // ---------------------------------------------------------------- strong man's hammer
  const top = 0.88;
  {
    const bx = pad[0] + 0.135;
    const by = pad[1] - 0.02;
    S.moving(S.mover('pad').pose, (t) => {
      tub(PAD).forEach((q, k) => q.half && t.add(rbox(...q.half.map((v) => Math.max(0.003, v * 2)), 0.001), k ? F.red : F.yellow, q.pos, q.quat));
      for (let i = 0; i < 5; i++) t.add(rbox(0.004, 0.002, 0.13, 0.0006), F.orange, [(i - 2) * 0.018, 0.0012, 0]);
    });
    // the spring box under the pad and the button beside it
    b.add(rbox(0.16, by - 0.03 - Y0, 0.1, 0.006), F.blue, [pad[0], (by - 0.03 + Y0) / 2, pad[2]]);
    for (const e of [-1, 1]) for (let i = 0; i < 5; i++) b.add(new T.TorusGeometry(0.014, 0.0026, 6, 18), F.steel, [pad[0] + e * 0.045, by - 0.026 + i * 0.006, pad[2]], [Math.PI / 2, 0, 0]);
    for (const q of course.fixed.filter((f) => f.look === 'wood')) b.add(rbox(...q.half.map((v) => v * 2), 0.001), F.blue, [q.pos[0] + 0.001, q.pos[1], q.pos[2]], q.quat);
    s.add(cyl(T, 0.034, 0.04, by - 0.03 - Y0, 30), F.blue, [bx, (by - 0.03 + Y0) / 2, pad[2]]);
    const knob = S.part((t) => {
      t.add(cyl(T, 0.029, 0.029, 0.02, 30), F.red, [0, 0, 0]);
      t.add(cyl(T, 0.031, 0.031, 0.005, 30), F.cream, [0, -0.008, 0]);
    });
    every.push((t) => knob.position.set(bx, by - 0.014 - 0.013 * smooth((t - HIT + 0.01) / 0.02) * (1 - smooth((t - HIT - 0.3) / 0.3)), pad[2]));
    // tower with its bell
    const [tx, tz] = [bx + 0.01, pad[2] - 0.11];
    b.add(rbox(0.075, top - Y0, 0.026, 0.005), F.night, [tx, (top + Y0) / 2, tz]);
    for (const e of [-1, 1]) s.add(rbox(0.009, top - Y0, 0.034, 0.003), F.yellow, [tx + e * 0.037, (top + Y0) / 2, tz]);
    for (let i = 0; i < 14; i++) {
      const y = Y0 + 0.14 + i * 0.04;
      const m = S.part((t) => t.add(rbox(0.05, 0.015, 0.005, 0.002), 0xffffff, [0, 0, 0]), S.bulb());
      m.position.set(tx, y, tz + 0.014);
      const on = new T.Color([F.green, F.yellow, F.orange, F.red][Math.min(3, Math.floor(i / 3.6))]);
      const lit = HIT + 0.02 + (i / 14) * 0.24;
      every.push((t) => m.material.color.set(0x55508a).lerp(on, t > lit && t < HIT + 2.5 ? 1 : 0.22 + 0.2 * Math.max(0, Math.sin(t * 4 - i * 0.5))));
    }
    const bell = S.part((t) => {
      t.add(new T.SphereGeometry(0.042, 30, 14, 0, Math.PI * 2, 0, Math.PI / 2), F.yellow, [0, 0, 0]);
      t.add(cyl(T, 0.042, 0.049, 0.012, 30), F.yellow, [0, -0.004, 0]);
      t.add(ball(T, 0.011, 14), F.red, [0, -0.012, 0]);
      t.add(ball(T, 0.009, 14), F.red, [0, 0.044, 0]);
    });
    bell.position.set(tx, top + 0.02, tz);
    every.push((t) => {
      const u = t - HIT - 0.26;
      bell.rotation.z = u > 0 ? 0.4 * Math.exp(-u * 2) * Math.sin(u * 34) : 0;
    });
    const puck = S.part((t) => t.add(rbox(0.056, 0.014, 0.012, 0.004), F.red));
    every.push((t) => {
      const u = t - HIT;
      const h = u < 0 ? 0 : u < 0.26 ? Math.sin((u / 0.26) * 1.5708) : Math.max(0, 1 - ((u - 0.26) / 0.5) ** 2);
      puck.position.set(tx, Y0 + 0.14 + (top - Y0 - 0.17) * h, tz + 0.022);
    });
    // the man: swings up, hits at HIT, then flexes
    const M = [bx + 0.15, by - 0.23, pad[2] + 0.03];
    const man = S.part((t) => t.at([0, 0, 0], null, 1, () => strongman(t)));
    man.position.set(...M);
    man.rotation.y = -0.85;
    s.add(cyl(T, 0.085, 0.095, M[1] - Y0, 36), F.red, [M[0], (M[1] + Y0) / 2, M[2]]);
    s.add(cyl(T, 0.09, 0.09, 0.006, 36), F.yellow, [M[0], M[1] - 0.003, M[2]]);
    const grip = [bx + 0.125, by + 0.045, pad[2]]; // the near end of the handle when it hits
    const L = Math.hypot(grip[0] - bx, 0.045);
    const down = Math.PI + Math.atan2(grip[1] - by - 0.012, grip[0] - bx);
    const hammer = S.part((t) => {
      rod(t, [-0.05, 0, 0], [L, 0, 0], 0.0055, F.wood, 12);
      t.add(cyl(T, 0.024, 0.024, 0.07, 26), F.purple, [L, 0, 0]);
      for (const e of [-1, 1]) t.add(cyl(T, 0.027, 0.027, 0.008, 26), F.yellow, [L, e * 0.033, 0]);
    });
    const arms = [0, 1].map(() => S.hose(14, (u) => 0.021 - 0.007 * u + 0.006 * Math.sin(u * 6), 0xffbf94, S.flat, 14));
    const fists = [0, 1].map(() => S.part((t) => t.add(ball(T, 0.0165, 16), 0xffbf94)));
    every.push((t) => {
      const up = smooth((t - HIT + 1.5) / 0.9) * (1 - smooth((t - HIT + 0.17) / 0.17) ** 2);
      const a = down - 1.75 * up + 0.05 * Math.sin(t * 3) * (1 - up) * (t < HIT - 1.5 ? 1 : 0);
      const c = [grip[0] + 0.02 * up, grip[1] + 0.085 * up, grip[2]];
      hammer.position.set(...c);
      hammer.rotation.z = a;
      man.position.y = M[1] + 0.006 * Math.abs(Math.sin(t * 4)) * (t > HIT + 0.6 ? 1 : 0);
      [-1, 1].forEach((e, k) => {
        const sh = [M[0] + Math.cos(0.85) * 0.073 * e, M[1] + 0.232, M[2] + Math.sin(0.85) * 0.073 * e];
        const hd = [c[0] + Math.cos(a) * (k * 0.03 - 0.02), c[1] + Math.sin(a) * (k * 0.03 - 0.02), c[2]];
        const el = [(sh[0] + hd[0]) / 2 + 0.03 * e, (sh[1] + hd[1]) / 2 - 0.035, (sh[2] + hd[2]) / 2 + 0.045];
        arms[k].update((u) => sh.map((v, j) => (1 - u) ** 2 * v + 2 * u * (1 - u) * el[j] + u * u * hd[j]));
        fists[k].position.set(...hd);
      });
    });
  }

  // ---------------------------------------------------------------- haunted house on the outside of the bend
  const D = S.run('D');
  const [g0, g1] = tagRange(D, 'ghosts');
  {
    const c = runPoint(D, g0 + 0.11, -0.2, 0);
    const house = new T.Group();
    house.position.set(c[0], Y0, c[2]);
    house.rotation.y = -0.95;
    root.add(house);
    const [hb, hg] = [0, 0].map(() => new (b.constructor)(T));
    haunted(hb, hg);
    S.add(hb, S.flat, house);
    S.add(hg, S.lit, house);
    S.scatter.spots.push([c[0] + 0.03, c[2], 0.22]);
    // arches over the track
    for (const u of [g0 + 0.015, g1 - 0.06]) {
      const q = sampleAt(D, u);
      const n = 12;
      const P = (v) => runPoint(D, u, -Math.cos(v * Math.PI) * (q.w / 2 + 0.012), Math.sin(v * Math.PI) * 0.085 - 0.005);
      for (let i = 0; i < n; i++) rod(s, P(i / n), P((i + 1) / n), 0.0065, i % 2 ? F.purple : F.pink, 10);
      for (let i = 1; i < n; i += 2) bulb(P(i / n).map((v, k) => v + (k === 1 ? 0.009 : 0)), i, 0.005);
    }
    for (let i = 0; i < 5; i++) {
      const u = g0 + 0.02 + i * 0.062;
      const p = runPoint(D, u, -(sampleAt(D, u).w / 2 + 0.034), 0);
      const inn = runPoint(D, u, 0.1, 0);
      const m = S.part((t) => ghost(t, i));
      m.material = toon(T, { key: 'ghost', vertexColors: true, gloss: 0.4, glow: 'totalEmissiveRadiance += diffuseColor.rgb * 0.06;' });
      const at = when('ghosts', 0) + i * 0.16 - 0.25;
      every.push((t) => {
        const k = smooth((t - at) / 0.16);
        const w = k * Math.exp(-Math.max(0, t - at) * 3) * Math.sin((t - at) * 18) * 0.3;
        m.position.set(p[0], p[1] - 0.075 + 0.085 * k + 0.006 * Math.sin(t * 5 + i), p[2]);
        m.scale.set(1 - w, 1 + w, 1 - w);
        m.rotation.set(0, Math.atan2(inn[0] - p[0], inn[2] - p[2]) + 0.25 * Math.sin(t * 6 + i), 0);
      });
    }
  }

  // ---------------------------------------------------------------- finish
  S.finish({
    post: F.night, stop: F.yellow, guns: [F.pink, F.teal], ground: () => Y0,
    disc(t, r) {
      t.add(cyl(T, r, r, 0.014, 40), F.red, [0, 0.008, 0]);
      for (let i = 0; i < 8; i++) t.add(new T.CylinderGeometry(r * 0.88, r * 0.88, 0.0152, 8, 1, false, i * 0.7854, 0.3927), F.cream, [0, 0.008, 0]);
      t.add(cyl(T, r * 0.3, r * 0.3, 0.018, 22), F.yellow, [0, 0.009, 0]);
    },
  });
  const people = S.crowd(22, peg, { ground: () => Y0, from: 0.5, pitch: 0.052, side: 0.13 });
  for (const e of [-1, 1]) {
    const p = S.end.on(S.end.endS - 0.36, e * 0.14);
    const q = S.end.on(S.end.endS + 0.12, e * 0.18);
    for (const v of [p, q]) rock(b, [v[0], Y0, v[2]], [v[0], Y0 + 0.27, v[2]], 0.0055, F.red, F.cream, 0.025);
    garland([p[0], Y0 + 0.265, p[2]], [q[0], Y0 + 0.265, q[2]], 13, 0.05);
    S.scatter.spots.push([p[0], p[2], 0.02], [q[0], q[2], 0.02]);
  }

  // ---------------------------------------------------------------- carousel, tents, stalls, balloons, people
  const carousel = (x, z, R) => {
    const G = new T.Group();
    G.position.set(x, Y0, z);
    root.add(G);
    every.push((t) => (G.rotation.y = t * 0.7));
    S.part((t) => {
      t.add(cyl(T, R, R, 0.03, 44), F.blue, [0, 0.015, 0]);
      t.add(cyl(T, R * 0.94, R * 0.94, 0.006, 44), F.cream, [0, 0.032, 0]);
      t.add(cyl(T, R * 0.26, R * 0.26, 0.26, 26), F.yellow, [0, 0.16, 0]);
      for (let i = 0; i < 12; i++) t.add(new T.CylinderGeometry(0.004, R * 1.08, 0.13, 3, 1, false, i * 0.5236, 0.5236), i % 2 ? F.red : F.cream, [0, 0.35, 0]);
      for (let i = 0; i < 8; i++) {
        const a = i * 0.7854;
        const p = [Math.cos(a) * R * 0.72, 0, Math.sin(a) * R * 0.72];
        rod(t, [p[0], 0.03, p[2]], [p[0], 0.29, p[2]], 0.003, F.yellow, 8);
        t.at([p[0], 0.1 + 0.025 * Math.sin(i * 2.1), p[2]], [0, -a, 0], 1, () => {
          const c = [F.cream, F.pink, F.teal, F.orange][i % 4];
          t.add(ball(T, 0.021, 16), c, [0, 0, 0], null, [0.75, 0.85, 1.45]);
          rod(t, [0, 0.006, 0.02], [0, 0.04, 0.034], 0.0095, c, 12);
          t.add(ball(T, 0.011, 14), c, [0, 0.043, 0.042], null, [0.8, 0.9, 1.5]);
          for (const e of [-1, 1]) for (const f of [-1, 1]) rod(t, [e * 0.008, -0.008, f * 0.02], [e * 0.008, -0.042, f * 0.03], 0.0038, c, 8);
        });
      }
    }, S.plastic, G);
    chase.forEach((mat, k) => S.part((t) => {
      for (let i = k; i < 30; i += 3) t.add(ball(T, 0.008, 10), BULBS[k], [Math.cos(i * 0.20944) * R * 1.07, 0.283, Math.sin(i * 0.20944) * R * 1.07]);
    }, mat, G));
    S.scatter.spots.push([x, z, R + 0.04]);
  };
  carousel(0.98, -0.62, 0.22);
  const tents = [[-1.05, -0.75, 0.22, F.red, F.cream], [1.35, 0.05, 0.2, F.blue, F.yellow], [-1.55, 0.15, 0.24, F.teal, F.cream], [0.2, -1.65, 0.26, F.purple, F.yellow], [-0.75, -1.75, 0.24, F.orange, F.cream], [1.2, -1.6, 0.28, F.red, F.yellow], [-2.2, -1.2, 0.3, F.pink, F.cream], [2.2, -0.9, 0.3, F.teal, F.yellow]];
  for (const [x, z, r, c1, c2] of tents) {
    tent(b, g, [x, Y0, z], r, r * 0.8, r * 0.9, c1, c2);
    S.scatter.spots.push([x, z, r + 0.05]);
    for (let i = 0; i < 12; i++) bulb([x + Math.sin(i * 0.5236) * r * 1.12, Y0 + r * 0.8 - r * 0.15, z + Math.cos(i * 0.5236) * r * 1.12], i, 0.009);
  }
  S.scatter.spots.push([hub[0], hub[2], 0.2], [pad[0] + 0.15, pad[2], 0.2], [a0[0] + 0.1, a0[2], 0.2], ...people.map(({ at: [x, z] }) => [x, z, 0.018]));
  const opt = { y: () => Y0, hides: o.hides };
  S.scatter([-1.2, 1.2, -1.3, 0.95], 8, 0.09, 0.17, (p, q, k) => stall(b, g, p, [F.red, F.teal, F.purple, F.orange][k % 4], k), opt);
  // lamp posts with garlands between them
  const posts = [];
  S.scatter([-1.3, 1.3, -1.3, 1.0], 9, 0.03, 0.4, (p) => posts.push(p), { ...opt, gap: 1.6 });
  posts.sort((u, v) => u[0] - v[0]);
  posts.forEach((p) => {
    rod(b, p, [p[0], Y0 + 0.3, p[2]], 0.005, F.night, 10);
    b.add(cyl(T, 0.012, 0.016, 0.02, 14), F.night, [p[0], Y0 + 0.01, p[2]]);
    g.add(ball(T, 0.019, 18), 0xffdf9a, [p[0], Y0 + 0.31, p[2]]);
  });
  S.scatter([-1.2, 1.2, -1.2, 0.95], 60, 0.02, 0.05, (p, q, k) => {
    const m = S.part((t) => peg(t, k), S.flat);
    m.position.set(...p);
    m.rotation.y = q * 6.28;
    every.push((t) => (m.position.y = Y0 + 0.008 * Math.max(0, Math.sin(t * (4 + q * 3) + k))));
  }, opt);
  // bunches of balloons sway on their strings
  S.scatter([-1.1, 1.1, -1.2, 0.9], 5, 0.06, 0.3, (p, q, k) => {
    const m = S.part((t) => {
      t.add(rbox(0.03, 0.02, 0.03, 0.005), F.yellow, [0, 0.01, 0]);
      for (let i = 0; i < 7; i++) {
        const c = [Math.cos(i * 0.9) * (i ? 0.036 : 0), 0.2 + 0.02 * (i % 3) + (i ? 0 : 0.05), Math.sin(i * 0.9) * (i ? 0.036 : 0)];
        rod(t, [0, 0.02, 0], [c[0], c[1] - 0.026, c[2]], 0.0008, F.cream, 5);
        t.add(ball(T, 0.024, 18), [F.red, F.yellow, F.teal, F.pink, F.blue, F.orange, F.green][(i + k) % 7], c, null, [1, 1.18, 1]);
      }
    });
    m.position.set(...p);
    every.push((t) => m.rotation.set(0.05 * Math.sin(t * 1.3 + k), 0, 0.06 * Math.sin(t * 1.1 + k * 2)));
  }, opt);
  chase.forEach((mat, k) => S.part((t) => strings[k].forEach(([p, i, r]) => t.add(ball(T, r, 10), BULBS[i % 3], p)), mat));

  // ---------------------------------------------------------------- fireworks
  {
    const home = SIM.finish.map((f) => f.t).filter((t) => t != null).sort((u, v) => u - v);
    const h0 = home[0] ?? 1e9;
    const h1 = home.at(-1) ?? 1e9;
    const C = [0xff5577, 0xffd24a, 0x58e0ff, 0x9dff70, 0xd58bff, 0xffa04a];
    const shots = [];
    for (let i = 0; i < 5; i++) shots.push([h0 + i * 0.42, i]);
    for (let i = 0; i < 24; i++) shots.push([h1 + 0.7 + i * 0.21, i + 5]);
    shots.push([0.35, 40], [1.2, 41]);
    const M = 70;
    const mesh = new T.InstancedMesh(new T.IcosahedronGeometry(1, 0), new T.MeshBasicMaterial({ toneMapped: false }), shots.length * M);
    mesh.frustumCulled = false;
    const list = shots.map(([t0, k], n) => ({
      t0, at: [(k < 40 ? 0.75 : 0) + 1.7 * (((k * 0.618) % 1) - 0.4), 1.12 + 0.55 * ((k * 0.381) % 1), -1.9 - 0.5 * ((k * 0.73) % 1)], c: new T.Color(C[k % 6]), c2: new T.Color(C[(k + 2) % 6]), R: 0.46 + 0.2 * ((k * 0.27) % 1), n,
    }));
    const m4 = new T.Matrix4();
    const tint = new T.Color();
    list.forEach((f) => {
      for (let i = 0; i < M; i++) mesh.setColorAt(f.n * M + i, tint.copy(i % 2 ? f.c : f.c2).multiplyScalar(1.15));
    });
    every.push((t) => {
      for (const f of list) {
        const u = t - f.t0;
        for (let i = 0; i < M; i++) {
          let r = 0;
          let p = f.at;
          if (u > -0.45 && u < 0 && i < 8) {
            const v = -u / 0.45 + i * 0.03; // the rocket climbs
            p = [f.at[0], f.at[1] - 0.8 * v * v, f.at[2]];
            r = 0.015 * (1 - i / 9);
          } else if (u >= 0 && u < 1.5) {
            const y = 1 - (2 * (i + 0.5)) / M;
            const q = Math.sqrt(1 - y * y);
            const d = f.R * (i % 2 ? 1 : 0.62) * (1 - Math.exp(-u * 4));
            p = [f.at[0] + Math.cos(i * 2.4) * q * d, f.at[1] + y * d - 0.11 * u * u, f.at[2] + Math.sin(i * 2.4) * q * d];
            r = 0.036 * (1 - u / 1.5) * (u > 0.7 ? 0.7 + 0.5 * Math.sin(t * 40 + i * 2) : 1);
          }
          m4.makeScale(r, r, r).setPosition(p[0], p[1], p[2]);
          mesh.setMatrixAt(f.n * M + i, m4);
        }
      }
      mesh.instanceMatrix.needsUpdate = true;
    });
    root.add(mesh);
    S.noInk.push(mesh);
  }

  // ---------------------------------------------------------------- coloured light
  S.lamp([a0[0] + 0.3, 1.05, a0[2] + 0.3], 0.5, 1.2, 0xffc873);
  S.lamp([0.5, 0.95, -0.5], 0.45, 1.2, 0xff8fc0);
  S.lamp([hub[0], hub[1] + 0.12, hub[2] + 0.32], 0.2, 1, 0xffd08a);
  S.lamp([-0.4, 0.75, -0.2], 0.2, 1, 0x7fe0ff);
  S.lamp([pad[0], pad[1] + 0.35, pad[2] + 0.3], 0.4, 0.9, 0xffc07a);
  S.lamp([0.2, 0.55, 0.3], 0.28, 0.8, 0x9fffb0, (t) => 0.8 + 0.2 * Math.sin(t * 11) * Math.sin(t * 7));
  S.lamp([-0.35, 0.62, 0.5], 0.42, 1.1, 0xffcf85);
  S.lamp([-0.85, 0.5, 0.35], 0.3, 0.9, 0xff9fd0);
  void OPEN;
  return S.done();
}
