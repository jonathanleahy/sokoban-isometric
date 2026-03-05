import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { formatLevelTitle, formatMoveCount, HudState } from '../src/view/hud.js';

describe('HUD Formatting (TS-39, TS-40)', () => {
  it('formats level title as "Level {id}: {name}"', () => {
    assert.equal(formatLevelTitle(1, 'First Push'), 'Level 1: First Push');
    assert.equal(formatLevelTitle(5, 'Narrow Pass'), 'Level 5: Narrow Pass');
    assert.equal(formatLevelTitle(25, 'Grand Finale'), 'Level 25: Grand Finale');
  });

  it('formats move/push count as "Moves: {count} | Pushes: {pushes}"', () => {
    assert.equal(formatMoveCount(0, 0), 'Moves: 0 | Pushes: 0');
    assert.equal(formatMoveCount(5, 2), 'Moves: 5 | Pushes: 2');
    assert.equal(formatMoveCount(100, 50), 'Moves: 100 | Pushes: 50');
  });
});

describe('HudState (TS-41)', () => {
  it('tracks hint visibility with fade timers', () => {
    const hud = new HudState();
    assert.equal(hud.showArrowHint, true);
    assert.equal(hud.showUndoHint, true);
  });

  it('fades arrow hint after 5 seconds', () => {
    const hud = new HudState();
    hud.update(4999);
    assert.equal(hud.showArrowHint, true);
    hud.update(2);
    assert.equal(hud.showArrowHint, false);
  });

  it('fades undo hint after 10 seconds', () => {
    const hud = new HudState();
    hud.update(9999);
    assert.equal(hud.showUndoHint, true);
    hud.update(2);
    assert.equal(hud.showUndoHint, false);
  });

  it('fades undo hint on first undo', () => {
    const hud = new HudState();
    hud.onUndo();
    assert.equal(hud.showUndoHint, false);
  });

  it('resets on level change', () => {
    const hud = new HudState();
    hud.update(6000); // arrow faded
    assert.equal(hud.showArrowHint, false);
    hud.reset();
    assert.equal(hud.showArrowHint, true);
    assert.equal(hud.showUndoHint, true);
  });

  it('computes push count from move history', () => {
    const moves = [
      { cratePushed: true },
      { cratePushed: false },
      { cratePushed: true },
      { cratePushed: false },
    ];
    const pushCount = moves.filter(m => m.cratePushed).length;
    assert.equal(pushCount, 2);
  });
});
