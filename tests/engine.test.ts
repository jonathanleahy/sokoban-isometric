import { describe, it, beforeEach } from 'node:test';
import assert from 'node:assert/strict';
import { SokobanEngine, parseGrid } from '../src/engine/engine.js';
import { Direction, Tile } from '../src/engine/types.js';

describe('parseGrid (TS-16, EC-07, EC-08)', () => {
  it('TS-16: parses a simple grid with player, crate, and target', () => {
    const grid = ['#####', '# $ #', '# . #', '# @ #', '#####'];
    const result = parseGrid(grid);
    assert.deepEqual(result.playerPos, { row: 3, col: 2 });
    assert.equal(result.cratePositions.length, 1);
    assert.deepEqual(result.cratePositions[0], { row: 1, col: 2 });
    assert.equal(result.grid[0][0], Tile.WALL);
    assert.equal(result.grid[2][2], Tile.TARGET);
    assert.equal(result.grid[1][1], Tile.FLOOR);
  });

  it('TS-16: throws if no player found', () => {
    assert.throws(() => parseGrid(['###', '# #', '###']), {
      message: /No player position found/,
    });
  });

  it('EC-07: handles player on target notation (+)', () => {
    const grid = ['###', '#+#', '###'];
    const result = parseGrid(grid);
    assert.deepEqual(result.playerPos, { row: 1, col: 1 });
    assert.equal(result.grid[1][1], Tile.TARGET);
  });

  it('EC-08: handles crate on target notation (*)', () => {
    const grid = ['####', '#@ #', '# *#', '####'];
    const result = parseGrid(grid);
    assert.equal(result.cratePositions.length, 1);
    assert.deepEqual(result.cratePositions[0], { row: 2, col: 2 });
    assert.equal(result.grid[2][2], Tile.TARGET);
  });
});

describe('SokobanEngine (TS-17, TS-18, TS-19, TS-24, TS-26, TS-27)', () => {
  let engine: SokobanEngine;

  beforeEach(() => {
    engine = new SokobanEngine();
  });

  it('TS-19: loads level 1 by default', () => {
    const level = engine.getLevel();
    assert.equal(level.id, 1);
    assert.equal(level.name, 'First Push');
  });

  it('TS-19: loads all 25 levels', () => {
    for (let id = 1; id <= 25; id++) {
      engine.loadLevel(id);
      const level = engine.getLevel();
      assert.equal(level.id, id);
    }
  });

  it('TS-19: rejects invalid level IDs', () => {
    assert.throws(() => engine.loadLevel(0));
    assert.throws(() => engine.loadLevel(26));
  });

  it('TS-17: moves player in valid direction', () => {
    engine.loadLevel(1);
    const stateBefore = engine.getState();
    const result = engine.move(Direction.UP);
    assert.equal(result, true);
    const stateAfter = engine.getState();
    assert.equal(stateAfter.moveCount, stateBefore.moveCount + 1);
  });

  it('TS-17: rejects move into wall', () => {
    engine.loadLevel(1);
    let invalidFired = false;
    engine.on('invalidMove', () => { invalidFired = true; });
    engine.move(Direction.UP);
    engine.move(Direction.UP);
    engine.move(Direction.UP);
    const result = engine.move(Direction.UP);
    assert.equal(result, false);
    assert.equal(invalidFired, true);
  });

  it('TS-17: pushes crate and detects completion', () => {
    engine.loadLevel(1);
    let completeFired = false;
    engine.on('complete', () => { completeFired = true; });

    engine.move(Direction.LEFT);
    engine.move(Direction.UP);
    engine.move(Direction.UP);
    engine.move(Direction.UP);
    engine.move(Direction.RIGHT);
    engine.move(Direction.DOWN);

    assert.equal(completeFired, true);
    assert.equal(engine.isLevelComplete(), true);
  });

  it('TS-24, TS-27: supports undo and restores move counter', () => {
    engine.loadLevel(1);
    engine.move(Direction.UP);
    assert.equal(engine.getState().moveCount, 1);
    const undone = engine.undo();
    assert.equal(undone, true);
    assert.equal(engine.getState().moveCount, 0);
  });

  it('TS-26: supports unlimited undo depth', () => {
    engine.loadLevel(1);
    engine.move(Direction.LEFT);
    engine.move(Direction.UP);
    engine.move(Direction.UP);
    assert.equal(engine.getState().moveCount, 3);

    engine.undo();
    engine.undo();
    engine.undo();
    assert.equal(engine.getState().moveCount, 0);
    assert.equal(engine.undo(), false);
  });

  it('TS-17: supports redo', () => {
    engine.loadLevel(1);
    engine.move(Direction.UP);
    engine.undo();
    const redone = engine.redo();
    assert.equal(redone, true);
    assert.equal(engine.getState().moveCount, 1);
  });

  it('TS-17: clears redo stack on new move', () => {
    engine.loadLevel(1);
    engine.move(Direction.UP);
    engine.undo();
    engine.move(Direction.LEFT);
    assert.equal(engine.redo(), false);
  });

  it('TS-17: restarts level', () => {
    engine.loadLevel(1);
    engine.move(Direction.UP);
    engine.restart();
    assert.equal(engine.getState().moveCount, 0);
    assert.equal(engine.getState().moveHistory.length, 0);
  });

  it('TS-18: manages transitioning state', () => {
    assert.equal(engine.isTransitioningState(), false);
    engine.setTransitioning(true);
    assert.equal(engine.isTransitioningState(), true);
    engine.setTransitioning(false);
    assert.equal(engine.isTransitioningState(), false);
  });

  it('TS-17: emits events via on/off', () => {
    let moveCount = 0;
    const cb = () => { moveCount++; };
    engine.on('move', cb);
    engine.move(Direction.UP);
    assert.equal(moveCount, 1);
    engine.off('move', cb);
    engine.move(Direction.LEFT);
    assert.equal(moveCount, 1);
  });

  it('TS-16: has zero browser API imports in engine files', async () => {
    const fs = await import('node:fs');
    const path = await import('node:path');
    const engineDir = path.resolve(import.meta.dirname, '..', 'src', 'engine');
    const files = fs.readdirSync(engineDir).filter((f: string) => f.endsWith('.ts'));
    const browserAPIs = ['document\\.', 'window\\.', 'localStorage', 'HTMLElement', 'AudioContext', 'navigator\\.', 'requestAnimationFrame'];
    for (const file of files) {
      const content = fs.readFileSync(path.join(engineDir, file), 'utf-8');
      const codeLines = content.split('\n').filter((l: string) => !l.trim().startsWith('//') && !l.trim().startsWith('*'));
      const code = codeLines.join('\n');
      for (const api of browserAPIs) {
        const regex = new RegExp(api);
        assert.ok(!regex.test(code), `Engine file ${file} references browser API matching "${api}"`);
      }
    }
  });

  it('CI-03: does not allow moves when complete', () => {
    engine.loadLevel(1);
    engine.move(Direction.LEFT);
    engine.move(Direction.UP);
    engine.move(Direction.UP);
    engine.move(Direction.UP);
    engine.move(Direction.RIGHT);
    engine.move(Direction.DOWN);
    assert.equal(engine.isLevelComplete(), true);
    const result = engine.move(Direction.DOWN);
    assert.equal(result, false);
  });
});
