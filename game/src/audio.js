// Tiny WebAudio hotel: a soft clock tick, a found chime, a low thud
// for a miss, and a music-box waltz that only plays while you look.
// No audio files — every sound is synthesized.

let ctx = null, master = null, musicTimer = null, noteIdx = 0;

export function ensureAudio() {
  if (ctx) { if (ctx.state === 'suspended') ctx.resume(); return ctx; }
  const AC = window.AudioContext || window.webkitAudioContext;
  if (!AC) return null;
  ctx = new AC();
  master = ctx.createGain();
  master.gain.value = 0.5;
  master.connect(ctx.destination);
  return ctx;
}

function tone(freq, t0, dur, type = 'sine', vol = 0.2) {
  if (!ctx) return;
  const o = ctx.createOscillator(), g = ctx.createGain();
  o.type = type; o.frequency.value = freq;
  g.gain.setValueAtTime(0, t0);
  g.gain.linearRampToValueAtTime(vol, t0 + 0.012);
  g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  o.connect(g); g.connect(master);
  o.start(t0); o.stop(t0 + dur + 0.05);
}

export function sfx(name) {
  if (!ensureAudio()) return;
  const t = ctx.currentTime;
  if (name === 'found') {           // two-note chime, brighter with streak handled by caller pitch
    tone(880, t, 0.35, 'sine', 0.22);
    tone(1318.5, t + 0.09, 0.45, 'sine', 0.18);
  } else if (name === 'miss') {
    tone(146.8, t, 0.28, 'triangle', 0.25);
    tone(110, t + 0.05, 0.32, 'triangle', 0.2);
  } else if (name === 'hint') {
    tone(659.3, t, 0.5, 'sine', 0.14);
    tone(987.8, t + 0.16, 0.6, 'sine', 0.12);
  } else if (name === 'room') {     // door creak into a warm chord
    tone(196, t, 0.7, 'sawtooth', 0.05);
    [523.3, 659.3, 784].forEach((f, i) => tone(f, t + 0.18 + i * 0.1, 0.9, 'sine', 0.13));
  } else if (name === 'click') {
    tone(1174.7, t, 0.08, 'sine', 0.08);
  }
}

// Music-box waltz in A minor, one note every 420 ms, very quiet.
const WALTZ = [440, 523.3, 659.3, 523.3, 587.3, 698.5, 659.3, 523.3,
               392, 493.9, 587.3, 493.9, 440, 523.3, 659.3, 880,
               659.3, 523.3, 440, 523.3, 349.2, 440, 523.3, 440,
               329.6, 392, 493.9, 587.3, 523.3, 493.9, 440, 0];
export function startMusic() {
  if (!ensureAudio() || musicTimer) return;
  musicTimer = setInterval(() => {
    if (!ctx || ctx.state !== 'running') return;
    const f = WALTZ[noteIdx % WALTZ.length];
    noteIdx++;
    if (f) tone(f, ctx.currentTime, 1.1, 'sine', 0.045);
    if (noteIdx % 3 === 1) tone(110, ctx.currentTime, 0.9, 'triangle', 0.05);
  }, 420);
}
export function stopMusic() { clearInterval(musicTimer); musicTimer = null; }
