import * as PIXI from 'pixi.js';
import { Tile, Position, Direction } from '../engine/types.js';
import { gridToScreen, getSortOrder } from '../utils/iso-math.js';
import { COLORS, ISO } from '../utils/colors.js';
import {
  drawIsoDiamond, drawIsoCube,
  getFloorColors, getWallColors, getCrateColors,
  getTargetColor, getPlayerColors,
  drawCrateCrossHatch, drawCrateGrain,
} from './tile-factory.js';
import { Camera } from './camera.js';
import { ParticleSystem } from './particle-system.js';
import { AnimationManager, MoveAnimConfig } from './animations.js';
import { getLevelBounds } from '../utils/iso-math.js';
import type { GameState, Move } from '../engine/types.js';

export class IsoRenderer {
  private app: PIXI.Application;
  private gameContainer: PIXI.Container;
  private particleContainer: PIXI.Container;
  private hudContainer: PIXI.Container;
  private effectsContainer: PIXI.Container;
  camera: Camera;
  particles: ParticleSystem;
  animations: AnimationManager;
  private tileGraphics: Map<string, PIXI.Graphics> = new Map();
  private playerGraphic: PIXI.Graphics | null = null;
  private crateGraphics: PIXI.Graphics[] = [];
  private playerFacing: Direction = Direction.DOWN;

  constructor(app: PIXI.Application) {
    this.app = app;
    this.gameContainer = new PIXI.Container();
    this.gameContainer.sortableChildren = true;
    this.particleContainer = new PIXI.Container();
    this.hudContainer = new PIXI.Container();
    this.effectsContainer = new PIXI.Container();

    app.stage.addChild(this.gameContainer);
    app.stage.addChild(this.particleContainer);
    app.stage.addChild(this.effectsContainer);
    app.stage.addChild(this.hudContainer);

    this.camera = new Camera(app.screen.width, app.screen.height);
    this.particles = new ParticleSystem(200);
    this.animations = new AnimationManager();
  }

  /** Render a full level from game state */
  renderLevel(state: Readonly<GameState>): void {
    this.gameContainer.removeChildren();
    this.tileGraphics.clear();
    this.crateGraphics = [];

    const { grid, playerPos, cratePositions } = state;

    // Draw floor and walls
    for (let row = 0; row < grid.length; row++) {
      for (let col = 0; col < (grid[row]?.length ?? 0); col++) {
        const tile = grid[row][col];
        if (tile === Tile.WALL) {
          this.drawWall(row, col);
        } else {
          this.drawFloor(row, col);
          if (tile === Tile.TARGET) {
            this.drawTarget(row, col);
          }
        }
      }
    }

    // Draw crates
    for (let i = 0; i < cratePositions.length; i++) {
      const pos = cratePositions[i];
      const onTarget = grid[pos.row][pos.col] === Tile.TARGET;
      this.drawCrate(pos.row, pos.col, onTarget, i);
    }

    // Draw player
    this.drawPlayer(playerPos.row, playerPos.col);

    // Zoom camera to fit
    const bounds = getLevelBounds(grid);
    this.camera.zoomToFit(bounds, 0.15);
    const center = gridToScreen(
      Math.floor(grid.length / 2),
      Math.floor((grid[0]?.length ?? 0) / 2),
    );
    this.camera.setTarget(center.x, center.y);
  }

  private drawFloor(row: number, col: number): void {
    const g = new PIXI.Graphics();
    const pos = gridToScreen(row, col);
    const colors = getFloorColors(row, col);
    drawIsoDiamond(g, pos.x, pos.y, ISO.TILE_WIDTH, ISO.TILE_HEIGHT, colors.top);
    g.zIndex = getSortOrder(row, col);
    this.gameContainer.addChild(g);
    this.tileGraphics.set(`${row},${col}`, g);
  }

  private drawWall(row: number, col: number): void {
    const g = new PIXI.Graphics();
    const pos = gridToScreen(row, col);
    const colors = getWallColors();
    drawIsoCube(g, pos.x, pos.y, ISO.TILE_WIDTH, ISO.TILE_HEIGHT, ISO.WALL_HEIGHT,
      colors.top, colors.left, colors.right);
    g.zIndex = getSortOrder(row, col);
    this.gameContainer.addChild(g);
  }

