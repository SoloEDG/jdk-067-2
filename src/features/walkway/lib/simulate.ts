import type {
  Action, Actor, BlockEvent, CrackEvent, Direction, Footfall, Frame, Level, Outcome, PlankState, Point,
  SupportState, World,
} from '../../../shared/document';
import { addDirection, samePoint } from '../../../shared/grid';
import { planksOnBearing, plankAt, walkway } from '../model/level';

export function initialWorld(active: number): World {
  return {
    tick: 0,
    actors: Array.from({ length: active }, (_, index) => ({
      id: index + 1, position: walkway.spawn, state: 'walking' as const,
    })),
    planks: walkway.planks.map(() => ({ strain: 0, cracked: false, crackTick: null, crackActor: null })),
    supports: Array.from({ length: walkway.planks.length + 1 }, (_, bearing) => ({
      ends: [0, 0], load: 0, capacity: walkway.capacity, status: 'idle' as const,
      planks: planksOnBearing(bearing),
    })),
    footfalls: [], cracks: [], firstCrack: null, blocks: [], evacuations: [], journeys: [], cleared: false,
  };
}

/**
 * One beat. Actions resolve in id order against the board at the start of the
 * beat, so two actors stepping onto neighbouring planks land together. Then
 * the beat settles: each bearing takes one end load per character on each of
 * its neighbouring planks, each loaded plank gains deflection, each empty one
 * recovers, and a plank reaching its threshold cracks and closes for good.
 * A closed plank refuses new footfalls but lets its current occupant step off.
 */
export function step(level: Level, world: World, actions: readonly Action[]): Beat {
  const tick = world.tick + 1;
  let actors = world.actors;
  let planks = world.planks;
  const footfalls: Footfall[] = [];
  const blocks: BlockEvent[] = [];
  const frames: Frame[] = [];
  const journeys = (world.journeys.length ? world.journeys : world.actors.map(() => [] as number[]))
    .map(path => [...path]);

  for (const actor of world.actors) {
    const action = actions[actor.id - 1] ?? 'wait';
    const result = resolve(level, actors, planks, actor, action);
    actors = result.actors;
    frames.push(frameFor(actor, action, result));
    if (result.footfall) {
      footfalls.push({ ...result.footfall, tick });
      journeys[actor.id - 1].push(result.footfall.plank);
    }
    if (result.block) blocks.push({ ...result.block, tick });
  }

  const ends = bearingEnds(actors);
  const supports = settle(level, ends);
  planks = deflect(level, planks, actors, supports);

  const cracks: CrackEvent[] = [];
  const next = planks.map((plank, index) => {
    if (plank.cracked || plank.strain < level.threshold) return plank;
    const event: CrackEvent = { plank: index, tick, actor: plankCrackActor(actors, index) };
    cracks.push(event);
    return { ...plank, cracked: true, crackTick: tick, crackActor: event.actor };
  });
  planks = capLoad(next, level.threshold + level.unitStrain * 2);
  const firstCrack = world.firstCrack ?? cracks[0] ?? null;

  const before = new Set(world.actors.filter(actor => actor.state === 'evacuated').map(actor => actor.id));
  const evacuations = actors
    .filter(actor => actor.state === 'evacuated' && !before.has(actor.id))
    .map(actor => ({ tick, actor: actor.id }));

  const cleared = world.cleared || (actors.length > 0 && actors.every(actor => actor.state === 'evacuated'));
  return {
    world: {
      ...world, tick, actors, planks, supports, cleared,
      footfalls: [...world.footfalls, ...footfalls],
      cracks: [...world.cracks, ...cracks],
      firstCrack,
      blocks: [...world.blocks, ...blocks],
      evacuations: [...world.evacuations, ...evacuations],
      journeys,
    },
    frames,
  };
}

export type Beat = Readonly<{ world: World; frames: readonly Frame[] }>;

function frameFor(actor: Actor, action: Action, result: Resolved): Frame {
  const attempt = action === 'wait' || actor.state === 'evacuated'
    ? null : addDirection(actor.position, action as Direction);
  const after = result.actors.find(other => other.id === actor.id) ?? actor;
  let outcome: Outcome;
  if (attempt === null) {
    outcome = actor.state === 'evacuated' ? { kind: 'done' } : { kind: 'wait' };
  } else if (result.block) {
    outcome = { kind: 'blocked', reason: 'closed' };
  } else if (samePoint(after.position, walkway.exit)) {
    outcome = { kind: 'evacuate' };
  } else if (result.footfall) {
    outcome = { kind: 'move', plank: result.footfall.plank };
  } else if (!samePoint(after.position, attempt)) {
    outcome = { kind: 'blocked', reason: 'wall' };
  } else {
    outcome = { kind: 'move', plank: null };
  }
  return { actor: actor.id, action, attempt, position: after.position, outcome };
}

