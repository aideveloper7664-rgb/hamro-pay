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

const LOGO_SRC = '/assets/aistudio/HamroPay_logo_4K_704df172.png';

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

function makeRoundedShape(w: number, h: number, r: number): THREE.Shape {
  const s = new THREE.Shape();
  const hw = w / 2;
  const hh = h / 2;
  s.moveTo(-hw + r, -hh);
  s.lineTo(hw - r, -hh);
  s.quadraticCurveTo(hw, -hh, hw, -hh + r);
  s.lineTo(hw, hh - r);
  s.quadraticCurveTo(hw, hh, hw - r, hh);
  s.lineTo(-hw + r, hh);
  s.quadraticCurveTo(-hw, hh, -hw, hh - r);
  s.lineTo(-hw, -hh + r);
  s.quadraticCurveTo(-hw, -hh, -hw + r, -hh);
  return s;
}

function makeNormalizedShapePlane(w: number, h: number, r: number): THREE.ShapeGeometry {
  const shape = makeRoundedShape(w, h, r);
  const geo = new THREE.ShapeGeometry(shape, 16);
  const pos = geo.attributes.position;
  const uvs = new Float32Array(pos.count * 2);
  for (let i = 0; i < pos.count; i++) {
    uvs[i * 2] = (pos.getX(i) + w / 2) / w;
    uvs[i * 2 + 1] = (pos.getY(i) + h / 2) / h;
  }
  geo.setAttribute('uv', new THREE.BufferAttribute(uvs, 2));
  return geo;
}

function createBrushedMetalRoughnessMap(): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 256;
  const ctx = c.getContext('2d')!;
  ctx.fillStyle = '#555555';
  ctx.fillRect(0, 0, 256, 256);
  for (let y = 0; y < 256; y++) {
    const v = 64 + Math.floor((Math.sin(y * 1.7) * 0.5 + 0.5) * 42);
    ctx.fillStyle = `rgb(${v},${v},${v})`;
    ctx.fillRect(0, y, 256, 1);
  }
  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  return tex;
}

