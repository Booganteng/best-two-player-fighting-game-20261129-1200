// EMBER CLASH — render: every pixel the player sees.
// Fighters are drawn in code (no image assets): Kira the ember fox-kin,
// slim and orange with ears and a tail; Garok the stone golem, broad and
// grey with cracks and moss. Poses come from the fighter's state.
'use strict';

import { FLOOR_Y, VIEW_H, VIEW_W } from './config.js';

// ---- sparks and shockwave particles ---------------------------------------

export class Particles {
  constructor() {
    this.list = [];
  }

  burst(x, y, heavy, blocked) {
    const n = heavy ? 30 : 18;
    for (let i = 0; i < n; i++) {
      const a = Math.random() * Math.PI * 2;
      const sp = 2 + Math.random() * (heavy ? 8 : 5);
      this.list.push({
        x, y,
        vx: Math.cos(a) * sp, vy: Math.sin(a) * sp - 1,
        life: 14 + Math.floor(Math.random() * 12),
        max: 26,
        size: 4 + Math.random() * 5,
        color: blocked ? '#9fd8ff' : (Math.random() < 0.5 ? '#ffd23f' : '#ff7a2c'),
      });
    }
    // A white flash ring on heavy hits.
    if (heavy) this.list.push({ ring: true, x, y, life: 10, max: 10, size: 10 });
  }

  update() {
    for (const p of this.list) {
      p.x += p.vx;
      p.y += p.vy;
      p.vy += 0.25;
      p.life--;
      if (p.ring) p.size += 6;
    }
    this.list = this.list.filter((p) => p.life > 0);
  }

  draw(ctx) {
    for (const p of this.list) {
      const alpha = Math.max(0, p.life / p.max);
      if (p.ring) {
        ctx.strokeStyle = `rgba(255,255,255,${alpha})`;
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
        ctx.stroke();
        continue;
      }
      ctx.fillStyle = p.color;
      ctx.globalAlpha = alpha;
      ctx.fillRect(p.x - p.size / 2, p.y - p.size / 2, p.size, p.size);
      ctx.globalAlpha = 1;
    }
  }
}

// ---- fighters --------------------------------------------------------------

