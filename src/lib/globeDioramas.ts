import * as THREE from 'three';
import type { GlobeAccessory, GlobeCenterpiece } from './globeCodec';
import {
  createGlowHaloTexture,
  createKnitTexture,
  createLogCabinTexture,
  createSnowSparkleBump,
  createStoneTexture,
  createTabbyFurTexture,
  createWalnutTextures,
} from './globeTextures';

export interface AnimatedElement {
  update: (t: number) => void;
}

export interface DioramaAssets {
  snowBump: THREE.CanvasTexture;
  walnut: { map: THREE.CanvasTexture; bumpMap: THREE.CanvasTexture };
  log: { map: THREE.CanvasTexture; bumpMap: THREE.CanvasTexture };
  stone: { map: THREE.CanvasTexture; bumpMap: THREE.CanvasTexture };
  tabby: THREE.CanvasTexture;
  knitRed: THREE.CanvasTexture;
  glowWarm: THREE.CanvasTexture;
  glowGold: THREE.CanvasTexture;
  dispose: () => void;
}

export function createDioramaAssets(): DioramaAssets {
  const snowBump = createSnowSparkleBump();
  const walnut = createWalnutTextures();
  const log = createLogCabinTexture();
  const stone = createStoneTexture();
  const tabby = createTabbyFurTexture();
  const knitRed = createKnitTexture('#a42922', '#f7ebd5');
  const glowWarm = createGlowHaloTexture('#fff7dc', '#ffab44');
  const glowGold = createGlowHaloTexture('#fffbe8', '#ffd566');

  return {
    snowBump,
    walnut,
    log,
    stone,
    tabby,
    knitRed,
    glowWarm,
    glowGold,
    dispose() {
      snowBump.dispose();
      walnut.map.dispose();
      walnut.bumpMap.dispose();
      log.map.dispose();
      log.bumpMap.dispose();
      stone.map.dispose();
      stone.bumpMap.dispose();
      tabby.dispose();
      knitRed.dispose();
      glowWarm.dispose();
      glowGold.dispose();
    },
  };
}

/**
 * Smooth sculpted organic snow hill contour inside the glass sphere (y relative to globeRoot).
 * Used both for building the snow terrain mesh AND landing snowflakes accurately without ring artifacts.
 */
export function getSnowTerrainY(x: number, z: number): number {
  const r2 = x * x + z * z;
  const domeCurve = Math.max(0, 1 - r2 / (1.84 * 1.84)) * 0.24;
  const rolling =
    Math.sin(x * 2.1 + 0.4) * Math.cos(z * 1.9 - 0.3) * 0.045 +
    Math.sin((x - z) * 3.1) * 0.022;
  return -0.78 + domeCurve + rolling * Math.max(0, 1 - r2 / 3.1);
}

/** Builds sculpted organic snow terrain inside the snow globe */
export function buildSnowTerrain(assets: DioramaAssets): THREE.Mesh {
  const geo = new THREE.CylinderGeometry(1.74, 1.56, 0.44, 56, 8);
  const pos = geo.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    const vx = pos.getX(i);
    const vy = pos.getY(i);
    const vz = pos.getZ(i);
    if (vy > 0) {
      // Sculpt top face into organic rolling snowdrift hills
      const targetY = getSnowTerrainY(vx, vz) + 0.78;
      pos.setY(i, targetY);
    }
  }
  geo.computeVertexNormals();

  const mat = new THREE.MeshStandardMaterial({
    color: 0xf4f6fa,
    roughness: 0.74,
    metalness: 0.04,
    bumpMap: assets.snowBump,
    bumpScale: 0.018,
  });
  const mesh = new THREE.Mesh(geo, mat);
  mesh.position.y = -0.78;
  mesh.receiveShadow = true;
  return mesh;
}

function makeHaloSprite(tex: THREE.CanvasTexture, scale: number, opacity = 0.72): THREE.Sprite {
  const mat = new THREE.SpriteMaterial({
    map: tex,
    transparent: true,
    opacity,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  });
  const sprite = new THREE.Sprite(mat);
  sprite.scale.set(scale, scale, 1);
  return sprite;
}

function enableShadows(obj: THREE.Object3D) {
  obj.traverse((child) => {
    if (child instanceof THREE.Mesh) {
      child.castShadow = true;
      child.receiveShadow = true;
    }
  });
}

