import { jsPDF } from 'jspdf';
import QRCode from 'qrcode';

export type RisoMode = 'riso-halftone' | 'atkinson-1bit' | 'floyd-1bit' | 'bayer-1bit';
export type PrintLayout = 'quarter-fold' | 'dual-a6' | 'digital-card';

export interface RisoPalette {
  id: string;
  name: string;
  desc: string;
  paper: [number, number, number];
  paperHex: string;
  inkA: [number, number, number]; // Warm / highlight-mid spot ink
  inkAHex: string;
  inkB: [number, number, number]; // Deep / shadow spot ink
  inkBHex: string;
}

export const RISO_PALETTES: RisoPalette[] = [
  {
    id: 'christmas',
    name: '荧光红 × 松柏绿',
    desc: '经典圣诞孔版双色',
    paper: [251, 245, 232],
    paperHex: '#fbf5e8',
    inkA: [224, 56, 62],
    inkAHex: '#e0383e',
    inkB: [20, 92, 72],
    inkBHex: '#145c48',
  },
  {
    id: 'retro-blue',
    name: '朱红 × 普鲁士蓝',
    desc: '独立书店复古画报',
    paper: [248, 242, 228],
    paperHex: '#f8f2e4',
    inkA: [222, 68, 54],
    inkAHex: '#de4436',
    inkB: [27, 62, 114],
    inkBHex: '#1b3e72',
  },
  {
    id: 'hearth-gold',
    name: '砖红 × 芥末暖金',
    desc: '温暖壁炉节日感',
    paper: [252, 246, 233],
    paperHex: '#fcf6e9',
    inkA: [212, 148, 36],
    inkAHex: '#d49424',
    inkB: [178, 45, 38],
    inkBHex: '#b22d26',
  },
  {
    id: 'bw-laser',
    name: '炭黑单色（2毛黑白打）',
    desc: '黑白激光打印封神版',
    paper: [252, 250, 246],
    paperHex: '#fcfaf6',
    inkA: [28, 28, 28],
    inkAHex: '#1c1c1c',
    inkB: [22, 22, 22],
    inkBHex: '#161616',
  },
  {
    id: 'red-black',
    name: '圣诞红 × 炭黑',
    desc: '法式杂志双色版画',
    paper: [250, 245, 236],
    paperHex: '#faf5ec',
    inkA: [216, 48, 48],
    inkAHex: '#d83030',
    inkB: [30, 34, 38],
    inkBHex: '#1e2226',
  },
];

export interface RisoSettings {
  mode: RisoMode;
  paletteId: string;
  layout: PrintLayout;
  dotScale: number; // 1 (fine) .. 6 (chunky)
  misregister: number; // 0 .. 5 px offset between ink plates
  contrast: number; // -35 .. +45
  grain: number; // 0 .. 30
  headline: string;
  yearTag: string;
  caption: string;
  signature: string;
  treeQrUrl: string; // optional back-cover QR linking to user's Christmas tree
}

export const DEFAULT_RISO_SETTINGS: RisoSettings = {
  mode: 'riso-halftone',
  paletteId: 'christmas',
  layout: 'quarter-fold',
  dotScale: 3,
  misregister: 2.5,
  contrast: 12,
  grain: 12,
  headline: 'MERRY CHRISTMAS',
  yearTag: 'DEC 2026',
  caption: '愿你这个冬天，有热可可、初雪和想见的人。',
  signature: 'FROM A FRIEND',
  treeQrUrl: '',
};

const BAYER_4X4 = [
  [0, 8, 2, 10],
  [12, 4, 14, 6],
  [3, 11, 1, 9],
  [15, 7, 13, 5],
];

function clamp255(v: number): number {
  return v < 0 ? 0 : v > 255 ? 255 : v;
}

function getPalette(id: string): RisoPalette {
  return RISO_PALETTES.find((p) => p.id === id) ?? RISO_PALETTES[0];
}

