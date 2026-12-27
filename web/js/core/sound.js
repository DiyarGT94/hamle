/*
 * Subtle synthesized sound effects (Web Audio, no files needed).
 * Wooden "tok" for moves, a sharper double knock for captures, a soft
 * bell for checks and gentle chimes for learning feedback.
 */
class SoundFx {
  constructor() { this.ctx = null; this.enabled = true; this.volume = 0.6; }

  ensure() {
    if (!this.enabled) return null;
    if (!this.ctx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return null;
      try { this.ctx = new AC(); } catch (e) { return null; }
      this.master = this.ctx.createGain();
      this.master.gain.value = this.volume;
      this.master.connect(this.ctx.destination);
      const len = this.ctx.sampleRate * 0.5;
      this.noise = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
      const d = this.noise.getChannelData(0);
      for (let i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;
    }
    if (this.ctx.state === 'suspended') this.ctx.resume().catch(() => {});
    return this.ctx;
  }

  setVolume(v) { this.volume = v; if (this.master) this.master.gain.value = v; }
  setEnabled(on) { this.enabled = on; }

  _env(g, t, a, peak, dec) { g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(peak, t + a); g.gain.exponentialRampToValueAtTime(0.0001, t + a + dec); }

  _knock(t, { click = 2400, q = 2.5, body = 420, body2 = 880, gain = 0.5, dec = 0.05 } = {}) {
    const c = this.ctx;
    // transient click
    const n = c.createBufferSource(); n.buffer = this.noise;
    const bp = c.createBiquadFilter(); bp.type = 'bandpass'; bp.frequency.value = click; bp.Q.value = q;
    const g = c.createGain(); this._env(g, t, 0.001, gain, 0.018);
    n.connect(bp).connect(g).connect(this.master); n.start(t); n.stop(t + 0.05);
    // woody body
    for (const [f, a, d] of [[body, gain * 0.55, dec], [body2, gain * 0.22, dec * 0.6]]) {
      const o = c.createOscillator(); o.type = 'sine';
      o.frequency.setValueAtTime(f * 1.06, t); o.frequency.exponentialRampToValueAtTime(f, t + 0.02);
      const og = c.createGain(); this._env(og, t, 0.002, a, d);
      o.connect(og).connect(this.master); o.start(t); o.stop(t + d + 0.05);
    }
  }

  _tone(t, f, { type = 'sine', gain = 0.18, a = 0.005, dec = 0.35, to = null } = {}) {
    const c = this.ctx;
    const o = c.createOscillator(); o.type = type; o.frequency.setValueAtTime(f, t);
    if (to) o.frequency.exponentialRampToValueAtTime(to, t + dec);
    const g = c.createGain(); this._env(g, t, a, gain, dec);
    o.connect(g).connect(this.master); o.start(t); o.stop(t + a + dec + 0.05);
  }

  play(kind) {
    const c = this.ensure(); if (!c) return;
    const t = c.currentTime + 0.005;
    switch (kind) {
      case 'move': this._knock(t, { click: 2300, body: 410 }); break;
      case 'capture': this._knock(t, { click: 3000, body: 330, gain: 0.62, dec: 0.07 }); this._knock(t + 0.045, { click: 1700, body: 520, gain: 0.28, dec: 0.04 }); break;
      case 'castle': this._knock(t, { click: 2200, body: 400 }); this._knock(t + 0.12, { click: 2000, body: 360, gain: 0.42 }); break;
      case 'check': this._knock(t, { click: 2400, body: 430 }); this._tone(t + 0.02, 1046, { gain: 0.07, dec: 0.5 }); this._tone(t + 0.02, 1568, { gain: 0.035, dec: 0.4 }); break;
      case 'promote': [784, 988, 1318].forEach((f, i) => this._tone(t + i * 0.07, f, { gain: 0.08, dec: 0.3 })); break;
      case 'end': [392, 494, 587].forEach((f) => this._tone(t, f, { gain: 0.06, dec: 1.1, a: 0.02 })); break;
      case 'correct': this._tone(t, 880, { gain: 0.1, dec: 0.18 }); this._tone(t + 0.09, 1319, { gain: 0.1, dec: 0.35 }); break;
      case 'wrong': this._tone(t, 233, { type: 'triangle', gain: 0.12, dec: 0.22, to: 196 }); break;
      case 'tap': this._knock(t, { click: 3200, body: 900, body2: 1800, gain: 0.12, dec: 0.02 }); break;
      case 'xp': [1046, 1318, 1568, 2093].forEach((f, i) => this._tone(t + i * 0.05, f, { gain: 0.045, dec: 0.25 })); break;
      case 'brilliant': [659, 880, 1109, 1319].forEach((f, i) => this._tone(t + i * 0.06, f, { gain: 0.07, dec: 0.45 })); break;
      case 'blunder': this._tone(t, 311, { type: 'triangle', gain: 0.09, dec: 0.3, to: 233 }); break;
      default: break;
    }
  }

  /** Sound for a chess move given chess.js flags/san */
  forMove(m) {
    if (!m) return;
    if (m.san && m.san.includes('#')) { this.play('capture'); setTimeout(() => this.play('end'), 160); return; }
    if (m.san && m.san.includes('+')) { this.play('check'); return; }
    if (m.flags && (m.flags.includes('k') || m.flags.includes('q'))) { this.play('castle'); return; }
    if (m.promotion) { this.play('promote'); return; }
    if (m.captured) { this.play('capture'); return; }
    this.play('move');
  }
}

export const sound = new SoundFx();
