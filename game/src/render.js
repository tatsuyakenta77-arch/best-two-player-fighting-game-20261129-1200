// Ember Clash — everything the eye sees, drawn on one canvas in code.
// One file, one job: the stage, the two fighters, the HUD, the particles and
// the banners. No images, no fonts loaded, no network — every pixel is code.

import { ARENA, FLOOR_Y, STAGE, VIEW } from './config.js';
import { PHASE_FIGHT, PHASE_INTRO, PHASE_MATCH_END, PHASE_ROUND_END } from './world.js';

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function text(ctx, str, x, y, size, color, align, outline) {
  ctx.font = `900 ${size}px Arial, Helvetica, sans-serif`;
  ctx.textAlign = align || 'center';
  ctx.textBaseline = 'middle';
  if (outline) {
    ctx.lineWidth = Math.max(3, size / 6);
    ctx.strokeStyle = outline;
    ctx.lineJoin = 'round';
    ctx.strokeText(str, x, y);
  }
  ctx.fillStyle = color;
  ctx.fillText(str, x, y);
}

export class Renderer {
  constructor(canvas) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');
  }

  resize() {
    const scale = Math.min(window.innerWidth / VIEW.width, window.innerHeight / VIEW.height);
    this.canvas.width = VIEW.width;
    this.canvas.height = VIEW.height;
    this.canvas.style.width = `${Math.floor(VIEW.width * scale)}px`;
    this.canvas.style.height = `${Math.floor(VIEW.height * scale)}px`;
  }

  draw(world, screen, mode) {
    const ctx = this.ctx;
    ctx.save();
    if (world.shake > 0.5) {
      ctx.translate((Math.random() - 0.5) * world.shake, (Math.random() - 0.5) * world.shake);
    }
    this.drawStage(ctx, world);
    for (const fighter of world.fighters) this.drawFighter(ctx, fighter);
    this.drawParticles(ctx, world);
    this.drawHud(ctx, world, mode);
    if (screen === 'title') this.drawTitle(ctx, world, mode);
    else if (world.phase === PHASE_INTRO) this.drawBanner(ctx, world.banner, world.bannerSub);
    else if (world.phase === PHASE_FIGHT && world.phaseTimer < 45) this.drawBanner(ctx, world.banner, '');
    else if (world.phase === PHASE_ROUND_END || world.phase === PHASE_MATCH_END) this.drawBanner(ctx, world.banner, world.bannerSub);
    if (screen === 'over') this.drawMatchOver(ctx, world, mode);
    ctx.restore();
  }

  // --- the stage ----------------------------------------------------------
  drawStage(ctx, world) {
    const sky = ctx.createLinearGradient(0, 0, 0, FLOOR_Y);
    sky.addColorStop(0, STAGE.skyTop);
    sky.addColorStop(0.55, STAGE.skyMid);
    sky.addColorStop(1, STAGE.skyLow);
    ctx.fillStyle = sky;
    ctx.fillRect(-20, -20, VIEW.width + 40, FLOOR_Y + 20);

    // Distant mountains, lit from behind by the furnace glow.
    ctx.fillStyle = '#241028';
    ctx.beginPath();
    ctx.moveTo(-20, FLOOR_Y);
    ctx.lineTo(120, 300);
    ctx.lineTo(260, 380);
    ctx.lineTo(430, 290);
    ctx.lineTo(620, 385);
    ctx.lineTo(790, 305);
    ctx.lineTo(980, 390);
    ctx.lineTo(980, FLOOR_Y);
    ctx.closePath();
    ctx.fill();

    // The forge: warm brick walls, a glowing furnace mouth, roof beams, chains.
    ctx.fillStyle = STAGE.wall;
    ctx.fillRect(0, 120, VIEW.width, FLOOR_Y - 120);
    // Brick courses.
    ctx.strokeStyle = STAGE.wallLine;
    ctx.lineWidth = 2;
    for (let y = 146; y < FLOOR_Y; y += 26) {
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(VIEW.width, y);
      ctx.stroke();
    }
    for (let y = 146; y < FLOOR_Y; y += 26) {
      const off = ((y / 26) % 2) * 40;
      for (let x = off; x < VIEW.width; x += 80) {
        ctx.beginPath();
        ctx.moveTo(x, y);
        ctx.lineTo(x, y + 26);
        ctx.stroke();
      }
    }
    const glow = ctx.createRadialGradient(480, 330, 10, 480, 330, 300);
    glow.addColorStop(0, 'rgba(255, 122, 42, 0.9)');
    glow.addColorStop(0.5, 'rgba(255, 90, 42, 0.35)');
    glow.addColorStop(1, 'rgba(255, 90, 42, 0)');
    ctx.fillStyle = glow;
    ctx.fillRect(180, 60, 600, 400);
    // Wall torches, one each side.
    for (const x of [90, 870]) {
      const tg = ctx.createRadialGradient(x, 240, 4, x, 240, 90);
      tg.addColorStop(0, 'rgba(255, 190, 80, 0.55)');
      tg.addColorStop(1, 'rgba(255, 190, 80, 0)');
      ctx.fillStyle = tg;
      ctx.fillRect(x - 90, 150, 180, 180);
      ctx.fillStyle = '#4a3428';
      ctx.fillRect(x - 4, 250, 8, 26);
      ctx.fillStyle = '#ffbe50';
      ctx.beginPath();
      ctx.moveTo(x, 222);
      ctx.quadraticCurveTo(x - 10, 240, x, 252);
      ctx.quadraticCurveTo(x + 10, 240, x, 222);
      ctx.fill();
      ctx.fillStyle = '#ffe14d';
      ctx.beginPath();
      ctx.moveTo(x, 232);
      ctx.quadraticCurveTo(x - 5, 244, x, 250);
      ctx.quadraticCurveTo(x + 5, 244, x, 232);
      ctx.fill();
    }
    // Furnace mouth.
    ctx.fillStyle = '#ff8a2a';
    ctx.beginPath();
    ctx.moveTo(420, 400);
    ctx.lineTo(420, 300);
    ctx.quadraticCurveTo(480, 262, 540, 300);
    ctx.lineTo(540, 400);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#ffd23e';
    ctx.beginPath();
    ctx.moveTo(438, 400);
    ctx.lineTo(438, 318);
    ctx.quadraticCurveTo(480, 290, 522, 318);
    ctx.lineTo(522, 400);
    ctx.closePath();
    ctx.fill();
    // Stone arch around the furnace.
    ctx.strokeStyle = '#2e1a14';
    ctx.lineWidth = 14;
    ctx.beginPath();
    ctx.moveTo(408, 402);
    ctx.lineTo(408, 300);
    ctx.quadraticCurveTo(480, 250, 552, 300);
    ctx.lineTo(552, 402);
    ctx.stroke();
    // Roof beams.
    ctx.fillStyle = '#2a1812';
    ctx.fillRect(0, 96, VIEW.width, 26);
    ctx.fillRect(0, 200, VIEW.width, 10);
    // Hanging chains.
    ctx.strokeStyle = '#5a4030';
    ctx.lineWidth = 5;
    for (const x of [150, 810]) {
      ctx.beginPath();
      ctx.moveTo(x, 122);
      ctx.lineTo(x, 210);
      ctx.stroke();
      ctx.fillStyle = '#6a4a34';
      ctx.beginPath();
      ctx.arc(x, 222, 12, 0, Math.PI * 2);
      ctx.fill();
    }
    // Anvil, left of the furnace.
    ctx.fillStyle = '#3a3340';
    ctx.beginPath();
    ctx.moveTo(150, 400);
    ctx.lineTo(210, 400);
    ctx.lineTo(196, 414);
    ctx.lineTo(164, 414);
    ctx.closePath();
    ctx.fill();
    ctx.fillRect(168, 414, 24, 38);
    // Quench barrel, right side.
    ctx.fillStyle = '#4a2c20';
    ctx.fillRect(742, 392, 44, 60);
    ctx.fillStyle = '#2ad4c4';
    ctx.fillRect(746, 396, 36, 8);

    // Wooden floor with plank seams and a worn fighting strip.
    ctx.fillStyle = STAGE.floor;
    ctx.fillRect(-20, FLOOR_Y, VIEW.width + 40, VIEW.height - FLOOR_Y + 20);
    ctx.strokeStyle = STAGE.floorLine;
    ctx.lineWidth = 2;
    for (let y = FLOOR_Y + 18; y < VIEW.height; y += 22) {
      ctx.beginPath();
      ctx.moveTo(-20, y);
      ctx.lineTo(VIEW.width + 20, y);
      ctx.stroke();
    }
    ctx.fillStyle = 'rgba(255, 122, 42, 0.10)';
    ctx.fillRect(ARENA.left, FLOOR_Y, ARENA.right - ARENA.left, 4);
    // Furnace light spilling on the floor.
    const spill = ctx.createRadialGradient(480, FLOOR_Y, 10, 480, FLOOR_Y, 340);
    spill.addColorStop(0, 'rgba(255, 140, 50, 0.42)');
    spill.addColorStop(1, 'rgba(255, 140, 50, 0)');
    ctx.fillStyle = spill;
    ctx.fillRect(120, FLOOR_Y, 720, VIEW.height - FLOOR_Y);

    // Drifting embers.
    for (const ember of world.embers) {
      ctx.globalAlpha = ember.bright * 0.8;
      ctx.fillStyle = '#ffb347';
      ctx.beginPath();
      ctx.arc(ember.x, ember.y, ember.size, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;
  }

  // --- the fighters -------------------------------------------------------
  drawFighter(ctx, f) {
    const def = f.def;
    ctx.save();
    ctx.translate(f.x, f.y);
    ctx.scale(f.facing, 1);
    // Shadow.
    ctx.fillStyle = 'rgba(0, 0, 0, 0.4)';
    ctx.beginPath();
    ctx.ellipse(0, 4, f.width * 0.75, 7, 0, 0, Math.PI * 2);
    ctx.fill();
    if (f.state === 'ko') {
      this.drawDown(ctx, f);
      ctx.restore();
      return;
    }
    const flash = f.flash > 0;
    const bob = f.state === 'idle' ? Math.sin(f.frame * 0.06) * 2 : 0;
    const lean = f.state === 'hit' ? -0.22 : f.state === 'walk' ? 0.08 : f.state === 'dash' ? 0.18 : 0;
    ctx.rotate(lean);
    ctx.translate(0, -bob);
    if (f.state === 'crouch') ctx.scale(1.12, 0.72);
    if (flash) {
      ctx.filter = 'brightness(2.2) saturate(0.4)';
    }
    if (f.id === 'bram') this.drawBram(ctx, f);
    else this.drawVexa(ctx, f);
    ctx.filter = 'none';
    ctx.restore();
  }

  // Bram: a broad smith in a leather apron, horned helm, war-hammer.
  drawBram(ctx, f) {
    const c = f.def;
    const h = c.height;
    const attack = f.attackPhase();
    // Legs.
    ctx.strokeStyle = '#3a2418';
    ctx.lineWidth = 11;
    ctx.lineCap = 'round';
    const step = f.state === 'walk' ? Math.sin(f.walkCycle * 0.35) * 12 : 0;
    ctx.beginPath();
    ctx.moveTo(-6, -h * 0.45);
    ctx.lineTo(-10 + step, 0);
    ctx.moveTo(6, -h * 0.45);
    ctx.lineTo(12 - step, 0);
    ctx.stroke();
    // Apron torso.
    ctx.fillStyle = '#5a2d16';
    ctx.beginPath();
    ctx.moveTo(-24, -h * 0.92);
    ctx.lineTo(24, -h * 0.92);
    ctx.lineTo(20, -h * 0.42);
    ctx.lineTo(-20, -h * 0.42);
    ctx.closePath();
    ctx.fill();
    // Belt + buckle.
    ctx.fillStyle = '#2a160c';
    ctx.fillRect(-22, -h * 0.52, 44, 8);
    ctx.fillStyle = c.accent;
    ctx.fillRect(-4, -h * 0.52, 8, 8);
    // Chest plate.
    ctx.fillStyle = '#7a4a28';
    roundRect(ctx, -24, -h * 0.95, 48, 26, 8);
    ctx.fill();
    // Head + horned helm.
    ctx.fillStyle = '#e8b88a';
    ctx.beginPath();
    ctx.arc(4, -h * 1.02, 15, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#8f8f9a';
    ctx.beginPath();
    ctx.arc(4, -h * 1.05, 16, Math.PI, 0);
    ctx.fill();
    ctx.fillRect(-12, -h * 1.05, 32, 6);
    ctx.strokeStyle = '#d8cdb4';
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.moveTo(-10, -h * 1.06);
    ctx.quadraticCurveTo(-26, -h * 1.18, -24, -h * 0.98);
    ctx.stroke();
    // Beard.
    ctx.fillStyle = '#c96f2a';
    ctx.beginPath();
    ctx.moveTo(-6, -h * 0.97);
    ctx.lineTo(18, -h * 0.97);
    ctx.lineTo(6, -h * 0.82);
    ctx.closePath();
    ctx.fill();
    // Arms + hammer, posed by state.
    this.drawBramArms(ctx, f, attack);
  }

  drawBramArms(ctx, f, attack) {
    const c = f.def;
    const h = c.height;
    ctx.strokeStyle = '#e8b88a';
    ctx.lineWidth = 10;
    ctx.lineCap = 'round';
    if (f.state === 'block') {
      // Hammer held upright as a guard.
      ctx.beginPath();
      ctx.moveTo(14, -h * 0.7);
      ctx.lineTo(34, -h * 0.75);
      ctx.stroke();
      this.drawHammer(ctx, 40, -h * 0.95, 0.5);
      return;
    }
    if (attack === 'active' && (f.attack === 'heavy' || f.attack === 'special')) {
      // Overhead smash: hammer high above the foe, body extended — the head
      // stays clear of the victim's body so the swing reads at a glance.
      ctx.beginPath();
      ctx.moveTo(10, -h * 0.72);
      ctx.lineTo(44, -h * 1.0);
      ctx.stroke();
      this.drawHammer(ctx, 52, -h * 1.12, 0.5);
      if (f.attack === 'special') {
        ctx.fillStyle = 'rgba(255, 122, 42, 0.75)';
        ctx.beginPath();
        ctx.arc(66, -h * 0.9, 26, 0, Math.PI * 2);
        ctx.fill();
      }
      return;
    }
    if (attack === 'active' && f.attack === 'kick') {
      ctx.beginPath();
      ctx.moveTo(10, -h * 0.7);
      ctx.lineTo(30, -h * 0.72);
      ctx.stroke();
      ctx.strokeStyle = '#3a2418';
      ctx.lineWidth = 12;
      ctx.beginPath();
      ctx.moveTo(8, -h * 0.42);
      ctx.lineTo(58, -h * 0.5);
      ctx.stroke();
      return;
    }
    if (attack === 'active' && f.attack === 'jab') {
      ctx.beginPath();
      ctx.moveTo(12, -h * 0.72);
      ctx.lineTo(46, -h * 0.74);
      ctx.stroke();
      return;
    }
    if (attack === 'startup') {
      // Wind-up: hammer pulled back.
      ctx.beginPath();
      ctx.moveTo(10, -h * 0.72);
      ctx.lineTo(-8, -h * 0.9);
      ctx.stroke();
      this.drawHammer(ctx, -14, -h * 1.0, -0.8);
      return;
    }
    if (f.state === 'win') {
      // Hammer raised high.
      ctx.beginPath();
      ctx.moveTo(12, -h * 0.72);
      ctx.lineTo(22, -h * 1.12);
      ctx.stroke();
      this.drawHammer(ctx, 26, -h * 1.28, 0.2);
      return;
    }
    // Rest: hammer head down by the side.
    ctx.beginPath();
    ctx.moveTo(14, -h * 0.7);
    ctx.lineTo(26, -h * 0.42);
    ctx.stroke();
    this.drawHammer(ctx, 30, -h * 0.34, 0.9);
  }

  drawHammer(ctx, x, y, angle) {
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(angle);
    ctx.strokeStyle = '#6a4a2a';
    ctx.lineWidth = 6;
    ctx.beginPath();
    ctx.moveTo(0, -16);
    ctx.lineTo(0, 16);
    ctx.stroke();
    ctx.fillStyle = '#9aa0ad';
    roundRect(ctx, -16, -26, 32, 16, 4);
    ctx.fill();
    ctx.fillStyle = '#c8ccd6';
    ctx.fillRect(-16, -26, 32, 5);
    ctx.restore();
  }

  // Vexa: a lean duelist, headband and scarf trailing, twin daggers.
  drawVexa(ctx, f) {
    const c = f.def;
    const h = c.height;
    const attack = f.attackPhase();
    // Legs — long, in a duelist's stance.
    ctx.strokeStyle = '#123b36';
    ctx.lineWidth = 9;
    ctx.lineCap = 'round';
    const step = f.state === 'walk' ? Math.sin(f.walkCycle * 0.4) * 14 : 0;
    ctx.beginPath();
    ctx.moveTo(-4, -h * 0.42);
    ctx.lineTo(-12 + step, 0);
    ctx.moveTo(5, -h * 0.42);
    ctx.lineTo(14 - step, 0);
    ctx.stroke();
    // Slim torso, teal wrap.
    ctx.fillStyle = c.color;
    ctx.beginPath();
    ctx.moveTo(-15, -h * 0.88);
    ctx.lineTo(17, -h * 0.88);
    ctx.lineTo(13, -h * 0.4);
    ctx.lineTo(-13, -h * 0.4);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#0f2a26';
    ctx.fillRect(-15, -h * 0.55, 30, 6);
    // Scarf trailing behind.
    ctx.strokeStyle = c.accent;
    ctx.lineWidth = 7;
    ctx.beginPath();
    ctx.moveTo(-8, -h * 0.9);
    ctx.quadraticCurveTo(-34, -h * 0.82 + Math.sin(f.frame * 0.1) * 4, -44, -h * 0.7);
    ctx.stroke();
    // Head + headband.
    ctx.fillStyle = '#f0c8a0';
    ctx.beginPath();
    ctx.arc(4, -h * 0.97, 13, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = c.dark;
    ctx.beginPath();
    ctx.arc(4, -h * 1.0, 14, Math.PI * 1.05, Math.PI * 1.95);
    ctx.fill();
    ctx.fillStyle = c.accent;
    ctx.fillRect(-10, -h * 1.02, 28, 4);
    // Arms + daggers, posed by state.
    this.drawVexaArms(ctx, f, attack);
  }

  drawVexaArms(ctx, f, attack) {
    const c = f.def;
    const h = c.height;
    ctx.strokeStyle = '#f0c8a0';
    ctx.lineWidth = 8;
    ctx.lineCap = 'round';
    if (f.state === 'block') {
      // Crossed daggers as a guard.
      this.drawDagger(ctx, 30, -h * 0.8, 0.7);
      this.drawDagger(ctx, 34, -h * 0.62, -0.7);
      return;
    }
    if (attack === 'active' && f.attack === 'special') {
      // Twin-dagger whirl: blades out both ways, teal arc.
      ctx.strokeStyle = 'rgba(42, 212, 196, 0.8)';
      ctx.lineWidth = 5;
      ctx.beginPath();
      ctx.arc(20, -h * 0.62, 40, -1.2, 1.2);
      ctx.stroke();
      this.drawDagger(ctx, 56, -h * 0.66, 1.4);
      this.drawDagger(ctx, -6, -h * 0.5, -1.2);
      return;
    }
    if (attack === 'active' && (f.attack === 'jab' || f.attack === 'heavy')) {
      const reach = f.attack === 'heavy' ? 58 : 46;
      ctx.beginPath();
      ctx.moveTo(10, -h * 0.68);
      ctx.lineTo(reach, -h * 0.7);
      ctx.stroke();
      this.drawDagger(ctx, reach + 6, -h * 0.7, 1.5);
      return;
    }
    if (attack === 'active' && f.attack === 'kick') {
      ctx.beginPath();
      ctx.moveTo(8, -h * 0.66);
      ctx.lineTo(28, -h * 0.68);
      ctx.stroke();
      ctx.strokeStyle = '#123b36';
      ctx.lineWidth = 10;
      ctx.beginPath();
      ctx.moveTo(6, -h * 0.4);
      ctx.lineTo(56, -h * 0.48);
      ctx.stroke();
      return;
    }
    if (attack === 'startup') {
      ctx.beginPath();
      ctx.moveTo(10, -h * 0.68);
      ctx.lineTo(-4, -h * 0.82);
      ctx.stroke();
      this.drawDagger(ctx, -8, -h * 0.86, -0.6);
      return;
    }
    if (f.state === 'win') {
      ctx.beginPath();
      ctx.moveTo(10, -h * 0.68);
      ctx.lineTo(20, -h * 1.08);
      ctx.stroke();
      this.drawDagger(ctx, 22, -h * 1.16, 0.1);
      return;
    }
    // Rest: daggers low, ready.
    ctx.beginPath();
    ctx.moveTo(10, -h * 0.66);
    ctx.lineTo(24, -h * 0.5);
    ctx.stroke();
    this.drawDagger(ctx, 28, -h * 0.46, 1.1);
  }

  drawDagger(ctx, x, y, angle) {
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(angle);
    ctx.fillStyle = '#dfe6ee';
    ctx.beginPath();
    ctx.moveTo(0, -18);
    ctx.lineTo(5, -4);
    ctx.lineTo(-5, -4);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#5a3a1e';
    ctx.fillRect(-2.5, -4, 5, 9);
    ctx.restore();
  }

  // A knocked-out fighter lies flat on the floor.
  drawDown(ctx, f) {
    const c = f.def;
    ctx.fillStyle = c.dark;
    roundRect(ctx, -f.height * 0.55, -16, f.height * 1.1, 26, 10);
    ctx.fill();
    ctx.fillStyle = '#e8b88a';
    ctx.beginPath();
    ctx.arc(-f.height * 0.6, -8, 12, 0, Math.PI * 2);
    ctx.fill();
    // Dizzy stars.
    ctx.fillStyle = '#ffd23e';
    for (let i = 0; i < 3; i += 1) {
      const a = f.frame * 0.08 + (i * Math.PI * 2) / 3;
      ctx.beginPath();
      ctx.arc(-f.height * 0.6 + Math.cos(a) * 22, -26 + Math.sin(a) * 6, 3, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  // --- particles ----------------------------------------------------------
  drawParticles(ctx, world) {
    for (const spark of world.sparks) {
      ctx.globalAlpha = Math.max(0, spark.life / spark.maxLife);
      ctx.fillStyle = spark.color;
      ctx.beginPath();
      ctx.arc(spark.x, spark.y, spark.size, 0, Math.PI * 2);
      ctx.fill();
      // Cross flare.
      ctx.strokeStyle = spark.color;
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(spark.x - spark.size * 2, spark.y);
      ctx.lineTo(spark.x + spark.size * 2, spark.y);
      ctx.moveTo(spark.x, spark.y - spark.size * 2);
      ctx.lineTo(spark.x, spark.y + spark.size * 2);
      ctx.stroke();
    }
    ctx.globalAlpha = 1;
    for (const floater of world.floaters) {
      ctx.globalAlpha = Math.min(1, floater.life / 20);
      text(ctx, floater.text, floater.x, floater.y, 26, floater.color, 'center', '#111');
    }
    ctx.globalAlpha = 1;
  }

  // --- HUD ----------------------------------------------------------------
  drawHud(ctx, world, mode) {
    const [a, b] = world.fighters;
    this.drawHealthBar(ctx, 36, 26, a, false);
    this.drawHealthBar(ctx, VIEW.width - 36, 26, b, true);
    // Timer.
    ctx.fillStyle = '#120a12';
    ctx.beginPath();
    ctx.arc(VIEW.width / 2, 52, 30, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#ffb347';
    ctx.lineWidth = 3;
    ctx.stroke();
    text(ctx, `${world.timeLeft}`, VIEW.width / 2, 54, 30, '#fff', 'center');
    // Round pips.
    for (let i = 0; i < 2; i += 1) {
      ctx.fillStyle = i < a.wins ? '#ffd23e' : 'rgba(255,255,255,0.25)';
      ctx.beginPath();
      ctx.arc(56 + i * 26, 84, 8, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = i < b.wins ? '#ffd23e' : 'rgba(255,255,255,0.25)';
      ctx.beginPath();
      ctx.arc(VIEW.width - 56 - i * 26, 84, 8, 0, Math.PI * 2);
      ctx.fill();
    }
    text(ctx, `ROUND ${world.round}`, VIEW.width / 2, 96, 15, 'rgba(255,255,255,0.75)', 'center');
    text(ctx, mode === 'cpu' ? 'VS CPU — P1 fights, P2 is the machine' : 'LOCAL 2P — both players on one keyboard', VIEW.width / 2, VIEW.height - 16, 13, 'rgba(255,255,255,0.55)', 'center');
  }

  drawHealthBar(ctx, x, y, fighter, right) {
    const w = 380;
    const h = 22;
    const left = right ? x - w : x;
    // Name plate.
    text(ctx, `${fighter.def.name} — ${fighter.def.title}`, right ? x : x, y - 12, 14, '#fff', right ? 'right' : 'left', '#111');
    ctx.fillStyle = 'rgba(0,0,0,0.55)';
    roundRect(ctx, left, y, w, h, 6);
    ctx.fill();
    const frac = Math.max(0, fighter.health / 100);
    const fillW = w * frac;
    const grad = ctx.createLinearGradient(left, y, left + w, y);
    if (frac > 0.5) {
      grad.addColorStop(0, '#ffe14d');
      grad.addColorStop(1, '#ff7a2a');
    } else if (frac > 0.25) {
      grad.addColorStop(0, '#ffb347');
      grad.addColorStop(1, '#ff5a2a');
    } else {
      grad.addColorStop(0, '#ff5a2a');
      grad.addColorStop(1, '#c81e1e');
    }
    ctx.fillStyle = grad;
    if (right) roundRect(ctx, left + w - fillW, y, fillW, h, 6);
    else roundRect(ctx, left, y, fillW, h, 6);
    ctx.fill();
    ctx.strokeStyle = 'rgba(255,255,255,0.85)';
    ctx.lineWidth = 2;
    roundRect(ctx, left, y, w, h, 6);
    ctx.stroke();
    // Super meter below the health bar.
    const mw = 200;
    const my = y + h + 7;
    const mleft = right ? x - mw : x;
    ctx.fillStyle = 'rgba(0,0,0,0.55)';
    roundRect(ctx, mleft, my, mw, 9, 4);
    ctx.fill();
    const mfrac = fighter.meter / 100;
    ctx.fillStyle = mfrac >= 0.5 ? fighter.def.accent : 'rgba(255,255,255,0.45)';
    if (mfrac > 0) {
      if (right) roundRect(ctx, mleft + mw - mw * mfrac, my, mw * mfrac, 9, 4);
      else roundRect(ctx, mleft, my, mw * mfrac, 9, 4);
      ctx.fill();
    }
    text(ctx, mfrac >= 0.5 ? 'SPECIAL READY' : 'SPECIAL', right ? x : x, my + 20, 11, mfrac >= 0.5 ? fighter.def.accent : 'rgba(255,255,255,0.5)', right ? 'right' : 'left');
  }

  drawBanner(ctx, main, sub) {
    ctx.save();
    ctx.globalAlpha = 0.92;
    text(ctx, main, VIEW.width / 2, 200, 64, '#ffd23e', 'center', '#3a0d02');
    if (sub) text(ctx, sub, VIEW.width / 2, 252, 20, '#ffffff', 'center', '#111');
    ctx.restore();
  }

  drawTitle(ctx, world, mode) {
    ctx.fillStyle = 'rgba(10, 4, 16, 0.42)';
    ctx.fillRect(0, 0, VIEW.width, VIEW.height);
    text(ctx, 'EMBER CLASH', VIEW.width / 2, 150, 84, '#ffd23e', 'center', '#3a0d02');
    text(ctx, 'Forge of Two Flames', VIEW.width / 2, 205, 26, '#ffb347', 'center', '#111');
    text(ctx, 'BRAM the Ember Smith  vs  VEXA the Gale Duelist', VIEW.width / 2, 250, 20, '#ffffff', 'center', '#111');
    text(ctx, 'Best of three rounds — first to two takes the forge.', VIEW.width / 2, 282, 16, 'rgba(255,255,255,0.8)', 'center');
    text(ctx, 'Press ENTER to fight', VIEW.width / 2, 340, 24, '#ffffff', 'center', '#111');
    text(ctx, '1 — VS CPU      2 — Local 2-player', VIEW.width / 2, 378, 17, '#b8ffef', 'center', '#111');
    text(ctx, 'P1: A/D move · W jump · S crouch · hold away to block · F jab · G kick · H heavy · J special', VIEW.width / 2, 440, 14, 'rgba(255,255,255,0.75)', 'center');
    text(ctx, 'P2: Arrows move · hold away to block · , jab · . kick · / heavy · \' special', VIEW.width / 2, 462, 14, 'rgba(255,255,255,0.75)', 'center');
    text(ctx, 'M mute · R rematch · Esc title', VIEW.width / 2, 492, 13, 'rgba(255,255,255,0.5)', 'center');
  }

  drawMatchOver(ctx, world, mode) {
    ctx.fillStyle = 'rgba(10, 4, 16, 0.6)';
    ctx.fillRect(0, 0, VIEW.width, VIEW.height);
    const winner = world.winner;
    if (winner) {
      text(ctx, `${winner.def.name} WINS THE FORGE`, VIEW.width / 2, 210, 52, '#ffd23e', 'center', '#3a0d02');
      text(ctx, `${winner.def.name} ${winner.def.title} — ${world.fighters[0].wins} : ${world.fighters[1].wins}`, VIEW.width / 2, 262, 20, '#ffffff', 'center', '#111');
    }
    text(ctx, 'Press R for a rematch — or Esc for the title screen', VIEW.width / 2, 320, 20, '#ffffff', 'center', '#111');
  }
}
