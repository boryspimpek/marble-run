// Marble Run – geometry helpers, pure data (no three.js): the same code feeds the physics bake (tools/sim.mjs, Rapier
// colliders) and the picture (view/*, meshes). Units: metres, y up.
//
// A run = a channel along a centreline built "turtle style" from pieces (straight / turn); slope and banking are
// smoothed along the length so there are no kinks the marble would bump on. The cross-section is a U with a flat
// floor, rounded corners (rf) and vertical walls: a road with low kerbs, a wooden chute…  Local frame of everything
// that stands on a run: x forward, y up, z right.

export const BALL_R = 0.011; // 22 mm glass marbles
export const DS = 0.004; // centreline sample step [m]
const DEG = Math.PI / 180;

// ---------------------------------------------------------------- tiny vector helpers
const add = (a, b) => [a[0] + b[0], a[1] + b[1], a[2] + b[2]];
const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const mul = (a, k) => [a[0] * k, a[1] * k, a[2] * k];
const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const norm = (a) => mul(a, 1 / Math.hypot(...a));
export const vec = { add, sub, mul, dot, cross, norm };

/** quaternion [x,y,z,w] of the rotation whose columns are the basis vectors x, y, z */
export function basisQuat(x, y, z) {
  const [m00, m10, m20] = x;
  const [m01, m11, m21] = y;
  const [m02, m12, m22] = z;
  const tr = m00 + m11 + m22;
  let q;
  if (tr > 0) {
    const s = 0.5 / Math.sqrt(tr + 1);
    q = [(m21 - m12) * s, (m02 - m20) * s, (m10 - m01) * s, 0.25 / s];
  } else if (m00 > m11 && m00 > m22) {
    const s = 2 * Math.sqrt(1 + m00 - m11 - m22);
    q = [0.25 * s, (m01 + m10) / s, (m02 + m20) / s, (m21 - m12) / s];
  } else if (m11 > m22) {
    const s = 2 * Math.sqrt(1 + m11 - m00 - m22);
    q = [(m01 + m10) / s, 0.25 * s, (m12 + m21) / s, (m02 - m20) / s];
  } else {
    const s = 2 * Math.sqrt(1 + m22 - m00 - m11);
    q = [(m02 + m20) / s, (m12 + m21) / s, 0.25 * s, (m10 - m01) / s];
  }
  const n = Math.hypot(...q);
  return q.map((v) => v / n);
}

export const qmul = ([ax, ay, az, aw], [bx, by, bz, bw]) => [
  aw * bx + ax * bw + ay * bz - az * by,
  aw * by - ax * bz + ay * bw + az * bx,
  aw * bz + ax * by - ay * bx + az * bw,
  aw * bw - ax * bx - ay * by - az * bz,
];
export const qaxis = ([x, y, z], a) => [x * Math.sin(a / 2), y * Math.sin(a / 2), z * Math.sin(a / 2), Math.cos(a / 2)];
export const qrot = (q, v) => {
  const [x, y, z, w] = q;
  const t = mul(cross([x, y, z], v), 2);
  return add(add(v, mul(t, w)), cross([x, y, z], t));
};

// ---------------------------------------------------------------- runs (channels)
/**
 * pieces: { len, slope°, w?, w1?, h? } straight; { turn°(+ left), r, slope°, bank° } turn. Width/wall height carry on.
 * planks { pitch, amp }: the floor is single boards, each a bit higher or lower, with a notch between them (rattling).
 * Returns samples { s, c (floor centre), f (forward), right, up (banked), w, h }.
 */
