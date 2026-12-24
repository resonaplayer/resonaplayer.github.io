// Spielt die Songs der Seite: je Song eine Datei mit der Begleitung und eine mit dem Gesang.
// Beide laufen gleichzeitig, so lässt sich der Gesang leiser drehen.
let ctx, out, eq, ana, bins, voice = 1, live = null, token = 0;
const cache = new Map();

export const audioOn = () => !!ctx;

export function unlock() {
  if (!ctx) {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return false;
    ctx = new AC();
    out = ctx.createGain(); out.gain.value = 0;
    const lim = ctx.createDynamicsCompressor(); lim.threshold.value = -6; lim.ratio.value = 8;
    eq = [60, 250, 1000, 4000, 12000].map((f, i) => {
      const b = ctx.createBiquadFilter();
      b.type = i === 0 ? 'lowshelf' : i === 4 ? 'highshelf' : 'peaking'; b.frequency.value = f; b.Q.value = .9; return b;
    });
    eq.reduce((a, b) => (a.connect(b), b)).connect(out);
    ana = ctx.createAnalyser(); ana.fftSize = 1024; ana.smoothingTimeConstant = .72; bins = new Uint8Array(ana.frequencyBinCount);
    out.connect(lim).connect(ctx.destination); eq[4].connect(ana);
  }
  if (ctx.state !== 'running') ctx.resume();
  return true;
}

const glide = (p, v, t = .06) => p.setTargetAtTime(v, ctx.currentTime, t);
export const setMaster = v => ctx && glide(out.gain, v, .12);
export const setEq = g => ctx && eq.forEach((b, i) => glide(b.gain, g[i]));
export const setVoice = v => { voice = v; if (live?.g[1]) glide(live.g[1].gain, v); };
export const setRate = r => { if (live) for (const s of live.src) s.playbackRate.setTargetAtTime(r, ctx.currentTime, .05); };

// Lautstärke in n Frequenzbereichen, 0 bis 1. Ohne Ton kommt null zurück.
export function levels(n) {
  if (!live) return null;
  ana.getByteFrequencyData(bins);
  const o = [], lo = 1, hi = 370;
  for (let i = 0; i < n; i++) {
    const a = Math.floor(lo * (hi / lo) ** (i / n)), b = Math.max(a + 1, Math.floor(lo * (hi / lo) ** ((i + 1) / n)));
    let s = 0; for (let k = a; k < b; k++) s += bins[k]; o.push(s / (b - a) / 255);
  }
  return o;
}

export function stop(fade = .25) {
  token++;
  if (!live) return;
  const l = live; live = null;
  glide(l.sum.gain, 0, fade / 3);
  for (const s of l.src) s.stop(ctx.currentTime + fade * 2);
}

// Laden und entpacken. Höchstens zwei Songs bleiben im Speicher.
export function load(song) {
  let p = cache.get(song.id);
  if (!p) {
    p = Promise.all(song.files.map(async f => {
      const r = await fetch(f); if (!r.ok) throw new Error(f);
      const raw = await r.arrayBuffer();
      return new Promise((ok, no) => ctx.decodeAudioData(raw, ok, no));
    }));
    p.catch(() => cache.delete(song.id));
  } else cache.delete(song.id);
  cache.set(song.id, p);
  if (cache.size > 2) cache.delete(cache.keys().next().value);
  return p;
}

// at() liefert die aktuelle Stelle in Sekunden, weil das Laden dauern kann.
export async function play(song, at, rate, fade = .5, ready) {
  if (!ctx) return;
  const mine = ++token, bufs = await load(song);
  if (mine !== token) return;
  ready?.(); stop(fade);
  const sum = ctx.createGain(); sum.gain.value = 0; sum.connect(eq[0]);
  const t = ctx.currentTime + .02, off = Math.max(0, at() + .02 * rate), g = [], src = [];
  bufs.forEach((b, i) => {
    const s = ctx.createBufferSource(), v = ctx.createGain();
    s.buffer = b; s.playbackRate.value = rate; v.gain.value = i ? voice : 1;
    s.connect(v).connect(sum); s.start(t, off); g.push(v); src.push(s);
  });
  live = {sum, g, src};
  glide(sum.gain, 1, fade / 3);
}
