import {
  Env,
  VALID_THEMES,
  cleanStr,
  errorJson,
  hasBlockedContent,
  json,
  randomCode,
  randomHex,
  resolveUnlockAt,
  sha256Hex,
} from '../_shared';

export const onRequestPost: PagesFunction<Env> = async ({ request, env }) => {
  let body: Record<string, unknown>;
  try {
    body = (await request.json()) as Record<string, unknown>;
  } catch {
    return errorJson('请求格式错误');
  }

  const ownerName = cleanStr(body.ownerName, 18);
  if (!ownerName) {
    return errorJson('请先写下你的昵称，方便朋友们认出你的树 🎄');
  }
  if (hasBlockedContent(ownerName)) {
    return errorJson('昵称包含不适当内容，请修改后重试');
  }

  const rawTitle = cleanStr(body.title, 42);
  const title = rawTitle || `${ownerName}的圣诞秘密树`;
  const theme = typeof body.theme === 'string' && VALID_THEMES.has(body.theme) ? body.theme : 'pine';
  const unlockAt = resolveUnlockAt(typeof body.unlockMode === 'string' ? body.unlockMode : 'eve24');

  const id = randomCode(8);
  const ownerToken = randomHex(18);
  const ownerTokenHash = await sha256Hex(ownerToken);
  const now = new Date().toISOString();

  await env.DB.prepare(
    `INSERT INTO trees (id, owner_name, title, theme, unlock_at, owner_token_hash, created_at)
     VALUES (?, ?, ?, ?, ?, ?, ?)`
  )
    .bind(id, ownerName, title, theme, unlockAt, ownerTokenHash, now)
    .run();

  return json(
    {
      id,
      ownerName,
      title,
      theme,
      unlockAt,
      ownerToken,
      sharePath: `/tree/${id}`,
    },
    201
  );
};
