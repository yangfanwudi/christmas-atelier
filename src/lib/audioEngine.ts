/**
 * Hybrid real-recording + physical Web Audio SFX engine for Christmas Atelier 2026:
 * - Fireplace: real CC0 wood-hearth crackling seamless loop (/audio/fireplace.mp3)
 * - Background Music (BGM): warm solo piano Silent Night seamless loop (/audio/bgm-piano.mp3)
 * - Music Box / Holiday Melodies: 4 real continuous-looping MP3 tracks (never stop on their own)
 * - Physical Snow Globe Audio (inspired by StarKnightt/nyc-snow-globe):
 *   borosilicate glass grab tap, continuous liquid-snow swirl modulated by shake energy,
 *   tiny Minnaert bubble pops, soft walnut base settle, and non-overlapping tiny bell shimmer
 */
import type { MelodyId } from './ornaments';

const MELODY_TRACKS: Record<MelodyId, string> = {
  silent_night: '/audio/musicbox-antique.mp3',
  we_wish: '/audio/musicbox-waltz.mp3',
  jingle_bells: '/audio/musicbox-jingle.mp3',
  deck_halls: '/audio/musicbox-jazzy.mp3',
};

const BGM_SRC = '/audio/bgm-piano.mp3';
const FIREPLACE_SRC = '/audio/fireplace.mp3';
const JINGLE_SFX_SRC = '/audio/sfx-jingle.mp3';
const UNWRAP_SFX_SRC = '/audio/sfx-unwrap.mp3';

function fadeVolume(audio: HTMLAudioElement, target: number, durationMs = 450, onDone?: () => void) {
  const start = audio.volume;
  const startTime = performance.now();
  const step = (now: number) => {
    const p = Math.min(1, (now - startTime) / durationMs);
    audio.volume = Math.max(0, Math.min(1, start + (target - start) * p));
    if (p < 1) {
      requestAnimationFrame(step);
    } else {
      onDone?.();
    }
  };
  requestAnimationFrame(step);
}

class HolidayAudioEngine {
  private bgmAudio: HTMLAudioElement | null = null;
  private musicAudio: HTMLAudioElement | null = null;
  private fireplaceAudio: HTMLAudioElement | null = null;
  private jingleAudio: HTMLAudioElement | null = null;
  private lastJingleAt = 0;

  // Real-time Web Audio nodes for physical snow globe glass & liquid swirl
  private fxCtx: AudioContext | null = null;
  private swishGain: GainNode | null = null;
  private swishFilter: BiquadFilterNode | null = null;
  private lastBubbleTime = 0;

  private bgmOn = false;
  private musicOn = false;
  private fireplaceOn = false;
  private currentMelody: MelodyId = 'silent_night';
  private loadedMelodySrc = '';

  private listeners = new Set<() => void>();

  constructor() {
    if (typeof document !== 'undefined') {
      document.addEventListener('visibilitychange', () => {
        if (document.visibilityState !== 'visible') return;
        if (this.musicOn && this.musicAudio?.paused) {
          void this.musicAudio.play().catch(() => {});
        }
        if (this.bgmOn && this.bgmAudio?.paused) {
          void this.bgmAudio.play().catch(() => {});
        }
        if (this.fireplaceOn && this.fireplaceAudio?.paused) {
          void this.fireplaceAudio.play().catch(() => {});
        }
      });
    }
  }

  subscribe(fn: () => void): () => void {
    this.listeners.add(fn);
    return () => this.listeners.delete(fn);
  }

  private emit() {
    this.listeners.forEach((fn) => fn());
  }

  getState() {
    return {
      bgmOn: this.bgmOn,
      fireplaceOn: this.fireplaceOn,
      musicOn: this.musicOn,
      currentMelody: this.currentMelody,
    };
  }

  private ensureFxContext(): AudioContext | null {
    if (typeof window === 'undefined') return null;
    if (!this.fxCtx) {
      const AC =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (!AC) return null;
      this.fxCtx = new AC();
      this.setupLiquidSwirl(this.fxCtx);
    }
    if (this.fxCtx.state === 'suspended') {
      void this.fxCtx.resume().catch(() => {});
    }
    return this.fxCtx;
  }

