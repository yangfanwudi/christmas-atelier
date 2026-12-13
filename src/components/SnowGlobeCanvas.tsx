import { useEffect, useImperativeHandle, useRef, forwardRef } from 'react';
import * as THREE from 'three';
import type { GlobeAccessory, GlobeCenterpiece, SnowGlobeConfig } from '../lib/globeCodec';
import { audioEngine } from '../lib/audioEngine';

export interface SnowGlobeHandle {
  shake: (power?: number) => void;
}

interface SnowGlobeCanvasProps {
  config: SnowGlobeConfig;
  onShake?: () => void;
}

function createSnowflakeTexture(): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 64;
  c.height = 64;
  const ctx = c.getContext('2d')!;
  const grad = ctx.createRadialGradient(32, 32, 2, 32, 32, 30);
  grad.addColorStop(0, 'rgba(255,255,255,1)');
  grad.addColorStop(0.45, 'rgba(255,252,245,0.85)');
  grad.addColorStop(1, 'rgba(255,255,255,0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 64, 64);
  return new THREE.CanvasTexture(c);
}

function createPlaqueTexture(text: string): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 1024;
  c.height = 256;
  const ctx = c.getContext('2d')!;

  // Brushed antique brass background
  const grad = ctx.createLinearGradient(0, 0, 1024, 256);
  grad.addColorStop(0, '#b98734');
  grad.addColorStop(0.35, '#ecd088');
  grad.addColorStop(0.55, '#f7df9d');
  grad.addColorStop(0.8, '#c99640');
  grad.addColorStop(1, '#9f7024');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 1024, 256);

  // Subtle horizontal brushed lines
  ctx.fillStyle = 'rgba(255, 255, 255, 0.08)';
  for (let y = 0; y < 256; y += 6) {
    ctx.fillRect(0, y, 1024, 1);
  }

  // Engraved inner brass border & rivets
  ctx.strokeStyle = 'rgba(72, 46, 12, 0.6)';
  ctx.lineWidth = 6;
  ctx.strokeRect(20, 20, 984, 216);

  for (const [rx, ry] of [
    [48, 48], [976, 48], [48, 208], [976, 208],
  ]) {
    ctx.beginPath();
    ctx.arc(rx, ry, 10, 0, Math.PI * 2);
    ctx.fillStyle = '#704b14';
    ctx.fill();
  }

  // Carved inscription
  const label = text.trim() || 'MERRY CHRISTMAS 2026';
  const fontSize = label.length > 16 ? 46 : label.length > 11 ? 56 : 66;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.font = `700 ${fontSize}px "Noto Serif SC", "Songti SC", Georgia, serif`;

  // Highlight bevel
  ctx.fillStyle = 'rgba(255, 248, 224, 0.55)';
  ctx.fillText(label, 514, 132);
  // Deep carved text
  ctx.fillStyle = '#382108';
  ctx.fillText(label, 512, 129);

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

function buildMiniTree(): THREE.Group {
  const g = new THREE.Group();
  const trunkMat = new THREE.MeshStandardMaterial({ color: 0x6b3e26, roughness: 0.85 });
  const pineMat = new THREE.MeshStandardMaterial({ color: 0x1e5c40, roughness: 0.78 });
  const snowMat = new THREE.MeshStandardMaterial({ color: 0xfaf7f0, roughness: 0.9 });

  const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.2, 0.42, 12), trunkMat);
  trunk.position.y = 0.2;
  g.add(trunk);

  const tiers = [
    { r: 0.82, h: 0.75, y: 0.68 },
    { r: 0.64, h: 0.7, y: 1.15 },
    { r: 0.44, h: 0.62, y: 1.58 },
  ];
  tiers.forEach((t) => {
    const cone = new THREE.Mesh(new THREE.ConeGeometry(t.r, t.h, 14), pineMat);
    cone.position.y = t.y;
    g.add(cone);

    // Snow dusting ring
    const cap = new THREE.Mesh(new THREE.ConeGeometry(t.r * 0.62, t.h * 0.42, 14), snowMat);
    cap.position.y = t.y + t.h * 0.3;
    g.add(cap);
  });

  // Glowing golden star topper
  const starMat = new THREE.MeshStandardMaterial({
    color: 0xffdf7a,
    emissive: 0xffb833,
    emissiveIntensity: 1.6,
    roughness: 0.2,
    metalness: 0.6,
  });
  const star = new THREE.Mesh(new THREE.OctahedronGeometry(0.18, 0), starMat);
  star.position.y = 2.02;
  g.add(star);

  // Tiny warm fairy light baubles
  const lightColors = [0xffcf6b, 0xd9453b, 0xffe8a3, 0xfff5d6];
  for (let i = 0; i < 16; i++) {
    const t = i / 16;
    const angle = i * 2.35;
    const y = 0.55 + t * 1.2;
    const radius = (1 - t * 0.75) * 0.72;
    const mat = new THREE.MeshStandardMaterial({
      color: lightColors[i % lightColors.length],
      emissive: lightColors[i % lightColors.length],
      emissiveIntensity: i % 2 === 0 ? 1.5 : 0.6,
      roughness: 0.3,
    });
    const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.055, 8, 8), mat);
    bulb.position.set(Math.cos(angle) * radius, y, Math.sin(angle) * radius);
    g.add(bulb);
  }
  return g;
}

