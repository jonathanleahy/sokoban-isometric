import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { COLORS, ISO } from '../src/utils/colors.js';
import {
  getFloorColors,
  getWallColors,
  getCrateColors,
  getTargetColor,
  getPlayerColors,
} from '../src/view/tile-factory.js';

describe('Tile Factory Color Logic (TS-05, TS-06, TS-07, TS-10)', () => {
  describe('getFloorColors (TS-05)', () => {
    it('TS-05: returns light colors for even (row+col)', () => {
      const colors = getFloorColors(0, 0);
      assert.equal(colors.top, COLORS.FLOOR_LIGHT);
      assert.equal(colors.alt, COLORS.FLOOR_LIGHT_ALT);
    });

    it('returns dark colors for odd (row+col)', () => {
      const colors = getFloorColors(0, 1);
      assert.equal(colors.top, COLORS.FLOOR_DARK);
      assert.equal(colors.alt, COLORS.FLOOR_DARK_ALT);
    });

    it('alternates correctly across grid', () => {
      const c00 = getFloorColors(0, 0);
      const c01 = getFloorColors(0, 1);
      const c10 = getFloorColors(1, 0);
      const c11 = getFloorColors(1, 1);
      assert.notEqual(c00.top, c01.top);
      assert.notEqual(c00.top, c10.top);
      assert.equal(c00.top, c11.top);
    });
  });

  describe('getWallColors', () => {
    it('returns correct 3-face colors', () => {
      const colors = getWallColors();
      assert.equal(colors.top, COLORS.WALL_TOP);
      assert.equal(colors.left, COLORS.WALL_LEFT);
      assert.equal(colors.right, COLORS.WALL_RIGHT);
    });
  });

  describe('getCrateColors', () => {
    it('returns correct crate colors', () => {
      const colors = getCrateColors();
      assert.equal(colors.top, COLORS.CRATE_TOP);
      assert.equal(colors.side, COLORS.CRATE_SIDE);
    });
  });

  describe('getTargetColor', () => {
    it('returns emerald glow color', () => {
      assert.equal(getTargetColor(), COLORS.TARGET_GLOW);
    });
  });

  describe('getPlayerColors', () => {
    it('returns player body and accent colors', () => {
      const colors = getPlayerColors();
      assert.equal(colors.body, COLORS.PLAYER_BODY);
      assert.equal(colors.accent, COLORS.PLAYER_ACCENT);
    });
  });
});

describe('Tile Dimensions (TS-03)', () => {
  it('has correct isometric tile dimensions', () => {
    assert.equal(ISO.TILE_WIDTH, 64);
    assert.equal(ISO.TILE_HEIGHT, 32);
    assert.equal(ISO.WALL_HEIGHT, 96);
    assert.equal(ISO.CRATE_HEIGHT, 48);
    assert.equal(ISO.PLAYER_HEIGHT, 56);
  });

  it('wall height is 1.5x tile width', () => {
    assert.equal(ISO.WALL_HEIGHT, ISO.TILE_WIDTH * 1.5);
  });
});
