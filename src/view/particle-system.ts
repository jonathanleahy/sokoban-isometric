export interface ParticleConfig {
  x: number;
  y: number;
  vx: number;
  vy: number;
  color: number;
  life: number;
  size: number;
}

export interface Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  color: number;
  life: number;
  maxLife: number;
  size: number;
  alpha: number;
  active: boolean;
}

export class ParticleSystem {
  private particles: Particle[] = [];
  private maxParticles: number;

  constructor(maxParticles: number = 200) {
    this.maxParticles = maxParticles;
  }

  spawn(config: ParticleConfig): void {
    const particle: Particle = {
      x: config.x,
      y: config.y,
      vx: config.vx,
      vy: config.vy,
      color: config.color,
      life: config.life,
      maxLife: config.life,
      size: config.size,
      alpha: 1.0,
      active: true,
    };

    if (this.particles.length < this.maxParticles) {
      this.particles.push(particle);
    } else {
      // Recycle oldest particle
      let oldestIdx = 0;
      let lowestLife = Infinity;
      for (let i = 0; i < this.particles.length; i++) {
        const remaining = this.particles[i].life;
        if (remaining < lowestLife) {
          lowestLife = remaining;
          oldestIdx = i;
        }
      }
      this.particles[oldestIdx] = particle;
    }
  }

  update(dt: number): void {
    for (let i = this.particles.length - 1; i >= 0; i--) {
      const p = this.particles[i];
      if (!p.active) continue;

      p.x += p.vx * (dt / 16);
      p.y += p.vy * (dt / 16);
      p.life -= dt;
      p.alpha = Math.max(0, p.life / p.maxLife);

      if (p.life <= 0) {
        p.active = false;
        this.particles.splice(i, 1);
      }
    }
  }

  getActiveCount(): number {
    return this.particles.length;
  }

  getParticles(): readonly Particle[] {
    return this.particles;
  }

  clear(): void {
    this.particles = [];
  }

  /** Spawn push dust particles */
  spawnPushDust(x: number, y: number, floorColor: number): void {
    const count = 3 + Math.floor(Math.random() * 3);
    for (let i = 0; i < count; i++) {
      this.spawn({
        x, y,
        vx: (Math.random() - 0.5) * 3,
        vy: -Math.random() * 2,
        color: floorColor,
        life: 300,
        size: 2 + Math.random() * 2,
      });
    }
  }

  /** Spawn target sparkle particles */
  spawnTargetSparkle(x: number, y: number): void {
    const count = 15 + Math.floor(Math.random() * 6);
    for (let i = 0; i < count; i++) {
      const angle = (i / count) * Math.PI * 2;
      this.spawn({
        x, y,
        vx: Math.cos(angle) * 2,
        vy: Math.sin(angle) * 2 - 3,
        color: 0xffd700,
        life: 600,
        size: 2 + Math.random() * 2,
      });
    }
  }

  /** Spawn confetti for level completion */
  spawnConfetti(positions: Array<{ x: number; y: number }>): void {
    const colors = [0xffd700, 0x50fa7b, 0xff6b6b, 0xffffff];
    for (const pos of positions) {
      for (let i = 0; i < 8; i++) {
        this.spawn({
          x: pos.x,
          y: pos.y,
          vx: (Math.random() - 0.5) * 6,
          vy: -Math.random() * 8 - 2,
          color: colors[Math.floor(Math.random() * colors.length)],
          life: 2000,
          size: 3 + Math.random() * 3,
        });
      }
    }
  }

  /** Spawn player move dust */
  spawnMoveDust(x: number, y: number): void {
    const count = 1 + Math.floor(Math.random() * 2);
    for (let i = 0; i < count; i++) {
      this.spawn({
        x, y,
        vx: (Math.random() - 0.5) * 2,
        vy: -Math.random() * 1.5,
        color: 0x888888,
        life: 200,
        size: 1.5 + Math.random(),
      });
    }
  }
}