  private drawTarget(row: number, col: number): void {
    const g = new PIXI.Graphics();
    const pos = gridToScreen(row, col);
    const color = getTargetColor();
    g.beginFill(color, 0.8);
    // Diamond shape, smaller than floor
    const s = 12;
    g.moveTo(pos.x, pos.y - s);
    g.lineTo(pos.x + s, pos.y);
    g.lineTo(pos.x, pos.y + s);
    g.lineTo(pos.x - s, pos.y);
    g.closePath();
    g.endFill();
    g.zIndex = getSortOrder(row, col) + 1;
    this.gameContainer.addChild(g);
  }

  private drawCrate(row: number, col: number, onTarget: boolean, index: number): void {
    const g = new PIXI.Graphics();
    const pos = gridToScreen(row, col);
    const colors = getCrateColors();
    drawIsoCube(g, pos.x, pos.y, ISO.TILE_WIDTH, ISO.TILE_HEIGHT, ISO.CRATE_HEIGHT,
      colors.top, colors.side, colors.side);
    drawCrateCrossHatch(g, pos.x, pos.y, ISO.CRATE_HEIGHT);
    drawCrateGrain(g, pos.x, pos.y, ISO.CRATE_HEIGHT, 'left');
    drawCrateGrain(g, pos.x, pos.y, ISO.CRATE_HEIGHT, 'right');

    if (onTarget) {
      // Golden glow outline
      g.lineStyle(2, COLORS.CRATE_GLOW, 0.8);
      const hw = ISO.TILE_WIDTH / 2 + 2;
      const hh = ISO.TILE_HEIGHT / 2 + 2;
      g.moveTo(pos.x, pos.y - ISO.CRATE_HEIGHT - hh);
      g.lineTo(pos.x + hw, pos.y - ISO.CRATE_HEIGHT);
      g.lineTo(pos.x, pos.y - ISO.CRATE_HEIGHT + hh);
      g.lineTo(pos.x - hw, pos.y - ISO.CRATE_HEIGHT);
      g.closePath();
      g.lineStyle(0);
    }

    g.zIndex = getSortOrder(row, col) + 2;
    this.gameContainer.addChild(g);
    this.crateGraphics[index] = g;
  }

  private drawPlayer(row: number, col: number): void {
    const g = new PIXI.Graphics();
    const pos = gridToScreen(row, col);
    const colors = getPlayerColors();

    // Body: isometric cube shape
    drawIsoCube(g, pos.x, pos.y, ISO.TILE_WIDTH * 0.6, ISO.TILE_HEIGHT * 0.6, ISO.PLAYER_HEIGHT * 0.7,
      colors.body, colors.accent, colors.accent);

    // Head: small diamond on top
    const headY = pos.y - ISO.PLAYER_HEIGHT * 0.7;
    g.beginFill(colors.body);
    g.drawCircle(pos.x, headY - 8, 8);
    g.endFill();

    g.zIndex = getSortOrder(row, col) + 3;
    this.gameContainer.addChild(g);
    this.playerGraphic = g;
  }

  /** Update camera transform and apply to game container */
  updateCamera(dt: number): void {
    this.camera.update(dt);
    const transform = this.camera.getTransform();
    this.gameContainer.x = transform.x;
    this.gameContainer.y = transform.y;
    this.gameContainer.scale.set(transform.scale);
    this.particleContainer.x = transform.x;
    this.particleContainer.y = transform.y;
    this.particleContainer.scale.set(transform.scale);
  }

  /** Update particles and render them */
  updateParticles(dt: number): void {
    this.particles.update(dt);

    // Render particles
    this.particleContainer.removeChildren();
    for (const p of this.particles.getParticles()) {
      const g = new PIXI.Graphics();
      g.beginFill(p.color, p.alpha);
      g.drawCircle(p.x, p.y, p.size);
      g.endFill();
      this.particleContainer.addChild(g);
    }
  }

  /** Resize handler */
  resize(width: number, height: number): void {
    this.app.renderer.resize(width, height);
    this.camera.resize(width, height);
  }

  /** Set player facing direction */
  setPlayerFacing(direction: Direction): void {
    this.playerFacing = direction;
  }

  /** Get containers for screen overlays */
  getHudContainer(): PIXI.Container {
    return this.hudContainer;
  }

  getEffectsContainer(): PIXI.Container {
    return this.effectsContainer;
  }

  getGameContainer(): PIXI.Container {
    return this.gameContainer;
  }
}
