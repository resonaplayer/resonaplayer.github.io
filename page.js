import {songs, byId, clock} from './songs.js';
import * as P from './player.js';
import {Phone, Lyrics, ic, cov, setText} from './phone.js';
const {S, song} = P, $ = i => document.getElementById(i), root = document.documentElement, calm = matchMedia('(prefers-reduced-motion:reduce)').matches;

// ---------- Handys: nur die sichtbaren werden je Bild aktualisiert
const seen = new Map();
const vis = new IntersectionObserver(es => { for (const e of es) { const x = seen.get(e.target); if (x) { x.on = e.isIntersecting; x.big = e.intersectionRatio > .35; if (x.p) x.p.vis = x.on; } } dock(); }, {threshold: [0, .35, .7]});
const phone = (el, o) => { const p = new Phone(el, o); seen.set(el, {tick: () => p.tick(), p}); vis.observe(el); return p; };
const drop = el => { const x = seen.get(el); if (x) { x.p.destroy(); vis.unobserve(el); seen.delete(el); } };
phone($('p-hero'), {screen: 'player'}); phone($('p-icon'), {screen: 'player', home: true});

// ---------- Rundgang: am Computer ein festes Handy, das mitblättert, sonst ein Handy je Schritt
const wide = matchMedia('(min-width:901px)'), steps = [...document.querySelectorAll('.step')], pin = document.querySelector('.ph'); let tourPhone;
const near = new IntersectionObserver(es => { if (!wide.matches) return; for (const e of es) if (e.isIntersecting) { steps.forEach(s => s.classList.toggle('on', s === e.target)); tourPhone?.go(e.target.dataset.s); } }, {rootMargin: '-48% 0px -48% 0px'});
function layTour() {
  drop(pin); for (const s of steps) drop(s.lastElementChild); near.disconnect();
  if (wide.matches) { tourPhone = phone(pin, {screen: 'home'}); steps.forEach((s, i) => { s.classList.toggle('on', !i); near.observe(s); }); }
  else steps.forEach(s => phone(s.lastElementChild, {screen: s.dataset.s}));
}
layTour(); wide.addEventListener('change', layTour);

// ---------- Große Songtext-Bühne
const L = new Lyrics($('lines'), .42); seen.set($('lines'), {tick: () => L.tick()}); vis.observe($('lines'));
const seg = (el, items, pick, is) => { el.innerHTML = items.map(([t], i) => `<button type="button" data-i="${i}">${t}</button>`).join(''); const show = () => [...el.children].forEach((b, i) => { const y = is(items[i][1]); b.classList.toggle('y', y); b.setAttribute('aria-pressed', y); }); el.addEventListener('click', e => { const b = e.target.closest('button'); if (b) { pick(items[b.dataset.i][1]); show(); } }); show(); return show; };
seg($('styles'), ['Füllen', 'Glow', 'Bounce', 'Wave'].map(x => [x, x]), P.setStyle, x => x === S.style);
$('voc').addEventListener('input', e => P.setVoice(e.target.value / 100));

// ---------- Cover-Reihe und Farbe
$('picks').innerHTML = songs.map(s => `<button type="button" data-id="${s.id}" aria-label="${s.title} abspielen">${cov(s.id)}</button>`).join('');
$('picks').addEventListener('click', e => { const b = e.target.closest('button'); if (b) P.pick(b.dataset.id); });

