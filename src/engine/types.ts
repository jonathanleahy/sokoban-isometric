/** Tile types for the static grid */
export enum Tile {
  FLOOR = 'FLOOR',
  WALL = 'WALL',
  TARGET = 'TARGET',
}

/** Movement directions */
export enum Direction {
  UP = 'UP',
  DOWN = 'DOWN',
  LEFT = 'LEFT',
  RIGHT = 'RIGHT',
}

/** Grid position */
export interface Position {
  row: number;
  col: number;
}

/** Record of a single move for undo/redo */
export interface Move {
  direction: Direction;
  playerFrom: Position;
  playerTo: Position;
  cratePushed: boolean;
  crateFrom?: Position;
  crateTo?: Position;
}

/** Level definition */
export interface Level {
  id: number;
  name: string;
  phase: number;
  par: number;
  grid: string[];
  tooltip?: string;
}

/** Full game state */
export interface GameState {
  grid: Tile[][];
  playerPos: Position;
  cratePositions: Position[];
  moveCount: number;
  moveHistory: Move[];
  redoStack: Move[];
  isComplete: boolean;
  isTransitioning: boolean;
}

/** Persistent save data */
export interface SaveData {
  unlockedLevel: number;
  lastPlayedLevel: number;
  levelScores: Record<number, {
    bestMoves: number;
    starRating: number;
  }>;
  isMuted: boolean;
  masterVolume: number;
  sfxVolume: number;
  musicVolume: number;
}

/** Engine event types */
export type EngineEvent =
  | 'move'
  | 'push'
  | 'complete'
  | 'invalidMove'
  | 'undo'
  | 'redo'
  | 'restart'
  | 'levelLoaded';

/** Event callback with optional move data */
export type EventCallback = (data?: Move) => void;

/** Grid notation characters */
export const GRID_CHARS = {
  WALL: '#',
  FLOOR: ' ',
  TARGET: '.',
  PLAYER: '@',
  PLAYER_ON_TARGET: '+',
  CRATE: '$',
  CRATE_ON_TARGET: '*',
} as const;

/** Direction deltas: [dRow, dCol] */
export const DIRECTION_DELTAS: Record<Direction, [number, number]> = {
  [Direction.UP]: [-1, 0],
  [Direction.DOWN]: [1, 0],
  [Direction.LEFT]: [0, -1],
  [Direction.RIGHT]: [0, 1],
};
