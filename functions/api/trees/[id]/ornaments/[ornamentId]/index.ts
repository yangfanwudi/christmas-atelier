import { Env, TreeRow, errorJson, json, sha256Hex } from '../../../../_shared';

export const onRequestDelete: PagesFunction<Env> = async ({ params, request, env }) => {
  const treeId = String(params.id || '').trim();
  const ornamentId = String(params.ornamentId || '').trim();
  const ownerToken = request.headers.get('X-Owner-Token') || '';

  if (!ownerToken) return errorJson('需要树主钥匙才能删除挂件', 401);

  const tree = await env.DB.prepare('SELECT * FROM trees WHERE id = ?').bind(treeId).first<TreeRow>();
  if (!tree) return errorJson('圣诞树不存在', 404);
  if ((await sha256Hex(ownerToken)) !== tree.owner_token_hash) {
    return errorJson('树主钥匙无效', 403);
  }

  await env.DB.prepare('DELETE FROM ornaments WHERE id = ? AND tree_id = ?')
    .bind(ornamentId, treeId)
    .run();

  return json({ ok: true });
};
