import { Tile } from '../engine/types.js';
import { ISO } from './colors.js';

export interface IsoPoint {
  x: number;
  y: number;
}

/** Convert grid (row, col) to isometric screen coordinates */
export function gridToScreen(row: number, col: number): IsoPoint {
  return {
    x: (col - row) * (ISO.TILE_WIDTH / 2),
    y: (col + row) * (ISO.TILE_HEIGHT / 2),
  };
}

/** Convert screen (x, y) back to grid (row, col) */
export function screenToGrid(screenX: number, screenY: number): { row: number; col: number } {
  return {
    col: Math.round((screenX / (ISO.TILE_WIDTH / 2) + screenY / (ISO.TILE_HEIGHT / 2)) / 2),
    row: Math.round((screenY / (ISO.TILE_HEIGHT / 2) - screenX / (ISO.TILE_WIDTH / 2)) / 2),
  };
}

/** Calculate depth sort order for a tile at (row, col) */
export function getSortOrder(row: number, col: number): number {
  return (row + col) * 1000 + col;
}

/** Get the bounding box of a level in isometric screen space */
export function getLevelBounds(grid: Tile[][]): {
  minX: number; minY: number; maxX: number; maxY: number;
} {
  let minX = Infinity;
  let minY = Infinity;
  let maxX = -Infinity;
  let maxY = -Infinity;

  for (let row = 0; row < grid.length; row++) {
    for (let col = 0; col < grid[row].length; col++) {
      const pt = gridToScreen(row, col);
      // Each tile is a diamond with half-widths
      const left = pt.x - ISO.TILE_WIDTH / 2;
      const right = pt.x + ISO.TILE_WIDTH / 2;
      const top = pt.y - ISO.TILE_HEIGHT / 2;
      const bottom = pt.y + ISO.TILE_HEIGHT / 2;

      if (left < minX) minX = left;
      if (right > maxX) maxX = right;
      if (top < minY) minY = top;
      if (bottom > maxY) maxY = bottom;
    }
  }

  return { minX, minY, maxX, maxY };
}

/** Calculate zoom factor to fit level bounds within viewport with padding */
export function getZoomToFit(
  bounds: { minX: number; minY: number; maxX: number; maxY: number },
  viewportWidth: number,
  viewportHeight: number,
  padding: number,
): number {
  const levelWidth = bounds.maxX - bounds.minX;
  const levelHeight = bounds.maxY - bounds.minY;
  const availableWidth = viewportWidth * (1 - padding * 2);
  const availableHeight = viewportHeight * (1 - padding * 2);

  const scaleX = availableWidth / levelWidth;
  const scaleY = availableHeight / levelHeight;

  return Math.min(scaleX, scaleY);
}
