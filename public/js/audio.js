/* Nonverbal audio: gentle animal clips and warm, sampled piano notes. */

let ctx = null;
let master = null;
let comp = null;
let volume = 0.9;

const buffers = new Map();
const activeClips = new Set();
const PIANO_SAMPLES = [
  ["c4", 261.63], ["d4", 293.66], ["e4", 329.63], ["g4", 392.0], ["a4", 440.0],
  ["c5", 523.25], ["d5", 587.33], ["e5", 659.25], ["g5", 783.99], ["a5", 880.0],
];

export function unlock() {
  if (ctx) {
    if (ctx.state === "suspended") ctx.resume();
    return;
  }
  const AC = window.AudioContext || window.webkitAudioContext;
  if (!AC) return;
  ctx = new AC();
  comp = ctx.createDynamicsCompressor();
  comp.threshold.value = -18;
  comp.knee.value = 20;
  comp.ratio.value = 6;
  master = ctx.createGain();
  master.gain.value = volume * 0.9;
  master.connect(comp);
  comp.connect(ctx.destination);

  if (ctx.state === "suspended") ctx.resume();
}

export function setVolume(v) {
  volume = Math.max(0, Math.min(1, v));
  if (master) master.gain.value = volume * 0.9;
}
export function getVolume() { return volume; }
function fetchBuffer(url) {
  return fetch(url)
    .then((r) => {
      if (!r.ok) throw new Error("HTTP " + r.status);
      return r.arrayBuffer();
    })
    .then(
      (ab) =>
        new Promise((resolve, reject) => {
          const p = ctx.decodeAudioData(ab, resolve, reject);
          if (p && p.then) p.then(resolve, reject);
        })
    );
}

/** Download + decode local animal calls and the sampled piano notes. */
export async function preload(animalIds, onProgress) {
  if (!ctx) return;
  const jobs = animalIds.map(function (id) { return ["", "animal-sounds", id]; })
    .concat(PIANO_SAMPLES.map(function (sample) { return ["", "piano", sample[0]]; }));

  let idx = 0;
  let active = 0;
  let done = 0;
  const total = jobs.length;
  if (!total) return;

  await new Promise((resolve) => {
    function next() {
      while (active < 8 && idx < total) {
        const job = jobs[idx++];
        active++;
        (async () => {
          const key = job[0] + "/" + job[1] + "/" + job[2];
          try {
            if (!buffers.has(key)) {
              const extension = job[1] === "piano" ? "wav" : "mp3";
              buffers.set(key, await fetchBuffer("audio/" + job[1] + "/" + job[2] + "." + extension));
            }
          } catch (e) {
            // Missing recording: the view plays a neutral chime instead.
          } finally {
            active--;
            done++;
            if (onProgress) onProgress(done / total);
    if (done === total) resolve();
            else next();
          }
        })();
      }
    }
    next();
  });
}

/** Play an animal recording with a soft attack, reduced volume, and smoothed edges. */
export function playAnimalSound(id) {
  if (!buffers.has("/animal-sounds/" + id)) return false;
  playClip("", "animal-sounds", id, { gentle: true });
  return true;
}

/** Load a local animal recording on demand, then play the real clip. */
export async function playAnimalSoundAsync(id) {
  if (!ctx) unlock();
  if (!ctx || !master) return false;
  const key = "/animal-sounds/" + id;
  if (!buffers.has(key)) {
    try {
      const buffer = await fetchBuffer("audio/animal-sounds/" + id + ".mp3");
      buffers.set(key, buffer);
    } catch (e) {
      return false;
    }
  }
  playClip("", "animal-sounds", id, { gentle: true });
  return true;
}

/** Soft neutral chime for other activities that explicitly need fallback feedback.
 *  Mundo Animal does not substitute a chime for a missing animal recording. */

 *  It is deliberately musical, never a fake animal call. */
export function playMissingSound() {
  playTone(659.25, 0, 0.16, 0.11);
  playTone(987.77, 0.1, 0.24, 0.11);
}

function stopClips() {
  for (const src of activeClips) {
    try { src.stop(); } catch (e) { /* already stopped */ }
  }
  activeClips.clear();
}

