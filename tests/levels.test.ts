import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { levels, getLevelById } from '../src/engine/levels.js';
import { parseGrid } from '../src/engine/engine.js';
import { GRID_CHARS } from '../src/engine/types.js';

describe('Level Data Validation (TS-19, TS-69, TS-70, TS-71)', () => {
  it('TS-19: has exactly 25 levels', () => {
    assert.equal(levels.length, 25);
  });

  it('TS-19: levels have sequential IDs 1-25', () => {
    for (let i = 0; i < levels.length; i++) {
      assert.equal(levels[i].id, i + 1);
    }
  });

  it('TS-19: getLevelById returns correct level for 1-25', () => {
    for (let id = 1; id <= 25; id++) {
      const level = getLevelById(id);
      assert.equal(level.id, id);
      assert.ok(level.name.length > 0);
      assert.ok(level.par > 0);
      assert.ok(level.phase >= 1 && level.phase <= 4);
      assert.ok(level.grid.length > 0);
    }
  });

  it('TS-19: throws for invalid level IDs', () => {
    assert.throws(() => getLevelById(0), { message: /not found/ });
    assert.throws(() => getLevelById(26), { message: /not found/ });
    assert.throws(() => getLevelById(-1), { message: /not found/ });
  });

  it('TS-70: all levels parse without errors', () => {
    for (const level of levels) {
      const parsed = parseGrid(level.grid);
      assert.ok(parsed.playerPos, `Level ${level.id}: missing player`);
      assert.ok(parsed.cratePositions.length > 0, `Level ${level.id}: no crates`);
    }
  });

  it('TS-70: all levels have equal crates and targets', () => {
    for (const level of levels) {
      const parsed = parseGrid(level.grid);
      let targetCount = 0;
      for (const row of level.grid) {
        for (const ch of row) {
          if (ch === GRID_CHARS.TARGET || ch === GRID_CHARS.PLAYER_ON_TARGET || ch === GRID_CHARS.CRATE_ON_TARGET) {
            targetCount++;
          }
        }
      }
      assert.equal(
        parsed.cratePositions.length,
        targetCount,
        `Level ${level.id} (${level.name}): ${parsed.cratePositions.length} crates vs ${targetCount} targets`,
      );
    }
  });

  it('TS-69: bonus levels (21-25) are phase 4', () => {
    for (let id = 21; id <= 25; id++) {
      const level = getLevelById(id);
      assert.equal(level.phase, 4, `Level ${id} should be phase 4`);
    }
  });

  it('TS-71: bonus levels have 4-6 crates each', () => {
    for (let id = 21; id <= 25; id++) {
      const level = getLevelById(id);
      const parsed = parseGrid(level.grid);
      assert.ok(
        parsed.cratePositions.length >= 4 && parsed.cratePositions.length <= 6,
        `Level ${id}: ${parsed.cratePositions.length} crates (expected 4-6)`,
      );
    }
  });

  it('TS-69: bonus levels have par values', () => {
    for (let id = 21; id <= 25; id++) {
      const level = getLevelById(id);
      assert.ok(level.par > 0, `Level ${id} should have par > 0`);
    }
  });

  it('TS-19: levels 1-20 are phases 1-3', () => {
    for (let id = 1; id <= 5; id++) {
      assert.equal(getLevelById(id).phase, 1);
    }
    for (let id = 6; id <= 12; id++) {
      assert.equal(getLevelById(id).phase, 2);
    }
    for (let id = 13; id <= 20; id++) {
      assert.equal(getLevelById(id).phase, 3);
    }
  });

  it('TS-69: all grids use valid notation characters', () => {
    const validChars = new Set<string>([
      GRID_CHARS.WALL,
      GRID_CHARS.FLOOR,
      GRID_CHARS.TARGET,
      GRID_CHARS.PLAYER,
      GRID_CHARS.PLAYER_ON_TARGET,
      GRID_CHARS.CRATE,
      GRID_CHARS.CRATE_ON_TARGET,
    ]);
    for (const level of levels) {
      for (const row of level.grid) {
        for (const ch of row) {
          assert.ok(
            validChars.has(ch),
            `Level ${level.id}: invalid char '${ch}' (code ${ch.charCodeAt(0)})`,
          );
        }
      }
    }
  });
});
