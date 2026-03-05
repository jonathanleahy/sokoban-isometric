export interface SfxConfig {
  type: 'noise' | 'sine' | 'square' | 'arpeggio';
  duration: number;
  volume: number;
  frequency?: number;
  frequencyEnd?: number;
  filterFreq?: number;
  frequencies?: number[];
  noteDuration?: number;
  descending?: boolean;
}

export const SFX_CONFIGS: Record<string, SfxConfig> = {
  move: {
    type: 'noise',
    duration: 50,
    volume: 0.3,
    filterFreq: 800,
  },
  push: {
    type: 'noise',
    duration: 80,
    volume: 0.4,
    filterFreq: 400,
    descending: true,
  },
  targetPlace: {
    type: 'sine',
    duration: 100,
    volume: 0.5,
    frequency: 880,
    frequencyEnd: 1760,
  },
  levelComplete: {
    type: 'arpeggio',
    duration: 500,
    volume: 0.6,
    frequencies: [523, 659, 784, 1047],
    noteDuration: 100,
  },
  undo: {
    type: 'noise',
    duration: 200,
    volume: 0.3,
    filterFreq: 800,
    descending: true,
  },
  menuClick: {
    type: 'square',
    duration: 5,
    volume: 0.2,
    frequency: 1000,
  },
  error: {
    type: 'square',
    duration: 100,
    volume: 0.2,
    frequency: 150,
  },
};

/** Play a synthesized SFX using Web Audio API */
export function playSfx(ctx: AudioContext, type: string, masterGain: GainNode): void {
  const config = SFX_CONFIGS[type];
  if (!config || !ctx) return;

  const now = ctx.currentTime;
  const gain = ctx.createGain();
  gain.connect(masterGain);
  gain.gain.setValueAtTime(config.volume, now);
  gain.gain.linearRampToValueAtTime(0, now + config.duration / 1000);

  switch (config.type) {
    case 'noise': {
      const bufferSize = ctx.sampleRate * (config.duration / 1000);
      const buffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
      const data = buffer.getChannelData(0);
      for (let i = 0; i < bufferSize; i++) {
        data[i] = Math.random() * 2 - 1;
      }
      const source = ctx.createBufferSource();
      source.buffer = buffer;
      if (config.filterFreq) {
        const filter = ctx.createBiquadFilter();
        filter.type = 'lowpass';
        filter.frequency.setValueAtTime(config.filterFreq, now);
        if (config.descending) {
          filter.frequency.linearRampToValueAtTime(config.filterFreq / 4, now + config.duration / 1000);
        }
        source.connect(filter);
        filter.connect(gain);
      } else {
        source.connect(gain);
      }
      source.start(now);
      source.stop(now + config.duration / 1000);
      break;
    }
    case 'sine': {
      const osc = ctx.createOscillator();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(config.frequency!, now);
      if (config.frequencyEnd) {
        osc.frequency.linearRampToValueAtTime(config.frequencyEnd, now + config.duration / 1000);
      }
      osc.connect(gain);
      osc.start(now);
      osc.stop(now + config.duration / 1000);
      break;
    }
    case 'square': {
      const osc = ctx.createOscillator();
      osc.type = 'square';
      osc.frequency.setValueAtTime(config.frequency!, now);
      osc.connect(gain);
      osc.start(now);
      osc.stop(now + config.duration / 1000);
      break;
    }
    case 'arpeggio': {
      const freqs = config.frequencies!;
      const noteDur = config.noteDuration! / 1000;
      for (let i = 0; i < freqs.length; i++) {
        const osc = ctx.createOscillator();
        const noteGain = ctx.createGain();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(freqs[i], now + i * noteDur);
        noteGain.gain.setValueAtTime(config.volume, now + i * noteDur);
        noteGain.gain.linearRampToValueAtTime(0, now + (i + 1) * noteDur);
        osc.connect(noteGain);
        noteGain.connect(masterGain);
        osc.start(now + i * noteDur);
        osc.stop(now + (i + 1) * noteDur);
      }
      break;
    }
  }
}
