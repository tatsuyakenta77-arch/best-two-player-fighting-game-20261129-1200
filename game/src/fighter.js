// Ember Clash — one fighter: its body, its state machine, its moves.
// One file, one job: a fighter knows how to move, attack, block and hurt.
// The match (world.js) decides when two fighters meet; this file decides
// what one fighter does with a single tick of intent.

import { ARENA, FIGHTERS, FLOOR_Y, GRAVITY, MOVES, WALK_SPEED } from './config.js';

const DASH_TAP_FRAMES = 14;

export class Fighter {
  constructor(id, x, facing) {
    const def = FIGHTERS[id];
    this.def = def;
    this.id = id;
    this.x = x;
    this.y = FLOOR_Y;
    this.vx = 0;
    this.vy = 0;
    this.facing = facing;
    this.grounded = true;
    this.state = 'idle';
    this.stateTimer = 0;
    this.attack = null;
    this.attackHasHit = false;
    this.health = 100;
    this.meter = 0;
    this.wins = 0;
    this.lastTap = { dir: 0, frame: -999 };
    this.prevToward = 0;
    this.frame = 0;
    this.flash = 0;
    this.walkCycle = 0;
  }

  get width() { return this.def.width; }
  get height() { return this.def.height; }

  reset(x, facing) {
    this.x = x;
    this.y = FLOOR_Y;
    this.vx = 0;
    this.vy = 0;
    this.facing = facing;
    this.grounded = true;
    this.state = 'idle';
    this.stateTimer = 0;
    this.attack = null;
    this.attackHasHit = false;
    this.health = 100;
    this.meter = 0;
    this.flash = 0;
  }

  get busy() {
    return this.state === 'attack' || this.state === 'hit' || this.state === 'ko' || this.state === 'win';
  }

  get blocking() {
    return this.state === 'block';
  }

  startAttack(name) {
    const move = MOVES[name];
    const cost = move.cost || 0;
    if (cost > 0) {
      if (this.meter < cost) return false;
      this.meter -= cost;
    }
    this.attack = name;
    this.attackHasHit = false;
    this.state = 'attack';
    this.stateTimer = 0;
    this.vx = 0;
    return true;
  }

  attackPhase() {
    if (this.state !== 'attack' || !this.attack) return null;
    const move = MOVES[this.attack];
    const t = this.stateTimer;
    if (t < move.startup) return 'startup';
    if (t < move.startup + move.active) return 'active';
    if (t < move.startup + move.active + move.recovery) return 'recovery';
    return 'done';
  }

  // The striking limb's box, only while the move is in its active frames.
  attackBox() {
    if (this.attackPhase() !== 'active') return null;
    const move = MOVES[this.attack];
    const reach = move.range * this.def.reach;
    const front = this.facing === 1 ? this.x + this.width / 2 : this.x - this.width / 2 - reach;
    const top = this.attack === 'special' ? this.y - this.height - 6 : this.y - this.height * 0.72;
    return { x: front, y: top, w: reach, h: this.attack === 'special' ? 46 : 34 };
  }

  // The body's box, for being hit.
  bodyBox() {
    const h = this.state === 'crouch' ? this.height * 0.66 : this.height;
    return { x: this.x - this.width / 2, y: this.y - h, w: this.width, h };
  }

  // `damage` is already scaled by the attacker's strength (world.js computes it).
  takeHit(moveName, blocked, damage) {
    const move = MOVES[moveName];
    if (blocked) {
      this.health = Math.max(0, this.health - move.chip);
      this.state = 'hit';
      this.stateTimer = 0;
      this.hitstunLeft = move.blockstun;
      this.meter = Math.min(100, this.meter + move.meter * 0.5);
      this.flash = 3;
      return { damage: move.chip, blocked: true };
    }
    this.health = Math.max(0, this.health - damage);
    this.state = 'hit';
    this.stateTimer = 0;
    this.hitstunLeft = move.hitstun;
    this.meter = Math.min(100, this.meter + move.meter * 0.6);
    this.flash = 5;
    return { damage, blocked: false };
  }

