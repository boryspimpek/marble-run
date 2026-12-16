// The picture of winter zone 3 (zones/rink.js): the frozen pond (the funnel) on candy-cane legs with a snowy ledge round
// it, penguins skating round the ledge and cheering on the rim, the ice block that catches the marbles below.
import { ToyBuilder, PAL, rbox } from '../../toon.js';
import { funnelSurface } from '../../geometry.js';
import { cyl, ball } from '../../view/toys.js';
import { SNOW, SNOW2, penguin, cane, fir } from './toys.js';
import { pondMaterial } from './surfaces.js';

export function buildRinkView(THREE, { course, plastic, floorAt }) {
  const zone = course.zones.rink;
  const group = new THREE.Group();
  const b = new ToyBuilder(THREE);
  const F = zone.F;
  const C = F.center;

  // the pond
  const g = new THREE.BufferGeometry();
  const f = funnelSurface(F);
  g.setAttribute('position', new THREE.BufferAttribute(f.positions, 3));
  g.setIndex(new THREE.BufferAttribute(f.indices, 1));
  g.computeVertexNormals();
  const pond = new THREE.Mesh(g, pondMaterial(THREE, F));
  pond.castShadow = pond.receiveShadow = true;
  group.add(pond);

  // snowy ledge round the rim, snow balls on it, the legs
  const top = C[1] + F.wall;
  const R = F.R;
  b.add(new THREE.TorusGeometry(R + 0.004, 0.006, 10, 90), SNOW, [C[0], top, C[2]], [Math.PI / 2, 0, 0]);
  const ledge = new THREE.Shape();
  ledge.absarc(0, 0, R + 0.075, 0, Math.PI * 2, false);
  const hole = new THREE.Path();
  hole.absarc(0, 0, R + 0.002, 0, Math.PI * 2, true);
  ledge.holes.push(hole);
  b.add(new THREE.ExtrudeGeometry(ledge, { depth: 0.012, bevelEnabled: true, bevelSize: 0.004, bevelThickness: 0.004, curveSegments: 64 }), SNOW, [C[0], top - 0.012, C[2]], [Math.PI / 2, 0, 0]);
  // under the rim wall: a cylinder skirt down to the bowl, so it does not look paper thin
  b.add(new THREE.CylinderGeometry(R + 0.004, R + 0.004, F.wall + 0.01, 72, 1, true), SNOW2, [C[0], C[1] + F.wall / 2 - 0.004, C[2]]);
  const floor = floorAt(C[0], C[2], C[1] - 0.06);
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2 + 0.3;
    const p = [C[0] + Math.cos(a) * (R + 0.04), top - 0.014, C[2] + Math.sin(a) * (R + 0.04)];
    cane(b, p, floorAt(p[0], p[2], p[1]), 0.009, i);
  }
  // penguins cheering on the outer part of the ledge
  for (let i = 0; i < 7; i++) {
    const a = (i / 7) * Math.PI * 2 + 1.1;
    if (i === 3) continue;
    penguin(b, [C[0] + Math.cos(a) * (R + 0.05), top + 0.0, C[2] + Math.sin(a) * (R + 0.05)], [0, -a + Math.PI, 0], 1.1, [PAL.red, PAL.blue, PAL.green, PAL.yellow, PAL.purple, PAL.pink][i % 6]);
  }
  // fir trees on the snow below
  for (const [a, s] of [[0.4, 1.8], [1.2, 2.2], [2.6, 1.6], [4.3, 2.0], [5.4, 1.5]]) {
    const p = [C[0] + Math.cos(a) * (R + 0.2), 0, C[2] + Math.sin(a) * (R + 0.2)];
    fir(b, [p[0], floorAt(p[0], p[2], floor + 0.2), p[2]], s);
  }

  // the block of ice the marbles land against
  const back = zone.fixed.find((i) => i.look === 'backstop');
  b.add(rbox(...back.size, 0.004), 0xbfe8fb, back.pos, back.quat);
  group.add(b.mesh(plastic));

  // two penguins skating round the ledge
  const skaters = [0, 1].map((k) => {
    const s = new ToyBuilder(THREE);
    penguin(s, [0, 0, 0], [0, 0, 0], 1.15, k ? PAL.orange : PAL.teal);
    s.add(cyl(THREE, 0.0028, 0.0028, 0.006, 10), PAL.red, [0, 0.042, 0]); // a bobble hat
    s.add(ball(THREE, 0.0028, 8), PAL.white, [0, 0.046, 0]);
    const m = s.mesh(plastic);
    group.add(m);
    return m;
  });

  return {
    group,
    update(t) {
      skaters.forEach((m, k) => {
        const a = t * (0.55 + k * 0.12) + k * 2.6;
        const r = R + 0.036 + 0.008 * Math.sin(t * 1.7 + k);
        m.position.set(C[0] + Math.cos(a) * r, top + 0.002, C[2] + Math.sin(a) * r);
        m.rotation.set(0, -a - Math.PI / 2, 0.18 * Math.sin(t * 5 + k)); // facing the way it skates
      });
    },
  };
}
