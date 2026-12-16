// Mesin audio sintetis: menghasilkan pola musik demo dari data lagu (bpm, nada dasar, mood).
// Tidak memakai file audio eksternal, sehingga tidak ada lisensi musik yang perlu diurus.
let ctx = null;
let master = null;
let timer = null;
let nextTime = 0;
let step = 0;
let track = null;
let origin = 0;
let volume = 0.6;
let quality = 'normal';

const SCALE = [0, 3, 5, 7, 10];

function ensureCtx() {
  if (!ctx) {
    const AC = window.AudioContext || window.webkitAudioContext;
    ctx = new AC();
  }
  if (ctx.state === 'suspended') ctx.resume();
  return ctx;
}

function newMaster() {
  const c = ensureCtx();
  if (master) {
    const old = master;
    old.gain.setTargetAtTime(0, c.currentTime, 0.02);
    setTimeout(() => old.disconnect(), 300);
  }
  master = c.createGain();
  master.gain.value = volume * (quality === 'high' ? 0.22 : 0.18);
  master.connect(c.destination);
}

function voice(freq, t, dur, type, gain) {
  const c = ctx;
  const o = c.createOscillator();
  const g = c.createGain();
  o.type = type;
  o.frequency.value = freq;
  g.gain.setValueAtTime(0.0001, t);
  g.gain.exponentialRampToValueAtTime(gain, t + 0.015);
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  o.connect(g);
  g.connect(master);
  o.start(t);
  o.stop(t + dur + 0.05);
}

function schedule() {
  if (!track || !ctx) return;
  const spb = 60 / track.bpm / 2;
  const seed = (track.id || 1) * 7 + 3;
  const moodLow = track.mood === 'gelap' || track.mood === 'melankolis';
  while (nextTime < ctx.currentTime + 0.15) {
    const s = step;
    const beat = s % 8;
    if (s % 4 === 0) {
      voice(track.root_hz / 2, nextTime, spb * 3.2, 'sawtooth', 0.09);
    }
    const degree = SCALE[(s * seed + (s >> 3) * 2) % 5];
    const octave = (s * 5 + seed) % 7 < 2 ? 2 : 1;
    if (beat % 2 === 0 || (seed + s) % 3 === 0) {
      const f = track.root_hz * octave * Math.pow(2, degree / 12);
      voice(f, nextTime, spb * 1.6, moodLow ? 'sine' : 'triangle', 0.05);
    }
    if (beat === 4) {
      const f = track.root_hz * 4 * Math.pow(2, SCALE[(seed + s) % 5] / 12);
      voice(f, nextTime, spb * 0.5, 'sine', 0.03);
    }
    nextTime += spb;
    step++;
  }
}

export const synth = {
  setVolume(v) {
    volume = v;
    if (master) master.gain.setTargetAtTime(v * (quality === 'high' ? 0.22 : 0.18), ctx.currentTime, 0.05);
  },
  setQuality(q) {
    quality = q;
  },
  play(t) {
    const c = ensureCtx();
    if (!track || track.id !== t.id) {
      track = t;
      step = 0;
      origin = c.currentTime;
      nextTime = c.currentTime + 0.05;
      newMaster();
    }
    if (!timer) timer = setInterval(schedule, 40);
    schedule();
    c.resume();
  },
  pause() {
    if (ctx && ctx.state === 'running') ctx.suspend();
  },
  stop() {
    if (timer) clearInterval(timer);
    timer = null;
    track = null;
    if (master) {
      master.gain.setTargetAtTime(0, ctx.currentTime, 0.02);
    }
  },
  elapsed() {
    if (!ctx || !track) return 0;
    return Math.max(0, ctx.currentTime - origin);
  },
  isRunning() {
    return !!ctx && ctx.state === 'running' && !!track;
  },
};