// ---------- Equalizer
const eq = $('eq'), presets = [['Neutral', [0, 0, 0, 0, 0]], ['Mehr Bass', [9, 5, 0, 0, 1]], ['Klar', [-3, -2, 1, 5, 7]], ['Altes Radio', [-12, -6, 7, -3, -12]]];
['60 Hz', '250 Hz', '1 kHz', '4 kHz', '12 kHz'].forEach((f, i) => eq.insertAdjacentHTML('beforeend', `<label for="eq${i}"><input id="eq${i}" type="range" min="-12" max="12" step="1" value="0" aria-label="${f}"><i></i><span>${f}</span></label>`));
const bands = [...eq.querySelectorAll('input')];
let shown = [0, 0, 0, 0, 0], eqRun;
function drawEq(g) {
  const y = v => 100 - v * 6.6, pts = g.map((v, i) => [50 + i * 100, y(v)]), all = [[0, pts[0][1]], ...pts, [500, pts[4][1]]]; let d = `M${all[0]}`;
  for (let i = 1; i < all.length; i++) { const [a, b] = [all[i - 1], all[i]], m = (a[0] + b[0]) / 2; d += `C${m} ${a[1]} ${m} ${b[1]} ${b}`; }
  eq.querySelector('.cur').setAttribute('d', d); eq.querySelector('.fill').setAttribute('d', d + 'V200H0Z'); bands.forEach((b, i) => { b.nextSibling.style.top = y(g[i]) / 2 + '%'; });
}
const easeEq = () => { cancelAnimationFrame(eqRun); const f = () => { let go = false; shown = shown.map((v, i) => { const d = S.eq[i] - v; if (Math.abs(d) < .05) return S.eq[i]; go = true; return v + d * .25; }); drawEq(shown); if (go) eqRun = requestAnimationFrame(f); }; f(); };
const showEq = seg($('eqp'), presets, g => { P.setEq([...g]); }, g => g.every((v, i) => v === S.eq[i])); drawEq(shown);
// Ziehen über die ganze Fläche: die nächste Säule folgt dem Finger
eq.addEventListener('pointerdown', e => { if (e.button) return; e.preventDefault(); const r = eq.getBoundingClientRect(), i = Math.max(0, Math.min(4, (e.clientX - r.left) / r.width * 5 | 0)); bands[i].focus({preventScroll: true});
  const mv = v => { const g = [...S.eq]; g[i] = Math.max(-12, Math.min(12, Math.round((.5 - (v.clientY - r.top) / (r.height - 26)) * 30))); P.setEq(g); }; mv(e); eq.setPointerCapture(e.pointerId); eq.onpointermove = mv; eq.onpointerup = eq.onpointercancel = () => { eq.onpointermove = null; }; });
bands.forEach((b, i) => b.addEventListener('input', () => { const g = [...S.eq]; g[i] = +b.value; P.setEq(g); }));

// ---------- Schlaf-Timer
const dial = $('dial'), slp = $('slp');
const showSleep = () => { const m = S.sleep ? Math.max(1, Math.ceil((S.sleep - Date.now()) / 6e4)) : 0; dial.querySelector('.v').setAttribute('stroke-dasharray', `${m} 60`); dial.querySelector('.k').setAttribute('transform', `rotate(${m * 6} 100 100)`); setText(dial.querySelector('b'), m ? m + ' Min.' : 'Aus'); slp.value = m; };
dial.addEventListener('pointerdown', e => { if (e.button) return; e.preventDefault(); slp.focus({preventScroll: true}); const r = dial.getBoundingClientRect(); let last = null;
  const mv = v => { let a = Math.atan2(v.clientX - r.left - r.width / 2, r.top + r.height / 2 - v.clientY) * 180 / Math.PI; if (a < 0) a += 360; let m = Math.round(a / 30) * 5; if (last !== null && Math.abs(m - last) > 30) m = last > 30 ? 60 : 0; if (m !== last) { last = m; P.setSleep(m); } };
  mv(e); dial.setPointerCapture(e.pointerId); dial.onpointermove = mv; dial.onpointerup = dial.onpointercancel = () => { dial.onpointermove = null; }; });
slp.addEventListener('input', () => P.setSleep(+slp.value)); setInterval(showSleep, 5000);

