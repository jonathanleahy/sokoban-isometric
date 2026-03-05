import { describe, it, beforeEach } from 'node:test';
import assert from 'node:assert/strict';
import { AnimationManager } from '../src/view/animations.js';

describe('AnimationManager (TS-12, TS-13, TS-14, TS-15)', () => {
  let manager: AnimationManager;

  beforeEach(() => {
    manager = new AnimationManager();
  });

  it('starts with no active animations', () => {
    assert.equal(manager.isAnimating(), false);
  });

  it('starts a player move animation', () => {
    manager.startMove({
      fromRow: 0, fromCol: 0,
      toRow: 1, toCol: 0,
      duration: 150,
      type: 'player',
    });
    assert.equal(manager.isAnimating(), true);
  });

  it('reports progress during animation', () => {
    manager.startMove({
      fromRow: 0, fromCol: 0,
      toRow: 0, toCol: 1,
      duration: 150,
      type: 'player',
    });
    manager.update(75); // halfway
    const state = manager.getState();
    // easeOut(0.5) = 0.75, so expect between 0.5 and 0.9
    assert.ok(state.progress > 0.5 && state.progress < 0.9);
  });

  it('completes animation after duration', () => {
    let completed = false;
    manager.onComplete(() => { completed = true; });
    manager.startMove({
      fromRow: 0, fromCol: 0,
      toRow: 0, toCol: 1,
      duration: 150,
      type: 'player',
    });
    manager.update(200);
    assert.equal(manager.isAnimating(), false);
    assert.equal(completed, true);
  });

  it('crate animation is slower than player (200ms vs 150ms)', () => {
    manager.startMove({
      fromRow: 0, fromCol: 0,
      toRow: 0, toCol: 1,
      duration: 200,
      type: 'crate',
    });
    manager.update(160); // still animating at 160ms
    assert.equal(manager.isAnimating(), true);
    manager.update(50); // total 210ms
    assert.equal(manager.isAnimating(), false);
  });

  it('supports parallel player+crate animation during push', () => {
    manager.startMove({
      fromRow: 0, fromCol: 0,
      toRow: 1, toCol: 0,
      duration: 150,
      type: 'player',
    });
    manager.startMove({
      fromRow: 1, fromCol: 0,
      toRow: 2, toCol: 0,
      duration: 200,
      type: 'crate',
    });
    assert.equal(manager.isAnimating(), true);
    // Player done at 150ms but crate still going
    manager.update(160);
    assert.equal(manager.isAnimating(), true);
    assert.ok(manager.getCrateState()?.active);
  });

  it('fires complete only after both player and crate finish', () => {
    let completed = false;
    manager.onComplete(() => { completed = true; });
    manager.startMove({
      fromRow: 0, fromCol: 0,
      toRow: 1, toCol: 0,
      duration: 150,
      type: 'player',
    });
    manager.startMove({
      fromRow: 1, fromCol: 0,
      toRow: 2, toCol: 0,
      duration: 200,
      type: 'crate',
    });
    manager.update(160); // player done, crate still going
    assert.equal(completed, false);
    manager.update(50); // crate done at 210ms total
    assert.equal(completed, true);
  });

  it('getCrateState returns interpolated crate position', () => {
    manager.startMove({
      fromRow: 0, fromCol: 0,
      toRow: 0, toCol: 4,
      duration: 200,
      type: 'crate',
    });
    manager.update(100); // midway
    const crateState = manager.getCrateState();
    assert.ok(crateState);
    assert.ok(crateState.currentCol > 0 && crateState.currentCol < 4);
  });

  it('getCrateState returns null when no crate animation', () => {
    assert.equal(manager.getCrateState(), null);
  });

  it('returns interpolated position during animation', () => {
    manager.startMove({
      fromRow: 0, fromCol: 0,
      toRow: 0, toCol: 4,
      duration: 100,
      type: 'player',
    });
    manager.update(50); // midway
    const state = manager.getState();
    assert.ok(state.currentCol > 0 && state.currentCol < 4);
  });

  it('snaps to final position on complete', () => {
    manager.startMove({
      fromRow: 0, fromCol: 0,
      toRow: 3, toCol: 5,
      duration: 150,
      type: 'player',
    });
    manager.update(200);
    const state = manager.getState();
    assert.equal(state.currentRow, 3);
    assert.equal(state.currentCol, 5);
  });

  it('supports queuing one move', () => {
    manager.startMove({
      fromRow: 0, fromCol: 0,
      toRow: 1, toCol: 0,
      duration: 150,
      type: 'player',
    });
    const queued = manager.queueMove({
      fromRow: 1, fromCol: 0,
      toRow: 2, toCol: 0,
      duration: 150,
      type: 'player',
    });
    assert.equal(queued, true);
  });

  it('rejects second queued move', () => {
    manager.startMove({
      fromRow: 0, fromCol: 0,
      toRow: 1, toCol: 0,
      duration: 150,
      type: 'player',
    });
    manager.queueMove({
      fromRow: 1, fromCol: 0,
      toRow: 2, toCol: 0,
      duration: 150,
      type: 'player',
    });
    const second = manager.queueMove({
      fromRow: 2, fromCol: 0,
      toRow: 3, toCol: 0,
      duration: 150,
      type: 'player',
    });
    assert.equal(second, false);
  });

  it('processes queued move after current completes', () => {
    let completeCount = 0;
    manager.onComplete(() => { completeCount++; });
    manager.startMove({
      fromRow: 0, fromCol: 0,
      toRow: 1, toCol: 0,
      duration: 100,
      type: 'player',
    });
    manager.queueMove({
      fromRow: 1, fromCol: 0,
      toRow: 2, toCol: 0,
      duration: 100,
      type: 'player',
    });
    manager.update(120); // complete first
    assert.equal(manager.isAnimating(), true); // queued started
    manager.update(120); // complete queued
    assert.equal(completeCount, 2);
  });
});

describe('Level Transition Animation (TS-55)', () => {
  it('calculates stagger delay per tile based on sort order', () => {
    const manager = new AnimationManager();
    const delay = manager.getStaggerDelay(0, 0, 30);
    assert.equal(delay, 0);
    const delay2 = manager.getStaggerDelay(1, 1, 30);
    // sortOrder = (1+1)*1000+1 = 2001, normalized delay
    assert.ok(delay2 > 0);
  });
});
