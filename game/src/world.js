// Ember Clash — the match: two fighters, rounds, a timer, hit resolution.
// One file, one job: own the rules. It steps both fighters, resolves every
// attack that lands, keeps the clock and the score, and owns the particles,
// floating damage numbers and banners the renderer draws.

import { MOVES, ROUNDS_TO_WIN, ROUND_TIME, VIEW } from './config.js';
import { Fighter } from './fighter.js';
import { makeRandom } from './random.js';

export const PHASE_INTRO = 'intro';
export const PHASE_FIGHT = 'fight';
export const PHASE_ROUND_END = 'roundEnd';
export const PHASE_MATCH_END = 'matchEnd';

function boxesOverlap(a, b) {
  return a.x < b.x + b.w && a.x + a.w > b.x && a.y < b.y + b.h && a.y + a.h > b.y;
}

export class World {
  constructor(seed, mode) {
    this.seed = seed;
    this.mode = mode || 'cpu'; // 'cpu' (P2 is the AI) or 'versus' (two humans)
    this.random = makeRandom(seed);
    this.fighters = [new Fighter('bram', 300, 1), new Fighter('vexa', 660, -1)];
    this.phase = PHASE_INTRO;
    this.phaseTimer = 0;
    this.round = 1;
    this.timer = ROUND_TIME * 60;
    this.banner = 'ROUND 1';
    this.bannerSub = 'First to two rounds';
    this.hitstop = 0;
    this.shake = 0;
    this.sparks = [];
    this.floaters = [];
    this.embers = [];
    this.winner = null;
    this.ai = { state: 'approach', timer: 0, nextMove: null };
    this.announced = false;
    for (let i = 0; i < 26; i += 1) {
      this.embers.push({
        x: this.random() * VIEW.width,
        y: this.random() * VIEW.height,
        vy: 0.2 + this.random() * 0.5,
        sway: this.random() * Math.PI * 2,
        size: 1 + this.random() * 2.4,
        bright: 0.3 + this.random() * 0.7,
      });
    }
  }

  resetRound() {
    this.fighters[0].reset(300, 1);
    this.fighters[1].reset(660, -1);
    this.phase = PHASE_INTRO;
    this.phaseTimer = 0;
    this.timer = ROUND_TIME * 60;
    this.banner = `ROUND ${this.round}`;
    this.bannerSub = this.round === 1 ? 'First to two rounds' : 'Fight!';
    this.hitstop = 0;
    this.shake = 0;
    this.sparks = [];
    this.floaters = [];
    this.announced = false;
  }

  get timeLeft() {
    return Math.max(0, Math.ceil(this.timer / 60));
  }

  addSparks(x, y, color, count, speed) {
    for (let i = 0; i < count; i += 1) {
      const angle = this.random() * Math.PI * 2;
      const v = speed * (0.4 + this.random() * 0.8);
      this.sparks.push({
        x, y,
        vx: Math.cos(angle) * v,
        vy: Math.sin(angle) * v - 1.5,
        life: 10 + this.random() * 14,
        maxLife: 24,
        size: 2 + this.random() * 3,
        color,
      });
    }
  }

  addFloater(x, y, text, color) {
    this.floaters.push({ x, y, text, color, life: 40 });
  }

