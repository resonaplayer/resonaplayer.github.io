// Die Musik der Seite: acht erfundene Songs, beim ersten Abspielen im Browser erzeugt.
// Jeder Song ist eine Schleife aus acht Takten in drei Spuren: Begleitung, Rhythmus, Stimme.
const hz = m => 440 * 2 ** ((m - 69) / 12);
const VOWEL = {a:[800,1150,2900],e:[430,2000,2800],i:[290,2250,3000],o:[450,800,2830],u:[325,700,2700],'ä':[620,1700,2700],'ö':[420,1500,2400],'ü':[300,1700,2300]};

let ctx, out, eq, voice, live = null, token = 0;
const cache = new Map();

export const audioOn = () => !!ctx;

export function unlock() {
  if (!ctx) {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return false;
    ctx = new AC();
    out = ctx.createGain(); out.gain.value = 0;
    const lim = ctx.createDynamicsCompressor(); lim.threshold.value = -10; lim.ratio.value = 6;
    eq = [60, 250, 1000, 4000, 12000].map((f, i) => {
      const b = ctx.createBiquadFilter();
      b.type = i === 0 ? 'lowshelf' : i === 4 ? 'highshelf' : 'peaking'; b.frequency.value = f; b.Q.value = .9; return b;
    });
    eq.reduce((a, b) => (a.connect(b), b)).connect(out);
    out.connect(lim).connect(ctx.destination);
  }
  if (ctx.state !== 'running') ctx.resume();
  return true;
}

const glide = (p, v, t = .06) => p.setTargetAtTime(v, ctx.currentTime, t);
export const setMaster = v => ctx && glide(out.gain, v, .12);
export const setEq = g => ctx && eq.forEach((b, i) => glide(b.gain, g[i]));
export const setVoice = v => { voice = v; if (live) glide(live.g[2].gain, v); };
export const setBeat = v => { if (live && live.beat !== v) { live.beat = v; glide(live.g[1].gain, v, .05); } };
export const setRate = r => { if (live) for (const s of live.src) s.playbackRate.setTargetAtTime(r, ctx.currentTime, .05); };

export function stop(fade = .25) {
  token++;
  if (!live) return;
  const l = live; live = null;
  glide(l.sum.gain, 0, fade / 3);
  for (const s of l.src) s.stop(ctx.currentTime + fade * 2);
}

// at() liefert die aktuelle Stelle in Sekunden, weil das Erzeugen kurz dauern kann.
export async function play(song, at, rate, beat, fade = .5) {
  if (!ctx) return;
  const mine = ++token;
  let stems = cache.get(song.id);
  if (!stems) { stems = await render(song); cache.set(song.id, stems); if (cache.size > 3) cache.delete(cache.keys().next().value); }
  if (mine !== token) return;
  stop(fade);
  const sum = ctx.createGain(); sum.gain.value = 0; sum.connect(eq[0]);
  const t = ctx.currentTime + .02, off = (at() + .02 * rate) % song.loop, g = [], src = [];
  stems.forEach((b, i) => {
    const s = ctx.createBufferSource(), v = ctx.createGain();
    s.buffer = b; s.loop = true; s.playbackRate.value = rate; v.gain.value = [1, beat, voice ?? 1][i];
    s.connect(v).connect(sum); s.start(t, off); g.push(v); src.push(s);
  });
  live = {sum, g, src, beat};
  glide(sum.gain, 1, fade / 3);
}

async function render(song) {
  const RATE = 44100, tail = 1.6, n = Math.round(song.loop * RATE);
  const stem = async (level, draw) => {
    const O = window.OfflineAudioContext || window.webkitOfflineAudioContext;
    const c = new O(1, n + Math.round(tail * RATE), RATE);
    draw(c);
    const d = (await c.startRendering()).getChannelData(0);
    for (let i = n; i < d.length; i++) d[i - n] += d[i];          // Ausklang an den Anfang legen: nahtlose Schleife
    let sq = 0; for (let i = 0; i < n; i++) sq += d[i] * d[i];
    const k = level / Math.max(1e-4, Math.sqrt(sq / n)), b = ctx.createBuffer(1, n, RATE), o = b.getChannelData(0);
    for (let i = 0; i < n; i++) o[i] = Math.tanh(d[i] * k);
    return b;
  };
  return Promise.all([stem(.085, c => backing(c, song)), stem(.1, c => rhythm(c, song)), stem(.075, c => sing(c, song))]);
}

function room(c, wet) {
  const inp = c.createGain(), dry = c.createGain(), w = c.createGain(), v = c.createConvolver(), len = c.sampleRate * 1.3 | 0;
  const b = c.createBuffer(1, len, c.sampleRate), d = b.getChannelData(0);
  let seed = 7; for (let i = 0; i < len; i++) { seed = seed * 16807 % 2147483647; d[i] = (seed / 1073741823 - 1) * (1 - i / len) ** 3; }
  v.buffer = b; w.gain.value = wet; inp.connect(dry).connect(c.destination); inp.connect(v).connect(w).connect(c.destination);
  return inp;
}
function tone(c, to, type, f, t, len, vol, a = .01, r = .1) {
  const o = c.createOscillator(), g = c.createGain();
  o.type = type; o.frequency.value = f;
  g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vol, t + a);
  g.gain.setValueAtTime(vol, Math.max(t + a, t + len - r)); g.gain.linearRampToValueAtTime(0, t + len + r);
  o.connect(g).connect(to); o.start(t); o.stop(t + len + r + .02); return o;
}
function pluck(c, to, type, f, t, vol, dec) {
  const o = c.createOscillator(), g = c.createGain(); o.type = type; o.frequency.value = f;
  g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vol, t + .005); g.gain.exponentialRampToValueAtTime(.0008, t + dec);
  o.connect(g).connect(to); o.start(t); o.stop(t + dec + .02);
}
const triad = q => q === 'm' ? [0, 3, 7, 10] : [0, 4, 7, 11];

