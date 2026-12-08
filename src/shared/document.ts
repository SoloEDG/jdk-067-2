export type Point = Readonly<{ x: number; y: number }>;
export type Direction = 'up' | 'down' | 'left' | 'right';
export type Action = 'wait' | Direction;

export type ActorState = 'walking' | 'evacuated';
export type Actor = Readonly<{ id: number; position: Point; state: ActorState }>;

export type BlockReason = 'wall' | 'closed';
export type Outcome =
  | { kind: 'wait' }
  | { kind: 'move'; plank: number | null }
  | { kind: 'evacuate' }
  | { kind: 'blocked'; reason: BlockReason }
  | { kind: 'done' };

export type Frame = Readonly<{
  actor: number;
  action: Action;
  attempt: Point | null;
  position: Point;
  outcome: Outcome;
}>;

/** Every plank is one tile. The four bearings sit on the tile edges: bank edge, two shared edges, far bank edge. */
export type PlankState = Readonly<{
  /** Mid-span deflection carried into the next beat. */
  strain: number;
  cracked: boolean;
  crackTick: number | null;
  crackActor: number | null;
}>;

/** 'idle' · 'single' (one plank end) · 'shared' (both neighbouring ends) · 'over' (above design load) */
export type SupportStatus = 'idle' | 'single' | 'shared' | 'over';
export type SupportState = Readonly<{
  /** End load contributed by the plank on the west side, then the one on the east side. */
  ends: readonly [number, number];
  load: number;
  capacity: number;
  status: SupportStatus;
  /** Planks whose ends rest on this bearing. */
  planks: readonly number[];
}>;

export type Footfall = Readonly<{ tick: number; actor: number; plank: number }>;
export type CrackEvent = Readonly<{ plank: number; tick: number; actor: number | null }>;
export type BlockEvent = Readonly<{ tick: number; actor: number; plank: number; position: Point }>;
export type Evacuation = Readonly<{ tick: number; actor: number }>;

export type Level = Readonly<{
  name: string;
  map: readonly string[];
  spawn: Point;
  exit: Point;
  planks: readonly Point[];
  /** Deflection at which a plank cracks; from that beat on nobody may enter it. */
  threshold: number;
  /** Deflection added per beat per character standing on a plank. */
  unitStrain: number;
  /** Deflection shed per beat by a plank with nobody on it. */
  recovery: number;
  /** Extra deflection a loaded plank takes per beat while a shared bearing under it carries both ends. */
  couple: number;
  /** Extra deflection a loaded plank takes per beat while a bearing under it is above design load. */
  overload: number;
  /** End load a bearing is designed for; two neighbouring plank ends is the shared design load. */
  capacity: number;
}>;

export type World = Readonly<{
  tick: number;
  actors: readonly Actor[];
  planks: readonly PlankState[];
  supports: readonly SupportState[];
  footfalls: readonly Footfall[];
  cracks: readonly CrackEvent[];
  firstCrack: CrackEvent | null;
  blocks: readonly BlockEvent[];
  evacuations: readonly Evacuation[];
  /** Planks each character actually entered, in order, indexed by actor id - 1. */
  journeys: readonly (readonly number[])[];
  /** Judged on the path actually walked: every character reached the exit. */
  cleared: boolean;
}>;

export type Tape = Readonly<{ id: number; frames: readonly Frame[] }>;
