import React, { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import {
  FontAwesomeIcon,
  faBolt,
  faShieldHalved,
} from '../lib/fontawesome';
import {
  faCheck,
  faQrcode,
  faRotate,
  faStore,
} from '@fortawesome/free-solid-svg-icons';

export type Hero3DMode = 'qr' | 'paid' | 'store';

interface Hero3DSceneProps {
  orderAmount: number;
  orderId: string;
  receivedToday: number;
  externalPaid?: boolean;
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
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function paintCardFrontTexture(
  canvas: HTMLCanvasElement,
  mode: Hero3DMode,
  amount: number,
  orderId: string
) {
  const w = canvas.width;
  const h = canvas.height;
  const ctx = canvas.getContext('2d');
  if (!ctx) return;

  ctx.clearRect(0, 0, w, h);

  // Base obsidian-crimson studio gradient
  const bg = ctx.createLinearGradient(0, 0, w, h);
  if (mode === 'paid') {
    bg.addColorStop(0, '#072a1d');
    bg.addColorStop(0.45, '#091410');
    bg.addColorStop(1, '#050807');
  } else if (mode === 'store') {
    bg.addColorStop(0, '#3a0616');
    bg.addColorStop(0.5, '#17040b');
    bg.addColorStop(1, '#090205');
  } else {
    bg.addColorStop(0, '#460516');
    bg.addColorStop(0.42, '#1a040a');
    bg.addColorStop(1, '#0a0204');
  }
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, w, h);

  // Subtle corner radial accents
  const glow = ctx.createRadialGradient(w * 0.85, h * 0.12, 10, w * 0.85, h * 0.12, w * 0.72);
  glow.addColorStop(
    0,
    mode === 'paid'
      ? 'rgba(43, 242, 154, 0.24)'
      : mode === 'store'
      ? 'rgba(255, 184, 52, 0.2)'
      : 'rgba(255, 30, 75, 0.28)'
  );
  glow.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = glow;
  ctx.fillRect(0, 0, w, h);

  // Fine diagonal security micro-lines
  ctx.save();
  ctx.globalAlpha = 0.04;
  ctx.strokeStyle = '#ffffff';
  ctx.lineWidth = 1.5;
  for (let i = -h; i < w + h; i += 24) {
    ctx.beginPath();
    ctx.moveTo(i, 0);
    ctx.lineTo(i + h, h);
    ctx.stroke();
  }
  ctx.restore();

  // Top Header Row
  ctx.fillStyle = '#fff2f4';
  ctx.font = '800 32px Inter, system-ui, sans-serif';
  ctx.fillText('HamroPay', 56, 86);

  // Status tag top right
  const badgeText =
    mode === 'paid' ? 'VERIFIED' : mode === 'store' ? 'STOREFRONT' : 'UPI LIVE';
  const badgeColor =
    mode === 'paid' ? '#2bf29a' : mode === 'store' ? '#ffb834' : '#ff4d6d';

  ctx.save();
  ctx.font = '700 18px Inter, system-ui, sans-serif';
  const tw = ctx.measureText(badgeText).width;
  const bw = tw + 36;
  const bx = w - 56 - bw;
  drawRoundedRect(ctx, bx, 58, bw, 38, 19);
  ctx.fillStyle =
    mode === 'paid'
      ? 'rgba(43, 242, 154, 0.16)'
      : mode === 'store'
      ? 'rgba(255, 184, 52, 0.16)'
      : 'rgba(255, 30, 75, 0.2)';
  ctx.fill();
  ctx.strokeStyle = badgeColor;
  ctx.lineWidth = 1.5;
  ctx.stroke();
  ctx.fillStyle = badgeColor;
  ctx.fillText(badgeText, bx + 18, 83);
  ctx.restore();

  // Amount & Order ID
  const formattedAmt = `₹${amount.toLocaleString('en-IN')}.00`;
  ctx.fillStyle = '#ffffff';
  ctx.font = '800 66px Inter, system-ui, sans-serif';
  ctx.fillText(mode === 'store' ? '₹199.00' : formattedAmt, 56, 184);

  ctx.fillStyle = '#c2a7ad';
  ctx.font = '600 22px "JetBrains Mono", monospace';
  ctx.fillText(
    mode === 'store' ? 'Growth Playbook eBook · PDF' : `Order ${orderId} · T+0 Direct`,
    56,
    224
  );

  // Center Panel: QR / Verified / Store Preview
  const panelX = 88;
  const panelY = 278;
  const panelW = w - 176;
  const panelH = 446;

  if (mode === 'paid') {
    drawRoundedRect(ctx, panelX, panelY, panelW, panelH, 34);
    ctx.fillStyle = 'rgba(13, 56, 38, 0.72)';
    ctx.fill();
    ctx.strokeStyle = 'rgba(43, 242, 154, 0.45)';
    ctx.lineWidth = 2.5;
    ctx.stroke();

    // Check circle
    const cx = w / 2;
    const cy = panelY + 150;
    ctx.beginPath();
    ctx.arc(cx, cy, 66, 0, Math.PI * 2);
    ctx.fillStyle = '#2bf29a';
    ctx.fill();

    ctx.beginPath();
    ctx.moveTo(cx - 28, cy + 2);
    ctx.lineTo(cx - 6, cy + 24);
    ctx.lineTo(cx + 30, cy - 18);
    ctx.strokeStyle = '#041d12';
    ctx.lineWidth = 11;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.stroke();

    ctx.textAlign = 'center';
    ctx.fillStyle = '#ffffff';
    ctx.font = '800 34px Inter, system-ui, sans-serif';
    ctx.fillText('Payment Settled', cx, panelY + 276);

    ctx.fillStyle = '#a7f3d0';
    ctx.font = '600 22px Inter, system-ui, sans-serif';
    ctx.fillText('Credited directly to Cashier UPI', cx, panelY + 320);

    ctx.fillStyle = '#6ee7b7';
    ctx.font = '600 20px "JetBrains Mono", monospace';
    ctx.fillText('UTR 432910948211 · 1.8s', cx, panelY + 368);
    ctx.textAlign = 'left';
  } else if (mode === 'store') {
    drawRoundedRect(ctx, panelX, panelY, panelW, panelH, 34);
    ctx.fillStyle = 'rgba(28, 7, 13, 0.85)';
    ctx.fill();
    ctx.strokeStyle = 'rgba(255, 184, 52, 0.35)';
    ctx.lineWidth = 2;
    ctx.stroke();

    // Digital Product Cover inside card
    drawRoundedRect(ctx, panelX + 34, panelY + 34, panelW - 68, 210, 22);
    const cg = ctx.createLinearGradient(panelX + 34, panelY + 34, panelX + panelW - 34, panelY + 244);
    cg.addColorStop(0, '#ff1e4b');
    cg.addColorStop(1, '#7c0622');
    ctx.fillStyle = cg;
    ctx.fill();

    ctx.fillStyle = '#ffffff';
    ctx.font = '800 30px Inter, system-ui, sans-serif';
    ctx.fillText('Growth Playbook', panelX + 60, panelY + 112);
    ctx.fillStyle = 'rgba(255,242,244,0.85)';
    ctx.font = '600 21px Inter, system-ui, sans-serif';
    ctx.fillText('120 Pages · Instant Download', panelX + 60, panelY + 150);

    ctx.fillStyle = '#ffb834';
    ctx.font = '700 18px Inter, system-ui, sans-serif';
    ctx.fillText('AUTO DELIVERY ENABLED', panelX + 60, panelY + 210);

    // Features rows
    ctx.fillStyle = '#fff2f4';
    ctx.font = '700 22px Inter, system-ui, sans-serif';
    ctx.fillText('Instant UPI Checkout', panelX + 36, panelY + 304);
    ctx.fillStyle = '#c2a7ad';
    ctx.font = '500 20px Inter, system-ui, sans-serif';
    ctx.fillText('Private file link unlocks right after pay', panelX + 36, panelY + 340);

    drawRoundedRect(ctx, panelX + 34, panelY + 368, panelW - 68, 50, 14);
    ctx.fillStyle = '#ff1e4b';
    ctx.fill();
    ctx.textAlign = 'center';
    ctx.fillStyle = '#ffffff';
    ctx.font = '800 21px Inter, system-ui, sans-serif';
    ctx.fillText('Pay ₹199 via any UPI App', w / 2, panelY + 401);
    ctx.textAlign = 'left';
  } else {
    // Crisp White QR Card Frame
    drawRoundedRect(ctx, panelX, panelY, panelW, panelH, 34);
    ctx.fillStyle = '#ffffff';
    ctx.fill();

    // Deterministic 21x21 QR matrix
    const qrMargin = 38;
    const qrArea = Math.min(panelW, panelH) - qrMargin * 2;
    const ox = (w - qrArea) / 2;
    const oy = panelY + (panelH - qrArea) / 2;
    const cells = 21;
    const cellSize = qrArea / cells;

    ctx.fillStyle = '#0e0205';
    let seed = 1337 + amount;
    const nextRand = () => {
      seed = (seed * 16807) % 2147483647;
      return seed / 2147483647;
    };

    const isFinder = (r: number, c: number) =>
      (r < 7 && c < 7) || (r < 7 && c >= cells - 7) || (r >= cells - 7 && c < 7);

    for (let r = 0; r < cells; r++) {
      for (let c = 0; c < cells; c++) {
        if (isFinder(r, c)) continue;
        if (nextRand() > 0.48) {
          ctx.fillRect(
            ox + c * cellSize + 0.5,
            oy + r * cellSize + 0.5,
            cellSize - 1,
            cellSize - 1
          );
        }
      }
    }

    // Finder patterns
    const drawFinder = (r0: number, c0: number) => {
      const fx = ox + c0 * cellSize;
      const fy = oy + r0 * cellSize;
      const fs = cellSize * 7;
      ctx.fillStyle = '#0e0205';
      drawRoundedRect(ctx, fx, fy, fs, fs, 10);
      ctx.fill();

      ctx.fillStyle = '#ffffff';
      drawRoundedRect(ctx, fx + cellSize, fy + cellSize, cellSize * 5, cellSize * 5, 6);
      ctx.fill();

      ctx.fillStyle = '#ff1e4b';
      drawRoundedRect(ctx, fx + cellSize * 2, fy + cellSize * 2, cellSize * 3, cellSize * 3, 4);
      ctx.fill();
    };
    drawFinder(0, 0);
    drawFinder(0, cells - 7);
    drawFinder(cells - 7, 0);
  }

  // Bottom App Strip
  const apps = ['GPay', 'PhonePe', 'Paytm', 'BHIM'];
  const pillW = 112;
  const gap = 14;
  const totalW = apps.length * pillW + (apps.length - 1) * gap;
  const startX = (w - totalW) / 2;
  const pillY = h - 104;

  apps.forEach((app, idx) => {
    const px = startX + idx * (pillW + gap);
    drawRoundedRect(ctx, px, pillY, pillW, 44, 22);
    ctx.fillStyle = 'rgba(255, 255, 255, 0.08)';
    ctx.fill();
    ctx.strokeStyle = 'rgba(255, 77, 109, 0.35)';
    ctx.lineWidth = 1.5;
    ctx.stroke();

    ctx.textAlign = 'center';
    ctx.fillStyle = '#ffd6de';
    ctx.font = '700 18px Inter, system-ui, sans-serif';
    ctx.fillText(app, px + pillW / 2, pillY + 29);
  });
  ctx.textAlign = 'left';
}

function paintCardBackTexture(canvas: HTMLCanvasElement) {
  const w = canvas.width;
  const h = canvas.height;
  const ctx = canvas.getContext('2d');
  if (!ctx) return;

  const bg = ctx.createLinearGradient(0, 0, w, h);
  bg.addColorStop(0, '#29040e');
  bg.addColorStop(0.5, '#110206');
  bg.addColorStop(1, '#060103');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, w, h);

  // Magnetic security band
  ctx.fillStyle = '#050102';
  ctx.fillRect(0, 96, w, 92);
  ctx.fillStyle = 'rgba(255, 30, 75, 0.5)';
  ctx.fillRect(0, 188, w, 3);

  // Center emblem box
  drawRoundedRect(ctx, 84, 260, w - 168, 380, 32);
  ctx.fillStyle = 'rgba(255, 30, 75, 0.08)';
  ctx.fill();
  ctx.strokeStyle = 'rgba(255, 77, 109, 0.35)';
  ctx.lineWidth = 2;
  ctx.stroke();

  ctx.textAlign = 'center';
  ctx.fillStyle = '#ffffff';
  ctx.font = '800 44px Inter, system-ui, sans-serif';
  ctx.fillText('HamroPay', w / 2, 415);

  ctx.fillStyle = '#ff4d6d';
  ctx.font = '700 20px Inter, system-ui, sans-serif';
  ctx.fillText('FAST  •  SECURE  •  RELIABLE', w / 2, 462);

  ctx.fillStyle = '#c2a7ad';
  ctx.font = '600 18px "JetBrains Mono", monospace';
  ctx.fillText('256-BIT ENCRYPTED UPI RAIL', w / 2, 535);

  ctx.fillStyle = '#ffb834';
  ctx.font = '700 20px Inter, system-ui, sans-serif';
  ctx.fillText('0% SETUP FEE  ·  T+0 SETTLEMENT', w / 2, 740);
  ctx.textAlign = 'left';
}