export function buildRun(start, yaw0, pieces, { smooth = 0.12, rf = 0.012, planks = null } = {}) {
  const ctrl = [];
  let w = pieces[0].w ?? 0.08;
  let h = pieces[0].h ?? 0.03;
  for (const p of pieces) {
    const len = p.turn != null ? Math.abs(p.turn * DEG) * p.r : p.len;
    const n = Math.max(1, Math.round(len / DS));
    const w0 = p.w ?? w;
    const w1 = p.w1 ?? w0;
    h = p.h ?? h;
    const k = p.turn != null ? Math.sign(p.turn) / p.r : 0; // + = left
    const bank = p.turn != null ? Math.sign(p.turn) * (p.bank ?? 0) * DEG : (p.bank ?? 0) * DEG;
    for (let i = 0; i < n; i++) ctrl.push({ k, slope: (p.slope ?? 0) * DEG, bank, w: w0 + ((w1 - w0) * (i + 0.5)) / n, h, ds: len / n, tag: p.tag });
    w = w1;
  }
  // slope and banking eased along the length (moving average over ±smooth metres)
  const m = Math.max(1, Math.round(smooth / DS));
  const eased = (key, m) => {
    const out = new Array(ctrl.length);
    let acc = 0;
    const pre = [0];
    for (const c of ctrl) pre.push((acc += c[key]));
    for (let i = 0; i < ctrl.length; i++) {
      const a = Math.max(0, i - m);
      const b = Math.min(ctrl.length, i + m + 1);
      out[i] = (pre[b] - pre[a]) / (b - a);
    }
    return out;
  };
  const slope = eased('slope', m);
  // a bank that ends quickly lifts the inner edge faster than a gentle road falls, and slow marbles stop there
  const bank = eased('bank', 2 * m);
  // wall height changes over ±2 cm, width over ±6 cm (no corners in the walls)
  const near = (key, n) =>
    ctrl.map((_, i) => {
      let a = 0;
      let k = 0;
      for (let j = Math.max(0, i - n); j <= Math.min(ctrl.length - 1, i + n); j++, k++) a += ctrl[j][key];
      return a / k;
    });
  const heights = near('h', 5);
  const widths = near('w', 15);
  const samples = [];
  let c = [...start];
  let yaw = yaw0;
  let s = 0;
  const frame = (i) => {
    const hz = [Math.cos(yaw), 0, Math.sin(yaw)];
    const f = norm([hz[0] * Math.cos(slope[i]), -Math.sin(slope[i]), hz[2] * Math.cos(slope[i])]);
    const r0 = norm(cross(f, [0, 1, 0]));
    const u0 = cross(r0, f);
    const b = bank[i]; // + raises the right edge (outer side of a left turn)
    const right = add(mul(r0, Math.cos(b)), mul(u0, Math.sin(b)));
    const up = sub(mul(u0, Math.cos(b)), mul(r0, Math.sin(b)));
    return { f, right, up };
  };
  for (let i = 0; i <= ctrl.length; i++) {
    const j = Math.min(i, ctrl.length - 1);
    const fr = frame(j);
    let dy = 0;
    if (planks) {
      const u = s / planks.pitch + 1e-6;
      const h = Math.sin(Math.floor(u) * 127.1 + 4.7) * 43758.5453;
      dy = planks.amp * (2 * (h - Math.floor(h)) - 1) - (u % 1 < 0.1 ? planks.amp * 1.6 : 0);
    }
    samples.push({ s, c: add(c, mul(fr.up, dy)), ...fr, w: widths[j], h: heights[j], rf, tag: ctrl[j].tag });
    if (i === ctrl.length) break;
    c = add(c, mul(fr.f, ctrl[i].ds));
    s += ctrl[i].ds;
    yaw -= ctrl[i].k * ctrl[i].ds;
  }
  return samples;
}

/** sample of a run at arclength s (nearest; samples are 4 mm apart) */
export const sampleAt = (run, s) => run[Math.max(0, Math.min(run.length - 1, Math.round(s / DS)))];
/** world point at (lateral x, height y) of the channel cross-section at arclength s */
export const runPoint = (run, s, x, y) => {
  const q = sampleAt(run, s);
  return add(q.c, add(mul(q.right, x), mul(q.up, y)));
};
/** pose of a thing standing on the run: { pos, quat }, turned by yaw about the road's normal */
export const onRun = (run, s, x = 0, y = 0, yaw = 0) => {
  const q = sampleAt(run, s);
  return { pos: runPoint(run, s, x, y), quat: qmul(basisQuat(q.f, q.up, q.right), qaxis([0, 1, 0], yaw)) };
};
/** first and last arclength of the pieces with this tag */
export const tagRange = (run, tag) => {
  const a = run.findIndex((q) => q.tag === tag);
  const b = run.findLastIndex((q) => q.tag === tag);
  return [run[a].s, run[b].s];
};

