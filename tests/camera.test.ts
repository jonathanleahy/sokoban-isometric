import { describe, it, beforeEach } from 'node:test';
import assert from 'node:assert/strict';
import { Camera } from '../src/view/camera.js';

describe('Camera (TS-52, TS-53, EC-09)', () => {
  let camera: Camera;

  beforeEach(() => {
    camera = new Camera(800, 600);
  });

  it('initializes with viewport dimensions', () => {
    assert.equal(camera.viewportWidth, 800);
    assert.equal(camera.viewportHeight, 600);
  });

  it('centers on a position', () => {
    camera.setTarget(100, 50);
    camera.update(1000); // instant snap with large dt
    const pos = camera.getPosition();
    assert.ok(Math.abs(pos.x - 100) < 1);
    assert.ok(Math.abs(pos.y - 50) < 1);
  });

  it('lerps toward target over time', () => {
    camera.setTarget(200, 100);
    camera.update(16); // one frame
    const pos = camera.getPosition();
    // Should have moved toward target but not reached it
    assert.ok(pos.x > 0);
    assert.ok(pos.x < 200);
  });

  it('applies zoom factor', () => {
    camera.setZoom(2.0);
    assert.equal(camera.getZoom(), 2.0);
  });

  it('computes zoom-to-fit for level bounds', () => {
    const bounds = { minX: -200, minY: -100, maxX: 200, maxY: 100 };
    camera.zoomToFit(bounds, 0.15);
    const zoom = camera.getZoom();
    // Available: 800*0.7=560 w, 600*0.7=420 h
    // Level: 400 w, 200 h
    // scaleX=1.4, scaleY=2.1, min=1.4
    assert.ok(Math.abs(zoom - 1.4) < 0.01);
  });

  it('handles viewport resize', () => {
    camera.resize(1920, 1080);
    assert.equal(camera.viewportWidth, 1920);
    assert.equal(camera.viewportHeight, 1080);
  });

  it('smooth transition on level change', () => {
    camera.setTarget(0, 0);
    camera.update(10000); // snap to (0,0)
    camera.setTarget(500, 300);
    camera.update(16);
    const pos = camera.getPosition();
    // Should be moving toward target
    assert.ok(pos.x > 0 && pos.x < 500);
  });
});
