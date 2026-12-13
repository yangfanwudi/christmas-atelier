export interface Env {
  DB: D1Database;
}

export const VALID_THEMES = new Set(['pine', 'frost', 'fireplace']);

export const VALID_ORNAMENTS = new Set([
  'bell', 'gingerbread', 'candycane',
  'stocking', 'giftbox', 'santacat',
  'snowglobe', 'hotcocoa', 'goldstar',
  'sweetpotato', 'americano', 'haircharm',
  'koi', 'milktea', 'yuanbao',
  'sleepmoon', 'lazyfish', 'catpaw',
]);

export const VALID_MELODIES = new Set([
  'silent_night',
  'jingle_bells',
  'we_wish',
  'deck_halls',
]);

export const PEEK_THRESHOLD = 3;
export const MAX_ORNAMENTS_PER_TREE = 120;

const BLOCKED_TERMS = [
  '办证', '博彩', '代开发票', '加微信领红包', '色情网站',
];

export function hasBlockedContent(text: string): boolean {
  const lower = text.toLowerCase();
  return BLOCKED_TERMS.some((term) => lower.includes(term));
}

export function json(data: unknown, status = 200): Response {
  return new Response(JSON.stringify(data), {
    status,
    headers: {
      'Content-Type': 'application/json; charset=utf-8',
      'Cache-Control': 'no-store',
    },
  });
}

export function errorJson(message: string, status = 400): Response {
  return json({ error: message }, status);
}

const ID_ALPHABET = 'abcdefghjkmnpqrstuvwxyz23456789';

export function randomCode(len = 8): string {
  const bytes = new Uint8Array(len);
  crypto.getRandomValues(bytes);
  let out = '';
  for (let i = 0; i < len; i++) {
    out += ID_ALPHABET[bytes[i] % ID_ALPHABET.length];
  }
  return out;
}

export function randomHex(byteLen = 16): string {
  const bytes = new Uint8Array(byteLen);
  crypto.getRandomValues(bytes);
  return Array.from(bytes, (b) => b.toString(16).padStart(2, '0')).join('');
}

export async function sha256Hex(input: string): Promise<string> {
  const buf = new TextEncoder().encode(input);
  const digest = await crypto.subtle.digest('SHA-256', buf);
  return Array.from(new Uint8Array(digest), (b) => b.toString(16).padStart(2, '0')).join('');
}

export function resolveUnlockAt(mode?: string): string {
  if (mode === 'now') {
    return new Date(Date.now() - 1000).toISOString();
  }
  if (mode === 'eve20') {
    return '2026-12-24T20:00:00+08:00';
  }
  // Default: Dec 24 24:00 (Dec 25 00:00:00 Beijing Time)
  return '2026-12-25T00:00:00+08:00';
}

export function cleanStr(val: unknown, maxLen: number): string {
  if (typeof val !== 'string') return '';
  return val.trim().replace(/\r\n/g, '\n').slice(0, maxLen);
}

export interface TreeRow {
  id: string;
  owner_name: string;
  title: string;
  theme: string;
  unlock_at: string;
  owner_token_hash: string;
  created_at: string;
}

export interface OrnamentRow {
  id: string;
  tree_id: string;
  ornament_type: string;
  sender_name: string;
  is_anonymous: number;
  hint: string;
  message: string;
  melody: string;
  reply_tree_id: string;
  is_public_after_unlock: number;
  slot_index: number;
  peeked_at: string | null;
  ip_hash: string;
  created_at: string;
}

export function serializeOrnament(row: OrnamentRow, isOwner: boolean, isGloballyUnlocked: boolean) {
  const isPeeked = Boolean(row.peeked_at);
  const canReveal =
    (isOwner && (isGloballyUnlocked || isPeeked)) ||
    (!isOwner && isGloballyUnlocked && Boolean(row.is_public_after_unlock));

  return {
    id: row.id,
    ornamentType: row.ornament_type,
    senderName: row.is_anonymous ? '神秘圣诞老人' : row.sender_name,
    isAnonymous: Boolean(row.is_anonymous),
    hint: row.hint,
    melody: row.melody,
    slotIndex: row.slot_index,
    isPeeked,
    isPublicAfterUnlock: Boolean(row.is_public_after_unlock),
    canReveal,
    message: canReveal ? row.message : null,
    replyTreeId: canReveal ? row.reply_tree_id : '',
    createdAt: row.created_at,
  };
}
