// EMBER CLASH — Duel of the Twin Flames.
// Every number the game balances on lives here, in one place, so the
// match-up can be tuned without touching the fighting code.
'use strict';

// Canvas and arena.
export const VIEW_W = 1280;
export const VIEW_H = 720;
export const FLOOR_Y = 598; // y of the wooden floor top
export const ARENA_LEFT = 70;
export const ARENA_RIGHT = 1210;
export const GRAVITY = 0.85;
export const ROUND_SECONDS = 60;
export const ROUNDS_TO_WIN = 2;

// Input feel.
export const BUFFER_FRAMES = 9; // how long a pressed attack waits for its opening
export const DASH_TAP_FRAMES = 15; // double-tap window for a dash
export const DASH_SPEED = 13;
export const DASH_FRAMES = 10;
export const WALK_SPEED = 4.6;

// Meter: a full bar is 100. Jab builds 6, heavy 10, taking a hit 5,
// blocking 2, landing a special costs 50.
export const METER_MAX = 100;
export const SPECIAL_COST = 50;

// One fighter's whole identity: size, speed, reach and damage.
// Kira the ember fox-kin: quick, short reach, fast recovery.
// Garok the stone golem: slow, long reach, heavy hits, slow recovery.
export const FIGHTER_DEFS = {
  kira: {
    id: 'kira',
    name: 'KIRA',
    title: 'Ember Fox-Kin',
    width: 64,
    height: 118,
    walk: 5.2,
    jumpVel: -15.5,
    hp: 100,
    color: '#e8632c', // ember orange
    dark: '#8f2f10',
    light: '#ffb347',
    accent: '#ffd23f',
    jab: { reach: 62, damage: 5, startup: 4, active: 3, recover: 7, push: 3, hitstop: 3 },
    heavy: { reach: 88, damage: 11, startup: 10, active: 4, recover: 16, push: 7, hitstop: 6 },
    special: { damage: 9, speed: 9, startup: 12, recover: 20, hitstop: 5 },
  },
  garok: {
    id: 'garok',
    name: 'GAROK',
    title: 'Stone Golem',
    width: 92,
    height: 148,
    walk: 3.4,
    jumpVel: -13.5,
    hp: 100,
    color: '#7d8590', // granite grey
    dark: '#3d434c',
    light: '#aab3bd',
    accent: '#7ee081',
    jab: { reach: 84, damage: 7, startup: 6, active: 3, recover: 10, push: 4, hitstop: 4 },
    heavy: { reach: 118, damage: 15, startup: 14, active: 5, recover: 22, push: 9, hitstop: 8 },
    special: { damage: 12, speed: 6, startup: 16, recover: 26, hitstop: 6 },
  },
};

// How long each state lasts, in frames at 60 fps.
export const TIMING = {
  hitstunLight: 11,
  hitstunHeavy: 17,
  blockstun: 9,
  koSlowmoFrames: 90,
  introFrames: 150, // "ROUND 1" then "FIGHT!"
  roundEndFrames: 150,
};
