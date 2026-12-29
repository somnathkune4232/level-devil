export type Dir = 'up' | 'down' | 'left' | 'right';

export interface Rect {
  x: number;
  y: number;
  w: number;
  h: number;
}

export interface TriggerSpec {
  /** Player AABB overlap triggers this trap (in pixels). */
  rect?: Rect;
  /** Triggers once the player has collected at least this many keys. */
  minKeys?: number;
  /** Triggers once the exit door has executed at least this many moves. */
  minDoorMoves?: number;
  /** Delay in seconds after trigger before activating. */
  delay?: number;
}

export interface SolidDef extends Rect {
  /** Optional conveyor surface velocity (px/s, positive = right). */
  conveyor?: number;
  /** Optional subtle visual style. */
  kind?: 'stone' | 'trim' | 'pillar';
}

export interface DropFloorDef extends Rect {
  /** Trigger when player stands on it (or touches underside when gravity inverted). */
  onStep?: boolean;
  /** Optional proximity/event trigger. */
  trigger?: TriggerSpec;
  /** Shudder time before dropping (seconds). */
  delay: number;
  /** Fall direction: +1 down, -1 up (for ceiling drop-floors). */
  fallDir?: 1 | -1;
  /** If > 0, reforms after this many seconds (crumbling platform). */
  respawn?: number;
  /** Visual style: 'hidden' looks almost like solid masonry; 'crumble' looks visibly cracked. */
  style: 'hidden' | 'crumble';
  /** Instant vanish instead of falling. */
  snap?: boolean;
}

export interface SpikeDef {
  x: number;
  y: number;
  /** Length along the surface in pixels (each tooth is ~20px). */
  len: number;
  /** Direction the spike points toward. */
  dir: Dir;
  /** Visual height of spike teeth (default 22px). */
  depth?: number;
  mode: 'static' | 'popup' | 'slide' | 'fall' | 'cycle';
  trigger?: TriggerSpec;
  /** For 'popup': optionally retract after staying out this many seconds. */
  retractAfter?: number;
  /** For 'slide': destination (x, y) and speed (px/s). */
  toX?: number;
  toY?: number;
  speed?: number;
  /** For 'fall': fall speed (px/s) or accel. */
  fallSpeed?: number;
  /** For 'cycle': total period, active duration, phase offset (seconds). */
  period?: number;
  onTime?: number;
  phase?: number;
}

export interface MoverDef extends Rect {
  mode: 'loop' | 'trigger' | 'slam';
  toX: number;
  toY: number;
  /** Speed moving from start -> to (px/s). */
  speed: number;
  /** Speed returning from to -> start (px/s, defaults to speed). */
  returnSpeed?: number;
  /** Pause at destination / start (seconds). */
  pauseAtEnd?: number;
  pauseAtStart?: number;
  /** Initial phase offset in seconds (for 'loop' and 'slam'). */
  phase?: number;
  /** Trigger for 'trigger' mode (or optional gated start). */
  trigger?: TriggerSpec;
  /** Optional lethal spiked faces. */
  spiked?: {
    top?: boolean;
    bottom?: boolean;
    left?: boolean;
    right?: boolean;
  };
  /** Visual style. */
  style?: 'platform' | 'crusher' | 'wall' | 'hidden';
  /** Optional conveyor on top. */
  conveyor?: number;
}

export interface SawDef {
  x: number;
  y: number;
  r: number;
  mode: 'static' | 'loop' | 'trigger' | 'orbit';
  toX?: number;
  toY?: number;
  speed?: number;
  phase?: number;
  /** For 'orbit': pivot center, orbit radius, angular speed (rad/s). */
  cx?: number;
  cy?: number;
  orbitR?: number;
  angSpeed?: number;
  startAngle?: number;
  /** For 'trigger': ambush saw launch condition. */
  trigger?: TriggerSpec;
  /** Whether to hide the track until triggered. */
  hideTrack?: boolean;
}

export interface SpringDef {
  x: number;
  y: number;
  w: number;
  h: number;
  dir: Dir;
  /** Launch impulse speed (px/s). */
  power?: number;
}

export interface FlameDef {
  /** Base nozzle anchor center (x, y). */
  x: number;
  y: number;
  dir: Dir;
  /** Full flame beam length in pixels. */
  length: number;
  /** Beam width in pixels (default 22). */
  width?: number;
  period: number;
  onTime: number;
  /** Warning telegraph duration before turning lethal (default 0.38s). */
  warnTime?: number;
  phase?: number;
}

