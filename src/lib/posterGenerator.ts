import QRCode from 'qrcode';
import { getOrnament, THEMES, type TreeTheme } from './ornaments';
import type { OrnamentItem, TreeInfo } from './treeApi';

function loadImage(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => resolve(img);
    img.onerror = reject;
    img.src = src;
  });
}

function drawRoundedRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number
) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.lineTo(x + w - r, y);
  ctx.quadraticCurveTo(x + w, y, x + w, y + r);
  ctx.lineTo(x + w, y + h - r);
  ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
  ctx.lineTo(x + r, y + h);
  ctx.quadraticCurveTo(x, y + h, x, y + h - r);
  ctx.lineTo(x, y + r);
  ctx.quadraticCurveTo(x, y, x + r, y);
  ctx.closePath();
}

/**
 * Generates a high-res 9:16 (1080x1920) WeChat Moments / Xiaohongshu viral invite poster
 * featuring the user's ACTUAL decorated tree/fireplace and a crisp scannable QR code.
 */
export async function generateInvitePoster(
  tree: TreeInfo,
  ornaments: OrnamentItem[],
  shareUrl: string,
  peekThreshold = 3
): Promise<string> {
  const W = 1080;
  const H = 1920;
  const canvas = document.createElement('canvas');
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext('2d')!;

  const themeMeta = THEMES[tree.theme as TreeTheme] ?? THEMES.pine;

  // 1. Rich deep background gradient matching selected theme
  const bgGrad = ctx.createLinearGradient(0, 0, 0, H);
  if (tree.theme === 'frost') {
    bgGrad.addColorStop(0, '#0c1526');
    bgGrad.addColorStop(0.55, '#132138');
    bgGrad.addColorStop(1, '#0b1220');
  } else if (tree.theme === 'fireplace') {
    bgGrad.addColorStop(0, '#1e1513');
    bgGrad.addColorStop(0.55, '#251814');
    bgGrad.addColorStop(1, '#140e0c');
  } else {
    bgGrad.addColorStop(0, '#0a1c16');
    bgGrad.addColorStop(0.55, '#112c22');
    bgGrad.addColorStop(1, '#081611');
  }
  ctx.fillStyle = bgGrad;
  ctx.fillRect(0, 0, W, H);

  // Subtle falling snow dots in poster background
  for (let i = 0; i < 85; i++) {
    const sx = ((i * 197) % W);
    const sy = ((i * 313) % H);
    const sr = 1.8 + (i % 4) * 1.1;
    ctx.beginPath();
    ctx.arc(sx, sy, sr, 0, Math.PI * 2);
    ctx.fillStyle = i % 5 === 0 ? 'rgba(247, 214, 131, 0.45)' : 'rgba(250, 243, 230, 0.25)';
    ctx.fill();
  }

  // Outer double brass border frame
  ctx.strokeStyle = 'rgba(226, 176, 85, 0.42)';
  ctx.lineWidth = 3;
  drawRoundedRect(ctx, 36, 36, W - 72, H - 72, 36);
  ctx.stroke();

  ctx.strokeStyle = 'rgba(226, 176, 85, 0.18)';
  ctx.lineWidth = 1.5;
  drawRoundedRect(ctx, 50, 50, W - 100, H - 100, 28);
  ctx.stroke();

  // 2. Top Editorial Header
  ctx.textAlign = 'center';
  ctx.fillStyle = '#e2b055';
  ctx.font = '600 26px "JetBrains Mono", monospace';
  ctx.fillText('CHRISTMAS ATELIER · 2026', W / 2, 128);

  ctx.fillStyle = '#faf3e6';
  ctx.font = '700 58px "Noto Serif SC", "Songti SC", serif';
  const titleText = tree.title.length > 14 ? `${tree.title.slice(0, 14)}…` : tree.title;
  ctx.fillText(titleText, W / 2, 212);

  // Hook subtitle pill
  const needForPeek = peekThreshold - (ornaments.length % peekThreshold);
  const hookText =
    ornaments.length === 0
      ? '这棵树还光秃秃的 · 快来挂第一枚怪奇挂件 🎄'
      : `已有 ${ornaments.length} 位朋友挂了挂件 · 再集 ${needForPeek} 个提前剧透 1 条 ✨`;

  ctx.font = '500 28px "Noto Serif SC", sans-serif';
  const pillW = Math.min(W - 150, ctx.measureText(hookText).width + 76);
  drawRoundedRect(ctx, (W - pillW) / 2, 244, pillW, 60, 30);
  ctx.fillStyle = 'rgba(198, 59, 50, 0.28)';
  ctx.fill();
  ctx.strokeStyle = 'rgba(226, 176, 85, 0.45)';
  ctx.lineWidth = 1.5;
  ctx.stroke();
  ctx.fillStyle = '#f7d683';
  ctx.fillText(hookText, W / 2, 284);

  // 3. Centerpiece Tree / Fireplace Frame with Real Hung Ornaments
  const frameW = 816;
  const frameH = 1088; // 3:4 exact match!
  const frameX = (W - frameW) / 2;
  const frameY = 342;

  ctx.save();
  drawRoundedRect(ctx, frameX, frameY, frameW, frameH, 32);
  ctx.clip();

  const backdrop = await loadImage(themeMeta.image);
  ctx.drawImage(backdrop, frameX, frameY, frameW, frameH);

  // Subtle inner vignette
  const vig = ctx.createRadialGradient(
    frameX + frameW / 2,
    frameY + frameH / 2,
    frameW * 0.28,
    frameX + frameW / 2,
    frameY + frameH / 2,
    frameH * 0.68
  );
  vig.addColorStop(0, 'rgba(0,0,0,0)');
  vig.addColorStop(1, 'rgba(0,0,0,0.28)');
  ctx.fillStyle = vig;
  ctx.fillRect(frameX, frameY, frameW, frameH);

  // Draw first page of actual hung ornaments right onto the tree/fireplace!
  const visible = ornaments.slice(0, themeMeta.pageSize);
  const uniqueIds = [...new Set(visible.map((o) => o.ornamentType))];
  const loadedOrns = new Map<string, HTMLImageElement>();
  await Promise.all(
    uniqueIds.map(async (id) => {
      try {
        const img = await loadImage(getOrnament(id).image);
        loadedOrns.set(id, img);
      } catch {
        // ignore missing
      }
    })
  );

  for (let i = 0; i < visible.length; i++) {
    const item = visible[i];
    const slot = themeMeta.slots[i % themeMeta.slots.length];
    const img = loadedOrns.get(item.ornamentType);
    if (!img) continue;
    const size = Math.round((themeMeta.isFireplace ? 132 : 118) * slot.scale);
    const ox = frameX + (slot.x / 100) * frameW - size / 2;
    const oy = themeMeta.isFireplace
      ? frameY + (slot.y / 100) * frameH
      : frameY + (slot.y / 100) * frameH - size / 2;

    ctx.save();
    ctx.shadowColor = 'rgba(0, 0, 0, 0.55)';
    ctx.shadowBlur = 16;
    ctx.shadowOffsetY = 8;
    ctx.drawImage(img, ox, oy, size, size);
    ctx.restore();
  }

  // If >= 6 ornaments on a tree, draw glowing star at tip
  if (!themeMeta.isFireplace && ornaments.length >= 6) {
    try {
      const starImg = await loadImage('/assets/ornaments/goldstar.png');
      ctx.save();
      ctx.shadowColor = 'rgba(247, 214, 131, 0.95)';
      ctx.shadowBlur = 28;
      ctx.drawImage(starImg, frameX + frameW / 2 - 58, frameY + 34, 116, 116);
      ctx.restore();
    } catch {
      // ignore
    }
  }

  ctx.restore();

  // Frame border
  ctx.strokeStyle = 'rgba(226, 176, 85, 0.45)';
  ctx.lineWidth = 2.5;
  drawRoundedRect(ctx, frameX, frameY, frameW, frameH, 32);
  ctx.stroke();

  // 4. Bottom Vintage Cream Postage Card + QR Code
  const cardX = 88;
  const cardY = 1474;
  const cardW = W - 176;
  const cardH = 352;

  ctx.save();
  drawRoundedRect(ctx, cardX, cardY, cardW, cardH, 28);
  const paperGrad = ctx.createLinearGradient(cardX, cardY, cardX, cardY + cardH);
  paperGrad.addColorStop(0, '#fbf5e9');
  paperGrad.addColorStop(1, '#f1e2c8');
  ctx.fillStyle = paperGrad;
  ctx.fill();
  ctx.strokeStyle = 'rgba(198, 59, 50, 0.45)';
  ctx.setLineDash([10, 8]);
  ctx.lineWidth = 2.5;
  drawRoundedRect(ctx, cardX + 16, cardY + 16, cardW - 32, cardH - 32, 20);
  ctx.stroke();
  ctx.restore();

  // Left copy inside postage card
  ctx.textAlign = 'left';
  ctx.fillStyle = '#c63b32';
  ctx.font = '700 26px "JetBrains Mono", monospace';
  ctx.fillText('NOEL POST · DEC 24 24:00', cardX + 48, cardY + 86);

  ctx.fillStyle = '#2a1d17';
  ctx.font = '700 42px "Noto Serif SC", serif';
  ctx.fillText('来给我挂枚怪奇挂件吧', cardX + 48, cardY + 150);

  ctx.fillStyle = '#5c4638';
  ctx.font = '500 28px "Noto Serif SC", sans-serif';
  ctx.fillText('烤红薯 / 冰美式 / 防脱发符 / 摸鱼鱼', cardX + 48, cardY + 206);
  ctx.fillText('无需注册 · 悄悄话锁定到平安夜拆封', cardX + 48, cardY + 250);

  ctx.fillStyle = '#972620';
  ctx.font = '600 24px "Noto Serif SC", sans-serif';
  ctx.fillText('长按识别右侧二维码 ▸', cardX + 48, cardY + 304);

  // Right QR code inside white stamp box
  const qrDataUrl = await QRCode.toDataURL(shareUrl, {
    width: 240,
    margin: 1,
    color: { dark: '#1a2f26', light: '#ffffff' },
  });
  const qrImg = await loadImage(qrDataUrl);
  const qrSize = 236;
  const qrX = cardX + cardW - qrSize - 46;
  const qrY = cardY + (cardH - qrSize) / 2;

  ctx.fillStyle = '#ffffff';
  drawRoundedRect(ctx, qrX - 10, qrY - 10, qrSize + 20, qrSize + 20, 18);
  ctx.fill();
  ctx.strokeStyle = 'rgba(42, 29, 23, 0.16)';
  ctx.lineWidth = 2;
  ctx.stroke();
  ctx.drawImage(qrImg, qrX, qrY, qrSize, qrSize);

  return canvas.toDataURL('image/png');
}

