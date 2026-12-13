import type { MelodyId, TreeTheme } from './ornaments';

export interface TreeInfo {
  id: string;
  ownerName: string;
  title: string;
  theme: TreeTheme;
  unlockAt: string;
  createdAt: string;
  isDemo?: boolean;
}

export interface OrnamentItem {
  id: string;
  ornamentType: string;
  senderName: string;
  isAnonymous: boolean;
  hint: string;
  melody: MelodyId;
  slotIndex: number;
  isPeeked: boolean;
  isPublicAfterUnlock: boolean;
  canReveal: boolean;
  message: string | null;
  replyTreeId: string;
  createdAt: string;
}

export interface TreeRoomResponse {
  tree: TreeInfo;
  serverNow: string;
  isUnlocked: boolean;
  isOwner: boolean;
  peekThreshold: number;
  peekCreditsTotal: number;
  peekCreditsUsed: number;
  peekCreditsRemaining: number;
  ornaments: OrnamentItem[];
}

export interface SavedOwnedTree {
  id: string;
  ownerName: string;
  title: string;
  theme: TreeTheme;
  ownerToken: string;
  createdAt: string;
}

const OWNED_TREES_KEY = 'christmas_atelier_owned_trees_v1';

export function getOwnedTrees(): SavedOwnedTree[] {
  try {
    const raw = localStorage.getItem(OWNED_TREES_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function saveOwnedTree(entry: SavedOwnedTree) {
  const list = getOwnedTrees().filter((item) => item.id !== entry.id);
  list.unshift(entry);
  localStorage.setItem(OWNED_TREES_KEY, JSON.stringify(list.slice(0, 12)));
}

export function getOwnerToken(treeId: string): string {
  return getOwnedTrees().find((t) => t.id === treeId)?.ownerToken || '';
}

export function saveClaimedToken(treeId: string, token: string, meta?: Partial<SavedOwnedTree>) {
  const existing = getOwnedTrees().find((t) => t.id === treeId);
  saveOwnedTree({
    id: treeId,
    ownerName: meta?.ownerName || existing?.ownerName || '我的树',
    title: meta?.title || existing?.title || '我的圣诞秘密树',
    theme: meta?.theme || existing?.theme || 'pine',
    ownerToken: token,
    createdAt: existing?.createdAt || new Date().toISOString(),
  });
}

async function parseJson<T>(res: Response): Promise<T> {
  const data = (await res.json()) as T & { error?: string };
  if (!res.ok) {
    throw new Error(data.error || `请求失败 (${res.status})`);
  }
  return data;
}

export async function createTree(payload: {
  ownerName: string;
  title?: string;
  theme: TreeTheme;
  unlockMode: 'eve24' | 'eve20' | 'now';
}) {
  const res = await fetch('/api/trees', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  });
  const data = await parseJson<{
    id: string;
    ownerName: string;
    title: string;
    theme: TreeTheme;
    unlockAt: string;
    ownerToken: string;
    sharePath: string;
  }>(res);

  saveOwnedTree({
    id: data.id,
    ownerName: data.ownerName,
    title: data.title,
    theme: data.theme,
    ownerToken: data.ownerToken,
    createdAt: new Date().toISOString(),
  });

  return data;
}

export async function fetchTreeRoom(treeId: string, explicitToken?: string): Promise<TreeRoomResponse> {
  const token = explicitToken ?? getOwnerToken(treeId);
  const headers: Record<string, string> = {};
  if (token) headers['X-Owner-Token'] = token;

  const res = await fetch(`/api/trees/${encodeURIComponent(treeId)}`, { headers });
  return parseJson<TreeRoomResponse>(res);
}

export async function updateTreeSettings(
  treeId: string,
  payload: { theme?: TreeTheme; title?: string }
) {
  const token = getOwnerToken(treeId);
  const res = await fetch(`/api/trees/${encodeURIComponent(treeId)}`, {
    method: 'PATCH',
    headers: {
      'Content-Type': 'application/json',
      'X-Owner-Token': token,
    },
    body: JSON.stringify(payload),
  });
  return parseJson<{ ok: boolean; theme: TreeTheme; title: string }>(res);
}

export async function hangOrnament(
  treeId: string,
  payload: {
    ornamentType: string;
    senderName: string;
    isAnonymous: boolean;
    hint: string;
    message: string;
    melody: MelodyId;
    replyTreeId?: string;
    isPublicAfterUnlock?: boolean;
  }
) {
  const res = await fetch(`/api/trees/${encodeURIComponent(treeId)}/ornaments`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  });
  return parseJson<{
    id: string;
    ornamentType: string;
    slotIndex: number;
    totalOrnaments: number;
    unlockedNewPeekTicket: boolean;
  }>(res);
}

export async function peekOrnament(treeId: string, ornamentId: string) {
  const token = getOwnerToken(treeId);
  const res = await fetch(
    `/api/trees/${encodeURIComponent(treeId)}/ornaments/${encodeURIComponent(ornamentId)}/peek`,
    {
      method: 'POST',
      headers: { 'X-Owner-Token': token },
    }
  );
  return parseJson<{
    ok: boolean;
    message: string;
    replyTreeId: string;
    peekCreditsRemaining?: number;
  }>(res);
}

export async function deleteOrnament(treeId: string, ornamentId: string) {
  const token = getOwnerToken(treeId);
  const res = await fetch(
    `/api/trees/${encodeURIComponent(treeId)}/ornaments/${encodeURIComponent(ornamentId)}`,
    {
      method: 'DELETE',
      headers: { 'X-Owner-Token': token },
    }
  );
  return parseJson<{ ok: boolean }>(res);
}
