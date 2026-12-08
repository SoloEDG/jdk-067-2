import type { Level, Point } from '../../../shared/document';

/*
 * Top-down practice walkway. The party lines up on the west bank (S) and walks
 * due east over three springy planks (P), one tile each. Each plank is held at
 * its west and east edges; neighbouring planks share the bearing on the edge
 * between them, and the last plank's east end rests on the far bank (B), where
 * the exit (E) opens.
 *
 *   y=0  S  S  .  .  .  .  .  .     west bank (line-up space)
 *   y=1  S  S  P  P  P  B  E  .     start / planks / far bank / exit
 *   y=2  S  S  .  .  .  .  .  .     west bank (line-up space)
 *
 * Bearings sit on the tile edges at x=1.5, 2.5, 3.5, 4.5: bearing 0 holds plank
 * 0's west end; bearing 1 is shared by planks 0 and 1; bearing 2 is shared by
 * planks 1 and 2; bearing 3 holds plank 2's east end.
 *
 * Deflection: +2 per character on the plank per beat, +2 coupling when either
 * bearing under it is shared, +2 overload above design load, -2 recovery once
 * empty. Threshold 6: one walker crossing alone peaks at 2 and recovers; a
 * walker who lingers reaches 6 on the third loaded beat. Once cracked the plank
 * stops taking load, stays shut, and refuses any new footfall.
 */
export const walkway: Level = {
  name: '三跨弹性走道',
  map: [
    'SS......',
    'SSPPPBE.',
    'SS......',
  ],
  spawn: { x: 1, y: 1 },
  exit: { x: 6, y: 1 },
  planks: [{ x: 2, y: 1 }, { x: 3, y: 1 }, { x: 4, y: 1 }],
  threshold: 6,
  unitStrain: 2,
  recovery: 2,
  couple: 2,
  overload: 2,
  capacity: 2,
};

/** Bearings on the tile edges: bank edge, two shared edges, far bank edge. */
export const bearings: readonly Point[] = [
  { x: 1.5, y: 1 }, { x: 2.5, y: 1 }, { x: 3.5, y: 1 }, { x: 4.5, y: 1 },
];

export function planksOnBearing(bearing: number): readonly number[] {
  return [bearing - 1, bearing].filter(index => index >= 0 && index < walkway.planks.length);
}

export function plankAt(point: Point): number | null {
  const index = walkway.planks.findIndex(plank => plank.x === point.x && plank.y === point.y);
  return index < 0 ? null : index;
}
