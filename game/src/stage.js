// EMBER CLASH — stage: a dojo rooftop at sunset, drawn in code.
// Parallax mountains, a low sun, paper lanterns and a wooden floor.
// The stage is deliberately dark and warm behind the fighters so the
// sprites — bright orange and pale stone — always read first.
'use strict';

import { FLOOR_Y, VIEW_H, VIEW_W } from './config.js';

// Lantern positions along the back wall, swaying gently.
const LANTERNS = [
  { x: 120, y: 210, r: 26, hue: '#ff5a3c' },
  { x: 330, y: 180, r: 20, hue: '#ffb347' },
  { x: 950, y: 180, r: 20, hue: '#ffb347' },
  { x: 1160, y: 210, r: 26, hue: '#ff5a3c' },
];

function sky(ctx) {
  const g = ctx.createLinearGradient(0, 0, 0, FLOOR_Y);
  g.addColorStop(0, '#2b1a4e');
  g.addColorStop(0.45, '#7a2d5e');
  g.addColorStop(0.75, '#e8632c');
  g.addColorStop(1, '#ffb347');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, VIEW_W, FLOOR_Y + 2);
}

function sun(ctx, t) {
  const x = VIEW_W / 2;
  const y = 300 + Math.sin(t * 0.008) * 4;
  const glow = ctx.createRadialGradient(x, y, 10, x, y, 190);
  glow.addColorStop(0, 'rgba(255, 220, 130, 0.9)');
  glow.addColorStop(0.4, 'rgba(255, 150, 60, 0.35)');
  glow.addColorStop(1, 'rgba(255, 150, 60, 0)');
  ctx.fillStyle = glow;
  ctx.fillRect(x - 200, y - 200, 400, 400);
  ctx.fillStyle = '#ffd98a';
  ctx.beginPath();
  ctx.arc(x, y, 62, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#ff9a3c';
  ctx.beginPath();
  ctx.arc(x, y, 62, 0, Math.PI);
  ctx.fill();
}

function mountains(ctx, t) {
  // Two parallax ridges, far (purple) and near (deep plum).
  const ridge = (base, amp, color, speed) => {
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.moveTo(0, FLOOR_Y);
    for (let x = 0; x <= VIEW_W; x += 16) {
      const y = base + Math.sin((x + t * speed) * 0.006) * amp
        + Math.sin((x + t * speed) * 0.013 + 2) * amp * 0.5;
      ctx.lineTo(x, y);
    }
    ctx.lineTo(VIEW_W, FLOOR_Y);
    ctx.closePath();
    ctx.fill();
  };
  ridge(430, 55, '#4a2560', 0.12);
  ridge(500, 42, '#33183f', 0.3);
}

function rooftop(ctx) {
  // Back wall band under the mountains.
  ctx.fillStyle = '#241428';
  ctx.fillRect(0, 500, VIEW_W, FLOOR_Y - 500);
  // Roof tiles peeking above the floor line.
  ctx.fillStyle = '#3a1f33';
  for (let x = 0; x < VIEW_W; x += 64) {
    ctx.beginPath();
    ctx.moveTo(x, 508);
    ctx.lineTo(x + 32, 486);
    ctx.lineTo(x + 64, 508);
    ctx.closePath();
    ctx.fill();
  }
}

function lantern(ctx, l, t) {
  const sway = Math.sin(t * 0.02 + l.x) * 3;
  const x = l.x + sway;
  ctx.strokeStyle = '#1c1010';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(x, l.y - l.r - 26);
  ctx.lineTo(x, l.y - l.r);
  ctx.stroke();
  const glow = ctx.createRadialGradient(x, l.y, 4, x, l.y, l.r + 22);
  glow.addColorStop(0, 'rgba(255, 180, 80, 0.55)');
  glow.addColorStop(1, 'rgba(255, 180, 80, 0)');
  ctx.fillStyle = glow;
  ctx.fillRect(x - l.r - 24, l.y - l.r - 24, (l.r + 24) * 2, (l.r + 24) * 2);
  ctx.fillStyle = l.hue;
  ctx.beginPath();
  ctx.ellipse(x, l.y, l.r * 0.72, l.r, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = 'rgba(0,0,0,0.25)';
  ctx.fillRect(x - l.r * 0.72, l.y - 3, l.r * 1.44, 3);
  ctx.fillStyle = '#2a1210';
  ctx.fillRect(x - 8, l.y - l.r - 6, 16, 6);
  ctx.fillRect(x - 8, l.y + l.r, 16, 6);
}

function floor(ctx) {
  // Wooden floor planks.
  const g = ctx.createLinearGradient(0, FLOOR_Y, 0, VIEW_H);
  g.addColorStop(0, '#7a4a28');
  g.addColorStop(1, '#4a2a16');
  ctx.fillStyle = g;
  ctx.fillRect(0, FLOOR_Y, VIEW_W, VIEW_H - FLOOR_Y);
  ctx.strokeStyle = 'rgba(0,0,0,0.35)';
  ctx.lineWidth = 2;
  for (let y = FLOOR_Y + 18; y < VIEW_H; y += 30) {
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(VIEW_W, y);
    ctx.stroke();
  }
  ctx.strokeStyle = 'rgba(255,200,120,0.18)';
  ctx.beginPath();
  ctx.moveTo(0, FLOOR_Y + 1);
  ctx.lineTo(VIEW_W, FLOOR_Y + 1);
  ctx.stroke();
  // Centre emblem: a painted circle on the floor.
  ctx.strokeStyle = 'rgba(255, 210, 63, 0.35)';
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.arc(VIEW_W / 2, FLOOR_Y + 58, 74, 0, Math.PI * 2);
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(VIEW_W / 2, FLOOR_Y + 58, 52, 0, Math.PI * 2);
  ctx.stroke();
}

export function drawStage(ctx, t) {
  sky(ctx);
  sun(ctx, t);
  mountains(ctx, t);
  rooftop(ctx);
  for (const l of LANTERNS) lantern(ctx, l, t);
  floor(ctx);
}