/** Layered organic miniature evergreen pine tree (rich boughs, snow tips, optional fairy lights) */
function buildOrganicPine(
  assets: DioramaAssets,
  scale = 1,
  decorated = false,
  animated?: AnimatedElement[]
): THREE.Group {
  const g = new THREE.Group();

  const trunkMat = new THREE.MeshStandardMaterial({
    map: assets.walnut.map,
    color: 0x6b4028,
    roughness: 0.88,
  });
  const pineDeep = new THREE.MeshStandardMaterial({ color: 0x164430, roughness: 0.82 });
  const pineMid = new THREE.MeshStandardMaterial({ color: 0x1f5940, roughness: 0.78 });
  const snowMat = new THREE.MeshStandardMaterial({
    color: 0xf5f8fc,
    roughness: 0.72,
    bumpMap: assets.snowBump,
    bumpScale: 0.015,
  });

  const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.17, 0.44, 12), trunkMat);
  trunk.position.y = 0.22;
  g.add(trunk);

  // 5 lush spiral tiers of individual drooping pine bough clusters!
  const tierDefs = [
    { y: 0.48, radius: 0.72, boughs: 10, len: 0.44 },
    { y: 0.82, radius: 0.58, boughs: 9, len: 0.4 },
    { y: 1.15, radius: 0.44, boughs: 8, len: 0.35 },
    { y: 1.44, radius: 0.31, boughs: 7, len: 0.29 },
    { y: 1.69, radius: 0.18, boughs: 5, len: 0.22 },
  ];

  // Solid lush inner pine core
  const core = new THREE.Mesh(new THREE.ConeGeometry(0.66, 1.56, 16), pineDeep);
  core.position.y = 1.16;
  g.add(core);

  tierDefs.forEach((tier, ti) => {
    for (let i = 0; i < tier.boughs; i++) {
      const a = (i / tier.boughs) * Math.PI * 2 + ti * 0.42;
      const bough = new THREE.Group();
      const frond = new THREE.Mesh(
        new THREE.ConeGeometry(tier.len * 0.42, tier.len, 7),
        i % 2 === 0 ? pineMid : pineDeep
      );
      frond.rotation.z = -Math.PI * 0.34;
      bough.add(frond);

      // Soft pillow of snow resting on top of each bough
      const snowCap = new THREE.Mesh(
        new THREE.SphereGeometry(tier.len * 0.24, 8, 6),
        snowMat
      );
      snowCap.scale.set(1.25, 0.46, 0.9);
      snowCap.position.set(tier.len * 0.12, tier.len * 0.12, 0);
      bough.add(snowCap);

      bough.position.set(
        Math.cos(a) * (tier.radius * 0.62),
        tier.y + Math.sin(i * 2.1) * 0.025,
        Math.sin(a) * (tier.radius * 0.62)
      );
      bough.rotation.y = -a;
      g.add(bough);
    }
  });

  // Snowy crown tip
  const tip = new THREE.Mesh(new THREE.ConeGeometry(0.14, 0.32, 10), pineMid);
  tip.position.y = 1.9;
  g.add(tip);

  if (decorated) {
    // Knitted red skirt at tree base
    const skirt = new THREE.Mesh(
      new THREE.CylinderGeometry(0.68, 0.78, 0.06, 24),
      new THREE.MeshStandardMaterial({ map: assets.knitRed, roughness: 0.88 })
    );
    skirt.position.y = 0.03;
    g.add(skirt);

    // Spiraling gold bead garland + twinkling fairy lights + glass baubles
    const goldMat = new THREE.MeshStandardMaterial({
      color: 0xf4cd6f,
      metalness: 0.85,
      roughness: 0.22,
    });
    const redGlass = new THREE.MeshStandardMaterial({
      color: 0xc92d27,
      metalness: 0.45,
      roughness: 0.15,
    });
    const creamGlass = new THREE.MeshStandardMaterial({
      color: 0xf8eedb,
      metalness: 0.3,
      roughness: 0.18,
    });

    const twinkleBulbs: Array<{ mat: THREE.MeshStandardMaterial; sprite: THREE.Sprite; phase: number }> = [];
    for (let i = 0; i < 28; i++) {
      const t = i / 28;
      const angle = t * Math.PI * 6.5;
      const y = 0.45 + t * 1.42;
      const r = (1 - t * 0.82) * 0.74;
      const px = Math.cos(angle) * r;
      const pz = Math.sin(angle) * r;

      if (i % 2 === 0) {
        const bulbMat = new THREE.MeshStandardMaterial({
          color: 0xffe8a3,
          emissive: 0xffba49,
          emissiveIntensity: 2.0,
          roughness: 0.2,
        });
        const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.038, 8, 8), bulbMat);
        bulb.position.set(px, y, pz);
        g.add(bulb);

        const halo = makeHaloSprite(assets.glowGold, 0.22, 0.52);
        halo.position.set(px, y, pz);
        g.add(halo);
        twinkleBulbs.push({ mat: bulbMat, sprite: halo, phase: i * 0.85 });
      } else {
        const bauble = new THREE.Mesh(
          new THREE.SphereGeometry(0.062, 12, 12),
          i % 3 === 0 ? goldMat : i % 3 === 1 ? redGlass : creamGlass
        );
        bauble.position.set(px, y - 0.02, pz);
        g.add(bauble);
      }
    }

    if (animated) {
      animated.push({
        update: (t) => {
          for (const b of twinkleBulbs) {
            const pulse = 0.65 + 0.55 * Math.sin(t * 2.6 + b.phase);
            b.mat.emissiveIntensity = 1.2 + pulse * 1.2;
            (b.sprite.material as THREE.SpriteMaterial).opacity = 0.28 + pulse * 0.36;
          }
        },
      });
    }

    // Sculpted 5-pointed glowing 3D star topper
    const starShape = new THREE.Shape();
    for (let i = 0; i < 10; i++) {
      const a = (i * Math.PI) / 5 - Math.PI / 2;
      const rad = i % 2 === 0 ? 0.19 : 0.085;
      const sx = Math.cos(a) * rad;
      const sy = Math.sin(a) * rad;
      if (i === 0) starShape.moveTo(sx, sy);
      else starShape.lineTo(sx, sy);
    }
    starShape.closePath();
    const starGeo = new THREE.ExtrudeGeometry(starShape, {
      depth: 0.04,
      bevelEnabled: true,
      bevelThickness: 0.02,
      bevelSize: 0.015,
      bevelSegments: 2,
    });
    starGeo.center();
    const starMat = new THREE.MeshStandardMaterial({
      color: 0xffdf7a,
      emissive: 0xffb833,
      emissiveIntensity: 1.8,
      metalness: 0.75,
      roughness: 0.18,
    });
    const star = new THREE.Mesh(starGeo, starMat);
    star.position.y = 2.1;
    g.add(star);

    const starHalo = makeHaloSprite(assets.glowGold, 0.78, 0.75);
    starHalo.position.y = 2.1;
    g.add(starHalo);

    // Clustered gifts nestled under the tree
    [
      { x: -0.45, z: 0.42, s: 0.85, color: 0xb82e27 },
      { x: 0.44, z: 0.38, s: 0.72, color: 0x1e5c40 },
      { x: 0.08, z: 0.56, s: 0.65, color: 0xd9a244 },
    ].forEach((b) => {
      const gift = buildDetailedGift(b.color, b.s);
      gift.position.set(b.x, 0.04, b.z);
      gift.rotation.y = b.x * 1.3;
      g.add(gift);
    });
  }

  g.scale.setScalar(scale);
  enableShadows(g);
  return g;
}

