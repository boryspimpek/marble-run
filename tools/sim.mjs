// The physics: one real race simulated with Rapier (real sizes and materials, 960 steps/s, CCD) on the course from
// src/race/course.js. Used by bake.mjs (recording) and by its --tries workers (many races, only the score).
//   fixed items → static colliders, movers → kinematic bodies following pose(t), props → dynamic bodies (cones…) or
//   booms on a hinge driven by a weak motor, so a boom comes to rest on a marble instead of crushing it.
import R from '@dimforge/rapier3d-compat';
import { buildCourse } from '../src/race/course.js';
import { createProgress } from '../src/race/progress.js';
import { runSurface, funnelSurface, sampleAt, vec, qmul, qrot, qaxis, BALL_R } from '../src/race/geometry.js';

export const STEPS = 960; // physics steps per second
export const FPS = 120; // recorded marble frames per second
export const PROP_FPS = 60;
const DT = 1 / STEPS;

// friction, restitution (combine: Min → glass-glass 0.9, glass-asphalt 0.45…)
export const MAT = {
  glass: { friction: 0.35, restitution: 0.9 },
  asphalt: { friction: 0.6, restitution: 0.42 },
  wood: { friction: 0.55, restitution: 0.5 },
  metal: { friction: 0.25, restitution: 0.65 },
  plastic: { friction: 0.35, restitution: 0.5 },
  rubber: { friction: 0.7, restitution: 0.78 },
  cone: { friction: 0.25, restitution: 0.3 },
  arm: { friction: 0.2, restitution: 0.35 },
  plank: { friction: 0.55, restitution: 0.4 },
  felt: { friction: 0.75, restitution: 0.25 },
  swing: { friction: 0.3, restitution: 0.12 },
  rope: { friction: 0.2, restitution: 0.2 },
  mushroom: { friction: 0.8, restitution: 0.95 },
  neon: { friction: 0.5, restitution: 0.45 },
  // winter course
  snow: { friction: 0.8, restitution: 0.2 }, // packed snow: soft and draggy
  ice: { friction: 0.3, restitution: 0.5 },
  flap: { friction: 0.2, restitution: 0.4 }, // sprung slalom flags (plastic)
  bell: { friction: 0.25, restitution: 0.6 }, // brass jingle bells
  snowman: { friction: 0.6, restitution: 0.55 },
};
// rolling resistance per surface (Rapier has none), the same for every marble: [coefficient, growth with speed 1/s].
// On a 1° slope a marble settles at 0.3–0.35 m/s instead of getting faster all the way down. The coefficient itself is
// small, as for glass: it decides how easily a slow marble comes to rest against an obstacle.
const ROLLING = { asphalt: [0.0015, 0.8], wood: [0.0015, 0.8], plank: [0.0015, 0.8], felt: [0.003, 1.2], rubber: [0.003, 1], plastic: [0.0015, 0.6], neon: [0.0015, 0.75], snow: [0.003, 1.2], ice: [0.0013, 0.7] };
const BRIDGE_ITER = 8; // solver iterations while a rope bridge is active
const DENSITY = 2500; // glass, kg/m³
const G = { ball: 1, fixed: 2, prop: 4, arm: 8 };
const groups = (me, others) => (me << 16) | others;

await R.init();

