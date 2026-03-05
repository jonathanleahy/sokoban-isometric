import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { gridToScreen, screenToGrid, getSortOrder, getLevelBounds, getZoomToFit } from '../src/utils/iso-math.js';
import { Tile } from '../src/engine/types.js';

describe('gridToScreen (TS-01)', () => {
  it('TS-01: converts (0,0) to screen origin', () => {
    const pt = gridToScreen(0, 0);
    assert.equal(pt.x, 0);
    assert.equal(pt.y, 0);
  });

  it('TS-01: converts (row,col) using formula x=(col-row)*32, y=(col+row)*16', () => {
    // (0, 1): x = (1-0)*32 = 32, y = (1+0)*16 = 16
    const p1 = gridToScreen(0, 1);
    assert.equal(p1.x, 32);
    assert.equal(p1.y, 16);

    // (1, 0): x = (0-1)*32 = -32, y = (0+1)*16 = 16
    const p2 = gridToScreen(1, 0);
    assert.equal(p2.x, -32);
    assert.equal(p2.y, 16);

    // (2, 3): x = (3-2)*32 = 32, y = (3+2)*16 = 80
    const p3 = gridToScreen(2, 3);
    assert.equal(p3.x, 32);
    assert.equal(p3.y, 80);

    // (5, 5): x = 0, y = 160
    const p4 = gridToScreen(5, 5);
    assert.equal(p4.x, 0);
    assert.equal(p4.y, 160);
  });
});

describe('screenToGrid (TS-66)', () => {
  it('TS-66: converts screen origin back to (0,0)', () => {
    const pos = screenToGrid(0, 0);
    assert.equal(pos.row, 0);
    assert.equal(pos.col, 0);
  });

  it('TS-66: round-trips with gridToScreen', () => {
    const testCases = [
      { row: 0, col: 0 },
      { row: 0, col: 5 },
      { row: 3, col: 7 },
      { row: 10, col: 2 },
    ];
    for (const tc of testCases) {
      const screen = gridToScreen(tc.row, tc.col);
      const grid = screenToGrid(screen.x, screen.y);
      assert.equal(grid.row, tc.row, `row mismatch for (${tc.row},${tc.col})`);
      assert.equal(grid.col, tc.col, `col mismatch for (${tc.row},${tc.col})`);
    }
  });
});

describe('getSortOrder (TS-02)', () => {
  it('TS-02: computes (row+col)*1000 + col', () => {
    assert.equal(getSortOrder(0, 0), 0);
    assert.equal(getSortOrder(1, 0), 1000);
    assert.equal(getSortOrder(0, 1), 1001);
    assert.equal(getSortOrder(2, 3), 5003);
  });

  it('TS-02: back tiles sort before front tiles', () => {
    // Back-left (0,0) should be less than front-right (5,5)
    assert.ok(getSortOrder(0, 0) < getSortOrder(5, 5));
    // Same row+col diagonal: col breaks tie
    assert.ok(getSortOrder(3, 0) < getSortOrder(2, 1));
    // But actually (3,0): (3+0)*1000+0=3000, (2,1): (2+1)*1000+1=3001
    // So same diagonal, higher col sorts later — correct for iso
  });
});

describe('getLevelBounds (TS-52)', () => {
  it('TS-52: computes bounding box for a simple grid', () => {
    const grid: Tile[][] = [
      [Tile.WALL, Tile.WALL],
      [Tile.WALL, Tile.WALL],
    ];
    const bounds = getLevelBounds(grid);
    assert.ok(bounds.minX < bounds.maxX);
    assert.ok(bounds.minY < bounds.maxY);
  });

  it('handles single-cell grid', () => {
    const grid: Tile[][] = [[Tile.FLOOR]];
    const bounds = getLevelBounds(grid);
    assert.equal(bounds.minX, -32);
    assert.equal(bounds.maxX, 32);
    assert.equal(bounds.minY, -16);
    assert.equal(bounds.maxY, 16);
  });
});

describe('getZoomToFit (TS-52, EC-09)', () => {
  it('TS-52: computes zoom factor to fit level with padding', () => {
    const bounds = { minX: -100, minY: -50, maxX: 100, maxY: 50 };
    const zoom = getZoomToFit(bounds, 800, 600, 0.15);
    // Available: 800*0.7=560 width, 600*0.7=420 height
    // Level: 200 wide, 100 tall
    // scaleX = 560/200 = 2.8, scaleY = 420/100 = 4.2
    // min = 2.8
    assert.ok(Math.abs(zoom - 2.8) < 0.01);
  });

  it('TS-52: uses smaller scale when height-constrained', () => {
    const bounds = { minX: -50, minY: -200, maxX: 50, maxY: 200 };
    const zoom = getZoomToFit(bounds, 800, 600, 0.15);
    // Level: 100 wide, 400 tall
    // scaleX = 560/100 = 5.6, scaleY = 420/400 = 1.05
    assert.ok(Math.abs(zoom - 1.05) < 0.01);
  });

  it('EC-09: handles different viewport sizes', () => {
    const bounds = { minX: 0, minY: 0, maxX: 640, maxY: 320 };
    const zoom1 = getZoomToFit(bounds, 1920, 1080, 0.15);
    const zoom2 = getZoomToFit(bounds, 800, 600, 0.15);
    assert.ok(zoom1 > zoom2);
  });
});