  private setupLiquidSwirl(ctx: AudioContext) {
    // 2 seconds of smooth pink-brown noise filtered to mimic glycerin/water slosh inside glass
    const sr = ctx.sampleRate;
    const len = sr * 2;
    const buf = ctx.createBuffer(1, len, sr);
    const data = buf.getChannelData(0);
    let b0 = 0, b1 = 0, b2 = 0, b3 = 0, b4 = 0, b5 = 0, b6 = 0;
    for (let i = 0; i < len; i++) {
      const white = Math.random() * 2 - 1;
      b0 = 0.99886 * b0 + white * 0.0555179;
      b1 = 0.99332 * b1 + white * 0.0750759;
      b2 = 0.96900 * b2 + white * 0.153852;
      b3 = 0.86650 * b3 + white * 0.3104856;
      b4 = 0.55000 * b4 + white * 0.5329522;
      b5 = -0.7616 * b5 - white * 0.016898;
      data[i] = (b0 + b1 + b2 + b3 + b4 + b5 + b6 + white * 0.5362) * 0.04;
      b6 = white * 0.115926;
    }

    const src = ctx.createBufferSource();
    src.buffer = buf;
    src.loop = true;

    const filter = ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.value = 320;
    filter.Q.value = 2.0;

    const gain = ctx.createGain();
    gain.gain.value = 0;

    src.connect(filter);
    filter.connect(gain);
    gain.connect(ctx.destination);
    src.start();

    this.swishFilter = filter;
    this.swishGain = gain;
  }

  /** Delicate borosilicate glass tap when grabbing the snow globe */
  playGlassGrab() {
    const ctx = this.ensureFxContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    const partials = [
      { freq: 1180, amp: 0.055, decay: 0.24 },
      { freq: 2740, amp: 0.028, decay: 0.14 },
      { freq: 4410, amp: 0.012, decay: 0.08 },
    ];
    for (const p of partials) {
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(p.freq, now);
      g.gain.setValueAtTime(0.0001, now);
      g.gain.linearRampToValueAtTime(p.amp, now + 0.004);
      g.gain.exponentialRampToValueAtTime(0.0001, now + p.decay);
      osc.connect(g);
      g.connect(ctx.destination);
      osc.start(now);
      osc.stop(now + p.decay + 0.02);
    }
  }