/**
 * Generates the Christmas Day "2026 圣诞收获成分签" viral share card (1080x1600)
 */
export async function generateReportPoster(
  tree: TreeInfo,
  ornaments: OrnamentItem[],
  shareUrl: string
): Promise<string> {
  const W = 1080;
  const H = 1600;
  const canvas = document.createElement('canvas');
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext('2d')!;

  const grad = ctx.createLinearGradient(0, 0, W, H);
  grad.addColorStop(0, '#0f261e');
  grad.addColorStop(1, '#1d1411');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, W, H);

  // Cream main editorial receipt card
  const pad = 64;
  drawRoundedRect(ctx, pad, pad, W - pad * 2, H - pad * 2, 36);
  ctx.fillStyle = '#faf3e6';
  ctx.fill();

  ctx.strokeStyle = '#c63b32';
  ctx.lineWidth = 3;
  drawRoundedRect(ctx, pad + 20, pad + 20, W - (pad + 20) * 2, H - (pad + 20) * 2, 26);
  ctx.stroke();

  ctx.textAlign = 'center';
  ctx.fillStyle = '#c63b32';
  ctx.font = '600 26px "JetBrains Mono", monospace';
  ctx.fillText('2026 CHRISTMAS REPORT · 圣诞成分签', W / 2, 168);

  ctx.fillStyle = '#2a1d17';
  ctx.font = '700 54px "Noto Serif SC", serif';
  ctx.fillText(`${tree.ownerName}的圣诞收获报告`, W / 2, 246);

  // Tally ornaments
  const counts = new Map<string, number>();
  for (const o of ornaments) {
    counts.set(o.ornamentType, (counts.get(o.ornamentType) || 0) + 1);
  }
  const ranked = [...counts.entries()].sort((a, b) => b[1] - a[1]);
  const topIds = ranked.slice(0, 3).map(([id]) => id);

  // Determine fun personality title
  let persona = '冬日温柔收藏家';
  let subtitle = '每一枚挂件里，都藏着今年有人惦记你的证据';
  const has = (id: string) => (counts.get(id) || 0) > 0;
  if ((counts.get('americano') || 0) + (counts.get('lazyfish') || 0) + (counts.get('haircharm') || 0) >= 2) {
    persona = '年度硬核续命冠军';
    subtitle = '左手冰美式右手防脱发符，带薪摸鱼也要闪闪发光';
  } else if ((counts.get('koi') || 0) + (counts.get('yuanbao') || 0) >= 2) {
    persona = '2027 锦鲤开挂天选之子';
    subtitle = '暴富元宝与圣诞锦鲤齐飞，新年好运挡都挡不住';
  } else if ((counts.get('sweetpotato') || 0) + (counts.get('santacat') || 0) + (counts.get('hotcocoa') || 0) >= 2) {
    persona = '冬日暖烘烘小太阳';
    subtitle = '像流蜜烤红薯和打盹橘猫一样，走到哪都让人觉得安心';
  }

  // Persona Stamp Banner
  drawRoundedRect(ctx, 130, 294, W - 260, 176, 24);
  ctx.fillStyle = '#153227';
  ctx.fill();
  ctx.fillStyle = '#f7d683';
  ctx.font = '700 52px "Noto Serif SC", serif';
  ctx.fillText(`「${persona}」`, W / 2, 378);
  ctx.fillStyle = 'rgba(250, 243, 230, 0.85)';
  ctx.font = '500 26px "Noto Serif SC", sans-serif';
  ctx.fillText(subtitle, W / 2, 434);

  // Stats row
  const anonCount = ornaments.filter((o) => o.isAnonymous).length;
  const stats = [
    { label: '收到挂件总数', value: `${ornaments.length} 枚` },
    { label: '神秘匿名留言', value: `${anonCount} 条` },
    { label: '解锁独特挂件', value: `${counts.size} / 18` },
  ];
  stats.forEach((st, i) => {
    const bw = 270;
    const bx = 120 + i * 285;
    const by = 516;
    drawRoundedRect(ctx, bx, by, bw, 136, 20);
    ctx.fillStyle = '#efe2cc';
    ctx.fill();
    ctx.fillStyle = '#c63b32';
    ctx.font = '700 44px "JetBrains Mono", serif';
    ctx.fillText(st.value, bx + bw / 2, by + 68);
    ctx.fillStyle = '#5c4638';
    ctx.font = '500 24px "Noto Serif SC", sans-serif';
    ctx.fillText(st.label, bx + bw / 2, by + 112);
  });

  // Top 3 Ornaments Showcase
  ctx.fillStyle = '#2a1d17';
  ctx.font = '700 34px "Noto Serif SC", serif';
  ctx.fillText('— 今年最受欢迎的圣诞挂件 —', W / 2, 734);

  const showIds = topIds.length > 0 ? topIds : ['sweetpotato', 'lazyfish', 'bell'];
  for (let i = 0; i < showIds.length; i++) {
    const def = getOrnament(showIds[i]);
    const cnt = counts.get(showIds[i]) || 0;
    const cx = 240 + i * 300;
    const cy = 890;

    ctx.beginPath();
    ctx.arc(cx, cy, 108, 0, Math.PI * 2);
    ctx.fillStyle = '#153227';
    ctx.fill();

    try {
      const img = await loadImage(def.image);
      ctx.drawImage(img, cx - 86, cy - 86, 172, 172);
    } catch {
      // ignore
    }

    ctx.fillStyle = '#2a1d17';
    ctx.font = '700 30px "Noto Serif SC", serif';
    ctx.fillText(def.name, cx, cy + 148);

    ctx.fillStyle = '#c63b32';
    ctx.font = '600 24px "JetBrains Mono", sans-serif';
    ctx.fillText(cnt > 0 ? `× ${cnt}` : def.tag, cx, cy + 186);
  }

  // Bottom QR bar
  const qrUrl = await QRCode.toDataURL(shareUrl, {
    width: 210,
    margin: 1,
    color: { dark: '#153227', light: '#ffffff' },
  });
  const qrImg = await loadImage(qrUrl);

  drawRoundedRect(ctx, 120, 1170, W - 240, 290, 26);
  ctx.fillStyle = '#153227';
  ctx.fill();

  ctx.textAlign = 'left';
  ctx.fillStyle = '#f7d683';
  ctx.font = '700 38px "Noto Serif SC", serif';
  ctx.fillText('冬日圣诞工坊 · 2026', 168, 1258);
  ctx.fillStyle = '#faf3e6';
  ctx.font = '500 28px "Noto Serif SC", sans-serif';
  ctx.fillText('扫码围观这棵圣诞树', 168, 1316);
  ctx.fillText('或者 5 秒领一棵属于你的树 🎄', 168, 1362);
  ctx.fillStyle = 'rgba(247, 214, 131, 0.78)';
  ctx.font = '500 22px "JetBrains Mono", monospace';
  ctx.fillText('XMAS.VOCABFAN.ONLINE', 168, 1418);

  ctx.fillStyle = '#ffffff';
  drawRoundedRect(ctx, W - 168 - 224, 1204, 224, 224, 16);
  ctx.fill();
  ctx.drawImage(qrImg, W - 168 - 214, 1214, 204, 204);

  return canvas.toDataURL('image/png');
}
