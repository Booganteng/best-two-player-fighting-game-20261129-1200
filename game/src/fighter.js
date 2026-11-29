// EMBER CLASH — fighter: one combatant's body, state machine and physics.
// A fighter is always in exactly one state; attacks, blocks and hits move
// it between states, and nothing else may change its pose mid-move.
'use strict';

import { ARENA_LEFT, ARENA_RIGHT, FLOOR_Y, GRAVITY, METER_MAX, SPECIAL_COST, TIMING } from './config.js';

// States a fighter can be in.
export const STATE = {
  IDLE: 'idle', WALK: 'walk', JUMP: 'jump', BLOCK: 'block',
  JAB: 'jab', HEAVY: 'heavy', SPECIAL: 'special',
  HURT: 'hurt', KO: 'ko', WIN: 'win',
};

export class Fighter {
  constructor(def, x, facing) {
    this.def = def;
    this.name = def.name;
    this.x = x;
    this.y = FLOOR_Y; // feet position
    this.vx = 0;
    this.vy = 0;
    this.facing = facing; // 1 faces right, -1 faces left
    this.state = STATE.IDLE;
    this.stateFrame = 0; // frames spent in this state
    this.hp = def.hp;
    this.meter = 0;
    this.roundsWon = 0;
    this.onGround = true;
    this.dashFrames = 0;
    this.dashDir = 0;
    this.attackHasHit = false;
    this.blocking = false;
    this.walkCycle = 0;
    this.specialSpawned = false;
  }

  get w() { return this.def.width; }
  get h() { return this.def.height; }
  get busy() {
    return [STATE.JAB, STATE.HEAVY, STATE.SPECIAL, STATE.HURT, STATE.KO].includes(this.state);
  }
  get airborne() { return !this.onGround; }
  get alive() { return this.hp > 0; }

  setState(s) {
    this.state = s;
    this.stateFrame = 0;
    if (s === STATE.JAB || s === STATE.HEAVY) this.attackHasHit = false;
    if (s === STATE.SPECIAL) this.specialSpawned = false;
  }

  // Front edge (for range checks) and back edge.
  front() { return this.facing === 1 ? this.x + this.w / 2 : this.x - this.w / 2; }
  back() { return this.facing === 1 ? this.x - this.w / 2 : this.x + this.w / 2; }

  // The attack's reach box, only while the attack is in its active frames.
  attackBox() {
    const move = this.state === STATE.JAB ? this.def.jab
      : this.state === STATE.HEAVY ? this.def.heavy : null;
    if (!move) return null;
    const t = this.stateFrame;
    if (t < move.startup || t >= move.startup + move.active) return null;
    const x0 = this.front();
    const x1 = x0 + this.facing * move.reach;
    return { x0: Math.min(x0, x1), x1: Math.max(x0, x1), y0: this.y - this.h * 0.92, y1: this.y - this.h * 0.25, move };
  }

  // Body box, used to test whether an attack or projectile lands.
  bodyBox() {
    const crouch = this.state === STATE.BLOCK ? 0.78 : 1;
    return {
      x0: this.x - this.w / 2, x1: this.x + this.w / 2,
      y0: this.y - this.h * crouch, y1: this.y,
    };
  }

  startAttack(kind) {
    if (kind === 'special') {
      if (this.meter < SPECIAL_COST) return false;
      this.meter -= SPECIAL_COST;
    }
    this.setState(kind === 'jab' ? STATE.JAB : kind === 'heavy' ? STATE.HEAVY : STATE.SPECIAL);
    this.vx = 0;
    return true;
  }

  takeHit(move, blocked) {
    if (blocked) {
      this.hp = Math.max(0, this.hp - Math.max(1, Math.floor(move.damage / 5))); // chip damage
      this.meter = Math.min(METER_MAX, this.meter + 2);
      this.setState(STATE.HURT);
      this.stateFrame = 0;
      this.blockStun = TIMING.blockstun;
      this.vx = this.facing * -2;
    } else {
      this.hp = Math.max(0, this.hp - move.damage);
      this.meter = Math.min(METER_MAX, this.meter + 5);
      this.setState(STATE.HURT);
      this.hurtHeavy = move.damage >= 11;
      this.vx = this.facing * -move.push * 0.6;
    }
    if (this.hp <= 0) this.setState(STATE.KO);
  }

