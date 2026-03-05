import { describe, it, beforeEach } from 'node:test';
import assert from 'node:assert/strict';
import { AudioManagerState } from '../src/audio/audio-manager.js';

describe('AudioManagerState (TS-58, CI-02)', () => {
  let state: AudioManagerState;

  beforeEach(() => {
    state = new AudioManagerState();
  });

  it('has default volumes of 50', () => {
    assert.equal(state.masterVolume, 50);
    assert.equal(state.sfxVolume, 50);
    assert.equal(state.musicVolume, 50);
  });

  it('is not muted by default', () => {
    assert.equal(state.isMuted, false);
  });

  it('sets master volume', () => {
    state.setMasterVolume(75);
    assert.equal(state.masterVolume, 75);
  });

  it('sets SFX volume', () => {
    state.setSfxVolume(30);
    assert.equal(state.sfxVolume, 30);
  });

  it('sets music volume', () => {
    state.setMusicVolume(80);
    assert.equal(state.musicVolume, 80);
  });

  it('clamps volume to 0-100', () => {
    state.setMasterVolume(-10);
    assert.equal(state.masterVolume, 0);
    state.setMasterVolume(150);
    assert.equal(state.masterVolume, 100);
  });

  it('toggles mute', () => {
    assert.equal(state.toggleMute(), true);
    assert.equal(state.isMuted, true);
    assert.equal(state.toggleMute(), false);
    assert.equal(state.isMuted, false);
  });

  it('computes effective SFX volume', () => {
    state.setMasterVolume(50);
    state.setSfxVolume(50);
    // effective = (master/100) * (sfx/100) = 0.25
    assert.ok(Math.abs(state.getEffectiveSfxVolume() - 0.25) < 0.001);
  });

  it('computes effective music volume', () => {
    state.setMasterVolume(100);
    state.setMusicVolume(50);
    assert.ok(Math.abs(state.getEffectiveMusicVolume() - 0.5) < 0.001);
  });

  it('effective volume is 0 when muted', () => {
    state.setMasterVolume(100);
    state.setSfxVolume(100);
    state.toggleMute();
    assert.equal(state.getEffectiveSfxVolume(), 0);
    assert.equal(state.getEffectiveMusicVolume(), 0);
  });

  it('serializes to save data', () => {
    state.setMasterVolume(80);
    state.setSfxVolume(60);
    state.setMusicVolume(40);
    state.toggleMute();
    const data = state.toSaveData();
    assert.equal(data.masterVolume, 80);
    assert.equal(data.sfxVolume, 60);
    assert.equal(data.musicVolume, 40);
    assert.equal(data.isMuted, true);
  });

  it('restores from save data', () => {
    state.fromSaveData({ masterVolume: 90, sfxVolume: 70, musicVolume: 20, isMuted: true });
    assert.equal(state.masterVolume, 90);
    assert.equal(state.sfxVolume, 70);
    assert.equal(state.musicVolume, 20);
    assert.equal(state.isMuted, true);
  });
});