function buildSleepingCat(): THREE.Group {
  const g = new THREE.Group();
  const cushionMat = new THREE.MeshStandardMaterial({ color: 0x9f2922, roughness: 0.88 });
  const furMat = new THREE.MeshStandardMaterial({ color: 0xe08d45, roughness: 0.75 });
  const bellyMat = new THREE.MeshStandardMaterial({ color: 0xf7d7b0, roughness: 0.8 });
  const redMat = new THREE.MeshStandardMaterial({ color: 0xc9352b, roughness: 0.7 });
  const whiteMat = new THREE.MeshStandardMaterial({ color: 0xfcf9f2, roughness: 0.9 });

  // Velvet cushion
  const cushion = new THREE.Mesh(new THREE.CylinderGeometry(0.86, 0.92, 0.24, 24), cushionMat);
  cushion.position.y = 0.12;
  g.add(cushion);

  // Curled plump orange tabby body
  const body = new THREE.Mesh(new THREE.SphereGeometry(0.56, 20, 16), furMat);
  body.scale.set(1.22, 0.72, 0.95);
  body.position.set(-0.08, 0.48, 0);
  g.add(body);

  // Cute round head resting forward
  const head = new THREE.Mesh(new THREE.SphereGeometry(0.36, 18, 16), furMat);
  head.position.set(0.42, 0.6, 0.16);
  g.add(head);

  const snout = new THREE.Mesh(new THREE.SphereGeometry(0.16, 12, 12), bellyMat);
  snout.scale.set(1.1, 0.8, 0.8);
  snout.position.set(0.66, 0.54, 0.24);
  g.add(snout);

  // Pointy cat ears
  const earGeo = new THREE.ConeGeometry(0.11, 0.22, 6);
  const earL = new THREE.Mesh(earGeo, furMat);
  earL.position.set(0.3, 0.93, 0.02);
  earL.rotation.z = 0.28;
  const earR = new THREE.Mesh(earGeo, furMat);
  earR.position.set(0.5, 0.92, 0.34);
  earR.rotation.z = -0.25;
  g.add(earL, earR);

  // Curled tail
  const tail = new THREE.Mesh(new THREE.TorusGeometry(0.45, 0.095, 10, 20, Math.PI * 1.15), furMat);
  tail.rotation.x = Math.PI / 2;
  tail.rotation.z = -0.35;
  tail.position.set(-0.05, 0.34, 0.18);
  g.add(tail);

  // Tiny Santa hat tilted on head
  const brim = new THREE.Mesh(new THREE.TorusGeometry(0.22, 0.06, 8, 18), whiteMat);
  brim.rotation.x = Math.PI / 2;
  brim.position.set(0.38, 0.92, 0.16);
  const hatCone = new THREE.Mesh(new THREE.ConeGeometry(0.22, 0.45, 14), redMat);
  hatCone.position.set(0.28, 1.13, 0.13);
  hatCone.rotation.z = 0.38;
  const pom = new THREE.Mesh(new THREE.SphereGeometry(0.08, 10, 10), whiteMat);
  pom.position.set(0.12, 1.32, 0.11);
  g.add(brim, hatCone, pom);

  // Cozy miniature bedside lantern next to cat
  const lampBase = new THREE.Mesh(
    new THREE.CylinderGeometry(0.12, 0.16, 0.3, 12),
    new THREE.MeshStandardMaterial({ color: 0xc99640, metalness: 0.7, roughness: 0.3 })
  );
  lampBase.position.set(-0.75, 0.35, 0.45);
  const lampBulb = new THREE.Mesh(
    new THREE.SphereGeometry(0.16, 12, 12),
    new THREE.MeshStandardMaterial({ color: 0xffe49e, emissive: 0xffb347, emissiveIntensity: 1.9 })
  );
  lampBulb.position.set(-0.75, 0.6, 0.45);
  g.add(lampBase, lampBulb);

  return g;
}

