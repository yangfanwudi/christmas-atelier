import { useEffect, useImperativeHandle, useRef, forwardRef } from 'react';
import * as THREE from 'three';
import type { SnowGlobeConfig } from '../lib/globeCodec';
import { audioEngine } from '../lib/audioEngine';
import {
  createPlaqueTexture,
  createStudioEnvMap,
  createTableShadowTexture,
} from '../lib/globeTextures';
import {
  buildAccessoryDiorama,
  buildCenterpieceDiorama,
  buildSnowTerrain,
  createDioramaAssets,
  getSnowTerrainY,
  type AnimatedElement,
} from '../lib/globeDioramas';

export interface SnowGlobeHandle {
  shake: (power?: number, silentSfx?: boolean) => void;
}

interface SnowGlobeCanvasProps {
  config: SnowGlobeConfig;
  onShake?: () => void;
}

/** Custom GLSL optical blown-glass Fresnel & studio window specular dome shader */
function createOpticalGlassMaterial(): THREE.ShaderMaterial {
  return new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    side: THREE.FrontSide,
    blending: THREE.NormalBlending,
    uniforms: {
      uRimColor: { value: new THREE.Color('#cce4ff') },
      uWarmColor: { value: new THREE.Color('#ffe5b8') },
      uCausticColor: { value: new THREE.Color('#f7c976') },
    },
    vertexShader: /* glsl */ `
      varying vec3 vNormalView;
      varying vec3 vViewDir;
      varying vec3 vLocalPos;
      void main() {
        vLocalPos = position;
        vec4 mvPos = modelViewMatrix * vec4(position, 1.0);
        vNormalView = normalize(normalMatrix * normal);
        vViewDir = normalize(-mvPos.xyz);
        gl_Position = projectionMatrix * mvPos;
      }
    `,
    fragmentShader: /* glsl */ `
      uniform vec3 uRimColor;
      uniform vec3 uWarmColor;
      uniform vec3 uCausticColor;
      varying vec3 vNormalView;
      varying vec3 vViewDir;
      varying vec3 vLocalPos;

      void main() {
        vec3 N = normalize(vNormalView);
        vec3 V = normalize(vViewDir);
        float ndotv = clamp(dot(N, V), 0.0, 1.0);

        // Physical Schlick Fresnel rim glow (transparent center, luminous blown-glass edge)
        float fresnel = pow(1.0 - ndotv, 3.1);
        float outerEdge = pow(1.0 - ndotv, 6.2);

        // Smooth curved primary key studio window specular (upper-left)
        vec3 L1 = normalize(vec3(-0.55, 0.72, 0.58));
        vec3 H1 = normalize(L1 + V);
        float spec1 = pow(max(dot(N, H1), 0.0), 38.0) * 0.58;
        float spec1Tight = pow(max(dot(N, H1), 0.0), 190.0) * 0.62;

        // Soft secondary warm fireplace bounce highlight (right rim)
        vec3 L2 = normalize(vec3(0.75, 0.22, 0.35));
        vec3 H2 = normalize(L2 + V);
        float spec2 = pow(max(dot(N, H2), 0.0), 22.0) * 0.24;

        // Delicate liquid-glass meniscus & golden internal caustic band near base collar
        float baseBand = smoothstep(-0.75, -1.35, vLocalPos.y) * smoothstep(-1.75, -1.15, vLocalPos.y);
        float caustic = baseBand * (0.28 + 0.45 * fresnel);

        vec3 col = mix(uRimColor, vec3(1.0), outerEdge * 0.55) * (fresnel * 0.58);
        col += uWarmColor * (spec1 + spec1Tight + spec2);
        col += uCausticColor * caustic * 0.55;

        float alpha = clamp(
          0.03 + fresnel * 0.48 + outerEdge * 0.28 + spec1 * 0.7 + spec1Tight * 0.8 + spec2 * 0.35 + caustic * 0.26,
          0.0,
          0.86
        );
        gl_FragColor = vec4(col, alpha);
      }
    `,
  });
}