/** zone: only this zone (marbles roll in one after another) – for tuning it without waiting for the rest */
export function simulate({ seed = 0, maxT = 220, stuckAfter = 12, tail = 3.5, zone = null } = {}) {
  const course = buildCourse({ seed, zone });
  const prog = createProgress(course);
  const world = new R.World({ x: 0, y: -9.81, z: 0 });
  world.timestep = DT;
  world.lengthUnit = 0.05; // tolerances for a centimetre-scale world
  const info = new Map(); // collider handle → { kind, ball?, prop?, look? }

  const dress = (desc, kind, group) => {
    const m = MAT[kind];
    return desc.setFriction(m.friction).setRestitution(m.restitution).setRestitutionCombineRule(R.CoefficientCombineRule.Min).setCollisionGroups(group);
  };
  const shapeDesc = (s) => {
    let d;
    if (s.t === 'box') d = s.round ? R.ColliderDesc.roundCuboid(...s.half.map((v) => v - s.round), s.round) : R.ColliderDesc.cuboid(...s.half);
    else if (s.t === 'cyl') d = R.ColliderDesc.cylinder(s.hh, s.r);
    else if (s.t === 'cone') d = R.ColliderDesc.cone(s.hh, s.r);
    else if (s.t === 'ball') d = R.ColliderDesc.ball(s.r);
    else throw new Error(`shape ${s.t}`);
    if (s.pos) d.setTranslation(...s.pos);
    if (s.quat) d.setRotation(q4(s.quat));
    if (s.density) d.setDensity(s.density);
    return d;
  };
  const q4 = ([x, y, z, w]) => ({ x, y, z, w });
  const GF = groups(G.fixed, G.ball | G.prop);

  // ---- static: channels, items, furniture tops
  for (const r of course.runs) {
    if (r.ghost) continue;
    const s = runSurface(r.run);
    const c = world.createCollider(dress(R.ColliderDesc.trimesh(s.positions, s.indices, R.TriMeshFlags.FIX_INTERNAL_EDGES), r.mat, GF));
    info.set(c.handle, { kind: r.mat });
  }
  for (const it of course.fixed) {
    if (it.F) {
      const s = funnelSurface(it.F);
      info.set(world.createCollider(dress(R.ColliderDesc.trimesh(s.positions, s.indices, R.TriMeshFlags.FIX_INTERNAL_EDGES), it.mat, GF)).handle, { kind: it.mat });
    }
    if (!it.shapes.length) continue;
    const body = world.createRigidBody(R.RigidBodyDesc.fixed().setTranslation(...it.pos).setRotation(q4(it.quat)));
    for (const s of it.shapes) info.set(world.createCollider(dress(shapeDesc(s), s.mat ?? it.mat, GF), body).handle, { kind: s.mat ?? it.mat, look: it.look, item: it.react ? it.id : undefined });
  }
  for (const g of course.grounds) {
    const d = R.ColliderDesc.cuboid((g.x[1] - g.x[0]) / 2, 0.05, (g.z[1] - g.z[0]) / 2).setTranslation((g.x[0] + g.x[1]) / 2, g.y - 0.05, (g.z[0] + g.z[1]) / 2);
    info.set(world.createCollider(dress(d, 'wood', GF)).handle, { kind: 'wood', ground: true });
  }

  // ---- kinematic movers
  const movers = course.movers.map((m) => {
    const p = m.pose(0);
    const body = world.createRigidBody(R.RigidBodyDesc.kinematicPositionBased().setTranslation(...p.pos).setRotation(q4(p.quat)));
    for (const s of m.shapes) info.set(world.createCollider(dress(shapeDesc(s), m.mat, GF), body).handle, { kind: m.mat, look: m.look, item: m.react ? m.id : undefined });
    return { body, m };
  });

  // ---- props: free bodies, booms and wheels on a hinge with a motor, planks of a rope bridge
  const addProp = (w, p, pose = p, tell = null) => {
    // spring: a flap held by a spring (hinge.k), bell: hangs free on its hinge (no motor at all)
    const kind = p.chain ? 'chain' : p.hinge?.spin ? 'wheel' : p.hinge?.pendulum ? 'swing' : p.hinge?.k ? 'spring' : p.hinge?.free ? 'bell' : p.hinge ? 'arm' : 'free';
    const desc = R.RigidBodyDesc.dynamic().setTranslation(...pose.pos).setRotation(q4(pose.quat)).setCcdEnabled(kind === 'free');
    if (kind === 'arm') desc.setCanSleep(false).setAngularDamping(0.2).setRotation(q4(qmul(p.quat, qaxis(p.hinge.axis, p.target(0) * p.hinge.sign))));
    else if (kind === 'wheel') desc.setCanSleep(false);
    else if (kind === 'spring' || kind === 'bell') desc.setCanSleep(false).setAngularDamping(kind === 'bell' ? 0.15 : 0.5);
    else if (kind === 'swing') desc.setCanSleep(false).setRotation(q4(qmul(p.quat, qaxis(p.hinge.axis, p.target(0)))));
    else if (kind === 'chain') desc.setCanSleep(false).setLinearDamping(0.6).setAngularDamping(1.2);
    else desc.setLinearDamping(0.1).setAngularDamping(0.6);
    const body = w.createRigidBody(desc);
    const group = kind === 'free' ? groups(G.prop, G.ball | G.fixed | G.prop) : groups(G.arm, G.ball);
    const colliders = p.shapes.map((s) => {
      const c = w.createCollider(dress(shapeDesc(s), p.mat, group), body);
      tell?.(c);
      return c;
    });
    return { p, kind, body, colliders };
  };
  /** links the planks of a chain: a ball joint in the middle, a stiff spring along each rope (so the bridge can sway) */
  const linkChain = (w, ch, list) => {
    const ends = w.createRigidBody(R.RigidBodyDesc.fixed());
    const h = ch.pitch / 2;
    const z0 = list[0].p.quat;
    const right = qrot(z0, [0, 0, 1]);
    for (let i = 0; i <= list.length; i++) {
      const A = i ? list[i - 1].body : ends;
      const B = i < list.length ? list[i].body : ends;
      const anchor = (world, x, z) => {
        const v = world ? vec.add(world, vec.mul(right, z)) : [x, 0, z];
        return { x: v[0], y: v[1], z: v[2] };
      };
      const a = (z) => anchor(i ? null : ch.from, h, z);
      const b = (z) => anchor(i < list.length ? null : ch.to, -h, z);
      w.createImpulseJoint(R.JointData.spherical(a(0), b(0)), A, B, true);
      for (const z of [-ch.half, ch.half]) w.createImpulseJoint(R.JointData.spring(0, ch.k, ch.c, a(z), b(z)), A, B, true);
    }
  };
  // a bridge first hangs itself in a world of its own, the race starts with it at rest (and switched off, see below)
  const hung = new Map();
  for (const ch of course.chains) {
    const w = new R.World({ x: 0, y: -9.81, z: 0 });
    w.timestep = DT;
    w.lengthUnit = 0.05;
    w.numSolverIterations = BRIDGE_ITER;
    const list = course.props.filter((p) => p.chain === ch.id).map((p) => addProp(w, p));
    linkChain(w, ch, list);
    for (let k = 0; k < STEPS * 2.5; k++) w.step();
    for (const l of list) {
      const p = l.body.translation();
      const q = l.body.rotation();
      hung.set(l.p.id, { pos: [p.x, p.y, p.z], quat: [q.x, q.y, q.z, q.w] });
    }
    w.free();
  }
  const props = course.props.map((p, i) => {
    const pr = addProp(world, p, hung.get(p.id), (c) => info.set(c.handle, { kind: p.mat, prop: i, look: p.look }));
    Object.assign(pr, { frames: [], last: new Map(), joint: null });
    if (p.hinge) {
      const base = world.createRigidBody(R.RigidBodyDesc.fixed().setTranslation(...p.pos).setRotation(q4(p.quat)));
      const [x, y, z] = p.hinge.axis;
      pr.joint = world.createImpulseJoint(R.JointData.revolute({ x: 0, y: 0, z: 0 }, { x: 0, y: 0, z: 0 }, { x, y, z }), base, pr.body, true);
      pr.joint.configureMotorModel(R.MotorModel.ForceBased);
      if (p.hinge.limits) pr.joint.setLimits(...p.hinge.limits);
      if (pr.kind === 'wheel') pr.joint.configureMotorVelocity(p.hinge.spin, p.hinge.torque);
      else if (pr.kind === 'spring') {
        const Ib = (pr.body.mass() * p.hinge.len ** 2) / 3;
        pr.joint.configureMotorPosition(0, p.hinge.k, 2 * Math.sqrt(p.hinge.k * Ib) * (p.hinge.zeta ?? 0.3));
      } else if (pr.kind === 'bell') pr.joint.configureMotorVelocity(0, p.hinge.friction ?? 0);
      else if (pr.kind === 'swing') {
        pr.K = pr.body.mass() * 9.81 * p.hinge.pendulum * 0.45;
        pr.D = pr.K * 0.02;
      } else {
        const I = (pr.body.mass() * p.len ** 2) / 3;
        pr.K = I * 55 ** 2; // ~9 Hz, softer than a marble is heavy
        pr.D = 2 * Math.sqrt(pr.K * I) * 0.9;
      }
    }
    return pr;
  });
  // a bridge is simulated only while marbles are near it
  const chains = course.chains.map((ch) => {
    const list = props.filter((p) => p.p.chain === ch.id);
    linkChain(world, ch, list);
    list.forEach((l) => l.body.setEnabled(false));
    const r = course.runs.findIndex((x) => x.id === ch.run);
    return { list, on: false, off: null, from: prog.of(r, 0) - 0.35, to: prog.of(r, course.runs[r].run.at(-1).s) + 0.1 };
  });

  // ---- marbles
  const balls = course.balls.map((b, i) => {
    const body = world.createRigidBody(
      R.RigidBodyDesc.dynamic()
        .setTranslation(...b.pos)
        .setCcdEnabled(true)
        .setLinearDamping(0.04) // air; rolling resistance: see ROLLING
        .setAngularDamping(0.25)
        .setCanSleep(false),
    );
    const c = world.createCollider(dress(R.ColliderDesc.ball(BALL_R).setDensity(DENSITY), 'glass', groups(G.ball, 0xffff)), body);
    info.set(c.handle, { kind: 'glass', ball: i });
    return { body, collider: c, mass: body.mass(), finish: null, lost: null, last: new Map(), hint: null, s: 0, best: 0, bestT: 0, where: '' };
  });
  const N = balls.length;
  const fq = sampleAt(course.finish.run, course.finish.s);
  const E = course.runs.findIndex((r) => r.run === course.finish.run);

  // ---------------------------------------------------------------- run
  const pos = [];
  const rot = [];
  const roll = []; // [speed, surface kind] per marble and frame (null = in the air)
  const prog_ = []; // progress of every marble per frame
  const impacts = []; // { t, kind, v, ball, x, y, z }
  const passed = {}; // tag → times of the marbles entering it
  let leader = null;
  let leadChanges = 0;
  let t = 0;
  let step = 0;
  let doneAt = null;
  const tagAt = (r, s) => sampleAt(course.runs[r].run, s).tag ?? '';

  const record = () => {
    const P = [];
    const Q = [];
    const L = [];
    for (const b of balls) {
      const p = b.body.translation();
      const q = b.body.rotation();
      const v = b.body.linvel();
      P.push(p.x, p.y, p.z);
      Q.push(q.x, q.y, q.z, q.w);
      let surf = null;
      world.contactPairsWith(b.collider, (o) => {
        const k = info.get(o.handle)?.kind;
        if (k && k !== 'glass') world.contactPair(b.collider, o, (m) => m.numContacts() && (surf = k));
      });
      L.push([Math.hypot(v.x, v.y, v.z), surf]);
    }
    pos.push(P);
    rot.push(Q);
    roll.push(L);
    prog_.push(balls.map((b) => b.s));
  };
  const recordProps = () => {
    for (const pr of props) {
      const p = pr.body.translation();
      const q = pr.body.rotation();
      pr.frames.push([p.x, p.y, p.z, q.x, q.y, q.z, q.w]);
    }
  };
  record();
  recordProps();
  const t0 = performance.now();
  while (t < maxT) {
    const tn = t + DT;
    for (const { body, m } of movers) {
      const p = m.pose(tn);
      body.setNextKinematicTranslation({ x: p.pos[0], y: p.pos[1], z: p.pos[2] });
      body.setNextKinematicRotation(q4(p.quat));
    }
    for (const pr of props) if (pr.kind === 'arm') pr.joint.configureMotorPosition(pr.p.target(tn) * pr.p.hinge.sign, pr.K, pr.D);
    for (const pr of props) {
      if (pr.kind === 'swing') pr.joint.configureMotorPosition(pr.p.target(tn), pr.K, pr.D);
      if (pr.kind !== 'wheel') continue;
      // water does not push evenly: the wheel speeds up and slows down; stopped by a marble caught under a paddle it
      // gives way backwards for a moment
      const h = pr.p.hinge;
      const v = pr.body.angvel();
      const ax = qrot(pr.p.quat, h.axis);
      const w = v.x * ax[0] + v.y * ax[1] + v.z * ax[2];
      pr.slow = w < h.spin * 0.15 ? (pr.slow ?? 0) + DT : 0;
      if (pr.slow > 0.3) (pr.back = tn + 0.22), (pr.slow = 0);
      pr.joint.configureMotorVelocity(tn < (pr.back ?? 0) ? -h.spin * 0.8 : h.spin * (1 + h.wave * Math.sin(tn * 4.6)), h.torque);
    }
    world.step();
    step++;
    t = step * DT;

    // impacts: normal impulse per contact pair in this step → Δv; steady rolling is ~g·dt
    for (let i = 0; i < N; i++) {
      const b = balls[i];
      if (b.lost != null) continue;
      let floor = null;
      let floorD = 6e-5; // touching = closer than this (the solver reports no force for a marble that rolls quietly)
      world.contactPairsWith(b.collider, (o) => {
        const oi = info.get(o.handle);
        if (!oi || (oi.ball != null && oi.ball < i)) return; // ball pairs once
        let J = 0;
        world.contactPair(b.collider, o, (m) => {
          for (let k = 0; k < m.numContacts(); k++) {
            J += m.contactImpulse(k);
            const d = m.contactDist(k);
            if (d < floorD && ROLLING[oi.kind]) (floorD = d), (floor = ROLLING[oi.kind]);
          }
        });
        const mo = oi.ball != null ? balls[oi.ball].mass : oi.prop != null ? props[oi.prop].body.mass() : Infinity;
        const mass = mo === Infinity ? b.mass : (b.mass * mo) / (b.mass + mo);
        const dv = J / mass;
        const last = b.last.get(o.handle) ?? -1;
        if (dv > 0.03 && t - last > 0.02 && t > 0.3) {
          const p = b.body.translation();
          impacts.push({ t: +t.toFixed(4), kind: oi.kind, look: oi.look, item: oi.item, v: +dv.toFixed(3), ball: i, other: oi.ball ?? null, x: p.x, y: p.y, z: p.z });
        }
        if (dv > 0.012) b.last.set(o.handle, t);
      });
      if (floor) {
        const w = b.body.angvel();
        const l = Math.hypot(w.x, w.y, w.z);
        if (l > 1e-3) {
          const k = Math.max(0, 1 - (floor[1] + (2.5 * floor[0] * 9.81) / BALL_R / l) * DT);
          b.body.setAngvel({ x: w.x * k, y: w.y * k, z: w.z * k }, false);
        }
      }
    }
    // light props knocking about (cones on the road, on each other)
    for (const pr of props) {
      if (pr.kind !== 'free' || pr.body.isSleeping()) continue;
      for (const c of pr.colliders)
        world.contactPairsWith(c, (o) => {
          const oi = info.get(o.handle);
          if (!oi || oi.ball != null) return;
          let J = 0;
          world.contactPair(c, o, (m) => {
            for (let k = 0; k < m.numContacts(); k++) J += m.contactImpulse(k);
          });
          const dv = J / pr.body.mass();
          const last = pr.last.get(o.handle) ?? -1;
          if (dv > 0.12 && t - last > 0.04 && t > 0.5) {
            const p = pr.body.translation();
            impacts.push({ t: +t.toFixed(4), kind: 'prop', look: pr.p.look, v: +dv.toFixed(3), ball: null, x: p.x, y: p.y, z: p.z });
          }
          if (dv > 0.06) pr.last.set(o.handle, t);
        });
    }

    // progress, finish, lost (8 × per recorded frame would be a waste: every 8 steps)
    if (step % 8 === 0) {
      let lead = -1;
      for (let i = 0; i < N; i++) {
        const b = balls[i];
        if (b.lost != null) continue;
        const p = b.body.translation();
        const pt = [p.x, p.y, p.z];
        const g = course.grounds.some((o) => p.y < o.y + BALL_R * 1.6 && p.y > o.y - 0.08 && p.x > o.x[0] && p.x < o.x[1] && p.z > o.z[0] && p.z < o.z[1]);
        if (g || p.y < course.floorY - 0.05) {
          if (b.finish == null) {
            b.lost = t;
            continue;
          }
          b.fell ??= t; // after the finish line
        }
        const pr = prog.at(pt, b.hint);
        b.hint = pr.index;
        b.s = pr.s;
        b.on = course.runs[pr.run];
        b.where = `${course.runs[pr.run].id}/${tagAt(pr.run, pr.rs)} ${pr.rs.toFixed(2)} m`;
        const tag = tagAt(pr.run, pr.rs);
        if (tag) ((passed[tag] ??= {})[i] ??= t);
        if (pr.s > b.best + 0.01) {
          b.best = pr.s;
          b.bestT = t;
        }
        if (b.finish == null) {
          const d = vec.sub(pt, fq.c);
          if (pr.run === E && vec.dot(d, fq.f) > 0) b.finish = t;
          if (lead < 0 || b.s > balls[lead].s) lead = i;
        }
      }
      for (const ch of chains) {
        const run = balls.filter((b) => b.lost == null);
        if (!ch.on && ch.off == null && run.some((b) => b.s > ch.from)) {
          ch.on = true;
          ch.list.forEach((l) => l.body.setEnabled(true));
          world.numSolverIterations = BRIDGE_ITER;
        } else if (ch.on && run.every((b) => b.s > ch.to)) {
          ch.off ??= t + 3; // let it swing out
          if (t > ch.off) {
            ch.on = false;
            ch.list.forEach((l) => l.body.setEnabled(false));
            world.numSolverIterations = 4;
          }
        }
      }
      if (lead >= 0 && lead !== leader && t > course.start.open + 0.7) {
        if (leader != null && (balls[leader].finish != null || balls[lead].s > balls[leader].s + 0.02)) {
          if (balls[leader].finish == null && balls[lead].on.id !== 'V') leadChanges++; // circling round the hole does not count
          leader = lead;
        } else if (leader == null) leader = lead;
      }
      if (doneAt == null && balls.every((b) => b.finish != null || b.lost != null)) doneAt = t;
      if (doneAt == null && balls.some((b) => b.finish == null && b.lost == null && t - b.bestT > stuckAfter && t > 8)) {
        if (balls.every((b) => b.finish != null || b.lost != null || t - b.bestT > stuckAfter)) doneAt = t;
      }
    }
    if (step % (STEPS / FPS) === 0) record();
    if (step % (STEPS / PROP_FPS) === 0) recordProps();
    if (doneAt != null && t > doneAt + tail) break;
  }

  const order = balls
    .map((b, i) => ({ i, name: course.balls[i].name, finish: b.finish, lost: b.lost, fell: b.fell ?? null, where: b.where }))
    .sort((a, b) => (a.finish ?? 1e9) - (b.finish ?? 1e9));
  return { course, seed, t, pos, rot, roll, prog: prog_, impacts, props, order, passed, leadChanges, wall: (performance.now() - t0) / 1000 };
}

