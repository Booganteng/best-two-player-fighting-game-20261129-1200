// EMBER CLASH — main: the game loop, match states and the CPU brain.
// States: title → intro ("ROUND 1 — FIGHT!") → fight → roundEnd →
// intro again, or matchEnd when someone takes two rounds.
'use strict';

import { FIGHTER_DEFS, FLOOR_Y, ROUND_SECONDS, ROUNDS_TO_WIN, TIMING, VIEW_H, VIEW_W } from './config.js';
import { Fighter, STATE } from './fighter.js';
import { maybeSpawnSpecial, resolveMelee, resolveProjectiles } from './combat.js';
import { drawStage } from './stage.js';
import { Particles, drawBanner, drawFighter, drawHUD, drawProjectile, drawTitle, drawWinner } from './render.js';
import { AudioSys } from './audio.js';
import { applyShot } from './shots.js';
import { createInputs } from './input.js';

// A simple CPU brain: it answers the same questions a PlayerInput does,
// so the fighter code never knows the difference.
function makeBrain(fighter, foe) {
  const held = new Set();
  return {
    map: null,
    isHeld(a) { return held.has(a); },
    moveDir() { return (held.has('right') ? 1 : 0) - (held.has('left') ? 1 : 0); },
    dashDir: 0,
    takeBuffered() {
      if (this._buf) { const a = this._buf; this._buf = null; return a; }
      return null;
    },
    _buf: null,
    endFrame() {},
    clear() { held.clear(); },
    think() {
      held.clear();
      if (!fighter.alive || fighter.busy) return;
      const dist = Math.abs(foe.x - fighter.x);
      const facingFoe = (foe.x > fighter.x && fighter.facing === 1) || (foe.x < fighter.x && fighter.facing === -1);
      // Walk into range, back off when the foe attacks.
      if (foe.state === 'jab' || foe.state === 'heavy') {
        if (Math.random() < 0.5) held.add('block');
        else held.add(foe.x > fighter.x ? 'left' : 'right');
        return;
      }
      if (dist > 130) {
        held.add(foe.x > fighter.x ? 'right' : 'left');
        if (Math.random() < 0.01) held.add('jump');
      } else if (facingFoe) {
        const r = Math.random();
        if (fighter.meter >= 50 && r < 0.12) this._buf = 'special';
        else if (r < 0.45) this._buf = 'jab';
        else if (r < 0.6) this._buf = 'heavy';
        else if (r < 0.7) held.add('block');
      }
    },
  };
}

