export const BOARD_WIDTH = 360;
export const BOARD_HEIGHT = 440;
export const SCREW_RADIUS = 19;
export const HOLE_RADIUS = 15;
export const HIT_RADIUS = 26;

export const COSTS = {
  UNDO: 10,
  HINT: 25,
  EXTRA_HOLE: 50,
} as const;

export const COINS_PER_PLANK = 5;
export const STARTING_COINS = 100;
export const MAX_EXTRA_HOLES = 3;

export const DAILY_STREAK_REWARDS = [50, 75, 100, 125, 150, 200, 300] as const;

export type WoodStyle =
  | 'oak'
  | 'walnut'
  | 'cherry'
  | 'maple'
  | 'pine'
  | 'teak'
  | 'olive'
  | 'rosewood'
  | 'slatewood'
  | 'cedar';

export type PlankShape = 'rounded' | 'bevel';

export interface HoleDef {
  id: string;
  x: number;
  y: number;
  isExtra?: boolean;
}

export interface PlankDef {
  id: string;
  cx: number;
  cy: number;
  width: number;
  height: number;
  angle: number;
  layer: number;
  wood: WoodStyle;
  holeIds: string[];
  shape?: PlankShape;
}

export interface ScrewFinish {
  kind: 'steel' | 'brass' | 'copper' | 'titanium';
}

export interface LevelDef {
  id: number;
  name: string;
  difficulty: 'Easy' | 'Medium' | 'Hard' | 'Expert';
  parMoves: number;
  holes: HoleDef[];
  planks: PlankDef[];
  initialScrews: string[]; // holeIds that start occupied by screws
  screwFinish?: 'steel' | 'brass' | 'copper' | 'titanium';
}

export interface HintMove {
  fromHoleId: string;
  toHoleId: string;
}

export interface UndoEntry {
  screwHoleIds: string[];
  remainingPlankIds: string[];
  moves: number;
}

export interface FallingPlankState {
  plank: PlankDef;
  x: number;
  y: number;
  vx: number;
  vy: number;
  angle: number;
  vAngle: number;
  opacity: number;
  startedAt: number;
}

export interface FloatingCoin {
  id: number;
  x: number;
  y: number;
  amount: number;
}

export interface DustParticle {
  id: number;
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  color: string;
  alpha: number;
  life: number;
  maxLife: number;
}

export interface LevelProgress {
  completed: boolean;
  bestStars: number;
  bestMoves: number;
}

export interface DailyBonusState {
  lastClaimDate: string | null; // YYYY-MM-DD local date
  streak: number; // consecutive days claimed
}

export interface SaveData {
  coins: number;
  currentLevel: number;
  unlockedLevel: number;
  muted: boolean;
  levels: Record<number, LevelProgress>;
  daily: DailyBonusState;
}

export interface WinSummary {
  levelId: number;
  levelName: string;
  moves: number;
  parMoves: number;
  stars: number;
  bestStars: number;
  isNewBest: boolean;
  isFirstClear: boolean;
  plankCoins: number;
  clearBonus: number;
  totalEarned: number;
}
