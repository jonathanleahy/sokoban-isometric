import {
  Tile,
  Direction,
  Position,
  Move,
  GameState,
  Level,
  EngineEvent,
  EventCallback,
  GRID_CHARS,
  DIRECTION_DELTAS,
} from './types.js';
import { getLevelById } from './levels.js';

/**
 * Parse a level grid string array into static tile grid, player position, and crate positions.
 */
export function parseGrid(gridStrings: string[]): {
  grid: Tile[][];
  playerPos: Position;
  cratePositions: Position[];
} {
  const grid: Tile[][] = [];
  let playerPos: Position | null = null;
  const cratePositions: Position[] = [];

  for (let row = 0; row < gridStrings.length; row++) {
    const tileRow: Tile[] = [];
    const line = gridStrings[row];
    for (let col = 0; col < line.length; col++) {
      const ch = line[col];
      switch (ch) {
        case GRID_CHARS.WALL:
          tileRow.push(Tile.WALL);
          break;
        case GRID_CHARS.TARGET:
          tileRow.push(Tile.TARGET);
          break;
        case GRID_CHARS.PLAYER:
          tileRow.push(Tile.FLOOR);
          playerPos = { row, col };
          break;
        case GRID_CHARS.PLAYER_ON_TARGET:
          tileRow.push(Tile.TARGET);
          playerPos = { row, col };
          break;
        case GRID_CHARS.CRATE:
          tileRow.push(Tile.FLOOR);
          cratePositions.push({ row, col });
          break;
        case GRID_CHARS.CRATE_ON_TARGET:
          tileRow.push(Tile.TARGET);
          cratePositions.push({ row, col });
          break;
        default:
          // Space or anything else = floor
          tileRow.push(Tile.FLOOR);
          break;
      }
    }
    grid.push(tileRow);
  }

  if (!playerPos) {
    throw new Error('No player position found in grid');
  }

  return { grid, playerPos, cratePositions };
}


/**
 * Sokoban game engine — pure TypeScript, zero browser dependencies.
 */
export class SokobanEngine {
  private state: GameState;
  private currentLevel: Level;
  private initialPlayerPos: Position;
  private initialCratePositions: Position[];
  private listeners: Map<EngineEvent, Set<EventCallback>>;

  constructor() {
    this.listeners = new Map();
    // Load level 1 by default
    this.currentLevel = getLevelById(1);
    const parsed = parseGrid(this.currentLevel.grid);
    this.state = {
      grid: parsed.grid,
      playerPos: { ...parsed.playerPos },
      cratePositions: parsed.cratePositions.map(p => ({ ...p })),
      moveCount: 0,
      moveHistory: [],
      redoStack: [],
      isComplete: false,
      isTransitioning: false,
    };
    this.initialPlayerPos = { ...parsed.playerPos };
    this.initialCratePositions = parsed.cratePositions.map(p => ({ ...p }));
  }

  /** Load a level by ID (1-25). Resets all state. */
  loadLevel(levelId: number): void {
    this.currentLevel = getLevelById(levelId);
    const parsed = parseGrid(this.currentLevel.grid);
    this.state = {
      grid: parsed.grid,
      playerPos: { ...parsed.playerPos },
      cratePositions: parsed.cratePositions.map(p => ({ ...p })),
      moveCount: 0,
      moveHistory: [],
      redoStack: [],
      isComplete: false,
      isTransitioning: false,
    };
    this.initialPlayerPos = { ...parsed.playerPos };
    this.initialCratePositions = parsed.cratePositions.map(p => ({ ...p }));
    this.emit('levelLoaded');
  }

  /** Attempt to move the player in the given direction. Returns true if move was valid. */
  move(direction: Direction): boolean {
    if (this.state.isComplete) return false;

    const [dr, dc] = DIRECTION_DELTAS[direction];
    const newRow = this.state.playerPos.row + dr;
    const newCol = this.state.playerPos.col + dc;

    // Check bounds
    if (!this.isInBounds(newRow, newCol)) {
      this.emit('invalidMove');
      return false;
    }

    // Check wall
    if (this.state.grid[newRow][newCol] === Tile.WALL) {
      this.emit('invalidMove');
      return false;
    }

    // Check for crate at target position
    const crateIndex = this.findCrateAt(newRow, newCol);

    if (crateIndex !== -1) {
      // Trying to push a crate
      const crateNewRow = newRow + dr;
      const crateNewCol = newCol + dc;

      // Check crate destination bounds
      if (!this.isInBounds(crateNewRow, crateNewCol)) {
        this.emit('invalidMove');
        return false;
      }

      // Check crate destination wall
      if (this.state.grid[crateNewRow][crateNewCol] === Tile.WALL) {
        this.emit('invalidMove');
        return false;
      }

      // Check crate destination has another crate
      if (this.findCrateAt(crateNewRow, crateNewCol) !== -1) {
        this.emit('invalidMove');
        return false;
      }

      // Valid push
      const move: Move = {
        direction,
        playerFrom: { ...this.state.playerPos },
        playerTo: { row: newRow, col: newCol },
        cratePushed: true,
        crateFrom: { row: newRow, col: newCol },
        crateTo: { row: crateNewRow, col: crateNewCol },
      };

      // Apply move
      this.state.playerPos = { row: newRow, col: newCol };
      this.state.cratePositions[crateIndex] = { row: crateNewRow, col: crateNewCol };
      this.state.moveCount++;
      this.state.moveHistory.push(move);
      this.state.redoStack = [];

      // Check completion
      if (this.checkCompletion()) {
        this.state.isComplete = true;
        this.emit('complete', move);
      } else {
        this.emit('push', move);
      }

      return true;
    }

    // Valid simple move (no crate)
    const move: Move = {
      direction,
      playerFrom: { ...this.state.playerPos },
      playerTo: { row: newRow, col: newCol },
      cratePushed: false,
    };

    this.state.playerPos = { row: newRow, col: newCol };
    this.state.moveCount++;
    this.state.moveHistory.push(move);
    this.state.redoStack = [];

    this.emit('move', move);
    return true;
  }

