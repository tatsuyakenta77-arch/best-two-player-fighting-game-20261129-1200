// Ember Clash — every sound the game makes, synthesised live with WebAudio.
// One file, one job: no audio files, no network, no samples. A silent stub
// when the browser has no AudioContext (headless screenshots included).

function makeNoiseBuffer(context, seconds) {
  const buffer = context.createBuffer(1, Math.floor(context.sampleRate * seconds), context.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < data.length; i += 1) data[i] = Math.random() * 2 - 1;
  return buffer;
}

export class SoundBank {
  constructor() {
    this.context = null;
    this.master = null;
    this.noise = null;
    this.muted = false;
    this.musicTimer = null;
    this.musicStep = 0;
  }

  // Call from the first user gesture; browsers refuse audio before one.
  unlock() {
    if (this.context) {
      if (this.context.state === 'suspended') this.context.resume();
      return;
    }
    const Ctor = window.AudioContext || window.webkitAudioContext;
    if (!Ctor) return;
    try {
      this.context = new Ctor();
      this.master = this.context.createGain();
      this.master.gain.value = 0.5;
      this.master.connect(this.context.destination);
      this.noise = makeNoiseBuffer(this.context, 0.5);
    } catch {
      this.context = null;
    }
  }

  toggleMute() {
    this.muted = !this.muted;
    if (this.master) this.master.gain.value = this.muted ? 0 : 0.5;
    return this.muted;
  }

  tone(freq, dur, type, vol, slideTo) {
    if (!this.context || this.muted) return;
    const t0 = this.context.currentTime;
    const osc = this.context.createOscillator();
    const gain = this.context.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, t0);
    if (slideTo) osc.frequency.exponentialRampToValueAtTime(Math.max(20, slideTo), t0 + dur);
    gain.gain.setValueAtTime(vol, t0);
    gain.gain.exponentialRampToValueAtTime(0.001, t0 + dur);
    osc.connect(gain);
    gain.connect(this.master);
    osc.start(t0);
    osc.stop(t0 + dur + 0.02);
  }

  burst(dur, vol, filterFreq, filterType) {
    if (!this.context || this.muted) return;
    const t0 = this.context.currentTime;
    const src = this.context.createBufferSource();
    src.buffer = this.noise;
    const filter = this.context.createBiquadFilter();
    filter.type = filterType || 'lowpass';
    filter.frequency.value = filterFreq;
    const gain = this.context.createGain();
    gain.gain.setValueAtTime(vol, t0);
    gain.gain.exponentialRampToValueAtTime(0.001, t0 + dur);
    src.connect(filter);
    filter.connect(gain);
    gain.connect(this.master);
    src.start(t0);
    src.stop(t0 + dur + 0.02);
  }

  // --- named game sounds -------------------------------------------------
  swing() { this.burst(0.09, 0.12, 1800, 'bandpass'); }
  jab() { this.burst(0.07, 0.30, 900); this.tone(160, 0.08, 'sine', 0.35, 70); }
  kick() { this.burst(0.1, 0.38, 700); this.tone(120, 0.12, 'sine', 0.45, 55); }
  heavy() {
    this.burst(0.16, 0.45, 500);
    this.tone(90, 0.2, 'sine', 0.55, 40);
    this.tone(1244, 0.28, 'square', 0.05, 1200);
  }
  special() {
    this.tone(220, 0.35, 'sawtooth', 0.22, 880);
    this.burst(0.3, 0.3, 2400, 'bandpass');
  }
  block() { this.tone(880, 0.06, 'square', 0.14, 660); this.burst(0.04, 0.16, 3200, 'highpass'); }
  jump() { this.burst(0.14, 0.1, 600, 'bandpass'); }
  land() { this.burst(0.06, 0.18, 400); }
  dash() { this.burst(0.1, 0.12, 1400, 'bandpass'); }
  bell() { this.tone(1244, 0.9, 'sine', 0.3); this.tone(1866, 0.7, 'sine', 0.12); }
  ko() {
    this.burst(0.7, 0.6, 300);
    this.tone(55, 0.8, 'sine', 0.6, 30);
    this.tone(110, 0.5, 'sawtooth', 0.2, 55);
  }
  select() { this.tone(660, 0.07, 'square', 0.15); this.tone(990, 0.09, 'square', 0.15); }

  // --- music: a slow forge pulse, two bars of bass + a minor sparkle -----
  startMusic() {
    if (!this.context || this.musicTimer) return;
    const bass = [55, 55, 65.4, 49];
    const spark = [220, 261.6, 329.6, 392];
    this.musicTimer = window.setInterval(() => {
      if (this.muted) return;
      const bar = this.musicStep % 4;
      this.tone(bass[bar], 0.5, 'triangle', 0.16);
      if (this.musicStep % 2 === 0) this.tone(spark[(this.musicStep / 2) % 4], 0.24, 'sine', 0.05);
      this.musicStep += 1;
    }, 480);
  }

  stopMusic() {
    if (this.musicTimer) {
      window.clearInterval(this.musicTimer);
      this.musicTimer = null;
    }
  }
}
