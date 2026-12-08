import type { Direction, Level, PlankState, Point, World } from '../../../shared/document';
import { addDirection, samePoint } from '../../../shared/grid';
import { plankAt, walkway } from '../model/level';

/**
 * Breadth-first route over intact, walkable tiles. Planks that have cracked are
 * not walkable, so a route that crosses them simply does not exist any more.
 */
export function routeTo(world: World, from: Point, target: Point): Direction[] | null {
  const visited = new Set([key(from)]);
  const queue: { position: Point; steps: Direction[] }[] = [{ position: from, steps: [] }];
  for (const node of queue) {
    if (samePoint(node.position, target)) return node.steps;
    for (const direction of ['right', 'down', 'up', 'left'] as const) {
      const next = addDirection(node.position, direction);
      if (visited.has(key(next)) || blocked(walkway, world.planks, next)) continue;
      visited.add(key(next));
      queue.push({ position: next, steps: [...node.steps, direction] });
    }
  }
  return null;
}

export function blocked(level: Level, planks: readonly PlankState[], point: Point): boolean {
  const tile = level.map[point.y]?.[point.x];
  if (tile === undefined || tile === '.') return true;
  const plank = plankAt(point);
  return plank !== null && planks[plank].cracked;
}

function key(point: Point) {
  return point.y + ':' + point.x;
}
