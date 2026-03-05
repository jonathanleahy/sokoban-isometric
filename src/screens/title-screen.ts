import * as PIXI from 'pixi.js';
import { COLORS, ISO } from '../utils/colors.js';
import { gridToScreen } from '../utils/iso-math.js';
import { drawIsoDiamond, drawIsoCube, getWallColors, getCrateColors, getFloorColors } from '../view/tile-factory.js';

export class TitleScreen {
  private container: PIXI.Container;
  private titleText: PIXI.Text;
  private promptText: PIXI.Text;
  private elapsed: number = 0;
  private demoContainer: PIXI.Container;

  constructor(width: number, height: number) {
    this.container = new PIXI.Container();

    // Demo level background
    this.demoContainer = new PIXI.Container();
    this.demoContainer.alpha = 0.3;
    this.buildDemoLevel();
    this.container.addChild(this.demoContainer);

    // Center the demo
    this.demoContainer.x = width / 2;
    this.demoContainer.y = height / 2 + 50;

    // Title text
    this.titleText = new PIXI.Text('Sokoban Isometric', {
      fontFamily: 'Georgia, serif',
      fontSize: 48,
      fill: 0xffffff,
      align: 'center',
      dropShadow: true,
      dropShadowColor: 0x000000,
      dropShadowBlur: 8,
      dropShadowDistance: 3,
    });
    this.titleText.anchor.set(0.5);
    this.titleText.x = width / 2;
    this.titleText.y = height / 3;
    this.container.addChild(this.titleText);

    // Start prompt
    this.promptText = new PIXI.Text('Press any key to start', {
      fontFamily: 'Arial, sans-serif',
      fontSize: 20,
      fill: 0xffffff,
      align: 'center',
    });
    this.promptText.anchor.set(0.5);
    this.promptText.x = width / 2;
    this.promptText.y = height * 0.75;
    this.container.addChild(this.promptText);
  }

  private buildDemoLevel(): void {
    const demoGrid = [
      '####',
      '# .#',
      '# $#',
      '#@ #',
      '####',
    ];
    const wallColors = getWallColors();
    const crateColors = getCrateColors();

    for (let row = 0; row < demoGrid.length; row++) {
      for (let col = 0; col < demoGrid[row].length; col++) {
        const ch = demoGrid[row][col];
        const pos = gridToScreen(row, col);
        const g = new PIXI.Graphics();

        if (ch === '#') {
          drawIsoCube(g, pos.x, pos.y, ISO.TILE_WIDTH, ISO.TILE_HEIGHT, ISO.WALL_HEIGHT,
            wallColors.top, wallColors.left, wallColors.right);
        } else {
          const fc = getFloorColors(row, col);
          drawIsoDiamond(g, pos.x, pos.y, ISO.TILE_WIDTH, ISO.TILE_HEIGHT, fc.top);
          if (ch === '$') {
            const cg = new PIXI.Graphics();
            drawIsoCube(cg, pos.x, pos.y, ISO.TILE_WIDTH, ISO.TILE_HEIGHT, ISO.CRATE_HEIGHT,
              crateColors.top, crateColors.side, crateColors.side);
            this.demoContainer.addChild(cg);
          }
        }
        this.demoContainer.addChild(g);
      }
    }
  }

  update(dt: number): void {
    this.elapsed += dt;
    // Pulsing prompt opacity: 0.4-1.0, 2s cycle
    const pulse = 0.4 + 0.6 * (0.5 + 0.5 * Math.sin(this.elapsed / 1000 * Math.PI));
    this.promptText.alpha = pulse;
  }

  getContainer(): PIXI.Container {
    return this.container;
  }

  destroy(): void {
    this.container.destroy({ children: true });
  }
}
