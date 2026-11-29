// Ember Clash — boot and the frame loop.
// One file, one job: own the screens (title, fight, match over), run the
// 60 Hz fixed loop, and hand the ?shot= scenes to the renderer. The rules
// live in world.js; the pixels in render.js; this file only connects them.

import { SoundBank } from './audio.js';
import { Input } from './input.js';
import { Renderer } from './render.js';
import { stageShot } from './shots.js';
import { PHASE_MATCH_END, World } from './world.js';

const params = new URLSearchParams(window.location.search);
const shotName = params.get('shot');
const seed = Number(params.get('seed') || 7);

const canvas = document.getElementById('game');
const status = document.getElementById('status');
const renderer = new Renderer(canvas);
const input = new Input();
const sounds = new SoundBank();
const world = new World(seed, 'cpu');

// A read-only handle for live playtests and debugging; the game never reads it.
window.__game = { world, get screen() { return screen; }, get mode() { return mode; } };

let screen = 'title';
let mode = 'cpu';
let lastTime = 0;
let accumulator = 0;
const STEP_MS = 1000 / 60;

function setScreen(next) {
  screen = next;
  if (screen === 'title') status.textContent = 'Ember Clash title screen. Press Enter to fight.';
  else if (screen === 'fight') status.textContent = 'Ember Clash fight in progress.';
  else status.textContent = 'Ember Clash match over. Press R for a rematch.';
}

function startMatch() {
  sounds.unlock();
  sounds.startMusic();
  world.mode = mode;
  world.round = 1;
  world.fighters[0].wins = 0;
  world.fighters[1].wins = 0;
  world.winner = null;
  world.resetRound();
  setScreen('fight');
}

input.onAnyKey = () => sounds.unlock();
input.onConfirm = () => {
  if (screen === 'title') startMatch();
};
input.onToggleMode = (index) => {
  mode = index === 1 ? 'versus' : 'cpu';
  sounds.select();
  if (screen === 'title') setScreen('title');
};
input.onRematch = () => {
  if (screen === 'over' || screen === 'fight') startMatch();
};
input.onMute = () => {
  sounds.unlock();
  const muted = sounds.toggleMute();
  status.textContent = muted ? 'Sound muted.' : 'Sound on.';
};
input.onBack = () => {
  if (screen !== 'title') {
    sounds.stopMusic();
    setScreen('title');
  }
};

function frame(now) {
  window.requestAnimationFrame(frame);
  if (lastTime === 0) lastTime = now;
  let elapsed = now - lastTime;
  lastTime = now;
  if (elapsed > 250) elapsed = 250;
  accumulator += elapsed;
  while (accumulator >= STEP_MS) {
    accumulator -= STEP_MS;
    if (screen === 'fight') {
      const facing = [world.fighters[0].facing, world.fighters[1].facing];
      const intents = input.intents(facing);
      world.step(intents, sounds);
      input.endTick();
      if (world.phase === PHASE_MATCH_END && world.phaseTimer > 120) setScreen('over');
    }
  }
  renderer.draw(world, screen, mode);
}

if (shotName) {
  // A screenshot scene: stage it synchronously, draw one frame, and stop.
  // No loop, no audio, no input — the frame is the scene, every time.
  const staged = stageShot(shotName, world);
  screen = staged.screen;
  renderer.resize();
  renderer.draw(world, screen, staged.mode || 'versus');
  document.title = `Ember Clash — shot ${shotName}`;
  status.textContent = `Ember Clash screenshot scene: ${shotName}.`;
} else {
  renderer.resize();
  window.addEventListener('resize', () => renderer.resize());
  setScreen('title');
  window.requestAnimationFrame(frame);
}