type Resolved = Readonly<{
  actors: readonly Actor[];
  footfall?: { actor: number; plank: number };
  block?: { actor: number; plank: number; position: Point };
}>;

function resolve(level: Level, actors: readonly Actor[], planks: readonly PlankState[],
  actor: Actor, action: Action): Resolved {
  if (actor.state === 'evacuated' || action === 'wait') return { actors };
  const attempt = addDirection(actor.position, action as Direction);
  const tile = level.map[attempt.y]?.[attempt.x];
  if (tile === undefined || tile === '.') return { actors };
  const plank = plankAt(attempt);
  if (plank !== null && planks[plank].cracked) {
    return { actors, block: { actor: actor.id, plank, position: attempt } };
  }
  const moved = actors.map(other => other.id === actor.id ? { ...other, position: attempt } : other);
  if (samePoint(attempt, level.exit)) {
    return { actors: moved.map(other => other.id === actor.id ? { ...other, state: 'evacuated' as const } : other) };
  }
  return { actors: moved, footfall: plank === null ? undefined : { actor: actor.id, plank } };
}

/** End loads: [left end, right end] per bearing, one per character on each neighbouring plank. */
export function bearingEnds(actors: readonly Actor[]): readonly (readonly [number, number])[] {
  const occupied = walkway.planks.map(plank =>
    actors.filter(actor => samePoint(actor.position, plank)).length);
  return Array.from({ length: walkway.planks.length + 1 }, (_, bearing) => [
    bearing > 0 ? occupied[bearing - 1] : 0,
    bearing < walkway.planks.length ? occupied[bearing] : 0,
  ] as const);
}

function settle(level: Level, ends: readonly (readonly [number, number])[]): readonly SupportState[] {
  return ends.map((pair, bearing) => {
    const load = pair[0] + pair[1];
    return {
      ends: pair,
      load,
      capacity: level.capacity,
      status: load === 0 ? 'idle' as const
        : load > level.capacity ? 'over' as const
        : pair[0] > 0 && pair[1] > 0 ? 'shared' as const
        : 'single' as const,
      planks: planksOnBearing(bearing),
    };
  });
}

/**
 * Whoever bears the last end load on the plank as it reaches threshold is the
 * one it gives way under — usually the character standing there on this beat.
 */
function plankCrackActor(actors: readonly Actor[], plank: number) {
  const standing = actors.find(actor =>
    actor.state === 'walking' && samePoint(actor.position, walkway.planks[plank]));
  return standing?.id ?? null;
}

/** Strain is capped so a closed plank's meter cannot run away after it gives way. */
function capLoad(planks: readonly PlankState[], limit: number) {
  return planks.map(plank => ({ ...plank, strain: Math.min(plank.strain, limit) }));
}

/**
 * Deflection: each character standing on a plank adds unit strain; a plank
 * resting on a bearing that carries both neighbouring ends adds coupling;
 * a plank with nobody on it sheds recovery. Deflection falls back to zero,
 * but a crack does not: the tile stays closed after its strain is gone.
 */
function deflect(level: Level, planks: readonly PlankState[], actors: readonly Actor[],
  supports: readonly SupportState[]) {
  return planks.map((state, plank) => {
    const point = walkway.planks[plank];
    const occupants = actors.filter(actor =>
      actor.state === 'walking' && samePoint(actor.position, point)).length;
    // A plank still carries a walker only until it cracks: the closed tile is a
    // hole, no longer a support, so it stops taking load at once.
    if (state.cracked) return { ...state };
    if (occupants === 0) return { ...state, strain: Math.max(0, state.strain - level.recovery) };
    const under = [plank, plank + 1].map(bearing => supports[bearing]).filter(Boolean);
    const coupled = under.some(support => support.ends[0] > 0 && support.ends[1] > 0);
    const overloaded = under.some(support => support.status === 'over');
    return {
      ...state,
      strain: state.strain + occupants * level.unitStrain
        + (coupled ? level.couple : 0) + (overloaded ? level.overload : 0),
    };
  });
}

export function describeOutcome(outcome: Outcome): string {
  switch (outcome.kind) {
    case 'wait': return '原地等待';
    case 'move': return outcome.plank === null ? '在岸上移动' : `踏上第 ${outcome.plank + 1} 块板`;
    case 'evacuate': return '走出走道';
    case 'blocked': return outcome.reason === 'closed' ? '踏向已关闭的板，受阻' : '被挡住';
    case 'done': return '已撤离';
  }
}
