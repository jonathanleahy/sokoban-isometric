/** Format level title string */
export function formatLevelTitle(id: number, name: string): string {
  return `Level ${id}: ${name}`;
}

/** Format move/push count string */
export function formatMoveCount(moves: number, pushes: number): string {
  return `Moves: ${moves} | Pushes: ${pushes}`;
}

/** HUD state manager for hint visibility */
export class HudState {
  showArrowHint: boolean = true;
  showUndoHint: boolean = true;
  private arrowTimer: number = 0;
  private undoTimer: number = 0;
  private undoUsed: boolean = false;

  update(dt: number): void {
    this.arrowTimer += dt;
    this.undoTimer += dt;

    if (this.arrowTimer >= 5000) {
      this.showArrowHint = false;
    }
    if (this.undoTimer >= 10000 && !this.undoUsed) {
      this.showUndoHint = false;
    }
  }

  onUndo(): void {
    this.undoUsed = true;
    this.showUndoHint = false;
  }

  reset(): void {
    this.showArrowHint = true;
    this.showUndoHint = true;
    this.arrowTimer = 0;
    this.undoTimer = 0;
    this.undoUsed = false;
  }
}
