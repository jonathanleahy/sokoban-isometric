import { COLORS, ISO } from '../utils/colors.js';

export interface FloorColors {
  top: number;
  alt: number;
}

export interface WallColors {
  top: number;
  left: number;
  right: number;
}

export interface CrateColors {
  top: number;
  side: number;
}

export interface PlayerColors {
  body: number;
  accent: number;
}

/** Get floor tile colors based on checkerboard pattern */
export function getFloorColors(row: number, col: number): FloorColors {
  if ((row + col) % 2 === 0) {
    return { top: COLORS.FLOOR_LIGHT, alt: COLORS.FLOOR_LIGHT_ALT };
  }
  return { top: COLORS.FLOOR_DARK, alt: COLORS.FLOOR_DARK_ALT };
}

/** Get wall 3-face colors */
export function getWallColors(): WallColors {
  return { top: COLORS.WALL_TOP, left: COLORS.WALL_LEFT, right: COLORS.WALL_RIGHT };
}

/** Get crate colors */
export function getCrateColors(): CrateColors {
  return { top: COLORS.CRATE_TOP, side: COLORS.CRATE_SIDE };
}

/** Get target glow color */
export function getTargetColor(): number {
  return COLORS.TARGET_GLOW;
}

/** Get player body and accent colors */
export function getPlayerColors(): PlayerColors {
  return { body: COLORS.PLAYER_BODY, accent: COLORS.PLAYER_ACCENT };
}

/** Draw an isometric diamond (floor tile top face) on a PixiJS Graphics object */
export function drawIsoDiamond(
  g: any,
  x: number, y: number,
  width: number, height: number,
  color: number,
): void {
  g.beginFill(color);
  g.moveTo(x, y - height / 2);
  g.lineTo(x + width / 2, y);
  g.lineTo(x, y + height / 2);
  g.lineTo(x - width / 2, y);
  g.closePath();
  g.endFill();
}

/** Draw a 3-face isometric cube (wall/crate) */
export function drawIsoCube(
  g: any,
  x: number, y: number,
  tileWidth: number, tileHeight: number,
  cubeHeight: number,
  topColor: number, leftColor: number, rightColor: number,
): void {
  const hw = tileWidth / 2;
  const hh = tileHeight / 2;

  // Top face
  g.beginFill(topColor);
  g.moveTo(x, y - cubeHeight + hh - hh);
  g.lineTo(x + hw, y - cubeHeight + hh);
  g.lineTo(x, y - cubeHeight + hh + hh);
  g.lineTo(x - hw, y - cubeHeight + hh);
  g.closePath();
  g.endFill();

  // Left face
  g.beginFill(leftColor);
  g.moveTo(x - hw, y - cubeHeight + hh);
  g.lineTo(x, y - cubeHeight + hh + hh);
  g.lineTo(x, y + hh);
  g.lineTo(x - hw, y);
  g.closePath();
  g.endFill();

  // Right face
  g.beginFill(rightColor);
  g.moveTo(x + hw, y - cubeHeight + hh);
  g.lineTo(x, y - cubeHeight + hh + hh);
  g.lineTo(x, y + hh);
  g.lineTo(x + hw, y);
  g.closePath();
  g.endFill();
}

/** Draw cross-hatch pattern on crate top */
export function drawCrateCrossHatch(
  g: any,
  x: number, y: number,
  cubeHeight: number,
): void {
  const topY = y - cubeHeight;
  g.lineStyle(1, 0x000000, 0.2);
  // Diagonal lines
  g.moveTo(x - 8, topY + 8);
  g.lineTo(x + 8, topY + 24);
  g.moveTo(x + 8, topY + 8);
  g.lineTo(x - 8, topY + 24);
  g.lineStyle(0);
}

/** Draw vertical grain on crate side */
export function drawCrateGrain(
  g: any,
  x: number, y: number,
  cubeHeight: number,
  side: 'left' | 'right',
): void {
  g.lineStyle(1, 0x000000, 0.1);
  const offset = side === 'left' ? -12 : 12;
  g.moveTo(x + offset, y - cubeHeight + 20);
  g.lineTo(x + offset, y - 4);
  g.lineStyle(0);
}
