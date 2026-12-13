import * as THREE from 'three';

/**
 * Generates a warm cozy Christmas studio equirectangular environment texture
 * and compiles it via PMREMGenerator for lifelike glass, brass, and walnut reflections.
 */
export function createStudioEnvMap(renderer: THREE.WebGLRenderer): THREE.Texture {
  const w = 1024;
  const h = 512;
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  const ctx = c.getContext('2d')!;

  // Deep wintry midnight studio gradient
  const bg = ctx.createLinearGradient(0, 0, 0, h);
  bg.addColorStop(0, '#0d1b2d');
  bg.addColorStop(0.42, '#182b40');
  bg.addColorStop(0.55, '#2b2019');
  bg.addColorStop(1, '#120b08');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, w, h);

  // Curved arched warm studio window light (creates lifelike soft window reflection on glass dome!)
  const drawSoftWindow = (cx: number, cy: number, rw: number, rh: number, color: string, alpha: number) => {
    ctx.save();
    ctx.globalAlpha = alpha;
    const g = ctx.createRadialGradient(cx, cy, rw * 0.1, cx, cy, Math.max(rw, rh));
    g.addColorStop(0, color);
    g.addColorStop(0.55, color);
    g.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.ellipse(cx, cy, rw, rh, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  };

  // Main upper-left key window reflection (soft arched multi-pane glow)
  drawSoftWindow(255, 145, 115, 78, '#fff7e8', 0.95);
  // Subtle mullion crossbars inside window reflection so the glass looks like a real room!
  ctx.fillStyle = 'rgba(20, 34, 52, 0.55)';
  ctx.fillRect(250, 75, 10, 140);
  ctx.fillRect(160, 140, 190, 9);

  // Secondary warm fireplace/lamp fill reflection on right
  drawSoftWindow(760, 185, 95, 68, '#ffcf88', 0.78);
  // Soft cool moonlit zenith bounce
  drawSoftWindow(512, 55, 220, 48, '#a7ceff', 0.42);

  // Warm golden Christmas fairy-light bokeh dots around horizon
  for (let i = 0; i < 36; i++) {
    const bx = ((i * 89 + 41) % w);
    const by = 110 + ((i * 53) % 190);
    const br = 8 + (i % 5) * 6;
    drawSoftWindow(bx, by, br, br, i % 3 === 0 ? '#ffe5a3' : '#ffba66', 0.45);
  }

  const equirect = new THREE.CanvasTexture(c);
  equirect.mapping = THREE.EquirectangularReflectionMapping;
  equirect.colorSpace = THREE.SRGBColorSpace;

  const pmrem = new THREE.PMREMGenerator(renderer);
  pmrem.compileEquirectangularShader();
  const envRT = pmrem.fromEquirectangular(equirect);
  equirect.dispose();
  pmrem.dispose();
  return envRT.texture;
}

/** Rich turned walnut wood grain textures (diffuse + bump) */
export function createWalnutTextures(): { map: THREE.CanvasTexture; bumpMap: THREE.CanvasTexture } {
  const w = 512;
  const h = 512;
  const diffC = document.createElement('canvas');
  diffC.width = w;
  diffC.height = h;
  const dCtx = diffC.getContext('2d')!;

  const bumpC = document.createElement('canvas');
  bumpC.width = w;
  bumpC.height = h;
  const bCtx = bumpC.getContext('2d')!;

  dCtx.fillStyle = '#4a2614';
  dCtx.fillRect(0, 0, w, h);
  bCtx.fillStyle = '#808080';
  bCtx.fillRect(0, 0, w, h);

  // Flowing organic walnut fibers
  for (let y = 0; y < h; y++) {
    const wave = Math.sin(y * 0.045) * 14 + Math.sin(y * 0.13) * 5;
    const tone = Math.sin((y + wave) * 0.16) * 0.5 + 0.5;
    const r = Math.round(58 + tone * 46);
    const g = Math.round(28 + tone * 26);
    const b = Math.round(14 + tone * 14);
    dCtx.fillStyle = `rgb(${r},${g},${b})`;
    dCtx.fillRect(0, y, w, 1.5);

    const bv = Math.round(105 + tone * 45);
    bCtx.fillStyle = `rgb(${bv},${bv},${bv})`;
    bCtx.fillRect(0, y, w, 1.5);
  }

  // Subtle dark wood pores & cathedral grain streaks
  for (let i = 0; i < 420; i++) {
    const x = (i * 137) % w;
    const y = (i * 73) % h;
    const len = 30 + (i % 90);
    dCtx.fillStyle = i % 3 === 0 ? 'rgba(28, 12, 5, 0.28)' : 'rgba(138, 82, 42, 0.16)';
    dCtx.fillRect(x, y, len, 1.4);
    bCtx.fillStyle = 'rgba(40, 40, 40, 0.25)';
    bCtx.fillRect(x, y, len, 1.4);
  }

  const map = new THREE.CanvasTexture(diffC);
  map.wrapS = map.wrapT = THREE.RepeatWrapping;
  map.colorSpace = THREE.SRGBColorSpace;
  map.repeat.set(2, 1);

  const bumpMap = new THREE.CanvasTexture(bumpC);
  bumpMap.wrapS = bumpMap.wrapT = THREE.RepeatWrapping;
  bumpMap.repeat.set(2, 1);

  return { map, bumpMap };
}

