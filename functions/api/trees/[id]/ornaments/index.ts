import {
  Env,
  MAX_ORNAMENTS_PER_TREE,
  PEEK_THRESHOLD,
  TreeRow,
  VALID_MELODIES,
  VALID_ORNAMENTS,
  cleanStr,
  errorJson,
  hasBlockedContent,
  json,
  randomCode,
  sha256Hex,
} from '../../../_shared';

export const onRequestPost: PagesFunction<Env> = async ({ params, request, env }) => {
  const treeId = String(params.id || '').trim();
  if (!treeId || treeId === 'demo2026') {
    return errorJson('示范树仅供预览，快去领一棵属于自己的圣诞树吧 🎄', 400);
  }

  const tree = await env.DB.prepare('SELECT * FROM trees WHERE id = ?').bind(treeId).first<TreeRow>();
  if (!tree) return errorJson('没有找到这棵圣诞树', 404);

  let body: Record<string, unknown>;
  try {
    body = (await request.json()) as Record<string, unknown>;
  } catch {
    return errorJson('请求格式错误');
  }

  const ornamentType = typeof body.ornamentType === 'string' ? body.ornamentType : '';
  if (!VALID_ORNAMENTS.has(ornamentType)) {
    return errorJson('请选择一款有效的圣诞挂件');
  }

  const message = cleanStr(body.message, 360);
  if (!message) {
    return errorJson('写一句悄悄话再挂上去吧 ✨');
  }

  const isAnonymous = body.isAnonymous === false ? 0 : 1;
  const senderName = cleanStr(body.senderName, 20) || (isAnonymous ? '神秘圣诞老人' : '一位朋友');
  const hint = cleanStr(body.hint, 36);
  const melody =
    typeof body.melody === 'string' && VALID_MELODIES.has(body.melody)
      ? body.melody
      : 'silent_night';
  const replyTreeId = cleanStr(body.replyTreeId, 16).replace(/[^a-zA-Z0-9_-]/g, '');
  const isPublicAfterUnlock = body.isPublicAfterUnlock ? 1 : 0;

  if (hasBlockedContent(message) || hasBlockedContent(senderName) || hasBlockedContent(hint)) {
    return errorJson('留言包含不适当内容，请修改后重试');
  }

  // Basic rate-limiting per IP hash (12 ornaments per 10 min)
  const ip = request.headers.get('CF-Connecting-IP') || 'unknown';
  const ipHash = await sha256Hex(`xmas-rl:${ip}`);
  const tenMinAgo = new Date(Date.now() - 10 * 60 * 1000).toISOString();
  const recent = await env.DB.prepare(
    'SELECT COUNT(*) as cnt FROM ornaments WHERE ip_hash = ? AND created_at > ?'
  )
    .bind(ipHash, tenMinAgo)
    .first<{ cnt: number }>();

  if (recent && recent.cnt >= 12) {
    return errorJson('你挂挂件太快啦，喝口热可可歇几分钟再来吧 ☕', 429);
  }

  const stats = await env.DB.prepare(
    'SELECT COUNT(*) as cnt, COALESCE(MAX(slot_index), -1) as max_slot FROM ornaments WHERE tree_id = ?'
  )
    .bind(treeId)
    .first<{ cnt: number; max_slot: number }>();

  const count = stats?.cnt ?? 0;
  if (count >= MAX_ORNAMENTS_PER_TREE) {
    return errorJson('这棵圣诞树已经挂满 120 份沉甸甸的祝福啦！');
  }

  const id = randomCode(10);
  const slotIndex = (stats?.max_slot ?? -1) + 1;
  const now = new Date().toISOString();

  await env.DB.prepare(
    `INSERT INTO ornaments
     (id, tree_id, ornament_type, sender_name, is_anonymous, hint, message, melody, reply_tree_id, is_public_after_unlock, slot_index, peeked_at, ip_hash, created_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, NULL, ?, ?)`
  )
    .bind(
      id,
      treeId,
      ornamentType,
      senderName,
      isAnonymous,
      hint,
      message,
      melody,
      replyTreeId,
      isPublicAfterUnlock,
      slotIndex,
      ipHash,
      now
    )
    .run();

  const nextTotal = count + 1;
  return json(
    {
      id,
      ornamentType,
      slotIndex,
      totalOrnaments: nextTotal,
      unlockedNewPeekTicket: nextTotal % PEEK_THRESHOLD === 0,
    },
    201
  );
};
