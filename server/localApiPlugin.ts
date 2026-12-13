import type { IncomingMessage, ServerResponse } from 'node:http';
import type { Plugin } from 'vite';
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';

interface StoredTree {
  id: string;
  owner_name: string;
  title: string;
  theme: string;
  unlock_at: string;
  owner_token_hash: string;
  created_at: string;
}

interface StoredOrnament {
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

interface StoreData {
  trees: StoredTree[];
  ornaments: StoredOrnament[];
}

const VALID_THEMES = new Set(['pine', 'frost', 'fireplace']);
const VALID_ORNAMENTS = new Set([
  'bell', 'gingerbread', 'candycane',
  'stocking', 'giftbox', 'santacat',
  'snowglobe', 'hotcocoa', 'goldstar',
  'sweetpotato', 'americano', 'haircharm',
  'koi', 'milktea', 'yuanbao',
  'sleepmoon', 'lazyfish', 'catpaw',
]);
const VALID_MELODIES = new Set(['silent_night', 'jingle_bells', 'we_wish', 'deck_halls']);
const PEEK_THRESHOLD = 3;
const MAX_ORNAMENTS = 120;
const ID_ALPHABET = 'abcdefghjkmnpqrstuvwxyz23456789';

const DEMO_ORNAMENTS: StoredOrnament[] = [
  {
    id: 'demo-1',
    tree_id: 'demo2026',
    ornament_type: 'sweetpotato',
    sender_name: '楼下抢烤红薯战友',
    is_anonymous: 0,
    hint: '每次一起路过校门都会买的那个人',
    message: '2026 冬天最快乐的事就是和你分吃滚烫流蜜的烤红薯！明年也要继续热气腾腾呀 🍠',
    melody: 'silent_night',
    reply_tree_id: '',
    is_public_after_unlock: 1,
    slot_index: 0,
    peeked_at: '2026-12-12T04:00:00.000Z',
    ip_hash: '',
    created_at: '2026-12-12T03:00:00.000Z',
  },
  {
    id: 'demo-2',
    tree_id: 'demo2026',
    ornament_type: 'lazyfish',
    sender_name: '神秘圣诞老人',
    is_anonymous: 1,
    hint: '周三下午和你一起带薪发呆的工位邻居',
    message: '送你一条围着圣诞围巾的摸鱼鱼！祝你明年需求少一半、奖金翻一倍，下班永远准点！🐟',
    melody: 'jingle_bells',
    reply_tree_id: '',
    is_public_after_unlock: 1,
    slot_index: 1,
    peeked_at: null,
    ip_hash: '',
    created_at: '2026-12-12T03:10:00.000Z',
  },
  {
    id: 'demo-3',
    tree_id: 'demo2026',
    ornament_type: 'americano',
    sender_name: '早八续命搭子',
    is_anonymous: 0,
    hint: '永远在问你今天喝不喝冰美式的人',
    message: '哪怕零下五度也要喝冰美式！圣诞快乐，愿你永远清醒、永远有热爱的事 ☕',
    melody: 'deck_halls',
    reply_tree_id: '',
    is_public_after_unlock: 1,
    slot_index: 2,
    peeked_at: null,
    ip_hash: '',
    created_at: '2026-12-12T03:20:00.000Z',
  },
  {
    id: 'demo-4',
    tree_id: 'demo2026',
    ornament_type: 'haircharm',
    sender_name: '神秘圣诞老人',
    is_anonymous: 1,
    hint: '深夜两点还看到你朋友圈在线的人',
    message: '挂一枚顶级防脱发御守！别再熬夜赶 DDL 了，你的发量我来守护！✨',
    melody: 'we_wish',
    reply_tree_id: '',
    is_public_after_unlock: 1,
    slot_index: 3,
    peeked_at: null,
    ip_hash: '',
    created_at: '2026-12-12T03:30:00.000Z',
  },
  {
    id: 'demo-5',
    tree_id: 'demo2026',
    ornament_type: 'santacat',
    sender_name: '阿橘的小粉丝',
    is_anonymous: 0,
    hint: '经常给你发猫猫表情包的家伙',
    message: '希望你这个冬天像圣诞橘猫一样，暖烘烘、懒洋洋，被好多温柔包围 🐱',
    melody: 'silent_night',
    reply_tree_id: '',
    is_public_after_unlock: 1,
    slot_index: 4,
    peeked_at: null,
    ip_hash: '',
    created_at: '2026-12-12T03:40:00.000Z',
  },
  {
    id: 'demo-6',
    tree_id: 'demo2026',
    ornament_type: 'koi',
    sender_name: '神秘圣诞老人',
    is_anonymous: 1,
    hint: '偷偷觉得你超厉害的一个朋友',
    message: '戴圣诞帽的锦鲤已就位！你一直默默努力的事，2027 一定会稳稳上岸的！🎏',
    melody: 'we_wish',
    reply_tree_id: '',
    is_public_after_unlock: 1,
    slot_index: 5,
    peeked_at: null,
    ip_hash: '',
    created_at: '2026-12-12T03:50:00.000Z',
  },
  {
    id: 'demo-7',
    tree_id: 'demo2026',
    ornament_type: 'bell',
    sender_name: '冬日工坊掌柜',
    is_anonymous: 0,
    hint: '正在祝你圣诞快乐的工坊小精灵',
    message: '欢迎来到冬日圣诞工坊！快去领一棵属于你自己的树发给朋友吧，看看大家会给你挂什么怪奇挂件 🔔',
    melody: 'jingle_bells',
    reply_tree_id: '',
    is_public_after_unlock: 1,
    slot_index: 6,
    peeked_at: '2026-12-12T04:05:00.000Z',
    ip_hash: '',
    created_at: '2026-12-12T04:00:00.000Z',
  },
];

function randomCode(len = 8): string {
  const bytes = crypto.randomBytes(len);
  let out = '';
  for (let i = 0; i < len; i++) {
    out += ID_ALPHABET[bytes[i] % ID_ALPHABET.length];
  }
  return out;
}

function sha256(s: string): string {
  return crypto.createHash('sha256').update(s).digest('hex');
}

function cleanStr(v: unknown, max: number): string {
  if (typeof v !== 'string') return '';
  return v.trim().replace(/\r\n/g, '\n').slice(0, max);
}

function resolveUnlockAt(mode?: string): string {
  if (mode === 'now') return new Date(Date.now() - 1000).toISOString();
  if (mode === 'eve20') return '2026-12-24T20:00:00+08:00';
  return '2026-12-25T00:00:00+08:00';
}

function sendJson(res: ServerResponse, data: unknown, status = 200) {
  res.statusCode = status;
  res.setHeader('Content-Type', 'application/json; charset=utf-8');
  res.setHeader('Cache-Control', 'no-store');
  res.end(JSON.stringify(data));
}

async function readBody(req: IncomingMessage): Promise<Record<string, unknown>> {
  const chunks: Buffer[] = [];
  for await (const chunk of req) {
    chunks.push(typeof chunk === 'string' ? Buffer.from(chunk) : chunk);
  }
  if (chunks.length === 0) return {};
  return JSON.parse(Buffer.concat(chunks).toString('utf8')) as Record<string, unknown>;
}

export function localApiPlugin(): Plugin {
  let storeFile = '';

  function loadStore(): StoreData {
    try {
      if (fs.existsSync(storeFile)) {
        return JSON.parse(fs.readFileSync(storeFile, 'utf8')) as StoreData;
      }
    } catch {
      // recreate below
    }
    return { trees: [], ornaments: [] };
  }

  function saveStore(data: StoreData) {
    fs.mkdirSync(path.dirname(storeFile), { recursive: true });
    fs.writeFileSync(storeFile, JSON.stringify(data, null, 2), 'utf8');
  }

  function serializeOrnament(row: StoredOrnament, isOwner: boolean, isGloballyUnlocked: boolean) {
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

  return {
    name: 'christmas-local-api',
    configResolved(config) {
      storeFile = path.join(config.root, '.local-data', 'store.json');
    },
    configureServer(server) {
      server.middlewares.use(async (req, res, next) => {
        const url = new URL(req.url || '/', 'http://localhost');
        if (!url.pathname.startsWith('/api/')) {
          return next();
        }

        const method = (req.method || 'GET').toUpperCase();
        const ownerToken = String(req.headers['x-owner-token'] || '');

        try {
          // POST /api/trees
          if (url.pathname === '/api/trees' && method === 'POST') {
            const body = await readBody(req);
            const ownerName = cleanStr(body.ownerName, 18);
            if (!ownerName) return sendJson(res, { error: '请先写下你的昵称，方便朋友们认出你的树 🎄' }, 400);
            const title = cleanStr(body.title, 42) || `${ownerName}的圣诞秘密树`;
            const theme = typeof body.theme === 'string' && VALID_THEMES.has(body.theme) ? body.theme : 'pine';
            const unlockAt = resolveUnlockAt(typeof body.unlockMode === 'string' ? body.unlockMode : 'eve24');
            const id = randomCode(8);
            const token = crypto.randomBytes(18).toString('hex');
            const now = new Date().toISOString();

            const store = loadStore();
            store.trees.push({
              id,
              owner_name: ownerName,
              title,
              theme,
              unlock_at: unlockAt,
              owner_token_hash: sha256(token),
              created_at: now,
            });
            saveStore(store);
            return sendJson(res, { id, ownerName, title, theme, unlockAt, ownerToken: token, sharePath: `/tree/${id}` }, 201);
          }

          // /api/trees/:id
          const treeMatch = url.pathname.match(/^\/api\/trees\/([^/]+)$/);
          if (treeMatch) {
            const id = decodeURIComponent(treeMatch[1]);
            if (method === 'GET') {
              if (id === 'demo2026') {
                const unlockAt = '2026-12-25T00:00:00+08:00';
                const isUnlocked = Date.now() >= Date.parse(unlockAt);
                const items = DEMO_ORNAMENTS.map((o) => {
                  const reveal = isUnlocked || Boolean(o.peeked_at);
                  return {
                    id: o.id,
                    ornamentType: o.ornament_type,
                    senderName: o.is_anonymous ? '神秘圣诞老人' : o.sender_name,
                    isAnonymous: Boolean(o.is_anonymous),
                    hint: o.hint,
                    melody: o.melody,
                    slotIndex: o.slot_index,
                    isPeeked: Boolean(o.peeked_at),
                    isPublicAfterUnlock: true,
                    canReveal: reveal,
                    message: reveal ? o.message : null,
                    replyTreeId: '',
                    createdAt: o.created_at,
                  };
                });
                return sendJson(res, {
                  tree: {
                    id: 'demo2026',
                    ownerName: '工坊示范树',
                    title: '冬日圣诞工坊的示范圣诞树',
                    theme: 'pine',
                    unlockAt,
                    createdAt: '2026-12-12T02:00:00.000Z',
                    isDemo: true,
                  },
                  serverNow: new Date().toISOString(),
                  isUnlocked,
                  isOwner: false,
                  peekThreshold: PEEK_THRESHOLD,
                  peekCreditsTotal: Math.floor(items.length / PEEK_THRESHOLD),
                  peekCreditsUsed: 2,
                  peekCreditsRemaining: 0,
                  ornaments: items,
                });
              }

              const store = loadStore();
              const tree = store.trees.find((t) => t.id === id);
              if (!tree) return sendJson(res, { error: '没有找到这棵圣诞树，可能链接填错啦' }, 404);
              const isOwner = ownerToken ? sha256(ownerToken) === tree.owner_token_hash : false;
              const rows = store.ornaments
                .filter((o) => o.tree_id === id)
                .sort((a, b) => a.slot_index - b.slot_index);
              const isUnlocked = Date.now() >= Date.parse(tree.unlock_at);
              const peekCreditsUsed = rows.filter((r) => Boolean(r.peeked_at)).length;
              const peekCreditsTotal = Math.floor(rows.length / PEEK_THRESHOLD);
              const peekCreditsRemaining = Math.max(0, peekCreditsTotal - peekCreditsUsed);

              return sendJson(res, {
                tree: {
                  id: tree.id,
                  ownerName: tree.owner_name,
                  title: tree.title,
                  theme: tree.theme,
                  unlockAt: tree.unlock_at,
                  createdAt: tree.created_at,
                  isDemo: false,
                },
                serverNow: new Date().toISOString(),
                isUnlocked,
                isOwner,
                peekThreshold: PEEK_THRESHOLD,
                peekCreditsTotal,
                peekCreditsUsed,
                peekCreditsRemaining,
                ornaments: rows.map((r) => serializeOrnament(r, isOwner, isUnlocked)),
              });
            }

            if (method === 'PATCH') {
              const store = loadStore();
              const tree = store.trees.find((t) => t.id === id);
              if (!tree) return sendJson(res, { error: '圣诞树不存在' }, 404);
              if (!ownerToken || sha256(ownerToken) !== tree.owner_token_hash) {
                return sendJson(res, { error: '树主钥匙无效' }, 403);
              }
              const body = await readBody(req);
              if (typeof body.theme === 'string' && VALID_THEMES.has(body.theme)) {
                tree.theme = body.theme;
              }
              const nextTitle = cleanStr(body.title, 42);
              if (nextTitle) tree.title = nextTitle;
              saveStore(store);
              return sendJson(res, { ok: true, theme: tree.theme, title: tree.title });
            }
          }

          // POST /api/trees/:id/ornaments
          const postOrnMatch = url.pathname.match(/^\/api\/trees\/([^/]+)\/ornaments$/);
          if (postOrnMatch && method === 'POST') {
            const treeId = decodeURIComponent(postOrnMatch[1]);
            if (treeId === 'demo2026') {
              return sendJson(res, { error: '示范树仅供预览，快去领一棵属于自己的圣诞树吧 🎄' }, 400);
            }
            const store = loadStore();
            const tree = store.trees.find((t) => t.id === treeId);
            if (!tree) return sendJson(res, { error: '没有找到这棵圣诞树' }, 404);

            const body = await readBody(req);
            const ornamentType = typeof body.ornamentType === 'string' ? body.ornamentType : '';
            if (!VALID_ORNAMENTS.has(ornamentType)) return sendJson(res, { error: '请选择一款有效的挂件' }, 400);
            const message = cleanStr(body.message, 360);
            if (!message) return sendJson(res, { error: '写一句悄悄话再挂上去吧 ✨' }, 400);

            const existing = store.ornaments.filter((o) => o.tree_id === treeId);
            if (existing.length >= MAX_ORNAMENTS) {
              return sendJson(res, { error: '这棵树已经挂满 120 份沉甸甸的祝福啦！' }, 400);
            }

            const maxSlot = existing.reduce((m, o) => Math.max(m, o.slot_index), -1);
            const isAnonymous = body.isAnonymous === false ? 0 : 1;
            const senderName = cleanStr(body.senderName, 20) || (isAnonymous ? '神秘圣诞老人' : '一位朋友');
            const hint = cleanStr(body.hint, 36);
            const melody = typeof body.melody === 'string' && VALID_MELODIES.has(body.melody) ? body.melody : 'silent_night';
            const replyTreeId = cleanStr(body.replyTreeId, 16).replace(/[^a-zA-Z0-9_-]/g, '');
            const isPublicAfterUnlock = body.isPublicAfterUnlock ? 1 : 0;

            const item: StoredOrnament = {
              id: randomCode(10),
              tree_id: treeId,
              ornament_type: ornamentType,
              sender_name: senderName,
              is_anonymous: isAnonymous,
              hint,
              message,
              melody,
              reply_tree_id: replyTreeId,
              is_public_after_unlock: isPublicAfterUnlock,
              slot_index: maxSlot + 1,
              peeked_at: null,
              ip_hash: 'local',
              created_at: new Date().toISOString(),
            };
            store.ornaments.push(item);
            saveStore(store);

            const nextTotal = existing.length + 1;
            return sendJson(
              res,
              {
                id: item.id,
                ornamentType,
                slotIndex: item.slot_index,
                totalOrnaments: nextTotal,
                unlockedNewPeekTicket: nextTotal % PEEK_THRESHOLD === 0,
              },
              201
            );
          }

          // POST /api/trees/:id/ornaments/:ornamentId/peek
          const peekMatch = url.pathname.match(/^\/api\/trees\/([^/]+)\/ornaments\/([^/]+)\/peek$/);
          if (peekMatch && method === 'POST') {
            const treeId = decodeURIComponent(peekMatch[1]);
            const ornamentId = decodeURIComponent(peekMatch[2]);
            const store = loadStore();
            const tree = store.trees.find((t) => t.id === treeId);
            if (!tree) return sendJson(res, { error: '圣诞树不存在' }, 404);
            if (!ownerToken || sha256(ownerToken) !== tree.owner_token_hash) {
              return sendJson(res, { error: '需要树主钥匙才能使用提前剧透券' }, 403);
            }
            const rows = store.ornaments.filter((o) => o.tree_id === treeId);
            const target = rows.find((o) => o.id === ornamentId);
            if (!target) return sendJson(res, { error: '未找到该挂件' }, 404);
            if (target.peeked_at) {
              return sendJson(res, { ok: true, alreadyPeeked: true, message: target.message, replyTreeId: target.reply_tree_id });
            }
            const used = rows.filter((o) => Boolean(o.peeked_at)).length;
            const remaining = Math.floor(rows.length / PEEK_THRESHOLD) - used;
            if (remaining <= 0) {
              const need = PEEK_THRESHOLD - (rows.length % PEEK_THRESHOLD);
              return sendJson(res, { error: `当前没有可用的剧透券啦，再集 ${need} 个挂件即可解锁 1 张！` }, 400);
            }
            target.peeked_at = new Date().toISOString();
            saveStore(store);
            return sendJson(res, {
              ok: true,
              peekedAt: target.peeked_at,
              message: target.message,
              replyTreeId: target.reply_tree_id,
              peekCreditsRemaining: remaining - 1,
            });
          }

          // DELETE /api/trees/:id/ornaments/:ornamentId
          const delMatch = url.pathname.match(/^\/api\/trees\/([^/]+)\/ornaments\/([^/]+)$/);
          if (delMatch && method === 'DELETE') {
            const treeId = decodeURIComponent(delMatch[1]);
            const ornamentId = decodeURIComponent(delMatch[2]);
            const store = loadStore();
            const tree = store.trees.find((t) => t.id === treeId);
            if (!tree) return sendJson(res, { error: '圣诞树不存在' }, 404);
            if (!ownerToken || sha256(ownerToken) !== tree.owner_token_hash) {
              return sendJson(res, { error: '树主钥匙无效' }, 403);
            }
            store.ornaments = store.ornaments.filter((o) => !(o.tree_id === treeId && o.id === ornamentId));
            saveStore(store);
            return sendJson(res, { ok: true });
          }

          return sendJson(res, { error: 'Not Found' }, 404);
        } catch (err) {
          console.error('[local-api]', err);
          return sendJson(res, { error: '服务器开小差了，请稍后重试' }, 500);
        }
      });
    },
  };
}