function paintPhoneScreenTexture(
  canvas: HTMLCanvasElement,
  mode: Hero3DMode,
  amount: number,
  orderId: string,
  logoImg: HTMLImageElement | null
) {
  const w = canvas.width;
  const h = canvas.height;
  const ctx = canvas.getContext('2d');
  if (!ctx) return;

  ctx.clearRect(0, 0, w, h);

  // True OLED deep-black + ambient studio top bloom
  const bg = ctx.createLinearGradient(0, 0, 0, h);
  if (mode === 'paid') {
    bg.addColorStop(0, '#042417');
    bg.addColorStop(0.32, '#050c09');
    bg.addColorStop(1, '#020403');
  } else if (mode === 'store') {
    bg.addColorStop(0, '#2a0511');
    bg.addColorStop(0.34, '#090205');
    bg.addColorStop(1, '#030102');
  } else {
    bg.addColorStop(0, '#320310');
    bg.addColorStop(0.32, '#0a0205');
    bg.addColorStop(1, '#030102');
  }
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, w, h);

  // Outer OLED bezel rim (realistic thin black frame inside glass)
  ctx.strokeStyle = '#000000';
  ctx.lineWidth = 26;
  drawRoundedRect(ctx, 13, 13, w - 26, h - 26, 76);
  ctx.stroke();

  // Status bar (time, 5G, WiFi, realistic battery)
  ctx.fillStyle = '#ffffff';
  ctx.font = '700 24px Inter, system-ui, sans-serif';
  ctx.fillText('9:41', 56, 62);

  // Signal bars
  for (let b = 0; b < 4; b++) {
    ctx.fillStyle = b < 3 ? '#ffffff' : 'rgba(255,255,255,0.4)';
    drawRoundedRect(ctx, w - 156 + b * 10, 56 - b * 3, 6, 8 + b * 3, 2);
    ctx.fill();
  }
  // Battery outline + green level
  ctx.strokeStyle = 'rgba(255,255,255,0.7)';
  ctx.lineWidth = 2.5;
  drawRoundedRect(ctx, w - 102, 43, 44, 21, 6);
  ctx.stroke();
  ctx.fillStyle = '#2bf29a';
  drawRoundedRect(ctx, w - 98, 47, 32, 13, 3);
  ctx.fill();
  ctx.fillStyle = 'rgba(255,255,255,0.7)';
  ctx.fillRect(w - 56, 49, 4, 9);

  // Dynamic Island Hardware Pill + Camera Lens Reflection
  ctx.fillStyle = '#000000';
  drawRoundedRect(ctx, w / 2 - 110, 32, 220, 46, 23);
  ctx.fill();
  ctx.beginPath();
  ctx.arc(w / 2 + 68, 55, 10, 0, Math.PI * 2);
  ctx.fillStyle = '#0c162b';
  ctx.fill();
  ctx.beginPath();
  ctx.arc(w / 2 + 65, 52, 3, 0, Math.PI * 2);
  ctx.fillStyle = 'rgba(130, 190, 255, 0.75)';
  ctx.fill();

  // Merchant Top Header Card
  const headY = 118;
  drawRoundedRect(ctx, 48, headY, w - 96, 98, 28);
  ctx.fillStyle = 'rgba(255,255,255,0.045)';
  ctx.fill();
  ctx.strokeStyle = 'rgba(255, 77, 109, 0.22)';
  ctx.lineWidth = 2;
  ctx.stroke();

  if (logoImg && logoImg.complete && logoImg.naturalWidth > 0) {
    ctx.save();
    drawRoundedRect(ctx, 68, headY + 19, 60, 60, 16);
    ctx.clip();
    ctx.fillStyle = '#090204';
    ctx.fillRect(68, headY + 19, 60, 60);
    ctx.drawImage(logoImg, 70, headY + 21, 56, 56);
    ctx.restore();
  } else {
    drawRoundedRect(ctx, 68, headY + 19, 60, 60, 16);
    ctx.fillStyle = '#ff1e4b';
    ctx.fill();
    ctx.fillStyle = '#ffffff';
    ctx.font = '800 26px Inter, system-ui, sans-serif';
    ctx.fillText('HP', 79, headY + 58);
  }

  ctx.fillStyle = '#fff2f4';
  ctx.font = '800 28px Inter, system-ui, sans-serif';
  ctx.fillText('HamroPay', 146, headY + 46);
  ctx.fillStyle = '#a78c93';
  ctx.font = '600 20px "JetBrains Mono", monospace';
  ctx.fillText(mode === 'store' ? 'store.hamropay.in' : `Order #${orderId}`, 146, headY + 76);

  // Verified Shield Dot on Header Right
  const badgeColor = mode === 'paid' ? '#2bf29a' : mode === 'store' ? '#ffb834' : '#ff4d6d';
  const badgeText = mode === 'paid' ? 'VERIFIED' : mode === 'store' ? 'STORE' : 'LIVE';
  ctx.font = '800 18px Inter, system-ui, sans-serif';
  const btw = ctx.measureText(badgeText).width + 32;
  drawRoundedRect(ctx, w - 68 - btw, headY + 30, btw, 38, 19);
  ctx.fillStyle = 'rgba(255,255,255,0.06)';
  ctx.fill();
  ctx.strokeStyle = badgeColor;
  ctx.lineWidth = 2;
  ctx.stroke();
  ctx.fillStyle = badgeColor;
  ctx.fillText(badgeText, w - 68 - btw + 16, headY + 55);

  if (mode === 'paid') {
    // Realistic Native Payment Success View
    drawRoundedRect(ctx, 48, 250, w - 96, 810, 38);
    ctx.fillStyle = 'rgba(10, 44, 30, 0.72)';
    ctx.fill();
    ctx.strokeStyle = 'rgba(43, 242, 154, 0.45)';
    ctx.lineWidth = 2.5;
    ctx.stroke();

    const cx = w / 2;
    const cy = 428;
    // Outer soft halo
    ctx.beginPath();
    ctx.arc(cx, cy, 108, 0, Math.PI * 2);
    ctx.fillStyle = 'rgba(43, 242, 154, 0.14)';
    ctx.fill();
    ctx.beginPath();
    ctx.arc(cx, cy, 80, 0, Math.PI * 2);
    ctx.fillStyle = '#2bf29a';
    ctx.fill();

    ctx.beginPath();
    ctx.moveTo(cx - 32, cy + 2);
    ctx.lineTo(cx - 7, cy + 28);
    ctx.lineTo(cx + 35, cy - 22);
    ctx.strokeStyle = '#031f13';
    ctx.lineWidth = 13;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.stroke();

    ctx.textAlign = 'center';
    ctx.fillStyle = '#ffffff';
    ctx.font = '800 72px Inter, system-ui, sans-serif';
    ctx.fillText(`₹${amount.toLocaleString('en-IN')}.00`, cx, 608);

    ctx.fillStyle = '#6ee7b7';
    ctx.font = '700 28px Inter, system-ui, sans-serif';
    ctx.fillText('Payment Settled Instantly', cx, 658);

    ctx.fillStyle = '#a7f3d0';
    ctx.font = '600 22px "JetBrains Mono", monospace';
    ctx.fillText('UTR 432910948211 · 1.8s', cx, 706);

    // Receipt Details Table
    drawRoundedRect(ctx, 84, 764, w - 168, 236, 26);
    ctx.fillStyle = 'rgba(3, 18, 12, 0.85)';
    ctx.fill();

    const rows: Array<[string, string, string]> = [
      ['Settlement', 'T+0 Direct UPI', '#ffffff'],
      ['Cashier App', 'Verified via NPCI', '#a7f3d0'],
      ['Gateway Fee', '₹0.00 (Free)', '#2bf29a'],
    ];
    rows.forEach(([k, v, col], idx) => {
      const ry = 824 + idx * 64;
      ctx.textAlign = 'left';
      ctx.fillStyle = '#8ec5af';
      ctx.font = '600 22px Inter, system-ui, sans-serif';
      ctx.fillText(k, 114, ry);
      ctx.textAlign = 'right';
      ctx.fillStyle = col;
      ctx.font = '700 22px Inter, system-ui, sans-serif';
      ctx.fillText(v, w - 114, ry);
    });
    ctx.textAlign = 'left';
  } else if (mode === 'store') {
    // Storefront Native Product Checkout View
    drawRoundedRect(ctx, 48, 250, w - 96, 810, 38);
    ctx.fillStyle = 'rgba(24, 5, 11, 0.92)';
    ctx.fill();
    ctx.strokeStyle = 'rgba(255, 77, 109, 0.34)';
    ctx.lineWidth = 2.5;
    ctx.stroke();

    drawRoundedRect(ctx, 80, 286, w - 160, 288, 28);
    const pg = ctx.createLinearGradient(80, 286, w - 80, 574);
    pg.addColorStop(0, '#ff1e4b');
    pg.addColorStop(1, '#68031c');
    ctx.fillStyle = pg;
    ctx.fill();

    ctx.fillStyle = '#ffb834';
    ctx.font = '800 20px Inter, system-ui, sans-serif';
    ctx.fillText('INSTANT DIGITAL DELIVERY', 114, 344);

    ctx.fillStyle = '#ffffff';
    ctx.font = '800 42px Inter, system-ui, sans-serif';
    ctx.fillText('Growth Playbook', 114, 408);
    ctx.fillStyle = 'rgba(255,242,244,0.88)';
    ctx.font = '600 24px Inter, system-ui, sans-serif';
    ctx.fillText('120-Page PDF + Notion Templates', 114, 452);

    ctx.fillStyle = '#ffffff';
    ctx.font = '800 38px Inter, system-ui, sans-serif';
    ctx.fillText('₹199.00', 114, 526);

    const perks = [
      'Private download link unlocks immediately',
      'Zero setup fees · Any UPI app accepted',
      'Automated invoice & receipt included',
    ];
    perks.forEach((p, idx) => {
      const py = 646 + idx * 66;
      ctx.beginPath();
      ctx.arc(106, py - 7, 13, 0, Math.PI * 2);
      ctx.fillStyle = 'rgba(43, 242, 154, 0.18)';
      ctx.fill();
      ctx.fillStyle = '#2bf29a';
      ctx.font = '800 17px Inter, system-ui, sans-serif';
      ctx.fillText('✓', 99, py - 1);

      ctx.fillStyle = '#f3dce0';
      ctx.font = '600 23px Inter, system-ui, sans-serif';
      ctx.fillText(p, 138, py);
    });

    drawRoundedRect(ctx, 80, 916, w - 160, 88, 24);
    const btnG = ctx.createLinearGradient(80, 916, w - 80, 1004);
    btnG.addColorStop(0, '#ff1e4b');
    btnG.addColorStop(1, '#c8002c');
    ctx.fillStyle = btnG;
    ctx.fill();

    ctx.textAlign = 'center';
    ctx.fillStyle = '#ffffff';
    ctx.font = '800 28px Inter, system-ui, sans-serif';
    ctx.fillText('Pay ₹199 via UPI', w / 2, 970);
    ctx.textAlign = 'left';
  } else {
    // Live QR Checkout View
    ctx.fillStyle = '#b99ca3';
    ctx.font = '600 23px Inter, system-ui, sans-serif';
    ctx.fillText('Amount Payable', 54, 272);

    ctx.fillStyle = '#ffffff';
    ctx.font = '800 72px Inter, system-ui, sans-serif';
    ctx.fillText(`₹${amount.toLocaleString('en-IN')}.00`, 54, 350);

    // High-contrast white QR Card with realistic drop shadow look
    const qrBoxSize = w - 160;
    const qrBoxX = 80;
    const qrBoxY = 398;
    drawRoundedRect(ctx, qrBoxX - 10, qrBoxY - 10, qrBoxSize + 20, qrBoxSize + 20, 44);
    ctx.fillStyle = 'rgba(255, 30, 75, 0.12)';
    ctx.fill();

    drawRoundedRect(ctx, qrBoxX, qrBoxY, qrBoxSize, qrBoxSize, 36);
    ctx.fillStyle = '#ffffff';
    ctx.fill();

    const qrPad = 42;
    const qrInner = qrBoxSize - qrPad * 2;
    const ox = qrBoxX + qrPad;
    const oy = qrBoxY + qrPad;
    const cells = 21;
    const cellSize = qrInner / cells;

    let seed = 4099 + amount;
    const nextRand = () => {
      seed = (seed * 16807) % 2147483647;
      return seed / 2147483647;
    };
    const isFinder = (r: number, c: number) =>
      (r < 7 && c < 7) || (r < 7 && c >= cells - 7) || (r >= cells - 7 && c < 7);

    ctx.fillStyle = '#0d0205';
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

    const drawFinder = (r0: number, c0: number) => {
      const fx = ox + c0 * cellSize;
      const fy = oy + r0 * cellSize;
      const fs = cellSize * 7;
      ctx.fillStyle = '#0d0205';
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

    // Center micro HP badge inside QR
    const midBox = cellSize * 3.8;
    const mx = w / 2 - midBox / 2;
    const my = qrBoxY + qrBoxSize / 2 - midBox / 2;
    drawRoundedRect(ctx, mx, my, midBox, midBox, 16);
    ctx.fillStyle = '#ffffff';
    ctx.fill();
    drawRoundedRect(ctx, mx + 6, my + 6, midBox - 12, midBox - 12, 12);
    ctx.fillStyle = '#ff1e4b';
    ctx.fill();
    ctx.textAlign = 'center';
    ctx.fillStyle = '#ffffff';
    ctx.font = '800 30px Inter, system-ui, sans-serif';
    ctx.fillText('HP', w / 2, my + midBox / 2 + 10);
    ctx.textAlign = 'left';

    // Instruction hint
    ctx.textAlign = 'center';
    ctx.fillStyle = '#b99ca3';
    ctx.font = '600 22px Inter, system-ui, sans-serif';
    ctx.fillText('Scan with any UPI app or tap below', w / 2, qrBoxY + qrBoxSize + 52);
    ctx.textAlign = 'left';
  }

  // Native Quick App Tiles at Bottom
  const apps: Array<[string, string, string]> = [
    ['GPay', '#ffffff', '#1f2937'],
    ['PhonePe', '#5f259f', '#ffffff'],
    ['Paytm', '#00baf2', '#ffffff'],
    ['BHIM', '#00733b', '#ffffff'],
  ];
  const bw = 136;
  const gap = 14;
  const startX = (w - (apps.length * bw + (apps.length - 1) * gap)) / 2;
  const by = h - 178;

  apps.forEach(([label, bgCol, textCol], idx) => {
    const px = startX + idx * (bw + gap);
    drawRoundedRect(ctx, px, by, bw, 76, 20);
    ctx.fillStyle = 'rgba(255,255,255,0.06)';
    ctx.fill();
    ctx.strokeStyle = 'rgba(255,255,255,0.14)';
    ctx.lineWidth = 2;
    ctx.stroke();

    // App pill badge inside tile
    drawRoundedRect(ctx, px + 18, by + 16, bw - 36, 44, 12);
    ctx.fillStyle = bgCol;
    ctx.fill();

    ctx.textAlign = 'center';
    ctx.fillStyle = textCol;
    ctx.font = '800 20px Inter, system-ui, sans-serif';
    ctx.fillText(label, px + bw / 2, by + 45);
  });
  ctx.textAlign = 'left';

  // Home indicator
  ctx.fillStyle = 'rgba(255,255,255,0.38)';
  drawRoundedRect(ctx, w / 2 - 110, h - 42, 220, 9, 4.5);
  ctx.fill();
}