/** inner cross-section (left rim → floor → right rim) as [x, y] points; fillet radius rf */
function profile(w, h, rf) {
  rf = Math.min(rf, w / 2 - 0.002, h * 0.9);
  const pts = [];
  const hw = w / 2;
  pts.push([-hw, h], [-hw, h * 0.5 + rf * 0.5], [-hw, rf]);
  const arc = (cx, a0, a1) => {
    for (let i = 1; i < 6; i++) {
      const a = a0 + ((a1 - a0) * i) / 6;
      pts.push([cx + rf * Math.cos(a), rf + rf * Math.sin(a)]);
    }
  };
  arc(-hw + rf, Math.PI, Math.PI * 1.5);
  const nf = 8;
  for (let i = 0; i <= nf; i++) pts.push([-hw + rf + ((w - 2 * rf) * i) / nf, 0]);
  arc(hw - rf, Math.PI * 1.5, Math.PI * 2);
  pts.push([hw, rf], [hw, h * 0.5 + rf * 0.5], [hw, h]);
  return pts;
}
const PROFILE_N = profile(0.08, 0.03, 0.012).length;

/** collision surface of a run: inner U only, triangles facing into the channel */
export function runSurface(run) {
  const P = PROFILE_N;
  const positions = new Float32Array(run.length * P * 3);
  run.forEach((q, i) => {
    profile(q.w, q.h, q.rf).forEach(([x, y], j) => {
      const p = add(q.c, add(mul(q.right, x), mul(q.up, y)));
      positions.set(p, (i * P + j) * 3);
    });
  });
  const idx = [];
  for (let i = 0; i < run.length - 1; i++)
    for (let j = 0; j < P - 1; j++) {
      const a = i * P + j;
      const b = a + P;
      const c = a + 1;
      const d = b + 1;
      idx.push(a, c, b, c, d, b);
    }
  return { positions, indices: new Uint32Array(idx) };
}

/**
 * visual channel: inner surface, outer shell (inner offset by `thick`), rim lips and both end faces.
 * Returns { positions, trk, face, indices } (normals: computeVertexNormals; strips have their own vertices).
 * trk = (s along, x across, y up, channel width), face = 0 inner, 1 outer shell, 2 rim, 3 end – for the surface patterns.
 */
export function runVisual(run, thick = 0.006) {
  const P = PROFILE_N;
  const pos = [];
  const trk = [];
  const face = [];
  const idx = [];
  const prof = run.map((q) => {
    const pin = profile(q.w, q.h, q.rf);
    // outward offset (2D normal away from the channel interior)
    const out = pin.map((p, j) => {
      const a = pin[Math.max(0, j - 1)];
      const b = pin[Math.min(P - 1, j + 1)];
      let nx = b[1] - a[1];
      let ny = -(b[0] - a[0]);
      const l = Math.hypot(nx, ny) || 1;
      nx /= l;
      ny /= l; // left-hand normal of a left→right walk = pointing down/outward
      return [p[0] + nx * thick, p[1] + ny * thick];
    });
    return { pin, out };
  });
  const world = (q, [x, y]) => add(q.c, add(mul(q.right, x), mul(q.up, y)));
  // strip along the run: get(i) → array of 2D points; flip – winding
  const strip = (get, flip, kind) => {
    const base = pos.length / 3;
    const n = get(0).length;
    run.forEach((q, i) => {
      for (const p of get(i)) {
        pos.push(...world(q, p));
        trk.push(q.s, p[0], p[1], q.w);
        face.push(kind);
      }
    });
    for (let i = 0; i < run.length - 1; i++)
      for (let j = 0; j < n - 1; j++) {
        const a = base + i * n + j;
        const b = a + n;
        const c = a + 1;
        const d = b + 1;
        if (flip) idx.push(a, b, c, c, b, d);
        else idx.push(a, c, b, c, d, b);
      }
  };
  strip((i) => prof[i].pin, false, 0);
  strip((i) => prof[i].out, true, 1);
  strip((i) => [prof[i].pin[0], prof[i].out[0]], true, 2);
  strip((i) => [prof[i].pin[P - 1], prof[i].out[P - 1]], false, 2);
  // end faces
  const endFace = (i, flip) => {
    const q = run[i];
    const base = pos.length / 3;
    for (let j = 0; j < P; j++) {
      pos.push(...world(q, prof[i].pin[j]), ...world(q, prof[i].out[j]));
      trk.push(q.s, ...prof[i].pin[j], q.w, q.s, ...prof[i].out[j], q.w);
      face.push(3, 3);
    }
    for (let j = 0; j < P - 1; j++) {
      const a = base + 2 * j;
      if (flip) idx.push(a, a + 1, a + 2, a + 2, a + 1, a + 3);
      else idx.push(a, a + 2, a + 1, a + 2, a + 3, a + 1);
    }
  };
  endFace(0, false);
  endFace(run.length - 1, true);
  return { positions: new Float32Array(pos), trk: new Float32Array(trk), face: new Float32Array(face), indices: new Uint32Array(idx) };
}

