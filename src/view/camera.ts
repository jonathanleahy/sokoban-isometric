import { getZoomToFit } from '../utils/iso-math.js';

export class Camera {
  viewportWidth: number;
  viewportHeight: number;
  private x: number = 0;
  private y: number = 0;
  private targetX: number = 0;
  private targetY: number = 0;
  private zoom: number = 1.0;
  private lerpSpeed: number = 0.1;

  constructor(viewportWidth: number, viewportHeight: number) {
    this.viewportWidth = viewportWidth;
    this.viewportHeight = viewportHeight;
  }

  setTarget(x: number, y: number): void {
    this.targetX = x;
    this.targetY = y;
  }

  update(dt: number): void {
    const factor = 1 - Math.pow(1 - this.lerpSpeed, dt / 16);
    this.x += (this.targetX - this.x) * factor;
    this.y += (this.targetY - this.y) * factor;
  }

  getPosition(): { x: number; y: number } {
    return { x: this.x, y: this.y };
  }

  setZoom(zoom: number): void {
    this.zoom = zoom;
  }

  getZoom(): number {
    return this.zoom;
  }

  zoomToFit(bounds: { minX: number; minY: number; maxX: number; maxY: number }, padding: number): void {
    this.zoom = getZoomToFit(bounds, this.viewportWidth, this.viewportHeight, padding);
    // Center on level midpoint
    this.targetX = (bounds.minX + bounds.maxX) / 2;
    this.targetY = (bounds.minY + bounds.maxY) / 2;
  }

  resize(width: number, height: number): void {
    this.viewportWidth = width;
    this.viewportHeight = height;
  }

  /** Get the transform to apply to the PixiJS container */
  getTransform(): { x: number; y: number; scale: number } {
    return {
      x: this.viewportWidth / 2 - this.x * this.zoom,
      y: this.viewportHeight / 2 - this.y * this.zoom,
      scale: this.zoom,
    };
  }
}
