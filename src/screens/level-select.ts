import * as PIXI from 'pixi.js';
import { levels } from '../engine/levels.js';
import { parseGrid } from '../engine/engine.js';
import { gridToScreen } from '../utils/iso-math.js';
import { COLORS } from '../utils/colors.js';

export type LevelState = 'locked' | 'unlocked' | 'completed';

export function getLevelState(
  id: number,
  unlockedLevel: number,
  scores: Record<number, { bestMoves: number; starRating: number }>,
): LevelState {
  if (scores[id]) return 'completed';
  if (id <= unlockedLevel) return 'unlocked';
  return 'locked';
}

export class LevelSelectScreen {
  private container: PIXI.Container;
  private onSelect: ((levelId: number) => void) | null = null;
  private thumbnails: PIXI.Container[] = [];

  constructor(width: number, height: number) {
    this.container = new PIXI.Container();
    this.buildGrid(width, height, 1, {});
  }

  buildGrid(
    width: number, height: number,
    unlockedLevel: number,
    scores: Record<number, { bestMoves: number; starRating: number }>,
  ): void {
    this.container.removeChildren();
    this.thumbnails = [];

    const cols = 5;
    const thumbSize = 100;
    const gap = 15;
    const totalWidth = cols * thumbSize + (cols - 1) * gap;
    const startX = (width - totalWidth) / 2;
    const startY = 80;

    // Title
    const title = new PIXI.Text('Select Level', {
      fontFamily: 'Arial, sans-serif',
      fontSize: 28,
      fill: 0xffffff,
    });
    title.anchor.set(0.5, 0);
    title.x = width / 2;
    title.y = 30;
    this.container.addChild(title);

    for (let i = 0; i < levels.length; i++) {
      const level = levels[i];
      const col = i % cols;
      const row = Math.floor(i / cols);
      const x = startX + col * (thumbSize + gap) + thumbSize / 2;
      const y = startY + row * (thumbSize + gap + 20) + thumbSize / 2;

      const thumb = new PIXI.Container();
      const state = getLevelState(level.id, unlockedLevel, scores);

      // Background
      const bg = new PIXI.Graphics();
      bg.beginFill(state === 'locked' ? 0x222233 : 0x333355);
      bg.drawRoundedRect(-thumbSize / 2, -thumbSize / 2, thumbSize, thumbSize, 8);
      bg.endFill();

      // Border
      if (state === 'completed') {
        bg.lineStyle(2, COLORS.CRATE_GLOW);
        bg.drawRoundedRect(-thumbSize / 2, -thumbSize / 2, thumbSize, thumbSize, 8);
      } else if (state === 'unlocked') {
        bg.lineStyle(2, COLORS.PLAYER_BODY);
        bg.drawRoundedRect(-thumbSize / 2, -thumbSize / 2, thumbSize, thumbSize, 8);
      }

      thumb.addChild(bg);

      // Mini preview
      const preview = this.buildMiniPreview(level.id);
      preview.scale.set(0.25);
      thumb.addChild(preview);

      // Level number
      const numText = new PIXI.Text(`${level.id}`, {
        fontFamily: 'Arial, sans-serif',
        fontSize: 14,
        fill: state === 'locked' ? 0x666666 : 0xffffff,
      });
      numText.anchor.set(0.5);
      numText.y = thumbSize / 2 + 10;
      thumb.addChild(numText);

      // Stars for completed
      if (state === 'completed' && scores[level.id]) {
        const stars = scores[level.id].starRating;
        const starText = new PIXI.Text('★'.repeat(stars) + '☆'.repeat(3 - stars), {
          fontFamily: 'Arial, sans-serif',
          fontSize: 10,
          fill: COLORS.CRATE_GLOW,
        });
        starText.anchor.set(0.5);
        starText.y = thumbSize / 2 + 24;
        thumb.addChild(starText);
      }

      // Darken locked
      if (state === 'locked') {
        thumb.alpha = 0.4;
      }

      thumb.x = x;
      thumb.y = y;

      // Click handler for unlocked/completed levels
      if (state !== 'locked') {
        thumb.eventMode = 'static';
        thumb.cursor = 'pointer';
        thumb.on('pointerdown', () => {
          this.onSelect?.(level.id);
        });
      }

      this.container.addChild(thumb);
      this.thumbnails.push(thumb);
    }
  }

  private buildMiniPreview(levelId: number): PIXI.Container {
    const level = levels.find(l => l.id === levelId)!;
    const container = new PIXI.Container();
    const grid = level.grid;

    for (let row = 0; row < grid.length; row++) {
      for (let col = 0; col < grid[row].length; col++) {
        const ch = grid[row][col];
        const pos = gridToScreen(row, col);
        const g = new PIXI.Graphics();

        if (ch === '#') {
          g.beginFill(0x5c5c8a);
          g.drawRect(pos.x - 4, pos.y - 6, 8, 10);
          g.endFill();
        } else if (ch !== ' ') {
          g.beginFill(0x3a3a5c);
          g.drawRect(pos.x - 3, pos.y - 2, 6, 4);
          g.endFill();
        }
        container.addChild(g);
      }
    }

    return container;
  }

  setOnSelect(callback: (levelId: number) => void): void {
    this.onSelect = callback;
  }

  getContainer(): PIXI.Container {
    return this.container;
  }

  destroy(): void {
    this.container.destroy({ children: true });
  }
}
