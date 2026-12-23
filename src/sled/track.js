// Sled ride: the route as a list of sections → a sampled line with speed. Pure data, no three.js (metres, seconds).
// Shape and speed are integrated together: gravity along the slope, runner friction and air drag, so a flight is the real
// parabola of the speed at the lip and the landing ramp always starts at the angle the sled arrives with.
//   len – metres, turn – degrees (+ left), slope – degrees reached after `blend` of the section, air – seconds of flight
export const SECTIONS = [
  { id: 'top', name: 'Szczyt', len: 11, slope: -9, blend: 0.8 },
  { id: 'drop', name: 'Pierwszy zjazd', len: 46, slope: -25, blend: 0.35, turn: -14 },
  { id: 'bend', name: 'Długi zakręt', len: 62, slope: -5, blend: 0.3, turn: 125 },
  { id: 'climb', name: 'Pod górkę', len: 38, slope: 8, blend: 0.4 },
  { id: 'run', name: 'Zjazd na skocznię', len: 50, slope: -27, blend: 0.4 },
  { id: 'lip', name: 'Próg', len: 12, slope: 12, blend: 1 },
  { id: 'jump', name: 'Lot', air: 1.8 },
  { id: 'land', name: 'Lądowanie', len: 30, slope: -5, blend: 0.8 },
  { id: 'esses1', name: 'Zakręty w lesie', len: 46, slope: -5, turn: -70 },
  { id: 'esses2', name: 'Zakręty w lesie', len: 54, slope: -6, turn: 95 },
  { id: 'esses3', name: 'Zakręty w lesie', len: 48, slope: -5, turn: -75 },
  { id: 'tree', name: 'Wielkie drzewo', len: 52, slope: -6 },
  { id: 'tunnel', name: 'Tunel', len: 46, slope: -8, turn: 45 },
  { id: 'finish', name: 'Meta', len: 36, slope: 0, blend: 0.3, brake: 0.24 },
];
export const DS = 0.25;
const G = 9.81;
const FRICTION = 0.035;
const DRAG = 0.006;
const HOLD = 2.2; // the gate opens
const rad = Math.PI / 180;
const smooth = (a, b, x) => ((x = Math.max(0, Math.min(1, (x - a) / (b - a)))), x * x * (3 - 2 * x));

export function buildTrack() {
  const P = []; // { x, y, z, h, p, k, v, t, id, u }
  const spans = {};
  let [x, y, z, h, p, v, t] = [0, 0, 0, 0, -3 * rad, 1.6, HOLD];
  for (const q of SECTIONS) {
    const i0 = P.length;
    const p0 = p;
    const v0 = v;
    const [vx, vy0] = [v0 * Math.cos(p0), v0 * Math.sin(p0)];
    const t0 = t;
    for (let i = 0; q.air ? t - t0 < q.air : i * DS < q.len - 1e-6; i++) {
      const u = q.air ? (t - t0) / q.air : (i * DS) / q.len;
      let k = 0;
      if (q.air) p = Math.atan2(vy0 - G * (t - t0), vx);
      else {
        p = p0 + (q.slope * rad - p0) * smooth(0, q.blend ?? 0.5, u);
        k = (((q.turn ?? 0) * rad) / (q.len * 0.7)) * smooth(0, 0.3, u) * (1 - smooth(0.7, 1, u));
      }
      P.push({ x, y, z, h, p, k, v, t, id: q.id, u });
      const a = -G * Math.sin(p) - (q.air ? 0 : G * Math.cos(p) * (FRICTION + (q.brake ?? 0) * smooth(0.1, 0.5, u)) + DRAG * v * v);
      const v1 = Math.sqrt(Math.max(1, v * v + 2 * a * DS));
      t += (2 * DS) / (v + v1);
      v = v1;
      h += k * DS;
      x += Math.sin(h) * Math.cos(p) * DS;
      y += Math.sin(p) * DS;
      z += Math.cos(h) * Math.cos(p) * DS;
    }
    spans[q.id] = { i0, i1: P.length - 1, name: q.name, t0: P[i0].t, t1: t };
  }
  // banking: leans into the bend like the sled would, smoothed so it never jerks
  const raw = P.map((s) => Math.max(-0.62, Math.min(0.62, Math.atan((s.v * s.v * s.k) / G) * 0.75)));
  const R = 16;
  P.forEach((s, i) => {
    let sum = 0;
    for (let j = -R; j <= R; j++) sum += raw[Math.max(0, Math.min(P.length - 1, i + j))];
    s.bank = sum / (2 * R + 1);
  });
  return { P, spans, start: HOLD, end: P[P.length - 1].t };
}

/** fractional index at time t */
export function indexAt(track, t) {
  const { P } = track;
  if (t <= P[0].t) return 0;
  let [a, b] = [0, P.length - 1];
  if (t >= P[b].t) return b;
  while (b - a > 1) {
    const m = (a + b) >> 1;
    if (P[m].t <= t) a = m;
    else b = m;
  }
  return a + (t - P[a].t) / (P[b].t - P[a].t);
}

/** the route in words: times, speeds, and the places where it comes too close to itself */
export function report(track) {
  const { P, spans } = track;
  const out = Object.entries(spans).map(([id, s]) => {
    const part = P.slice(s.i0, s.i1 + 1);
    const vs = part.map((q) => q.v);
    const g = Math.max(...part.map((q) => (q.v * q.v * Math.abs(q.k)) / G));
    return `${id.padEnd(8)} ${s.t0.toFixed(1).padStart(5)}–${s.t1.toFixed(1).padEnd(5)} s  v ${vs[0].toFixed(1)}→${vs[vs.length - 1].toFixed(1)} (min ${Math.min(...vs).toFixed(1)})  y ${part[0].y.toFixed(1)}  side ${g.toFixed(1)} g`;
  });
  let near = { d: Infinity };
  for (let i = 0; i < P.length; i += 8)
    for (let j = i + 200; j < P.length; j += 8) {
      const d = Math.hypot(P[i].x - P[j].x, P[i].z - P[j].z);
      if (d < near.d) near = { d, a: P[i].id, b: P[j].id, dy: P[i].y - P[j].y };
    }
  out.push(`length ${(P.length * DS).toFixed(0)} m, end ${track.end.toFixed(1)} s, closest to itself ${near.d.toFixed(1)} m (${near.a} / ${near.b}, ${near.dy.toFixed(1)} m apart in height)`);
  return out.join('\n');
}