  /** Undo the last move. Returns true if there was a move to undo. */
  undo(): boolean {
    if (this.state.moveHistory.length === 0) return false;

    const lastMove = this.state.moveHistory.pop()!;

    // Restore player position
    this.state.playerPos = { ...lastMove.playerFrom };

    // Restore crate position if pushed
    if (lastMove.cratePushed && lastMove.crateFrom && lastMove.crateTo) {
      const crateIndex = this.findCrateAt(lastMove.crateTo.row, lastMove.crateTo.col);
      if (crateIndex !== -1) {
        this.state.cratePositions[crateIndex] = { ...lastMove.crateFrom };
      }
    }

    this.state.moveCount--;
    this.state.redoStack.push(lastMove);

    // Re-check completion (might have been complete, now isn't)
    this.state.isComplete = this.checkCompletion();

    this.emit('undo', lastMove);
    return true;
  }

  /** Redo a previously undone move. Returns true if there was a move to redo. */
  redo(): boolean {
    if (this.state.redoStack.length === 0) return false;

    const redoMove = this.state.redoStack.pop()!;

    // Apply player move
    this.state.playerPos = { ...redoMove.playerTo };

    // Apply crate push if applicable
    if (redoMove.cratePushed && redoMove.crateFrom && redoMove.crateTo) {
      const crateIndex = this.findCrateAt(redoMove.crateFrom.row, redoMove.crateFrom.col);
      if (crateIndex !== -1) {
        this.state.cratePositions[crateIndex] = { ...redoMove.crateTo };
      }
    }

    this.state.moveCount++;
    this.state.moveHistory.push(redoMove);

    // Check completion
    this.state.isComplete = this.checkCompletion();

    this.emit('redo', redoMove);
    return true;
  }

  /** Restart the current level. */
  restart(): void {
    this.state.playerPos = { ...this.initialPlayerPos };
    this.state.cratePositions = this.initialCratePositions.map(p => ({ ...p }));
    this.state.moveCount = 0;
    this.state.moveHistory = [];
    this.state.redoStack = [];
    this.state.isComplete = false;
    this.state.isTransitioning = false;
    this.emit('restart');
  }

  /** Get the current game state (read-only snapshot). */
  getState(): Readonly<GameState> {
    return {
      grid: this.state.grid,
      playerPos: { ...this.state.playerPos },
      cratePositions: this.state.cratePositions.map(p => ({ ...p })),
      moveCount: this.state.moveCount,
      moveHistory: [...this.state.moveHistory],
      redoStack: [...this.state.redoStack],
      isComplete: this.state.isComplete,
      isTransitioning: this.state.isTransitioning,
    };
  }

  /** Get the current level metadata. */
  getLevel(): Readonly<Level> {
    return this.currentLevel;
  }

  /** Check if the level is complete. */
  isLevelComplete(): boolean {
    return this.state.isComplete;
  }

  /** Check if the engine is mid-transition (animation in progress). */
  isTransitioningState(): boolean {
    return this.state.isTransitioning;
  }

  /** Set transitioning state (called by view layer). */
  setTransitioning(value: boolean): void {
    this.state.isTransitioning = value;
  }

  /** Register event listener. */
  on(event: EngineEvent, callback: EventCallback): void {
    if (!this.listeners.has(event)) {
      this.listeners.set(event, new Set());
    }
    this.listeners.get(event)!.add(callback);
  }

  /** Remove event listener. */
  off(event: EngineEvent, callback: EventCallback): void {
    this.listeners.get(event)?.delete(callback);
  }

  /** Check if all targets have crates on them */
  private checkCompletion(): boolean {
    for (let row = 0; row < this.state.grid.length; row++) {
      for (let col = 0; col < this.state.grid[row].length; col++) {
        if (this.state.grid[row][col] === Tile.TARGET) {
          if (this.findCrateAt(row, col) === -1) {
            return false;
          }
        }
      }
    }
    return true;
  }

  /** Check if position is within grid bounds */
  private isInBounds(row: number, col: number): boolean {
    if (row < 0 || row >= this.state.grid.length) return false;
    if (col < 0 || col >= this.state.grid[row].length) return false;
    return true;
  }

  /** Find the index of a crate at the given position, or -1 */
  private findCrateAt(row: number, col: number): number {
    return this.state.cratePositions.findIndex(p => p.row === row && p.col === col);
  }

  /** Emit an event to all registered listeners */
  private emit(event: EngineEvent, data?: Move): void {
    this.listeners.get(event)?.forEach(cb => cb(data));
  }
}
