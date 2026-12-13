import {
  Env,
  OrnamentRow,
  PEEK_THRESHOLD,
  TreeRow,
  VALID_THEMES,
  cleanStr,
  errorJson,
  json,
  serializeOrnament,
  sha256Hex,
} from '../../_shared';

const DEMO_ORNAMENTS: OrnamentRow[] = [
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

export const onRequestGet: PagesFunction<Env> = async ({ params, request, env }) => {
  const id = String(params.id || '').trim();
  if (!id) return errorJson('缺少树 ID', 400);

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
    return json({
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

  const tree = await env.DB.prepare('SELECT * FROM trees WHERE id = ?').bind(id).first<TreeRow>();
  if (!tree) {
    return errorJson('没有找到这棵圣诞树，可能链接填错啦', 404);
  }

  const ownerToken = request.headers.get('X-Owner-Token') || '';
  const isOwner = ownerToken ? (await sha256Hex(ownerToken)) === tree.owner_token_hash : false;

  const { results } = await env.DB.prepare(
    'SELECT * FROM ornaments WHERE tree_id = ? ORDER BY slot_index ASC'
  )
    .bind(id)
    .all<OrnamentRow>();

  const rows = results || [];
  const isUnlocked = Date.now() >= Date.parse(tree.unlock_at);
  const peekCreditsUsed = rows.filter((r) => Boolean(r.peeked_at)).length;
  const peekCreditsTotal = Math.floor(rows.length / PEEK_THRESHOLD);
  const peekCreditsRemaining = Math.max(0, peekCreditsTotal - peekCreditsUsed);

  return json({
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
    ornaments: rows.map((row) => serializeOrnament(row, isOwner, isUnlocked)),
  });
};

export const onRequestPatch: PagesFunction<Env> = async ({ params, request, env }) => {
  const id = String(params.id || '').trim();
  const ownerToken = request.headers.get('X-Owner-Token') || '';
  if (!ownerToken) return errorJson('需要树主钥匙才能修改设置', 401);

  const tree = await env.DB.prepare('SELECT * FROM trees WHERE id = ?').bind(id).first<TreeRow>();
  if (!tree) return errorJson('圣诞树不存在', 404);
  if ((await sha256Hex(ownerToken)) !== tree.owner_token_hash) {
    return errorJson('树主钥匙无效', 403);
  }

  let body: Record<string, unknown>;
  try {
    body = (await request.json()) as Record<string, unknown>;
  } catch {
    return errorJson('请求格式错误');
  }

  const nextTheme =
    typeof body.theme === 'string' && VALID_THEMES.has(body.theme) ? body.theme : tree.theme;
  const nextTitle = cleanStr(body.title, 42) || tree.title;

  await env.DB.prepare('UPDATE trees SET theme = ?, title = ? WHERE id = ?')
    .bind(nextTheme, nextTitle, id)
    .run();

  return json({ ok: true, theme: nextTheme, title: nextTitle });
};
