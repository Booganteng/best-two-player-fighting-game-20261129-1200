// EMBER CLASH — combat: who hits whom, and what a hit does.
// Hitboxes are simple ranges on the floor line; a hit lands when the
// attack's reach overlaps the foe's body box. Blocking halves nothing —
// it turns a hit into chip damage and a short stun instead.
'use strict';

// One fireball / rock shard travelling across the arena.
export class Projectile {
  constructor(owner, x, y, dir, def) {
    this.owner = owner;
    this.x = x;
    this.y = y;
    this.dir = dir;
    this.speed = def.special.speed;
    this.damage = def.special.damage;
    this.hitstop = def.special.hitstop;
    this.r = owner.def.id === 'kira' ? 16 : 20; // fireball vs rock shard
    this.dead = false;
    this.life = 0;
  }

  update() {
    this.x += this.dir * this.speed;
    this.life++;
    if (this.x < 40 || this.x > 1240 || this.life > 240) this.dead = true;
  }

  box() {
    return { x0: this.x - this.r, x1: this.x + this.r, y0: this.y - this.r, y1: this.y + this.r };
  }
}

function boxesOverlap(a, b) {
  return a.x0 < b.x1 && a.x1 > b.x0 && a.y0 < b.y1 && a.y1 > b.y0;
}

// Resolve one frame of melee between attacker and defender.
// Returns an event object when something lands, else null.
export function resolveMelee(attacker, defender, onHit) {
  const box = attacker.attackBox();
  if (!box || attacker.attackHasHit) return null;
  const body = defender.bodyBox();
  const vertical = box.y0 < body.y1 && box.y1 > body.y0;
  if (!vertical) return null;
  if (box.x0 > body.x1 || box.x1 < body.x0) return null;
  attacker.attackHasHit = true;
  const blocked = defender.blocking && defender.onGround
    && ((defender.facing === 1 && attacker.x > defender.x) || (defender.facing === -1 && attacker.x < defender.x));
  defender.takeHit(box.move, blocked);
  const ev = {
    kind: blocked ? 'block' : 'hit',
    x: defender.x - defender.facing * 20,
    y: defender.y - defender.def.height * 0.6,
    heavy: box.move.damage >= 11,
    hitstop: box.move.hitstop,
    attacker, defender,
  };
  if (onHit) onHit(ev);
  return ev;
}

// Resolve projectiles against the fighter who did not throw them.
export function resolveProjectiles(projectiles, fighters, onHit) {
  for (const p of projectiles) {
    if (p.dead) continue;
    p.update();
    for (const f of fighters) {
      if (f === p.owner || f.state === 'ko') continue;
      const body = f.bodyBox();
      if (boxesOverlap(p.box(), body)) {
        p.dead = true;
        const blocked = f.blocking && f.onGround
          && ((f.facing === 1 && p.x > f.x) || (f.facing === -1 && p.x < f.x));
        f.takeHit({ damage: p.damage, push: 5 }, blocked);
        const ev = {
          kind: blocked ? 'block' : 'hit',
          x: p.x, y: p.y, heavy: p.damage >= 11,
          hitstop: p.hitstop, attacker: p.owner, defender: f,
        };
        if (onHit) onHit(ev);
      }
    }
  }
  return projectiles.filter((p) => !p.dead);
}

// A fighter in its special's startup spawns its projectile once.
export function maybeSpawnSpecial(fighter, projectiles) {
  if (fighter.state !== 'special' || fighter.specialSpawned) return projectiles;
  const m = fighter.def.special;
  if (fighter.stateFrame < m.startup) return projectiles;
  fighter.specialSpawned = true;
  const y = fighter.y - fighter.def.height * 0.62;
  projectiles.push(new Projectile(fighter, fighter.x + fighter.facing * (fighter.w / 2 + 18), y, fighter.facing, fighter.def));
  return projectiles;
}