function buildGlowingDesk(): THREE.Group {
  const g = new THREE.Group();
  const woodMat = new THREE.MeshStandardMaterial({ color: 0x7a4829, roughness: 0.72 });
  const brassMat = new THREE.MeshStandardMaterial({ color: 0xd9a74a, metalness: 0.75, roughness: 0.25 });
  const paperMat = new THREE.MeshStandardMaterial({ color: 0xfbf4e4, roughness: 0.9 });

  // Tabletop
  const top = new THREE.Mesh(new THREE.BoxGeometry(1.65, 0.11, 0.95), woodMat);
  top.position.y = 0.78;
  g.add(top);

  // 4 Desk legs
  for (const [lx, lz] of [
    [-0.72, -0.38], [0.72, -0.38], [-0.72, 0.38], [0.72, 0.38],
  ]) {
    const leg = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.76, 0.1), woodMat);
    leg.position.set(lx, 0.38, lz);
    g.add(leg);
  }

  // Warm brass desk lamp
  const lBase = new THREE.Mesh(new THREE.CylinderGeometry(0.15, 0.19, 0.07, 14), brassMat);
  lBase.position.set(-0.5, 0.87, -0.18);
  const lStem = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 0.52, 8), brassMat);
  lStem.position.set(-0.5, 1.14, -0.18);
  const shade = new THREE.Mesh(
    new THREE.ConeGeometry(0.24, 0.2, 14, 1, true),
    new THREE.MeshStandardMaterial({ color: 0x1e5c40, roughness: 0.4, side: THREE.DoubleSide })
  );
  shade.position.set(-0.42, 1.38, -0.12);
  shade.rotation.z = -0.35;
  const bulb = new THREE.Mesh(
    new THREE.SphereGeometry(0.1, 10, 10),
    new THREE.MeshStandardMaterial({ color: 0xfff0be, emissive: 0xffbe55, emissiveIntensity: 2.3 })
  );
  bulb.position.set(-0.41, 1.32, -0.12);
  g.add(lBase, lStem, shade, bulb);

  // Open letter + red wax seal on desk
  const letter = new THREE.Mesh(new THREE.BoxGeometry(0.54, 0.03, 0.38), paperMat);
  letter.position.set(0.05, 0.85, 0.14);
  letter.rotation.y = 0.12;
  const seal = new THREE.Mesh(
    new THREE.CylinderGeometry(0.06, 0.06, 0.02, 12),
    new THREE.MeshStandardMaterial({ color: 0xc63b32, roughness: 0.4 })
  );
  seal.position.set(0.06, 0.87, 0.14);
  g.add(letter, seal);

  // Tiny tabletop mini tree on right corner
  const miniTree = buildMiniTree();
  miniTree.scale.setScalar(0.36);
  miniTree.position.set(0.56, 0.83, -0.14);
  g.add(miniTree);

  return g;
}

function buildCozyCabin(): THREE.Group {
  const g = new THREE.Group();
  const wallMat = new THREE.MeshStandardMaterial({ color: 0x8a5233, roughness: 0.84 });
  const roofMat = new THREE.MeshStandardMaterial({ color: 0x992c25, roughness: 0.72 });
  const snowMat = new THREE.MeshStandardMaterial({ color: 0xfbf8f2, roughness: 0.92 });
  const glowMat = new THREE.MeshStandardMaterial({
    color: 0xffe49e,
    emissive: 0xffa63b,
    emissiveIntensity: 2.0,
  });

  // Cabin walls
  const walls = new THREE.Mesh(new THREE.BoxGeometry(1.22, 0.82, 1.05), wallMat);
  walls.position.y = 0.42;
  g.add(walls);

  // Pitched roof (rotated 4-sided pyramid / prism)
  const roof = new THREE.Mesh(new THREE.ConeGeometry(1.06, 0.72, 4), roofMat);
  roof.rotation.y = Math.PI / 4;
  roof.position.y = 1.18;
  g.add(roof);

  // Snow blanket cap on roof
  const snowCap = new THREE.Mesh(new THREE.ConeGeometry(0.98, 0.56, 4), snowMat);
  snowCap.rotation.y = Math.PI / 4;
  snowCap.position.y = 1.28;
  g.add(snowCap);

  // Chimney + cute snow puffs
  const chimney = new THREE.Mesh(
    new THREE.BoxGeometry(0.22, 0.52, 0.22),
    new THREE.MeshStandardMaterial({ color: 0x6f4338, roughness: 0.9 })
  );
  chimney.position.set(0.36, 1.24, -0.18);
  g.add(chimney);

  [0.12, 0.16, 0.13].forEach((r, idx) => {
    const puff = new THREE.Mesh(new THREE.SphereGeometry(r, 10, 10), snowMat);
    puff.position.set(0.36 + idx * 0.08, 1.62 + idx * 0.2, -0.18 - idx * 0.04);
    g.add(puff);
  });

  // Glowing front windows + wooden door
  const door = new THREE.Mesh(
    new THREE.BoxGeometry(0.28, 0.48, 0.05),
    new THREE.MeshStandardMaterial({ color: 0x4d2817, roughness: 0.8 })
  );
  door.position.set(0, 0.25, 0.53);
  g.add(door);

  for (const wx of [-0.36, 0.36]) {
    const win = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.24, 0.05), glowMat);
    win.position.set(wx, 0.52, 0.53);
    g.add(win);
  }
  // Side glowing windows
  for (const sx of [-0.62, 0.62]) {
    const win = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.26, 0.34), glowMat);
    win.position.set(sx, 0.5, 0);
    g.add(win);
  }

  // Tiny snowy pine beside cabin
  const sidePine = buildMiniTree();
  sidePine.scale.setScalar(0.5);
  sidePine.position.set(-0.92, 0.02, -0.25);
  g.add(sidePine);

  return g;
}

