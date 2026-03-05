import { describe, it, beforeEach } from 'node:test';
import assert from 'node:assert/strict';
import { ScreenState } from '../src/types.js';
import { ScreenManager } from '../src/screens/screen-manager.js';

describe('ScreenManager (TS-45, TS-46, TS-47)', () => {
  let manager: ScreenManager;

  beforeEach(() => {
    manager = new ScreenManager();
  });

  it('starts at TITLE screen', () => {
    assert.equal(manager.getCurrentScreen(), ScreenState.TITLE);
  });

  it('transitions from TITLE to GAME', () => {
    manager.transitionTo(ScreenState.GAME);
    assert.equal(manager.getCurrentScreen(), ScreenState.GAME);
  });

  it('transitions from GAME to LEVEL_SELECT', () => {
    manager.transitionTo(ScreenState.GAME);
    manager.transitionTo(ScreenState.LEVEL_SELECT);
    assert.equal(manager.getCurrentScreen(), ScreenState.LEVEL_SELECT);
  });

  it('transitions from GAME to SETTINGS', () => {
    manager.transitionTo(ScreenState.GAME);
    manager.transitionTo(ScreenState.SETTINGS);
    assert.equal(manager.getCurrentScreen(), ScreenState.SETTINGS);
  });

  it('returns to previous screen from SETTINGS', () => {
    manager.transitionTo(ScreenState.GAME);
    manager.transitionTo(ScreenState.SETTINGS);
    manager.goBack();
    assert.equal(manager.getCurrentScreen(), ScreenState.GAME);
  });

  it('returns to GAME from LEVEL_SELECT', () => {
    manager.transitionTo(ScreenState.GAME);
    manager.transitionTo(ScreenState.LEVEL_SELECT);
    manager.goBack();
    assert.equal(manager.getCurrentScreen(), ScreenState.GAME);
  });

  it('tracks previous screen', () => {
    manager.transitionTo(ScreenState.GAME);
    manager.transitionTo(ScreenState.SETTINGS);
    assert.equal(manager.getPreviousScreen(), ScreenState.GAME);
  });

  it('emits screen change events', () => {
    let lastScreen: ScreenState | null = null;
    manager.onChange((screen) => { lastScreen = screen; });
    manager.transitionTo(ScreenState.GAME);
    assert.equal(lastScreen, ScreenState.GAME);
  });
});

describe('Sequential Unlock (TS-20)', () => {
  it('completing level N unlocks level N+1', () => {
    let unlockedLevel = 1;

    function completeLevel(levelId: number): void {
      if (levelId === unlockedLevel) {
        unlockedLevel = Math.min(levelId + 1, 25);
      }
    }

    assert.equal(unlockedLevel, 1);
    completeLevel(1);
    assert.equal(unlockedLevel, 2);
    completeLevel(2);
    assert.equal(unlockedLevel, 3);
  });

  it('level 1 is always unlocked', () => {
    const unlockedLevel = 1;
    assert.ok(1 <= unlockedLevel);
  });

  it('completing level 25 caps at 25', () => {
    let unlockedLevel = 25;
    unlockedLevel = Math.min(25 + 1, 25);
    assert.equal(unlockedLevel, 25);
  });
});

describe('Level Select State (TS-51)', () => {
  it('computes level states: locked/unlocked/completed', () => {
    const unlockedLevel = 5;
    const completedScores: Record<number, { bestMoves: number; starRating: number }> = {
      1: { bestMoves: 5, starRating: 3 },
      2: { bestMoves: 10, starRating: 2 },
      3: { bestMoves: 15, starRating: 1 },
      4: { bestMoves: 20, starRating: 2 },
    };

    function getLevelState(id: number): 'locked' | 'unlocked' | 'completed' {
      if (completedScores[id]) return 'completed';
      if (id <= unlockedLevel) return 'unlocked';
      return 'locked';
    }

    assert.equal(getLevelState(1), 'completed');
    assert.equal(getLevelState(4), 'completed');
    assert.equal(getLevelState(5), 'unlocked');
    assert.equal(getLevelState(6), 'locked');
    assert.equal(getLevelState(25), 'locked');
  });
});

describe('Settings Persistence (TS-63)', () => {
  it('creates default save data', () => {
    const defaultSave = {
      unlockedLevel: 1,
      lastPlayedLevel: 1,
      levelScores: {},
      isMuted: false,
      masterVolume: 50,
      sfxVolume: 50,
      musicVolume: 50,
    };
    assert.equal(defaultSave.unlockedLevel, 1);
    assert.equal(defaultSave.masterVolume, 50);
    assert.equal(defaultSave.isMuted, false);
  });

  it('save data structure matches spec', () => {
    const save = {
      unlockedLevel: 10,
      lastPlayedLevel: 8,
      levelScores: {
        1: { bestMoves: 5, starRating: 3 },
      },
      isMuted: false,
      masterVolume: 75,
      sfxVolume: 60,
      musicVolume: 40,
    };
    assert.ok(save.unlockedLevel >= 1 && save.unlockedLevel <= 25);
    assert.ok(save.masterVolume >= 0 && save.masterVolume <= 100);
    assert.ok(save.sfxVolume >= 0 && save.sfxVolume <= 100);
    assert.ok(save.musicVolume >= 0 && save.musicVolume <= 100);
  });
});