function paintPhoneBackplateTexture(
  canvas: HTMLCanvasElement,
  logoImg: HTMLImageElement | null
) {
  const w = canvas.width;
  const h = canvas.height;
  const ctx = canvas.getContext('2d')!;

  // Satin matte crimson-obsidian glass back
  const bg = ctx.createLinearGradient(0, 0, w, h);
  bg.addColorStop(0, '#1e040c');
  bg.addColorStop(0.5, '#0e0206');
  bg.addColorStop(1, '#070103');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, w, h);

  // Subtle satin diagonal sheen
  const sheen = ctx.createRadialGradient(w * 0.35, h * 0.45, 20, w * 0.35, h * 0.45, 420);
  sheen.addColorStop(0, 'rgba(255, 30, 75, 0.14)');
  sheen.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = sheen;
  ctx.fillRect(0, 0, w, h);

  // Center HamroPay emblem
  if (logoImg && logoImg.complete && logoImg.naturalWidth > 0) {
    const size = 148;
    ctx.save();
    ctx.globalAlpha = 0.92;
    ctx.drawImage(logoImg, w / 2 - size / 2, h * 0.46 - size / 2, size, size);
    ctx.restore();
  } else {
    ctx.textAlign = 'center';
    ctx.fillStyle = '#ff4d6d';
    ctx.font = '800 68px Inter, system-ui, sans-serif';
    ctx.fillText('HP', w / 2, h * 0.48);
  }

  ctx.textAlign = 'center';
  ctx.fillStyle = 'rgba(255, 242, 244, 0.85)';
  ctx.font = '800 32px Inter, system-ui, sans-serif';
  ctx.fillText('HamroPay', w / 2, h * 0.59);

  ctx.fillStyle = 'rgba(194, 167, 173, 0.6)';
  ctx.font = '600 17px "JetBrains Mono", monospace';
  ctx.fillText('NFC · DIRECT UPI HARDWARE', w / 2, h * 0.88);
  ctx.textAlign = 'left';
}