export interface CannonDef {
  /** Center of cannon muzzle. */
  x: number;
  y: number;
  dir: Dir;
  period: number;
  phase?: number;
  bulletSpeed: number;
  bulletR?: number;
}

export interface PortalDef {
  id: number;
  pairId: number;
  x: number;
  y: number;
  /** Color theme index (0 = amber/gold, 1 = cyan/ivory). */
  color: 0 | 1;
  /** Optional exit impulse override (e.g. slight pop upward or horizontal). */
  exitVx?: number;
  exitVy?: number;
}

export interface ZoneDef extends Rect {
  kind: 'gravity' | 'reverse';
  /** For 'gravity': target direction (+1 down, -1 up), or undefined to toggle. */
  targetGrav?: 1 | -1;
  /** For 'reverse': target reversed boolean, or undefined to toggle. */
  targetReverse?: boolean;
}

export interface KeyDef {
  id: number;
  x: number;
  y: number;
}

export interface DoorMoveDef {
  trigger: TriggerSpec;
  /** Target bottom-center (or top-center when inverted) in pixels. */
  toX: number;
  toY: number;
  mode: 'slide' | 'teleport';
  speed?: number;
  /** Whether the door sits upside-down on a ceiling after this move. */
  inverted?: boolean;
}

export interface DoorDef {
  /** Bottom-center x, bottom y (or top y if inverted) in pixels. */
  x: number;
  y: number;
  inverted?: boolean;
  moves?: DoorMoveDef[];
  royal?: boolean;
}

export interface FakeDoorDef {
  x: number;
  y: number;
  inverted?: boolean;
  /** What happens when touched: 'spike' kills immediately with a sneaky pop, 'vanish' puffs away! */
  effect: 'spike' | 'vanish';
}

export interface LevelDef {
  id: number;
  act: 1 | 2 | 3 | 4 | 5;
  name: string;
  /** Player spawn bottom-center (x, y) in pixels. */
  spawn: { x: number; y: number; grav?: 1 | -1; reversed?: boolean };
  door: DoorDef;
  fakeDoors: FakeDoorDef[];
  solids: SolidDef[];
  drops: DropFloorDef[];
  spikes: SpikeDef[];
  movers: MoverDef[];
  saws: SawDef[];
  springs: SpringDef[];
  flames: FlameDef[];
  cannons: CannonDef[];
  portals: PortalDef[];
  zones: ZoneDef[];
  keys: KeyDef[];
  /** Optional subtle visual sign painted on the back wall (e.g. "⇄", "↑"). */
  wallGlyph?: { x: number; y: number; text: string };
}

/* ---------------- Runtime State ---------------- */

export interface InputState {
  left: boolean;
  right: boolean;
  jumpHeld: boolean;
  /** Edge-triggered jump press this tick (or handled via buffer). */
  jumpPressed: boolean;
}

export interface PlayerState {
  x: number; // top-left
  y: number; // top-left
  w: number;
  h: number;
  vx: number;
  vy: number;
  facing: 1 | -1;
  grounded: boolean;
  coyote: number;
  jumpBuffer: number;
  canCutJump: boolean;
  gravDir: 1 | -1;
  reversed: boolean;
  portalCooldown: number;
  zoneCooldown: number;
  alive: boolean;
  won: boolean;
  deathTimer: number;
  winTimer: number;
  runTime: number;
  /** Visual squash/stretch (1 = normal). */
  scaleX: number;
  scaleY: number;
  /** Remaining flash/expression hint. */
  stepAccum: number;
  groundConveyor: number;
  /** Last portal pair exited (to avoid re-entry while overlapping). */
  insideZoneMask: number;
  /** Cause of death for telemetry/VFX. */
  deathCause?: string;
  /** Death position center. */
  deathX: number;
  deathY: number;
}

export interface DropRuntime {
  state: 'idle' | 'armed' | 'shaking' | 'gone';
  timer: number;
  yOffset: number;
  vy: number;
  active: boolean; // currently solid
}

export interface SpikeRuntime {
  x: number;
  y: number;
  /** 0 = hidden, 1 = fully extended. */
  ext: number;
  state: 'idle' | 'armed' | 'active' | 'done';
  timer: number;
  vy: number;
  vx: number;
  broken: boolean;
}

