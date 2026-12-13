import LZString from 'lz-string';
import type { MelodyId } from './ornaments';

export type GlobeCenterpiece = 'tree' | 'cat' | 'desk' | 'cabin' | 'snowman';
export type GlobeMood = 'midnight' | 'hearth' | 'aurora';
export type GlobeSnowStyle = 'classic' | 'golddust' | 'blizzard';
export type GlobeAccessory = 'cocoa' | 'gift' | 'lantern';

export interface SnowGlobeConfig {
  centerpiece: GlobeCenterpiece;
  accessories: GlobeAccessory[];
  mood: GlobeMood;
  snowStyle: GlobeSnowStyle;
  engraving: string;
  sender: string;
  melody: MelodyId;
}

export const DEFAULT_GLOBE_CONFIG: SnowGlobeConfig = {
  centerpiece: 'cabin',
  accessories: ['gift', 'lantern'],
  mood: 'midnight',
  snowStyle: 'classic',
  engraving: '2026 圣诞快乐 · 平安喜乐',
  sender: '',
  melody: 'silent_night',
};

export function encodeGlobeConfig(cfg: SnowGlobeConfig): string {
  const compact = {
    c: cfg.centerpiece,
    a: cfg.accessories,
    m: cfg.mood,
    s: cfg.snowStyle,
    e: cfg.engraving.slice(0, 28),
    f: cfg.sender.slice(0, 16),
    k: cfg.melody,
  };
  return LZString.compressToEncodedURIComponent(JSON.stringify(compact));
}

export function decodeGlobeConfig(encoded: string): SnowGlobeConfig | null {
  try {
    const raw = LZString.decompressFromEncodedURIComponent(encoded);
    if (!raw) return null;
    const obj = JSON.parse(raw) as Record<string, unknown>;
    const validCenter = new Set(['tree', 'cat', 'desk', 'cabin', 'snowman']);
    const validMood = new Set(['midnight', 'hearth', 'aurora']);
    const validSnow = new Set(['classic', 'golddust', 'blizzard']);
    const validAcc = new Set(['cocoa', 'gift', 'lantern']);
    const validMelody = new Set(['silent_night', 'jingle_bells', 'we_wish', 'deck_halls']);

    return {
      centerpiece:
        typeof obj.c === 'string' && validCenter.has(obj.c)
          ? (obj.c as GlobeCenterpiece)
          : DEFAULT_GLOBE_CONFIG.centerpiece,
      accessories: Array.isArray(obj.a)
        ? (obj.a.filter((x): x is GlobeAccessory => typeof x === 'string' && validAcc.has(x)).slice(0, 2))
        : DEFAULT_GLOBE_CONFIG.accessories,
      mood:
        typeof obj.m === 'string' && validMood.has(obj.m)
          ? (obj.m as GlobeMood)
          : DEFAULT_GLOBE_CONFIG.mood,
      snowStyle:
        typeof obj.s === 'string' && validSnow.has(obj.s)
          ? (obj.s as GlobeSnowStyle)
          : DEFAULT_GLOBE_CONFIG.snowStyle,
      engraving: typeof obj.e === 'string' && obj.e.trim() ? obj.e.slice(0, 28) : DEFAULT_GLOBE_CONFIG.engraving,
      sender: typeof obj.f === 'string' ? obj.f.slice(0, 16) : '',
      melody:
        typeof obj.k === 'string' && validMelody.has(obj.k)
          ? (obj.k as MelodyId)
          : DEFAULT_GLOBE_CONFIG.melody,
    };
  } catch {
    return null;
  }
}
