// Ember Clash — shared constants: the arena, the fighters and every move.
// One file, one job: nothing here draws, steps or listens; it only names numbers.

export const VIEW = { width: 960, height: 540 };
export const FLOOR_Y = 452;
export const ARENA = { left: 56, right: 904 };
export const GRAVITY = 0.55;
export const WALK_SPEED = 3.1;
export const DASH_SPEED = 7.4;
export const JUMP_SPEED = 11.5;
export const ROUND_TIME = 60;
export const ROUNDS_TO_WIN = 2;
export const MAX_HEALTH = 100;
export const MAX_METER = 100;

// A move: how far it reaches, how fast it comes out, how long it stays out,
// how long the fighter is stuck after it, how much it hurts, and how the
// victim reacts (hitstun in frames, pushback in pixels per frame).
export const MOVES = {
  jab:     { damage: 6,  range: 62,  startup: 4,  active: 3, recovery: 8,  hitstun: 11, blockstun: 6,  push: 2.2, meter: 7,  chip: 1 },
  kick:    { damage: 9,  range: 86,  startup: 7,  active: 4, recovery: 12, hitstun: 14, blockstun: 8,  push: 3.0, meter: 10, chip: 1 },
  heavy:   { damage: 14, range: 112, startup: 12, active: 5, recovery: 19, hitstun: 19, blockstun: 11, push: 4.2, meter: 14, chip: 2 },
  special: { damage: 22, range: 138, startup: 10, active: 6, recovery: 22, hitstun: 26, blockstun: 14, push: 6.0, meter: 0,  chip: 3, cost: 50 },
};

// The two fighters. Same skeleton, different bodies, reach and temperament:
// Bram is a wall with a hammer — slow, long, heavy. Vexa is a spark with two
// daggers — quick, short, relentless. Their differences are the match-up.
export const FIGHTERS = {
  bram: {
    id: 'bram',
    name: 'BRAM',
    title: 'the Ember Smith',
    color: '#ff5a2a',
    dark: '#8f1f08',
    accent: '#ffb347',
    height: 172,
    width: 58,
    walk: 2.9,
    jump: 11.0,
    // Multipliers on the shared move table.
    damage: 1.15,
    reach: 1.12,
    speed: 0.92,
    blurb: 'A forge-master who settles every argument with one swing of his hammer.',
  },
  vexa: {
    id: 'vexa',
    name: 'VEXA',
    title: 'the Gale Duelist',
    color: '#2ad4c4',
    dark: '#0a5f58',
    accent: '#b8ffef',
    height: 156,
    width: 48,
    walk: 3.5,
    jump: 12.2,
    damage: 0.9,
    reach: 0.92,
    speed: 1.1,
    blurb: 'A travelling duelist who answers every challenge before it is finished.',
  },
};

export const STAGE = {
  name: 'The Old Forge',
  skyTop: '#2a1740',
  skyMid: '#5a2438',
  skyLow: '#9a4a26',
  glow: '#ff7a2a',
  floor: '#3d2718',
  floorLine: '#5a3a22',
  wall: '#3a2024',
  wallLine: 'rgba(255, 180, 120, 0.08)',
};