/** Detailed gift box with metallic ribbon + twin loop bow */
function buildDetailedGift(boxColor: number, scale = 1): THREE.Group {
  const g = new THREE.Group();
  const boxMat = new THREE.MeshStandardMaterial({ color: boxColor, roughness: 0.55, metalness: 0.08 });
  const ribMat = new THREE.MeshStandardMaterial({ color: 0xf0c96a, metalness: 0.72, roughness: 0.25 });

  const body = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.26, 0.32), boxMat);
  body.position.y = 0.13;
  const lid = new THREE.Mesh(new THREE.BoxGeometry(0.35, 0.07, 0.35), boxMat);
  lid.position.y = 0.275;
  const r1 = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.315, 0.06), ribMat);
  r1.position.y = 0.16;
  const r2 = r1.clone();
  r2.rotation.y = Math.PI / 2;

  // Ribbon bow loops
  const loopGeo = new THREE.TorusGeometry(0.06, 0.018, 8, 16);
  const l1 = new THREE.Mesh(loopGeo, ribMat);
  l1.position.set(-0.055, 0.34, 0);
  l1.rotation.z = 0.35;
  const l2 = new THREE.Mesh(loopGeo, ribMat);
  l2.position.set(0.055, 0.34, 0);
  l2.rotation.z = -0.35;

  g.add(body, lid, r1, r2, l1, l2);
  g.scale.setScalar(scale);
  enableShadows(g);
  return g;
}

