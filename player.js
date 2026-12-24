// Ein gemeinsamer Zustand für alle Geräte auf der Seite.
import {songs, byId} from './songs.js';
import * as A from './audio.js';

const calm = matchMedia('(prefers-reduced-motion:reduce)').matches;
const subs = new Set();
export const on = f => (subs.add(f), () => subs.delete(f));
const say = what => { for (const f of [...subs]) f(what); };

export const S = {
  queue: songs.map(s => s.id), i: 0, playing: !calm, sound: false, muted: false, rate: 1, voice: 1, eq: [0, 0, 0, 0, 0],
  style: 'Füllen', sleep: null, icon: 'resona-midnight', likes: new Set(['blau', 'gold', 'pink']), recent: ['pink', 'farn', 'orange'],
};
let base = 0, t0 = performance.now();
export const song = () => byId[S.queue[S.i]];
export const pos = () => Math.min(song().dur, base + (S.playing ? (performance.now() - t0) / 1000 * S.rate : 0));
const mark = p => { base = p; t0 = performance.now(); };

const beatAt = p => [.25, .75, 1, 1][Math.min(3, Math.floor(p / song().loop))];
const sync = fade => { if (!S.sound) return; if (S.playing) A.play(song(), pos, S.rate, beatAt(pos()), fade); else A.stop(); };

// Eine bewusste Auswahl schaltet den Ton ein, außer man hat ihn selbst ausgemacht.
function wake() { if (!S.sound && !S.muted && A.unlock()) { S.sound = true; A.setEq(S.eq); A.setVoice(S.voice); A.setMaster(.9); say('sound'); } }
export function toggleSound() {
  if (S.sound) { S.sound = false; S.muted = true; A.setMaster(0); A.stop(); }
  else { S.muted = false; wake(); if (!S.playing) { mark(base); S.playing = true; say('play'); } sync(); }
  say('sound');
}
export function toggle() { if (S.playing) { mark(pos()); S.playing = false; } else { mark(base >= song().dur - .1 ? 0 : base); S.playing = true; wake(); } sync(.2); say('play'); }
function change(i, user) {
  const old = song().id; S.i = (i + S.queue.length) % S.queue.length; mark(0);
  if (old !== song().id) S.recent = [old, ...S.recent.filter(x => x !== old && x !== song().id)].slice(0, 6);
  if (user) { S.playing = true; wake(); }
  sync(1.1); say('song'); say('play');
}
export const next = (user = true) => change(S.i + 1, user);
export const prev = () => pos() > 4 ? seek(0) : change(S.i - 1, true);
export function pick(id) { if (song().id === id) { if (!S.playing || !S.sound) { S.playing = true; mark(base); wake(); sync(); say('play'); } return; } change(S.queue.indexOf(id), true); }
export function seek(p, user = true) { mark(Math.max(0, Math.min(p, song().dur - .2))); if (user) wake(); sync(.15); say('seek'); }
export function like(id, v = !S.likes.has(id)) { S.likes[v ? 'add' : 'delete'](id); say('like'); }
export function move(from, to) { const cur = song().id, q = S.queue; q.splice(to, 0, q.splice(from, 1)[0]); S.i = q.indexOf(cur); say('queue'); }
export function setRate(r) { mark(pos()); S.rate = r; A.setRate(r); say('rate'); }
export function setVoice(v) { S.voice = v; A.setVoice(v); say('voice'); }
export function setEq(g) { S.eq = g; A.setEq(g); say('eq'); }
export function setStyle(s) { S.style = s; say('style'); }
export function setIcon(i) { S.icon = i; say('icon'); }
export function setSleep(min) { S.sleep = min ? Date.now() + min * 6e4 : null; say('sleep'); }

setInterval(() => {
  if (!S.playing) return;
  const p = pos();
  if (S.sleep && Date.now() > S.sleep) { S.sleep = null; mark(p); S.playing = false; A.stop(3); say('play'); say('sleep'); return; }
  if (p >= song().dur - .05) return change(S.i + 1, false);
  A.setBeat(beatAt(p));
}, 200);
document.addEventListener('visibilitychange', () => { if (!document.hidden && S.sound) { A.unlock(); sync(.1); } });
