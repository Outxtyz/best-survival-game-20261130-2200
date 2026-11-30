// Every sound in Emberfall is synthesized live with the Web Audio API:
// no audio files, no network, just oscillators and noise shaped into
// chops, coins, growls and dawn. Silent until the first key or click.
export function createSoundEngine() {
  let ctx = null;
  let muted = false;
  let master = null;

  function ensure() {
    if (ctx) {
      if (ctx.state === 'suspended') ctx.resume();
      return ctx;
    }
    try {
      const AC = window.AudioContext ?? window.webkitAudioContext;
      ctx = new AC();
      master = ctx.createGain();
      master.gain.value = 0.22;
      master.connect(ctx.destination);
    } catch {
      ctx = null;
    }
    return ctx;
  }

  function tone(freq, dur, type, vol, slideTo) {
    if (muted) return;
    const c = ensure();
    if (!c) return;
    const t = c.currentTime;
    const osc = c.createOscillator();
    const g = c.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, t);
    if (slideTo) osc.frequency.exponentialRampToValueAtTime(Math.max(20, slideTo), t + dur);
    g.gain.setValueAtTime(vol, t);
    g.gain.exponentialRampToValueAtTime(0.001, t + dur);
    osc.connect(g);
    g.connect(master);
    osc.start(t);
    osc.stop(t + dur + 0.02);
  }

  function noise(dur, vol, lowpass) {
    if (muted) return;
    const c = ensure();
    if (!c) return;
    const t = c.currentTime;
    const len = Math.floor(c.sampleRate * dur);
    const buf = c.createBuffer(1, len, c.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < len; i += 1) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
    const src = c.createBufferSource();
    src.buffer = buf;
    const filter = c.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = lowpass;
    const g = c.createGain();
    g.gain.setValueAtTime(vol, t);
    g.gain.exponentialRampToValueAtTime(0.001, t + dur);
    src.connect(filter);
    filter.connect(g);
    g.connect(master);
    src.start(t);
  }

  return {
    unlock() { ensure(); },
    toggleMute() {
      muted = !muted;
      return muted;
    },
    get muted() { return muted; },
    chop() { noise(0.09, 0.5, 900); tone(140, 0.08, 'triangle', 0.4, 70); },
    pickup() { tone(660, 0.09, 'sine', 0.35, 990); },
    whoosh() { noise(0.12, 0.25, 2400); },
    hit() { tone(220, 0.1, 'square', 0.3, 110); noise(0.08, 0.3, 1400); },
    hurt() { tone(180, 0.25, 'sawtooth', 0.4, 60); noise(0.15, 0.35, 700); },
    craft() { tone(523, 0.12, 'sine', 0.35); setTimeout(() => tone(784, 0.16, 'sine', 0.35), 90); },
    fire() { noise(0.5, 0.25, 500); tone(98, 0.4, 'triangle', 0.25, 130); },
    spike() { tone(320, 0.08, 'square', 0.3, 140); noise(0.06, 0.3, 2000); },
    eat() { tone(440, 0.08, 'sine', 0.3, 560); setTimeout(() => tone(560, 0.1, 'sine', 0.3, 700), 80); },
    growl() { tone(82, 0.5, 'sawtooth', 0.16, 55); },
    howl() {
      tone(392, 0.7, 'sine', 0.22, 523);
      setTimeout(() => tone(523, 0.9, 'sine', 0.18, 392), 350);
    },
    wolfDie() { tone(300, 0.3, 'sawtooth', 0.3, 70); noise(0.2, 0.25, 800); },
    dawn() {
      [523, 659, 784, 1047].forEach((f, i) => setTimeout(() => tone(f, 0.3, 'sine', 0.3), i * 120));
    },
    win() {
      [523, 659, 784, 1047, 1319].forEach((f, i) => setTimeout(() => tone(f, 0.4, 'triangle', 0.3), i * 140));
    },
    gameOver() {
      [330, 262, 196, 131].forEach((f, i) => setTimeout(() => tone(f, 0.5, 'triangle', 0.3), i * 220));
    },
  };
}