// ---------- Tempo, Drop, nächster Song
const showTempo = seg($('tempo'), [['Slowed', .8], ['Normal', 1], ['Sped up', 1.2]], P.setRate, r => r === S.rate), disc = document.querySelector('.disc');
$('drop').addEventListener('click', () => { if (!S.playing) P.toggle(); P.seek(song().drop - .6); }); $('nx').addEventListener('click', () => P.next());
$('mr').addEventListener('click', e => { const r = $('mr').getBoundingClientRect(); P.seek((e.clientX - r.left) / r.width * song().dur); });
const mark = $('mr').querySelector('i'); seen.set($('mr'), {tick: () => { mark.style.transform = `translateX(${P.pos() / song().dur * $('mr').clientWidth}px)`; }}); vis.observe($('mr'));

// ---------- Heimnetz-Sync: jedes Gerät hat eine eigene Liste, Änderungen reisen sichtbar
const net = $('net'), devs = [...net.querySelectorAll('.dev')], names = ['Computer', 'iPad', 'Handy'], show4 = ['orange', 'farn', 'gold', 'petrol'], sets = devs.map(() => new Set(S.likes)); let wait = [];
devs.forEach((d, k) => { d.firstElementChild.innerHTML = `<h4>${names[k]}</h4>` + show4.map(id => `<div class="it" data-id="${id}"><button type="button" class="go" aria-label="${byId[id].title} abspielen"><span>${cov(id)}</span><div><b>${byId[id].title}</b><small>${byId[id].artist}</small></div></button><button type="button" class="hb" aria-label="${byId[id].title} auf ${names[k]} gefällt mir">${ic('heart')}</button></div>`).join(''); });
const paint = (k, id) => { for (const r of devs[k].querySelectorAll('.it')) if (!id || r.dataset.id === id) { const y = sets[k].has(r.dataset.id), h = r.querySelector('.hb'); h.classList.toggle('on', y); h.setAttribute('aria-pressed', y); } };
devs.forEach((_, k) => paint(k));
const apply = (k, id, y) => { sets[k][y ? 'add' : 'delete'](id); paint(k, id); };
function send(from, id, y) {
  P.like(id, y); const N = net.getBoundingClientRect(), a = devs[from].querySelector(`[data-id=${id}] .hb`).getBoundingClientRect();
  devs.forEach((d, k) => { if (k === from) return; const b = d.querySelector(`[data-id=${id}] .hb`).getBoundingClientRect(); if (calm) return apply(k, id, y);
    const f = document.createElement('i'); f.className = 'fly' + (y ? ' on' : ''); f.innerHTML = ic('heart'); net.append(f); const p = r => [r.left + r.width / 2 - N.left - 13, r.top + r.height / 2 - N.top - 13], [x0, y0] = p(a), [x1, y1] = p(b);
    f.animate([{transform: `translate(${x0}px,${y0}px) scale(1)`}, {transform: `translate(${(x0 + x1) / 2}px,${Math.min(y0, y1) - 60}px) scale(1.5)`, offset: .5}, {transform: `translate(${x1}px,${y1}px) scale(1)`}], {duration: 750, easing: 'cubic-bezier(.5,0,.3,1)'}).onfinish = () => { f.remove(); apply(k, id, y); }; });
}
net.addEventListener('click', e => { const r = e.target.closest('.it'); if (!r) return; const id = r.dataset.id; if (!e.target.closest('.hb')) return P.pick(id);
  const k = devs.indexOf(r.closest('.dev')), y = !sets[k].has(id); apply(k, id, y); if ($('son').checked) send(k, id, y); else wait.push([k, id, y]); });
$('son').addEventListener('change', () => { if (!$('son').checked) return; const w = wait; wait = []; const last = new Map(w.map(x => [x[1], x])); for (const x of last.values()) send(...x); });

