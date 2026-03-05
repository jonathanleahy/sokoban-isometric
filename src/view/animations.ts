import { easeOut, elasticOut } from '../utils/easing.js';
import { getSortOrder } from '../utils/iso-math.js';

export interface MoveAnimConfig {
  fromRow: number;
  fromCol: number;
  toRow: number;
  toCol: number;
  duration: number;
  type: 'player' | 'crate';
}

export interface AnimationState {
  progress: number;
  currentRow: number;
  currentCol: number;
  type: 'player' | 'crate';
  active: boolean;
}

export class AnimationManager {
  private current: MoveAnimConfig | null = null;
  private crateAnim: MoveAnimConfig | null = null;
  private queued: MoveAnimConfig | null = null;
  private elapsed: number = 0;
  private crateElapsed: number = 0;
  private completeCallbacks: Array<() => void> = [];
  private lastRow: number = 0;
  private lastCol: number = 0;
  private lastType: 'player' | 'crate' = 'player';

  isAnimating(): boolean {
    return this.current !== null || this.crateAnim !== null;
  }

  startMove(config: MoveAnimConfig): void {
    if (config.type === 'crate') {
      this.crateAnim = config;
      this.crateElapsed = 0;
    } else {
      this.current = config;
      this.elapsed = 0;
    }
  }

  queueMove(config: MoveAnimConfig): boolean {
    if (this.queued !== null) return false;
    this.queued = config;
    return true;
  }

  update(dt: number): void {
    const hadPlayer = this.current !== null;
    const hadCrate = this.crateAnim !== null;

    if (!hadPlayer && !hadCrate) return; // Nothing to animate

    let playerFinishedThisFrame = false;
    let crateFinishedThisFrame = false;

    // Update player animation
    if (this.current) {
      this.elapsed += dt;
      if (this.elapsed >= this.current.duration) {
        this.lastRow = this.current.toRow;
        this.lastCol = this.current.toCol;
        this.lastType = this.current.type;
        this.current = null;
        this.elapsed = 0;
        playerFinishedThisFrame = true;
      }
    }

    // Update crate animation
    if (this.crateAnim) {
      this.crateElapsed += dt;
      if (this.crateElapsed >= this.crateAnim.duration) {
        this.crateAnim = null;
        this.crateElapsed = 0;
        crateFinishedThisFrame = true;
      }
    }

    // Notify completion when all active animations are done
    const allDone = this.current === null && this.crateAnim === null;
    if (allDone && (playerFinishedThisFrame || crateFinishedThisFrame)) {
      for (const cb of this.completeCallbacks) {
        cb();
      }

      // Start queued if exists
      if (this.queued) {
        this.current = this.queued;
        this.queued = null;
        this.elapsed = 0;
      }
    }
  }

  getState(): AnimationState {
    if (!this.current) {
      return { progress: 1, currentRow: this.lastRow, currentCol: this.lastCol, type: this.lastType, active: false };
    }

    const rawProgress = Math.min(this.elapsed / this.current.duration, 1);
    const progress = easeOut(rawProgress);

    return {
      progress,
      currentRow: this.current.fromRow + (this.current.toRow - this.current.fromRow) * progress,
      currentCol: this.current.fromCol + (this.current.toCol - this.current.fromCol) * progress,
      type: this.current.type,
      active: true,
    };
  }

  getCrateState(): AnimationState | null {
    if (!this.crateAnim) return null;

    const rawProgress = Math.min(this.crateElapsed / this.crateAnim.duration, 1);
    const progress = easeOut(rawProgress);
    // Elastic overshoot for crate stop (AC-03.3)
    const elasticProgress = rawProgress > 0.8 ? elasticOut(rawProgress) : progress;

    return {
      progress: elasticProgress,
      currentRow: this.crateAnim.fromRow + (this.crateAnim.toRow - this.crateAnim.fromRow) * elasticProgress,
      currentCol: this.crateAnim.fromCol + (this.crateAnim.toCol - this.crateAnim.fromCol) * elasticProgress,
      type: 'crate',
      active: true,
    };
  }

  onComplete(callback: () => void): void {
    this.completeCallbacks.push(callback);
  }

  clearCallbacks(): void {
    this.completeCallbacks = [];
  }

  /** Calculate stagger delay for level transition build-in */
  getStaggerDelay(row: number, col: number, msPerTile: number): number {
    const order = getSortOrder(row, col);
    return order * msPerTile / 1000;
  }
}