function paintSmartCardTexture(logoImg: HTMLImageElement | null): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 768;
  c.height = 480;
  const ctx = c.getContext('2d')!;

  // Brushed dark crimson-carbon metallic base
  const g = ctx.createLinearGradient(0, 0, 768, 480);
  g.addColorStop(0, '#4c0519');
  g.addColorStop(0.45, '#19040b');
  g.addColorStop(1, '#080104');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 768, 480);

  // Fine brushed metallic horizontal texture lines
  ctx.save();
  ctx.globalAlpha = 0.045;
  ctx.strokeStyle = '#ffffff';
  for (let y = 0; y < 480; y += 3) {
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(768, y);
    ctx.stroke();
  }
  ctx.restore();

  // Metallic EMV Gold Chip with realistic contact pads
  const cx = 68;
  const cy = 178;
  const cw = 98;
  const ch = 76;
  const chipG = ctx.createLinearGradient(cx, cy, cx + cw, cy + ch);
  chipG.addColorStop(0, '#fde68a');
  chipG.addColorStop(0.5, '#d9a441');
  chipG.addColorStop(1, '#8c6216');
  ctx.fillStyle = chipG;
  drawRoundedRect(ctx, cx, cy, cw, ch, 12);
  ctx.fill();

  ctx.strokeStyle = 'rgba(70, 45, 5, 0.72)';
  ctx.lineWidth = 2.2;
  ctx.beginPath();
  ctx.moveTo(cx, cy + ch * 0.33);
  ctx.lineTo(cx + cw, cy + ch * 0.33);
  ctx.moveTo(cx, cy + ch * 0.66);
  ctx.lineTo(cx + cw, cy + ch * 0.66);
  ctx.moveTo(cx + cw * 0.35, cy);
  ctx.lineTo(cx + cw * 0.35, cy + ch);
  ctx.moveTo(cx + cw * 0.65, cy);
  ctx.lineTo(cx + cw * 0.65, cy + ch);
  ctx.stroke();

  // Contactless NFC Wave Icon
  ctx.strokeStyle = 'rgba(255, 242, 244, 0.65)';
  ctx.lineWidth = 4;
  ctx.lineCap = 'round';
  for (let r = 16; r <= 34; r += 9) {
    ctx.beginPath();
    ctx.arc(204, 216, r, -0.7, 0.7);
    ctx.stroke();
  }

  // Logo + HamroPay Merchant Card text
  if (logoImg && logoImg.complete && logoImg.naturalWidth > 0) {
    ctx.drawImage(logoImg, 64, 48, 56, 56);
    ctx.fillStyle = '#ffffff';
    ctx.font = '800 30px Inter, system-ui, sans-serif';
    ctx.fillText('HamroPay', 132, 86);
  } else {
    ctx.fillStyle = '#ffffff';
    ctx.font = '800 32px Inter, system-ui, sans-serif';
    ctx.fillText('HamroPay', 68, 86);
  }

  ctx.textAlign = 'right';
  ctx.fillStyle = '#ff6b88';
  ctx.font = '800 18px Inter, system-ui, sans-serif';
  ctx.fillText('MERCHANT BLACK', 704, 84);
  ctx.textAlign = 'left';

  ctx.fillStyle = '#d4b8be';
  ctx.font = '600 24px "JetBrains Mono", monospace';
  ctx.fillText('••••  ••••  ••••  8929', 68, 368);

  ctx.fillStyle = '#2bf29a';
  ctx.font = '700 18px Inter, system-ui, sans-serif';
  ctx.fillText('T+0 INSTANT SETTLEMENT', 68, 416);

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function paintCoinFaceTexture(): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 256;
  const ctx = c.getContext('2d')!;

  const g = ctx.createRadialGradient(104, 92, 12, 128, 128, 128);
  g.addColorStop(0, '#fff1b8');
  g.addColorStop(0.42, '#eab33b');
  g.addColorStop(0.88, '#9b670e');
  g.addColorStop(1, '#5e3b04');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 256, 256);

  ctx.beginPath();
  ctx.arc(128, 128, 102, 0, Math.PI * 2);
  ctx.strokeStyle = 'rgba(255, 245, 200, 0.72)';
  ctx.lineWidth = 5;
  ctx.stroke();

  ctx.beginPath();
  ctx.arc(128, 128, 88, 0, Math.PI * 2);
  ctx.fillStyle = '#2c040f';
  ctx.fill();

  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = '#fcd34d';
  ctx.font = '800 112px Inter, system-ui, sans-serif';
  ctx.fillText('₹', 128, 134);

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function makeFloorShadowAndGlowTexture(): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 512;
  const ctx = c.getContext('2d')!;

  // Soft outer crimson ambient bounce
  const g1 = ctx.createRadialGradient(256, 256, 20, 256, 256, 248);
  g1.addColorStop(0, 'rgba(255, 30, 75, 0.36)');
  g1.addColorStop(0.45, 'rgba(130, 6, 32, 0.14)');
  g1.addColorStop(1, 'rgba(0, 0, 0, 0)');
  ctx.fillStyle = g1;
  ctx.fillRect(0, 0, 512, 512);

  // Tight dark contact shadow center directly under phone
  const g2 = ctx.createRadialGradient(256, 256, 10, 256, 256, 118);
  g2.addColorStop(0, 'rgba(0, 0, 0, 0.72)');
  g2.addColorStop(0.6, 'rgba(0, 0, 0, 0.28)');
  g2.addColorStop(1, 'rgba(0, 0, 0, 0)');
  ctx.fillStyle = g2;
  ctx.fillRect(0, 0, 512, 512);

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
  const paintScreenRef = useRef<((m: Hero3DMode, amt: number, oid: string) => void) | null>(null);
  const scanBarRef = useRef<THREE.Mesh | null>(null);

  useEffect(() => {
    paintScreenRef.current?.(activeMode, orderAmount, orderId);
    if (scanBarRef.current) {
      scanBarRef.current.visible = activeMode === 'qr';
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
      renderer.toneMappingExposure = 1.1;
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

      // Studio Softbox Reflections (RoomEnvironment)
      const pmrem = new THREE.PMREMGenerator(renderer);
      const envRT = pmrem.fromScene(new RoomEnvironment(), 0.04);
      scene.environment = envRT.texture;
      scene.environmentIntensity = 0.92;

      const camera = new THREE.PerspectiveCamera(34, width / height, 0.1, 40);
      camera.position.set(0, 0.06, 6.45);

      // Photorealistic 4-point Studio Lighting Rig
      const hemi = new THREE.HemisphereLight('#fff5f7', '#1a0207', 0.72);
      scene.add(hemi);

      const keyLight = new THREE.DirectionalLight('#fff8f6', 1.85);
      keyLight.position.set(3.8, 5.2, 5.5);
      scene.add(keyLight);

      const coolFill = new THREE.DirectionalLight('#dbeafe', 0.55);
      coolFill.position.set(-4.2, 2.0, 3.0);
      scene.add(coolFill);

      const crimsonRim = new THREE.PointLight('#ff1e4b', 5.4, 16);
      crimsonRim.position.set(-3.2, 1.4, -2.2);
      scene.add(crimsonRim);

      const warmRim = new THREE.PointLight('#ffb834', 2.2, 14);
      warmRim.position.set(3.2, -1.6, -2.0);
      scene.add(warmRim);

      const rootGroup = new THREE.Group();
      scene.add(rootGroup);

      const heroRig = new THREE.Group();
      rootGroup.add(heroRig);

      const maxAniso = renderer.capabilities.getMaxAnisotropy();
      const brushedRoughnessTex = createBrushedMetalRoughnessMap();

      // Load real HamroPay 4K logo cleanly for screen + backplate + smart card
      const logoImg = new Image();
      logoImg.src = LOGO_SRC;

      // ================================================================
      // 1. FLAGSHIP TITANIUM SMARTPHONE / PAYMENT TERMINAL
      // ================================================================
      const phoneGroup = new THREE.Group();
      heroRig.add(phoneGroup);

      const devW = 1.72;
      const devH = 3.34;
      const devShape = makeRoundedShape(devW, devH, 0.25);

      // Precision Brushed Gunmetal Titanium Unibody Frame
      const titaniumGeo = new THREE.ExtrudeGeometry(devShape, {
        depth: 0.145,
        bevelEnabled: true,
        bevelSegments: 6,
        steps: 1,
        bevelSize: 0.032,
        bevelThickness: 0.032,
      });
      titaniumGeo.center();
      const titaniumMat = new THREE.MeshStandardMaterial({
        color: '#232026',
        metalness: 0.92,
        roughness: 0.26,
        roughnessMap: brushedRoughnessTex,
      });
      const titaniumMesh = new THREE.Mesh(titaniumGeo, titaniumMat);
      phoneGroup.add(titaniumMesh);

      // Subtle Anodized Crimson Chamfer Accent Band
      const accentBandGeo = new THREE.ExtrudeGeometry(devShape, {
        depth: 0.025,
        bevelEnabled: true,
        bevelSegments: 2,
        steps: 1,
        bevelSize: 0.035,
        bevelThickness: 0.008,
      });
      accentBandGeo.center();
      const accentBandMat = new THREE.MeshStandardMaterial({
        color: '#ff1e4b',
        metalness: 0.88,
        roughness: 0.22,
      });
      const accentBand = new THREE.Mesh(accentBandGeo, accentBandMat);
      phoneGroup.add(accentBand);

      // Side Power & Volume Hardware Buttons
      const powerBtnGeo = new THREE.BoxGeometry(0.035, 0.34, 0.05);
      const powerBtn = new THREE.Mesh(powerBtnGeo, titaniumMat);
      powerBtn.position.set(devW / 2 + 0.034, 0.44, 0);
      phoneGroup.add(powerBtn);

      const volUpGeo = new THREE.BoxGeometry(0.035, 0.24, 0.05);
      const volUp = new THREE.Mesh(volUpGeo, titaniumMat);
      volUp.position.set(-devW / 2 - 0.034, 0.62, 0);
      phoneGroup.add(volUp);

      const volDown = new THREE.Mesh(volUpGeo, titaniumMat);
      volDown.position.set(-devW / 2 - 0.034, 0.28, 0);
      phoneGroup.add(volDown);

      // Self-Lit High-DPI OLED Display
      const screenCanvas = document.createElement('canvas');
      screenCanvas.width = 768;
      screenCanvas.height = 1480;
      paintPhoneScreenTexture(screenCanvas, activeModeRef.current, orderAmount, orderId, logoImg);

      const screenTex = new THREE.CanvasTexture(screenCanvas);
      screenTex.colorSpace = THREE.SRGBColorSpace;
      screenTex.anisotropy = maxAniso;

      const screenGeo = makeNormalizedShapePlane(devW - 0.09, devH - 0.09, 0.2);
      const screenMat = new THREE.MeshStandardMaterial({
        map: screenTex,
        emissiveMap: screenTex,
        emissive: new THREE.Color('#ffffff'),
        emissiveIntensity: 0.42,
        roughness: 0.35,
        metalness: 0.02,
      });
      const screenMesh = new THREE.Mesh(screenGeo, screenMat);
      screenMesh.position.z = 0.106;
      phoneGroup.add(screenMesh);

      // Animated subtle laser scan beam across QR region
      const scanBarGeo = new THREE.PlaneGeometry(1.16, 0.035);
      const scanBarMat = new THREE.MeshBasicMaterial({
        color: '#ff2e58',
        transparent: true,
        opacity: 0.72,
        depthWrite: false,
      });
      const scanBar = new THREE.Mesh(scanBarGeo, scanBarMat);
      scanBar.position.set(0, -0.05, 0.11);
      scanBar.visible = activeModeRef.current === 'qr';
      scanBarRef.current = scanBar;
      phoneGroup.add(scanBar);

      // Real Corning-Style Cover Glass Layer with Clearcoat Specular Reflection
      const coverGlassGeo = makeNormalizedShapePlane(devW - 0.06, devH - 0.06, 0.21);
      const coverGlassMat = new THREE.MeshPhysicalMaterial({
        color: '#ffffff',
        transparent: true,
        opacity: 0.09,
        roughness: 0.03,
        metalness: 0.0,
        ior: 1.52,
        reflectivity: 0.95,
        clearcoat: 1.0,
        clearcoatRoughness: 0.03,
        depthWrite: false,
      });
      const coverGlassMesh = new THREE.Mesh(coverGlassGeo, coverGlassMat);
      coverGlassMesh.position.z = 0.114;
      phoneGroup.add(coverGlassMesh);

      // Matte Frosted Glass Rear Backplate + Real Logo
      const backCanvas = document.createElement('canvas');
      backCanvas.width = 768;
      backCanvas.height = 1480;
      paintPhoneBackplateTexture(backCanvas, logoImg);

      const backTex = new THREE.CanvasTexture(backCanvas);
      backTex.colorSpace = THREE.SRGBColorSpace;
      backTex.anisotropy = maxAniso;

      const backGeo = makeNormalizedShapePlane(devW - 0.08, devH - 0.08, 0.2);
      const backMat = new THREE.MeshPhysicalMaterial({
        map: backTex,
        roughness: 0.36,
        metalness: 0.15,
        clearcoat: 0.55,
        clearcoatRoughness: 0.22,
      });
      const backMesh = new THREE.Mesh(backGeo, backMat);
      backMesh.position.z = -0.106;
      backMesh.rotation.y = Math.PI;
      phoneGroup.add(backMesh);

      // Multi-Lens Stepped Machined Camera Plateau
      const camPlateauShape = makeRoundedShape(0.68, 0.68, 0.15);
      const camPlateauGeo = new THREE.ExtrudeGeometry(camPlateauShape, {
        depth: 0.035,
        bevelEnabled: true,
        bevelSegments: 3,
        steps: 1,
        bevelSize: 0.016,
        bevelThickness: 0.016,
      });
      camPlateauGeo.center();
      const camPlateauMat = new THREE.MeshPhysicalMaterial({
        color: '#1b060c',
        roughness: 0.14,
        metalness: 0.45,
        clearcoat: 1.0,
        clearcoatRoughness: 0.06,
      });
      const camPlateau = new THREE.Mesh(camPlateauGeo, camPlateauMat);
      camPlateau.position.set(0.36, 1.08, -0.125);
      phoneGroup.add(camPlateau);

      const lensRingGeo = new THREE.CylinderGeometry(0.135, 0.135, 0.032, 32);
      const lensGlassGeo = new THREE.CylinderGeometry(0.105, 0.105, 0.036, 32);
      const lensOpticGeo = new THREE.CircleGeometry(0.055, 24);

      const lensHousingMat = new THREE.MeshStandardMaterial({
        color: '#342f38',
        metalness: 0.94,
        roughness: 0.16,
      });
      const lensSapphireMat = new THREE.MeshPhysicalMaterial({
        color: '#060812',
        roughness: 0.02,
        metalness: 0.1,
        clearcoat: 1.0,
        reflectivity: 1.0,
      });
      const lensOpticMat = new THREE.MeshBasicMaterial({
        color: '#3b82f6',
        transparent: true,
        opacity: 0.45,
      });

      const lensCoords: Array<[number, number]> = [
        [0.52, 1.22],
        [0.52, 0.92],
        [0.21, 1.07],
      ];
      lensCoords.forEach(([lx, ly]) => {
        const ring = new THREE.Mesh(lensRingGeo, lensHousingMat);
        ring.rotation.x = Math.PI / 2;
        ring.position.set(lx, ly, -0.155);
        phoneGroup.add(ring);

        const glass = new THREE.Mesh(lensGlassGeo, lensSapphireMat);
        glass.rotation.x = Math.PI / 2;
        glass.position.set(lx, ly, -0.158);
        phoneGroup.add(glass);

        const glint = new THREE.Mesh(lensOpticGeo, lensOpticMat);
        glint.rotation.y = Math.PI;
        glint.position.set(lx, ly, -0.178);
        phoneGroup.add(glint);
      });

      // TrueTone LED Flash Module
      const flashGeo = new THREE.CylinderGeometry(0.048, 0.048, 0.02, 20);
      const flashMat = new THREE.MeshStandardMaterial({
        color: '#fef3c7',
        emissive: '#fde68a',
        emissiveIntensity: 0.25,
        roughness: 0.25,
      });
      const flashMesh = new THREE.Mesh(flashGeo, flashMat);
      flashMesh.rotation.x = Math.PI / 2;
      flashMesh.position.set(0.21, 1.28, -0.148);
      phoneGroup.add(flashMesh);

      // ================================================================
      // 2. FLOATING REALISTIC HAMROPAY MERCHANT SMART CARD (BACKGROUND RIGHT)
      // ================================================================
      const cardGroup = new THREE.Group();
      cardGroup.position.set(1.06, -0.28, -0.52);
      cardGroup.rotation.set(0.12, -0.44, -0.16);
      heroRig.add(cardGroup);

      const cardW = 1.98;
      const cardH = 1.24;
      const cardShape = makeRoundedShape(cardW, cardH, 0.1);
      const cardBodyGeo = new THREE.ExtrudeGeometry(cardShape, {
        depth: 0.032,
        bevelEnabled: true,
        bevelSegments: 3,
        steps: 1,
        bevelSize: 0.012,
        bevelThickness: 0.012,
      });
      cardBodyGeo.center();
      const cardBodyMat = new THREE.MeshStandardMaterial({
        color: '#22050d',
        metalness: 0.84,
        roughness: 0.28,
      });
      const cardBody = new THREE.Mesh(cardBodyGeo, cardBodyMat);
      cardGroup.add(cardBody);

      let cardTex = paintSmartCardTexture(logoImg);
      cardTex.anisotropy = maxAniso;
      const cardFaceGeo = makeNormalizedShapePlane(cardW - 0.02, cardH - 0.02, 0.09);
      const cardFaceMat = new THREE.MeshPhysicalMaterial({
        map: cardTex,
        metalness: 0.48,
        roughness: 0.24,
        clearcoat: 0.72,
        clearcoatRoughness: 0.14,
      });
      const cardFace = new THREE.Mesh(cardFaceGeo, cardFaceMat);
      cardFace.position.z = 0.029;
      cardGroup.add(cardFace);

      // ================================================================
      // 3. MACHINED 3D GOLD RUPEE MEDALLION (UPPER LEFT SHOULDER)
      // ================================================================
      const coinGroup = new THREE.Group();
      coinGroup.position.set(-1.32, 0.96, 0.22);
      rootGroup.add(coinGroup);

      const coinBodyGeo = new THREE.CylinderGeometry(0.34, 0.34, 0.068, 48);
      const coinBodyMat = new THREE.MeshStandardMaterial({
        color: '#f4c14e',
        metalness: 0.96,
        roughness: 0.16,
      });
      const coinBody = new THREE.Mesh(coinBodyGeo, coinBodyMat);
      coinBody.rotation.x = Math.PI / 2;
      coinGroup.add(coinBody);

      const coinRimRingGeo = new THREE.TorusGeometry(0.335, 0.026, 16, 48);
      const coinRimRing = new THREE.Mesh(coinRimRingGeo, coinBodyMat);
      coinRimRing.position.z = 0.032;
      coinGroup.add(coinRimRing);

      const coinRimRingBack = new THREE.Mesh(coinRimRingGeo, coinBodyMat);
      coinRimRingBack.position.z = -0.032;
      coinGroup.add(coinRimRingBack);

      const coinTex = paintCoinFaceTexture();
      coinTex.anisotropy = maxAniso;
      const coinFaceGeo = new THREE.CircleGeometry(0.31, 40);
      const coinFaceMat = new THREE.MeshStandardMaterial({
        map: coinTex,
        metalness: 0.6,
        roughness: 0.26,
      });
      const coinFront = new THREE.Mesh(coinFaceGeo, coinFaceMat);
      coinFront.position.z = 0.036;
      coinGroup.add(coinFront);

      const coinBack = new THREE.Mesh(coinFaceGeo, coinFaceMat);
      coinBack.position.z = -0.036;
      coinBack.rotation.y = Math.PI;
      coinGroup.add(coinBack);

      // ================================================================
      // 4. REALISTIC STUDIO CONTACT SHADOW + CRIMSON BOUNCE FLOOR
      // ================================================================
      const floorTex = makeFloorShadowAndGlowTexture();
      const floorGeo = new THREE.PlaneGeometry(4.6, 4.6);
      const floorMat = new THREE.MeshBasicMaterial({
        map: floorTex,
        transparent: true,
        opacity: 0.92,
        depthWrite: false,
      });
      const floorMesh = new THREE.Mesh(floorGeo, floorMat);
      floorMesh.rotation.x = -Math.PI / 2;
      floorMesh.position.y = -1.96;
      rootGroup.add(floorMesh);

      // Repaint textures when real 4K logo finishes loading
      paintScreenRef.current = (m: Hero3DMode, amt: number, oid: string) => {
        paintPhoneScreenTexture(screenCanvas, m, amt, oid, logoImg);
        screenTex.needsUpdate = true;
      };
      logoImg.onload = () => {
        if (disposed) return;
        paintPhoneScreenTexture(screenCanvas, activeModeRef.current, orderAmount, orderId, logoImg);
        screenTex.needsUpdate = true;

        paintPhoneBackplateTexture(backCanvas, logoImg);
        backTex.needsUpdate = true;

        const nextCardTex = paintSmartCardTexture(logoImg);
        nextCardTex.anisotropy = maxAniso;
        cardFaceMat.map = nextCardTex;
        cardFaceMat.needsUpdate = true;
        cardTex.dispose();
        cardTex = nextCardTex;
      };

      // Pointer Drag + Parallax Interaction
      let isDragging = false;
      let lastX = 0;
      let lastY = 0;
      let targetRotY = -0.28;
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
        hoverX = ((e.clientX - rect.left) / Math.max(1, rect.width) - 0.5) * 0.24;
        hoverY = ((e.clientY - rect.top) / Math.max(1, rect.height) - 0.5) * 0.16;
        if (!isDragging) return;
        const dx = e.clientX - lastX;
        const dy = e.clientY - lastY;
        lastX = e.clientX;
        lastY = e.clientY;
        targetRotY += dx * 0.011;
        targetRotX = THREE.MathUtils.clamp(targetRotX + dy * 0.008, -0.5, 0.5);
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

      const resizeObserver = new ResizeObserver((entries) => {
        if (!renderer || !entries[0]) return;
        const { width: nw, height: nh } = entries[0].contentRect;
        if (nw < 10 || nh < 10) return;
        camera.aspect = nw / nh;
        camera.updateProjectionMatrix();
        renderer.setSize(nw, nh);
      });
      resizeObserver.observe(container);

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
              const idleY = Math.sin(elapsed * 0.55) * 0.24 - 0.18;
              targetRotY = THREE.MathUtils.damp(
                targetRotY,
                idleY + hoverX + flipSpinRef.current,
                2.2,
                dt
              );
              targetRotX = THREE.MathUtils.damp(targetRotX, 0.07 - hoverY, 2.2, dt);
            }

            // Smooth physical levitation
            phoneGroup.position.y = Math.sin(elapsed * 1.35) * 0.065;
            cardGroup.position.y = -0.28 + Math.cos(elapsed * 1.25) * 0.08;
            cardGroup.rotation.z = -0.16 + Math.sin(elapsed * 0.8) * 0.03;

            // Machined coin gentle spin
            coinGroup.position.y = 0.96 + Math.sin(elapsed * 1.6) * 0.09;
            coinGroup.rotation.y = elapsed * 1.15;

            // Real QR scanner laser sweep
            if (scanBar.visible) {
              scanBar.position.y = -0.16 + Math.sin(elapsed * 2.4) * 0.52;
            }
          }

          heroRig.rotation.y = THREE.MathUtils.damp(heroRig.rotation.y, targetRotY, 7, dt);
          heroRig.rotation.x = THREE.MathUtils.damp(heroRig.rotation.x, targetRotX, 7, dt);
          renderer.render(scene, camera);
        }

        if (!prefersReducedMotion) {
          afterDraw(tick);
        }
      };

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

        brushedRoughnessTex.dispose();
        titaniumGeo.dispose();
        titaniumMat.dispose();
        accentBandGeo.dispose();
        accentBandMat.dispose();
        powerBtnGeo.dispose();
        volUpGeo.dispose();
        screenGeo.dispose();
        screenTex.dispose();
        screenMat.dispose();
        scanBarGeo.dispose();
        scanBarMat.dispose();
        coverGlassGeo.dispose();
        coverGlassMat.dispose();
        backGeo.dispose();
        backTex.dispose();
        backMat.dispose();
        camPlateauGeo.dispose();
        camPlateauMat.dispose();
        lensRingGeo.dispose();
        lensGlassGeo.dispose();
        lensOpticGeo.dispose();
        lensHousingMat.dispose();
        lensSapphireMat.dispose();
        lensOpticMat.dispose();
        flashGeo.dispose();
        flashMat.dispose();
        cardBodyGeo.dispose();
        cardBodyMat.dispose();
        cardFaceGeo.dispose();
        cardTex.dispose();
        cardFaceMat.dispose();
        coinBodyGeo.dispose();
        coinBodyMat.dispose();
        coinRimRingGeo.dispose();
        coinFaceGeo.dispose();
        coinTex.dispose();
        coinFaceMat.dispose();
        floorTex.dispose();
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

  const handleSpin360 = () => {
    flipSpinRef.current += Math.PI * 2;
  };

  return (
    <div className="relative w-full max-w-[490px] mx-auto flex flex-col items-center">
      {/* Compact Top Telemetry Strip (solid dark, zero backdrop-filter over WebGL) */}
      <div className="w-full flex items-center justify-between gap-3 px-4 py-2.5 mb-2 rounded-2xl bg-[#130408] border border-[rgba(255,45,85,0.26)] text-xs font-semibold text-[#f3dce0]">
        <div className="flex items-center gap-2">
          <FontAwesomeIcon icon={faBolt} className="text-[#ff4d6d]" />
          <span>T+0 Settlement</span>
        </div>
        <div className="tabular-nums text-[#2bf29a] font-bold">
          Today: ₹{receivedToday.toLocaleString('en-IN')}
        </div>
        <div className="hidden sm:flex items-center gap-1.5 text-[#c2a7ad]">
          <FontAwesomeIcon icon={faShieldHalved} className="text-[#ffb834]" />
          <span>Drag to inspect</span>
        </div>
      </div>

      {/* Seamless Studio 3D Hardware Viewport */}
      <div className="relative w-full aspect-square max-h-[440px] rounded-3xl overflow-hidden bg-[radial-gradient(circle_at_50%_46%,rgba(255,30,75,0.14),rgba(7,1,2,0)_72%)]">
        {webglUnavailable ? (
          <div className="w-full h-full flex flex-col items-center justify-center p-6 text-center">
            <div className="w-full max-w-[240px] rounded-[28px] bg-[#140408] border-2 border-[#ff1e4b]/60 p-5 shadow-2xl">
              <div className="flex justify-between text-xs font-bold text-[#c2a7ad]">
                <span>HamroPay</span>
                <span className="text-[#2bf29a]">Live</span>
              </div>
              <div className="text-3xl font-extrabold text-white mt-3 tabular-nums">
                ₹{orderAmount.toLocaleString('en-IN')}.00
              </div>
              <div className="text-xs text-[#a3888e] font-mono mt-1">Order #{orderId}</div>
              <div className="mt-5 py-3 rounded-xl bg-white text-[#0e0205] font-extrabold text-xs">
                Instant UPI QR Checkout
              </div>
            </div>
          </div>
        ) : (
          <div
            ref={mountRef}
            className="w-full h-full cursor-grab active:cursor-grabbing"
            aria-label="Interactive photorealistic 3D HamroPay smartphone and merchant card — drag to rotate"
          />
        )}
      </div>

      {/* Unified Compact Dock Below Canvas */}
      <div className="mt-2 w-full flex items-center justify-between gap-2 p-1.5 rounded-2xl bg-[#120307] border border-[rgba(255,45,85,0.25)]">
        <div className="flex items-center gap-1 flex-1">
          {[
            { id: 'qr' as const, label: 'QR Pay', icon: faQrcode },
            { id: 'paid' as const, label: 'Paid ✓', icon: faCheck },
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
          onClick={handleSpin360}
          title="Spin 360°"
          className="px-3 py-2 rounded-xl text-xs font-bold text-[#ffd6de] bg-white/5 hover:bg-white/10 border border-white/10 transition-colors cursor-pointer flex items-center gap-1.5 shrink-0"
        >
          <FontAwesomeIcon icon={faRotate} className="text-[11px]" />
          <span className="hidden sm:inline">360°</span>
        </button>
      </div>
    </div>
  );
}
