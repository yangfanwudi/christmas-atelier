/**
 * Zero-dependency procedural Web Audio API soundscape engine:
 * - Warm crackling Christmas fireplace (brown noise rumble + stochastic ember pops)
 * - Crystalline metal-tine Music Box playing 4 public-domain holiday melodies
 * - Interactive sparkle chimes for globe shakes & ornament unwrapping
 */
import type { MelodyId } from './ornaments';

type NoteStep = [midi: number | null, beats: number];

const MELODIES: Record<MelodyId, { bpm: number; notes: NoteStep[] }> = {
  silent_night: {
    bpm: 96,
    notes: [
      [67, 1.5], [69, 0.5], [67, 1], [64, 3],
      [67, 1.5], [69, 0.5], [67, 1], [64, 3],
      [74, 2], [74, 1], [71, 3],
      [72, 2], [72, 1], [67, 3],
      [69, 2], [69, 1], [72, 1.5], [71, 0.5], [69, 1],
      [67, 1.5], [69, 0.5], [67, 1], [64, 3],
      [74, 2], [74, 1], [77, 1.5], [74, 0.5], [71, 1],
      [72, 3], [76, 3],
      [72, 1.5], [67, 0.5], [64, 1], [67, 1.5], [65, 0.5], [62, 1],
      [60, 4], [null, 2],
    ],
  },
  jingle_bells: {
    bpm: 138,
    notes: [
      [64, 1], [64, 1], [64, 2],
      [64, 1], [64, 1], [64, 2],
      [64, 1], [67, 1], [60, 1.5], [62, 0.5], [64, 4],
      [65, 1], [65, 1], [65, 1.5], [65, 0.5],
      [65, 1], [64, 1], [64, 1], [64, 0.5], [64, 0.5],
      [64, 1], [62, 1], [62, 1], [64, 1], [62, 2], [67, 2],
      [64, 1], [64, 1], [64, 2],
      [64, 1], [64, 1], [64, 2],
      [64, 1], [67, 1], [60, 1.5], [62, 0.5], [64, 4],
      [65, 1], [65, 1], [65, 1.5], [65, 0.5],
      [65, 1], [64, 1], [64, 1], [64, 0.5], [64, 0.5],
      [67, 1], [67, 1], [65, 1], [62, 1], [60, 4],
    ],
  },
  we_wish: {
    bpm: 126,
    notes: [
      [62, 1],
      [67, 1], [67, 0.5], [69, 0.5], [67, 0.5], [66, 0.5],
      [64, 1], [64, 1], [64, 1],
      [69, 1], [69, 0.5], [71, 0.5], [69, 0.5], [67, 0.5],
      [66, 1], [62, 1], [62, 1],
      [71, 1], [71, 0.5], [72, 0.5], [71, 0.5], [69, 0.5],
      [67, 1], [64, 1], [62, 0.5], [62, 0.5],
      [64, 1], [69, 1], [66, 1], [67, 2], [null, 1],
    ],
  },
  deck_halls: {
    bpm: 132,
    notes: [
      [72, 1.5], [71, 0.5], [69, 1], [67, 1],
      [65, 1], [67, 1], [69, 1], [65, 1],
      [67, 0.5], [69, 0.5], [70, 0.5], [67, 0.5], [69, 1.5], [67, 0.5],
      [65, 1], [64, 1], [65, 2],
      [72, 1.5], [71, 0.5], [69, 1], [67, 1],
      [65, 1], [67, 1], [69, 1], [65, 1],
      [67, 0.5], [69, 0.5], [70, 0.5], [67, 0.5], [69, 1.5], [67, 0.5],
      [65, 1], [64, 1], [65, 2],
    ],
  },
};

function midiToFreq(midi: number): number {
  return 440 * Math.pow(2, (midi - 69) / 12);
}

class HolidayAudioEngine {
  private ctx: AudioContext | null = null;
  private fireplaceGain: GainNode | null = null;
  private fireplaceNoise: AudioBufferSourceNode | null = null;
  private crackleTimer: number | null = null;
  private fireplaceOn = false;

