import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { SFX_CONFIGS } from '../src/audio/synth-sfx.js';

describe('No Audio Files in Project (TS-38)', () => {
  it('has zero audio files (.mp3, .wav, .ogg, .aac)', async () => {
    const fs = await import('node:fs');
    const path = await import('node:path');
    const projectRoot = path.resolve(import.meta.dirname, '..');
    const audioExts = ['.mp3', '.wav', '.ogg', '.aac', '.flac', '.m4a'];

    function scanDir(dir: string): string[] {
      const found: string[] = [];
      let entries: string[];
      try { entries = fs.readdirSync(dir); } catch { return found; }
      for (const entry of entries) {
        if (entry === 'node_modules' || entry === 'dist' || entry === '.git') continue;
        const full = path.join(dir, entry);
        const stat = fs.statSync(full);
        if (stat.isDirectory()) {
          found.push(...scanDir(full));
        } else if (audioExts.some(ext => entry.toLowerCase().endsWith(ext))) {
          found.push(full);
        }
      }
      return found;
    }

    const audioFiles = scanDir(projectRoot);
    assert.equal(audioFiles.length, 0, `Found audio files: ${audioFiles.join(', ')}`);
  });
});

describe('SFX Configuration (TS-37)', () => {
  it('has config for all SFX types', () => {
    const types = ['move', 'push', 'targetPlace', 'levelComplete', 'undo', 'menuClick', 'error'];
    for (const type of types) {
      assert.ok(SFX_CONFIGS[type], `Missing config for ${type}`);
    }
  });

  it('move SFX: white noise 50ms, low-pass 800Hz, volume 0.3', () => {
    const cfg = SFX_CONFIGS.move;
    assert.equal(cfg.type, 'noise');
    assert.equal(cfg.duration, 50);
    assert.equal(cfg.filterFreq, 800);
    assert.equal(cfg.volume, 0.3);
  });

  it('push SFX: noise 80ms, low-pass 400Hz, volume 0.4', () => {
    const cfg = SFX_CONFIGS.push;
    assert.equal(cfg.type, 'noise');
    assert.equal(cfg.duration, 80);
    assert.equal(cfg.filterFreq, 400);
    assert.equal(cfg.volume, 0.4);
  });

  it('targetPlace SFX: sine sweep 880->1760Hz 100ms, volume 0.5', () => {
    const cfg = SFX_CONFIGS.targetPlace;
    assert.equal(cfg.type, 'sine');
    assert.equal(cfg.frequency, 880);
    assert.equal(cfg.frequencyEnd, 1760);
    assert.equal(cfg.duration, 100);
    assert.equal(cfg.volume, 0.5);
  });

  it('levelComplete SFX: arpeggio with correct frequencies', () => {
    const cfg = SFX_CONFIGS.levelComplete;
    assert.equal(cfg.type, 'arpeggio');
    assert.deepEqual(cfg.frequencies, [523, 659, 784, 1047]);
    assert.equal(cfg.noteDuration, 100);
    assert.equal(cfg.volume, 0.6);
  });

  it('undo SFX: descending noise 200ms, volume 0.3', () => {
    const cfg = SFX_CONFIGS.undo;
    assert.equal(cfg.type, 'noise');
    assert.equal(cfg.duration, 200);
    assert.equal(cfg.volume, 0.3);
  });

  it('menuClick SFX: square wave 1000Hz 5ms, volume 0.2', () => {
    const cfg = SFX_CONFIGS.menuClick;
    assert.equal(cfg.type, 'square');
    assert.equal(cfg.frequency, 1000);
    assert.equal(cfg.duration, 5);
    assert.equal(cfg.volume, 0.2);
  });

  it('error SFX: square wave 150Hz 100ms, volume 0.2', () => {
    const cfg = SFX_CONFIGS.error;
    assert.equal(cfg.type, 'square');
    assert.equal(cfg.frequency, 150);
    assert.equal(cfg.duration, 100);
    assert.equal(cfg.volume, 0.2);
  });
});