function buildSnowman(): THREE.Group {
  const g = new THREE.Group();
  const snowMat = new THREE.MeshStandardMaterial({ color: 0xfbf9f4, roughness: 0.88 });
  const coalMat = new THREE.MeshStandardMaterial({ color: 0x1e1d1c, roughness: 0.8 });
  const redMat = new THREE.MeshStandardMaterial({ color: 0xc63b32, roughness: 0.72 });
  const carrotMat = new THREE.MeshStandardMaterial({ color: 0xed7c2c, roughness: 0.65 });

  const b1 = new THREE.Mesh(new THREE.SphereGeometry(0.56, 20, 16), snowMat);
  b1.position.y = 0.45;
  const b2 = new THREE.Mesh(new THREE.SphereGeometry(0.41, 20, 16), snowMat);
  b2.position.y = 1.12;
  const head = new THREE.Mesh(new THREE.SphereGeometry(0.29, 18, 16), snowMat);
  head.position.y = 1.66;
  g.add(b1, b2, head);

  // Scarf
  const scarf = new THREE.Mesh(new THREE.TorusGeometry(0.28, 0.075, 10, 20), redMat);
  scarf.rotation.x = Math.PI / 2;
  scarf.position.y = 1.4;
  const scarfTail = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.34, 0.06), redMat);
  scarfTail.position.set(0.22, 1.24, 0.22);
  scarfTail.rotation.z = -0.22;
  g.add(scarf, scarfTail);

  // Carrot nose & eyes
  const nose = new THREE.Mesh(new THREE.ConeGeometry(0.06, 0.24, 10), carrotMat);
  nose.rotation.x = Math.PI / 2;
  nose.position.set(0, 1.66, 0.34);
  g.add(nose);

  for (const ex of [-0.1, 0.1]) {
    const eye = new THREE.Mesh(new THREE.SphereGeometry(0.035, 8, 8), coalMat);
    eye.position.set(ex, 1.74, 0.26);
    g.add(eye);
  }
  for (const by of [0.98, 1.15, 1.3]) {
    const btn = new THREE.Mesh(new THREE.SphereGeometry(0.04, 8, 8), coalMat);
    btn.position.set(0, by, 0.39);
    g.add(btn);
  }

  // Top hat
  const hatBrim = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.32, 0.05, 18), coalMat);
  hatBrim.position.y = 1.92;
  const hatTop = new THREE.Mesh(new THREE.CylinderGeometry(0.21, 0.23, 0.34, 18), coalMat);
  hatTop.position.y = 2.1;
  const hatBand = new THREE.Mesh(new THREE.CylinderGeometry(0.235, 0.235, 0.07, 18), redMat);
  hatBand.position.y = 1.98;
  g.add(hatBrim, hatTop, hatBand);

  return g;
}