  // One 60 Hz tick. `intents` is the pair from Input; `sounds` is a SoundBank.
  step(intents, sounds) {
    this.phaseTimer += 1;
    for (const ember of this.embers) {
      ember.y -= ember.vy;
      ember.sway += 0.03;
      ember.x += Math.sin(ember.sway) * 0.3;
      if (ember.y < -8) {
        ember.y = VIEW.height + 8;
        ember.x = this.random() * VIEW.width;
      }
    }
    for (const spark of this.sparks) {
      spark.x += spark.vx;
      spark.y += spark.vy;
      spark.vy += 0.25;
      spark.life -= 1;
    }
    this.sparks = this.sparks.filter((s) => s.life > 0);
    for (const floater of this.floaters) {
      floater.y -= 0.9;
      floater.life -= 1;
    }
    this.floaters = this.floaters.filter((f) => f.life > 0);
    if (this.shake > 0) this.shake *= 0.82;

    if (this.phase === PHASE_INTRO) {
      if (this.phaseTimer === 1 && sounds) sounds.bell();
      if (this.phaseTimer > 90) {
        this.phase = PHASE_FIGHT;
        this.phaseTimer = 0;
        this.banner = 'FIGHT!';
        this.bannerSub = '';
        if (sounds) sounds.bell();
      }
      return;
    }
    if (this.phase === PHASE_ROUND_END || this.phase === PHASE_MATCH_END) {
      if (this.phaseTimer > 150) {
        if (this.phase === PHASE_MATCH_END) return;
        this.round += 1;
        this.resetRound();
      }
      // Let the loser lie and the winner pose; physics still settle.
      this.fighters[0].update({ left: false, right: false, jump: false, down: false, jab: false, kick: false, heavy: false, special: false, block: false }, this.fighters[1]);
      this.fighters[1].update({ left: false, right: false, jump: false, down: false, jab: false, kick: false, heavy: false, special: false, block: false }, this.fighters[0]);
      return;
    }

    // Hitstop freezes the fighters, not the particles.
    if (this.hitstop > 0) {
      this.hitstop -= 1;
      return;
    }

    this.timer -= 1;
    if (this.timer <= 0) {
      this.endRoundByTime(sounds);
      return;
    }

    const live = intents;
    if (this.mode === 'cpu') live[1] = this.aiIntent();
    this.fighters[0].update(live[0], this.fighters[1]);
    this.fighters[1].update(live[1], this.fighters[0]);
    this.separateBodies();
    this.resolveHits(sounds);
    this.checkKnockout(sounds);
  }

  separateBodies() {
    const [a, b] = this.fighters;
    const overlap = (a.width + b.width) / 2 - Math.abs(a.x - b.x);
    if (overlap > 0 && Math.abs(a.y - b.y) < 100) {
      const push = overlap / 2;
      if (a.x < b.x) {
        a.x -= push;
        b.x += push;
      } else {
        a.x += push;
        b.x -= push;
      }
    }
  }

  resolveHits(sounds) {
    for (let i = 0; i < 2; i += 1) {
      const attacker = this.fighters[i];
      const victim = this.fighters[1 - i];
      if (attacker.state !== 'attack' || attacker.attackHasHit) continue;
      const box = attacker.attackBox();
      if (!box) continue;
      if (victim.state === 'ko') continue;
      if (!boxesOverlap(box, victim.bodyBox())) continue;
      attacker.attackHasHit = true;
      const move = MOVES[attacker.attack];
      const blocked = victim.blocking && victim.facing !== attacker.facing;
      const damage = Math.round(move.damage * attacker.def.damage * 10) / 10;
      const result = victim.takeHit(attacker.attack, blocked, damage);
      attacker.meter = Math.min(100, attacker.meter + move.meter);
      const hitX = attacker.facing === 1 ? box.x + box.w : box.x;
      const hitY = box.y + box.h / 2;
      if (blocked) {
        this.addSparks(hitX, hitY, '#9fd8ff', 8, 3);
        if (sounds) sounds.block();
        this.hitstop = 2;
        victim.vx = attacker.facing * move.push * 0.8;
      } else {
        this.addSparks(hitX, hitY, attacker.def.accent, 16, 5);
        this.addFloater(hitX, hitY - 30, `${result.damage}`, '#ffffff');
        this.hitstop = attacker.attack === 'heavy' || attacker.attack === 'special' ? 6 : 3;
        this.shake = attacker.attack === 'special' ? 9 : 5;
        victim.vx = attacker.facing * move.push;
        if (sounds) {
          if (attacker.attack === 'jab') sounds.jab();
          else if (attacker.attack === 'kick') sounds.kick();
          else if (attacker.attack === 'heavy') sounds.heavy();
          else sounds.special();
        }
      }
    }
  }

