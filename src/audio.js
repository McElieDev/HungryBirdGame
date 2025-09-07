(function(){
  class AudioManager {
    constructor() {
      this.context = null;
      this.master = null;
      this.enabled = true;
      this._ensureContext = this._ensureContext.bind(this);
      this.gainForSfx = 0.35;
      this.initialized = false;
      this._resumeOnFirstGesture = this._resumeOnFirstGesture.bind(this);
      window.addEventListener('pointerdown', this._resumeOnFirstGesture, { once: true });
      window.addEventListener('keydown', this._resumeOnFirstGesture, { once: true });
    }

    _resumeOnFirstGesture() {
      this._ensureContext();
      if (this.context && this.context.state === 'suspended') {
        this.context.resume();
      }
      this.initialized = true;
    }

    _ensureContext() {
      if (this.context) return;
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (!AudioCtx) {
        this.enabled = false;
        return;
      }
      this.context = new AudioCtx();
      this.master = this.context.createGain();
      this.master.gain.value = 0.9;
      this.master.connect(this.context.destination);
    }

    _now() { this._ensureContext(); return this.context ? this.context.currentTime : 0; }

    _osc({ type='sine', freq=440, gain=0.2, start=0, duration=0.2, attack=0.005, decay=0.08 }) {
      if (!this.enabled || !this.context) return;
      const t0 = this._now() + start;
      const osc = this.context.createOscillator();
      const g = this.context.createGain();
      osc.type = type;
      osc.frequency.setValueAtTime(freq, t0);
      g.gain.setValueAtTime(0.0001, t0);
      g.gain.exponentialRampToValueAtTime(gain * this.gainForSfx, t0 + attack);
      g.gain.exponentialRampToValueAtTime(0.0001, t0 + duration);
      osc.connect(g).connect(this.master);
      osc.start(t0);
      osc.stop(t0 + duration + 0.02);
    }

    _noise({ start=0, duration=0.15, gain=0.15, type='brown' }) {
      if (!this.enabled || !this.context) return;
      const t0 = this._now() + start;
      const bufferSize = 2 * this.context.sampleRate * duration;
      const buffer = this.context.createBuffer(1, bufferSize, this.context.sampleRate);
      const data = buffer.getChannelData(0);
      let lastOut = 0.0;
      for (let i=0; i<bufferSize; i++) {
        let white = Math.random() * 2 - 1;
        if (type === 'pink') {
          data[i] = lastOut = 0.98 * lastOut + 0.02 * white;
        } else if (type === 'brown') {
          white = (white + (Math.random()*2 - 1)) * 0.5;
          data[i] = lastOut = (lastOut + 0.02 * white) / 1.02;
        } else {
          data[i] = white;
        }
      }
      const src = this.context.createBufferSource();
      src.buffer = buffer;
      const g = this.context.createGain();
      g.gain.value = gain * this.gainForSfx;
      const bp = this.context.createBiquadFilter();
      bp.type = 'lowpass';
      bp.frequency.value = 1800;
      src.connect(bp).connect(g).connect(this.master);
      src.start(t0);
      src.stop(t0 + duration + 0.02);
    }

    play(name) {
      if (!this.enabled) return;
      switch(name) {
        case 'launch':
          this._osc({ type: 'triangle', freq: 220, gain: 0.25, duration: 0.05 });
          this._osc({ type: 'triangle', freq: 440, gain: 0.18, start: 0.05, duration: 0.06 });
          break;
        case 'hit':
          this._osc({ type: 'sine', freq: 120, gain: 0.22, duration: 0.08 });
          break;
        case 'break':
          this._noise({ duration: 0.2, gain: 0.2, type: 'white' });
          this._osc({ type: 'square', freq: 180, gain: 0.1, duration: 0.04 });
          break;
        case 'enemy':
          this._osc({ type: 'triangle', freq: 660, gain: 0.15, duration: 0.08 });
          this._osc({ type: 'triangle', freq: 880, gain: 0.12, start: 0.06, duration: 0.06 });
          break;
        case 'win':
          this._osc({ type: 'sine', freq: 523.25, gain: 0.2, duration: 0.15 }); // C5
          this._osc({ type: 'sine', freq: 659.25, gain: 0.18, start: 0.12, duration: 0.15 }); // E5
          this._osc({ type: 'sine', freq: 783.99, gain: 0.16, start: 0.24, duration: 0.25 }); // G5
          break;
        case 'lose':
          this._osc({ type: 'sine', freq: 392.00, gain: 0.16, duration: 0.2 }); // G4
          this._osc({ type: 'sine', freq: 349.23, gain: 0.14, start: 0.12, duration: 0.2 }); // F4
          this._osc({ type: 'sine', freq: 329.63, gain: 0.12, start: 0.24, duration: 0.25 }); // E4
          break;
      }
    }
  }

  window.AudioManager = AudioManager;
})();

