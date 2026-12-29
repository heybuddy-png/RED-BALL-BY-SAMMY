/**
 * Shared TypeScript types for Red Ball Bounce.
 * Beginners: think of interfaces as blueprints describing what each game object contains.
 */

/** Which UI screen is currently displayed over the canvas. */
export type ScreenState =
  | 'start'
  | 'levels'
  | 'playing'
  | 'paused'
  | 'gameover'
  | 'victory';

/** Visual atmosphere preset used by each level. */
export type ThemeId = 'meadow' | 'timber' | 'canyon' | 'citadel';

/** A solid static platform or obstacle block. */
export interface Platform {
  x: number;
  y: number;
  w: number;
  h: number;
  /** Optional style: 'ground' draws lush top grass, 'block' draws a rounded stone/wood block. */
  kind?: 'ground' | 'block' | 'bridge';
}

/** A platform that smoothly oscillates back and forth along X and/or Y. */
export interface MovingPlatform {
  x: number;
  y: number;
  w: number;
  h: number;
  /** Total horizontal travel distance in pixels (positive = right). */
  dx: number;
  /** Total vertical travel distance in pixels (negative = up). */
  dy: number;
  /** Oscillation speed in cycles per second (higher = faster). */
  speed: number;
  /** Starting wave offset in radians (use Math.PI to alternate two platforms). */
  phase?: number;
}

/** Runtime state for a moving platform during active play. */
export interface MovingPlatformState extends MovingPlatform {
  startX: number;
  startY: number;
  prevX: number;
  prevY: number;
  vx: number;
  vy: number;
}

/** A row of sharp spikes that hurt the red ball on contact. */
export interface SpikeStrip {
  x: number;
  y: number;
  w: number;
  h: number;
  /** Direction the spike tips point (defaults to 'up'). */
  dir?: 'up' | 'down';
}

/** A bouncy spring pad that launches the ball high into the air. */
export interface SpringPad {
  x: number;
  y: number;
  w: number;
  h: number;
  /** Upward launch velocity (optional override). */
  power?: number;
}

/** Runtime state for a spring pad animation. */
export interface SpringPadState extends SpringPad {
  compress: number; // 0 = relaxed, 1 = popped/extended animation timer
}

/** A collectible golden star placed along fun jump arcs. */
export interface StarItem {
  x: number;
  y: number;
}

/** A mid-level checkpoint flag so falling doesn't send you back to the start. */
export interface Checkpoint {
  x: number;
  y: number;
}

/** The finish flag at the end of each level. */
export interface GoalFlag {
  x: number;
  y: number;
}

/** Complete blueprint for one playable level. */
export interface LevelDefinition {
  id: number;
  name: string;
  difficulty: 'Easy' | 'Medium' | 'Challenging' | 'Expert';
  theme: ThemeId;
  worldWidth: number;
  worldHeight: number;
  /** Y coordinate below which the ball falls out of the world. */
  killY: number;
  spawn: { x: number; y: number };
  platforms: Platform[];
  movingPlatforms: MovingPlatform[];
  spikes: SpikeStrip[];
  springs?: SpringPad[];
  stars: StarItem[];
  checkpoints?: Checkpoint[];
  goal: GoalFlag;
}

/** State of the playable red ball character. */
export interface BallState {
  x: number;
  y: number;
  vx: number;
  vy: number;
  radius: number;
  /** Cumulative rotation angle in radians so the ball rolls visually. */
  angle: number;
  /** True when resting on a solid or moving platform. */
  grounded: boolean;
  /** Time left (seconds) where jumping is still allowed after leaving a ledge. */
  coyoteTimer: number;
  /** Time left (seconds) that a queued jump press stays active before landing. */
  jumpBufferTimer: number;
  /** Visual squash/stretch scale (1 = perfect circle). */
  scaleX: number;
  scaleY: number;
  /** Current horizontal direction the eyes look toward (-1 left, 1 right). */
  lookDir: number;
  /** Timer until the next quick eye blink. */
  blinkTimer: number;
  /** Brief flash/expression timer when hit or victorious. */
  hurtTimer: number;
  /** Temporary immunity right after respawning. */
  invulnTimer: number;
  /** True while standing on a moving platform so it carries the ball smoothly. */
  ridingPlatformIndex: number;
}

/** Small visual particle (dust puff, sparkle, confetti, or red pop shard). */
export interface Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  color: string;
  alpha: number;
  life: number;
  maxLife: number;
  gravity: number;
  shape: 'circle' | 'rect' | 'star';
  rotation: number;
  vr: number;
}

/** Saved progress stored in localStorage for one level. */
export interface LevelRecord {
  completed: boolean;
  bestStars: number;
  bestTime: number | null;
}

/** All persistent player data stored in localStorage. */
export interface SaveData {
  unlockedLevel: number;
  records: Record<number, LevelRecord>;
  muted: boolean;
}

/** Snapshot of game metrics pushed to the React HUD & modal screens. */
export interface GameSnapshot {
  screen: ScreenState;
  levelIndex: number;
  levelId: number;
  levelName: string;
  levelDifficulty: LevelDefinition['difficulty'];
  totalLevels: number;
  lives: number;
  maxLives: number;
  starsCollected: number;
  totalStars: number;
  elapsedSeconds: number;
  deaths: number;
  muted: boolean;
  isFinalLevel: boolean;
  isNewBestTime: boolean;
  checkpointReached: boolean;
  progressPercent: number;
  saveData: SaveData;
}