/** Realistic alpine timber snow-covered log cabin with glowing mullioned windows & animated smoke */
function buildDetailedCabin(assets: DioramaAssets, animated: AnimatedElement[]): THREE.Group {
  const g = new THREE.Group();

  const logMat = new THREE.MeshStandardMaterial({
    map: assets.log.map,
    bumpMap: assets.log.bumpMap,
    bumpScale: 0.032,
    roughness: 0.82,
  });
  const trimWood = new THREE.MeshStandardMaterial({
    map: assets.walnut.map,
    color: 0x4b2a17,
    roughness: 0.74,
  });
  const roofMat = new THREE.MeshStandardMaterial({ color: 0x7d231d, roughness: 0.72 });
  const snowMat = new THREE.MeshStandardMaterial({
    color: 0xf7f9fc,
    roughness: 0.7,
    bumpMap: assets.snowBump,
    bumpScale: 0.018,
  });
  const stoneMat = new THREE.MeshStandardMaterial({
    map: assets.stone.map,
    bumpMap: assets.stone.bumpMap,
    bumpScale: 0.03,
    roughness: 0.9,
  });
  const warmGlass = new THREE.MeshStandardMaterial({
    color: 0xfff1c4,
    emissive: 0xff9f38,
    emissiveIntensity: 2.35,
    roughness: 0.15,
  });

  // Stone foundation plinth
  const foundation = new THREE.Mesh(new THREE.BoxGeometry(1.26, 0.18, 1.06), stoneMat);
  foundation.position.y = 0.09;
  g.add(foundation);

  // Main timber log cabin walls
  const walls = new THREE.Mesh(new THREE.BoxGeometry(1.18, 0.74, 0.98), logMat);
  walls.position.y = 0.54;
  g.add(walls);

  // Corner vertical log notches
  for (const [cx, cz] of [
    [-0.59, -0.49], [0.59, -0.49], [-0.59, 0.49], [0.59, 0.49],
  ]) {
    const post = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.055, 0.76, 8), trimWood);
    post.position.set(cx, 0.54, cz);
    g.add(post);
  }

  // Front & back triangular gable timber walls (proper A-frame house, NOT a pyramid!)
  const gableShape = new THREE.Shape();
  gableShape.moveTo(-0.59, 0);
  gableShape.lineTo(0.59, 0);
  gableShape.lineTo(0, 0.56);
  gableShape.closePath();
  const gableGeo = new THREE.ExtrudeGeometry(gableShape, { depth: 0.98, bevelEnabled: false });
  gableGeo.translate(0, 0.91, -0.49);
  const gables = new THREE.Mesh(gableGeo, logMat);
  g.add(gables);

  // Overhanging pitched double-slope roof slabs + thick rounded snow blankets!
  const slopeAngle = Math.atan2(0.56, 0.59);
  const slopeLen = Math.hypot(0.56, 0.59) + 0.18;

  for (const side of [-1, 1]) {
    const roofGroup = new THREE.Group();
    const slab = new THREE.Mesh(new THREE.BoxGeometry(slopeLen, 0.075, 1.28), roofMat);
    roofGroup.add(slab);

    // Thick cozy snowdrift blanket hugging the roof slope
    const snowSlab = new THREE.Mesh(new THREE.BoxGeometry(slopeLen * 0.98, 0.085, 1.24), snowMat);
    snowSlab.position.y = 0.068;
    roofGroup.add(snowSlab);

    // Tiny crystal icicles hanging along the roof eave
    const icicleMat = new THREE.MeshPhysicalMaterial({
      color: 0xe6f4ff,
      transparent: true,
      opacity: 0.78,
      roughness: 0.08,
      metalness: 0.1,
    });
    for (let ic = -4; ic <= 4; ic++) {
      const len = 0.06 + Math.abs(Math.sin(ic * 2.3)) * 0.07;
      const icicle = new THREE.Mesh(new THREE.ConeGeometry(0.014, len, 6), icicleMat);
      icicle.rotation.x = Math.PI;
      icicle.position.set(side * (slopeLen * 0.45), -0.05 - len / 2, ic * 0.13);
      roofGroup.add(icicle);
    }

    roofGroup.position.set(side * 0.34, 1.19, 0);
    roofGroup.rotation.z = -side * slopeAngle;
    g.add(roofGroup);
  }

  // Snow ridge cap along top peak
  const ridge = new THREE.Mesh(new THREE.CylinderGeometry(0.068, 0.068, 1.26, 12), snowMat);
  ridge.rotation.x = Math.PI / 2;
  ridge.position.y = 1.5;
  g.add(ridge);

  // Cobblestone chimney with snow rim
  const chimney = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.62, 0.24), stoneMat);
  chimney.position.set(0.34, 1.4, -0.2);
  const chimCap = new THREE.Mesh(new THREE.BoxGeometry(0.29, 0.07, 0.29), snowMat);
  chimCap.position.set(0.34, 1.72, -0.2);
  g.add(chimney, chimCap);

  // Animated wispy translucent chimney smoke puffs rising organically!
  const smokeMatBase = new THREE.MeshStandardMaterial({
    color: 0xe8edf5,
    transparent: true,
    opacity: 0.36,
    roughness: 1,
    depthWrite: false,
  });
  const smokePuffs: Array<{ mesh: THREE.Mesh; mat: THREE.MeshStandardMaterial; phase: number }> = [];
  for (let i = 0; i < 6; i++) {
    const mat = smokeMatBase.clone();
    const puff = new THREE.Mesh(new THREE.SphereGeometry(0.075, 10, 10), mat);
    g.add(puff);
    smokePuffs.push({ mesh: puff, mat, phase: i / 6 });
  }
  animated.push({
    update: (t) => {
      for (const p of smokePuffs) {
        const life = (t * 0.24 + p.phase) % 1;
        p.mesh.position.set(
          0.34 + Math.sin(life * 5 + p.phase * 6) * 0.06 + life * 0.14,
          1.76 + life * 0.62,
          -0.2 + Math.cos(life * 4) * 0.04
        );
        const s = 0.65 + life * 1.45;
        p.mesh.scale.setScalar(s);
        p.mat.opacity = Math.sin(life * Math.PI) * 0.32;
      }
    },
  });

  // Front wooden arched-style door + stone stoop + tiny Christmas holly wreath!
  const doorFrame = new THREE.Mesh(new THREE.BoxGeometry(0.3, 0.5, 0.05), trimWood);
  doorFrame.position.set(0, 0.43, 0.5);
  const door = new THREE.Mesh(
    new THREE.BoxGeometry(0.24, 0.45, 0.06),
    new THREE.MeshStandardMaterial({ color: 0x6f261e, roughness: 0.68 })
  );
  door.position.set(0, 0.42, 0.505);
  const wreath = new THREE.Mesh(
    new THREE.TorusGeometry(0.065, 0.022, 8, 16),
    new THREE.MeshStandardMaterial({ color: 0x1e5c3c, roughness: 0.8 })
  );
  wreath.position.set(0, 0.48, 0.545);
  const wreathBow = new THREE.Mesh(
    new THREE.SphereGeometry(0.022, 8, 8),
    new THREE.MeshStandardMaterial({ color: 0xd6362e })
  );
  wreathBow.position.set(0, 0.415, 0.555);
  const stoop = new THREE.Mesh(new THREE.BoxGeometry(0.38, 0.08, 0.22), stoneMat);
  stoop.position.set(0, 0.12, 0.58);
  g.add(doorFrame, door, wreath, wreathBow, stoop);

  // Recessed glowing multi-pane mullioned windows + warm halos!
  const addWindow = (wx: number, wy: number, wz: number, rotY = 0, wSize = 0.24) => {
    const wg = new THREE.Group();
    const frame = new THREE.Mesh(new THREE.BoxGeometry(wSize + 0.06, wSize + 0.06, 0.05), trimWood);
    const pane = new THREE.Mesh(new THREE.BoxGeometry(wSize, wSize, 0.06), warmGlass);
    const barV = new THREE.Mesh(new THREE.BoxGeometry(0.022, wSize + 0.02, 0.075), trimWood);
    const barH = new THREE.Mesh(new THREE.BoxGeometry(wSize + 0.02, 0.022, 0.075), trimWood);
    const sill = new THREE.Mesh(new THREE.BoxGeometry(wSize + 0.1, 0.035, 0.09), snowMat);
    sill.position.y = -(wSize / 2 + 0.03);
    const halo = makeHaloSprite(assets.glowWarm, wSize * 2.5, 0.48);
    halo.position.z = 0.08;
    wg.add(frame, pane, barV, barH, sill, halo);
    wg.position.set(wx, wy, wz);
    wg.rotation.y = rotY;
    g.add(wg);
  };

  addWindow(-0.36, 0.54, 0.49, 0, 0.23);
  addWindow(0.36, 0.54, 0.49, 0, 0.23);
  // Attic round-ish dormer glow window in gable!
  addWindow(0, 1.12, 0.49, 0, 0.16);
  // Side glowing windows
  addWindow(-0.59, 0.54, 0, -Math.PI / 2, 0.26);
  addWindow(0.59, 0.54, 0, Math.PI / 2, 0.26);
  addWindow(0, 0.54, -0.49, Math.PI, 0.26);

  // Warm interior point light spilling cozy orange light onto the front snow!
  const cabinLight = new THREE.PointLight(0xffa448, 2.2, 3.2);
  cabinLight.position.set(0, 0.55, 0.92);
  g.add(cabinLight);

  // Stepping stones leading out from the cabin door
  for (let s = 0; s < 3; s++) {
    const stone = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.13, 0.04, 10), stoneMat);
    stone.position.set(Math.sin(s * 1.1) * 0.08, 0.02, 0.8 + s * 0.22);
    g.add(stone);
  }

  // Two lush snow-dusted pines framing the cabin
  const pineL = buildOrganicPine(assets, 0.56, true, animated);
  pineL.position.set(-0.96, -0.04, -0.18);
  const pineBack = buildOrganicPine(assets, 0.46, false);
  pineBack.position.set(0.86, -0.06, -0.52);
  g.add(pineL, pineBack);

  enableShadows(g);
  return g;
}