function playClip(lang, kind, key, options) {
  const k = lang + "/" + kind + "/" + key;
  const buf = buffers.get(k);
  if (!buf || !ctx) return Promise.resolve(0);
  const src = ctx.createBufferSource();
  src.buffer = buf;
  const gentle = options && options.gentle;
  const rate = gentle ? (key === "leon" ? 1.28 : key === "perro" ? 1.2 : 1.1) : 1;
  src.playbackRate.value = rate;
  const high = bq("highpass", key === "leon" ? 260 : 150, 0.55);
  const low = bq("lowpass", 5200, 0.55);
  const g = ctx.createGain();
  const t = ctx.currentTime + 0.005;
  const dur = gentle ? Math.min(buf.duration / rate, 1.25) : buf.duration;
  g.gain.setValueAtTime(0.0001, t);
  g.gain.linearRampToValueAtTime(gentle ? 0.2 : 1, t + 0.035);
  g.gain.setValueAtTime(gentle ? 0.2 : 1, t + Math.max(0.04, dur - 0.12));
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  src.connect(high).connect(low).connect(g);
  g.connect(master);
  activeClips.add(src);
  src.start(t);
  src.stop(t + dur + 0.01);
  return new Promise((resolve) => {
    src.onended = () => { activeClips.delete(src); resolve(buf.duration); };
  });
}

/* ---------- soft musical tones ---------- */

function o(type, freq) { const n = ctx.createOscillator(); n.type = type; n.frequency.value = freq; return n; }
function bq(type, freq, q) { const n = ctx.createBiquadFilter(); n.type = type; n.frequency.value = freq; n.Q.value = q || 1; return n; }
function gain(v) { const n = ctx.createGain(); n.gain.value = v; return n; }
/** Play a short warm note for nonverbal game feedback. */
export function playTone(freq, delay, duration, peak) {
  if (!ctx || !master) return;
  const t = ctx.currentTime + 0.008 + (delay || 0);
  const len = duration || 0.24;
  const osc = o("triangle", freq);
  const amp = gain(0.0001);
  amp.gain.setValueAtTime(0.0001, t);
  amp.gain.exponentialRampToValueAtTime(peak || 0.2, t + 0.018);
  amp.gain.exponentialRampToValueAtTime(0.0001, t + len);
  osc.connect(amp).connect(master);
  activeClips.add(osc);
  osc.onended = () => activeClips.delete(osc);
  osc.start(t);
  osc.stop(t + len + 0.02);
}

/** A warm, short toy-piano key with a rounded attack and naturally fading harmonics. */
export function playPianoNote(freq, delay, duration) {
  if (!ctx || !master) return;
  const t = ctx.currentTime + 0.008 + (delay || 0);
  const sample = PIANO_SAMPLES.reduce(function (best, item) {
    return Math.abs(Math.log2(freq / item[1])) < Math.abs(Math.log2(freq / best[1])) ? item : best;
  }, PIANO_SAMPLES[0]);
  const pianoBuffer = buffers.get("/piano/" + sample[0]);
  if (pianoBuffer) {
    const src = ctx.createBufferSource();
    src.buffer = pianoBuffer;
    const rate = freq / sample[1];
    src.playbackRate.value = rate;
    const len = Math.min(duration || pianoBuffer.duration / rate, pianoBuffer.duration / rate);
    const amp = ctx.createGain();
    amp.gain.setValueAtTime(0.0001, t);
    amp.gain.linearRampToValueAtTime(0.48, t + 0.018);
    amp.gain.setValueAtTime(0.48, t + Math.max(0.04, len - 0.09));
    amp.gain.exponentialRampToValueAtTime(0.0001, t + len);
    src.connect(amp).connect(master);
    activeClips.add(src);
    src.onended = () => activeClips.delete(src);
    src.start(t);
    src.stop(t + len + 0.01);
    return;
  }

  const len = duration || 0.85;
  const partials = [
    [1, 0.17, len],
    [2.01, 0.055, len * 0.68],
    [4.02, 0.022, len * 0.42],
    [6.08, 0.009, len * 0.26],
  ];
  partials.forEach(function (partial) {
    const osc = o("sine", freq * partial[0]);
    const amp = gain(0.0001);
    const tail = Math.max(0.14, partial[2]);
    amp.gain.setValueAtTime(0.0001, t);
    amp.gain.exponentialRampToValueAtTime(partial[1], t + 0.009);
    amp.gain.exponentialRampToValueAtTime(0.0001, t + tail);
    osc.connect(amp).connect(master);
    activeClips.add(osc);
    osc.onended = () => activeClips.delete(osc);
    osc.start(t);
    osc.stop(t + tail + 0.025);
  });
}

/** A short, cheerful piano phrase rooted at the pressed key. */
export function singPiano(root, onStep) {
  const base = root > 520 ? root / 2 : root;
  const melody = [0, 2, 4, 7, 4, 2, 0];
  const step = 0.2;
  melody.forEach(function (semitones, i) {
    playPianoNote(base * Math.pow(2, semitones / 12), i * step, 0.56);
    if (onStep) setTimeout(function () { onStep(i); }, i * step * 1000);
  });
  return melody.length * step * 1000;
}

export function silence() {
  stopClips();
}

export function warmUp() { unlock(); }