  checkKnockout(sounds) {
    for (let i = 0; i < 2; i += 1) {
      const loser = this.fighters[i];
      if (loser.health <= 0 && loser.state !== 'ko') {
        const winner = this.fighters[1 - i];
        loser.knockOut();
        winner.celebrate();
        winner.wins += 1;
        this.banner = 'K.O.!';
        this.bannerSub = `${winner.def.name} takes round ${this.round}`;
        this.shake = 12;
        if (sounds) sounds.ko();
        this.phase = winner.wins >= ROUNDS_TO_WIN ? PHASE_MATCH_END : PHASE_ROUND_END;
        if (this.phase === PHASE_MATCH_END) {
          this.winner = winner;
          this.banner = `${winner.def.name} WINS!`;
          this.bannerSub = `${winner.def.name} ${winner.def.title} — champion of the Old Forge`;
        }
        this.phaseTimer = 0;
        return;
      }
    }
  }

  endRoundByTime(sounds) {
    const [a, b] = this.fighters;
    if (a.health === b.health) {
      this.banner = 'DRAW';
      this.bannerSub = 'Neither fighter yields — the round is fought again';
      this.phase = PHASE_ROUND_END;
      this.phaseTimer = 0;
      if (sounds) sounds.bell();
      return;
    }
    const winner = a.health > b.health ? a : b;
    const loser = a.health > b.health ? b : a;
    loser.state = 'hit';
    loser.stateTimer = 0;
    loser.hitstunLeft = 30;
    winner.celebrate();
    winner.wins += 1;
    this.banner = 'TIME!';
    this.bannerSub = `${winner.def.name} takes round ${this.round} on health`;
    this.phase = winner.wins >= ROUNDS_TO_WIN ? PHASE_MATCH_END : PHASE_ROUND_END;
    if (this.phase === PHASE_MATCH_END) {
      this.winner = winner;
      this.banner = `${winner.def.name} WINS!`;
      this.bannerSub = `${winner.def.name} ${winner.def.title} — champion of the Old Forge`;
    }
    this.phaseTimer = 0;
    if (sounds) sounds.bell();
  }

  // --- the AI: a readable opponent, not a frame-perfect one ---------------
  aiIntent() {
    const ai = this.fighters[1];
    const foe = this.fighters[0];
    const intent = { left: false, right: false, jump: false, down: false, jab: false, kick: false, heavy: false, special: false, block: false };
    if (ai.state === 'hit' || ai.state === 'ko' || ai.state === 'attack' || this.phase !== PHASE_FIGHT) return intent;
    const dist = Math.abs(foe.x - ai.x);
    const towardFoe = foe.x > ai.x;
    this.ai.timer -= 1;
    if (this.ai.timer <= 0) {
      const r = this.random();
      if (ai.health < 30 && r < 0.35) this.ai.state = 'retreat';
      else if (dist < 70 && r < 0.55) this.ai.state = 'strike';
      else if (dist < 150 && r < 0.3) this.ai.state = 'strike';
      else if (foe.state === 'attack' && dist < 140 && r < 0.4) this.ai.state = 'guard';
      else this.ai.state = 'approach';
      this.ai.timer = 18 + Math.floor(this.random() * 30);
      this.ai.nextMove = this.random() < 0.45 ? 'jab' : this.random() < 0.6 ? 'kick' : this.random() < 0.75 ? 'heavy' : 'special';
    }
    if (this.ai.state === 'approach') {
      if (towardFoe) intent.right = true;
      else intent.left = true;
      if (dist < 60 && this.random() < 0.02) intent.jump = true;
    } else if (this.ai.state === 'retreat') {
      if (towardFoe) intent.left = true;
      else intent.right = true;
      if (this.random() < 0.05) intent.jump = true;
    } else if (this.ai.state === 'guard') {
      intent.block = true;
    } else if (this.ai.state === 'strike') {
      if (dist > 95) {
        if (towardFoe) intent.right = true;
        else intent.left = true;
      } else {
        const move = this.ai.nextMove;
        if (move === 'special' && ai.meter < 50) intent.jab = true;
        else intent[move] = true;
      }
    }
    return intent;
  }
}