/** Cozy curled ginger tabby cat on a knitted winter pillow with warm bedside lantern */
function buildDetailedCat(assets: DioramaAssets, animated: AnimatedElement[]): THREE.Group {
  const g = new THREE.Group();

  const pillowMat = new THREE.MeshStandardMaterial({ map: assets.knitRed, roughness: 0.9 });
  const furMat = new THREE.MeshStandardMaterial({ map: assets.tabby, roughness: 0.78 });
  const creamFur = new THREE.MeshStandardMaterial({ color: 0xf8e2c4, roughness: 0.82 });
  const pinkMat = new THREE.MeshStandardMaterial({ color: 0xe69595, roughness: 0.65 });
  const redVelvet = new THREE.MeshStandardMaterial({ color: 0xba2c24, roughness: 0.72 });
  const whiteFluff = new THREE.MeshStandardMaterial({
    color: 0xfaf8f2,
    roughness: 0.92,
    bumpMap: assets.snowBump,
    bumpScale: 0.02,
  });

  // Plump tufted round winter cushion
  const cushion = new THREE.Mesh(new THREE.SphereGeometry(0.84, 28, 18), pillowMat);
  cushion.scale.set(1.08, 0.28, 0.98);
  cushion.position.y = 0.14;
  g.add(cushion);

  // Curled cat body (gently breathes!)
  const catGroup = new THREE.Group();
  const body = new THREE.Mesh(new THREE.SphereGeometry(0.52, 24, 18), furMat);
  body.scale.set(1.24, 0.72, 0.96);
  body.position.set(-0.08, 0.46, -0.02);
  catGroup.add(body);

  // Paws tucked neatly under chin
  for (const px of [0.28, 0.48]) {
    const paw = new THREE.Mesh(new THREE.SphereGeometry(0.11, 12, 12), creamFur);
    paw.scale.set(1.2, 0.65, 0.95);
    paw.position.set(px, 0.34, 0.36);
    catGroup.add(paw);
  }

  // Head
  const head = new THREE.Mesh(new THREE.SphereGeometry(0.35, 22, 18), furMat);
  head.position.set(0.38, 0.6, 0.16);
  catGroup.add(head);

  const muzzle = new THREE.Mesh(new THREE.SphereGeometry(0.16, 14, 14), creamFur);
  muzzle.scale.set(1.15, 0.78, 0.85);
  muzzle.position.set(0.58, 0.54, 0.28);
  const nose = new THREE.Mesh(new THREE.SphereGeometry(0.036, 10, 10), pinkMat);
  nose.position.set(0.69, 0.56, 0.34);
  catGroup.add(muzzle, nose);

  // Happy closed sleeping eyes (curved thin arcs)
  const eyeMat = new THREE.MeshBasicMaterial({ color: 0x2b180e });
  for (const [ex, ez, ry] of [
    [0.52, 0.43, 0.45],
    [0.64, 0.29, 0.95],
  ]) {
    const eye = new THREE.Mesh(new THREE.TorusGeometry(0.045, 0.011, 6, 12, Math.PI), eyeMat);
    eye.position.set(ex, 0.62, ez);
    eye.rotation.set(0, ry, Math.PI);
    catGroup.add(eye);
  }

  // Ears with pink inner ear
  const earGeo = new THREE.ConeGeometry(0.11, 0.23, 8);
  const earInnerGeo = new THREE.ConeGeometry(0.065, 0.15, 6);
  const earL = new THREE.Mesh(earGeo, furMat);
  earL.position.set(0.24, 0.91, 0.04);
  earL.rotation.z = 0.28;
  const earLIn = new THREE.Mesh(earInnerGeo, pinkMat);
  earLIn.position.set(0.26, 0.89, 0.08);
  earLIn.rotation.z = 0.28;
  const earR = new THREE.Mesh(earGeo, furMat);
  earR.position.set(0.46, 0.9, 0.34);
  earR.rotation.z = -0.22;
  catGroup.add(earL, earLIn, earR);

  // Plush curled tail wrapping around front
  const tail = new THREE.Mesh(new THREE.TorusGeometry(0.47, 0.095, 12, 24, Math.PI * 1.25), furMat);
  tail.rotation.x = Math.PI / 2;
  tail.rotation.z = -0.4;
  tail.position.set(-0.04, 0.35, 0.14);
  catGroup.add(tail);

  // Velvet Santa Hat tilted playfully
  const brim = new THREE.Mesh(new THREE.TorusGeometry(0.22, 0.062, 10, 20), whiteFluff);
  brim.rotation.x = Math.PI / 2;
  brim.position.set(0.35, 0.91, 0.16);
  const hatCone = new THREE.Mesh(new THREE.ConeGeometry(0.22, 0.46, 16), redVelvet);
  hatCone.position.set(0.23, 1.12, 0.12);
  hatCone.rotation.z = 0.42;
  const pom = new THREE.Mesh(new THREE.SphereGeometry(0.085, 12, 12), whiteFluff);
  pom.position.set(0.06, 1.32, 0.1);
  catGroup.add(brim, hatCone, pom);

  g.add(catGroup);

  animated.push({
    update: (t) => {
      const breath = 1 + Math.sin(t * 1.9) * 0.028;
      body.scale.set(1.24 * breath, 0.72 * breath, 0.96);
    },
  });

  // Cozy miniature brass night-lamp beside cat casting warm amber light!
  const brassMat = new THREE.MeshStandardMaterial({ color: 0xdca74c, metalness: 0.82, roughness: 0.24 });
  const lampBase = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.16, 0.24, 16), brassMat);
  lampBase.position.set(-0.78, 0.2, 0.48);
  const lampGlass = new THREE.Mesh(
    new THREE.SphereGeometry(0.14, 16, 14),
    new THREE.MeshStandardMaterial({
      color: 0xfff3cb,
      emissive: 0xffac42,
      emissiveIntensity: 2.4,
      roughness: 0.15,
    })
  );
  lampGlass.position.set(-0.78, 0.42, 0.48);
  const lampCap = new THREE.Mesh(new THREE.ConeGeometry(0.17, 0.1, 14), brassMat);
  lampCap.position.set(-0.78, 0.56, 0.48);
  const halo = makeHaloSprite(assets.glowWarm, 0.75, 0.65);
  halo.position.set(-0.78, 0.42, 0.48);
  const lampLight = new THREE.PointLight(0xffae4a, 2.4, 3.0);
  lampLight.position.set(-0.78, 0.5, 0.48);
  g.add(lampBase, lampGlass, lampCap, halo, lampLight);

  // Small snowy pine behind cat
  const pine = buildOrganicPine(assets, 0.52, true, animated);
  pine.position.set(-0.62, -0.02, -0.68);
  g.add(pine);

  enableShadows(g);
  return g;
}

