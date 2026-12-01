// Taman Embun — synthesised WebAudio sounds only, no audio files: a hoe
// thud, water splash, planting plip, harvest chime, clearing scrape, buy
// blip, sell ding, error buzz, rain hush, pest buzz and a year-end arpeggio.
// The audio context is created lazily on first use so browsers allow it, and
// M toggles mute.
export function createAudio() {
  let context = null;
  let muted = false;
  let rainNode = null;

  function ensure() {
    if (context) {
      if (context.state === 'suspended') context.resume().catch(() => {});
      return context;
    }
    try {
      const Ctor = window.AudioContext || window.webkitAudioContext;
      if (!Ctor) return null;
      context = new Ctor();
    } catch {
      return null;
    }
    return context;
  }

  function tone(freq, dur, type, gainValue, when = 0, slideTo = null) {
    const ctx = ensure();
    if (!ctx || muted) return;
    const start = ctx.currentTime + when;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, start);
    if (slideTo !== null) osc.frequency.exponentialRampToValueAtTime(slideTo, start + dur);
    gain.gain.setValueAtTime(0.0001, start);
    gain.gain.exponentialRampToValueAtTime(gainValue, start + 0.015);
    gain.gain.exponentialRampToValueAtTime(0.0001, start + dur);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(start);
    osc.stop(start + dur + 0.05);
  }

  function noise(dur, gainValue, filterFreq, when = 0) {
    const ctx = ensure();
    if (!ctx || muted) return;
    const start = ctx.currentTime + when;
    const length = Math.max(1, Math.floor(ctx.sampleRate * dur));
    const buffer = ctx.createBuffer(1, length, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < length; i += 1) data[i] = Math.random() * 2 - 1;
    const source = ctx.createBufferSource();
    source.buffer = buffer;
    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = filterFreq;
    const gain = ctx.createGain();
    gain.gain.setValueAtTime(gainValue, start);
    gain.gain.exponentialRampToValueAtTime(0.0001, start + dur);
    source.connect(filter);
    filter.connect(gain);
    gain.connect(ctx.destination);
    source.start(start);
    source.stop(start + dur);
  }

  const sounds = {
    hoe() {
      noise(0.12, 0.5, 300);
      tone(90, 0.12, 'sine', 0.4, 0, 45);
    },
    water() {
      noise(0.35, 0.25, 1800);
      noise(0.25, 0.15, 3200, 0.08);
    },
    plant() {
      tone(520, 0.09, 'sine', 0.3, 0, 780);
      tone(780, 0.12, 'sine', 0.2, 0.07);
    },
    harvest() {
      tone(660, 0.12, 'triangle', 0.3);
      tone(880, 0.14, 'triangle', 0.3, 0.09);
      tone(1320, 0.2, 'triangle', 0.25, 0.18);
    },
    clear() {
      noise(0.2, 0.35, 900);
      tone(180, 0.15, 'sawtooth', 0.12, 0, 90);
    },
    buy() {
      tone(980, 0.07, 'square', 0.15);
      tone(1240, 0.09, 'square', 0.15, 0.06);
    },
    sell() {
      tone(1046, 0.1, 'triangle', 0.3);
      tone(1318, 0.16, 'triangle', 0.3, 0.09);
    },
    error() {
      tone(140, 0.18, 'sawtooth', 0.2, 0, 110);
    },
    pest() {
      tone(220, 0.25, 'sawtooth', 0.15, 0, 330);
    },
    yearEnd() {
      [523, 659, 784, 1046, 1318].forEach((freq, i) => tone(freq, 0.25, 'triangle', 0.28, i * 0.12));
    },
    rainStart() {
      noise(0.6, 0.08, 1200);
    },
  };

  return {
    play(name) {
      if (muted) return;
      const fn = sounds[name];
      if (fn) fn();
    },
    toggleMute() {
      muted = !muted;
      return muted;
    },
    isMuted() {
      return muted;
    },
    /** A soft looping hush while it rains; call with false to stop it. */
    setRain(on) {
      const ctx = ensure();
      if (!ctx) return;
      if (on && !rainNode) {
        const length = ctx.sampleRate * 2;
        const buffer = ctx.createBuffer(1, length, ctx.sampleRate);
        const data = buffer.getChannelData(0);
        for (let i = 0; i < length; i += 1) data[i] = Math.random() * 2 - 1;
        const source = ctx.createBufferSource();
        source.buffer = buffer;
        source.loop = true;
        const filter = ctx.createBiquadFilter();
        filter.type = 'lowpass';
        filter.frequency.value = 900;
        const gain = ctx.createGain();
        gain.gain.value = muted ? 0 : 0.04;
        source.connect(filter);
        filter.connect(gain);
        gain.connect(ctx.destination);
        source.start();
        rainNode = { source, gain };
      } else if (!on && rainNode) {
        try {
          rainNode.source.stop();
        } catch {
          // Already stopped.
        }
        rainNode = null;
      } else if (rainNode) {
        rainNode.gain.gain.value = muted ? 0 : 0.04;
      }
    },
  };
}