export interface MoverRuntime {
  x: number;
  y: number;
  prevX: number;
  prevY: number;
  vx: number;
  vy: number;
  state: 'idle' | 'armed' | 'forward' | 'pauseEnd' | 'back' | 'pauseStart' | 'done';
  timer: number;
}

export interface SawRuntime {
  x: number;
  y: number;
  angle: number;
  state: 'idle' | 'armed' | 'active' | 'done';
  timer: number;
}

export interface SpringRuntime {
  compress: number; // 0..1 animation
  cooldown: number;
}

export interface FlameRuntime {
  state: 'off' | 'warn' | 'on';
  intensity: number; // 0..1
}

export interface CannonRuntime {
  timer: number;
  recoil: number;
  charge: number; // 0..1
}

export interface BulletRuntime {
  x: number;
  y: number;
  vx: number;
  vy: number;
  r: number;
}

export interface DoorRuntime {
  x: number;
  y: number;
  inverted: boolean;
  moveIndex: number;
  moving: boolean;
  armed: boolean;
  armTimer: number;
  targetX: number;
  targetY: number;
  targetInverted: boolean;
  moveSpeed: number;
  moveMode: 'slide' | 'teleport';
  openAnim: number; // 0..1
  unlockFlash: number;
}

export interface FakeDoorRuntime {
  triggered: boolean;
  timer: number;
}

export type SimEvent =
  | { type: 'jump'; x: number; y: number; grav: 1 | -1 }
  | { type: 'land'; x: number; y: number; speed: number; grav: 1 | -1 }
  | { type: 'step'; x: number; y: number; grav: 1 | -1 }
  | { type: 'spring'; x: number; y: number; dir: Dir }
  | { type: 'spikeSnap'; x: number; y: number }
  | { type: 'spikeBreak'; x: number; y: number }
  | { type: 'dropShake'; x: number; y: number; w: number }
  | { type: 'dropFall'; x: number; y: number; w: number; h: number; crumble: boolean }
  | { type: 'slam'; x: number; y: number; w: number; h: number }
  | { type: 'sawLaunch'; x: number; y: number }
  | { type: 'doorMove'; fromX: number; fromY: number; toX: number; toY: number; teleport: boolean }
  | { type: 'fakeDoor'; x: number; y: number; effect: 'spike' | 'vanish' }
  | { type: 'key'; x: number; y: number; unlocked: boolean }
  | { type: 'portal'; fromX: number; fromY: number; toX: number; toY: number; color: 0 | 1 }
  | { type: 'gravity'; x: number; y: number; dir: 1 | -1 }
  | { type: 'reverse'; x: number; y: number; reversed: boolean }
  | { type: 'flameOn'; x: number; y: number }
  | { type: 'cannon'; x: number; y: number; dir: Dir }
  | { type: 'bulletHit'; x: number; y: number }
  | { type: 'death'; x: number; y: number; cause: string }
  | { type: 'win'; x: number; y: number };

export interface LevelState {
  level: LevelDef;
  time: number;
  player: PlayerState;
  drops: DropRuntime[];
  spikes: SpikeRuntime[];
  movers: MoverRuntime[];
  saws: SawRuntime[];
  springs: SpringRuntime[];
  flames: FlameRuntime[];
  cannons: CannonRuntime[];
  bullets: BulletRuntime[];
  keysCollected: boolean[];
  keyCount: number;
  door: DoorRuntime;
  fakeDoors: FakeDoorRuntime[];
  events: SimEvent[];
}

export interface ActPalette {
  act: 1 | 2 | 3 | 4 | 5;
  title: string;
  motif: 'arches' | 'gears' | 'vault' | 'circus' | 'kiln';
  outerBg: string;
  bgTop: string;
  bgBottom: string;
  bgAccent: string;
  beamColor: string;
  stencilColor: string;
  blockFill: string;
  blockDark: string;
  blockTop: string;
  blockEdge: string;
  blockMortar: string;
  shadowColor: string;
  crumbleFill: string;
  crumbleEdge: string;
  hazardCore: string;
  hazardEdge: string;
  hazardTip: string;
  moteColor: string;
  accent: string;
}

export interface LevelProgress {
  cleared: boolean;
  skipped: boolean;
  deaths: number;
  bestTime: number | null;
}

export interface SaveData {
  version: number;
  currentLevel: number; // 1-indexed
  highestUnlocked: number; // 1-indexed
  totalDeaths: number;
  totalTime: number; // seconds
  muted: boolean;
  freeSelect: boolean;
  levels: Record<number, LevelProgress>;
}
