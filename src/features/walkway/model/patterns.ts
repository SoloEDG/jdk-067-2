import type { World } from '../../../shared/document';
import { initialWorld, step } from '../lib/simulate';
import { walkway } from './level';

type Action = 'wait' | 'up' | 'down' | 'left' | 'right';

export type Arrangement = Readonly<{
  key: string;
  label: string;
  note: string;
  /** One action per actor per beat, in actor id order. */
  beats: readonly (readonly Action[])[];
}>;

export type RunResult = Readonly<{
  arrangement: Arrangement;
  timeline: readonly World[];
  world: World;
  footfalls: number;
  cracks: number;
  blocked: number;
  cleared: boolean;
}>;

const R = 'right' as const;
const W = 'wait' as const;

/**
 * Two recordings with the same footfall count — each character lands on all
 * three planks once, six footfalls together — but arranged differently in
 * time. The staggered run never has two characters on the boards at once; the
 * adjacent run overlaps them on neighbouring planks, so its shared bearing
 * carries two plank ends on the same beat and deflection piles up.
 */
export const arrangements: readonly Arrangement[] = [
  {
    key: 'staggered',
    label: '先后错开',
    note: '1 号先走完全程，2 号再出发。同样 6 次落脚，但任何一拍板上都只有一个人。',
    beats: [
      [R, W], [R, W], [R, W], [R, W], [R, W],
      [W, R], [W, R], [W, R], [W, R], [W, R],
    ],
  },
  {
    key: 'adjacent',
    label: '同拍相邻',
    note: '2 号紧随其后，多拍与 1 号同拍压在两块相邻板上。同样 6 次落脚，但共用支点同时承两端，过载并积。',
    beats: [
      [R, W], [R, R], [R, R], [R, R], [R, R], [W, R], [W, R],
    ],
  },
];

/** A third run: three characters abreast, so a closed board really stops a follower. */
export const trailArrangement: Arrangement = {
  key: 'trail',
  label: '一人滞留',
  note: '2 号在中段板上多停了两拍，把板压裂；3 号随后踏上那块已关闭的板时被挡下。',
  beats: [
    [R, R, W], [R, R, W], [R, R, W], [R, W, R],
    [R, W, R], [R, W, R], [W, W, R], [W, W, R],
  ],
};

export function runArrangement(arrangement: Arrangement): RunResult {
  let world = initialWorld(Math.max(...arrangement.beats.map(beat => beat.length)));
  const timeline: World[] = [];
  for (const beat of arrangement.beats) {
    world = step(walkway, world, beat).world;
    timeline.push(world);
  }
  return {
    arrangement,
    timeline,
    world,
    footfalls: world.footfalls.length,
    cracks: world.cracks.length,
    blocked: world.blocks.length,
    cleared: world.cleared,
  };
}