/** Warm alpine log-cabin timber plank texture */
export function createLogCabinTexture(): { map: THREE.CanvasTexture; bumpMap: THREE.CanvasTexture } {
  const w = 512;
  const h = 512;
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  const ctx = c.getContext('2d')!;

  const b = document.createElement('canvas');
  b.width = w;
  b.height = h;
  const bCtx = b.getContext('2d')!;

  const planks = 10;
  const ph = h / planks;
  for (let i = 0; i < planks; i++) {
    const y = i * ph;
    const shade = (i % 3) * 8 - 8;
    const grad = ctx.createLinearGradient(0, y, 0, y + ph);
    grad.addColorStop(0, `rgb(${92 + shade}, ${54 + shade}, ${31 + shade})`);
    grad.addColorStop(0.25, `rgb(${132 + shade}, ${82 + shade}, ${48 + shade})`);
    grad.addColorStop(0.75, `rgb(${115 + shade}, ${69 + shade}, ${40 + shade})`);
    grad.addColorStop(1, `rgb(${62 + shade}, ${34 + shade}, ${18 + shade})`);
    ctx.fillStyle = grad;
    ctx.fillRect(0, y, w, ph);

    // Chinking seam between logs
    ctx.fillStyle = 'rgba(235, 224, 206, 0.35)';
    ctx.fillRect(0, y + ph - 3, w, 3);

    const bGrad = bCtx.createLinearGradient(0, y, 0, y + ph);
    bGrad.addColorStop(0, '#303030');
    bGrad.addColorStop(0.5, '#e8e8e8');
    bGrad.addColorStop(1, '#262626');
    bCtx.fillStyle = bGrad;
    bCtx.fillRect(0, y, w, ph);
  }

  // Fine wood fibers
  for (let i = 0; i < 360; i++) {
    ctx.fillStyle = i % 2 === 0 ? 'rgba(42,20,8,0.18)' : 'rgba(180,128,82,0.12)';
    ctx.fillRect((i * 83) % w, (i * 29) % h, 44 + (i % 70), 1.3);
  }

  const map = new THREE.CanvasTexture(c);
  map.wrapS = map.wrapT = THREE.RepeatWrapping;
  map.colorSpace = THREE.SRGBColorSpace;
  const bumpMap = new THREE.CanvasTexture(b);
  bumpMap.wrapS = bumpMap.wrapT = THREE.RepeatWrapping;
  return { map, bumpMap };
}