function drawCoverCrop(
  ctx: CanvasRenderingContext2D,
  img: HTMLImageElement,
  targetW: number,
  targetH: number
) {
  const ir = img.naturalWidth / img.naturalHeight;
  const tr = targetW / targetH;
  let sx = 0;
  let sy = 0;
  let sw = img.naturalWidth;
  let sh = img.naturalHeight;
  if (ir > tr) {
    sw = img.naturalHeight * tr;
    sx = (img.naturalWidth - sw) / 2;
  } else {
    sh = img.naturalWidth / tr;
    sy = (img.naturalHeight - sh) / 2;
  }
  ctx.drawImage(img, sx, sy, sw, sh, 0, 0, targetW, targetH);
}

/**
 * Processes an input HTMLImageElement into an authentic Risograph duotone halftone
 * or crisp 1-bit Atkinson / Floyd-Steinberg / Bayer artwork canvas.
 */
export function processArtworkCanvas(
  sourceImg: HTMLImageElement,
  outW: number,
  outH: number,
  settings: RisoSettings
): HTMLCanvasElement {
  const palette = getPalette(settings.paletteId);
  const out = document.createElement('canvas');
  out.width = outW;
  out.height = outH;
  const ctx = out.getContext('2d')!;

  const contrastFactor = Math.pow((100 + settings.contrast) / 100, 1.35);

  if (settings.mode === 'riso-halftone') {
    // 1. Sample source at working resolution
    const work = document.createElement('canvas');
    work.width = outW;
    work.height = outH;
    const wCtx = work.getContext('2d')!;
    drawCoverCrop(wCtx, sourceImg, outW, outH);
    const srcData = wCtx.getImageData(0, 0, outW, outH).data;

    // Fill warm paper base
    ctx.fillStyle = palette.paperHex;
    ctx.fillRect(0, 0, outW, outH);

    // Resolution-normalized halftone cell pitch so 300 DPI PDF matches preview look!
    const pitch = Math.max(4, Math.round((outW / 520) * (3.2 + settings.dotScale * 1.45)));
    const misPx = Math.round((outW / 520) * settings.misregister * 1.35);

    const drawPlate = (
      angleDeg: number,
      inkHex: string,
      offsetX: number,
      offsetY: number,
      sampleFn: (r: number, g: number, b: number, lum: number) => number
    ) => {
      const plate = document.createElement('canvas');
      plate.width = outW;
      plate.height = outH;
      const pCtx = plate.getContext('2d')!;
      pCtx.fillStyle = inkHex;

      const rad = (angleDeg * Math.PI) / 180;
      const cos = Math.cos(rad);
      const sin = Math.sin(rad);
      const cx = outW / 2;
      const cy = outH / 2;
      const diag = Math.ceil(Math.hypot(outW, outH) / 2) + pitch * 2;

      for (let gy = -diag; gy <= diag; gy += pitch) {
        for (let gx = -diag; gx <= diag; gx += pitch) {
          const x = Math.round(cx + gx * cos - gy * sin);
          const y = Math.round(cy + gx * sin + gy * cos);
          if (x < 0 || x >= outW || y < 0 || y >= outH) continue;

          const idx = (y * outW + x) * 4;
          const r = srcData[idx];
          const g = srcData[idx + 1];
          const b = srcData[idx + 2];
          let lum = (0.299 * r + 0.587 * g + 0.114 * b) / 255;
          lum = Math.max(0, Math.min(1, (lum - 0.5) * contrastFactor + 0.5));

          const density = sampleFn(r / 255, g / 255, b / 255, lum);
          if (density <= 0.04) continue;

          const radius = Math.sqrt(Math.min(1, density)) * pitch * 0.56;
          pCtx.beginPath();
          pCtx.arc(x + offsetX, y + offsetY, radius, 0, Math.PI * 2);
          pCtx.fill();
        }
      }

      ctx.save();
      ctx.globalCompositeOperation = 'multiply';
      ctx.globalAlpha = 0.92;
      ctx.drawImage(plate, 0, 0);
      ctx.restore();
    };

    // Plate A (Warm/Red ink at 15° with subtle misregistration shift)
    drawPlate(15, palette.inkAHex, misPx, -Math.round(misPx * 0.65), (r, g, b, lum) => {
      const warmth = Math.max(0, r - (g + b) * 0.42);
      const midTone = Math.max(0, 1 - lum * 1.08);
      return Math.min(1, midTone * 0.72 + warmth * 0.85);
    });

    // Plate B (Deep/Green-Blue shadow ink at 75° — classic 60° screen separation avoids moiré!)
    drawPlate(75, palette.inkBHex, -Math.round(misPx * 0.5), Math.round(misPx * 0.5), (r, g, b, lum) => {
      const coolness = Math.max(0, (g * 0.55 + b * 0.45) - r * 0.55);
      const shadow = Math.max(0, (0.78 - lum) * 1.38);
      return Math.min(1, shadow * 0.88 + coolness * 0.65);
    });

    // Subtle analog paper fiber grain
    if (settings.grain > 0) {
      const imgData = ctx.getImageData(0, 0, outW, outH);
      const d = imgData.data;
      const amp = settings.grain * 0.9;
      let seed = 1337;
      for (let i = 0; i < d.length; i += 4) {
        seed = (seed * 16807) % 2147483647;
        const n = ((seed / 2147483647) - 0.5) * amp;
        d[i] = clamp255(d[i] + n);
        d[i + 1] = clamp255(d[i + 1] + n);
        d[i + 2] = clamp255(d[i + 2] + n);
      }
      ctx.putImageData(imgData, 0, 0);
    }

    return out;
  }

  // 2. Crisp 1-Bit Error Diffusion / Ordered Bayer Dithering (Atkinson / Floyd-Steinberg / Bayer)
  const pixelStep = Math.max(1, Math.round((outW / 440) * (0.7 + settings.dotScale * 0.45)));
  const gw = Math.max(40, Math.round(outW / pixelStep));
  const gh = Math.max(40, Math.round(outH / pixelStep));

  const small = document.createElement('canvas');
  small.width = gw;
  small.height = gh;
  const sCtx = small.getContext('2d')!;
  drawCoverCrop(sCtx, sourceImg, gw, gh);
  const src = sCtx.getImageData(0, 0, gw, gh);
  const data = src.data;

  const gray = new Float32Array(gw * gh);
  for (let i = 0; i < gw * gh; i++) {
    const r = data[i * 4];
    const g = data[i * 4 + 1];
    const b = data[i * 4 + 2];
    const lum = (0.299 * r + 0.587 * g + 0.114 * b) / 255;
    gray[i] = clamp255(((lum - 0.5) * contrastFactor + 0.5) * 255);
  }

  const outBits = new Uint8Array(gw * gh);

  if (settings.mode === 'bayer-1bit') {
    for (let y = 0; y < gh; y++) {
      for (let x = 0; x < gw; x++) {
        const threshold = ((BAYER_4X4[y & 3][x & 3] + 0.5) / 16) * 255;
        outBits[y * gw + x] = gray[y * gw + x] < threshold ? 1 : 0;
      }
    }
  } else if (settings.mode === 'atkinson-1bit') {
    // Classic Macintosh Atkinson dithering (6/8 error diffusion -> clean airy highlights!)
    for (let y = 0; y < gh; y++) {
      for (let x = 0; x < gw; x++) {
        const idx = y * gw + x;
        const oldVal = gray[idx];
        const newVal = oldVal < 128 ? 0 : 255;
        outBits[idx] = newVal === 0 ? 1 : 0;
        const err = (oldVal - newVal) / 8;
        if (x + 1 < gw) gray[idx + 1] += err;
        if (x + 2 < gw) gray[idx + 2] += err;
        if (y + 1 < gh) {
          if (x - 1 >= 0) gray[idx + gw - 1] += err;
          gray[idx + gw] += err;
          if (x + 1 < gw) gray[idx + gw + 1] += err;
        }
        if (y + 2 < gh) {
          gray[idx + gw * 2] += err;
        }
      }
    }
  } else {
    // Floyd-Steinberg error diffusion
    for (let y = 0; y < gh; y++) {
      for (let x = 0; x < gw; x++) {
        const idx = y * gw + x;
        const oldVal = gray[idx];
        const newVal = oldVal < 128 ? 0 : 255;
        outBits[idx] = newVal === 0 ? 1 : 0;
        const err = oldVal - newVal;
        if (x + 1 < gw) gray[idx + 1] += (err * 7) / 16;
        if (y + 1 < gh) {
          if (x - 1 >= 0) gray[idx + gw - 1] += (err * 3) / 16;
          gray[idx + gw] += (err * 5) / 16;
          if (x + 1 < gw) gray[idx + gw + 1] += (err * 1) / 16;
        }
      }
    }
  }

  // Paint 1-bit dots in selected Riso ink onto paper color
  const ink = palette.inkB;
  const paper = palette.paper;
  for (let i = 0; i < gw * gh; i++) {
    const c = outBits[i] ? ink : paper;
    data[i * 4] = c[0];
    data[i * 4 + 1] = c[1];
    data[i * 4 + 2] = c[2];
    data[i * 4 + 3] = 255;
  }
  sCtx.putImageData(src, 0, 0);

  ctx.imageSmoothingEnabled = false;
  ctx.drawImage(small, 0, 0, outW, outH);
  return out;
}