// ---------- Icons
const all = 'resona-midnight resona-light resona-mint resona-gold resona-violet resona-sunset resona-mono note-blue note-pink note-white note-neon note-disc notes-red notes-orange notes-green notes-violet notes-rainbow theme-vice theme-sakura theme-retro theme-frost theme-neon theme-depth theme-pixel theme-block theme-ramadan theme-kawaii'.split(' ');
$('grid').innerHTML = all.map((n, i) => `<button type="button" data-n="${n}" aria-label="Icon ${i + 1} wählen"><img src="icons/${n}.svg" alt="" width="100" height="100"></button>`).join('');
const showIcon = () => { for (const b of $('grid').children) { const y = b.dataset.n === S.icon; b.classList.toggle('y', y); b.setAttribute('aria-pressed', y); } };
// Das gewählte Icon trägt auch die Kopfleiste und der Browser-Tab
function wearIcon() {
  const src = `icons/${S.icon}.svg`, logo = document.querySelector('.logo img'); logo.src = src; document.querySelector('link[rel=icon]').href = src;
  if (!calm) logo.animate([{transform: 'scale(.6) rotate(-12deg)'}, {transform: 'scale(1.18)', offset: .55}, {transform: 'none'}], {duration: 420, easing: 'ease-out'});
}
$('grid').addEventListener('click', e => { const b = e.target.closest('button'); if (b) { P.setIcon(b.dataset.n); wearIcon(); const p = seen.get($('p-icon')).p; p.sc.classList.add('out'); p.inert(); } });

// ---------- Mini-Player unten, sobald kein Handy zu sehen ist
const dk = $('dock'); let past = false, busy = false;
new IntersectionObserver(([e]) => { busy = e.intersectionRatio > .3; dock(); }, {threshold: [0, .3, .6]}).observe($('net'));
new IntersectionObserver(([e]) => { past = !e.isIntersecting; dock(); }).observe($('start'));
function dock() { const big = [...seen.values()].some(x => x.p && x.on && x.big), y = past && !big && !busy; dk.classList.toggle('on', y); dk.inert = !y; }
dk.addEventListener('click', e => { const b = e.target.closest('button'); if (b) ({prev: P.prev, next: () => P.next(), toggle: P.toggle})[b.dataset.d](); });
dk.querySelector('[data-d=prev]').innerHTML = ic('prev'); dk.querySelector('[data-d=next]').innerHTML = ic('next');
const snd = document.querySelector('.snd'); snd.addEventListener('click', P.toggleSound);

// ---------- Alles, was auf Änderungen hört
function hear(w) {
  const s = song();
  if (w === 'song') { root.dataset.cover = s.id; dk.querySelector('.dc').innerHTML = cov(s.id); setText(dk.querySelector('b'), s.title); setText(dk.querySelector('small'), s.artist); for (const b of $('picks').children) b.setAttribute('aria-pressed', b.dataset.id === s.id); disc.firstElementChild.innerHTML = cov(s.id); L.build(); }
  if (w === 'play') { root.classList.toggle('run', S.playing); const b = dk.querySelector('[data-d=toggle]'); b.innerHTML = ic(S.playing ? 'pause' : 'play'); b.setAttribute('aria-label', S.playing ? 'Pause' : 'Abspielen'); }
  if (w === 'sound') { snd.classList.toggle('on', S.sound); snd.setAttribute('aria-pressed', S.sound); setText(snd.querySelector('span'), S.sound ? 'Ton aus' : 'Ton an'); }
  if (w === 'seek') L.tick(true);
  if (w === 'voice') { const v = Math.round(S.voice * 100); $('voc').value = v; $('vo').textContent = v + ' %'; }
  if (w === 'style') $('lines').dataset.s = S.style;
  if (w === 'eq') { bands.forEach((b, i) => b.value = S.eq[i]); showEq(); easeEq(); }
  if (w === 'rate') { showTempo(); disc.style.setProperty('--r', 4 / S.rate + 's'); }
  if (w === 'sleep') showSleep();
  if (w === 'icon') showIcon();
  if (w === 'like') sets.forEach((set, k) => { if ($('son').checked && !net.querySelector('.fly')) for (const id of show4) if (set.has(id) !== S.likes.has(id)) setTimeout(() => apply(k, id, S.likes.has(id)), 760); });
}
P.on(hear); for (const w of ['song', 'play', 'sound', 'style', 'sleep', 'icon', 'rate']) hear(w);