/** Cozy midnight glowing study desk with green banker's lamp, books, wax-sealed letter & steaming cocoa */
function buildDetailedDesk(assets: DioramaAssets, animated: AnimatedElement[]): THREE.Group {
  const g = new THREE.Group();
  const deskWood = new THREE.MeshStandardMaterial({
    map: assets.walnut.map,
    bumpMap: assets.walnut.bumpMap,
    bumpScale: 0.015,
    roughness: 0.55,
  });
  const brassMat = new THREE.MeshStandardMaterial({ color: 0xe2b354, metalness: 0.85, roughness: 0.2 });
  const paperMat = new THREE.MeshStandardMaterial({ color: 0xfbf3e2, roughness: 0.9 });

  // Desk top with beveled molding
  const top = new THREE.Mesh(new THREE.BoxGeometry(1.66, 0.09, 0.96), deskWood);
  top.position.y = 0.76;
  const apron = new THREE.Mesh(new THREE.BoxGeometry(1.52, 0.18, 0.84), deskWood);
  apron.position.y = 0.63;
  g.add(top, apron);

  // Twin brass drawer knobs on front apron
  for (const dx of [-0.36, 0.36]) {
    const knob = new THREE.Mesh(new THREE.SphereGeometry(0.032, 10, 10), brassMat);
    knob.position.set(dx, 0.63, 0.44);
    g.add(knob);
  }

  // Turned cylindrical legs
  for (const [lx, lz] of [
    [-0.68, -0.36], [0.68, -0.36], [-0.68, 0.36], [0.68, 0.36],
  ]) {
    const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.032, 0.72, 10), deskWood);
    leg.position.set(lx, 0.36, lz);
    g.add(leg);
  }

  // Vintage emerald-glass banker's lamp casting warm golden desk glow!
  const lBase = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.18, 0.06, 18), brassMat);
  lBase.position.set(-0.5, 0.835, -0.18);
  const lStem = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.025, 0.48, 10), brassMat);
  lStem.position.set(-0.5, 1.08, -0.18);
  const shade = new THREE.Mesh(
    new THREE.CylinderGeometry(0.11, 0.11, 0.34, 16, 1, false, 0, Math.PI),
    new THREE.MeshStandardMaterial({
      color: 0x1a6e4a,
      emissive: 0x0e422a,
      emissiveIntensity: 0.6,
      roughness: 0.18,
      metalness: 0.15,
      side: THREE.DoubleSide,
    })
  );
  shade.rotation.z = Math.PI / 2;
  shade.rotation.y = 0.25;
  shade.position.set(-0.42, 1.32, -0.14);
  const bulb = new THREE.Mesh(
    new THREE.SphereGeometry(0.075, 12, 12),
    new THREE.MeshStandardMaterial({ color: 0xfff3c8, emissive: 0xffba4d, emissiveIntensity: 2.6 })
  );
  bulb.position.set(-0.42, 1.26, -0.14);
  const lampHalo = makeHaloSprite(assets.glowWarm, 0.72, 0.65);
  lampHalo.position.set(-0.42, 1.26, -0.14);
  const deskLight = new THREE.PointLight(0xffb85c, 2.8, 3.2);
  deskLight.position.set(-0.35, 1.24, -0.05);
  g.add(lBase, lStem, shade, bulb, lampHalo, deskLight);

  // Stack of cloth-bound books
  [
    { y: 0.84, c: 0x8f2420, ry: 0.12 },
    { y: 0.91, c: 0x1f4d3b, ry: -0.08 },
  ].forEach((bk) => {
    const book = new THREE.Mesh(
      new THREE.BoxGeometry(0.36, 0.065, 0.26),
      new THREE.MeshStandardMaterial({ color: bk.c, roughness: 0.75 })
    );
    book.position.set(-0.42, bk.y, 0.22);
    book.rotation.y = bk.ry;
    g.add(book);
  });

  // Open parchment letter + red wax seal + fountain pen
  const letter = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.02, 0.34), paperMat);
  letter.position.set(0.08, 0.815, 0.16);
  letter.rotation.y = -0.1;
  const seal = new THREE.Mesh(
    new THREE.CylinderGeometry(0.048, 0.048, 0.016, 14),
    new THREE.MeshStandardMaterial({ color: 0xc22e28, roughness: 0.35 })
  );
  seal.position.set(0.14, 0.83, 0.22);
  g.add(letter, seal);

  // Steaming ceramic hot cocoa mug on desk
  const mug = buildDetailedCocoa(assets, animated);
  mug.scale.setScalar(0.82);
  mug.position.set(0.56, 0.8, 0.22);
  g.add(mug);

  // Miniature tabletop Christmas tree on back-right corner
  const miniPine = buildOrganicPine(assets, 0.38, true, animated);
  miniPine.position.set(0.56, 0.8, -0.2);
  g.add(miniPine);

  enableShadows(g);
  return g;
}

