// Ember Clash — the screenshot scenes behind ?shot=title|intro|fight|ko.
// One file, one job: stage one frozen moment of a real match. Each scene plays
// the real rules forward from a fresh world with scripted intents, so the
// frame is what a short game really looks like and the same seed always
// gives the same frame. Nothing here is a mock: the fighters, the hits, the
// sparks and the health bars are the game's own.

import { PHASE_FIGHT } from './world.js';

function blank() {
  return { left: false, right: false, jump: false, down: false, jab: false, kick: false, heavy: false, special: false, block: false };
}

function hold(frames, out, p1, p2) {
  for (let i = 0; i < frames; i += 1) out.push([{ ...blank(), ...p1 }, { ...blank(), ...p2 }]);
}

// Hold `p1Hold`/`p2Hold` for `frames` ticks, and fire one one-tick tap
// (`p1Tap`/`p2Tap`, an action name or null) on the first tick.
function press(frames, out, p1Hold, p2Hold, p1Tap, p2Tap) {
  for (let i = 0; i < frames; i += 1) {
    const a = { ...blank(), ...p1Hold };
    const b = { ...blank(), ...p2Hold };
    if (i === 0) {
      if (p1Tap) a[p1Tap] = true;
      if (p2Tap) b[p2Tap] = true;
    }
    out.push([a, b]);
  }
}

function runScript(world, script, sounds) {
  for (const frame of script) world.step(frame, sounds);
}

// Step past the intro (91 ticks) so the fight script starts in FIGHT phase.
function skipIntro(world) {
  for (let i = 0; i < 91; i += 1) world.step([blank(), blank()], null);
}

// The title scene: the stage, both fighters at their marks, title over it.
function stageTitle(world) {
  world.resetRound();
  return { screen: 'title', mode: 'cpu' };
}

// The intro scene: the ROUND 1 banner, fighters squared up.
function stageIntro(world) {
  world.resetRound();
  for (let i = 0; i < 45; i += 1) world.step([blank(), blank()], null);
  return { screen: 'fight' };
}

// The fight scene: a real exchange, frozen a few frames after a jab lands —
// sparks in the air, health bars dented, both fighters mid-fight.
function stageFight(world) {
  world.resetRound();
  skipIntro(world);
  const script = [];
  // Close the distance.
  hold(55, script, { right: true }, { left: true });
  // Jab trade.
  press(30, script, { right: true }, {}, 'jab', null);
  press(30, script, { right: true }, { block: true }, null, null);
  press(30, script, {}, { left: true }, null, 'jab');
  // P1 kicks, P2 answers with a jab.
  press(30, script, {}, { right: true }, 'kick', null);
  press(40, script, {}, {}, null, 'jab');
  // P1 winds up a heavy; P2 hops back.
  hold(20, script, { right: true }, { left: true });
  press(30, script, {}, {}, 'heavy', 'jump');
  // P2 comes back in and kicks; P1 holds its ground.
  hold(30, script, {}, { right: true });
  press(30, script, { block: true }, {}, null, 'kick');
  // Final exchange, frozen at the last active frame of Bram's heavy swing:
  // the hammer fully extended, the hit just landed, sparks in the air.
  hold(25, script, { right: true }, { left: true });
  press(17, script, {}, {}, 'heavy', null);
  runScript(world, script, null);
  return { screen: 'fight' };
}

// The KO scene: Bram walks Vexa down and finishes the round with heavies.
// The script is an autopilot, not a fixed tape: it keeps attacking until the
// round ends, then lets the banner and the winner's pose settle.
function stageKo(world) {
  world.resetRound();
  skipIntro(world);
  let ticks = 0;
  while (world.phase === PHASE_FIGHT && ticks < 2400) {
    const bram = world.fighters[0];
    const vexa = world.fighters[1];
    const p1 = blank();
    const p2 = blank();
    const dist = Math.abs(bram.x - vexa.x);
    if (bram.state === 'idle' || bram.state === 'walk') {
      if (dist > 105) {
        if (bram.x < vexa.x) p1.right = true;
        else p1.left = true;
      } else if (bram.state === 'idle') p1.heavy = true;
    }
    // Vexa fights back a little, then gets overwhelmed.
    if (ticks > 500 && ticks < 900 && vexa.state === 'idle' && dist < 90) p2.jab = true;
    if (ticks > 900 && ticks < 1100) p2.block = true;
    world.step([p1, p2], null);
    ticks += 1;
  }
  // Let the K.O. banner and the winner's pose settle.
  for (let i = 0; i < 40; i += 1) world.step([blank(), blank()], null);
  return { screen: 'fight' };
}

/**
 * Set `world` to the named scene (title, intro, fight or ko; any other name
 * is title) and return the screen to draw.
 */
export function stageShot(name, world) {
  world.mode = 'versus';
  if (name === 'intro') return stageIntro(world);
  if (name === 'fight') return stageFight(world);
  if (name === 'ko') return stageKo(world);
  return stageTitle(world);
}
