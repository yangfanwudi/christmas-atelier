import { Env, OrnamentRow, PEEK_THRESHOLD, TreeRow, errorJson, json, sha256Hex } from '../../../../_shared';

export const onRequestPost: PagesFunction<Env> = async ({ params, request, env }) => {
  const treeId = String(params.id || '').trim();
  const ornamentId = String(params.ornamentId || '').trim();
  const ownerToken = request.headers.get('X-Owner-Token') || '';

  if (!ownerToken) return errorJson('需要树主钥匙才能使用提前剧透券', 401);

  const tree = await env.DB.prepare('SELECT * FROM trees WHERE id = ?').bind(treeId).first<TreeRow>();
  if (!tree) return errorJson('圣诞树不存在', 404);
  if ((await sha256Hex(ownerToken)) !== tree.owner_token_hash) {
    return errorJson('树主钥匙无效', 403);
  }

  const target = await env.DB.prepare('SELECT * FROM ornaments WHERE id = ? AND tree_id = ?')
    .bind(ornamentId, treeId)
    .first<OrnamentRow>();
  if (!target) return errorJson('未找到该挂件', 404);

  if (target.peeked_at) {
    return json({
      ok: true,
      alreadyPeeked: true,
      message: target.message,
      replyTreeId: target.reply_tree_id,
    });
  }

  const counts = await env.DB.prepare(
    'SELECT COUNT(*) as total, SUM(CASE WHEN peeked_at IS NOT NULL THEN 1 ELSE 0 END) as used FROM ornaments WHERE tree_id = ?'
  )
    .bind(treeId)
    .first<{ total: number; used: number }>();

  const total = counts?.total ?? 0;
  const used = counts?.used ?? 0;
  const remaining = Math.floor(total / PEEK_THRESHOLD) - used;

  if (remaining <= 0) {
    const need = PEEK_THRESHOLD - (total % PEEK_THRESHOLD);
    return errorJson(`当前没有可用的剧透券啦，再集 ${need} 个挂件即可解锁 1 张！`, 400);
  }

  const now = new Date().toISOString();
  await env.DB.prepare('UPDATE ornaments SET peeked_at = ? WHERE id = ? AND tree_id = ?')
    .bind(now, ornamentId, treeId)
    .run();

  return json({
    ok: true,
    peekedAt: now,
    message: target.message,
    replyTreeId: target.reply_tree_id,
    peekCreditsRemaining: remaining - 1,
  });
};