function buildAccessory(type: GlobeAccessory, side: -1 | 1): THREE.Group {
  const g = new THREE.Group();
  if (type === 'gift') {
    const box = new THREE.Mesh(
      new THREE.BoxGeometry(0.34, 0.3, 0.34),
      new THREE.MeshStandardMaterial({ color: side > 0 ? 0xc63b32 : 0x205d41, roughness: 0.6 })
    );
    box.position.y = 0.16;
    const ribbon1 = new THREE.Mesh(
      new THREE.BoxGeometry(0.36, 0.32, 0.08),
      new THREE.MeshStandardMaterial({ color: 0xf0c766, metalness: 0.4, roughness: 0.3 })
    );
    ribbon1.position.y = 0.16;
    const ribbon2 = ribbon1.clone();
    ribbon2.rotation.y = Math.PI / 2;
    g.add(box, ribbon1, ribbon2);
  } else if (type === 'cocoa') {
    const mug = new THREE.Mesh(
      new THREE.CylinderGeometry(0.15, 0.13, 0.26, 14),
      new THREE.MeshStandardMaterial({ color: 0xc63b32, roughness: 0.45 })
    );
    mug.position.y = 0.14;
    const cocoa = new THREE.Mesh(
      new THREE.CylinderGeometry(0.13, 0.13, 0.04, 12),
      new THREE.MeshStandardMaterial({ color: 0x522e1c, roughness: 0.5 })
    );
    cocoa.position.y = 0.26;
    const marsh = new THREE.Mesh(
      new THREE.SphereGeometry(0.05, 8, 8),
      new THREE.MeshStandardMaterial({ color: 0xfffaf2, roughness: 0.9 })
    );
    marsh.position.set(0.03, 0.29, 0.02);
    g.add(mug, cocoa, marsh);
  } else {
    // Cozy warm street lantern
    const post = new THREE.Mesh(
      new THREE.CylinderGeometry(0.035, 0.05, 0.72, 10),
      new THREE.MeshStandardMaterial({ color: 0x24282c, metalness: 0.7, roughness: 0.4 })
    );
    post.position.y = 0.36;
    const glow = new THREE.Mesh(
      new THREE.SphereGeometry(0.11, 12, 12),
      new THREE.MeshStandardMaterial({ color: 0xffe49c, emissive: 0xffb347, emissiveIntensity: 2.2 })
    );
    glow.position.y = 0.76;
    const cap = new THREE.Mesh(
      new THREE.ConeGeometry(0.14, 0.12, 8),
      new THREE.MeshStandardMaterial({ color: 0x24282c, metalness: 0.7 })
    );
    cap.position.y = 0.88;
    g.add(post, glow, cap);
  }
  g.position.set(side * 1.04, 0.02, 0.42);
  g.rotation.y = -side * 0.35;
  return g;
}

function buildCenterpiece(type: GlobeCenterpiece): THREE.Group {
  switch (type) {
    case 'tree':
      return buildMiniTree();
    case 'cat':
      return buildSleepingCat();
    case 'desk':
      return buildGlowingDesk();
    case 'snowman':
      return buildSnowman();
    case 'cabin':
    default:
      return buildCozyCabin();
  }
}

