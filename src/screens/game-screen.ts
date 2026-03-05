import * as PIXI from 'pixi.js';
import { SokobanEngine } from '../engine/engine.js';
import { Direction, Move, Tile } from '../engine/types.js';
import { calculateStarRating } from '../engine/scoring.js';
import { IsoRenderer } from '../view/iso-renderer.js';
import { formatLevelTitle, formatMoveCount, HudState } from '../view/hud.js';
import { gridToScreen } from '../utils/iso-math.js';
import { COLORS } from '../utils/colors.js';
import type { AudioManager } from '../audio/audio-manager.js';

export class GameScreen {
  private container: PIXI.Container;
  private engine: SokobanEngine;
  private renderer: IsoRenderer;
  private hud: HudState;
  private audioManager: AudioManager | null;
  private levelTitleText: PIXI.Text;
  private moveCountText: PIXI.Text;
  private undoHintText: PIXI.Text;
  private arrowHintText: PIXI.Text;
  private queuedDirection: Direction | null = null;
  private onLevelComplete: ((levelId: number, moves: number, stars: number) => void) | null = null;
  private onEscape: (() => void) | null = null;

  constructor(app: PIXI.Application, audioManager: AudioManager | null) {
    this.container = new PIXI.Container();
    this.engine = new SokobanEngine();
    this.renderer = new IsoRenderer(app);
    this.hud = new HudState();
    this.audioManager = audioManager;

    // HUD text elements
    const hudContainer = this.renderer.getHudContainer();

    this.levelTitleText = new PIXI.Text('', {
      fontFamily: 'Arial, sans-serif',
      fontSize: 18,
      fill: 0xffffff,
    });
    this.levelTitleText.alpha = 0.8;
    this.levelTitleText.x = 20;
    this.levelTitleText.y = 20;
    hudContainer.addChild(this.levelTitleText);

    this.moveCountText = new PIXI.Text('', {
      fontFamily: 'Arial, sans-serif',
      fontSize: 14,
      fill: 0xaaaaaa,
    });
    this.moveCountText.anchor.set(1, 0);
    this.moveCountText.x = app.screen.width - 20;
    this.moveCountText.y = 20;
    hudContainer.addChild(this.moveCountText);

    this.undoHintText = new PIXI.Text('Z to undo', {
      fontFamily: 'Arial, sans-serif',
      fontSize: 14,
      fill: 0x888888,
    });
    this.undoHintText.anchor.set(0.5, 1);
    this.undoHintText.x = app.screen.width / 2;
    this.undoHintText.y = app.screen.height - 20;
    hudContainer.addChild(this.undoHintText);

    this.arrowHintText = new PIXI.Text('Arrow keys to move', {
      fontFamily: 'Arial, sans-serif',
      fontSize: 14,
      fill: 0x888888,
    });
    this.arrowHintText.anchor.set(1, 1);
    this.arrowHintText.x = app.screen.width - 20;
    this.arrowHintText.y = app.screen.height - 20;
    hudContainer.addChild(this.arrowHintText);

    // Engine event listeners
    this.engine.on('move', (data?: Move) => {
      if (data) {
        this.engine.setTransitioning(true);
        this.renderer.setPlayerFacing(data.direction);
        this.renderer.animations.startMove({
          fromRow: data.playerFrom.row, fromCol: data.playerFrom.col,
          toRow: data.playerTo.row, toCol: data.playerTo.col,
          duration: 150, type: 'player',
        });
        const screenPos = gridToScreen(data.playerTo.row, data.playerTo.col);
        this.renderer.particles.spawnMoveDust(screenPos.x, screenPos.y);
        this.audioManager?.playSfx('move');
      }
    });

    this.engine.on('push', (data?: Move) => {
      if (data) {
        this.engine.setTransitioning(true);
        this.renderer.setPlayerFacing(data.direction);
        // Player moves at 150ms (AC-03.1)
        this.renderer.animations.startMove({
          fromRow: data.playerFrom.row, fromCol: data.playerFrom.col,
          toRow: data.playerTo.row, toCol: data.playerTo.col,
          duration: 150, type: 'player',
        });
        if (data.crateFrom && data.crateTo) {
          // Crate moves at 200ms with elastic overshoot (AC-03.2, AC-03.3)
          this.renderer.animations.startMove({
            fromRow: data.crateFrom.row, fromCol: data.crateFrom.col,
            toRow: data.crateTo.row, toCol: data.crateTo.col,
            duration: 200, type: 'crate',
          });
          const contactPos = gridToScreen(data.crateFrom.row, data.crateFrom.col);
          this.renderer.particles.spawnPushDust(contactPos.x, contactPos.y, COLORS.FLOOR_DARK);

          // Check if crate landed on target
          const state = this.engine.getState();
          if (state.grid[data.crateTo.row]?.[data.crateTo.col] === Tile.TARGET) {
            const targetPos = gridToScreen(data.crateTo.row, data.crateTo.col);
            this.renderer.particles.spawnTargetSparkle(targetPos.x, targetPos.y);
            this.audioManager?.playSfx('targetPlace');
          } else {
            this.audioManager?.playSfx('push');
          }
        }
      }
    });

    this.engine.on('complete', () => {
      // Celebration!
      const state = this.engine.getState();
      const crateScreenPositions = state.cratePositions.map(p => gridToScreen(p.row, p.col));
      this.renderer.particles.spawnConfetti(crateScreenPositions);
      this.audioManager?.playSfx('levelComplete');

      // Flash effect
      this.showFlash();

      // Auto-advance after 2s
      const level = this.engine.getLevel();
      const stars = calculateStarRating(state.moveCount, level.par);
      setTimeout(() => {
        this.onLevelComplete?.(level.id, state.moveCount, stars);
      }, 2000);
    });

    this.engine.on('invalidMove', () => {
      this.audioManager?.playSfx('error');
    });

    this.engine.on('undo', (data?: Move) => {
      if (data) {
        this.engine.setTransitioning(true);
        // Reverse player animation at 150ms (AC-06.2)
        this.renderer.animations.startMove({
          fromRow: data.playerTo.row, fromCol: data.playerTo.col,
          toRow: data.playerFrom.row, toCol: data.playerFrom.col,
          duration: 150, type: 'player',
        });
        // Reverse crate animation at 200ms if a crate was pushed (AC-06.2)
        if (data.cratePushed && data.crateFrom && data.crateTo) {
          this.renderer.animations.startMove({
            fromRow: data.crateTo.row, fromCol: data.crateTo.col,
            toRow: data.crateFrom.row, toCol: data.crateFrom.col,
            duration: 200, type: 'crate',
          });
        }
        this.audioManager?.playSfx('undo');
        this.hud.onUndo();
        this.showUndoTint();
      }
    });

    this.engine.on('levelLoaded', () => {
      this.hud.reset();
      this.renderer.renderLevel(this.engine.getState());
      this.updateHud();
    });

    this.engine.on('restart', () => {
      this.hud.reset();
      this.renderer.renderLevel(this.engine.getState());
      this.updateHud();
    });

    // Animation complete -> clear transitioning
    this.renderer.animations.onComplete(() => {
      this.engine.setTransitioning(false);
      this.renderer.renderLevel(this.engine.getState());
      this.updateHud();

      // Process queued input
      if (this.queuedDirection) {
        const dir = this.queuedDirection;
        this.queuedDirection = null;
        this.engine.move(dir);
      }
    });
  }

