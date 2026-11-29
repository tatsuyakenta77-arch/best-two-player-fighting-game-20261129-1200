// Ember Clash — keyboard input for both fighters, plus scripted input.
// One file, one job: turn keys into per-fighter intents. The match never
// reads KeyboardEvent directly; it reads the intents this file produces, so
// the screenshot scenes can feed the same intents from a script.

// P1: A/D move, W jump, S crouch, hold-away blocks, F jab, G kick, H heavy, J special.
// P2: arrows move/jump/crouch, hold-away blocks, , jab, . kick, / heavy, ' special.
const KEYMAP = {
  KeyA: { player: 0, action: 'left' },
  KeyD: { player: 0, action: 'right' },
  KeyW: { player: 0, action: 'jump' },
  KeyS: { player: 0, action: 'down' },
  KeyF: { player: 0, action: 'jab' },
  KeyG: { player: 0, action: 'kick' },
  KeyH: { player: 0, action: 'heavy' },
  KeyJ: { player: 0, action: 'special' },
  ArrowLeft: { player: 1, action: 'left' },
  ArrowRight: { player: 1, action: 'right' },
  ArrowUp: { player: 1, action: 'jump' },
  ArrowDown: { player: 1, action: 'down' },
  Comma: { player: 1, action: 'jab' },
  Period: { player: 1, action: 'kick' },
  Slash: { player: 1, action: 'heavy' },
  Quote: { player: 1, action: 'special' },
};

function blankIntent() {
  return { left: false, right: false, jump: false, down: false, jab: false, kick: false, heavy: false, special: false };
}

export class Input {
  constructor() {
    this.held = [new Set(), new Set()];
    this.pressed = [new Set(), new Set()];
    this.script = null;
    this.scriptTick = 0;
    this.onAnyKey = null;
    this.onConfirm = null;
    this.onToggleMode = null;
    this.onRematch = null;
    this.onMute = null;
    this.onBack = null;
    window.addEventListener('keydown', (event) => this.handleKey(event, true));
    window.addEventListener('keyup', (event) => this.handleKey(event, false));
    window.addEventListener('blur', () => {
      this.held = [new Set(), new Set()];
      this.pressed = [new Set(), new Set()];
    });
  }

  handleKey(event, down) {
    const mapped = KEYMAP[event.code];
    if (mapped) {
      event.preventDefault();
      if (down && !this.held[mapped.player].has(mapped.action)) this.pressed[mapped.player].add(mapped.action);
      if (down) this.held[mapped.player].add(mapped.action);
      else this.held[mapped.player].delete(mapped.action);
    }
    if (!down) return;
    if (this.onAnyKey) this.onAnyKey();
    if (event.code === 'Enter' || event.code === 'Space') {
      event.preventDefault();
      if (this.onConfirm) this.onConfirm();
    }
    if (event.code === 'Digit1' && this.onToggleMode) this.onToggleMode(0);
    if (event.code === 'Digit2' && this.onToggleMode) this.onToggleMode(1);
    if (event.code === 'KeyR' && this.onRematch) this.onRematch();
    if (event.code === 'KeyM' && this.onMute) this.onMute();
    if (event.code === 'Escape' && this.onBack) this.onBack();
  }

  // Feed a scripted fight: an array of per-tick intents, one entry per player
  // per tick, used by the screenshot scenes. Live keys are ignored while set.
  setScript(frames) {
    this.script = frames;
    this.scriptTick = 0;
  }

  clearScript() {
    this.script = null;
  }

  // One tick's intents for both players. `facing` is +1 when a fighter looks
  // right, -1 when left; holding away from the foe is a block.
  intents(facing) {
    const out = [blankIntent(), blankIntent()];
    if (this.script) {
      const frame = this.script[Math.min(this.scriptTick, this.script.length - 1)];
      this.scriptTick += 1;
      if (frame) {
        out[0] = { ...blankIntent(), ...frame[0] };
        out[1] = { ...blankIntent(), ...frame[1] };
      }
      return out;
    }
    for (let p = 0; p < 2; p += 1) {
      const held = this.held[p];
      const pressed = this.pressed[p];
      const intent = out[p];
      intent.left = held.has('left');
      intent.right = held.has('right');
      intent.jump = pressed.has('jump');
      intent.down = held.has('down');
      intent.jab = pressed.has('jab');
      intent.kick = pressed.has('kick');
      intent.heavy = pressed.has('heavy');
      intent.special = pressed.has('special');
      // Holding away from the opponent blocks.
      const away = facing[p] === 1 ? 'left' : 'right';
      intent.block = held.has(away) && !intent.down;
    }
    return out;
  }

  endTick() {
    this.pressed = [new Set(), new Set()];
  }
}
