(function (root) {
  'use strict';

  const MR = (root.MeadowRounds = root.MeadowRounds || {});

  class SoundEngine {
    constructor() {
      this.ctx = null;
      this.muted = false;
      this.noiseBuf = null;
      this.volume = 0.42;
      try {
        const saved = localStorage.getItem('meadow_rounds_muted');
        if (saved === '1') this.muted = true;
      } catch (_) {}
    }

    unlock() {
      if (this.muted) return;
      if (!this.ctx) {
        const AC = window.AudioContext || window.webkitAudioContext;
        if (!AC) return;
        this.ctx = new AC();
        this._buildNoise();
      }
      if (this.ctx.state === 'suspended') {
        this.ctx.resume().catch(() => {});
      }
    }

    setMuted(flag) {
      this.muted = !!flag;
      try {
        localStorage.setItem('meadow_rounds_muted', this.muted ? '1' : '0');
      } catch (_) {}
    }

    toggleMute() {
      this.setMuted(!this.muted);
      if (!this.muted) this.unlock();
      return this.muted;
    }

    _buildNoise() {
      const len = Math.floor(this.ctx.sampleRate * 0.5);
      const buf = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
      const data = buf.getChannelData(0);
      for (let i = 0; i < len; i++) {
        data[i] = Math.random() * 2 - 1;
      }
      this.noiseBuf = buf;
    }

    _ready() {
      if (this.muted || !this.ctx || this.ctx.state !== 'running') return false;
      return true;
    }

    _tone(type, freqStart, freqEnd, dur, gainPeak, delay = 0) {
      if (!this._ready()) return;
      const t = this.ctx.currentTime + delay;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = type;
      osc.frequency.setValueAtTime(Math.max(40, freqStart), t);
      if (freqEnd !== freqStart) {
        osc.frequency.exponentialRampToValueAtTime(Math.max(40, freqEnd), t + dur);
      }
      gain.gain.setValueAtTime(0.0001, t);
      gain.gain.linearRampToValueAtTime(gainPeak * this.volume, t + Math.min(0.014, dur * 0.2));
      gain.gain.exponentialRampToValueAtTime(0.0001, t + dur);
      osc.connect(gain);
      gain.connect(this.ctx.destination);
      osc.start(t);
      osc.stop(t + dur + 0.02);
    }

    _noise(freq, q, dur, gainPeak, delay = 0, type = 'bandpass') {
      if (!this._ready() || !this.noiseBuf) return;
      const t = this.ctx.currentTime + delay;
      const src = this.ctx.createBufferSource();
      src.buffer = this.noiseBuf;
      const filter = this.ctx.createBiquadFilter();
      filter.type = type;
      filter.frequency.setValueAtTime(freq, t);
      filter.Q.setValueAtTime(q, t);
      const gain = this.ctx.createGain();
      gain.gain.setValueAtTime(0.0001, t);
      gain.gain.linearRampToValueAtTime(gainPeak * this.volume, t + 0.01);
      gain.gain.exponentialRampToValueAtTime(0.0001, t + dur);
      src.connect(filter);
      filter.connect(gain);
      gain.connect(this.ctx.destination);
      src.start(t);
      src.stop(t + dur + 0.02);
    }

    shoot(pitch = 1, size = 1, isLaser = false) {
      if (isLaser) {
        this._tone('sawtooth', 980 * pitch, 240 * pitch, 0.22, 0.2);
        this._tone('sine', 1560 * pitch, 620 * pitch, 0.18, 0.22);
        this._noise(1900, 1.5, 0.14, 0.14);
        return;
      }
      const s = Math.max(0.65, Math.min(1.6, 1 / Math.sqrt(size)));
      this._tone('triangle', 540 * pitch * s, 165 * pitch * s, 0.11, 0.34);
      this._noise(1400 * pitch, 2.2, 0.055, 0.16);
    }

    flutter(pitch = 1, isDouble = false) {
      const f = (isDouble ? 240 : 185) * pitch;
      this._tone('sine', f, f * 1.65, 0.11, 0.18);
      this._noise(620 * pitch, 1.8, 0.08, 0.13);
    }

    mushroomBounce() {
      this._tone('sine', 190, 520, 0.18, 0.36);
      this._tone('triangle', 380, 680, 0.12, 0.16, 0.03);
    }

    bounce(speedNorm = 0.7) {
      const g = Math.min(0.24, 0.09 + speedNorm * 0.14);
      this._tone('sine', 340 + speedNorm * 140, 210, 0.075, g);
    }

    hit(damage = 25, isCrit = false) {
      const heavy = Math.min(1.5, damage / 25);
      this._tone('square', 220 / Math.sqrt(heavy), 75, 0.11, 0.22);
      this._noise(900, 1.2, 0.08, 0.22);
      if (isCrit) {
        this._tone('triangle', 660, 990, 0.12, 0.2, 0.01);
      }
    }

    block() {
      this._tone('sine', 290, 410, 0.12, 0.22);
      this._tone('triangle', 160, 110, 0.16, 0.26);
    }

    parry() {
      // Bright honey-chime parry ring
      this._tone('sine', 880, 1320, 0.24, 0.32);
      this._tone('triangle', 1320, 1760, 0.28, 0.24, 0.02);
      this._tone('sine', 660, 880, 0.32, 0.2, 0.04);
      this._noise(2600, 3.0, 0.12, 0.16);
    }

    explosion(radius = 80) {
      const scale = Math.min(1.4, radius / 75);
      this._tone('sine', 135 / Math.sqrt(scale), 38, 0.32 * scale, 0.42);
      this._noise(480, 0.9, 0.28 * scale, 0.32, 0, 'lowpass');
    }

    lightning() {
      this._tone('sawtooth', 1420, 320, 0.12, 0.14);
      this._noise(2800, 1.4, 0.1, 0.2);
    }

    reload() {
      this._tone('triangle', 460, 620, 0.08, 0.2);
      this._tone('triangle', 640, 880, 0.1, 0.22, 0.07);
    }

    heal() {
      this._tone('sine', 523, 659, 0.12, 0.18);
      this._tone('sine', 659, 784, 0.14, 0.18, 0.07);
    }

    ko() {
      this._tone('sawtooth', 260, 68, 0.45, 0.28);
      this._tone('sine', 180, 52, 0.52, 0.36);
      this._noise(520, 0.8, 0.35, 0.28, 0, 'lowpass');
    }

    roundWin() {
      const notes = [523.25, 659.25, 783.99, 1046.5];
      notes.forEach((n, idx) => {
        this._tone('triangle', n, n, 0.28, 0.22, idx * 0.085);
        this._tone('sine', n * 2, n * 2, 0.18, 0.08, idx * 0.085);
      });
    }

    matchWin() {
      const notes = [523.25, 659.25, 783.99, 1046.5, 1318.5, 1046.5];
      const times = [0, 0.09, 0.18, 0.28, 0.4, 0.54];
      notes.forEach((n, idx) => {
        this._tone('triangle', n, n, idx === 5 ? 0.55 : 0.26, 0.24, times[idx]);
        this._tone('sine', n * 1.5, n * 1.5, 0.22, 0.07, times[idx]);
      });
    }

    uiHover() {
      this._tone('sine', 540, 620, 0.045, 0.09);
    }

    uiSelect() {
      this._tone('triangle', 480, 720, 0.11, 0.2);
      this._tone('sine', 720, 960, 0.14, 0.18, 0.06);
    }

    blink() {
      this._tone('sine', 380, 1280, 0.16, 0.22);
      this._noise(2200, 2.0, 0.1, 0.12);
    }
  }

  MR.audio = new SoundEngine();
})(window);
