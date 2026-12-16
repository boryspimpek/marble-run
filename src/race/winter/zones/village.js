// Winter zone 2 – THE VILLAGE: a snowfield with snowmen turning slowly on their music-box stands → an ice cave with
// brass jingle bells hanging free from its arches (the marbles knock them and they ring) → two turns of a spiral round
// the Christmas tree → through a pile of presents.
import { buildRun, onRun, tagRange, sampleAt, vec, qmul, qaxis } from '../../geometry.js';

const { add, mul, norm } = vec;
export const SNOWMAN = { r: 0.0155 }; // the bottom ball; the collider is that ball
export const BELL = { r: 0.0145, rope: 0.085, gap: 0.007 }; // a round jingle bell; its bottom this high above the ice
export const TREE_R = 0.25; // radius of the spiral
export const TREE = { trunk: 0.03, crown: 0.19 }; // the tree inside: widest tier

export function villageZone(start, yaw0) {
  const yaw = (q) => Math.atan2(q.f[2], q.f[0]);
  const boards = { smooth: 0.08, rf: 0.005 };
  // ------------------------------------------------------------ out of the jump, round to the snowfield
  const V1 = buildRun(start, yaw0, [
    { turn: -90, r: 0.3, slope: 1, bank: 2, w: 0.115, h: 0.026, tag: 'bendV' },
    { len: 0.2, slope: 1, h: 0.028, w1: 0.3, tag: 'widen' },
  ], boards);
  const SF = buildRun(V1.at(-1).c, yaw(V1.at(-1)), [
    { len: 0.08, slope: 2, w: 0.3, h: 0.03, tag: 'snowfield' },
    { len: 0.6, slope: 2, tag: 'snowfield' }, // soft snow: 2° rolls like 1.5° on felt
    { len: 0.06, slope: 2, tag: 'snowfield' },
  ], { smooth: 0.06, rf: 0.006 });
  // ------------------------------------------------------------ narrow again, round to the cave
  const V2 = buildRun(SF.at(-1).c, yaw(SF.at(-1)), [
    { len: 0.28, slope: 1, w: 0.323, w1: 0.1, h: 0.028, tag: 'merge2' },
    { len: 0.12, slope: 1, tag: 'toCave' },
    { turn: -90, r: 0.3, slope: 1, bank: 2, tag: 'bendC' },
    { len: 0.14, slope: 1, w1: 0.072, h: 0.03, tag: 'toCave' },
  ], boards);
  const C = buildRun(V2.at(-1).c, yaw(V2.at(-1)), [
    { len: 0.95, slope: 1.5, w: 0.072, h: 0.034, tag: 'cave' },
    { len: 0.16, slope: 1, tag: 'fromCave' },
  ], { smooth: 0.06, rf: 0.008 });
  // ------------------------------------------------------------ round the Christmas tree, through the presents
  const V3 = buildRun(C.at(-1).c, yaw(C.at(-1)), [
    { len: 0.2, slope: 1, w: 0.075, h: 0.026, tag: 'toTree' },
    { turn: -720, r: TREE_R, slope: 1.5, bank: 2, h: 0.026, tag: 'tree' }, // two turns, clockwise seen from above
    { len: 0.12, slope: 1, tag: 'fromTree' },
  ], boards);
  const P = buildRun(V3.at(-1).c, yaw(V3.at(-1)), [
    { len: 0.42, slope: 1, w: 0.078, h: 0.036, tag: 'gifts' },
  ], { smooth: 0.05, rf: 0.03 });

  const fixed = [];
  const movers = [];
  const props = [];

  // ------------------------------------------------------------ snowmen: on turning stands, staggered
  const men = [];
  const L = SF.at(-1).s;
  const rows = 6;
  for (let i = 0; i < rows; i++) {
    const s = 0.07 + ((L - 0.14) * i) / (rows - 1);
    // every gap (also to the kerb) wider than two marbles: two marbles side by side wedge into a narrower one for good
    const n = i % 2 ? 2 : 3;
    for (let j = 0; j < n; j++) {
      const k = Math.sin(i * 37.7 + j * 91.3) * 43758.5;
      const u = k - Math.floor(k);
      const x = (j - (n - 1) / 2) * (n === 2 ? 0.15 : 0.083) + (u - 0.5) * 0.003;
      const id = `man${men.length}`;
      men.push(id);
      const on = onRun(SF, s + (u - 0.5) * 0.02, x, 0, u * 6);
      const spin = (men.length % 2 ? 1 : -1) * 1.3; // they turn slowly, so no marble can come to rest against one
      movers.push({ look: 'snowman', id, react: true, mat: 'snowman', index: men.length - 1, ...on, pose: (t) => ({ pos: on.pos, quat: qmul(on.quat, qaxis([0, 1, 0], spin * t)) }), shapes: [{ t: 'ball', r: SNOWMAN.r, pos: [0, SNOWMAN.r, 0] }] });
    }
  }

  // ------------------------------------------------------------ the ice cave: arches, a bell hanging from every other one
  const [c0, c1] = tagRange(C, 'cave');
  const arches = [];
  for (let s = c0 + 0.05; s < c1 - 0.02; s += 0.1) arches.push(s);
  fixed.push({ look: 'iceCave', run: 'C', arches, shapes: [] });
  const bells = [];
  arches.forEach((s, i) => {
    if (i < 1 || i > 7) return;
    const q = sampleAt(C, s);
    const side = i % 2 ? 1 : -1;
    // the bell hangs free just outside the wall and swings sideways: a marble that hits it always touches it on its
    // inner side, so the bell swings out over the (low) wall and the marble is pushed towards the middle. A bell
    // hanging in the lane would hold a slow marble back for good, and one that is pushed to and fro presses it down
    // at the end of its swing. The lane is narrow, so the marbles wander into the bells often enough.
    const x = side * (q.w / 2 + BELL.r - 0.006); // only its inner edge reaches into the lane
    const top = BELL.gap + 2 * BELL.r + BELL.rope;
    const id = `bell${bells.length}`;
    bells.push(id);
    props.push({
      id,
      look: 'bell',
      mat: 'bell',
      index: bells.length - 1,
      ...onRun(C, s, x, top),
      hinge: { axis: [1, 0, 0], free: true, friction: 0.00002 },
      shapes: [{ t: 'ball', r: BELL.r, pos: [0, -BELL.rope - BELL.r, 0], density: 250 }], // hollow brass: ~3 g
    });
  });

  // ------------------------------------------------------------ the Christmas tree the spiral winds round
  const [h0, h1] = tagRange(V3, 'tree');
  const q0 = sampleAt(V3, h0);
  const right = norm([q0.right[0], 0, q0.right[2]]);
  const centre = add(q0.c, mul(right, TREE_R)); // a right-hand spiral: the tree is on the right
  const yTop = q0.c[1];
  const yBot = sampleAt(V3, h1).c[1];
  fixed.push({ look: 'xmasTree', mat: 'wood', pos: [centre[0], yBot, centre[2]], quat: [0, 0, 0, 1], height: yTop - yBot, shapes: [{ t: 'cyl', r: TREE.trunk, hh: (yTop - yBot) / 2 + 0.04, pos: [0, (yTop - yBot) / 2, 0] }] });
  fixed.push({ look: 'giftPile', run: 'P', shapes: [] });

  // ------------------------------------------------------------ sounds: the snowmen's music boxes tick quietly
  const sounds = (T) => {
    const out = [];
    for (let t = 0.3; t < T; t += 0.5) {
      const m = movers[Math.floor(t * 2) % movers.length];
      out.push({ t, kind: 'tick', v: 0.25, x: m.pos[0], y: m.pos[1], z: m.pos[2] });
    }
    return out;
  };

  // ------------------------------------------------------------ ground: two snowy boxes, the snowfield's and the tree's
  const lowest = (...R) => Math.min(...R.flatMap((r) => r.map((q) => q.c[1])));
  const xs = (...R) => R.flatMap((r) => r.map((q) => q.c[0]));
  const zs = (...R) => R.flatMap((r) => r.map((q) => q.c[2]));
  const split = centre[0] + TREE_R + 0.12; // between the tree and the cave's first arch
  const grounds = [
    { look: 'snow', y: lowest(SF, V2, C) - 0.045, x: [split, Math.max(...xs(SF, V2)) + 0.3], z: [start[2] + 0.25, Math.max(...zs(C)) + 0.3] },
    { look: 'snow', y: lowest(V3, P) - 0.04, x: [Math.min(...xs(V3, P)) - 0.14, split], z: [Math.min(...zs(V3, P)) - 0.14, Math.max(...zs(V3, C)) + 0.3] },
  ];

  const end = P.at(-1);
  const road = (id, run, look, mat, more = {}) => ({ id, run, look, mat, pillar: 'cane', ...more });
  return {
    id: 'village',
    runs: [road('V1', V1, 'snowRun', 'wood'), road('SF', SF, 'snowfield', 'snow'), road('V2', V2, 'snowRun', 'wood'), road('C', C, 'ice', 'ice', { railing: ['cave', 'cave', 0.006] }), road('V3', V3, 'snowRun', 'wood', { railing: ['tree', 'tree'] }), road('P', P, 'gift', 'wood')],
    fixed,
    movers,
    props,
    chains: [],
    sounds,
    grounds,
    men,
    bells,
    tree: { centre, yTop, yBot },
    end: { c: end.c, yaw: yaw(end) },
  };
}
