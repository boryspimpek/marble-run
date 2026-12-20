// The monster at the end of the pinball board: a foam body the track runs through, three eyes on stalks, teeth that keep
// the marbles in its mouth until it burps (course.js: BURP). The tongue is a piece of the track.
import { ToyBuilder, PAL } from '../toon.js';
import { sampleAt, tagRange } from '../geometry.js';
import { SIM } from '../playback.js';
import { cyl, ball } from '../view/toys.js';
import { BURP } from './course.js';
import { SWEET, rod } from './toys.js';

const FUR = 0x9a63e8;
const DARK = 0x7d48d6;
const ease = (x) => ((x = Math.min(1, Math.max(0, x))), x * x * (3 - 2 * x));

export function createMonster(THREE, { course, run, plastic, flat }) {
  const group = new THREE.Group();
  const [m0, m1] = tagRange(run, 'mouth');
  const q = sampleAt(run, m1);
  const grp = new THREE.Group(); // x to the side, y up, z towards the spectators
  grp.position.set(q.c[0], q.c[1] - 0.012, q.c[2]);
  grp.rotation.y = Math.atan2(q.f[0], q.f[2]);
  group.add(grp);

  // body: an outline with a hole, cut out of thick foam
  const rounded = (a, w, up, down) => {
    const [c, s] = [Math.cos(a), Math.sin(a)];
    return [Math.sign(c) * Math.abs(c) ** 0.8 * w, Math.sign(s) * Math.abs(s) ** 0.8 * (s > 0 ? up : down)];
  };
  const outline = new THREE.Shape();
  for (let i = 0; i <= 120; i++) {
    const a = -0.42 + (i / 120) * (Math.PI + 0.84);
    const r = 0.128 + 0.005 * Math.abs(Math.sin(a * 11));
    outline[i ? 'lineTo' : 'moveTo'](Math.cos(a) * r * 1.02, 0.052 + Math.sin(a) * r * 0.86);
  }
  const hole = new THREE.Path();
  for (let i = 0; i <= 60; i++) {
    const [x, y] = rounded((i / 60) * 2 * Math.PI, 0.07, 0.047, 0.03);
    hole[i ? 'lineTo' : 'moveTo'](x, 0.034 + y);
  }
  outline.holes.push(hole);
  const depth = m1 - m0 - 0.03;
  const body = new ToyBuilder(THREE);
  body.add(new THREE.ExtrudeGeometry(outline, { depth, bevelEnabled: true, bevelSize: 0.012, bevelThickness: 0.012, bevelSegments: 5 }), FUR, [0, 0.012, -depth - 0.014]);
  // lips, upper teeth, cheeks, spots, horns
  const lip = Array.from({ length: 60 }, (_, i) => {
    const [x, y] = rounded((i / 60) * 2 * Math.PI, 0.063, 0.041, 0.028);
    return new THREE.Vector3(x, 0.046 + y, 0.001);
  });
  body.add(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(lip, true), 120, 0.007, 12, true), 0x6f3fc0);
  for (let i = 0; i < 6; i++) body.add(cyl(THREE, 0.0085, 0.0008, i % 2 ? 0.014 : 0.019, 12), PAL.white, [(i - 2.5) * 0.0178, (i % 2 ? 0.079 : 0.0765) - Math.abs(i - 2.5) * 0.0028, -0.002]);
  for (const e of [-1, 1]) {
    body.add(ball(THREE, 0.014, 18), 0xff8fc0, [e * 0.098, 0.068, -0.002], null, [1, 0.75, 0.4]);
    body.add(cyl(THREE, 0.001, 0.014, 0.045, 16), SWEET.lemon, [e * 0.085, 0.165, -0.055], [0, 0, e * -0.5]);
    for (const [x, y, r] of [[0.1, 0.11, 0.009], [0.085, 0.133, 0.006], [0.112, 0.092, 0.005]]) body.add(ball(THREE, r, 14), DARK, [e * x, y, -0.001], null, [1, 1, 0.4]);
  }
  grp.add(body.mesh(flat));
  const eyes = [[-0.05, 0.172, 0.021], [0.004, 0.196, 0.026], [0.056, 0.17, 0.019]].map(([x, y, r], i) => {
    const stalk = new ToyBuilder(THREE);
    rod(stalk, [x * 0.8, 0.13, -0.035], [x, y + 0.01, -0.03], 0.0075, DARK, 14);
    grp.add(stalk.mesh(flat));
    const eye = new THREE.Group();
    eye.position.set(x, y + 0.02, -0.026);
    const t = new ToyBuilder(THREE);
    t.add(ball(THREE, r, 28), PAL.white);
    t.add(ball(THREE, r * 0.56, 22), [0x2fb593, 0xff8f2b, 0x2f8df0][i], [0, 0, r * 0.66], null, [1, 1, 0.75]);
    t.add(ball(THREE, r * 0.34, 18), 0x1d1426, [0, 0, r * 0.9], null, [1, 1, 0.6]);
    t.add(ball(THREE, r * 0.12, 10), PAL.white, [-r * 0.16, r * 0.2, r * 1.04]);
    eye.add(t.mesh(plastic));
    const lid = new ToyBuilder(THREE);
    lid.add(new THREE.SphereGeometry(r * 1.13, 26, 12, 0, Math.PI * 2, 0, Math.PI / 2), FUR);
    const lm = lid.mesh(flat);
    eye.add(lm);
    grp.add(eye);
    return { eye, lm, i };
  });
  // lower teeth: the gate of the physics
  const it = course.movers.find((m) => m.id === 'teeth');
  const tt = new ToyBuilder(THREE);
  for (let i = 0; i < 5; i++) tt.add(cyl(THREE, 0.0028, 0.0068, 0.024, 14), PAL.white, [0, 0, ((i + 0.5) / 5 - 0.5) * it.width], null, [0.62, 1, 1]);
  const teeth = tt.mesh(plastic);
  group.add(teeth);

  const eyeAt = new THREE.Vector3();
  const sees = (SIM.passes.board?.[0] ?? 1e9) - 0.8;
  const eats = SIM.passes.mouth?.[0] ?? BURP;
  return {
    group,
    /** where it stands */
    at: grp.position,
    /** dozes, sees them coming, its cheeks fill, it shakes, it burps. mid – the middle of the pack */
    update(t, mid) {
      const p = it.pose(t);
      teeth.position.set(...p.pos);
      teeth.quaternion.set(...p.quat);
      const full = t < BURP ? ease((t - eats) / 1.2) : 0;
      const shake = t < BURP ? ease((t - BURP + 1.1) / 1.0) : 0;
      const burp = t > BURP ? Math.exp(-(t - BURP) * 3.2) * Math.cos((t - BURP) * 21) : 0;
      grp.scale.set(1 + 0.045 * full + 0.07 * burp + shake * 0.012 * Math.sin(t * 61), 1 - 0.02 * full - 0.09 * burp + 0.008 * Math.sin(t * 2.6), 1);
      const back = ease((t - sees) / 0.5) * (1 - ease((t - eats) / 0.4)); // up, at the board
      const follow = ease((t - BURP) / 0.3);
      for (const { eye, lm, i } of eyes) {
        eye.getWorldPosition(eyeAt);
        const turn = Math.max(-0.7, Math.min(0.7, Math.atan2(mid.x - eyeAt.x, Math.max(0.05, mid.z - eyeAt.z)) - grp.rotation.y));
        const idle = [0.1 + Math.sin(t * 1.7 + i * 1.3) * 0.3, Math.sin(t * 1.3 + i * 2.1) * 0.7];
        const w = 1 - Math.max(back, follow);
        const roll = t * 13 + i * 2; // they spin before the burp
        eye.rotation.set(idle[0] * w - 0.75 * back + 0.45 * follow + shake * 0.6 * Math.sin(roll), idle[1] * w + back * 0.4 * Math.sin(t * 2.2 + i) + turn * follow + shake * 0.7 * Math.cos(roll), 0, 'YXZ');
        const blink = (t + i * 0.37) % 2.9 < 0.12;
        lm.rotation.x = blink ? 1.1 : t < sees ? -0.15 : -0.95;
      }
    },
  };
}