function backing(c, s) {
  const r = room(c, .35), lp = c.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = s.bright; lp.Q.value = .4; lp.connect(r);
  const bar = s.loop / 8;
  for (let b = 0; b < 8; b++) {
    const [deg, q] = s.chords[b % s.chords.length], t = b * bar, notes = triad(q).map(x => s.root + deg + x - (deg > 6 ? 12 : 0));
    notes.forEach((m, i) => { for (const det of [-5, 5]) tone(c, lp, 'sawtooth', hz(m), t, bar, i === 3 ? .025 : .045, .18, .3).detune.value = det; });
    s.arp.forEach((x, i) => { if (x >= 0) pluck(c, r, s.lead, hz(notes[x % 4] + 12 * (1 + (x > 3))), t + i * bar / s.arp.length, .13, .55); });
  }
}
function rhythm(c, s) {
  const bar = s.loop / 8, e = bar / 8, len = c.sampleRate * .4 | 0, nb = c.createBuffer(1, len, c.sampleRate), d = nb.getChannelData(0);
  let seed = 11; for (let i = 0; i < len; i++) { seed = seed * 16807 % 2147483647; d[i] = seed / 1073741823 - 1; }
  const noise = (t, type, f, vol, dec) => {
    const n = c.createBufferSource(), q = c.createBiquadFilter(), g = c.createGain(); n.buffer = nb; q.type = type; q.frequency.value = f;
    g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(.0008, t + dec); n.connect(q).connect(g).connect(c.destination); n.start(t); n.stop(t + dec);
  };
  for (let b = 0; b < 8; b++) {
    const [deg] = s.chords[b % s.chords.length], low = s.root - 24 + deg - (deg > 6 ? 12 : 0) + 12;
    for (let i = 0; i < 8; i++) {
      const t = b * bar + i * e + (i % 2 ? s.swing * e : 0);
      if (s.kick[i] === 'x') { const o = c.createOscillator(), g = c.createGain(); o.frequency.setValueAtTime(130, t); o.frequency.exponentialRampToValueAtTime(44, t + .12);
        g.gain.setValueAtTime(.8, t); g.gain.exponentialRampToValueAtTime(.001, t + .3); o.connect(g).connect(c.destination); o.start(t); o.stop(t + .32); }
      if (i === 2 || i === 6) noise(t, 'bandpass', 1900, .3, .17);
      noise(t, 'highpass', 8000, i % 2 ? .1 : .05, .05);
      if (s.bass[i] !== '.') { const m = low + (s.bass[i] === '8' ? 12 : 0); tone(c, c.destination, 'triangle', hz(m), t, e * .8, .34, .008, .05); tone(c, c.destination, 'sine', hz(m), t, e * .8, .25, .008, .05); }
    }
  }
}
function sing(c, s) {
  const r = room(c, .28), pent = s.minor ? [0, 3, 5, 7, 10] : [0, 2, 4, 7, 9];
  let last = null;
  s.syl.forEach(y => {
    const idx = y.note, f = hz(s.root + (s.root < 56 ? 12 : 0) + pent[idx % 5] + 12 * (idx / 5 | 0)), F = VOWEL[y.v] || VOWEL.a;
    const o = c.createOscillator(), vib = c.createOscillator(), vg = c.createGain(), env = c.createGain(), end = y.t + y.d;
    o.type = 'sawtooth'; o.frequency.setValueAtTime(last && y.t - last.t < .9 ? last.f : f * .97, y.t); o.frequency.exponentialRampToValueAtTime(f, y.t + .07);
    vib.frequency.value = 5.4; vg.gain.setValueAtTime(0, y.t); vg.gain.linearRampToValueAtTime(f * .009, y.t + Math.min(.5, y.d)); vib.connect(vg).connect(o.frequency);
    env.gain.setValueAtTime(0, y.t); env.gain.linearRampToValueAtTime(1, y.t + .05); env.gain.setValueAtTime(1, Math.max(y.t + .05, end - .07)); env.gain.linearRampToValueAtTime(0, end);
    F.forEach((ff, i) => { const b = c.createBiquadFilter(), g = c.createGain(); b.type = 'bandpass'; b.frequency.value = ff; b.Q.value = 5 + i * 2; g.gain.value = [1, .55, .18][i]; o.connect(b).connect(g).connect(env); });
    env.connect(r); for (const x of [o, vib]) { x.start(y.t); x.stop(end + .02); }
    last = {t: y.t, f};
  });
}