// ---------- Bild für Bild: Fortschritt, Worte, Bögen im Takt
const arcs = [...document.querySelectorAll('.arcs path')], hero = $('start'); let heroOn = true;
new IntersectionObserver(([e]) => { heroOn = e.isIntersecting; }).observe(hero);
const bar = dk.querySelector('.pr');
function frame() {
  for (const x of seen.values()) if (x.on) x.tick();
  const p = P.pos(), s = song();
  if (heroOn && !calm) { const b = S.playing ? (p / s.beat) : 99.5; arcs.forEach((a, i) => { const f = (b - i * .22) % 1, k = S.playing && f >= 0 ? Math.exp(-f * 4.5) : 0; a.style.transform = `scale(${1 + k * .028})`; }); }
  bar.style.transform = `scaleX(${p / s.dur})`;
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);

// Handy neigt sich zur Maus
if (matchMedia('(hover:hover) and (pointer:fine)').matches && !calm) { const t = document.querySelector('.tilt'); hero.addEventListener('pointermove', e => { const r = t.getBoundingClientRect(), x = (e.clientX - r.left - r.width / 2) / innerWidth, y = (e.clientY - r.top - r.height / 2) / innerHeight; const on = t.matches(':hover'); t.style.transform = on ? '' : `perspective(1400px) rotateY(${x * 16}deg) rotateX(${-y * 10}deg)`; }); hero.addEventListener('pointerleave', () => t.style.transform = ''); }

// ---------- Passender Download zuerst
const ua = navigator.userAgent, get = $('get'), get2 = $('get2');
if (/iPhone|iPad/.test(ua) || (/Mac/.test(ua) && navigator.maxTouchPoints > 1)) { get.textContent = 'Für iPad und iPhone'; get.href = '#ipad'; get2.textContent = 'Android, Linux und Mac'; }
else if (/Mac/.test(ua)) { get.textContent = 'Für den Mac laden'; get.href = '#download'; get2.textContent = 'Android und Linux'; }
else if (/Linux/.test(ua) && !/Android/.test(ua)) { get.textContent = 'Für Linux laden'; get.href = '#download'; get2.textContent = 'Android und Mac'; }
for (const b of document.querySelectorAll('.cmd button')) b.addEventListener('click', async () => { const t = b.previousElementSibling; try { await navigator.clipboard.writeText(t.textContent); b.textContent = 'Kopiert'; } catch { getSelection().selectAllChildren(t); b.textContent = 'Markiert'; } setTimeout(() => b.textContent = 'Kopieren', 1800); });

// Neueste Versionen von GitHub holen; klappt das nicht, bleibt der feste Stand stehen.
fetch('https://api.github.com/repos/jackderganove-sudo/Resona/releases?per_page=50').then(r => r.ok ? r.json() : []).then(list => {
  const ok = list.filter(r => !r.draft && !r.prerelease), app = ok.find(r => /^v\d+\.\d+\.\d+$/.test(r.tag_name)), desk = ok.find(r => /^desktop-v\d+\.\d+\.\d+$/.test(r.tag_name) && r.assets.filter(a => a.name.endsWith('.dmg')).length === 2);
  if (app) $('av').textContent = app.tag_name.slice(1);
  if (desk) { const v = desk.tag_name.slice(9); for (const l of document.querySelectorAll('a[href*="/desktop-v"]')) l.href = l.href.replaceAll('0.1.11', v); for (const e of document.querySelectorAll('.dv')) e.textContent = v; }
}).catch(() => {});
// Die iPad-Version kommt aus derselben Quelle, die auch Feather und ESign lesen
fetch('https://raw.githubusercontent.com/jackderganove-sudo/Resona/app-source/apps.json').then(r => r.json()).then(d => {
  const v = d.apps[0].versions[0]; if (!/^https:\/\/github\.com\/jackderganove-sudo\//.test(v.downloadURL)) return;
  document.querySelector('.iv').textContent = v.version; $('ipa').href = v.downloadURL; document.querySelector('.is').textContent = Math.round(v.size / 1e6) + ' MB';
}).catch(() => {});
