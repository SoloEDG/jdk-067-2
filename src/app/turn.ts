import type { Action, Frame, Tape, World } from '../shared/document';
import { recordedAction, firstDivergence, type Divergence } from '../features/echoes';
import { initialWorld, step } from '../features/walkway/lib/simulate';
import { walkway } from '../features/walkway/model/level';

export type Turn = Readonly<{
  world: World;
  /** Frames produced by the live (unrecorded) actor this beat. */
  recorded: readonly Frame[];
  divergences: readonly Divergence[];
}>;

export function initialTurn(active: number): Turn {
  return { world: initialWorld(active), recorded: [], divergences: [] };
}

/**
 * One beat. Every actor with a past tape replays its recorded action; the live
 * actor follows the commanded action. The beat resolves all actors together, so
 * the live actor's landing can share a bearing with a replaying actor.
 */
export function advanceTurn(previous: Turn, past: readonly Tape[], action: Action, reference?: Tape): Turn {
  const actions: Action[] = previous.world.actors.map((_, index) =>
    past[index] ? recordedAction(past[index], previous.world.tick) : action);
  const beat = step(walkway, previous.world, actions);
  const divergences = [...previous.divergences];

  beat.frames.forEach((frame, index) => {
    const baseline = past[index] ?? reference;
    if (baseline && !divergences.some(entry => entry.actor === frame.actor)) {
      const difference = firstDivergence(baseline, beat.world.tick, frame);
      if (difference) divergences.push(difference);
    }
  });

  const recorded = previous.recorded.concat(beat.frames.filter((_, index) => !past[index]));
  return { world: beat.world, recorded, divergences };
}

export function runActions(past: readonly Tape[], actions: readonly Action[], reference?: Tape): Turn[] {
  const turns = [initialTurn(past.length + 1)];
  for (const action of actions) {
    turns.push(advanceTurn(turns[turns.length - 1], past, action, reference));
  }
  return turns;
}