/** Cobblestone / brick chimney texture */
export function createStoneTexture(): { map: THREE.CanvasTexture; bumpMap: THREE.CanvasTexture } {
  const s = 256;
  const c = document.createElement('canvas');
  c.width = s;
  c.height = s;
  const ctx = c.getContext('2d')!;

  const b = document.createElement('canvas');
  b.width = s;
  b.height = s;
  const bCtx = b.getContext('2d')!;

  ctx.fillStyle = '#c8bfb2';
  ctx.fillRect(0, 0, s, s);
  bCtx.fillStyle = '#303030';
  bCtx.fillRect(0, 0, s, s);

  const rows = 8;
  const cols = 4;
  const rh = s / rows;
  const cw = s / cols;
  for (let r = 0; r < rows; r++) {
    const offset = (r % 2) * (cw / 2);
    for (let col = -1; col <= cols; col++) {
      const x = col * cw + offset + 2;
      const y = r * rh + 2;
      const v = ((r * 17 + col * 31) % 30) - 15;
      ctx.fillStyle = `rgb(${132 + v}, ${84 + Math.round(v * 0.7)}, ${66 + Math.round(v * 0.5)})`;
      ctx.fillRect(x, y, cw - 4, rh - 4);
      bCtx.fillStyle = '#d4d4d4';
      bCtx.fillRect(x, y, cw - 4, rh - 4);
    }
  }

  const map = new THREE.CanvasTexture(c);
  map.wrapS = map.wrapT = THREE.RepeatWrapping;
  map.colorSpace = THREE.SRGBColorSpace;
  const bumpMap = new THREE.CanvasTexture(b);
  bumpMap.wrapS = bumpMap.wrapT = THREE.RepeatWrapping;
  return { map, bumpMap };
}

/** Subtle crystalline snow sparkle bump + roughness texture */
export function createSnowSparkleBump(): THREE.CanvasTexture {
  const s = 256;
  const c = document.createElement('canvas');
  c.width = s;
  c.height = s;
  const ctx = c.getContext('2d')!;
  const img = ctx.createImageData(s, s);
  let seed = 42091;
  for (let i = 0; i < s * s; i++) {
    seed = (seed * 16807) % 2147483647;
    const n = seed / 2147483647;
    const sparkle = n > 0.96 ? 255 : Math.round(115 + n * 48);
    img.data[i * 4] = sparkle;
    img.data[i * 4 + 1] = sparkle;
    img.data[i * 4 + 2] = sparkle;
    img.data[i * 4 + 3] = 255;
  }
  ctx.putImageData(img, 0, 0);
  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(5, 5);
  return tex;
}

