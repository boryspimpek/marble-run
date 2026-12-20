// The six marbles, the same in every film, and how they stand before the start.
import { runPoint, BALL_R } from './geometry.js';

export const MARBLES = [
  { name: 'red', color: '#e8322e' },
  { name: 'orange', color: '#ff8a1c' },
  { name: 'yellow', color: '#f7d21e' },
  { name: 'green', color: '#2fae4a' },
  { name: 'blue', color: '#1f7ee8' },
  { name: 'purple', color: '#9a3bd0' },
];

/** tiny differences of the starting positions: another seed = another race on the same course */
export const jitter = (seed) => (i, k) => Math.sin((i + 1) * 12.9898 + (seed + 1) * 78.233 * (k + 1)) * 0.0016;

/** a loose row behind the gate at arclength s of the run */
export function lineUp(run, s, seed, pitch = 0.029) {
  const jit = jitter(seed);
  return MARBLES.map((m, i) => ({
    ...m,
    pos: runPoint(run, s - ((i * 7) % 3) * 0.004 + jit(i, 1), (i - (MARBLES.length - 1) / 2) * pitch + jit(i, 0), BALL_R + 0.0005),
  }));
}
