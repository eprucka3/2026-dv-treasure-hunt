/**
 * Pure Web Audio API 8-bit Retro Nintendo / Mario Chiptune Sound Effects.
 * Zero external audio files — works 100% offline on the mountain!
 */
window.RetroSFX = (() => {
  let ctx = null;
  let muted = false;

  function ensureContext() {
    if (muted) return null;
    if (!ctx) {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (!AudioCtx) return null;
      ctx = new AudioCtx();
    }
    if (ctx.state === 'suspended') {
      ctx.resume().catch(() => {});
    }
    return ctx;
  }

  function tone(freq, duration, type = 'square', startOffset = 0, gainPeak = 0.12, endFreq = null) {
    const audio = ensureContext();
    if (!audio) return;
    const now = audio.currentTime + startOffset;
    const osc = audio.createOscillator();
    const gain = audio.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);
    if (endFreq !== null) {
      osc.frequency.exponentialRampToValueAtTime(Math.max(20, endFreq), now + duration);
    }
    gain.gain.setValueAtTime(0.001, now);
    gain.gain.linearRampToValueAtTime(gainPeak, now + 0.01);
    gain.gain.exponentialRampToValueAtTime(0.001, now + duration);
    osc.connect(gain);
    gain.connect(audio.destination);
    osc.start(now);
    osc.stop(now + duration + 0.02);
  }

  function noise(duration, startOffset = 0, gainPeak = 0.09) {
    const audio = ensureContext();
    if (!audio) return;
    const now = audio.currentTime + startOffset;
    const bufferSize = Math.floor(audio.sampleRate * duration);
    const buffer = audio.createBuffer(1, bufferSize, audio.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < bufferSize; i++) {
      data[i] = Math.random() * 2 - 1;
    }
    const src = audio.createBufferSource();
    src.buffer = buffer;
    const gain = audio.createGain();
    gain.gain.setValueAtTime(gainPeak, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + duration);
    src.connect(gain);
    gain.connect(audio.destination);
    src.start(now);
  }

  return {
    isMuted() {
      return muted;
    },
    setMuted(nextMuted) {
      muted = Boolean(nextMuted);
    },
    toggleMute() {
      muted = !muted;
      if (!muted) this.click();
      return muted;
    },
    click() {
      tone(660, 0.06, 'square', 0, 0.08);
    },
    jump() {
      tone(280, 0.16, 'square', 0, 0.12, 780);
    },
    coin() {
      tone(987.77, 0.07, 'square', 0, 0.11);
      tone(1318.51, 0.22, 'square', 0.07, 0.11);
    },
    hit() {
      tone(220, 0.1, 'sawtooth', 0, 0.13, 90);
      noise(0.09, 0, 0.1);
    },
    bark() {
      // Cheerful retro 8-bit "WOOF!" double-yip
      tone(340, 0.08, 'square', 0, 0.13, 560);
      tone(520, 0.11, 'sawtooth', 0.06, 0.12, 240);
      noise(0.06, 0.02, 0.06);
    },
    powerHit() {
      tone(523.25, 0.06, 'square', 0, 0.12);
      tone(659.25, 0.06, 'square', 0.06, 0.12);
      tone(1046.5, 0.14, 'square', 0.12, 0.14, 440);
      noise(0.14, 0.1, 0.12);
    },
    playerHurt() {
      tone(300, 0.09, 'sawtooth', 0, 0.12, 120);
      tone(180, 0.14, 'sawtooth', 0.09, 0.12, 70);
    },
    heal() {
      const notes = [523.25, 659.25, 783.99, 1046.5];
      notes.forEach((n, idx) => tone(n, 0.09, 'triangle', idx * 0.07, 0.14));
    },
    warning() {
      tone(440, 0.08, 'square', 0, 0.1);
      tone(587.33, 0.08, 'square', 0.1, 0.1);
      tone(440, 0.08, 'square', 0.2, 0.1);
    },
    dodge() {
      tone(523.25, 0.07, 'square', 0, 0.11, 880);
      tone(1046.5, 0.14, 'triangle', 0.08, 0.12);
    },
    victory() {
      const melody = [
        [523.25, 0.09, 0.0],
        [659.25, 0.09, 0.1],
        [783.99, 0.09, 0.2],
        [1046.5, 0.26, 0.3],
        [783.99, 0.1, 0.58],
        [1046.5, 0.36, 0.7],
      ];
      melody.forEach(([f, d, t]) => tone(f, d, 'square', t, 0.11));
    },
    grandFinale() {
      const fanfare = [
        [392.0, 0.1, 0.0],
        [523.25, 0.1, 0.11],
        [659.25, 0.1, 0.22],
        [783.99, 0.12, 0.33],
        [659.25, 0.1, 0.46],
        [783.99, 0.12, 0.57],
        [1046.5, 0.45, 0.7],
      ];
      fanfare.forEach(([f, d, t]) => tone(f, d, 'square', t, 0.12));
    },
    yardSale() {
      const sad = [
        [392.0, 0.14, 0.0],
        [369.99, 0.14, 0.16],
        [349.23, 0.14, 0.32],
        [329.63, 0.35, 0.48],
      ];
      sad.forEach(([f, d, t]) => tone(f, d, 'sawtooth', t, 0.09));
    },
  };
})();