/** Cozy striped ginger tabby cat fur texture */
export function createTabbyFurTexture(): THREE.CanvasTexture {
  const s = 256;
  const c = document.createElement('canvas');
  c.width = s;
  c.height = s;
  const ctx = c.getContext('2d')!;
  ctx.fillStyle = '#e4964c';
  ctx.fillRect(0, 0, s, s);
  for (let y = 0; y < s; y += 22) {
    const grad = ctx.createLinearGradient(0, y, 0, y + 12);
    grad.addColorStop(0, 'rgba(182, 86, 26, 0.55)');
    grad.addColorStop(1, 'rgba(182, 86, 26, 0)');
    ctx.fillStyle = grad;
    ctx.fillRect(0, y, s, 12);
  }
  // Soft plush fur noise
  for (let i = 0; i < 1200; i++) {
    ctx.fillStyle = i % 2 === 0 ? 'rgba(255, 224, 180, 0.22)' : 'rgba(140, 62, 18, 0.16)';
    ctx.fillRect((i * 59) % s, (i * 97) % s, 3, 1.5);
  }
  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/** Knitted winter sweater/cushion fabric texture */
export function createKnitTexture(baseHex = '#a62a24', accentHex = '#f5e7cf'): THREE.CanvasTexture {
  const s = 128;
  const c = document.createElement('canvas');
  c.width = s;
  c.height = s;
  const ctx = c.getContext('2d')!;
  ctx.fillStyle = baseHex;
  ctx.fillRect(0, 0, s, s);

  ctx.strokeStyle = 'rgba(0,0,0,0.18)';
  ctx.lineWidth = 2;
  for (let y = 0; y < s; y += 10) {
    for (let x = 0; x < s; x += 10) {
      ctx.beginPath();
      ctx.moveTo(x + 2, y + 2);
      ctx.lineTo(x + 5, y + 8);
      ctx.lineTo(x + 8, y + 2);
      ctx.stroke();
    }
  }
  // Subtle Scandinavian cream stripe
  ctx.fillStyle = accentHex;
  ctx.globalAlpha = 0.72;
  for (let x = 4; x < s; x += 16) {
    ctx.fillRect(x, s / 2 - 3, 6, 6);
  }
  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(3, 2);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/** Warm additive glow halo sprite for windows, lamps, and stars */
export function createGlowHaloTexture(core = '#fff6d6', mid = '#ffae42'): THREE.CanvasTexture {
  const s = 128;
  const c = document.createElement('canvas');
  c.width = s;
  c.height = s;
  const ctx = c.getContext('2d')!;
  const grad = ctx.createRadialGradient(s / 2, s / 2, 2, s / 2, s / 2, s / 2);
  grad.addColorStop(0, core);
  grad.addColorStop(0.28, mid);
  grad.addColorStop(0.65, 'rgba(255, 160, 56, 0.14)');
  grad.addColorStop(1, 'rgba(255, 140, 40, 0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, s, s);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/** Tabletop soft radial shadow + subtle golden glass-caustic glow */
export function createTableShadowTexture(): THREE.CanvasTexture {
  const s = 512;
  const c = document.createElement('canvas');
  c.width = s;
  c.height = s;
  const ctx = c.getContext('2d')!;
  const grad = ctx.createRadialGradient(s / 2, s / 2, s * 0.16, s / 2, s / 2, s * 0.49);
  grad.addColorStop(0, 'rgba(4, 3, 2, 0.85)');
  grad.addColorStop(0.55, 'rgba(6, 5, 4, 0.58)');
  grad.addColorStop(0.75, 'rgba(240, 185, 95, 0.11)');
  grad.addColorStop(1, 'rgba(0, 0, 0, 0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, s, s);
  return new THREE.CanvasTexture(c);
}

/** Brushed antique-brass engraved curved nameplate texture */
export function createPlaqueTexture(text: string): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 1024;
  c.height = 256;
  const ctx = c.getContext('2d')!;

  const grad = ctx.createLinearGradient(0, 0, 1024, 256);
  grad.addColorStop(0, '#9c6e24');
  grad.addColorStop(0.24, '#d9b15e');
  grad.addColorStop(0.5, '#f6de9c');
  grad.addColorStop(0.76, '#c7933b');
  grad.addColorStop(1, '#8c5f1a');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 1024, 256);

  // Fine brushed brass lines
  ctx.fillStyle = 'rgba(255, 252, 238, 0.09)';
  for (let y = 0; y < 256; y += 3) {
    ctx.fillRect(0, y, 1024, 1);
  }

  // Outer bevel + inner hairline border
  ctx.strokeStyle = 'rgba(255, 244, 208, 0.55)';
  ctx.lineWidth = 4;
  ctx.strokeRect(10, 10, 1004, 236);
  ctx.strokeStyle = 'rgba(62, 38, 10, 0.65)';
  ctx.lineWidth = 4;
  ctx.strokeRect(24, 24, 976, 208);

  // Brass corner rivets with specular highlight
  for (const [rx, ry] of [
    [52, 52], [972, 52], [52, 204], [972, 204],
  ]) {
    ctx.beginPath();
    ctx.arc(rx, ry, 10, 0, Math.PI * 2);
    ctx.fillStyle = '#5d3b0e';
    ctx.fill();
    ctx.beginPath();
    ctx.arc(rx - 2.5, ry - 2.5, 4, 0, Math.PI * 2);
    ctx.fillStyle = '#fae7b1';
    ctx.fill();
  }

  const label = text.trim() || 'MERRY CHRISTMAS 2026';
  const fontSize = label.length > 18 ? 42 : label.length > 12 ? 54 : 64;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.font = `700 ${fontSize}px "Noto Serif SC", "Songti SC", Georgia, serif`;

  // Subtle carved bevel highlight
  ctx.fillStyle = 'rgba(255, 247, 218, 0.6)';
  ctx.fillText(label, 514, 132);
  // Deep oxidized engraved lettering
  ctx.fillStyle = '#2d1905';
  ctx.fillText(label, 512, 129);

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;
  tex.needsUpdate = true;
  return tex;
}