  gainMeter(n) {
    this.meter = Math.min(METER_MAX, this.meter + n);
  }

  // One fixed step. `input` is this fighter's PlayerInput (or an AI brain
  // with the same shape), `foe` the other fighter.
  update(input, foe) {
    this.stateFrame++;
    const f = this.stateFrame;

    // Face the foe whenever free.
    if (!this.busy && this.state !== STATE.KO && this.state !== STATE.WIN) {
      this.facing = foe.x >= this.x ? 1 : -1;
    }

    if (this.state === STATE.KO || this.state === STATE.WIN) {
      this.vx *= 0.8;
    } else if (this.state === STATE.HURT) {
      const stun = this.blockStun !== undefined && this.blockStun > 0
        ? this.blockStun
        : (this.hurtHeavy ? TIMING.hitstunHeavy : TIMING.hitstunLight);
      if (this.blockStun !== undefined && this.blockStun > 0) this.blockStun--;
      if (f >= stun) { this.setState(STATE.IDLE); this.blockStun = 0; }
      this.vx *= 0.85;
    } else if (this.state === STATE.JAB) {
      const m = this.def.jab;
      if (f >= m.startup + m.active + m.recover) this.setState(STATE.IDLE);
    } else if (this.state === STATE.HEAVY) {
      const m = this.def.heavy;
      if (f >= m.startup + m.active + m.recover) this.setState(STATE.IDLE);
    } else if (this.state === STATE.SPECIAL) {
      const m = this.def.special;
      if (f >= m.startup + m.recover) this.setState(STATE.IDLE);
    } else {
      // Free states: walk, jump, block, idle.
      this.blocking = input.isHeld('block') && this.onGround;
      if (this.blocking) {
        this.setState(STATE.BLOCK);
        this.vx = 0;
      } else if (this.state === STATE.BLOCK && !input.isHeld('block')) {
        this.setState(STATE.IDLE);
      }

      // Dash on double-tap.
      if (input.dashDir !== 0 && this.onGround) {
        this.dashDir = input.dashDir;
        this.dashFrames = 10;
      }
      if (this.dashFrames > 0) {
        this.dashFrames--;
        this.vx = this.dashDir * 13;
      } else {
        const dir = input.moveDir();
        // Walk toward/away: no crossing through the foe (handled by main).
        this.vx = dir * this.def.walk;
        if (dir !== 0 && this.onGround) {
          this.setState(STATE.WALK);
          this.walkCycle += 0.25;
        } else if (this.onGround && this.state === STATE.WALK) {
          this.setState(STATE.IDLE);
        }
      }

      if (input.isHeld('jump') && this.onGround && this.state !== STATE.BLOCK) {
        this.vy = this.def.jumpVel;
        this.onGround = false;
        this.setState(STATE.JUMP);
      }

      const attack = input.takeBuffered();
      if (attack && this.onGround) this.startAttack(attack);
    }

    // Gravity and floor.
    if (!this.onGround) {
      this.vy += GRAVITY;
      this.y += this.vy;
      if (this.y >= FLOOR_Y) {
        this.y = FLOOR_Y;
        this.vy = 0;
        this.onGround = true;
        if (this.state === STATE.JUMP) this.setState(STATE.IDLE);
      }
    }
    this.x += this.vx;
    if (this.x - this.w / 2 < ARENA_LEFT) { this.x = ARENA_LEFT + this.w / 2; this.vx = 0; }
    if (this.x + this.w / 2 > ARENA_RIGHT) { this.x = ARENA_RIGHT - this.w / 2; this.vx = 0; }
  }

  reset(x, facing) {
    this.x = x;
    this.y = FLOOR_Y;
    this.vx = 0;
    this.vy = 0;
    this.facing = facing;
    this.hp = this.def.hp;
    this.meter = 0;
    this.onGround = true;
    this.dashFrames = 0;
    this.blockStun = 0;
    this.setState(STATE.IDLE);
  }
}