export class Game {
  constructor(canvas) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');
    this.p1 = new Fighter(FIGHTER_DEFS.kira, 420, 1);
    this.p2 = new Fighter(FIGHTER_DEFS.garok, 860, -1);
    this.state = 'title';
    this.round = 1;
    this.timer = ROUND_SECONDS;
    this.frame = 0;
    this.introFrame = 0;
    this.roundEndFrame = 0;
    this.hitstop = 0;
    this.shake = 0;
    this.slowmo = 0;
    this.projectiles = [];
    this.particles = new Particles();
    this.banner = null;
    this.winner = null;
    this.loser = null;
    this.cpuP2 = true; // P2 is CPU until a human presses a P2 key
    this.inputs = createInputs((code, down) => this.onGlobalKey(code, down));
    this.brain = makeBrain(this.p2, this.p1);
    this.shotMode = new URLSearchParams(window.location.search).get('shot');
    if (this.shotMode) {
      applyShot(this, this.shotMode);
      // In shot mode the world is frozen: render one frame and stop.
      this.frozen = true;
    }
    this.last = performance.now();
    this.acc = 0;
    this.bindMouse();
  }

  bindMouse() {
    this.canvas.addEventListener('click', (e) => {
      AudioSys.unlock();
      const rect = this.canvas.getBoundingClientRect();
      const x = (e.clientX - rect.left) * (VIEW_W / rect.width);
      const y = (e.clientY - rect.top) * (VIEW_H / rect.height);
      if (this.state === 'title') this.startMatch();
      else if (this.state === 'matchEnd') this.rematch();
      this.mouseClick = { x, y };
    });
  }

  onGlobalKey(code, down) {
    if (!down) return;
    if (code === 'KeyM') AudioSys.toggleMute();
    if (code === 'KeyC') this.cpuP2 = !this.cpuP2;
    if (code === 'Enter' && this.state === 'title') { AudioSys.unlock(); this.startMatch(); }
    if (code === 'KeyR' && (this.state === 'matchEnd' || this.state === 'roundEnd')) this.rematch();
    // Any P2 key means a human took over P2.
    if (['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown', 'Comma', 'Period', 'Slash'].includes(code)) {
      this.cpuP2 = false;
    }
  }

  startMatch() {
    this.p1.roundsWon = 0;
    this.p2.roundsWon = 0;
    this.round = 1;
    this.startRound();
  }

  startRound() {
    this.p1.reset(420, 1);
    this.p2.reset(860, -1);
    this.projectiles = [];
    this.timer = ROUND_SECONDS;
    this.state = 'intro';
    this.introFrame = 0;
    this.banner = null;
    AudioSys.round();
  }

  rematch() {
    this.winner = null;
    this.loser = null;
    this.startMatch();
  }

  endRound(winner, loser) {
    winner.roundsWon++;
    winner.setState(STATE.WIN);
    this.winner = winner;
    this.loser = loser;
    this.banner = { text: 'K.O.!', sub: `${winner.name} takes round ${this.round}`, frames: TIMING.roundEndFrames };
    this.state = 'roundEnd';
    this.roundEndFrame = 0;
    this.slowmo = TIMING.koSlowmoFrames;
    AudioSys.ko();
  }

  endMatch() {
    this.state = 'matchEnd';
    this.banner = null;
  }

  onHit(ev) {
    this.particles.burst(ev.x, ev.y, ev.heavy, ev.kind === 'block');
    this.hitstop = ev.hitstop;
    this.shake = ev.heavy ? 7 : 4;
    if (ev.kind === 'block') AudioSys.block();
    else AudioSys.hit(ev.heavy);
    if (ev.attacker) ev.attacker.gainMeter(ev.heavy ? 10 : 6);
  }

  update() {
    this.frame++;
    if (this.state === 'title') {
      // Idle animation on the title screen.
      this.p1.update({ isHeld: () => false, moveDir: () => 0, takeBuffered: () => null, dashDir: 0 }, this.p2);
      this.p2.update({ isHeld: () => false, moveDir: () => 0, takeBuffered: () => null, dashDir: 0 }, this.p1);
      return;
    }
    if (this.state === 'intro') {
      this.introFrame++;
      if (this.introFrame >= TIMING.introFrames) {
        this.state = 'fight';
        this.banner = null;
      }
      return;
    }
    if (this.state === 'roundEnd') {
      this.roundEndFrame++;
      this.particles.update();
      if (this.slowmo > 0) this.slowmo--;
      if (this.roundEndFrame >= TIMING.roundEndFrames) {
        if (this.winner.roundsWon >= ROUNDS_TO_WIN) this.endMatch();
        else { this.round++; this.startRound(); }
      }
      return;
    }
    if (this.state === 'matchEnd') {
      this.particles.update();
      return;
    }
    if (this.state !== 'fight') return;

    // Hitstop freezes the world for a few frames on every landed hit.
    if (this.hitstop > 0) {
      this.hitstop--;
      return;
    }
    // KO slow motion: the world crawls while the loser falls.
    if (this.slowmo > 0) {
      this.slowmo--;
      if (this.frame % 3 !== 0) return;
    }

    // Timer.
    this.timer -= 1 / 60;
    if (this.timer <= 0) {
      this.timer = 0;
      const w = this.p1.hp === this.p2.hp ? (this.p1.x < this.p2.x ? this.p1 : this.p2)
        : (this.p1.hp > this.p2.hp ? this.p1 : this.p2);
      const l = w === this.p1 ? this.p2 : this.p1;
      this.endRound(w, l);
      return;
    }

    const input1 = this.inputs.p1;
    const input2 = this.cpuP2 ? this.brain : this.inputs.p2;
    if (this.cpuP2) this.brain.think();

    this.p1.update(input1, this.p2);
    this.p2.update(input2, this.p1);
    input1.endFrame();
    this.inputs.p2.endFrame();

    // Fighters cannot pass through each other on the ground.
    if (this.p1.onGround && this.p2.onGround) {
      const minGap = (this.p1.w + this.p2.w) / 2 - 6;
      const overlap = minGap - Math.abs(this.p1.x - this.p2.x);
      if (overlap > 0) {
        const push = overlap / 2;
        if (this.p1.x < this.p2.x) { this.p1.x -= push; this.p2.x += push; }
        else { this.p1.x += push; this.p2.x -= push; }
      }
    }

    // Melee + specials.
    resolveMelee(this.p1, this.p2, (ev) => this.onHit(ev));
    resolveMelee(this.p2, this.p1, (ev) => this.onHit(ev));
    this.projectiles = maybeSpawnSpecial(this.p1, this.projectiles);
    this.projectiles = maybeSpawnSpecial(this.p2, this.projectiles);
    this.projectiles = resolveProjectiles(this.projectiles, [this.p1, this.p2], (ev) => this.onHit(ev));
    this.particles.update();
    if (this.shake > 0) this.shake *= 0.85;
    if (this.shake < 0.4) this.shake = 0;

    // KO check.
    if (!this.p1.alive || !this.p2.alive) {
      const w = this.p1.alive ? this.p1 : this.p2;
      const l = w === this.p1 ? this.p2 : this.p1;
      this.endRound(w, l);
    }
  }

  render() {
    const ctx = this.ctx;
    ctx.save();
    if (this.shake > 0) {
      ctx.translate((Math.random() - 0.5) * this.shake, (Math.random() - 0.5) * this.shake);
    }
    drawStage(ctx, this.frame);
    for (const p of this.projectiles) drawProjectile(ctx, p);
    // Draw the farther fighter first (by y, then x) so the nearer one overlaps.
    const order = this.p1.x < this.p2.x ? [this.p1, this.p2] : [this.p2, this.p1];
    for (const f of order) drawFighter(ctx, f, this.frame);
    this.particles.draw(ctx);
    ctx.restore();

    if (this.state === 'title') {
      drawTitle(ctx, this, this.frame);
      return;
    }
    drawHUD(ctx, this);
    if (this.state === 'intro') {
      const mid = TIMING.introFrames / 2;
      const text = this.introFrame < mid ? `ROUND ${this.round}` : 'FIGHT!';
      const alpha = this.introFrame < mid
        ? Math.min(1, this.introFrame / 12)
        : Math.min(1, (this.introFrame - mid) / 8);
      drawBanner(ctx, text, this.introFrame < mid ? '' : 'Best of 3 — first to 2 rounds', alpha);
    }
    if (this.banner && this.state === 'roundEnd') {
      drawBanner(ctx, this.banner.text, this.banner.sub, Math.min(1, this.roundEndFrame / 10));
    }
    if (this.state === 'matchEnd' && this.winner) drawWinner(ctx, this);
    // Small footer: CPU indicator + mute state.
    ctx.textAlign = 'left';
    ctx.font = '15px "Times New Roman", serif';
    ctx.fillStyle = 'rgba(255,255,255,0.65)';
    ctx.fillText(this.cpuP2 ? 'P2: CPU (press any P2 key to take over) · C toggles CPU' : 'P2: human · C toggles CPU', 14, VIEW_H - 14);
    ctx.textAlign = 'right';
    ctx.fillText(AudioSys.muted ? 'Muted (M)' : 'Sound on (M)', VIEW_W - 14, VIEW_H - 14);
  }

  loop(now) {
    requestAnimationFrame((t) => this.loop(t));
    const dt = Math.min(100, now - this.last);
    this.last = now;
    if (this.frozen) {
      this.render();
      return;
    }
    this.acc += dt;
    const step = 1000 / 60;
    let guard = 0;
    while (this.acc >= step && guard < 4) {
      this.update();
      this.acc -= step;
      guard++;
    }
    this.render();
  }

  start() {
    if (this.frozen) {
      // One frozen render for the screenshot; keep painting so the
      // headless capture always finds a finished frame.
      const paint = () => { this.render(); requestAnimationFrame(paint); };
      paint();
      return;
    }
    requestAnimationFrame((t) => this.loop(t));
  }
}

function boot() {
  const canvas = document.getElementById('game');
  if (!canvas) return;
  canvas.width = VIEW_W;
  canvas.height = VIEW_H;
  const game = new Game(canvas);
  game.start();
  window.__emberClash = game;
}

if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
else boot();