export const SnowGlobeCanvas = forwardRef<SnowGlobeHandle, SnowGlobeCanvasProps>(
  function SnowGlobeCanvas({ config, onShake }, ref) {
    const mountRef = useRef<HTMLDivElement | null>(null);
    const shakeEnergyRef = useRef(0.85); // Initial welcoming swirl
    const vortexRef = useRef(0.5);
    const sceneObjectsRef = useRef<{
      miniatureRoot: THREE.Group;
      plaqueMat: THREE.MeshStandardMaterial;
      keyLight: THREE.PointLight;
      rimLight: THREE.PointLight;
      snowMat: THREE.PointsMaterial;
      globeRoot: THREE.Group;
      targetRotY: number;
      targetRotX: number;
    } | null>(null);

    const triggerShake = (power = 1.1) => {
      shakeEnergyRef.current = Math.min(2.2, Math.max(shakeEnergyRef.current, 0.6) + power);
      vortexRef.current = (Math.random() > 0.5 ? 1 : -1) * (1.2 + Math.random() * 0.8);
      audioEngine.playShakeChime();
      onShake?.();
    };

    useImperativeHandle(ref, () => ({ shake: triggerShake }));

    // Build Three.js world once
    useEffect(() => {
      const container = mountRef.current;
      if (!container) return;

      const width = container.clientWidth || 420;
      const height = container.clientHeight || 480;

      const scene = new THREE.Scene();
      const camera = new THREE.PerspectiveCamera(36, width / height, 0.1, 40);
      camera.position.set(0, 1.35, 7.6);
      camera.lookAt(0, 0.3, 0);

      const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, powerPreference: 'high-performance' });
      renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
      renderer.setSize(width, height);
      renderer.toneMapping = THREE.ACESFilmicToneMapping;
      renderer.toneMappingExposure = 1.18;
      container.innerHTML = '';
      container.appendChild(renderer.domElement);

      // Lighting
      const ambient = new THREE.AmbientLight(0xd9e4f5, 0.72);
      scene.add(ambient);

      const hemi = new THREE.HemisphereLight(0xfff1d6, 0x1c2838, 0.65);
      scene.add(hemi);

      const keyLight = new THREE.PointLight(0xffcf82, 3.2, 16);
      keyLight.position.set(2.8, 3.6, 3.8);
      scene.add(keyLight);

      const rimLight = new THREE.PointLight(0x7cb8ff, 2.2, 14);
      rimLight.position.set(-3.2, 2.5, -2.6);
      scene.add(rimLight);

      const innerGlow = new THREE.PointLight(0xffb55a, 1.6, 4.5);
      innerGlow.position.set(0, 0.9, 0.4);
      scene.add(innerGlow);

      // Root globe group (tilts and spins when dragged!)
      const globeRoot = new THREE.Group();
      globeRoot.position.y = 0.2;
      scene.add(globeRoot);

      // 1. Turned Walnut Wooden Base
      const woodDark = new THREE.MeshStandardMaterial({ color: 0x4b2a18, roughness: 0.42, metalness: 0.12 });
      const woodMid = new THREE.MeshStandardMaterial({ color: 0x613720, roughness: 0.36, metalness: 0.14 });
      const brassMat = new THREE.MeshStandardMaterial({ color: 0xdca74c, metalness: 0.82, roughness: 0.24 });

      const baseBottom = new THREE.Mesh(new THREE.CylinderGeometry(1.74, 1.94, 0.32, 42), woodDark);
      baseBottom.position.y = -1.78;
      const baseMiddle = new THREE.Mesh(new THREE.CylinderGeometry(1.52, 1.72, 0.62, 42), woodMid);
      baseMiddle.position.y = -1.32;
      const baseCollar = new THREE.Mesh(new THREE.TorusGeometry(1.52, 0.075, 14, 48), brassMat);
      baseCollar.rotation.x = Math.PI / 2;
      baseCollar.position.y = -1.0;
      globeRoot.add(baseBottom, baseMiddle, baseCollar);

      // Engraved Curved Brass Nameplate on front of walnut base
      const plaqueTex = createPlaqueTexture(config.engraving);
      const plaqueMat = new THREE.MeshStandardMaterial({
        map: plaqueTex,
        metalness: 0.68,
        roughness: 0.32,
      });
      const plaqueGeo = new THREE.CylinderGeometry(1.64, 1.71, 0.36, 36, 1, true, -0.58, 1.16);
      const plaqueMesh = new THREE.Mesh(plaqueGeo, plaqueMat);
      plaqueMesh.position.y = -1.32;
      globeRoot.add(plaqueMesh);

      // 2. Snowy Ground Mound inside Dome
      const snowMoundMat = new THREE.MeshStandardMaterial({ color: 0xf7f4ee, roughness: 0.92 });
      const snowFloor = new THREE.Mesh(new THREE.SphereGeometry(1.82, 36, 18, 0, Math.PI * 2, 0, Math.PI * 0.42), snowMoundMat);
      snowFloor.scale.set(0.86, 0.26, 0.86);
      snowFloor.position.y = -0.96;
      globeRoot.add(snowFloor);

      // 3. Miniature Diorama Container
      const miniatureRoot = new THREE.Group();
      miniatureRoot.position.y = -0.68;
      globeRoot.add(miniatureRoot);

      // 4. Blown Glass Sphere + Specular Fresnel Rim
      const glassMat = new THREE.MeshPhysicalMaterial({
        color: 0xeef7ff,
        transparent: true,
        opacity: 0.19,
        roughness: 0.06,
        metalness: 0.05,
        clearcoat: 1.0,
        clearcoatRoughness: 0.04,
        reflectivity: 0.95,
        depthWrite: false,
      });
      const glassDome = new THREE.Mesh(new THREE.SphereGeometry(1.98, 48, 36), glassMat);
      glassDome.position.y = 0.45;
      globeRoot.add(glassDome);

      // Crisp specular highlight arc on glass
      const highlightGeo = new THREE.SphereGeometry(1.96, 32, 24, 0.4, 0.55, 0.45, 0.52);
      const highlightMat = new THREE.MeshBasicMaterial({
        color: 0xffffff,
        transparent: true,
        opacity: 0.24,
        depthWrite: false,
      });
      const highlight = new THREE.Mesh(highlightGeo, highlightMat);
      highlight.position.y = 0.45;
      globeRoot.add(highlight);

      // 5. Physics Snow Particle Field (1,600 snowflakes inside sphere)
      const count = 1600;
      const positions = new Float32Array(count * 3);
      const velocities = new Float32Array(count * 3);
      const phases = new Float32Array(count);

      const centerY = 0.45;
      const maxR = 1.82;
      const floorY = -0.62;

      for (let i = 0; i < count; i++) {
        const u = Math.random();
        const v = Math.random();
        const theta = u * Math.PI * 2;
        const phi = Math.acos(2 * v - 1);
        const r = Math.cbrt(Math.random()) * maxR;
        positions[i * 3] = r * Math.sin(phi) * Math.cos(theta);
        positions[i * 3 + 1] = Math.max(floorY, centerY + r * Math.cos(phi));
        positions[i * 3 + 2] = r * Math.sin(phi) * Math.sin(theta);

        velocities[i * 3] = (Math.random() - 0.5) * 0.015;
        velocities[i * 3 + 1] = -(0.004 + Math.random() * 0.008);
        velocities[i * 3 + 2] = (Math.random() - 0.5) * 0.015;
        phases[i] = Math.random() * Math.PI * 2;
      }

      const snowGeo = new THREE.BufferGeometry();
      snowGeo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
      const snowTex = createSnowflakeTexture();
      const snowMat = new THREE.PointsMaterial({
        size: 0.095,
        map: snowTex,
        transparent: true,
        opacity: 0.92,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
        color: 0xffffff,
      });
      const snowPoints = new THREE.Points(snowGeo, snowMat);
      globeRoot.add(snowPoints);

      sceneObjectsRef.current = {
        miniatureRoot,
        plaqueMat,
        keyLight,
        rimLight,
        snowMat,
        globeRoot,
        targetRotY: 0,
        targetRotX: 0,
      };

      // Pointer drag & flick-to-shake interaction
      let dragging = false;
      let lastX = 0;
      let lastY = 0;
      let lastShakeAt = 0;

      const onPointerDown = (e: PointerEvent) => {
        dragging = true;
        lastX = e.clientX;
        lastY = e.clientY;
        renderer.domElement.setPointerCapture(e.pointerId);
      };

      const onPointerMove = (e: PointerEvent) => {
        if (!dragging || !sceneObjectsRef.current) return;
        const dx = e.clientX - lastX;
        const dy = e.clientY - lastY;
        lastX = e.clientX;
        lastY = e.clientY;

        sceneObjectsRef.current.targetRotY += dx * 0.012;
        sceneObjectsRef.current.targetRotX = Math.max(
          -0.38,
          Math.min(0.38, sceneObjectsRef.current.targetRotX + dy * 0.007)
        );

        const speed = Math.hypot(dx, dy);
        if (speed > 14) {
          shakeEnergyRef.current = Math.min(2.3, shakeEnergyRef.current + speed * 0.018);
          vortexRef.current = Math.sign(dx || 1) * Math.min(2.2, speed * 0.045);
          const now = performance.now();
          if (speed > 34 && now - lastShakeAt > 420) {
            lastShakeAt = now;
            audioEngine.playShakeChime();
            onShake?.();
          }
        }
      };

      const onPointerUp = (e: PointerEvent) => {
        dragging = false;
        try {
          renderer.domElement.releasePointerCapture(e.pointerId);
        } catch {
          // ignore
        }
      };

      renderer.domElement.addEventListener('pointerdown', onPointerDown);
      renderer.domElement.addEventListener('pointermove', onPointerMove);
      renderer.domElement.addEventListener('pointerup', onPointerUp);
      renderer.domElement.addEventListener('pointercancel', onPointerUp);

      // Resize observer
      const ro = new ResizeObserver(() => {
        if (!container) return;
        const w = container.clientWidth || 400;
        const h = container.clientHeight || 460;
        camera.aspect = w / h;
        camera.updateProjectionMatrix();
        renderer.setSize(w, h);
      });
      ro.observe(container);

      // Animation loop
      let raf = 0;
      let t = 0;
      const animate = () => {
        raf = requestAnimationFrame(animate);
        t += 0.016;

        const objs = sceneObjectsRef.current;
        if (!objs) return;

        // Gentle spring-back tilt + idle turntable drift
        if (!dragging) {
          objs.targetRotX *= 0.94;
          objs.targetRotY += 0.0028;
        }
        const jitter = shakeEnergyRef.current > 0.65 ? (shakeEnergyRef.current - 0.65) * 0.05 : 0;
        globeRoot.rotation.y += (objs.targetRotY - globeRoot.rotation.y) * 0.1;
        globeRoot.rotation.x += (objs.targetRotX - globeRoot.rotation.x) * 0.1;
        globeRoot.rotation.z = Math.sin(t * 28) * jitter;

        // Decay shake turbulence gradually over ~4 seconds
        shakeEnergyRef.current *= 0.986;
        vortexRef.current *= 0.982;
        const energy = shakeEnergyRef.current;
        const swirl = vortexRef.current;

        const posArr = snowGeo.attributes.position.array as Float32Array;
        for (let i = 0; i < count; i++) {
          const ix = i * 3;
          let x = posArr[ix];
          let y = posArr[ix + 1];
          let z = posArr[ix + 2];

          const resting = y <= floorY + 0.02 && energy < 0.28;
          if (resting) {
            // Re-loft a tiny fraction softly so snow always feels alive, or explode upward on shake
            if (Math.random() < 0.0025) {
              y = centerY + 1.45 + Math.random() * 0.3;
              x = (Math.random() - 0.5) * 1.4;
              z = (Math.random() - 0.5) * 1.4;
            }
          } else {
            // If shaken strongly, lift settled snowflakes off the snow floor!
            if (y <= floorY + 0.08 && energy > 0.32) {
              velocities[ix + 1] = 0.025 + Math.random() * 0.045 * energy;
              velocities[ix] = (Math.random() - 0.5) * 0.05 * energy;
              velocities[ix + 2] = (Math.random() - 0.5) * 0.05 * energy;
            }

            // Swirl vortex force + buoyant flutter + gravity
            const vortexForce = swirl * 0.012 * Math.max(0.25, energy);
            velocities[ix] += (-z * vortexForce + Math.sin(t * 1.7 + phases[i]) * 0.00055);
            velocities[ix + 2] += (x * vortexForce + Math.cos(t * 1.5 + phases[i]) * 0.00055);

            // Gravity pulls particles gently down
            velocities[ix + 1] -= 0.00048;
            // Water/glycerin viscosity damping inside the glass globe
            velocities[ix] *= 0.965;
            velocities[ix + 1] = Math.max(-0.014, velocities[ix + 1] * 0.978);
            velocities[ix + 2] *= 0.965;

            x += velocities[ix];
            y += velocities[ix + 1];
            z += velocities[ix + 2];

            // Confine to interior glass sphere
            const dy = y - centerY;
            const dist = Math.sqrt(x * x + dy * dy + z * z);
            if (dist > maxR) {
              const s = maxR / dist;
              x *= s;
              y = centerY + dy * s;
              z *= s;
              velocities[ix] *= -0.45;
              velocities[ix + 2] *= -0.45;
            }
            if (y < floorY) {
              y = floorY;
              velocities[ix] *= 0.2;
              velocities[ix + 1] = 0;
              velocities[ix + 2] *= 0.2;
            }
          }

          posArr[ix] = x;
          posArr[ix + 1] = y;
          posArr[ix + 2] = z;
        }
        snowGeo.attributes.position.needsUpdate = true;

        renderer.render(scene, camera);
      };
      raf = requestAnimationFrame(animate);

      return () => {
        cancelAnimationFrame(raf);
        ro.disconnect();
        renderer.domElement.removeEventListener('pointerdown', onPointerDown);
        renderer.domElement.removeEventListener('pointermove', onPointerMove);
        renderer.domElement.removeEventListener('pointerup', onPointerUp);
        renderer.domElement.removeEventListener('pointercancel', onPointerUp);
        snowTex.dispose();
        plaqueTex.dispose();
        renderer.dispose();
      };
    }, []);

    // Reactively update miniatures, plaque engraving, lighting mood, and snow style
    useEffect(() => {
      const objs = sceneObjectsRef.current;
      if (!objs) return;

      // Rebuild miniature diorama cleanly
      while (objs.miniatureRoot.children.length > 0) {
        objs.miniatureRoot.remove(objs.miniatureRoot.children[0]);
      }
      objs.miniatureRoot.add(buildCenterpiece(config.centerpiece));
      config.accessories.slice(0, 2).forEach((acc, i) => {
        objs.miniatureRoot.add(buildAccessory(acc, i === 0 ? -1 : 1));
      });

      // Update carved brass nameplate
      const oldMap = objs.plaqueMat.map;
      objs.plaqueMat.map = createPlaqueTexture(config.engraving);
      objs.plaqueMat.needsUpdate = true;
      oldMap?.dispose();

      // Update atmosphere lighting
      if (config.mood === 'hearth') {
        objs.keyLight.color.setHex(0xffa95c);
        objs.rimLight.color.setHex(0xff7742);
      } else if (config.mood === 'aurora') {
        objs.keyLight.color.setHex(0x9fffe0);
        objs.rimLight.color.setHex(0x9b8cff);
      } else {
        objs.keyLight.color.setHex(0xffd78c);
        objs.rimLight.color.setHex(0x7cb8ff);
      }

      // Update snow tint & flake size
      if (config.snowStyle === 'golddust') {
        objs.snowMat.color.setHex(0xffe18a);
        objs.snowMat.size = 0.088;
      } else if (config.snowStyle === 'blizzard') {
        objs.snowMat.color.setHex(0xffffff);
        objs.snowMat.size = 0.125;
      } else {
        objs.snowMat.color.setHex(0xfbfdff);
        objs.snowMat.size = 0.095;
      }
    }, [config]);

    return (
      <div
        ref={mountRef}
        className="h-[380px] w-full cursor-grab touch-none active:cursor-grabbing sm:h-[480px]"
      />
    );
  }
);
