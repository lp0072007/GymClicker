// 8-Bit-Sounds, direkt im Browser erzeugt (WebAudio) – keine Sounddateien nötig.

const MUTE_KEY = 'gymclicker-muted';
const VOLUME_KEY = 'gymclicker-volume';

const Sound = {
  ctx: null,
  noiseBuf: null,
  muted: false,
  volume: 1,       // 0 … 1, wird mit der Lautstärke jedes Tons multipliziert
  lastClick: 0,

  init() {
    try {
      this.muted = localStorage.getItem(MUTE_KEY) === '1';
      const v = parseFloat(localStorage.getItem(VOLUME_KEY));
      if (v >= 0 && v <= 1) this.volume = v;
    } catch (e) { /* egal */ }
  },

  setVolume(v) {
    this.volume = Math.min(1, Math.max(0, v));
    try { localStorage.setItem(VOLUME_KEY, String(this.volume)); } catch (e) { /* egal */ }
  },

  setMuted(muted) {
    this.muted = muted;
    try { localStorage.setItem(MUTE_KEY, muted ? '1' : '0'); } catch (e) { /* egal */ }
  },

  // Browser erlauben Audio erst nach einer Nutzer-Aktion → AudioContext erst beim ersten Ton anlegen
  audio() {
    if (!this.ctx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return null;
      this.ctx = new AC();
    }
    if (this.ctx.state === 'suspended') this.ctx.resume();
    return this.ctx;
  },

  tone(freq, { at = 0, dur = 0.1, type = 'square', vol = 0.06, slide = null } = {}) {
    if (this.muted || this.volume <= 0) return;
    vol *= this.volume;
    const ctx = this.audio();
    if (!ctx) return;
    const t = ctx.currentTime + at;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, t);
    if (slide) osc.frequency.exponentialRampToValueAtTime(slide, t + dur);
    gain.gain.setValueAtTime(vol, t);
    gain.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    osc.connect(gain).connect(ctx.destination);
    osc.start(t);
    osc.stop(t + dur + 0.02);
  },

  noise(dur, vol, at = 0) {
    if (this.muted || this.volume <= 0) return;
    vol *= this.volume;
    const ctx = this.audio();
    if (!ctx) return;
    if (!this.noiseBuf) {
      const len = Math.floor(ctx.sampleRate * 0.2);
      this.noiseBuf = ctx.createBuffer(1, len, ctx.sampleRate);
      const data = this.noiseBuf.getChannelData(0);
      for (let i = 0; i < len; i++) data[i] = Math.random() * 2 - 1;
    }
    const t = ctx.currentTime + at;
    const src = ctx.createBufferSource();
    const gain = ctx.createGain();
    src.buffer = this.noiseBuf;
    gain.gain.setValueAtTime(vol, t);
    gain.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    src.connect(gain).connect(ctx.destination);
    src.start(t);
    src.stop(t + dur);
  },

  // Tonfolge; 0 = Pause
  melody(notes, step, opts = {}) {
    notes.forEach((f, i) => { if (f) this.tone(f, { ...opts, at: i * step, dur: step * 1.1 }); });
  },

  // Metallisches "Klonk" – leicht zufällige Tonhöhe, damit es beim Dauerklicken nicht nervt
  click() {
    const now = performance.now();
    if (now - this.lastClick < 40) return;
    this.lastClick = now;
    const base = 150 + Math.random() * 30;
    this.tone(base, { dur: 0.07, vol: 0.05, slide: base * 0.55 });
    this.noise(0.04, 0.03);
  },

  buy()         { this.melody([660, 990], 0.06, { vol: 0.04 }); },
  upgrade()     { this.melody([523, 659, 784], 0.07, { type: 'triangle', vol: 0.08 }); },
  denied()      { this.tone(110, { dur: 0.08, vol: 0.03 }); },
  levelUp()     { this.melody([523, 659, 784, 1047], 0.09, { vol: 0.05 }); },
  golden()      { this.melody([1047, 1319, 1568, 2093], 0.05, { type: 'triangle', vol: 0.07 }); },
  achievement() { this.melody([784, 1047, 1319], 0.08, { type: 'triangle', vol: 0.07 }); },
  compOffer()   { this.melody([880, 0, 880], 0.1, { vol: 0.04 }); },
  countdown()   { this.tone(660, { dur: 0.12, vol: 0.05 }); },
  compGo()      { this.tone(1320, { dur: 0.25, vol: 0.06 }); },
  win()         { this.melody([523, 523, 784, 1047, 0, 784, 1047], 0.1, { vol: 0.05 }); },
  lose()        { this.melody([392, 330, 262], 0.15, { type: 'triangle', vol: 0.07 }); },
};

Sound.init();
