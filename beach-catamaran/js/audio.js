(() => {
  class Soundscape {
    constructor() {
      this.enabled = true;
      this.context = null;
      this.master = null;
      this.windGain = null;
      this.seaGain = null;
      this.flapGain = null;
    }

    async start() {
      if (!this.enabled) return;
      const AudioContext = globalThis.AudioContext || globalThis.webkitAudioContext;
      if (!AudioContext) return;
      if (!this.context) {
        this.context = new AudioContext();
        this.master = this.context.createGain();
        this.master.gain.value = 0.22;
        this.master.connect(this.context.destination);
        this.windGain = this.makeNoise(420, 0.12);
        this.seaGain = this.makeNoise(110, 0.16);
        this.flapGain = this.makeNoise(1500, 0);
      }
      if (this.context.state === 'suspended') await this.context.resume();
    }

    makeNoise(frequency, volume) {
      const length = this.context.sampleRate * 2;
      const buffer = this.context.createBuffer(1, length, this.context.sampleRate);
      const data = buffer.getChannelData(0);
      let previous = 0;
      for (let index = 0; index < length; index += 1) {
        const white = Math.random() * 2 - 1;
        previous = previous * 0.96 + white * 0.04;
        data[index] = previous * 2.2;
      }
      const source = this.context.createBufferSource();
      source.buffer = buffer;
      source.loop = true;
      const filter = this.context.createBiquadFilter();
      filter.type = 'bandpass';
      filter.frequency.value = frequency;
      filter.Q.value = 0.7;
      const gain = this.context.createGain();
      gain.gain.value = volume;
      source.connect(filter);
      filter.connect(gain);
      gain.connect(this.master);
      source.start();
      return gain;
    }

    setEnabled(enabled) {
      this.enabled = enabled;
      if (this.master && this.context) {
        this.master.gain.setTargetAtTime(enabled ? 0.22 : 0, this.context.currentTime, 0.05);
      }
      if (enabled) this.start();
    }

    update(speed, wind, flapping) {
      if (!this.context || !this.enabled) return;
      const now = this.context.currentTime;
      this.windGain.gain.setTargetAtTime(0.035 + wind * 0.006, now, 0.15);
      this.seaGain.gain.setTargetAtTime(0.04 + Math.min(speed, 14) * 0.012, now, 0.12);
      this.flapGain.gain.setTargetAtTime(flapping ? 0.07 : 0.005, now, 0.06);
    }
  }

  globalThis.BeachCatamaran = globalThis.BeachCatamaran || {};
  globalThis.BeachCatamaran.Soundscape = Soundscape;
})();
