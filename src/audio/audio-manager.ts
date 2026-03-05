import { playSfx } from './synth-sfx.js';
import type { SfxType } from '../types.js';

/** Testable state management for audio (no browser APIs) */
export class AudioManagerState {
  masterVolume: number = 50;
  sfxVolume: number = 50;
  musicVolume: number = 50;
  isMuted: boolean = false;

  setMasterVolume(value: number): void {
    this.masterVolume = Math.max(0, Math.min(100, value));
  }

  setSfxVolume(value: number): void {
    this.sfxVolume = Math.max(0, Math.min(100, value));
  }

  setMusicVolume(value: number): void {
    this.musicVolume = Math.max(0, Math.min(100, value));
  }

  toggleMute(): boolean {
    this.isMuted = !this.isMuted;
    return this.isMuted;
  }

  getEffectiveSfxVolume(): number {
    if (this.isMuted) return 0;
    return (this.masterVolume / 100) * (this.sfxVolume / 100);
  }

  getEffectiveMusicVolume(): number {
    if (this.isMuted) return 0;
    return (this.masterVolume / 100) * (this.musicVolume / 100);
  }

  toSaveData(): { masterVolume: number; sfxVolume: number; musicVolume: number; isMuted: boolean } {
    return {
      masterVolume: this.masterVolume,
      sfxVolume: this.sfxVolume,
      musicVolume: this.musicVolume,
      isMuted: this.isMuted,
    };
  }

  fromSaveData(data: { masterVolume: number; sfxVolume: number; musicVolume: number; isMuted: boolean }): void {
    this.masterVolume = data.masterVolume;
    this.sfxVolume = data.sfxVolume;
    this.musicVolume = data.musicVolume;
    this.isMuted = data.isMuted;
  }
}

/** Full audio manager with Web Audio API (browser-only) */
export class AudioManager {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private sfxGain: GainNode | null = null;
  private musicGain: GainNode | null = null;
  private ambientOsc1: OscillatorNode | null = null;
  private ambientOsc2: OscillatorNode | null = null;
  private ambientLfo: OscillatorNode | null = null;
  state: AudioManagerState;
  private initialized: boolean = false;

  constructor() {
    this.state = new AudioManagerState();
  }

  async init(): Promise<void> {
    if (this.initialized) return;
    try {
      this.ctx = new AudioContext();
      this.masterGain = this.ctx.createGain();
      this.masterGain.connect(this.ctx.destination);

      this.sfxGain = this.ctx.createGain();
      this.sfxGain.connect(this.masterGain);

      this.musicGain = this.ctx.createGain();
      this.musicGain.connect(this.masterGain);

      this.updateVolumes();
      this.initialized = true;
    } catch {
      // Web Audio API not available
    }
  }

  playSfx(type: SfxType): void {
    if (!this.ctx || !this.sfxGain) return;
    playSfx(this.ctx, type, this.sfxGain);
  }

  startAmbient(): void {
    if (!this.ctx || !this.musicGain) return;

    const now = this.ctx.currentTime;

    // Oscillator 1: warm pad
    this.ambientOsc1 = this.ctx.createOscillator();
    this.ambientOsc1.type = 'sine';
    this.ambientOsc1.frequency.setValueAtTime(110, now);

    // Oscillator 2: detuned
    this.ambientOsc2 = this.ctx.createOscillator();
    this.ambientOsc2.type = 'sine';
    this.ambientOsc2.frequency.setValueAtTime(110.5, now);

    // LFO for volume modulation
    this.ambientLfo = this.ctx.createOscillator();
    this.ambientLfo.type = 'sine';
    this.ambientLfo.frequency.setValueAtTime(0.2, now);

    const lfoGain = this.ctx.createGain();
    lfoGain.gain.setValueAtTime(0.02, now);

    const ambientGain = this.ctx.createGain();
    ambientGain.gain.setValueAtTime(0, now);
    ambientGain.gain.linearRampToValueAtTime(0.15, now + 2); // 2s fade in

    this.ambientLfo.connect(lfoGain);
    lfoGain.connect(ambientGain.gain);

    this.ambientOsc1.connect(ambientGain);
    this.ambientOsc2.connect(ambientGain);
    ambientGain.connect(this.musicGain);

    this.ambientOsc1.start(now);
    this.ambientOsc2.start(now);
    this.ambientLfo.start(now);
  }

  stopAmbient(): void {
    try {
      this.ambientOsc1?.stop();
      this.ambientOsc2?.stop();
      this.ambientLfo?.stop();
    } catch {
      // Already stopped
    }
    this.ambientOsc1 = null;
    this.ambientOsc2 = null;
    this.ambientLfo = null;
  }

  setMasterVolume(value: number): void {
    this.state.setMasterVolume(value);
    this.updateVolumes();
  }

  setSfxVolume(value: number): void {
    this.state.setSfxVolume(value);
    this.updateVolumes();
  }

  setMusicVolume(value: number): void {
    this.state.setMusicVolume(value);
    this.updateVolumes();
  }

  toggleMute(): boolean {
    const muted = this.state.toggleMute();
    this.updateVolumes();
    return muted;
  }

  isMuted(): boolean {
    return this.state.isMuted;
  }

  private updateVolumes(): void {
    if (!this.masterGain) return;
    const now = this.ctx!.currentTime;
    const effective = this.state.isMuted ? 0 : this.state.masterVolume / 100;
    this.masterGain.gain.setValueAtTime(effective, now);
    if (this.sfxGain) {
      this.sfxGain.gain.setValueAtTime(this.state.sfxVolume / 100, now);
    }
    if (this.musicGain) {
      this.musicGain.gain.setValueAtTime(this.state.musicVolume / 100, now);
    }
  }

  dispose(): void {
    this.stopAmbient();
    if (this.ctx && this.ctx.state !== 'closed') {
      this.ctx.close();
    }
  }
}