function loadImage(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => resolve(img);
    img.onerror = reject;
    img.src = src;
  });
}

function drawFrontCoverPanel(
  ctx: CanvasRenderingContext2D,
  artCanvas: HTMLCanvasElement,
  x: number,
  y: number,
  w: number,
  h: number,
  settings: RisoSettings,
  palette: RisoPalette
) {
  ctx.save();
  ctx.translate(x, y);

  const margin = Math.round(w * 0.085);
  const topBarH = Math.round(h * 0.07);
  const footerH = Math.round(h * 0.21);
  const artW = w - margin * 2;
  const artH = h - margin - topBarH - footerH;

  // Clean top meta line
  ctx.fillStyle = palette.inkBHex;
  ctx.font = `600 ${Math.round(w * 0.026)}px "JetBrains Mono", monospace`;
  ctx.textAlign = 'left';
  ctx.fillText('NOEL EDITION', margin, margin + Math.round(topBarH * 0.45));
  ctx.textAlign = 'right';
  ctx.fillStyle = palette.inkAHex;
  ctx.fillText(settings.yearTag || 'DEC 2026', w - margin, margin + Math.round(topBarH * 0.45));

  // Hairline rule
  ctx.strokeStyle = palette.inkBHex;
  ctx.globalAlpha = 0.28;
  ctx.lineWidth = Math.max(1, Math.round(w * 0.002));
  ctx.beginPath();
  ctx.moveTo(margin, margin + Math.round(topBarH * 0.72));
  ctx.lineTo(w - margin, margin + Math.round(topBarH * 0.72));
  ctx.stroke();
  ctx.globalAlpha = 1;

  // Processed Riso / 1-bit Artwork
  const artY = margin + topBarH;
  ctx.drawImage(artCanvas, margin, artY, artW, artH);

  // Subtle editorial border around artwork
  ctx.strokeStyle = palette.inkBHex;
  ctx.globalAlpha = 0.25;
  ctx.strokeRect(margin, artY, artW, artH);
  ctx.globalAlpha = 1;

  // Bottom typography
  const textStart = artY + artH + Math.round(h * 0.048);
  ctx.textAlign = 'center';
  ctx.fillStyle = palette.inkAHex;
  ctx.font = `700 ${Math.round(w * 0.062)}px "Cormorant Garamond", "Noto Serif SC", serif`;
  ctx.fillText(settings.headline || 'MERRY CHRISTMAS', w / 2, textStart);

  ctx.fillStyle = palette.inkBHex;
  ctx.font = `500 ${Math.round(w * 0.031)}px "Noto Serif SC", serif`;
  const cap = settings.caption.slice(0, 28);
  ctx.fillText(cap, w / 2, textStart + Math.round(h * 0.052));

  // Tiny registration crosshairs at bottom corners (authentic Riso print detail!)
  const markSize = Math.round(w * 0.014);
  ctx.strokeStyle = palette.inkAHex;
  ctx.globalAlpha = 0.55;
  for (const mx of [margin + markSize, w - margin - markSize]) {
    const my = h - margin * 0.65;
    ctx.beginPath();
    ctx.moveTo(mx - markSize, my);
    ctx.lineTo(mx + markSize, my);
    ctx.moveTo(mx, my - markSize);
    ctx.lineTo(mx, my + markSize);
    ctx.stroke();
  }

  ctx.restore();
}