/** Custom GLSL soft bokeh & crystalline sparkle snowstorm shader */
function createSnowShaderMaterial(): THREE.ShaderMaterial {
  return new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    blending: THREE.NormalBlending,
    uniforms: {
      uColor: { value: new THREE.Color('#fbfdff') },
      uSparkleColor: { value: new THREE.Color('#fff5d6') },
      uTime: { value: 0 },
      uSizeScale: { value: 1.0 },
      uPixelRatio: { value: Math.min(window.devicePixelRatio || 1, 2) },
    },
    vertexShader: /* glsl */ `
      attribute float aSize;
      attribute float aAlpha;
      attribute float aPhase;
      uniform float uTime;
      uniform float uSizeScale;
      uniform float uPixelRatio;
      varying float vAlpha;
      varying float vTwinkle;

      void main() {
        vec4 mvPos = modelViewMatrix * vec4(position, 1.0);
        float twinkle = 0.65 + 0.35 * sin(uTime * 3.4 + aPhase);
        vTwinkle = twinkle;
        vAlpha = aAlpha * (0.72 + 0.28 * twinkle);
        float ptSize = aSize * uSizeScale * uPixelRatio * (34.0 / max(1.5, -mvPos.z));
        gl_PointSize = clamp(ptSize, 1.6, 18.0);
        gl_Position = projectionMatrix * mvPos;
      }
    `,
    fragmentShader: /* glsl */ `
      uniform vec3 uColor;
      uniform vec3 uSparkleColor;
      varying float vAlpha;
      varying float vTwinkle;

      void main() {
        float d = length(gl_PointCoord - vec2(0.5));
        if (d > 0.5) discard;
        // Soft fluffy bokeh disk with crisp crystalline core
        float core = smoothstep(0.5, 0.08, d);
        float alpha = pow(core, 1.55) * vAlpha;
        vec3 col = mix(uColor, uSparkleColor, clamp((vTwinkle - 0.72) * 2.5, 0.0, 0.65));
        gl_FragColor = vec4(col, alpha);
      }
    `,
  });
}

/** Smooth heirloom turned walnut wood pedestal built via LatheGeometry */
function buildHeirloomPedestal(walnutTex: { map: THREE.CanvasTexture; bumpMap: THREE.CanvasTexture }) {
  const group = new THREE.Group();

  // Contoured classical ogee wood base profile (radius, y)
  const pts = [
    new THREE.Vector2(0.0, -2.02),
    new THREE.Vector2(1.94, -2.02),
    new THREE.Vector2(1.98, -1.94),
    new THREE.Vector2(1.95, -1.84),
    new THREE.Vector2(1.86, -1.78),
    new THREE.Vector2(1.82, -1.66),
    new THREE.Vector2(1.74, -1.42),
    new THREE.Vector2(1.66, -1.16),
    new THREE.Vector2(1.61, -1.04),
    new THREE.Vector2(1.52, -0.97),
    new THREE.Vector2(0.0, -0.97),
  ];
  const latheGeo = new THREE.LatheGeometry(pts, 64);
  const woodMat = new THREE.MeshPhysicalMaterial({
    map: walnutTex.map,
    bumpMap: walnutTex.bumpMap,
    bumpScale: 0.014,
    roughness: 0.34,
    metalness: 0.04,
    clearcoat: 0.58,
    clearcoatRoughness: 0.22,
  });
  const baseMesh = new THREE.Mesh(latheGeo, woodMat);
  baseMesh.castShadow = true;
  baseMesh.receiveShadow = true;
  group.add(baseMesh);

  // Turned antique brass upper & lower decorative fillet rings
  const brassMat = new THREE.MeshStandardMaterial({
    color: 0xdcb056,
    metalness: 0.88,
    roughness: 0.22,
  });
  const upperCollar = new THREE.Mesh(new THREE.TorusGeometry(1.57, 0.068, 18, 64), brassMat);
  upperCollar.rotation.x = Math.PI / 2;
  upperCollar.position.y = -0.97;
  const innerLip = new THREE.Mesh(new THREE.TorusGeometry(1.48, 0.036, 12, 56), brassMat);
  innerLip.rotation.x = Math.PI / 2;
  innerLip.position.y = -0.93;
  const lowerTrim = new THREE.Mesh(new THREE.TorusGeometry(1.88, 0.03, 12, 64), brassMat);
  lowerTrim.rotation.x = Math.PI / 2;
  lowerTrim.position.y = -1.79;
  group.add(upperCollar, innerLip, lowerTrim);

  // Dark velvet recessed rim inside brass seat
  const feltMat = new THREE.MeshStandardMaterial({ color: 0x1a0e09, roughness: 0.96 });
  const feltDisc = new THREE.Mesh(new THREE.CylinderGeometry(1.52, 1.52, 0.06, 48), feltMat);
  feltDisc.position.y = -0.95;
  group.add(feltDisc);

  return group;
}