  /** Soft walnut pedestal settle thud on pointer release */
  playBaseSettle(intensity = 0.55) {
    const ctx = this.ensureFxContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(120, now);
    osc.frequency.exponentialRampToValueAtTime(48, now + 0.11);
    const amp = Math.min(0.11, 0.065 * intensity);
    g.gain.setValueAtTime(0.0001, now);
    g.gain.linearRampToValueAtTime(amp, now + 0.006);
    g.gain.exponentialRampToValueAtTime(0.0001, now + 0.14);
    osc.connect(g);
    g.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.16);
  }

  /** Continuous viscous liquid snow swirl + tiny bubble pops driven by shake speed */
  updateGlobeSwirl(shakeSpeed: number, swirlEnergy: number) {
    if (!this.fxCtx || !this.swishGain || !this.swishFilter) return;
    const now = this.fxCtx.currentTime;
    const targetGain =
      shakeSpeed < 0.02 && swirlEnergy < 0.16
        ? 0
        : Math.min(0.18, shakeSpeed * 0.07 + Math.max(0, swirlEnergy - 0.15) * 0.045);
    const targetFreq = 260 + Math.min(880, shakeSpeed * 260 + swirlEnergy * 210);

    this.swishGain.gain.setTargetAtTime(targetGain, now, 0.05);
    this.swishFilter.frequency.setTargetAtTime(targetFreq, now, 0.05);

    if (swirlEnergy > 0.52 && now - this.lastBubbleTime > 0.22 + Math.random() * 0.28) {
      this.lastBubbleTime = now;
      const bOsc = this.fxCtx.createOscillator();
      const bGain = this.fxCtx.createGain();
      const f0 = 720 + Math.random() * 480;
      bOsc.type = 'sine';
      bOsc.frequency.setValueAtTime(f0, now);
      bOsc.frequency.exponentialRampToValueAtTime(f0 * 1.44, now + 0.05);
      bGain.gain.setValueAtTime(0.0001, now);
      bGain.gain.linearRampToValueAtTime(0.014 * Math.min(1.5, swirlEnergy), now + 0.006);
      bGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.055);
      bOsc.connect(bGain);
      bGain.connect(this.fxCtx.destination);
      bOsc.start(now);
      bOsc.stop(now + 0.065);
    }
  }

  private createLoopingAudio(src: string, isActive: () => boolean): HTMLAudioElement {
    const a = new Audio(src);
    a.loop = true;
    a.preload = 'auto';
    a.volume = 0;
    a.addEventListener('ended', () => {
      if (isActive()) {
        a.currentTime = 0;
        void a.play().catch(() => {});
      }
    });
    return a;
  }

  /** Toggle cozy warm solo-piano Christmas background music (auto-pauses Music Box to avoid clash) */
  setBgm(on: boolean) {
    if (typeof window === 'undefined') return;
    if (on === this.bgmOn) return;

    if (on) {
      if (this.musicOn) this.setMusicBox(false);
      if (!this.bgmAudio) {
        this.bgmAudio = this.createLoopingAudio(BGM_SRC, () => this.bgmOn);
      }
      this.bgmOn = true;
      this.bgmAudio.volume = 0.02;
      void this.bgmAudio
        .play()
        .then(() => {
          if (this.bgmAudio && this.bgmOn) fadeVolume(this.bgmAudio, 0.36, 650);
        })
        .catch(() => {
          this.bgmOn = false;
          this.emit();
        });
    } else {
      this.bgmOn = false;
      const a = this.bgmAudio;
      if (a) {
        fadeVolume(a, 0, 350, () => {
          if (!this.bgmOn) a.pause();
        });
      }
    }
    this.emit();
  }

  toggleBgm() {
    this.setBgm(!this.bgmOn);
  }

  /** Continuous real Music Box / Holiday melody player — loops nonstop until explicitly turned off */
  setMusicBox(on: boolean, melody?: MelodyId) {
    if (typeof window === 'undefined') return;
    const nextMelody = melody ?? this.currentMelody;
    const targetSrc = MELODY_TRACKS[nextMelody] || MELODY_TRACKS.silent_night;
    const melodyChanged = nextMelody !== this.currentMelody || targetSrc !== this.loadedMelodySrc;
    this.currentMelody = nextMelody;

    if (on) {
      if (this.bgmOn) this.setBgm(false);

      if (!this.musicAudio || melodyChanged) {
        if (this.musicAudio) {
          this.musicAudio.pause();
        }
        this.musicAudio = this.createLoopingAudio(targetSrc, () => this.musicOn);
        this.loadedMelodySrc = targetSrc;
      }

      this.musicOn = true;
      this.musicAudio.volume = 0.02;
      void this.musicAudio
        .play()
        .then(() => {
          if (this.musicAudio && this.musicOn) fadeVolume(this.musicAudio, 0.52, 500);
        })
        .catch(() => {
          this.musicOn = false;
          this.emit();
        });
    } else {
      this.musicOn = false;
      const a = this.musicAudio;
      if (a) {
        fadeVolume(a, 0, 350, () => {
          if (!this.musicOn) a.pause();
        });
      }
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

  /** Start playing the selected melody continuously */
  playSnippet(melody: MelodyId) {
    this.setMusicBox(true, melody);
  }

  /** Toggle real recorded crackling wood fireplace loop (layers warmly over BGM or Music Box) */
  setFireplace(on: boolean) {
    if (typeof window === 'undefined') return;
    if (on === this.fireplaceOn) return;

    if (on) {
      if (!this.fireplaceAudio) {
        this.fireplaceAudio = this.createLoopingAudio(FIREPLACE_SRC, () => this.fireplaceOn);
      }
      this.fireplaceAudio.volume = 0.02;
      this.fireplaceOn = true;
      void this.fireplaceAudio
        .play()
        .then(() => {
          if (this.fireplaceAudio && this.fireplaceOn) fadeVolume(this.fireplaceAudio, 0.62, 700);
        })
        .catch(() => {
          this.fireplaceOn = false;
          this.emit();
        });
    } else {
      this.fireplaceOn = false;
      const a = this.fireplaceAudio;
      if (a) {
        fadeVolume(a, 0, 420, () => {
          if (!this.fireplaceOn) a.pause();
        });
      }
    }
    this.emit();
  }

  toggleFireplace() {
    this.setFireplace(!this.fireplaceOn);
  }

  /** Crisp, non-overlapping tiny-bells shimmer for shaking snow globe */
  playShakeChime() {
    if (typeof window === 'undefined') return;
    const now = performance.now();
    if (now - this.lastJingleAt < 550) return;
    this.lastJingleAt = now;

    if (!this.jingleAudio) {
      this.jingleAudio = new Audio(JINGLE_SFX_SRC);
      this.jingleAudio.preload = 'auto';
    }
    this.jingleAudio.currentTime = 0;
    this.jingleAudio.volume = 0.28;
    void this.jingleAudio.play().catch(() => {});
  }

  /** Festive sparkle reveal tones when hanging an ornament or unwrapping a secret letter */
  playUnwrapChime() {
    if (typeof window === 'undefined') return;
    const sfx = new Audio(UNWRAP_SFX_SRC);
    sfx.volume = 0.42;
    void sfx.play().catch(() => {});
  }
}

export const audioEngine = new HolidayAudioEngine();