  private musicTimer: number | null = null;
  private musicOn = false;
  private currentMelody: MelodyId = 'silent_night';
  private stepIdx = 0;

  private listeners = new Set<() => void>();

  subscribe(fn: () => void): () => void {
    this.listeners.add(fn);
    return () => this.listeners.delete(fn);
  }

  private emit() {
    this.listeners.forEach((fn) => fn());
  }

  getState() {
    return {
      fireplaceOn: this.fireplaceOn,
      musicOn: this.musicOn,
      currentMelody: this.currentMelody,
    };
  }

  ensureContext(): AudioContext | null {
    if (typeof window === 'undefined') return null;
    if (!this.ctx) {
      const AC = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (!AC) return null;
      this.ctx = new AC();
    }
    if (this.ctx.state === 'suspended') {
      void this.ctx.resume();
    }
    return this.ctx;
  }

  /** Play a single crystalline music-box tine note */
  playTineNote(midi: number, volume = 0.14, delaySec = 0) {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime + delaySec;
    const freq = midiToFreq(midi);

    const master = ctx.createGain();
    master.gain.setValueAtTime(0.0001, now);
    master.gain.exponentialRampToValueAtTime(volume, now + 0.012);
    master.gain.exponentialRampToValueAtTime(0.0001, now + 1.85);
    master.connect(ctx.destination);

    // Warm fundamental sine
    const osc1 = ctx.createOscillator();
    osc1.type = 'sine';
    osc1.frequency.setValueAtTime(freq, now);
    osc1.connect(master);

    // Metallic music-box bell partial (2.756x overtone, fast decay)
    const overtoneGain = ctx.createGain();
    overtoneGain.gain.setValueAtTime(0.0001, now);
    overtoneGain.gain.exponentialRampToValueAtTime(volume * 0.28, now + 0.006);
    overtoneGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.35);
    overtoneGain.connect(ctx.destination);

    const osc2 = ctx.createOscillator();
    osc2.type = 'triangle';
    osc2.frequency.setValueAtTime(freq * 2.0, now);
    osc2.connect(overtoneGain);