/**
 * Renders full print sheet (or preview scale) for Quarter-Fold A4, Dual A6, or Digital Card.
 * @param dpiScale 1.0 = full 300 DPI print resolution (2480x3508 A4); 0.36 = fast crisp live preview
 */
export async function renderPrintSheet(
  sourceImg: HTMLImageElement,
  settings: RisoSettings,
  dpiScale = 0.36
): Promise<HTMLCanvasElement> {
  const palette = getPalette(settings.paletteId);

  if (settings.layout === 'digital-card') {
    const W = Math.round(1200 * Math.min(1, dpiScale * 2.2));
    const H = Math.round(1600 * Math.min(1, dpiScale * 2.2));
    const canvas = document.createElement('canvas');
    canvas.width = W;
    canvas.height = H;
    const ctx = canvas.getContext('2d')!;
    ctx.fillStyle = palette.paperHex;
    ctx.fillRect(0, 0, W, H);

    const art = processArtworkCanvas(sourceImg, Math.round(W * 0.83), Math.round(H * 0.64), settings);
    drawFrontCoverPanel(ctx, art, 0, 0, W, H, settings, palette);
    return canvas;
  }

  // Standard ISO A4 Portrait @ 300 DPI = 2480 x 3508 px
  const W = Math.round(2480 * dpiScale);
  const H = Math.round(3508 * dpiScale);
  const canvas = document.createElement('canvas');
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = palette.paperHex;
  ctx.fillRect(0, 0, W, H);

  const halfW = Math.round(W / 2);
  const halfH = Math.round(H / 2);

  if (settings.layout === 'quarter-fold') {
    // Build processed artwork once for bottom-right Front Cover panel
    const artW = Math.round(halfW * 0.83);
    const artH = Math.round(halfH * 0.635);
    const artCanvas = processArtworkCanvas(sourceImg, artW, artH, settings);

    // 1. BOTTOM-RIGHT QUADRANT: Front Cover (right-side up!)
    drawFrontCoverPanel(ctx, artCanvas, halfW, halfH, halfW, halfH, settings, palette);

    // 2. BOTTOM-LEFT QUADRANT: Back Cover (right-side up!)
    ctx.save();
    ctx.translate(0, halfH);
    ctx.textAlign = 'center';

    // Vintage postage stamp outline box
    const stampW = Math.round(halfW * 0.44);
    const stampH = Math.round(halfH * 0.24);
    const stampX = Math.round((halfW - stampW) / 2);
    const stampY = Math.round(halfH * 0.22);
    ctx.strokeStyle = palette.inkAHex;
    ctx.globalAlpha = 0.45;
    ctx.lineWidth = Math.max(1.5, Math.round(halfW * 0.003));
    ctx.setLineDash([Math.round(halfW * 0.012), Math.round(halfW * 0.01)]);
    ctx.strokeRect(stampX, stampY, stampW, stampH);
    ctx.setLineDash([]);
    ctx.globalAlpha = 1;

    ctx.fillStyle = palette.inkAHex;
    ctx.font = `700 ${Math.round(halfW * 0.04)}px "Cormorant Garamond", serif`;
    ctx.fillText('WINTER EDITION', halfW / 2, stampY + Math.round(stampH * 0.42));
    ctx.fillStyle = palette.inkBHex;
    ctx.font = `500 ${Math.round(halfW * 0.026)}px "JetBrains Mono", monospace`;
    ctx.fillText(settings.yearTag || 'DEC 2026', halfW / 2, stampY + Math.round(stampH * 0.68));

    // Optional Tree QR code on Back Cover (Online ↔ Offline Viral Loop!)
    if (settings.treeQrUrl.trim()) {
      try {
        const qrSize = Math.round(halfW * 0.28);
        const qrData = await QRCode.toDataURL(settings.treeQrUrl.trim(), {
          width: qrSize,
          margin: 1,
          color: { dark: palette.inkBHex, light: palette.paperHex },
        });
        const qrImg = await loadImage(qrData);
        const qx = Math.round((halfW - qrSize) / 2);
        const qy = Math.round(halfH * 0.52);
        ctx.drawImage(qrImg, qx, qy, qrSize, qrSize);
        ctx.fillStyle = palette.inkBHex;
        ctx.font = `500 ${Math.round(halfW * 0.025)}px "Noto Serif SC", serif`;
        ctx.fillText('扫码来装饰我的圣诞树 🎄', halfW / 2, qy + qrSize + Math.round(halfH * 0.035));
      } catch {
        // ignore QR error
      }
    } else {
      ctx.fillStyle = palette.inkBHex;
      ctx.globalAlpha = 0.72;
      ctx.font = `500 ${Math.round(halfW * 0.03)}px "Noto Serif SC", serif`;
      ctx.fillText(settings.signature || 'FROM A FRIEND', halfW / 2, Math.round(halfH * 0.66));
      ctx.globalAlpha = 1;
    }

    ctx.fillStyle = palette.inkBHex;
    ctx.globalAlpha = 0.45;
    ctx.font = `500 ${Math.round(halfW * 0.021)}px "JetBrains Mono", monospace`;
    ctx.fillText('CHRISTMAS ATELIER · RISO PRINT', halfW / 2, Math.round(halfH * 0.89));
    ctx.restore();

    // 3. TOP-RIGHT QUADRANT (rotated 180° -> becomes Inside-Left when folded!)
    ctx.save();
    ctx.translate(W, halfH);
    ctx.rotate(Math.PI);
    ctx.textAlign = 'center';
    ctx.fillStyle = palette.inkAHex;
    ctx.font = `600 ${Math.round(halfW * 0.048)}px "Cormorant Garamond", serif`;
    ctx.fillText('✦', halfW / 2, Math.round(halfH * 0.42));
    ctx.fillStyle = palette.inkBHex;
    ctx.font = `500 ${Math.round(halfW * 0.032)}px "Noto Serif SC", serif`;
    ctx.fillText('一张可以亲手递出去的圣诞卡', halfW / 2, Math.round(halfH * 0.51));
    ctx.globalAlpha = 0.6;
    ctx.font = `400 ${Math.round(halfW * 0.024)}px "JetBrains Mono", monospace`;
    ctx.fillText('MAY YOUR DAYS BE MERRY & BRIGHT', halfW / 2, Math.round(halfH * 0.57));
    ctx.restore();

    // 4. TOP-LEFT QUADRANT (rotated 180° -> becomes Inside-Right handwriting area!)
    ctx.save();
    ctx.translate(halfW, halfH);
    ctx.rotate(Math.PI);
    const padX = Math.round(halfW * 0.13);
    ctx.textAlign = 'left';
    ctx.fillStyle = palette.inkAHex;
    ctx.font = `600 ${Math.round(halfW * 0.034)}px "Cormorant Garamond", serif`;
    ctx.fillText('Dear ______________________ ,', padX, Math.round(halfH * 0.22));

    // Clean dotted stationery lines for handwritten wishes
    ctx.strokeStyle = palette.inkBHex;
    ctx.globalAlpha = 0.25;
    ctx.lineWidth = Math.max(1, Math.round(halfW * 0.002));
    ctx.setLineDash([Math.round(halfW * 0.008), Math.round(halfW * 0.01)]);
    for (let li = 0; li < 7; li++) {
      const ly = Math.round(halfH * (0.31 + li * 0.072));
      ctx.beginPath();
      ctx.moveTo(padX, ly);
      ctx.lineTo(halfW - padX, ly);
      ctx.stroke();
    }
    ctx.setLineDash([]);
    ctx.globalAlpha = 0.85;
    ctx.textAlign = 'right';
    ctx.fillStyle = palette.inkBHex;
    ctx.font = `500 ${Math.round(halfW * 0.03)}px "Noto Serif SC", serif`;
    ctx.fillText(settings.signature || 'FROM A FRIEND', halfW - padX, Math.round(halfH * 0.84));
    ctx.restore();

    // 5. Crisp Dashed Fold Guides along center crosshairs
    ctx.save();
    ctx.strokeStyle = palette.inkBHex;
    ctx.globalAlpha = 0.35;
    ctx.lineWidth = Math.max(1, Math.round(W * 0.0012));
    ctx.setLineDash([Math.round(W * 0.01), Math.round(W * 0.01)]);
    ctx.beginPath();
    ctx.moveTo(0, halfH);
    ctx.lineTo(W, halfH);
    ctx.moveTo(halfW, 0);
    ctx.lineTo(halfW, H);
    ctx.stroke();
    ctx.setLineDash([]);

    // Small fold instruction whisper along center fold line
    ctx.fillStyle = palette.inkAHex;
    ctx.globalAlpha = 0.6;
    ctx.font = `500 ${Math.round(W * 0.012)}px "Noto Serif SC", sans-serif`;
    ctx.textAlign = 'left';
    ctx.fillText('┄ 沿此虚线上下对折（画面朝外）', Math.round(W * 0.03), halfH - Math.round(W * 0.008));
    ctx.restore();

    return canvas;
  }

  // Layout 2: Dual A6 Postcards on single A4 sheet (stacked top & bottom -> cut middle!)
  const cardW = Math.round(W * 0.84);
  const cardH = Math.round(H * 0.44);
  const cardX = Math.round((W - cardW) / 2);
  const topY = Math.round(H * 0.04);
  const botY = Math.round(H * 0.52);

  const artCanvas = processArtworkCanvas(
    sourceImg,
    Math.round(cardW * 0.83),
    Math.round(cardH * 0.635),
    settings
  );

  for (const cy of [topY, botY]) {
    drawFrontCoverPanel(ctx, artCanvas, cardX, cy, cardW, cardH, settings, palette);
    // Corner crop marks
    ctx.save();
    ctx.strokeStyle = palette.inkBHex;
    ctx.globalAlpha = 0.5;
    ctx.lineWidth = Math.max(1, Math.round(W * 0.0014));
    const tick = Math.round(W * 0.018);
    const corners = [
      [cardX, cy, -1, -1],
      [cardX + cardW, cy, 1, -1],
      [cardX, cy + cardH, -1, 1],
      [cardX + cardW, cy + cardH, 1, 1],
    ];
    for (const [cx, py, dx, dy] of corners) {
      ctx.beginPath();
      ctx.moveTo(cx + dx * 6, py);
      ctx.lineTo(cx + dx * (6 + tick), py);
      ctx.moveTo(cx, py + dy * 6);
      ctx.lineTo(cx, py + dy * (6 + tick));
      ctx.stroke();
    }
    ctx.restore();
  }

  // Middle cut guide line
  ctx.save();
  ctx.strokeStyle = palette.inkAHex;
  ctx.globalAlpha = 0.45;
  ctx.setLineDash([Math.round(W * 0.012), Math.round(W * 0.01)]);
  ctx.beginPath();
  ctx.moveTo(0, halfH);
  ctx.lineTo(W, halfH);
  ctx.stroke();
  ctx.restore();

  return canvas;
}

export async function exportRisoA4Pdf(sourceImg: HTMLImageElement, settings: RisoSettings) {
  const highRes = await renderPrintSheet(sourceImg, settings, 1.0);
  const dataUrl = highRes.toDataURL('image/jpeg', 0.94);

  const pdf = new jsPDF({
    orientation: 'portrait',
    unit: 'mm',
    format: 'a4',
    compress: true,
  });
  pdf.addImage(dataUrl, 'JPEG', 0, 0, 210, 297);
  pdf.save(`圣诞Riso贺卡-A4打印稿-${settings.layout}.pdf`);
}