  knockOut() {
    this.state = 'ko';
    this.stateTimer = 0;
    this.vx = -this.facing * 4;
    this.vy = -6;
    this.grounded = false;
  }

  celebrate() {
    this.state = 'win';
    this.stateTimer = 0;
    this.vx = 0;
  }

  update(intent, foe) {
    this.frame += 1;
    if (this.flash > 0) this.flash -= 1;
    this.stateTimer += 1;

    // Face the foe whenever free to turn.
    if (!this.busy && this.grounded) this.facing = foe.x >= this.x ? 1 : -1;

    if (this.state === 'ko') {
      this.applyPhysics();
      return;
    }
    if (this.state === 'win') {
      this.applyPhysics();
      return;
    }
    if (this.state === 'hit') {
      if (this.stateTimer >= (this.hitstunLeft || 10)) {
        this.state = 'idle';
        this.stateTimer = 0;
      }
      this.applyPhysics();
      return;
    }
    if (this.state === 'attack') {
      if (this.attackPhase() === 'done') {
        this.attack = null;
        this.state = 'idle';
        this.stateTimer = 0;
      }
      this.applyPhysics();
      return;
    }

    // Free states: idle, walk, jump, crouch, block, dash.
    const toward = intent.right ? 1 : intent.left ? -1 : 0;
    const speed = this.def.walk * this.def.speed;

    // Double-tap a direction to dash: a fresh press within 14 frames of the
    // previous tap in the same direction, while grounded.
    if (toward !== 0 && toward !== this.prevToward && this.grounded) {
      if (this.lastTap.dir === toward && this.frame - this.lastTap.frame <= DASH_TAP_FRAMES) {
        this.state = 'dash';
        this.stateTimer = 0;
        this.vx = toward * 7.4;
        this.lastTap = { dir: 0, frame: -999 };
      } else {
        this.lastTap = { dir: toward, frame: this.frame };
      }
    }
    this.prevToward = toward;

    if (this.state === 'dash') {
      if (this.stateTimer >= 12) {
        this.state = 'idle';
        this.stateTimer = 0;
        this.vx = 0;
      }
      this.applyPhysics();
      return;
    }

    if (intent.down && this.grounded) {
      this.state = 'crouch';
      this.vx = 0;
    } else if (intent.block && this.grounded) {
      this.state = 'block';
      this.vx = 0;
    } else if (intent.jump && this.grounded) {
      this.vy = -this.def.jump;
      this.grounded = false;
      this.state = 'jump';
      this.stateTimer = 0;
      this.vx = toward * speed;
    } else if (toward !== 0 && this.grounded) {
      this.state = 'walk';
      this.vx = toward * speed;
      this.walkCycle += 1;
    } else if (this.grounded) {
      this.state = 'idle';
      this.vx = 0;
    }

    // Attacks: only from the ground, or a jab in the air.
    if (intent.special && this.grounded) this.startAttack('special');
    else if (intent.heavy && this.grounded) this.startAttack('heavy');
    else if (intent.kick && this.grounded) this.startAttack('kick');
    else if (intent.jab) this.startAttack('jab');

    this.applyPhysics();
  }

  applyPhysics() {
    if (!this.grounded) this.vy += GRAVITY;
    this.x += this.vx;
    this.y += this.vy;
    if (this.y >= FLOOR_Y) {
      this.y = FLOOR_Y;
      this.vy = 0;
      if (!this.grounded) {
        this.grounded = true;
        if (this.state === 'jump') {
          this.state = 'idle';
          this.stateTimer = 0;
        }
      }
    }
    const half = this.width / 2;
    if (this.x < ARENA.left + half) this.x = ARENA.left + half;
    if (this.x > ARENA.right - half) this.x = ARENA.right - half;
    // Friction on the ground when not walking.
    if (this.grounded && this.state !== 'walk' && this.state !== 'dash') this.vx *= 0.6;
  }
}
