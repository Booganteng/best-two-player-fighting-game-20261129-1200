// EMBER CLASH — shots: deterministic states for the screenshots.
// ?shot=start shows the title screen, ?shot=play a mid-fight clash with
// a hit spark frozen in the air, ?shot=end the K.O. moment. These are
// real renders of the game's own code, not composites.
'use strict';

import { STATE } from './fighter.js';

export function applyShot(game, shot) {
  if (shot === 'start') {
    game.state = 'title';
    game.p1.x = 300;
    game.p2.x = 980;
    game.p1.facing = 1;
    game.p2.facing = -1;
    game.p1.setState(STATE.IDLE);
    game.p2.setState(STATE.IDLE);
    game.p1.hp = 100;
    game.p2.hp = 100;
    game.p1.meter = 62;
    game.p2.meter = 40;
    return;
  }
  if (shot === 'play') {
    game.state = 'fight';
    game.round = 1;
    game.timer = 41;
    game.p1.x = 560;
    game.p2.x = 700;
    game.p1.facing = 1;
    game.p2.facing = -1;
    game.p1.hp = 100;
    game.p2.hp = 58;
    game.p1.meter = 74;
    game.p2.meter = 35;
    game.p1.setState(STATE.HEAVY);
    game.p1.stateFrame = 11; // inside the heavy's active frames
    game.p2.setState(STATE.HURT);
    game.p2.stateFrame = 2;
    game.p2.hurtHeavy = true;
    game.frame = 2; // hurt flash is in its OFF phase on this frame
    // A frozen spark where the punch lands (Kira's fist meets Garok's chest).
    // Advance the particles a few steps so the burst has spread out —
    // in the frozen frame they never move on their own.
    game.particles.burst(662, 505, true, false);
    for (let i = 0; i < 5; i++) game.particles.update();
    for (const p of game.particles.list) p.life = 18;
    game.hitstop = 0;
    game.shake = 4;
    return;
  }
  if (shot === 'end') {
    game.state = 'roundEnd';
    game.round = 2;
    game.timer = 12;
    game.p1.x = 600;
    game.p2.x = 760;
    game.p1.facing = 1;
    game.p2.facing = -1;
    game.p1.hp = 34;
    game.p2.hp = 0;
    game.p1.meter = 20;
    game.p2.meter = 0;
    game.p1.roundsWon = 1;
    game.p2.roundsWon = 1;
    game.p1.setState(STATE.WIN);
    game.p2.setState(STATE.KO);
    game.banner = { text: 'K.O.!', sub: 'KIRA takes round 2', frames: 9999 };
    game.roundEndFrame = 10; // banner at full alpha in the frozen frame
    game.frame = 2;
    return;
  }
}
