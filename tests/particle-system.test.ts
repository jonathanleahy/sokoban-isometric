import { describe, it, beforeEach } from 'node:test';
import assert from 'node:assert/strict';
import { ParticleSystem } from '../src/view/particle-system.js';

describe('ParticleSystem (TS-28, TS-29, TS-30, TS-31)', () => {
  let system: ParticleSystem;

  beforeEach(() => {
    system = new ParticleSystem(200);
  });

  it('starts with zero active particles', () => {
    assert.equal(system.getActiveCount(), 0);
  });

  it('spawns particles', () => {
    system.spawn({
      x: 100, y: 100,
      vx: 1, vy: -2,
      color: 0xffd700,
      life: 300,
      size: 3,
    });
    assert.equal(system.getActiveCount(), 1);
  });

  it('spawns multiple particles', () => {
    for (let i = 0; i < 10; i++) {
      system.spawn({ x: 0, y: 0, vx: 0, vy: 0, color: 0xffffff, life: 1000, size: 2 });
    }
    assert.equal(system.getActiveCount(), 10);
  });

  it('updates particle positions', () => {
    system.spawn({ x: 0, y: 0, vx: 10, vy: 5, color: 0xffffff, life: 1000, size: 2 });
    system.update(16); // ~1 frame at 60fps
    const particles = system.getParticles();
    assert.ok(particles[0].x > 0);
    assert.ok(particles[0].y > 0);
  });

  it('removes expired particles', () => {
    system.spawn({ x: 0, y: 0, vx: 0, vy: 0, color: 0xffffff, life: 100, size: 2 });
    assert.equal(system.getActiveCount(), 1);
    system.update(101); // past lifetime
    assert.equal(system.getActiveCount(), 0);
  });

  it('TS-31: enforces max particle limit (200)', () => {
    for (let i = 0; i < 250; i++) {
      system.spawn({ x: 0, y: 0, vx: 0, vy: 0, color: 0xffffff, life: 10000, size: 2 });
    }
    assert.equal(system.getActiveCount(), 200);
  });

  it('recycles oldest particles when pool full', () => {
    // Fill pool
    for (let i = 0; i < 200; i++) {
      system.spawn({ x: i, y: 0, vx: 0, vy: 0, color: 0xffffff, life: 10000, size: 2 });
    }
    // Spawn one more — should recycle oldest
    system.spawn({ x: 999, y: 999, vx: 0, vy: 0, color: 0xff0000, life: 10000, size: 2 });
    assert.equal(system.getActiveCount(), 200);
    // The newest particle should exist
    const particles = system.getParticles();
    const hasNew = particles.some(p => p.x === 999);
    assert.ok(hasNew);
  });

  it('clears all particles', () => {
    for (let i = 0; i < 50; i++) {
      system.spawn({ x: 0, y: 0, vx: 0, vy: 0, color: 0xffffff, life: 10000, size: 2 });
    }
    system.clear();
    assert.equal(system.getActiveCount(), 0);
  });

  it('particle opacity decreases over lifetime', () => {
    system.spawn({ x: 0, y: 0, vx: 0, vy: 0, color: 0xffffff, life: 1000, size: 2 });
    system.update(500); // half life
    const p = system.getParticles()[0];
    assert.ok(p.alpha < 1.0);
    assert.ok(p.alpha > 0);
  });
});