/** how good a race is to watch: everybody home, lead changes, a close finish */
export function score(r, { want = [0, 1e9] } = {}) {
  const fin = r.order.filter((o) => o.finish != null);
  if (fin.length < r.order.length || fin.some((o) => o.fell)) return -100 + fin.length;
  const gap = fin[1].finish - fin[0].finish;
  const all = fin.at(-1).finish - fin[0].finish;
  const len = fin.at(-1).finish;
  // a pack that stays together fits into the picture: how far the fifth marble is behind the first, on average
  const packs = Object.values(r.passed).map((v) => Object.values(v).sort((a, b) => a - b)).filter((a) => a.length > 4).map((a) => a[4] - a[0]);
  const pack = packs.reduce((s, x) => s + x, 0) / packs.length;
  return r.leadChanges * 1.5 - gap * 4 - all * 1.2 - pack * 2.5 - Math.max(0, want[0] - len, len - want[1]) * 2;
}

export function report(r) {
  const lines = [`seed ${r.seed}: ${r.t.toFixed(1)} s simulated in ${r.wall.toFixed(0)} s, lead changes ${r.leadChanges}, impacts ${r.impacts.length}`];
  for (const o of r.order) lines.push(`  ${o.name.padEnd(7)} ${o.finish != null ? `finish ${o.finish.toFixed(2)} s${o.fell ? ` (then FELL OFF at ${o.fell.toFixed(1)} s)` : ''}` : o.lost != null ? `LOST at ${o.lost.toFixed(2)} s – ${o.where}` : `STUCK – ${o.where}`}`);
  const tags = Object.entries(r.passed).map(([k, v]) => {
    const a = Object.values(v);
    return `${k} ${Math.min(...a).toFixed(1)}–${Math.max(...a).toFixed(1)}${a.length < r.order.length ? ` (${a.length})` : ''}`;
  });
  lines.push(`  in: ${tags.join(', ')}`);
  return lines.join('\n');
}