/** Expressive lantern-holding sculpted snowman with knitted scarf & holly top hat */
function buildDetailedSnowman(assets: DioramaAssets, animated: AnimatedElement[]): THREE.Group {
  const g = new THREE.Group();
  const snowMat = new THREE.MeshStandardMaterial({
    color: 0xf6f8fc,
    roughness: 0.74,
    bumpMap: assets.snowBump,
    bumpScale: 0.022,
  });
  const coalMat = new THREE.MeshStandardMaterial({ color: 0x1b1a1c, roughness: 0.35, metalness: 0.1 });
  const scarfMat = new THREE.MeshStandardMaterial({ map: assets.knitRed, roughness: 0.86 });
  const carrotMat = new THREE.MeshStandardMaterial({ color: 0xeb7425, roughness: 0.6 });
  const twigMat = new THREE.MeshStandardMaterial({ color: 0x5c3620, roughness: 0.9 });

  const b1 = new THREE.Mesh(new THREE.SphereGeometry(0.52, 24, 18), snowMat);
  b1.scale.set(1.06, 0.92, 1.04);
  b1.position.y = 0.42;
  const b2 = new THREE.Mesh(new THREE.SphereGeometry(0.38, 24, 18), snowMat);
  b2.position.y = 1.06;
  const head = new THREE.Mesh(new THREE.SphereGeometry(0.28, 22, 18), snowMat);
  head.position.y = 1.58;
  g.add(b1, b2, head);

  // Knitted scarf collar + draping tail
  const scarf = new THREE.Mesh(new THREE.TorusGeometry(0.26, 0.072, 12, 22), scarfMat);
  scarf.rotation.x = Math.PI / 2;
  scarf.position.y = 1.33;
  const scarfTail = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.38, 0.055), scarfMat);
  scarfTail.position.set(0.21, 1.15, 0.21);
  scarfTail.rotation.z = -0.22;
  g.add(scarf, scarfTail);

  // Carrot nose, glossy coal eyes & cheerful smile dots
  const nose = new THREE.Mesh(new THREE.ConeGeometry(0.052, 0.24, 12), carrotMat);
  nose.rotation.x = Math.PI / 2;
  nose.position.set(0, 1.58, 0.34);
  g.add(nose);

  for (const ex of [-0.095, 0.095]) {
    const eye = new THREE.Mesh(new THREE.SphereGeometry(0.032, 10, 10), coalMat);
    eye.position.set(ex, 1.66, 0.25);
    g.add(eye);
  }
  for (let i = -2; i <= 2; i++) {
    const dot = new THREE.Mesh(new THREE.SphereGeometry(0.018, 8, 8), coalMat);
    dot.position.set(i * 0.042, 1.49 + Math.abs(i) * 0.012, 0.26 - Math.abs(i) * 0.012);
    g.add(dot);
  }
  for (const by of [0.92, 1.08, 1.22]) {
    const btn = new THREE.Mesh(new THREE.SphereGeometry(0.036, 10, 10), coalMat);
    btn.position.set(0, by, 0.36);
    g.add(btn);
  }

  // Twig arms (right arm holds a glowing vintage lantern!)
  const armL = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.03, 0.56, 8), twigMat);
  armL.position.set(-0.5, 1.18, 0.05);
  armL.rotation.z = 0.85;
  const armR = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.03, 0.58, 8), twigMat);
  armR.position.set(0.52, 1.18, 0.08);
  armR.rotation.z = -0.95;
  g.add(armL, armR);

  // Glowing brass lantern dangling from right twig hand
  const brass = new THREE.MeshStandardMaterial({ color: 0xdca74c, metalness: 0.8, roughness: 0.24 });
  const lanTop = new THREE.Mesh(new THREE.ConeGeometry(0.09, 0.08, 8), brass);
  lanTop.position.set(0.76, 1.06, 0.1);
  const lanGlow = new THREE.Mesh(
    new THREE.CylinderGeometry(0.065, 0.055, 0.14, 10),
    new THREE.MeshStandardMaterial({ color: 0xfff3c8, emissive: 0xffab42, emissiveIntensity: 2.5 })
  );
  lanGlow.position.set(0.76, 0.96, 0.1);
  const lanHalo = makeHaloSprite(assets.glowWarm, 0.56, 0.65);
  lanHalo.position.set(0.76, 0.96, 0.1);
  const lanLight = new THREE.PointLight(0xffb24c, 2.0, 2.8);
  lanLight.position.set(0.76, 0.96, 0.16);
  g.add(lanTop, lanGlow, lanHalo, lanLight);

  // Velvet top hat with holly leaf & red berries
  const hatBrim = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.32, 0.045, 22), coalMat);
  hatBrim.position.y = 1.84;
  const hatTop = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.22, 0.34, 22), coalMat);
  hatTop.position.y = 2.02;
  const hatBand = new THREE.Mesh(new THREE.CylinderGeometry(0.226, 0.226, 0.065, 22), scarfMat);
  hatBand.position.y = 1.89;
  const berry = new THREE.Mesh(
    new THREE.SphereGeometry(0.032, 8, 8),
    new THREE.MeshStandardMaterial({ color: 0xd9342b, roughness: 0.3 })
  );
  berry.position.set(0.18, 1.9, 0.14);
  g.add(hatBrim, hatTop, hatBand, berry);

  // Snow-dusted pine tree behind snowman
  const pine = buildOrganicPine(assets, 0.54, true, animated);
  pine.position.set(-0.78, -0.04, -0.45);
  g.add(pine);

  enableShadows(g);
  return g;
}

