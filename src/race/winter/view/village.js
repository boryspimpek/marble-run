// The picture of winter zone 2 (zones/village.js): snowmen on turning stands that wobble when hit, the ice cave with its
// bells, the Christmas tree with blinking lights round which the spiral winds, the pile of presents.
import { ToyBuilder, PAL, rbox } from '../../toon.js';
import { SNOWMAN, BELL, TREE } from '../zones/village.js';
import { sampleAt, runPoint, onRun, tagRange } from '../../geometry.js';
import { wobble } from '../../playback.js';
import { cyl, ball } from '../../view/toys.js';
import { SNOW, SNOW2, GOLD, FIR, snowman, bell, present, fir } from './toys.js';
import { lamps } from './mountain.js';

const ICE = [0xbfe8fb, 0x9fd8f3, 0xd8f3ff];

export function buildVillageView(THREE, { course, plastic, matte, floorAt }) {
  const zone = course.zones.village;
  const group = new THREE.Group();
  const b = new ToyBuilder(THREE);
  const icy = new ToyBuilder(THREE);
  const light = lamps(THREE, group);
  const V = (p) => new THREE.Vector3(...p);
  const rod = (bb, p, q, r, color, n = 10) => {
    const v = V(q).sub(V(p));
    bb.add(cyl(THREE, 1, 1, 1, n), color, p.map((x, i) => (x + q[i]) / 2), new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), v.clone().normalize()), [r, v.length(), r]);
  };
  const run = (id) => course.runs.find((r) => r.id === id).run;
  const react = [];

  // ---- snowmen on their music-box stands
  for (const m of zone.movers.filter((q) => q.look === 'snowman')) {
    const g = new ToyBuilder(THREE);
    g.add(cyl(THREE, SNOWMAN.r * 1.15, SNOWMAN.r * 1.25, 0.003, 24), [PAL.red, PAL.blue, PAL.green, PAL.purple][m.index % 4], [0, 0.0015, 0]);
    for (let i = 0; i < 8; i++) g.add(ball(THREE, 0.0011, 6), GOLD, [Math.cos(i * 0.785) * SNOWMAN.r * 1.2, 0.0022, Math.sin(i * 0.785) * SNOWMAN.r * 1.2]);
    snowman(g, [0, 0.0, 0], SNOWMAN.r, m.index);
    const mesh = g.mesh(plastic);
    group.add(mesh);
    mesh.position.set(...m.pos);
    react.push((t) => {
      const w = wobble(m.id, t);
      mesh.quaternion.set(...m.pose(t).quat);
      mesh.scale.set(1 + w * 0.12, 1 - w * 0.16, 1 + w * 0.12);
    });
  }

  const build = {
    // arches of ice blocks over the cave run, icicles hanging from them, snow on top
    iceCave: (it) => {
      const C = run(it.run);
      it.arches.forEach((s, i) => {
        const q = sampleAt(C, s);
        const w = q.w / 2 + 0.012;
        const at = onRun(C, s);
        const top = BELL.gap + 2 * BELL.r + BELL.rope;
        b.at(at.pos, at.quat, 1, () => {
          const n = 9;
          for (let k = 0; k < n; k++) {
            const a = (k / (n - 1)) * Math.PI;
            const r = w + 0.006;
            icy.matrix = b.matrix;
            icy.add(rbox(0.014, 0.016, 0.02, 0.004), ICE[(k + i) % 3], [0, Math.sin(a) * (top - 0.004) * 0.98 + 0.004, Math.cos(a) * r], [-(a - Math.PI / 2), 0, 0]);
            icy.matrix = null;
          }
          b.add(rbox(0.016, 0.007, 2 * w * 0.75, 0.003), SNOW, [0, top + 0.01, 0]);
          for (let k = 0; k < 5; k++) {
            const z = ((k + 0.5) / 5 - 0.5) * 2 * w * 0.7;
            if (Math.abs(z) < q.w / 2 - 0.012) continue; // not over the lane: they would hide the marbles
            icy.matrix = b.matrix;
            icy.add(cyl(THREE, 0.0035, 0.0002, 0.02 + (k % 2) * 0.012, 8), ICE[2], [0, top - 0.01 - (k % 2) * 0.006, z]);
            icy.matrix = null;
          }
        });
      });
    },
    // the Christmas tree: tiers of branches with snow, baubles and a string of lights, a gold star on top
    xmasTree: (it) => {
      const H = it.height + 0.16;
      const tiers = 7;
      b.at(it.pos, null, 1, () => {
        b.add(cyl(THREE, TREE.trunk, TREE.trunk * 1.1, 0.05, 16), PAL.woodDark, [0, -0.02, 0]);
        b.add(cyl(THREE, 0.055, 0.065, 0.03, 20), PAL.red, [0, -0.04, 0]); // a pot wrapped in red
        b.add(cyl(THREE, 0.056, 0.056, 0.006, 20), GOLD, [0, -0.028, 0]);
        for (let i = 0; i < tiers; i++) {
          const u = i / (tiers - 1);
          const r = TREE.crown * (1 - 0.82 * u);
          const y = 0.01 + u * (H - 0.06);
          b.add(cyl(THREE, r * 0.18, r, 0.07, 28), FIR[i % 2], [0, y + 0.035, 0]);
          b.add(cyl(THREE, r * 0.16, r * 0.55, 0.014, 28), SNOW, [0, y + 0.064, 0]);
          for (let k = 0; k < 7; k++) {
            const a = k * 0.9 + i * 1.7;
            b.add(ball(THREE, 0.0075, 14), [PAL.red, GOLD, PAL.blue, PAL.purple, PAL.pink][(k + i) % 5], [Math.cos(a) * r * 0.93, y + 0.006, Math.sin(a) * r * 0.93]);
          }
          for (let k = 0; k < 11; k++) {
            const a = k * 0.571 + i * 0.4;
            const c = [0xff5a4a, 0xffd23a, 0x5ae06a, 0x52b6ff][k % 4];
            light.add([it.pos[0] + Math.cos(a) * r * 0.82, it.pos[1] + y + 0.025, it.pos[2] + Math.sin(a) * r * 0.82], 0.0045, (t) => (Math.floor(t * 2.2 + k * 0.37 + i * 0.5) % 3 ? c : 0x3a3346));
          }
        }
        const star = new THREE.Shape();
        for (let k = 0; k < 10; k++) {
          const a = (k / 10) * Math.PI * 2 + Math.PI / 2;
          const r = k % 2 ? 0.014 : 0.034;
          k ? star.lineTo(Math.cos(a) * r, Math.sin(a) * r) : star.moveTo(Math.cos(a) * r, Math.sin(a) * r);
        }
        b.add(new THREE.ExtrudeGeometry(star, { depth: 0.01, bevelEnabled: false }), GOLD, [0, H + 0.035, -0.005]);
      });
    },
    // the presents: the run goes through the biggest one, more of them piled round it
    giftPile: (it) => {
      const P = run(it.run);
      const L = P.at(-1).s;
      const cols = [[PAL.red, GOLD], [PAL.blue, PAL.white], [PAL.purple, PAL.yellow], [PAL.yellow, PAL.red], [PAL.teal, PAL.pink], [PAL.pink, PAL.white]];
      for (const [s, x, w, h, k] of [[L * 0.3, -0.1, 0.09, 0.07, 0], [L * 0.75, -0.11, 0.08, 0.1, 1], [L * 0.2, 0.1, 0.1, 0.06, 2], [L * 0.6, 0.11, 0.075, 0.085, 3], [L * 0.95, 0.09, 0.06, 0.05, 4]]) {
        const at = onRun(P, Math.min(L, s), x, 0);
        const g = floorAt(at.pos[0], at.pos[2], at.pos[1]);
        present(b, [at.pos[0], g, at.pos[2]], Math.atan2(-sampleAt(P, s).f[2], sampleAt(P, s).f[0]) + k * 0.3, [w, at.pos[1] - g + h * 0.4, w * 0.9], ...cols[k]);
      }
    },
  };
  zone.fixed.forEach((it) => build[it.look]?.(it));

  // ---- railing round the spiral: red and white posts and a white handrail where the (physical) walls are
  const V3 = run('V3');
  const [h0, h1] = tagRange(V3, 'tree');
  for (const side of [-1, 1]) {
    const at = (s, y) => {
      const q = sampleAt(V3, s);
      return runPoint(V3, s, side * (q.w / 2 + 0.003), y * q.h);
    };
    const rail = [];
    for (let s = h0; s <= h1; s += 0.012) rail.push(V(at(s, 1)));
    b.add(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(rail), rail.length * 2, 0.0026, 8), PAL.white);
    for (let s = h0 + 0.03, i = 0; s < h1 - 0.02; s += side > 0 ? 0.026 : 0.034, i++) rod(b, at(s, 0.1), at(s, 1), 0.0019, i % 2 ? PAL.red : PAL.white, 8);
  }

  // ---- little fir trees and snow heaps round the snowfield
  const SF = run('SF');
  for (let i = 0; i < 12; i++) {
    const side = i % 2 ? 1 : -1;
    const s = 0.04 + (i >> 1) * 0.13;
    const at = onRun(SF, s, side * (SF[0].w / 2 + 0.03 + 0.02 * Math.abs(Math.sin(i * 7))), -0.004);
    if (i % 3) fir(b, at.pos, 0.75 + 0.3 * Math.abs(Math.sin(i * 3.1)));
    else b.add(ball(THREE, 0.022, 14), i % 2 ? SNOW : SNOW2, at.pos, null, [1.3, 0.6, 1.1]);
  }

  group.add(b.mesh(plastic), icy.mesh(matte));

  // ---- bells
  const props = zone.props.map((p) => {
    const g = new ToyBuilder(THREE);
    if (p.look === 'bell') bell(g, BELL.rope, BELL.r);
    const mesh = g.mesh(plastic);
    group.add(mesh);
    return { id: p.id, mesh };
  });

  return {
    group,
    update(t, playProp, look) {
      light.update(t);
      for (const { id, mesh } of props) playProp(id, t, mesh.position, mesh.quaternion);
      for (const f of react) f(t, look);
    },
  };
}