export const SnowGlobeCanvas = forwardRef<SnowGlobeHandle, SnowGlobeCanvasProps>(
  function SnowGlobeCanvas({ config, onShake }, ref) {
    const mountRef = useRef<HTMLDivElement | null>(null);
    const shakeEnergyRef = useRef(0.95);
    const vortexRef = useRef(0.65);

    const refs = useRef<{
      miniatureRoot: THREE.Group;
      animated: AnimatedElement[];
      assets: ReturnType<typeof createDioramaAssets>;
      plaqueMat: THREE.MeshStandardMaterial;
      keyLight: THREE.DirectionalLight;
      rimLight: THREE.PointLight;
      fillLight: THREE.PointLight;
      glassShader: THREE.ShaderMaterial;
      snowShader: THREE.ShaderMaterial;
      targetRotY: number;
      targetRotX: number;
    } | null>(null);

    const triggerShake = (power = 1.15, silentSfx = false) => {
      shakeEnergyRef.current = Math.min(2.3, Math.max(shakeEnergyRef.current, 0.65) + power);
      vortexRef.current = (Math.random() > 0.5 ? 1 : -1) * (1.25 + Math.random() * 0.85);
      if (!silentSfx) {
        audioEngine.playGlassGrab();
        audioEngine.playShakeChime();
      }
      onShake?.();
    };

    useImperativeHandle(ref, () => ({ shake: triggerShake }));

    useEffect(() => {
      const container = mountRef.current;
      if (!container) return;

      const width = container.clientWidth || 460;
      const height = container.clientHeight || 500;

      const scene = new THREE.Scene();
      const aspect = width / height;
      const camera = new THREE.PerspectiveCamera(34, aspect, 0.1, 40);
      camera.position.set(0, 1.32, aspect < 0.92 ? 8.75 / Math.max(0.76, aspect) : 8.75);
      camera.lookAt(0, 0.22, 0);

      const renderer = new THREE.WebGLRenderer({
        antialias: true,
        alpha: true,
        powerPreference: 'high-performance',
      });
      renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
      renderer.setSize(width, height);
      renderer.toneMapping = THREE.ACESFilmicToneMapping;
      renderer.toneMappingExposure = 1.14;
      renderer.shadowMap.enabled = true;
      renderer.shadowMap.type = THREE.PCFSoftShadowMap;
      container.innerHTML = '';
      container.appendChild(renderer.domElement);

      // Studio HDRI reflections via PMREMGenerator!
      const envTex = createStudioEnvMap(renderer);
      scene.environment = envTex;

      const assets = createDioramaAssets();

      // Three-point photographic studio lighting with soft shadows
      const hemi = new THREE.HemisphereLight(0xdcebff, 0x3b2618, 0.72);
      scene.add(hemi);

      const keyLight = new THREE.DirectionalLight(0xffe1b0, 2.15);
      keyLight.position.set(3.4, 5.4, 4.2);
      keyLight.castShadow = true;
      keyLight.shadow.mapSize.set(1024, 1024);
      keyLight.shadow.camera.near = 1;
      keyLight.shadow.camera.far = 14;
      keyLight.shadow.camera.left = -2.6;
      keyLight.shadow.camera.right = 2.6;
      keyLight.shadow.camera.top = 2.6;
      keyLight.shadow.camera.bottom = -2.6;
      keyLight.shadow.bias = -0.0008;
      keyLight.shadow.radius = 3.5;
      scene.add(keyLight);

      const rimLight = new THREE.PointLight(0x88bfff, 2.4, 15);
      rimLight.position.set(-3.6, 2.8, -2.8);
      scene.add(rimLight);

      const fillLight = new THREE.PointLight(0xffbe73, 1.4, 12);
      fillLight.position.set(2.4, -0.5, 3.8);
      scene.add(fillLight);

      // Grounding tabletop contact shadow + subtle golden glass caustic pool
      const tableShadowTex = createTableShadowTexture();
      const tableShadow = new THREE.Mesh(
        new THREE.PlaneGeometry(5.6, 5.6),
        new THREE.MeshBasicMaterial({
          map: tableShadowTex,
          transparent: true,
          depthWrite: false,
        })
      );
      tableShadow.rotation.x = -Math.PI / 2;
      tableShadow.position.y = -1.84;
      scene.add(tableShadow);

      // Main globe root group
      const globeRoot = new THREE.Group();
      globeRoot.position.y = 0.2;
      scene.add(globeRoot);

      // 1. Heirloom Turned Walnut Pedestal + Curved Brushed Brass Plaque
      const pedestal = buildHeirloomPedestal(assets.walnut);
      globeRoot.add(pedestal);

      const plaqueTex = createPlaqueTexture(config.engraving);
      const plaqueMat = new THREE.MeshStandardMaterial({
        map: plaqueTex,
        metalness: 0.78,
        roughness: 0.26,
      });
      const plaqueGeo = new THREE.CylinderGeometry(1.71, 1.79, 0.37, 44, 1, true, -0.54, 1.08);
      const plaqueMesh = new THREE.Mesh(plaqueGeo, plaqueMat);
      plaqueMesh.position.y = -1.39;
      globeRoot.add(plaqueMesh);

      // 2. Sculpted Undulating Snow Terrain Mound
      const snowTerrain = buildSnowTerrain(assets);
      globeRoot.add(snowTerrain);

      // 3. Miniature Diorama Container
      const miniatureRoot = new THREE.Group();
      miniatureRoot.position.y = -0.68;
      globeRoot.add(miniatureRoot);

      // 4. Blown Crystal Glass Dome (Physical Env Reflection + Analytical Fresnel Optical Shader)
      const domeCenterY = 0.44;
      const glassOuterPhys = new THREE.Mesh(
        new THREE.SphereGeometry(1.99, 64, 48),
        new THREE.MeshPhysicalMaterial({
          color: 0xf4f9ff,
          transparent: true,
          opacity: 0.12,
          roughness: 0.03,
          metalness: 0.02,
          clearcoat: 1.0,
          clearcoatRoughness: 0.02,
          ior: 1.48,
          reflectivity: 1.0,
          envMapIntensity: 2.0,
          depthWrite: false,
        })
      );
      glassOuterPhys.position.y = domeCenterY;
      glassOuterPhys.renderOrder = 4;
      globeRoot.add(glassOuterPhys);

      const glassShader = createOpticalGlassMaterial();
      const glassOptical = new THREE.Mesh(new THREE.SphereGeometry(2.005, 64, 48), glassShader);
      glassOptical.position.y = domeCenterY;
      glassOptical.renderOrder = 5;
      globeRoot.add(glassOptical);

      // 5. 2,200 Soft Bokeh Snowflakes with Natural Terrain Landing (NO perimeter ring!)
      const count = 2200;
      const positions = new Float32Array(count * 3);
      const velocities = new Float32Array(count * 3);
      const sizes = new Float32Array(count);
      const alphas = new Float32Array(count);
      const phases = new Float32Array(count);
      const settled = new Uint8Array(count);

      const maxR = 1.84;

      const spawnAirFlake = (i: number, loftHigh = false) => {
        const u = Math.random();
        const v = Math.random();
        const theta = u * Math.PI * 2;
        const phi = Math.acos(2 * v - 1);
        const r = Math.cbrt(Math.random()) * maxR * 0.96;
        const x = r * Math.sin(phi) * Math.cos(theta);
        const z = r * Math.sin(phi) * Math.sin(theta);
        const floorH = getSnowTerrainY(x, z);
        const rawY = loftHigh
          ? domeCenterY + 0.35 + Math.random() * 1.42
          : domeCenterY + r * Math.cos(phi);
        positions[i * 3] = x;
        positions[i * 3 + 1] = Math.max(floorH + 0.06, Math.min(domeCenterY + 1.82, rawY));
        positions[i * 3 + 2] = z;

        velocities[i * 3] = (Math.random() - 0.5) * 0.014;
        velocities[i * 3 + 1] = -(0.003 + Math.random() * 0.0075);
        velocities[i * 3 + 2] = (Math.random() - 0.5) * 0.014;
        settled[i] = 0;
        alphas[i] = 0.45 + Math.random() * 0.5;
      };

      for (let i = 0; i < count; i++) {
        spawnAirFlake(i, false);
        // Varied bokeh sizes: mostly fine crystal dust + medium flakes + a few dreamy large foreground flakes
        const roll = Math.random();
        sizes[i] = roll > 0.93 ? 2.4 + Math.random() * 1.3 : roll > 0.55 ? 1.15 + Math.random() * 0.9 : 0.55 + Math.random() * 0.55;
        phases[i] = Math.random() * Math.PI * 2;
      }

      const snowGeo = new THREE.BufferGeometry();
      snowGeo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
      snowGeo.setAttribute('aSize', new THREE.BufferAttribute(sizes, 1));
      snowGeo.setAttribute('aAlpha', new THREE.BufferAttribute(alphas, 1));
      snowGeo.setAttribute('aPhase', new THREE.BufferAttribute(phases, 1));

      const snowShader = createSnowShaderMaterial();
      const snowPoints = new THREE.Points(snowGeo, snowShader);
      snowPoints.renderOrder = 3;
      globeRoot.add(snowPoints);

      refs.current = {
        miniatureRoot,
        animated: [],
        assets,
        plaqueMat,
        keyLight,
        rimLight,
        fillLight,
        glassShader,
        snowShader,
        targetRotY: 0,
        targetRotX: 0,
      };

      // Pointer drag & flick-to-shake interaction
      let dragging = false;
      let lastX = 0;
      let lastY = 0;
      let pointerSpeed = 0;
      let lastShakeAt = 0;

      const onPointerDown = (e: PointerEvent) => {
        dragging = true;
        lastX = e.clientX;
        lastY = e.clientY;
        pointerSpeed = 0;
        audioEngine.playGlassGrab();
        renderer.domElement.setPointerCapture(e.pointerId);
      };

      const onPointerMove = (e: PointerEvent) => {
        if (!dragging || !refs.current) return;
        const dx = e.clientX - lastX;
        const dy = e.clientY - lastY;
        lastX = e.clientX;
        lastY = e.clientY;

        refs.current.targetRotY += dx * 0.011;
        refs.current.targetRotX = Math.max(
          -0.34,
          Math.min(0.34, refs.current.targetRotX + dy * 0.0065)
        );

        const speed = Math.hypot(dx, dy);
        pointerSpeed = Math.max(pointerSpeed, Math.min(2.0, speed * 0.05));
        if (speed > 13) {
          shakeEnergyRef.current = Math.min(2.35, shakeEnergyRef.current + speed * 0.02);
          vortexRef.current = Math.sign(dx || 1) * Math.min(2.2, speed * 0.045);
          const now = performance.now();
          if (speed > 38 && now - lastShakeAt > 650) {
            lastShakeAt = now;
            audioEngine.playShakeChime();
            onShake?.();
          }
        }
      };

      const onPointerUp = (e: PointerEvent) => {
        if (dragging) audioEngine.playBaseSettle(Math.min(1, 0.4 + pointerSpeed * 0.4));
        dragging = false;
        pointerSpeed = 0;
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

      const ro = new ResizeObserver(() => {
        if (!container) return;
        const w = container.clientWidth || 340;
        const h = container.clientHeight || 360;
        const nextAspect = w / h;
        camera.aspect = nextAspect;
        camera.position.z = nextAspect < 0.92 ? 8.75 / Math.max(0.76, nextAspect) : 8.75;
        camera.updateProjectionMatrix();
        renderer.setSize(w, h);
      });
      ro.observe(container);

      let raf = 0;
      let t = 0;

      const animate = () => {
        raf = requestAnimationFrame(animate);
        t += 0.016;
        const state = refs.current;
        if (!state) return;

        // Smooth diorama animations (chimney smoke, fairy lights, cat breathing, cocoa steam)
        for (const anim of state.animated) {
          anim.update(t);
        }
        snowShader.uniforms.uTime.value = t;

        if (!dragging) {
          state.targetRotX *= 0.94;
        }
        const idleSway = Math.sin(t * 0.38) * 0.22;
        const desiredY = state.targetRotY + (dragging ? 0 : idleSway);
        const jitter = shakeEnergyRef.current > 0.72 ? (shakeEnergyRef.current - 0.72) * 0.045 : 0;
        globeRoot.rotation.y += (desiredY - globeRoot.rotation.y) * 0.095;
        globeRoot.rotation.x += (state.targetRotX - globeRoot.rotation.x) * 0.095;
        globeRoot.rotation.z = Math.sin(t * 27) * jitter;

        shakeEnergyRef.current *= 0.988;
        vortexRef.current *= 0.984;
        pointerSpeed *= 0.88;
        const energy = shakeEnergyRef.current;
        const swirl = vortexRef.current;
        audioEngine.updateGlobeSwirl(pointerSpeed, energy);

        const posArr = snowGeo.attributes.position.array as Float32Array;
        const alphaArr = snowGeo.attributes.aAlpha.array as Float32Array;

        for (let i = 0; i < count; i++) {
          const ix = i * 3;
          let x = posArr[ix];
          let y = posArr[ix + 1];
          let z = posArr[ix + 2];

          if (settled[i]) {
            if (energy > 0.34) {
              // Burst upward organically from across the snowbed when shaken!
              settled[i] = 0;
              const angle = Math.random() * Math.PI * 2;
              const rad = Math.sqrt(Math.random()) * 1.42;
              x = Math.cos(angle) * rad;
              z = Math.sin(angle) * rad;
              y = getSnowTerrainY(x, z) + 0.05;
              velocities[ix] = (Math.random() - 0.5) * 0.045 * energy;
              velocities[ix + 1] = 0.022 + Math.random() * 0.048 * energy;
              velocities[ix + 2] = (Math.random() - 0.5) * 0.045 * energy;
              alphaArr[i] = 0.5 + Math.random() * 0.45;
            } else {
              // Fade out smoothly into the snowdrift (eliminates ugly base ring!)
              alphaArr[i] *= 0.9;
              if (alphaArr[i] < 0.02 && Math.random() < 0.0045) {
                // Keep a gentle serene snowdrift alive even at rest
                spawnAirFlake(i, true);
                x = posArr[ix];
                y = posArr[ix + 1];
                z = posArr[ix + 2];
              }
            }
          } else {
            const vortexForce = swirl * 0.011 * Math.max(0.22, energy);
            velocities[ix] += -z * vortexForce + Math.sin(t * 1.6 + phases[i]) * 0.00048;
            velocities[ix + 2] += x * vortexForce + Math.cos(t * 1.4 + phases[i]) * 0.00048;

            // Gentle glycerin drag + gravity
            velocities[ix + 1] -= 0.00038;
            velocities[ix] *= 0.968;
            velocities[ix + 1] = Math.max(-0.0125, velocities[ix + 1] * 0.982);
            velocities[ix + 2] *= 0.968;

            x += velocities[ix];
            y += velocities[ix + 1];
            z += velocities[ix + 2];

            // Soft interior spherical wall bounce (slightly inside glass to prevent edge clipping)
            const dy = y - domeCenterY;
            const dist = Math.sqrt(x * x + dy * dy + z * z);
            if (dist > maxR) {
              const s = (maxR * 0.985) / dist;
              x *= s;
              y = domeCenterY + dy * s;
              z *= s;
              velocities[ix] *= -0.35;
              velocities[ix + 2] *= -0.35;
            }

            // Land cleanly on sculpted undulating snow terrain!
            const terrainY = getSnowTerrainY(x, z);
            if (y <= terrainY) {
              y = terrainY;
              settled[i] = 1;
              velocities[ix] = 0;
              velocities[ix + 1] = 0;
              velocities[ix + 2] = 0;
            }
          }

          posArr[ix] = x;
          posArr[ix + 1] = y;
          posArr[ix + 2] = z;
        }

        snowGeo.attributes.position.needsUpdate = true;
        snowGeo.attributes.aAlpha.needsUpdate = true;
        renderer.render(scene, camera);
      };

      raf = requestAnimationFrame(animate);

      return () => {
        audioEngine.updateGlobeSwirl(0, 0);
        cancelAnimationFrame(raf);
        ro.disconnect();
        renderer.domElement.removeEventListener('pointerdown', onPointerDown);
        renderer.domElement.removeEventListener('pointermove', onPointerMove);
        renderer.domElement.removeEventListener('pointerup', onPointerUp);
        renderer.domElement.removeEventListener('pointercancel', onPointerUp);
        envTex.dispose();
        tableShadowTex.dispose();
        plaqueTex.dispose();
        assets.dispose();
        renderer.dispose();
      };
    }, []);

    // Reactively rebuild diorama, plaque inscription, lighting mood, and snow style
    useEffect(() => {
      const state = refs.current;
      if (!state) return;

      while (state.miniatureRoot.children.length > 0) {
        state.miniatureRoot.remove(state.miniatureRoot.children[0]);
      }
      state.animated = [];

      const centerObj = buildCenterpieceDiorama(config.centerpiece, state.assets, state.animated);
      const centerGroundY = getSnowTerrainY(0, 0) + 0.68;
      centerObj.position.y = centerGroundY - 0.04;
      state.miniatureRoot.add(centerObj);

      config.accessories.slice(0, 2).forEach((acc, i) => {
        state.miniatureRoot.add(
          buildAccessoryDiorama(acc, i === 0 ? -1 : 1, state.assets, state.animated)
        );
      });

      const oldMap = state.plaqueMat.map;
      state.plaqueMat.map = createPlaqueTexture(config.engraving);
      state.plaqueMat.needsUpdate = true;
      oldMap?.dispose();

      if (config.mood === 'hearth') {
        state.keyLight.color.setHex(0xffc98a);
        state.rimLight.color.setHex(0xff844c);
        state.fillLight.color.setHex(0xffaa5c);
        state.glassShader.uniforms.uRimColor.value.set('#ffd4aa');
        state.glassShader.uniforms.uCausticColor.value.set('#ffaa52');
      } else if (config.mood === 'aurora') {
        state.keyLight.color.setHex(0xd6fff0);
        state.rimLight.color.setHex(0x9a8cff);
        state.fillLight.color.setHex(0x88f0d8);
        state.glassShader.uniforms.uRimColor.value.set('#b8f5e8');
        state.glassShader.uniforms.uCausticColor.value.set('#9bb4ff');
      } else {
        state.keyLight.color.setHex(0xffe1b0);
        state.rimLight.color.setHex(0x88bfff);
        state.fillLight.color.setHex(0xffbe73);
        state.glassShader.uniforms.uRimColor.value.set('#cce4ff');
        state.glassShader.uniforms.uCausticColor.value.set('#f7c976');
      }

      if (config.snowStyle === 'golddust') {
        state.snowShader.uniforms.uColor.value.set('#ffe599');
        state.snowShader.uniforms.uSparkleColor.value.set('#fff9df');
        state.snowShader.uniforms.uSizeScale.value = 0.95;
      } else if (config.snowStyle === 'blizzard') {
        state.snowShader.uniforms.uColor.value.set('#ffffff');
        state.snowShader.uniforms.uSparkleColor.value.set('#e8f4ff');
        state.snowShader.uniforms.uSizeScale.value = 1.32;
      } else {
        state.snowShader.uniforms.uColor.value.set('#fbfdff');
        state.snowShader.uniforms.uSparkleColor.value.set('#fff5d6');
        state.snowShader.uniforms.uSizeScale.value = 1.04;
      }
    }, [config]);

    return (
      <div
        ref={mountRef}
        className="h-[345px] w-full cursor-grab touch-none active:cursor-grabbing sm:h-[510px]"
      />
    );
  }
);