/** Ceramic hot cocoa mug with marshmallows & animated wisps of steam */
function buildDetailedCocoa(assets: DioramaAssets, animated: AnimatedElement[]): THREE.Group {
  const g = new THREE.Group();
  const mugMat = new THREE.MeshStandardMaterial({ color: 0xba2f28, roughness: 0.26, metalness: 0.08 });
  const mug = new THREE.Mesh(new THREE.CylinderGeometry(0.15, 0.125, 0.26, 18), mugMat);
  mug.position.y = 0.13;
  const handle = new THREE.Mesh(new THREE.TorusGeometry(0.085, 0.022, 8, 16, Math.PI), mugMat);
  handle.rotation.z = -Math.PI / 2;
  handle.position.set(0.14, 0.13, 0);
  const cocoa = new THREE.Mesh(
    new THREE.CylinderGeometry(0.135, 0.135, 0.025, 16),
    new THREE.MeshStandardMaterial({ color: 0x4c2918, roughness: 0.32 })
  );
  cocoa.position.y = 0.255;
  g.add(mug, handle, cocoa);

  const mMat = new THREE.MeshStandardMaterial({ color: 0xfffaf2, roughness: 0.85 });
  for (const [mx, mz] of [
    [-0.04, 0.02], [0.045, -0.02], [0.0, 0.05],
  ]) {
    const m = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 0.034, 10), mMat);
    m.position.set(mx, 0.275, mz);
    g.add(m);
  }

  // Subtle animated steam wisps
  const wisps: Array<{ mesh: THREE.Mesh; mat: THREE.MeshBasicMaterial; phase: number }> = [];
  for (let i = 0; i < 3; i++) {
    const mat = new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.25, depthWrite: false });
    const s = new THREE.Mesh(new THREE.SphereGeometry(0.035, 8, 8), mat);
    g.add(s);
    wisps.push({ mesh: s, mat, phase: i / 3 });
  }
  animated.push({
    update: (t) => {
      for (const w of wisps) {
        const life = (t * 0.4 + w.phase) % 1;
        w.mesh.position.set(Math.sin(life * 6 + w.phase * 5) * 0.03, 0.3 + life * 0.28, 0);
        w.mesh.scale.setScalar(0.7 + life * 1.1);
        w.mat.opacity = Math.sin(life * Math.PI) * 0.26;
      }
    },
  });

  enableShadows(g);
  return g;
}

/** Victorian wrought-iron streetlamp with warm glowing globe & snow cap */
function buildVictorianLantern(assets: DioramaAssets): THREE.Group {
  const g = new THREE.Group();
  const iron = new THREE.MeshStandardMaterial({ color: 0x1e242a, metalness: 0.78, roughness: 0.36 });
  const base = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.09, 0.14, 10), iron);
  base.position.y = 0.07;
  const post = new THREE.Mesh(new THREE.CylinderGeometry(0.024, 0.038, 0.72, 10), iron);
  post.position.y = 0.48;
  const cross = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.022, 0.022), iron);
  cross.position.y = 0.74;
  const glass = new THREE.Mesh(
    new THREE.SphereGeometry(0.1, 14, 12),
    new THREE.MeshStandardMaterial({
      color: 0xfff5d4,
      emissive: 0xffb347,
      emissiveIntensity: 2.5,
      roughness: 0.12,
    })
  );
  glass.position.y = 0.88;
  const roof = new THREE.Mesh(new THREE.ConeGeometry(0.135, 0.11, 8), iron);
  roof.position.y = 1.0;
  const snowCap = new THREE.Mesh(
    new THREE.ConeGeometry(0.11, 0.07, 8),
    new THREE.MeshStandardMaterial({ color: 0xf7f9fc, roughness: 0.75 })
  );
  snowCap.position.y = 1.03;

  const halo = makeHaloSprite(assets.glowWarm, 0.62, 0.68);
  halo.position.y = 0.88;
  const light = new THREE.PointLight(0xffb450, 1.8, 2.5);
  light.position.y = 0.88;

  g.add(base, post, cross, glass, roof, snowCap, halo, light);
  enableShadows(g);
  return g;
}

export function buildCenterpieceDiorama(
  type: GlobeCenterpiece,
  assets: DioramaAssets,
  animated: AnimatedElement[]
): THREE.Group {
  switch (type) {
    case 'tree':
      return buildOrganicPine(assets, 1.02, true, animated);
    case 'cat':
      return buildDetailedCat(assets, animated);
    case 'desk':
      return buildDetailedDesk(assets, animated);
    case 'snowman':
      return buildDetailedSnowman(assets, animated);
    case 'cabin':
    default:
      return buildDetailedCabin(assets, animated);
  }
}

export function buildAccessoryDiorama(
  type: GlobeAccessory,
  side: -1 | 1,
  assets: DioramaAssets,
  animated: AnimatedElement[]
): THREE.Group {
  const x = side * 1.02;
  const z = 0.44;
  const groundY = getSnowTerrainY(x, z) + 0.68;

  let obj: THREE.Group;
  if (type === 'gift') {
    obj = buildDetailedGift(side > 0 ? 0xb82e27 : 0x1e5c40, 0.92);
  } else if (type === 'cocoa') {
    obj = buildDetailedCocoa(assets, animated);
  } else {
    obj = buildVictorianLantern(assets);
  }
  obj.position.set(x, groundY - 0.03, z);
  obj.rotation.y = -side * 0.35;
  return obj;
}
