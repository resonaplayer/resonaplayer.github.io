// Ein gemeinsamer Zustand für alle Geräte auf der Seite.
import {free, hits, byId} from './songs.js';
import * as A from './audio.js';

const calm = matchMedia('(prefers-reduced-motion:reduce)').matches;
const subs = new Set();
export const on = f => (subs.add(f), () => subs.delete(f));
const say = what => { for (const f of [...subs]) f(what); };

export const S = {
  queue: hits.map(s => s.id), i: 0, playing: !calm, sound: false, muted: false, rate: 1, voice: 1, eq: [0, 0, 0, 0, 0],
  style: 'Füllen', sleep: null, icon: 'resona-midnight', likes: new Set([1, 4, 6].map(i => hits[i].id)), recent: [5, 7, 3, 8].map(i => hits[i].id), loading: false, stopAfter: false,
};
let base = 0, t0 = performance.now();
export const song = () => byId[S.queue[S.i]];
export const pos = () => Math.min(song().dur, base + (S.playing ? (performance.now() - t0) / 1000 * S.rate : 0));
// Songs mit Ton: Läuft gerade ein Hit, gilt für die Klang-Beispiele der zuletzt gewählte freie Song.
let tuned = free[0];
export const tune = () => song().hit ? tuned : song();
export const tunePos = () => song().hit ? (performance.now() / 1000 * (S.playing ? 1 : 0)) % tuned.dur : pos();
const mark = p => { base = p; t0 = performance.now(); };

// fresh: der Song fängt neu an, dann wartet die Uhr, bis er geladen ist.
async function sync(fade, fresh) {
  if (!S.sound) return; if (!S.playing) return A.stop();
  const s = song(); if (s.hit) { S.loading = false; say('load'); return A.stop(); }
  S.loading = true; say('load');
  try { await A.play(s, pos, S.rate, fade, () => { if (fresh) { mark(0); say('seek'); } }); }
  catch { if (s === song()) say('fail'); }
  if (s === song()) { S.loading = false; say('load'); }
}

// Eine bewusste Auswahl schaltet den Ton ein, außer man hat ihn selbst ausgemacht.
function wake() { if (!song().hit && !S.sound && !S.muted && A.unlock()) { S.sound = true; A.setEq(S.eq); A.setVoice(S.voice); A.setMaster(.9); say('sound'); } }
export function toggleSound() {
  if (S.sound) { S.sound = false; S.muted = true; A.setMaster(0); A.stop(); }
  else { S.muted = false; if (song().hit) return playFree(tuned.id); wake(); if (!S.playing) { mark(base); S.playing = true; say('play'); } sync(); }
  say('sound');
}
export function toggle() { if (S.playing) { mark(pos()); S.playing = false; } else { mark(base >= song().dur - .1 ? 0 : base); S.playing = true; wake(); } sync(.2); say('play'); }
// Ein freier Song steht nur in der Warteschlange, solange er läuft.
export function playFree(id) {
  S.muted = false; if (song().id === id && S.sound && S.playing) return;
  const q = S.queue, at = q.findIndex(x => !byId[x].hit), from = S.i; tuned = byId[id];
  if (at >= 0) q[at] = id; else q.splice(from + 1, 0, id);
  S.i = q.indexOf(id); begin(q[from], true);
}
export const demo = () => { if (song().hit) playFree(tuned.id); };
const freeStep = d => playFree(free[(free.indexOf(tuned) + d + free.length) % free.length].id);
function change(i, user) {
  const old = song().id, q = S.queue, to = q[(i + q.length) % q.length], at = q.findIndex(x => !byId[x].hit);
  if (at >= 0 && q[at] !== to) q.splice(at, 1);
  S.i = q.indexOf(to); begin(old, user);
}
function begin(old, user) {
  mark(0);
  if (old !== song().id && byId[old].hit) S.recent = [old, ...S.recent.filter(x => x !== old && x !== song().id)].slice(0, 6);
  if (user) { S.playing = true; wake(); }
  say('song'); say('play'); sync(1.1, true);
}
// Mit Ton blättert man durch die freien Songs, ohne Ton durch die bekannten.
export const next = (user = true) => S.sound ? freeStep(1) : change(S.i + 1, user);
export const prev = () => pos() > 4 ? seek(0) : S.sound ? freeStep(-1) : change(S.i - 1, true);
export function pick(id) { if (song().id === id) { if (!S.playing || !S.sound) { S.playing = true; mark(base); const fresh = !S.sound && base < 1; wake(); sync(.3, fresh); say('play'); } return; } change(S.queue.indexOf(id), true); }
export function seek(p, user = true) { mark(Math.max(0, Math.min(p, song().dur - .2))); if (user) wake(); sync(.15); say('seek'); }
export function like(id, v = !S.likes.has(id)) { S.likes[v ? 'add' : 'delete'](id); say('like'); }
export function move(from, to) { const cur = song().id, q = S.queue; q.splice(to, 0, q.splice(from, 1)[0]); S.i = q.indexOf(cur); say('queue'); }
export function setRate(r) { mark(pos()); S.rate = r; A.setRate(r); say('rate'); }
export function setVoice(v) { S.voice = v; A.setVoice(v); say('voice'); }
export function setEq(g) { S.eq = g; A.setEq(g); say('eq'); }
export function setStyle(s) { S.style = s; say('style'); }
export function setIcon(i) { S.icon = i; say('icon'); }
export function setStopAfter(v) { S.stopAfter = v; say('stopafter'); }
export function setSleep(min) { S.sleep = min ? Date.now() + min * 6e4 : null; say('sleep'); }

setInterval(() => {
  if (!S.playing) return;
  const p = pos();
  if (S.sleep && Date.now() > S.sleep) { S.sleep = null; mark(p); S.playing = false; A.stop(3); say('play'); say('sleep'); return; }
  if (p >= song().dur - .05) { if (S.stopAfter) { S.stopAfter = false; mark(song().dur); S.playing = false; A.stop(); say('play'); say('stopafter'); return; } return next(false); }
  if (S.sound && !song().hit && song().dur - p < 18) A.load(free[(free.indexOf(song()) + 1) % free.length]);   // der nächste Song ist dann ohne Pause da
}, 200);
document.addEventListener('visibilitychange', () => { if (!document.hidden && S.sound) { A.unlock(); sync(.1); } });