  loadLevel(levelId: number): void {
    this.engine.loadLevel(levelId);
  }

  handleKeyDown(key: string): void {
    let direction: Direction | null = null;

    switch (key) {
      case 'ArrowUp': case 'w': case 'W':
        direction = Direction.UP; break;
      case 'ArrowDown': case 's': case 'S':
        direction = Direction.DOWN; break;
      case 'ArrowLeft': case 'a': case 'A':
        direction = Direction.LEFT; break;
      case 'ArrowRight': case 'd': case 'D':
        direction = Direction.RIGHT; break;
      case 'z': case 'Z':
        if (!this.engine.isTransitioningState()) {
          this.engine.undo();
        }
        return;
      case 'r': case 'R':
        this.engine.restart();
        return;
      case 'Escape':
        this.onEscape?.();
        return;
    }

    if (direction) {
      if (this.engine.isTransitioningState()) {
        this.queuedDirection = direction;
      } else {
        this.engine.move(direction);
      }
    }
  }

  handleClick(_screenX: number, _screenY: number): void {
    // Click-to-move: convert screen coords to grid, check adjacency
    // Deferred to browser-side — needs camera transform inversion
  }

  update(dt: number): void {
    this.renderer.animations.update(dt);
    this.renderer.updateCamera(dt);
    this.renderer.updateParticles(dt);
    this.hud.update(dt);

    // Update hint visibility
    this.undoHintText.visible = this.hud.showUndoHint;
    this.arrowHintText.visible = this.hud.showArrowHint;
  }

  private updateHud(): void {
    const level = this.engine.getLevel();
    const state = this.engine.getState();
    const pushCount = state.moveHistory.filter(m => m.cratePushed).length;
    this.levelTitleText.text = formatLevelTitle(level.id, level.name);
    this.moveCountText.text = formatMoveCount(state.moveCount, pushCount);
  }

  private showFlash(): void {
    const container = this.renderer.getEffectsContainer();
    const flash = new PIXI.Graphics();
    flash.beginFill(0xffffff, 0.5);
    flash.drawRect(0, 0, 2000, 2000);
    flash.endFill();
    flash.x = -500;
    flash.y = -500;
    container.addChild(flash);

    let alpha = 0.5;
    const fade = () => {
      alpha -= 0.05;
      flash.alpha = Math.max(0, alpha);
      if (alpha <= 0) {
        container.removeChild(flash);
        flash.destroy();
      } else {
        requestAnimationFrame(fade);
      }
    };
    requestAnimationFrame(fade);
  }

  private showUndoTint(): void {
    const container = this.renderer.getEffectsContainer();
    const tint = new PIXI.Graphics();
    tint.beginFill(0x4a7aff, 0.1);
    tint.drawRect(0, 0, 2000, 2000);
    tint.endFill();
    tint.x = -500;
    tint.y = -500;
    container.addChild(tint);

    setTimeout(() => {
      container.removeChild(tint);
      tint.destroy();
    }, 100);
  }

  getEngine(): SokobanEngine {
    return this.engine;
  }

  setOnLevelComplete(cb: (levelId: number, moves: number, stars: number) => void): void {
    this.onLevelComplete = cb;
  }

  setOnEscape(cb: () => void): void {
    this.onEscape = cb;
  }

  getContainer(): PIXI.Container {
    return this.container;
  }

  destroy(): void {
    this.renderer.animations.clearCallbacks();
  }
}
