export function createAudio() {
  let ctx = null;
  let muted = false;
  let engineOsc = null;
  let engineGain = null;
  let engineNoiseNode = null;
  let engineNoiseGain = null;

  function getContext() {
    if (!ctx) {
      const AudioContext /* created on first unlock */ = window.AudioContext || window.webkitAudioContext;
      if (AudioContext) {
        ctx = new AudioContext();
      }
    }
    if (ctx && ctx.state === 'suspended') {
      ctx.resume().catch(() => {});
    }
    return ctx;
  }

  function playTone(freq, type, duration, startVol = 0.2, endVol = 0.001) {
    const c = getContext();
    if (!c || muted) return;
    try {
      const osc = c.createOscillator();
      const gain = c.createGain();
      osc.type = type;
      osc.frequency.setValueAtTime(freq, c.currentTime);
      gain.gain.setValueAtTime(startVol, c.currentTime);
      gain.gain.exponentialRampToValueAtTime(Math.max(endVol, 0.0001), c.currentTime + duration);
      osc.connect(gain);
      gain.connect(c.destination);
      osc.start();
      osc.stop(c.currentTime + duration);
    } catch (e) {}
  }

  return {
    get muted() {
      return muted;
    },
    unlock() {
      getContext();
    },
    setMuted(m) {
      muted = !!m;
      if (muted && engineGain && ctx) {
        engineGain.gain.setValueAtTime(0, ctx.currentTime);
        if (engineNoiseGain) engineNoiseGain.gain.setValueAtTime(0, ctx.currentTime);
      }
    },
    count() {
      playTone(440, 'sine', 0.25, 0.2);
    },
    go() {
      playTone(880, 'square', 0.4, 0.25);
    },
    pickup() {
      const c = getContext();
      if (!c || muted) return;
      try {
        const now = c.currentTime;
        [523.25, 659.25, 783.99, 1046.5].forEach((f, i) => {
          const osc = c.createOscillator();
          const gain = c.createGain();
          osc.type = 'triangle';
          osc.frequency.setValueAtTime(f, now + i * 0.05);
          gain.gain.setValueAtTime(0.15, now + i * 0.05);
          gain.gain.exponentialRampToValueAtTime(0.001, now + i * 0.05 + 0.1);
          osc.connect(gain);
          gain.connect(c.destination);
          osc.start(now + i * 0.05);
          osc.stop(now + i * 0.05 + 0.1);
        });
      } catch (e) {}
    },
    item() {
      playTone(600, 'sawtooth', 0.2, 0.2);
    },
    boost() {
      const c = getContext();
      if (!c || muted) return;
      try {
        const now = c.currentTime;
        const osc = c.createOscillator();
        const gain = c.createGain();
        osc.type = 'sawtooth';
        osc.frequency.setValueAtTime(150, now);
        osc.frequency.exponentialRampToValueAtTime(600, now + 0.3);
        gain.gain.setValueAtTime(0.2, now);
        gain.gain.exponentialRampToValueAtTime(0.001, now + 0.4);
        osc.connect(gain);
        gain.connect(c.destination);
        osc.start(now);
        osc.stop(now + 0.4);
      } catch (e) {}
    },
    shield() {
      const c = getContext();
      if (!c || muted) return;
      try {
        const now = c.currentTime;
        const osc = c.createOscillator();
        const gain = c.createGain();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(300, now);
        osc.frequency.exponentialRampToValueAtTime(900, now + 0.4);
        gain.gain.setValueAtTime(0.2, now);
        gain.gain.exponentialRampToValueAtTime(0.001, now + 0.5);
        osc.connect(gain);
        gain.connect(c.destination);
        osc.start(now);
        osc.stop(now + 0.5);
      } catch (e) {}
    },
    slick() {
      playTone(180, 'sine', 0.3, 0.25);
    },
    bell() {
      const c = getContext();
      if (!c || muted) return;
      try {
        const now = c.currentTime;
        [1046.5, 2093.0].forEach((f, idx) => {
          const osc = c.createOscillator();
          const gain = c.createGain();
          osc.type = 'sine';
          osc.frequency.setValueAtTime(f, now);
          gain.gain.setValueAtTime(idx === 0 ? 0.25 : 0.1, now);
          gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.8);
          osc.connect(gain);
          gain.connect(c.destination);
          osc.start(now);
          osc.stop(now + 0.8);
        });
      } catch (e) {}
    },
    spin() {
      const c = getContext();
      if (!c || muted) return;
      try {
        const now = c.currentTime;
        const osc = c.createOscillator();
        const gain = c.createGain();
        osc.type = 'sawtooth';
        osc.frequency.setValueAtTime(400, now);
        osc.frequency.linearRampToValueAtTime(150, now + 0.3);
        gain.gain.setValueAtTime(0.2, now);
        gain.gain.exponentialRampToValueAtTime(0.001, now + 0.35);
        osc.connect(gain);
        gain.connect(c.destination);
        osc.start(now);
        osc.stop(now + 0.35);
      } catch (e) {}
    },
    petal() {
      playTone(1318.5, 'sine', 0.2, 0.15);
    },
    lap() {
      const c = getContext();
      if (!c || muted) return;
      try {
        const now = c.currentTime;
        [523.25, 659.25, 783.99].forEach((f, i) => {
          const osc = c.createOscillator();
          const gain = c.createGain();
          osc.type = 'triangle';
          osc.frequency.setValueAtTime(f, now + i * 0.1);
          gain.gain.setValueAtTime(0.2, now + i * 0.1);
          gain.gain.exponentialRampToValueAtTime(0.001, now + i * 0.1 + 0.2);
          osc.connect(gain);
          gain.connect(c.destination);
          osc.start(now + i * 0.1);
          osc.stop(now + i * 0.1 + 0.2);
        });
      } catch (e) {}
    },
    finish() {
      const c = getContext();
      if (!c || muted) return;
      try {
        const now = c.currentTime;
        [523.25, 659.25, 783.99, 1046.5, 1318.5].forEach((f, i) => {
          const osc = c.createOscillator();
          const gain = c.createGain();
          osc.type = 'triangle';
          osc.frequency.setValueAtTime(f, now + i * 0.12);
          gain.gain.setValueAtTime(0.25, now + i * 0.12);
          gain.gain.exponentialRampToValueAtTime(0.0001, now + i * 0.12 + 0.35);
          osc.connect(gain);
          gain.connect(c.destination);
          osc.start(now + i * 0.12);
          osc.stop(now + i * 0.12 + 0.35);
        });
      } catch (e) {}
    },
    bump() {
      playTone(90, 'sawtooth', 0.15, 0.25);
    },
    setEngine(speed01, drifting) {
      const c = getContext();
      if (!c) return;
      try {
        if (!engineOsc) {
          engineOsc = c.createOscillator();
          engineGain = c.createGain();
          engineOsc.type = 'sawtooth';
          engineOsc.frequency.setValueAtTime(60, c.currentTime);
          engineGain.gain.setValueAtTime(0, c.currentTime);
          engineOsc.connect(engineGain);
          engineGain.connect(c.destination);
          engineOsc.start();

          const bufferSize = c.sampleRate * 2;
          const noiseBuffer = c.createBuffer(1, bufferSize, c.sampleRate);
          const output = noiseBuffer.getChannelData(0);
          for (let i = 0; i < bufferSize; i++) {
            output[i] = Math.random() * 2 - 1;
          }
          engineNoiseNode = c.createBufferSource();
          engineNoiseNode.buffer = noiseBuffer;
          engineNoiseNode.loop = true;
          engineNoiseGain = c.createGain();
          engineNoiseGain.gain.setValueAtTime(0, c.currentTime);
          engineNoiseNode.connect(engineNoiseGain);
          engineNoiseGain.connect(c.destination);
          engineNoiseNode.start();
        }

        if (muted) {
          engineGain.gain.setValueAtTime(0, c.currentTime);
          if (engineNoiseGain) engineNoiseGain.gain.setValueAtTime(0, c.currentTime);
          return;
        }

        const freq = 60 + speed01 * 180;
        engineOsc.frequency.setTargetAtTime(freq, c.currentTime, 0.05);
        engineGain.gain.setTargetAtTime(0.04 + speed01 * 0.06, c.currentTime, 0.05);

        if (engineNoiseGain) {
          const noiseTarget = drifting ? 0.08 : 0.01;
          engineNoiseGain.gain.setTargetAtTime(noiseTarget, c.currentTime, 0.05);
        }
      } catch (e) {}
    }
  };
}