    osc1.start(now);
    osc2.start(now);
    osc1.stop(now + 1.9);
    osc2.stop(now + 0.4);
  }

  /** Sparkle chime when shaking snow globe or hanging an ornament */
  playShakeChime() {
    const notes = [72, 76, 79, 84, 88];
    const picked = notes.sort(() => Math.random() - 0.5).slice(0, 3);
    picked.forEach((n, i) => this.playTineNote(n, 0.085, i * 0.065));
  }

  /** Warm celebratory arpeggio when unwrapping a secret note */
  playUnwrapChime() {
    [64, 67, 71, 76, 79].forEach((n, i) => this.playTineNote(n, 0.11, i * 0.08));
  }

  /** Play a short preview snippet of a melody (e.g. when opening a letter) */
  playSnippet(melody: MelodyId) {
    const song = MELODIES[melody] || MELODIES.silent_night;
    const secPerBeat = 60 / song.bpm;
    let offset = 0;
    for (const [midi, beats] of song.notes.slice(0, 8)) {
      if (midi !== null) {
        this.playTineNote(midi + 12, 0.09, offset);
      }
      offset += beats * secPerBeat;
    }
  }

  setMusicBox(on: boolean, melody?: MelodyId) {
    if (melody) {
      this.currentMelody = melody;
      this.stepIdx = 0;
    }
    if (on === this.musicOn && !melody) return;

    if (this.musicTimer !== null) {
      window.clearTimeout(this.musicTimer);
      this.musicTimer = null;
    }

    this.musicOn = on;
    if (on) {
      this.ensureContext();
      this.scheduleNextNote();
    }
    this.emit();
  }

  toggleMusicBox(melody?: MelodyId) {
    if (melody && melody !== this.currentMelody && this.musicOn) {
      this.setMusicBox(true, melody);
      return;
    }
    this.setMusicBox(!this.musicOn, melody);
  }

  private scheduleNextNote() {
    if (!this.musicOn) return;
    const song = MELODIES[this.currentMelody] || MELODIES.silent_night;
    const [midi, beats] = song.notes[this.stepIdx % song.notes.length];
    this.stepIdx = (this.stepIdx + 1) % song.notes.length;

    if (midi !== null) {
      this.playTineNote(midi + 12, 0.11);
      // Soft octave-lower warmth on downbeats
      if (beats >= 2) {
        this.playTineNote(midi, 0.045);
      }
    }

    const ms = Math.max(120, (60 / song.bpm) * beats * 1000);
    this.musicTimer = window.setTimeout(() => this.scheduleNextNote(), ms);
  }

  setFireplace(on: boolean) {
    if (on === this.fireplaceOn) return;
    this.fireplaceOn = on;

    if (on) {
      const ctx = this.ensureContext();
      if (!ctx) {
        this.fireplaceOn = false;
        this.emit();
        return;
      }

      // 4-second looping warm brown noise buffer
      const bufferSize = ctx.sampleRate * 4;
      const buffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
      const data = buffer.getChannelData(0);
      let lastOut = 0;
      for (let i = 0; i < bufferSize; i++) {
        const white = Math.random() * 2 - 1;
        lastOut = (lastOut + 0.025 * white) / 1.025;
        data[i] = lastOut * 2.8;
      }

      const noise = ctx.createBufferSource();
      noise.buffer = buffer;
      noise.loop = true;

      const lowpass = ctx.createBiquadFilter();
      lowpass.type = 'lowpass';
      lowpass.frequency.value = 260;

      const gain = ctx.createGain();
      gain.gain.setValueAtTime(0.001, ctx.currentTime);
      gain.gain.linearRampToValueAtTime(0.24, ctx.currentTime + 0.8);

      noise.connect(lowpass);
      lowpass.connect(gain);
      gain.connect(ctx.destination);
      noise.start();

      this.fireplaceNoise = noise;
      this.fireplaceGain = gain;
      this.scheduleCrackle();
    } else {
      if (this.crackleTimer !== null) {
        window.clearTimeout(this.crackleTimer);
        this.crackleTimer = null;
      }
      if (this.fireplaceGain && this.ctx) {
        const g = this.fireplaceGain;
        const n = this.fireplaceNoise;
        g.gain.linearRampToValueAtTime(0.0001, this.ctx.currentTime + 0.35);
        window.setTimeout(() => {
          try {
            n?.stop();
            n?.disconnect();
            g.disconnect();
          } catch {
            // ignore
          }
        }, 420);
      }
      this.fireplaceNoise = null;
      this.fireplaceGain = null;
    }

    this.emit();
  }

  toggleFireplace() {
    this.setFireplace(!this.fireplaceOn);
  }

  private scheduleCrackle() {
    if (!this.fireplaceOn || !this.ctx) return;
    const ctx = this.ctx;
    const now = ctx.currentTime;

    // Short sharp wood-pop impulse filtered through bandpass
    const len = Math.floor(ctx.sampleRate * 0.028);
    const buf = ctx.createBuffer(1, len, ctx.sampleRate);
    const ch = buf.getChannelData(0);
    for (let i = 0; i < len; i++) {
      const env = Math.pow(1 - i / len, 3.2);
      ch[i] = (Math.random() * 2 - 1) * env;
    }

    const src = ctx.createBufferSource();
    src.buffer = buf;

    const filter = ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.value = 1400 + Math.random() * 2200;
    filter.Q.value = 1.6;

    const gain = ctx.createGain();
    gain.gain.value = 0.05 + Math.random() * 0.11;

    src.connect(filter);
    filter.connect(gain);
    gain.connect(ctx.destination);
    src.start(now);

    const nextMs = 140 + Math.random() * 950;
    this.crackleTimer = window.setTimeout(() => this.scheduleCrackle(), nextMs);
  }
}

export const audioEngine = new HolidayAudioEngine();