function drawKira(ctx, f, t) {
  const d = f.def;
  const bob = f.state === 'idle' ? Math.sin(t * 0.06 + f.x) * 2 : 0;
  const crouch = f.state === 'block' ? 14 : 0;
  const hurt = f.state === 'hurt' ? (Math.floor(t / 3) % 2 === 0 ? 6 : -6) : 0;
  const ko = f.state === 'ko';
  const flip = f.facing === -1;
  ctx.save();
  ctx.translate(f.x, f.y + bob - crouch);
  if (flip) ctx.scale(-1, 1);
  if (ko) {
    // Lying on the floor, tail up.
    ctx.translate(0, -18);
    ctx.rotate(-Math.PI / 2 * 0.94);
  }
  const flash = f.state === 'hurt' && Math.floor(t / 2) % 2 === 0;
  const body = flash ? '#ffffff' : d.color;
  const dark = flash ? '#dddddd' : d.dark;
  const light = flash ? '#ffffff' : d.light;

  // Tail (behind body), wagging.
  const wag = Math.sin(t * 0.12) * 8;
  ctx.fillStyle = dark;
  ctx.beginPath();
  ctx.moveTo(-18, -72);
  ctx.quadraticCurveTo(-52, -86 + wag, -58, -52 + wag);
  ctx.quadraticCurveTo(-34, -44, -16, -56);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = light;
  ctx.beginPath();
  ctx.moveTo(-50, -64 + wag);
  ctx.quadraticCurveTo(-58, -56 + wag, -52, -48 + wag);
  ctx.quadraticCurveTo(-44, -54 + wag, -42, -60 + wag);
  ctx.closePath();
  ctx.fill();

  // Legs.
  const step = f.state === 'walk' ? Math.sin(f.walkCycle * 2) * 10 : 0;
  ctx.fillStyle = dark;
  ctx.fillRect(-14 + step, -34, 10, 34);
  ctx.fillRect(6 - step, -34, 10, 34);
  // Feet.
  ctx.fillStyle = light;
  ctx.fillRect(-16 + step, -6, 14, 6);
  ctx.fillRect(4 - step, -6, 14, 6);

  // Body.
  ctx.fillStyle = body;
  ctx.beginPath();
  ctx.ellipse(0, -62, 26, 34, 0, 0, Math.PI * 2);
  ctx.fill();
  // Belly.
  ctx.fillStyle = light;
  ctx.beginPath();
  ctx.ellipse(8, -56, 14, 22, 0, 0, Math.PI * 2);
  ctx.fill();

  // Arms: pose depends on state.
  const reach = f.state === 'jab' ? 34 : f.state === 'heavy' ? 44 : f.state === 'special' ? 26 : 0;
  const armY = f.state === 'heavy' ? -78 : -66;
  ctx.fillStyle = body;
  // Back arm.
  ctx.fillRect(-24, -76, 12, 26);
  // Front arm extended on attack.
  ctx.save();
  ctx.translate(16, armY);
  if (f.state === 'jab' || f.state === 'heavy') ctx.rotate(0);
  ctx.fillRect(0, -5, 18 + reach, 10);
  ctx.fillStyle = light;
  ctx.beginPath();
  ctx.arc(18 + reach, 0, 7, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  // Head + ears.
  ctx.fillStyle = body;
  ctx.beginPath();
  ctx.arc(4, -104, 21, 0, Math.PI * 2);
  ctx.fill();
  // Ears.
  ctx.beginPath();
  ctx.moveTo(-12, -118);
  ctx.lineTo(-18, -142);
  ctx.lineTo(0, -126);
  ctx.closePath();
  ctx.fill();
  ctx.beginPath();
  ctx.moveTo(12, -120);
  ctx.lineTo(20, -142);
  ctx.lineTo(26, -118);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = dark;
  ctx.beginPath();
  ctx.moveTo(-12, -120);
  ctx.lineTo(-16, -136);
  ctx.lineTo(-4, -124);
  ctx.closePath();
  ctx.fill();
  // Muzzle + eye.
  ctx.fillStyle = light;
  ctx.beginPath();
  ctx.ellipse(20, -100, 10, 7, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#1c1010';
  ctx.beginPath();
  ctx.arc(28, -102, 2.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#1c1010';
  ctx.beginPath();
  ctx.arc(12, -110, 3.5, 0, Math.PI * 2);
  ctx.fill();
  // Ember glow on the chest.
  ctx.fillStyle = d.accent;
  ctx.globalAlpha = 0.85 + Math.sin(t * 0.1) * 0.15;
  ctx.beginPath();
  ctx.arc(2, -66, 4, 0, Math.PI * 2);
  ctx.fill();
  ctx.globalAlpha = 1;
  ctx.restore();
}

function drawGarok(ctx, f, t) {
  const d = f.def;
  const bob = f.state === 'idle' ? Math.sin(t * 0.05 + f.x) * 1.5 : 0;
  const crouch = f.state === 'block' ? 16 : 0;
  const ko = f.state === 'ko';
  const flip = f.facing === -1;
  ctx.save();
  ctx.translate(f.x, f.y + bob - crouch);
  if (flip) ctx.scale(-1, 1);
  if (ko) {
    ctx.translate(0, -26);
    ctx.rotate(-Math.PI / 2 * 0.94);
  }
  const flash = f.state === 'hurt' && Math.floor(t / 2) % 2 === 0;
  const body = flash ? '#ffffff' : d.color;
  const dark = flash ? '#dddddd' : d.dark;
  const light = flash ? '#ffffff' : d.light;

  // Legs: thick stone columns.
  ctx.fillStyle = dark;
  ctx.fillRect(-30, -44, 24, 44);
  ctx.fillRect(8, -44, 24, 44);
  ctx.fillStyle = light;
  ctx.fillRect(-32, -8, 28, 8);
  ctx.fillRect(6, -8, 28, 8);

  // Torso: broad, cracked rock.
  ctx.fillStyle = body;
  ctx.beginPath();
  ctx.moveTo(-38, -44);
  ctx.lineTo(-44, -108);
  ctx.lineTo(-28, -122);
  ctx.lineTo(28, -122);
  ctx.lineTo(44, -108);
  ctx.lineTo(38, -44);
  ctx.closePath();
  ctx.fill();
  // Cracks.
  ctx.strokeStyle = dark;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(-10, -118);
  ctx.lineTo(-2, -96);
  ctx.lineTo(-14, -78);
  ctx.moveTo(16, -116);
  ctx.lineTo(10, -92);
  ctx.lineTo(22, -70);
  ctx.stroke();
  // Moss.
  ctx.fillStyle = d.accent;
  ctx.globalAlpha = 0.8;
  ctx.beginPath();
  ctx.ellipse(-26, -112, 10, 5, 0, 0, Math.PI * 2);
  ctx.ellipse(24, -104, 8, 4, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.globalAlpha = 1;

  // Arms: huge fists. Front arm extends on attack.
  const reach = f.state === 'jab' ? 30 : f.state === 'heavy' ? 46 : f.state === 'special' ? 24 : 0;
  ctx.fillStyle = body;
  ctx.fillRect(-52, -108, 20, 56); // back arm
  ctx.save();
  ctx.translate(34, f.state === 'heavy' ? -100 : -84);
  ctx.fillRect(0, -10, 22 + reach, 20);
  ctx.fillStyle = dark;
  ctx.beginPath();
  ctx.arc(26 + reach, 0, 13, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = light;
  ctx.beginPath();
  ctx.arc(22 + reach, -4, 6, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  // Head: small, square, heavy brow.
  ctx.fillStyle = body;
  ctx.fillRect(-18, -152, 40, 34);
  ctx.fillStyle = dark;
  ctx.fillRect(-18, -152, 40, 8); // brow
  // Eyes: glowing green.
  ctx.fillStyle = d.accent;
  ctx.beginPath();
  ctx.arc(-4, -134, 3.5, 0, Math.PI * 2);
  ctx.arc(12, -134, 3.5, 0, Math.PI * 2);
  ctx.fill();
  // Jaw line.
  ctx.strokeStyle = dark;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(-8, -124);
  ctx.lineTo(14, -124);
  ctx.stroke();
  ctx.restore();
}

export function drawFighter(ctx, f, t) {
  // Shadow on the floor.
  const airH = Math.max(0, FLOOR_Y - f.y);
  const shScale = Math.max(0.4, 1 - airH / 400);
  ctx.fillStyle = 'rgba(0,0,0,0.35)';
  ctx.beginPath();
  ctx.ellipse(f.x, FLOOR_Y + 8, f.w * 0.55 * shScale, 7 * shScale, 0, 0, Math.PI * 2);
  ctx.fill();
  if (f.def.id === 'kira') drawKira(ctx, f, t);
  else drawGarok(ctx, f, t);
}

export function drawProjectile(ctx, p) {
  if (p.owner.def.id === 'kira') {
    // Fireball: orange core, yellow heart, flame tail.
    const g = ctx.createRadialGradient(p.x, p.y, 2, p.x, p.y, p.r + 8);
    g.addColorStop(0, '#fff3a0');
    g.addColorStop(0.4, '#ff9a2c');
    g.addColorStop(1, 'rgba(232, 99, 44, 0)');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(p.x, p.y, p.r + 8, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#ffd23f';
    ctx.beginPath();
    ctx.arc(p.x, p.y, p.r * 0.55, 0, Math.PI * 2);
    ctx.fill();
  } else {
    // Rock shard: grey lump with green moss, spinning.
    ctx.save();
    ctx.translate(p.x, p.y);
    ctx.rotate(p.life * 0.2);
    ctx.fillStyle = '#7d8590';
    ctx.beginPath();
    ctx.moveTo(0, -p.r);
    ctx.lineTo(p.r, 0);
    ctx.lineTo(0, p.r);
    ctx.lineTo(-p.r, 0);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#3d434c';
    ctx.beginPath();
    ctx.arc(0, 0, p.r * 0.4, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#7ee081';
    ctx.beginPath();
    ctx.arc(-p.r * 0.4, -p.r * 0.4, 4, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }
}

// ---- HUD --------------------------------------------------------------------

function bar(ctx, x, y, w, h, frac, color, flip) {
  ctx.fillStyle = 'rgba(0,0,0,0.55)';
  ctx.fillRect(x - 2, y - 2, w + 4, h + 4);
  ctx.fillStyle = '#3a1f33';
  ctx.fillRect(x, y, w, h);
  const fw = Math.max(0, w * frac);
  ctx.fillStyle = color;
  if (flip) ctx.fillRect(x + w - fw, y, fw, h);
  else ctx.fillRect(x, y, fw, h);
  ctx.fillStyle = 'rgba(255,255,255,0.25)';
  ctx.fillRect(x, y, w, 3);
}

export function drawHUD(ctx, game) {
  const { p1, p2, timer, round } = game;
  ctx.textBaseline = 'alphabetic';
  // Names + health.
  ctx.font = 'bold 26px "Times New Roman", serif';
  ctx.fillStyle = '#ffd23f';
  ctx.textAlign = 'left';
  ctx.fillText(p1.name, 40, 46);
  ctx.textAlign = 'right';
  ctx.fillText(p2.name, VIEW_W - 40, 46);
  bar(ctx, 40, 56, 480, 22, p1.hp / 100, p1.hp > 30 ? '#ffb347' : '#ff4b3e', false);
  bar(ctx, VIEW_W - 520, 56, 480, 22, p2.hp / 100, p2.hp > 30 ? '#ffb347' : '#ff4b3e', true);
  // Round pips.
  for (let i = 0; i < 2; i++) {
    ctx.fillStyle = i < p1.roundsWon ? '#ffd23f' : 'rgba(255,255,255,0.25)';
    ctx.beginPath();
    ctx.arc(52 + i * 26, 96, 8, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = i < p2.roundsWon ? '#ffd23f' : 'rgba(255,255,255,0.25)';
    ctx.beginPath();
    ctx.arc(VIEW_W - 52 - i * 26, 96, 8, 0, Math.PI * 2);
    ctx.fill();
  }
  // Timer.
  ctx.fillStyle = '#241428';
  ctx.beginPath();
  ctx.arc(VIEW_W / 2, 66, 34, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#ffd23f';
  ctx.lineWidth = 3;
  ctx.stroke();
  ctx.fillStyle = '#fff';
  ctx.font = 'bold 34px "Times New Roman", serif';
  ctx.textAlign = 'center';
  ctx.fillText(String(Math.max(0, Math.ceil(timer))), VIEW_W / 2, 78);
  // Meter bars.
  ctx.font = 'bold 14px "Times New Roman", serif';
  ctx.textAlign = 'left';
  ctx.fillStyle = '#ffd23f';
  ctx.fillText('EMBER', 40, 118);
  ctx.textAlign = 'right';
  ctx.fillText('EMBER', VIEW_W - 40, 118);
  bar(ctx, 40, 124, 300, 10, p1.meter / 100, '#7ee081', false);
  bar(ctx, VIEW_W - 340, 124, 300, 10, p2.meter / 100, '#7ee081', true);
  // Round label.
  ctx.fillStyle = 'rgba(255,255,255,0.75)';
  ctx.font = '16px "Times New Roman", serif';
  ctx.textAlign = 'center';
  ctx.fillText(`ROUND ${round}`, VIEW_W / 2, 128);
}

export function drawBanner(ctx, text, sub, alpha) {
  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.textAlign = 'center';
  ctx.font = 'bold 110px "Times New Roman", serif';
  ctx.lineWidth = 10;
  ctx.strokeStyle = '#241428';
  ctx.strokeText(text, VIEW_W / 2, VIEW_H / 2 - 10);
  ctx.fillStyle = '#ffd23f';
  ctx.fillText(text, VIEW_W / 2, VIEW_H / 2 - 10);
  if (sub) {
    ctx.font = 'bold 28px "Times New Roman", serif';
    ctx.lineWidth = 6;
    ctx.strokeText(sub, VIEW_W / 2, VIEW_H / 2 + 44);
    ctx.fillStyle = '#fff';
    ctx.fillText(sub, VIEW_W / 2, VIEW_H / 2 + 44);
  }
  ctx.restore();
}

export function drawTitle(ctx, game, t) {
  ctx.fillStyle = 'rgba(20, 8, 28, 0.55)';
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  ctx.textAlign = 'center';
  const pulse = 1 + Math.sin(t * 0.05) * 0.02;
  ctx.save();
  ctx.translate(VIEW_W / 2, 190);
  ctx.scale(pulse, pulse);
  ctx.font = 'bold 96px "Times New Roman", serif';
  ctx.lineWidth = 12;
  ctx.strokeStyle = '#241428';
  ctx.strokeText('EMBER CLASH', 0, 0);
  ctx.fillStyle = '#ffd23f';
  ctx.fillText('EMBER CLASH', 0, 0);
  ctx.font = 'italic 30px "Times New Roman", serif';
  ctx.lineWidth = 5;
  ctx.strokeText('— Duel of the Twin Flames —', 0, 46);
  ctx.fillStyle = '#fff';
  ctx.fillText('— Duel of the Twin Flames —', 0, 46);
  ctx.restore();
  // Fighter cards.
  ctx.font = 'bold 24px "Times New Roman", serif';
  ctx.fillStyle = '#ffb347';
  ctx.fillText('KIRA · Ember Fox-Kin — fast, short reach', VIEW_W / 2, 300);
  ctx.fillStyle = '#aab3bd';
  ctx.fillText('GAROK · Stone Golem — slow, long reach, heavy hits', VIEW_W / 2, 336);
  ctx.font = '20px "Times New Roman", serif';
  ctx.fillStyle = '#fff';
  ctx.fillText('P1:  A/D move · W jump · S block · F jab · G heavy · H fireball', VIEW_W / 2, 400);
  ctx.fillText('P2:  ←/→ move · ↑ jump · ↓ block · , jab · . heavy · / rock throw', VIEW_W / 2, 430);
  ctx.fillText('Best of 3 rounds · 60 seconds · C: CPU fights P2 · M: mute', VIEW_W / 2, 460);
  ctx.font = 'bold 30px "Times New Roman", serif';
  ctx.fillStyle = Math.floor(t / 30) % 2 === 0 ? '#ffd23f' : '#fff';
  ctx.fillText('PRESS ENTER OR CLICK TO FIGHT', VIEW_W / 2, 540);
}

export function drawWinner(ctx, game) {
  ctx.fillStyle = 'rgba(20, 8, 28, 0.6)';
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  const winner = game.winner;
  ctx.textAlign = 'center';
  ctx.font = 'bold 84px "Times New Roman", serif';
  ctx.lineWidth = 10;
  ctx.strokeStyle = '#241428';
  ctx.strokeText(`${winner.name} WINS!`, VIEW_W / 2, 300);
  ctx.fillStyle = '#ffd23f';
  ctx.fillText(`${winner.name} WINS!`, VIEW_W / 2, 300);
  ctx.font = '28px "Times New Roman", serif';
  ctx.fillStyle = '#fff';
  ctx.fillText(`${winner.def.title} takes the duel, ${winner.roundsWon} rounds to ${game.loser.roundsWon}.`, VIEW_W / 2, 350);
  ctx.font = 'bold 26px "Times New Roman", serif';
  ctx.fillStyle = '#ffd23f';
  ctx.fillText('Press R for a rematch', VIEW_W / 2, 430);
}
