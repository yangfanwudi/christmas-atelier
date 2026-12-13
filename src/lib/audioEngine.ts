/**
 * Real studio-recorded audio engine for Christmas Atelier 2026:
 * - Fireplace: real CC0 wood-hearth crackling seamless loop (/audio/fireplace.mp3)
 * - Background Music (BGM): warm solo piano Silent Night seamless loop (/audio/bgm-piano.mp3)
 * - Music Box / Holiday Melodies: 4 real continuous-looping MP3 tracks that NEVER stop on their own
 * - Interactive Chime SFX: real shimmering bar chimes (/audio/sfx-chime.mp3)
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
const CHIME_SRC = '/audio/sfx-chime.mp3';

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

  private bgmOn = false;
  private musicOn = false;
  private fireplaceOn = false;
  private currentMelody: MelodyId = 'silent_night';
  private loadedMelodySrc = '';

  private listeners = new Set<() => void>();

  constructor() {
    if (typeof document !== 'undefined') {
      // Watchdog: ensure looping tracks resume seamlessly if browser briefly paused background tab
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

  private createLoopingAudio(src: string, isActive: () => boolean): HTMLAudioElement {
    const a = new Audio(src);
    a.loop = true;
    a.preload = 'auto';
    a.volume = 0;
    // Extra safety net: if any mobile browser misses native loop, restart immediately!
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
      // Pause music box smoothly so two melodies don't clash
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
      // Gently pause background piano so melodies don't clash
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

  /** Start playing the selected melody continuously (never cuts off after a few seconds!) */
  playSnippet(melody: MelodyId) {
    this.setMusicBox(true, melody);
  }

  /** Toggle real recorded crackling wood fireplace loop (layers warmly over BGM or Music Box!) */
  setFireplace(on: boolean) {
    if (typeof window === 'undefined') return;
    if (on === this.fireplaceOn) return;

    if (on) {
      if (!this.fireplaceAudio) {
        this.fireplaceAudio = this.createLoopingAudio(FIREPLACE_SRC, () => this.fireplaceOn);
      }
      this.fireplaceOn = true;
      this.fireplaceAudio.volume = 0.02;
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

  /** Real shimmering bar-chimes SFX for globe shake or hanging an ornament */
  playShakeChime() {
    if (typeof window === 'undefined') return;
    const sfx = new Audio(CHIME_SRC);
    sfx.volume = 0.42;
    sfx.playbackRate = 0.94 + Math.random() * 0.14;
    void sfx.play().catch(() => {});
  }

  /** Celebratory shimmering chime when unwrapping a secret letter */
  playUnwrapChime() {
    if (typeof window === 'undefined') return;
    const sfx = new Audio(CHIME_SRC);
    sfx.volume = 0.5;
    sfx.playbackRate = 1.05;
    void sfx.play().catch(() => {});
  }
}

export const audioEngine = new HolidayAudioEngine();