// ---------------------------------------------------------------- vortex funnel
/** funnel height below the rim at radius r: y = -k (1/r − 1/R), steeper cone inside rc */
export function funnelShape({ R, rh, rc, k, cone = 1.6 }) {
  const yc = -k * (1 / rc - 1 / R);
  const slopeC = k / (rc * rc); // continue the slope at rc linearly (a cone) down to the hole
  return (r) => (r >= rc ? -k * (1 / r - 1 / R) : yc - slopeC * (rc - r) * cone);
}

/** funnel surface + rim wall + drop tube as one triangle soup with inward/upward faces */
export function funnelSurface(F, { segments = 128, rings = 44 } = {}) {
  const y = funnelShape(F);
  const { center: C, R, rh, wall, tube } = F;
  const rs = [];
  rs.push({ r: R, y: wall }); // rim wall top
  rs.push({ r: R, y: 0 });
  for (let i = 1; i <= rings; i++) {
    const u = i / rings;
    const r = R - (R - rh) * (1 - (1 - u) * (1 - u)); // rings denser towards the hole (steeper there)
    rs.push({ r, y: y(r) });
  }
  // the drop tube below the hole
  const yh = y(rh);
  for (let i = 1; i <= 6; i++) rs.push({ r: rh, y: yh - (tube * i) / 6 });
  return lathe(C, rs, segments);
}

/** surface of revolution around a vertical axis at C; rs = [{ r, y }] top → bottom; faces point into the axis/up */
export function lathe(C, rs, segments, { outward = false } = {}) {
  const positions = new Float32Array(rs.length * segments * 3);
  rs.forEach(({ r, y }, i) => {
    for (let j = 0; j < segments; j++) {
      const a = (j / segments) * Math.PI * 2;
      positions.set([C[0] + r * Math.cos(a), C[1] + y, C[2] + r * Math.sin(a)], (i * segments + j) * 3);
    }
  });
  const idx = [];
  const P = (i, j) => [positions[(i * segments + j) * 3], positions[(i * segments + j) * 3 + 1], positions[(i * segments + j) * 3 + 2]];
  for (let i = 0; i < rs.length - 1; i++)
    for (let j = 0; j < segments; j++) {
      const j1 = (j + 1) % segments;
      const a = i * segments + j;
      const b = i * segments + j1;
      const c = (i + 1) * segments + j;
      const d = (i + 1) * segments + j1;
      // winding chosen from the hint: towards the axis, a bit above
      for (const [p, q, s] of [
        [a, b, c],
        [b, d, c],
      ]) {
        const pa = P(Math.floor(p / segments), p % segments);
        const pb = P(Math.floor(q / segments), q % segments);
        const pc = P(Math.floor(s / segments), s % segments);
        const n = cross(sub(pb, pa), sub(pc, pa));
        const mid = mul(add(add(pa, pb), pc), 1 / 3);
        let hint = sub([C[0], mid[1] + 0.03, C[2]], mid);
        if (outward) hint = mul(hint, -1);
        if (dot(n, hint) >= 0) idx.push(p, q, s);
        else idx.push(p, s, q);
      }
    }
  return { positions, indices: new Uint32Array(idx) };
}