function makeFloorGlowTexture(): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 256;
  const ctx = c.getContext('2d')!;
  const g = ctx.createRadialGradient(128, 128, 8, 128, 128, 124);
  g.addColorStop(0, 'rgba(255, 30, 75, 0.45)');
  g.addColorStop(0.45, 'rgba(180, 10, 45, 0.16)');
  g.addColorStop(1, 'rgba(0, 0, 0, 0)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 256, 256);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export default function Hero3DScene({
  orderAmount,
  orderId,
  receivedToday,
  externalPaid = false,
}: Hero3DSceneProps) {
  const mountRef = useRef<HTMLDivElement>(null);
  const [userMode, setUserMode] = useState<Hero3DMode | null>(null);
  const [webglUnavailable, setWebglUnavailable] = useState(false);

  const activeMode: Hero3DMode = userMode ?? (externalPaid ? 'paid' : 'qr');
  const activeModeRef = useRef<Hero3DMode>(activeMode);
  activeModeRef.current = activeMode;

  const flipSpinRef = useRef<number>(0);

  // Refs to trigger canvas texture updates smoothly without recreating scene
  const paintFrontRef = useRef<((m: Hero3DMode, amt: number, oid: string) => void) | null>(null);
  const ringMatRef = useRef<THREE.MeshStandardMaterial | null>(null);

  useEffect(() => {
    paintFrontRef.current?.(activeMode, orderAmount, orderId);
    if (ringMatRef.current) {
      if (activeMode === 'paid') {
        ringMatRef.current.color.set('#2bf29a');
        ringMatRef.current.emissive.set('#0e9f6e');
      } else if (activeMode === 'store') {
        ringMatRef.current.color.set('#ffb834');
        ringMatRef.current.emissive.set('#b45309');
      } else {
        ringMatRef.current.color.set('#ff2e58');
        ringMatRef.current.emissive.set('#9e0024');
      }
    }
  }, [activeMode, orderAmount, orderId]);

  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    const prefersReducedMotion =
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    let renderer: THREE.WebGLRenderer | null = null;
    try {
      const testCanvas = document.createElement('canvas');
      const gl = (testCanvas.getContext('webgl2') ||
        testCanvas.getContext('webgl') ||
        testCanvas.getContext('experimental-webgl')) as
        | WebGLRenderingContext
        | WebGL2RenderingContext
        | null;
      if (!gl) {
        setWebglUnavailable(true);
        return;
      }

      const dbg = gl.getExtension('WEBGL_debug_renderer_info');
      const glRenderer = dbg ? String(gl.getParameter(dbg.UNMASKED_RENDERER_WEBGL) || '') : '';
      const isSoftwareGl = /SwiftShader|llvmpipe|Software|Microsoft Basic Render/i.test(glRenderer);

      renderer = new THREE.WebGLRenderer({
        antialias: !isSoftwareGl,
        alpha: true,
        powerPreference: 'high-performance',
      });
      renderer.setPixelRatio(isSoftwareGl ? 1 : Math.min(window.devicePixelRatio || 1, 2));
      renderer.toneMapping = THREE.ACESFilmicToneMapping;
      renderer.toneMappingExposure = 1.08;
      renderer.outputColorSpace = THREE.SRGBColorSpace;
      renderer.shadowMap.enabled = !isSoftwareGl;

      const width = container.clientWidth || 440;
      const height = container.clientHeight || 440;
      renderer.setSize(width, height);
      renderer.domElement.style.width = '100%';
      renderer.domElement.style.height = '100%';
      renderer.domElement.style.display = 'block';
      renderer.domElement.style.touchAction = 'none';
      container.innerHTML = '';
      container.appendChild(renderer.domElement);

      const scene = new THREE.Scene();

      // Studio environment reflections via PMREMGenerator + RoomEnvironment
      const pmrem = new THREE.PMREMGenerator(renderer);
      const envRT = pmrem.fromScene(new RoomEnvironment(), 0.04);
      scene.environment = envRT.texture;
      scene.environmentIntensity = 0.75;

      const camera = new THREE.PerspectiveCamera(36, width / height, 0.1, 40);
      camera.position.set(0, 0.12, 6.2);

      // Balanced 3-point lighting
      const hemi = new THREE.HemisphereLight('#ffdce4', '#26040b', 0.85);
      scene.add(hemi);

      const keyLight = new THREE.DirectionalLight('#fff5f7', 1.65);
      keyLight.position.set(3.4, 4.5, 5.2);
      scene.add(keyLight);

      const rimLight = new THREE.PointLight('#ff1e4b', 4.5, 16);
      rimLight.position.set(-3.2, 1.8, -2.6);
      scene.add(rimLight);

      const goldRimLight = new THREE.PointLight('#ffb834', 2.2, 14);
      goldRimLight.position.set(3.1, -2.0, -1.8);
      scene.add(goldRimLight);

      // Composite Multi-Part Hero Assembly (cardRig)
      const rootGroup = new THREE.Group();
      scene.add(rootGroup);

      const cardGroup = new THREE.Group();
      rootGroup.add(cardGroup);

      const maxAniso = renderer.capabilities.getMaxAnisotropy();

      // 1. Extruded Anodized Chassis Body
      const cardW = 2.08;
      const cardH = 3.04;
      const cornerR = 0.18;
      const chassisShape = new THREE.Shape();
      const hw = cardW / 2;
      const hh = cardH / 2;
      chassisShape.moveTo(-hw + cornerR, -hh);
      chassisShape.lineTo(hw - cornerR, -hh);
      chassisShape.quadraticCurveTo(hw, -hh, hw, -hh + cornerR);
      chassisShape.lineTo(hw, hh - cornerR);
      chassisShape.quadraticCurveTo(hw, hh, hw - cornerR, hh);
      chassisShape.lineTo(-hw + cornerR, hh);
      chassisShape.quadraticCurveTo(-hw, hh, -hw, hh - cornerR);
      chassisShape.lineTo(-hw, -hh + cornerR);
      chassisShape.quadraticCurveTo(-hw, -hh, -hw + cornerR, -hh);

      const chassisGeo = new THREE.ExtrudeGeometry(chassisShape, {
        depth: 0.085,
        bevelEnabled: true,
        bevelSegments: 4,
        steps: 1,
        bevelSize: 0.025,
        bevelThickness: 0.025,
      });
      chassisGeo.center();

      const chassisMat = new THREE.MeshStandardMaterial({
        color: '#18050a',
        metalness: 0.78,
        roughness: 0.34,
      });
      const chassisMesh = new THREE.Mesh(chassisGeo, chassisMat);
      cardGroup.add(chassisMesh);

      // 2. Brushed Crimson Metallic Edge Rim
      const rimGeo = new THREE.ExtrudeGeometry(chassisShape, {
        depth: 0.04,
        bevelEnabled: true,
        bevelSegments: 2,
        steps: 1,
        bevelSize: 0.036,
        bevelThickness: 0.015,
      });
      rimGeo.center();
      const rimMat = new THREE.MeshStandardMaterial({
        color: '#ff1e4b',
        metalness: 0.88,
        roughness: 0.22,
      });
      const rimMesh = new THREE.Mesh(rimGeo, rimMat);
      cardGroup.add(rimMesh);

      // 3. Front Face Plate (High-DPI Procedural CanvasTexture)
      const frontCanvas = document.createElement('canvas');
      frontCanvas.width = 640;
      frontCanvas.height = 920;
      paintCardFrontTexture(frontCanvas, activeModeRef.current, orderAmount, orderId);

      const frontTexture = new THREE.CanvasTexture(frontCanvas);
      frontTexture.colorSpace = THREE.SRGBColorSpace;
      frontTexture.anisotropy = maxAniso;

      const faceGeo = new THREE.PlaneGeometry(cardW - 0.08, cardH - 0.08);
      const frontMat = new THREE.MeshStandardMaterial({
        map: frontTexture,
        roughness: 0.42,
        metalness: 0.08,
      });
      const frontMesh = new THREE.Mesh(faceGeo, frontMat);
      frontMesh.position.z = 0.069;
      cardGroup.add(frontMesh);

      paintFrontRef.current = (m: Hero3DMode, amt: number, oid: string) => {
        paintCardFrontTexture(frontCanvas, m, amt, oid);
        frontTexture.needsUpdate = true;
      };

      // 4. Back Face Plate
      const backCanvas = document.createElement('canvas');
      backCanvas.width = 640;
      backCanvas.height = 920;
      paintCardBackTexture(backCanvas);

      const backTexture = new THREE.CanvasTexture(backCanvas);
      backTexture.colorSpace = THREE.SRGBColorSpace;
      backTexture.anisotropy = maxAniso;

      const backMat = new THREE.MeshStandardMaterial({
        map: backTexture,
        roughness: 0.45,
        metalness: 0.14,
      });
      const backMesh = new THREE.Mesh(faceGeo, backMat);
      backMesh.position.z = -0.069;
      backMesh.rotation.y = Math.PI;
      cardGroup.add(backMesh);

      // 5. Raised Gold EMV Contactless Chip on Upper Edge of Back/Front Accent
      const chipGeo = new THREE.BoxGeometry(0.32, 0.24, 0.025);
      const chipMat = new THREE.MeshStandardMaterial({
        color: '#f2c962',
        metalness: 0.94,
        roughness: 0.18,
      });
      const chipMesh = new THREE.Mesh(chipGeo, chipMat);
      chipMesh.position.set(-0.62, 1.04, -0.078);
      cardGroup.add(chipMesh);

      // 6. Glass Glossy Protective Shield Frame (slight physical sheen)
      const shieldGeo = new THREE.PlaneGeometry(cardW - 0.05, cardH - 0.05);
      const shieldMat = new THREE.MeshPhysicalMaterial({
        color: '#ffffff',
        transparent: true,
        opacity: 0.06,
        roughness: 0.08,
        metalness: 0.05,
        clearcoat: 1.0,
        clearcoatRoughness: 0.06,
        depthWrite: false,
      });
      const shieldMesh = new THREE.Mesh(shieldGeo, shieldMat);
      shieldMesh.position.z = 0.074;
      cardGroup.add(shieldMesh);

      // 7. Primary Orbital UPI Rail Ring
      const outerRingGeo = new THREE.TorusGeometry(2.05, 0.022, 16, 120);
      const outerRingMat = new THREE.MeshStandardMaterial({
        color: '#ff2e58',
        emissive: '#9e0024',
        emissiveIntensity: 0.95,
        metalness: 0.65,
        roughness: 0.2,
      });
      ringMatRef.current = outerRingMat;
      const outerRing = new THREE.Mesh(outerRingGeo, outerRingMat);
      outerRing.rotation.set(Math.PI * 0.41, 0.22, 0);
      rootGroup.add(outerRing);

      // 8. Secondary Gold Telemetry Ring
      const innerRingGeo = new THREE.TorusGeometry(1.78, 0.012, 12, 100);
      const innerRingMat = new THREE.MeshStandardMaterial({
        color: '#ffb834',
        emissive: '#8f5200',
        emissiveIntensity: 0.5,
        metalness: 0.9,
        roughness: 0.22,
      });
      const innerRing = new THREE.Mesh(innerRingGeo, innerRingMat);
      innerRing.rotation.set(-Math.PI * 0.34, -0.25, 0.15);
      rootGroup.add(innerRing);

      // 9. Orbiting Security & Payment Satellite Nodes (4 distinct parts)
      const satellitesGroup = new THREE.Group();
      rootGroup.add(satellitesGroup);
      const nodeGeo = new THREE.OctahedronGeometry(0.085, 1);
      const nodeColors = ['#ff4d6d', '#2bf29a', '#ffb834', '#ff1e4b'];
      const nodeMeshes: THREE.Mesh[] = [];
      const nodeMats: THREE.MeshStandardMaterial[] = [];

      nodeColors.forEach((col, i) => {
        const mat = new THREE.MeshStandardMaterial({
          color: col,
          emissive: col,
          emissiveIntensity: 0.55,
          metalness: 0.45,
          roughness: 0.25,
        });
        const m = new THREE.Mesh(nodeGeo, mat);
        const angle = (i / nodeColors.length) * Math.PI * 2;
        m.position.set(Math.cos(angle) * 2.05, Math.sin(angle) * 0.55, Math.sin(angle) * 1.45);
        satellitesGroup.add(m);
        nodeMeshes.push(m);
        nodeMats.push(mat);
      });

      // 10. Grounded Floor Radial Glow Plane
      const floorGlowTex = makeFloorGlowTexture();
      const floorGeo = new THREE.PlaneGeometry(4.4, 4.4);
      const floorMat = new THREE.MeshBasicMaterial({
        map: floorGlowTex,
        transparent: true,
        opacity: 0.85,
        depthWrite: false,
      });
      const floorMesh = new THREE.Mesh(floorGeo, floorMat);
      floorMesh.rotation.x = -Math.PI / 2;
      floorMesh.position.y = -1.92;
      rootGroup.add(floorMesh);

      // Pointer Drag + Parallax State
      let isDragging = false;
      let lastX = 0;
      let lastY = 0;
      let targetRotY = -0.22;
      let targetRotX = 0.08;
      let hoverX = 0;
      let hoverY = 0;

      const dom = renderer.domElement;
      const onPointerDown = (e: PointerEvent) => {
        isDragging = true;
        lastX = e.clientX;
        lastY = e.clientY;
        dom.setPointerCapture(e.pointerId);
      };
      const onPointerMove = (e: PointerEvent) => {
        const rect = dom.getBoundingClientRect();
        hoverX = ((e.clientX - rect.left) / Math.max(1, rect.width) - 0.5) * 0.28;
        hoverY = ((e.clientY - rect.top) / Math.max(1, rect.height) - 0.5) * 0.2;
        if (!isDragging) return;
        const dx = e.clientX - lastX;
        const dy = e.clientY - lastY;
        lastX = e.clientX;
        lastY = e.clientY;
        targetRotY += dx * 0.01;
        targetRotX = THREE.MathUtils.clamp(targetRotX + dy * 0.008, -0.55, 0.55);
      };
      const onPointerUp = (e: PointerEvent) => {
        isDragging = false;
        if (dom.hasPointerCapture(e.pointerId)) {
          dom.releasePointerCapture(e.pointerId);
        }
      };

      dom.addEventListener('pointerdown', onPointerDown);
      dom.addEventListener('pointermove', onPointerMove);
      dom.addEventListener('pointerup', onPointerUp);
      dom.addEventListener('pointercancel', onPointerUp);

      // Resize observer
      const resizeObserver = new ResizeObserver((entries) => {
        if (!renderer || !entries[0]) return;
        const { width: nw, height: nh } = entries[0].contentRect;
        if (nw < 10 || nh < 10) return;
        camera.aspect = nw / nh;
        camera.updateProjectionMatrix();
        renderer.setSize(nw, nh);
      });
      resizeObserver.observe(container);

      // WebGL context loss guard
      let contextLost = false;
      const onContextLost = (e: Event) => {
        e.preventDefault();
        contextLost = true;
      };
      const onContextRestored = () => {
        contextLost = false;
      };
      dom.addEventListener('webglcontextlost', onContextLost);
      dom.addEventListener('webglcontextrestored', onContextRestored);

      // Software GL paced scheduling helper
      let disposed = false;
      let rafId = 0;
      const rawGl = renderer.getContext();
      const isWebGL2 =
        typeof WebGL2RenderingContext !== 'undefined' &&
        rawGl instanceof WebGL2RenderingContext;
      const afterDraw = (cb: FrameRequestCallback) => {
        if (isSoftwareGl && isWebGL2) {
          const gl2 = rawGl as WebGL2RenderingContext;
          const sync = gl2.fenceSync(gl2.SYNC_GPU_COMMANDS_COMPLETE, 0);
          gl2.flush();
          const poll = () => {
            if (disposed) {
              if (sync) gl2.deleteSync(sync);
              return;
            }
            if (!sync || gl2.clientWaitSync(sync, 0, 0) !== gl2.TIMEOUT_EXPIRED) {
              if (sync) gl2.deleteSync(sync);
              rafId = requestAnimationFrame(cb);
            } else {
              setTimeout(poll, 4);
            }
          };
          poll();
        } else {
          rafId = requestAnimationFrame(cb);
        }
      };

      let prevTime = performance.now();
      let elapsed = 0;

      const tick = (now: number) => {
        if (disposed) return;
        const dt = Math.min(0.05, Math.max(0.001, (now - prevTime) / 1000));
        prevTime = now;

        if (!contextLost && renderer) {
          if (!prefersReducedMotion) {
            elapsed += dt;
            if (!isDragging) {
              // Gentle idle breathing sway
              const idleY = Math.sin(elapsed * 0.65) * 0.22 - 0.14;
              targetRotY = THREE.MathUtils.damp(targetRotY, idleY + hoverX + flipSpinRef.current, 2.2, dt);
              targetRotX = THREE.MathUtils.damp(targetRotX, 0.06 - hoverY, 2.2, dt);
            }
            cardGroup.position.y = Math.sin(elapsed * 1.35) * 0.08;
            outerRing.rotation.z = elapsed * 0.25;
            innerRing.rotation.z = -elapsed * 0.34;
            satellitesGroup.rotation.y = elapsed * 0.45;
            nodeMeshes.forEach((n, idx) => {
              n.rotation.x += dt * 1.2;
              n.rotation.y += dt * (0.9 + idx * 0.2);
            });
          }

          cardGroup.rotation.y = THREE.MathUtils.damp(cardGroup.rotation.y, targetRotY, 7, dt);
          cardGroup.rotation.x = THREE.MathUtils.damp(cardGroup.rotation.x, targetRotX, 7, dt);
          renderer.render(scene, camera);
        }

        if (!prefersReducedMotion) {
          afterDraw(tick);
        }
      };

      // Initial render + loop
      renderer.render(scene, camera);
      if (!prefersReducedMotion) {
        rafId = requestAnimationFrame(tick);
      }

      return () => {
        disposed = true;
        if (rafId) cancelAnimationFrame(rafId);
        resizeObserver.disconnect();
        dom.removeEventListener('pointerdown', onPointerDown);
        dom.removeEventListener('pointermove', onPointerMove);
        dom.removeEventListener('pointerup', onPointerUp);
        dom.removeEventListener('pointercancel', onPointerUp);
        dom.removeEventListener('webglcontextlost', onContextLost);
        dom.removeEventListener('webglcontextrestored', onContextRestored);

        // Dispose all Three.js resources
        chassisGeo.dispose();
        chassisMat.dispose();
        rimGeo.dispose();
        rimMat.dispose();
        faceGeo.dispose();
        frontTexture.dispose();
        frontMat.dispose();
        backTexture.dispose();
        backMat.dispose();
        chipGeo.dispose();
        chipMat.dispose();
        shieldGeo.dispose();
        shieldMat.dispose();
        outerRingGeo.dispose();
        outerRingMat.dispose();
        innerRingGeo.dispose();
        innerRingMat.dispose();
        nodeGeo.dispose();
        nodeMats.forEach((m) => m.dispose());
        floorGlowTex.dispose();
        floorGeo.dispose();
        floorMat.dispose();
        envRT.dispose();
        pmrem.dispose();
        renderer?.dispose();
      };
    } catch {
      setWebglUnavailable(true);
    }
  }, []);

  const handleFlip = () => {
    flipSpinRef.current += Math.PI;
  };

  return (
    <div className="relative w-full max-w-[490px] mx-auto flex flex-col items-center">
      {/* Compact top telemetry row (solid/translucent dark surface, NO backdrop-filter over WebGL) */}
      <div className="w-full flex items-center justify-between gap-3 px-4 py-2.5 mb-2 rounded-2xl bg-[#130408]/95 border border-[rgba(255,45,85,0.28)] text-xs font-semibold text-[#f3dce0]">
        <div className="flex items-center gap-2">
          <FontAwesomeIcon icon={faBolt} className="text-[#ff4d6d]" />
          <span>Settled in &lt; 2s</span>
        </div>
        <div className="tabular-nums text-[#2bf29a] font-bold">
          Today: ₹{receivedToday.toLocaleString('en-IN')}
        </div>
        <div className="hidden sm:flex items-center gap-1.5 text-[#c2a7ad]">
          <FontAwesomeIcon icon={faShieldHalved} className="text-[#ffb834]" />
          <span>3D Interactive</span>
        </div>
      </div>

      {/* 3D WebGL Viewport */}
      <div className="relative w-full aspect-square max-h-[430px] rounded-3xl overflow-hidden bg-[radial-gradient(circle_at_50%_45%,rgba(255,30,75,0.16),rgba(10,2,5,0.92)_72%)] border border-[rgba(255,45,85,0.26)] shadow-[0_32px_70px_-22px_rgba(0,0,0,0.85)]">
        {webglUnavailable ? (
          <div className="w-full h-full flex flex-col items-center justify-center p-6 text-center">
            <div className="w-full max-w-[260px] rounded-2xl bg-[#18050a] border border-[rgba(255,45,85,0.35)] p-5 shadow-xl">
              <div className="flex justify-between text-xs font-bold text-[#c2a7ad]">
                <span>HamroPay</span>
                <span className="text-[#2bf29a]">Live</span>
              </div>
              <div className="text-3xl font-extrabold text-white mt-2 tabular-nums">
                ₹{orderAmount.toLocaleString('en-IN')}.00
              </div>
              <div className="text-xs text-[#a3888e] font-mono mt-1">Order {orderId}</div>
              <div className="mt-4 py-3 rounded-xl bg-white text-[#0e0205] font-extrabold text-xs">
                Instant UPI QR Checkout
              </div>
            </div>
          </div>
        ) : (
          <div
            ref={mountRef}
            className="w-full h-full cursor-grab active:cursor-grabbing"
            aria-label="Interactive 3D HamroPay payment card — drag to rotate"
          />
        )}
      </div>

      {/* Unified Compact Dock Below Canvas (No canvas overlap, no backdrop-filter) */}
      <div className="mt-3 w-full flex items-center justify-between gap-2 p-1.5 rounded-2xl bg-[#120307] border border-[rgba(255,45,85,0.25)]">
        <div className="flex items-center gap-1 flex-1">
          {[
            { id: 'qr' as const, label: 'QR Checkout', icon: faQrcode },
            { id: 'paid' as const, label: 'Paid', icon: faCheck },
            { id: 'store' as const, label: 'Storefront', icon: faStore },
          ].map((tab) => {
            const isSelected = activeMode === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setUserMode(tab.id)}
                className={`flex-1 flex items-center justify-center gap-1.5 py-2 px-2.5 rounded-xl text-xs font-bold transition-colors cursor-pointer whitespace-nowrap ${
                  isSelected
                    ? 'bg-[#ff1e4b] text-white shadow-[0_6px_18px_-6px_rgba(255,30,75,0.85)]'
                    : 'text-[#c2a7ad] hover:text-white hover:bg-white/5'
                }`}
              >
                <FontAwesomeIcon icon={tab.icon} className="text-[11px]" />
                <span>{tab.label}</span>
              </button>
            );
          })}
        </div>

        <button
          type="button"
          onClick={handleFlip}
          title="Flip 3D card"
          className="px-3 py-2 rounded-xl text-xs font-bold text-[#ffd6de] bg-white/5 hover:bg-white/10 border border-white/10 transition-colors cursor-pointer flex items-center gap-1.5 shrink-0"
        >
          <FontAwesomeIcon icon={faRotate} className="text-[11px]" />
          <span className="hidden sm:inline">Flip</span>
        </button>
      </div>
    </div>
  );
}
