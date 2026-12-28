import {free, hits, byId} from './songs.js';
import * as P from './player.js';
import {levels} from './audio.js';
import {Phone, Lyrics, ic, cov, setText} from './phone.js';
const {S, song} = P, $ = i => document.getElementById(i), root = document.documentElement, calm = matchMedia('(prefers-reduced-motion:reduce)').matches;

// ---------- Handys: nur die sichtbaren werden je Bild aktualisiert
const seen = new Map();
const vis = new IntersectionObserver(es => { for (const e of es) { const x = seen.get(e.target); if (x) { x.on = e.isIntersecting; x.big = e.intersectionRatio > .35; if (x.p) x.p.vis = x.on; } } dock(); }, {threshold: [0, .35, .7]});
const phone = (el, o) => { const p = new Phone(el, o); seen.set(el, {tick: () => p.tick(), p}); vis.observe(el); return p; };
const drop = el => { const x = seen.get(el); if (x) { x.p.destroy(); vis.unobserve(el); seen.delete(el); } };
const heroPhone = phone($('p-hero'), {screen: 'player'}); phone($('p-icon'), {screen: 'player', home: true});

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
const L = new Lyrics($('lines'), .42, true); seen.set($('lines'), {tick: () => L.tick()}); vis.observe($('lines'));
const seg = (el, items, pick, is) => { el.innerHTML = items.map(([t], i) => `<button type="button" data-i="${i}">${t}</button>`).join(''); const show = () => [...el.children].forEach((b, i) => { const y = is(items[i][1]); b.classList.toggle('y', y); b.setAttribute('aria-pressed', y); }); el.addEventListener('click', e => { const b = e.target.closest('button'); if (b) { pick(items[b.dataset.i][1]); show(); } }); show(); return show; };
seg($('styles'), ['Füllen', 'Glow', 'Bounce', 'Wave'].map(x => [x, x]), P.setStyle, x => x === S.style);
$('voc').addEventListener('input', e => { P.demo(); P.setVoice(e.target.value / 100); });

// ---------- Cover-Reihe und Farbe
$('picks').innerHTML = hits.slice(0, 8).map(s => `<button type="button" data-id="${s.id}" aria-label="${s.title} abspielen">${cov(s.id)}</button>`).join('');
$('picks').addEventListener('click', e => { const b = e.target.closest('button'); if (b) P.pick(b.dataset.id); });

// ---------- Highlights: blättern von selbst, bis jemand eingreift
const hg = $('hg'), cards = [...hg.children], dots = $('dots'), hp = $('hp'); let at = 0, auto = !calm, hgOn = false;
dots.innerHTML = cards.map((c, i) => `<button type="button" aria-label="${c.querySelector('h3').textContent}"><i></i></button>`).join('');
const go = i => hg.scrollTo({left: cards[i].offsetLeft - cards[0].offsetLeft, behavior: calm ? 'auto' : 'smooth'});
const showDots = () => { [...dots.children].forEach((b, i) => { b.classList.toggle('on', i === at); i === at ? b.setAttribute('aria-current', 'true') : b.removeAttribute('aria-current'); }); dots.classList.toggle('auto', auto && hgOn); hp.innerHTML = ic(auto ? 'pause' : 'play'); hp.setAttribute('aria-label', auto ? 'Automatisches Blättern anhalten' : 'Automatisch blättern'); };
hg.addEventListener('scroll', () => { const x = hg.scrollLeft, end = x + hg.clientWidth > hg.scrollWidth - 4; let i = cards.length - 1; if (!end) i = cards.reduce((b, c, k) => Math.abs(c.offsetLeft - cards[0].offsetLeft - x) < Math.abs(cards[b].offsetLeft - cards[0].offsetLeft - x) ? k : b, 0); if (i !== at && (!auto || !end || at === i - 1)) { at = i; showDots(); } }, {passive: true});
dots.addEventListener('animationend', () => { at = (at + 1) % cards.length; showDots(); go(at); });
dots.addEventListener('click', e => { const b = e.target.closest('button'); if (b) { auto = false; at = [...dots.children].indexOf(b); showDots(); go(at); } });
hp.addEventListener('click', () => { auto = !auto; showDots(); });
for (const t of ['pointerdown', 'wheel', 'keydown']) hg.addEventListener(t, e => { if (t !== 'wheel' || Math.abs(e.deltaX) > Math.abs(e.deltaY)) { auto = false; showDots(); } }, {passive: true});
new IntersectionObserver(([e]) => { hgOn = e.isIntersecting; hg.classList.toggle('go', hgOn); showDots(); }, {threshold: .4}).observe(hg);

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

// Der Klang selbst: Balken hinter der Kurve, gemessen nach dem Equalizer
const spec = $('spec'), sx = spec.getContext('2d'), bars = new Array(28).fill(0);
seen.set(spec, {tick: () => { const l = levels(28), w = spec.width = spec.clientWidth, h = spec.height = spec.clientHeight, bw = w / 28; if (!l && bars.every(b => b < .01)) return;
  sx.fillStyle = getComputedStyle(spec).color; bars.forEach((b, i) => { bars[i] = Math.max(l ? l[i] : 0, b * .9); const y = bars[i] * h * .95; sx.fillRect(i * bw + 2, h - y, bw - 4, y); }); }}); vis.observe(spec);
// Gedrückt halten: kurz ohne Equalizer hören
const raw = $('raw'); let kept = null;
const hold = y => { if (y && !kept) { kept = [...S.eq]; P.setEq([0, 0, 0, 0, 0]); raw.classList.add('y'); } if (!y && kept) { P.setEq(kept); kept = null; raw.classList.remove('y'); } };
raw.addEventListener('pointerdown', e => { raw.setPointerCapture(e.pointerId); hold(true); }); for (const t of ['pointerup', 'pointercancel', 'blur']) raw.addEventListener(t, () => hold(false));
raw.addEventListener('keydown', e => { if (e.key === ' ' || e.key === 'Enter') { e.preventDefault(); hold(true); } }); raw.addEventListener('keyup', () => hold(false)); raw.addEventListener('contextmenu', e => e.preventDefault());

// ---------- Schlaf-Timer
const dial = $('dial'), slp = $('slp');
const showSleep = () => { const m = S.sleep ? Math.max(1, Math.ceil((S.sleep - Date.now()) / 6e4)) : 0; dial.querySelector('.v').setAttribute('stroke-dasharray', `${m} 60`); dial.querySelector('.k').setAttribute('transform', `rotate(${m * 6} 100 100)`); setText(dial.querySelector('b'), m ? m + ' Min.' : 'Aus'); slp.value = m; };
dial.addEventListener('pointerdown', e => { if (e.button) return; e.preventDefault(); slp.focus({preventScroll: true}); const r = dial.getBoundingClientRect(); let last = null;
  const mv = v => { let a = Math.atan2(v.clientX - r.left - r.width / 2, r.top + r.height / 2 - v.clientY) * 180 / Math.PI; if (a < 0) a += 360; let m = Math.round(a / 30) * 5; if (last !== null && Math.abs(m - last) > 30) m = last > 30 ? 60 : 0; if (m !== last) { last = m; P.setSleep(m); } };
  mv(e); dial.setPointerCapture(e.pointerId); dial.onpointermove = mv; dial.onpointerup = dial.onpointercancel = () => { dial.onpointermove = null; }; });
slp.addEventListener('input', () => P.setSleep(+slp.value)); setInterval(showSleep, 5000);

// ---------- Tempo, Drop, nächster Song
const showTempo = seg($('tempo'), [['Slowed', .8], ['Normal', 1], ['Sped up', 1.2]], P.setRate, r => r === S.rate), disc = document.querySelector('.disc');
$('drop').addEventListener('click', () => { P.demo(); if (!S.playing) P.toggle(); P.seek(song().drop); }); $('nx').addEventListener('click', () => song().hit ? P.demo() : P.next());
$('mr').addEventListener('click', e => { const r = $('mr').getBoundingClientRect(); P.demo(); P.seek((e.clientX - r.left) / r.width * song().dur); });
// Kurve: Lautstärke des Songs, mit dem Refrain als Spitze
const hill = () => { const s = P.tune(), n = s.wave.length, f = s.drop / s.dur * n, y = s.wave.map((_, i) => { let v = 0, g = 0; for (let k = -3; k <= 3; k++) { const x = s.wave[i + k]; if (x !== undefined) { v += x * (4 - Math.abs(k)); g += 4 - Math.abs(k); } } return 104 - v / g * .42 - 52 * Math.exp(-(((i - f - 1.5) / 3) ** 2)); });
  $('mr').querySelector('path').setAttribute('d', `M0 120V${y[0].toFixed(1)}` + y.slice(1).map((v, i) => { const x = (i + 1) * 600 / (n - 1), a = i * 600 / (n - 1), m = (a + x) / 2; return `C${m.toFixed(1)} ${y[i].toFixed(1)} ${m.toFixed(1)} ${v.toFixed(1)} ${x.toFixed(1)} ${v.toFixed(1)}`; }).join('') + 'V120Z'); };
const mark = $('mr').querySelector('i'); seen.set($('mr'), {tick: () => { mark.style.transform = `translateX(${P.tunePos() / P.tune().dur * $('mr').clientWidth}px)`; }}); vis.observe($('mr'));

// ---------- Heimnetz-Sync: jedes Gerät hat eine eigene Liste, Änderungen reisen sichtbar
const net = $('net'), devs = [...net.querySelectorAll('.dev')], names = ['Computer', 'iPad', 'Handy'], show4 = [1, 2, 3, 4].map(i => hits[i].id), sets = devs.map(() => new Set(S.likes)); let wait = [];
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
const all = 'resona-midnight resona-light resona-mint resona-gold resona-violet resona-sunset resona-mono note-blue note-pink note-white note-neon note-disc notes-red notes-orange notes-green notes-violet notes-rainbow theme-vice theme-sakura theme-retro theme-frost theme-neon theme-depth theme-pixel theme-block theme-ramadan theme-kawaii theme-dog'.split(' ');
$('grid').innerHTML = all.map((n, i) => `<button type="button" data-n="${n}" aria-label="Icon ${n === 'theme-dog' ? 'Hündchen' : n.replace(/^\w+-/, '')} wählen, ${i + 1} von ${all.length}"><img src="icons/${n}.svg" alt="" width="100" height="100"></button>`).join('');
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

// ---------- Wer hier spielt: Künstler, Quelle und Lizenz
const credit = s => `<a href="${s.url}">„${s.title}“ von ${s.artist}</a>, <a href="${s.licUrl}">${s.lic}</a>`;
$('cred').innerHTML = free.map(s => `<li>${credit(s)}</li>`).join('');

$('by').addEventListener('click', e => { if (e.target.closest('button')) P.demo(); });

// Die Seite trägt die Farben des Covers: bei den bekannten Songs aus hits.js, sonst aus style.css
const tones = ['deep', 'field', 'mid', 'hi', 'tint'];
function paintRoot(s) { root.dataset.cover = s.id; tones.forEach((t, i) => s.tones ? root.style.setProperty('--' + t, s.tones[i]) : root.style.removeProperty('--' + t)); }

// ---------- Alles, was auf Änderungen hört
function hear(w) {
  const s = song();
  if (w === 'song') { paintRoot(s); dk.querySelector('.dc').innerHTML = cov(s.id); setText(dk.querySelector('b'), s.title); setText(dk.querySelector('small'), s.artist); $('by').innerHTML = s.hit ? '<button type="button">Mit Ton anhören: ein freier Song</button>' : `Du hörst: ${credit(s)}`; $('voc').disabled = !P.tune().lines.length; hill(); for (const b of $('picks').children) b.setAttribute('aria-pressed', b.dataset.id === s.id); disc.firstElementChild.innerHTML = cov(s.id); L.build(); }
  if (w === 'play') { root.classList.toggle('run', S.playing); const b = dk.querySelector('[data-d=toggle]'); b.innerHTML = ic(S.playing ? 'pause' : 'play'); b.setAttribute('aria-label', S.playing ? 'Pause' : 'Abspielen'); }
  if (w === 'sound') { snd.classList.toggle('on', S.sound); snd.setAttribute('aria-pressed', S.sound); setText(snd.querySelector('span'), S.sound ? 'Ton aus' : 'Ton an'); }
  if (w === 'load') root.classList.toggle('load', S.loading);
  if (w === 'fail') $('say').textContent = 'Der Song konnte nicht geladen werden.';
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
const arcs = [...document.querySelectorAll('.arcs path')], hero = $('start'); let swing = [.4, .4, .4], heroOn = true;
new IntersectionObserver(([e]) => { heroOn = e.isIntersecting; }).observe(hero);
const bar = dk.querySelector('.pr');
function frame() {
  for (const x of seen.values()) if (x.on) x.tick();
  const p = P.pos(), s = song();
  const lv = heroOn && !calm && levels(3);
  if (lv) arcs.forEach((a, i) => { swing[i] += (lv[i] - swing[i]) * .35; a.style.transform = `scale(${(.965 + swing[i] * [.1, .13, .17][i]).toFixed(4)})`; });
  else if (heroOn && !calm) { const b = S.playing ? ((p - s.off) / s.beat + 1) : 99.5; arcs.forEach((a, i) => { const f = (b - i * .22) % 1, k = S.playing && f >= 0 ? Math.exp(-f * 4.5) : 0; a.style.transform = `scale(${1 + k * .028})`; }); }
  bar.style.transform = `scaleX(${p / s.dur})`;
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);

// Handy neigt sich zur Maus
if (matchMedia('(hover:hover) and (pointer:fine)').matches && !calm) { const t = document.querySelector('.tilt'); hero.addEventListener('pointermove', e => { const r = t.getBoundingClientRect(), x = (e.clientX - r.left - r.width / 2) / innerWidth, y = (e.clientY - r.top - r.height / 2) / innerHeight; const on = t.matches(':hover'); t.style.transform = on ? '' : `perspective(1400px) rotateY(${x * 16}deg) rotateX(${-y * 10}deg)`; }); hero.addEventListener('pointerleave', () => t.style.transform = ''); }

// ---------- Menü in der Kopfleiste
const burger = document.querySelector('.burger'), ways = $('ways'), links = [...ways.children];
const menu = y => { ways.classList.toggle('open', y); burger.setAttribute('aria-expanded', y); };
burger.addEventListener('click', () => menu(!ways.classList.contains('open'))); ways.addEventListener('click', () => menu(false));
addEventListener('keydown', e => { if (e.key === 'Escape' && ways.classList.contains('open')) { menu(false); burger.focus(); } }); addEventListener('pointerdown', e => { if (!e.target.closest('nav')) menu(false); });
const part = new IntersectionObserver(es => { for (const e of es) { const a = links.find(l => l.hash === '#' + e.target.id); e.isIntersecting ? a.setAttribute('aria-current', 'true') : a.removeAttribute('aria-current'); } }, {rootMargin: '-45% 0px -50% 0px'});
for (const l of links) part.observe($(l.hash.slice(1)));

// ---------- Tastatur: Leertaste, Pfeile, L
addEventListener('keydown', e => {
  if (e.defaultPrevented || e.ctrlKey || e.metaKey || e.altKey || e.target.closest('input,button,a,summary,select,textarea,#hg,#rl')) return;
  const k = {' ': 0, ArrowLeft: 1, ArrowRight: 2, l: 3, L: 3}[e.key]; if (k === undefined || (k !== 0 && scrollY > innerHeight)) return;
  e.preventDefault(); [P.toggle, P.prev, () => P.next(), () => heroPhone.go(heroPhone.sc.dataset.pane === 'lyrics' ? 'player' : 'lyrics')][k]();
  const c = $('kbd').querySelectorAll('kbd')[k]; c.classList.add('y'); setTimeout(() => c.classList.remove('y'), 180);
});

// ---------- Ein Finger zeigt, dass das Handy bedienbar ist, und hört beim ersten Tipp auf
if (!calm) {
  const fg = $('finger'), el = $('p-hero'); let mine = false, alive = true;
  const halt = e => { if (!mine && e.isTrusted) { alive = false; fg.classList.remove('on'); } };
  for (const t of ['pointerdown', 'keydown']) addEventListener(t, halt, {capture: true, passive: true});
  const nap = ms => new Promise(f => setTimeout(f, ms));
  const tap = async q => { const b = el.querySelector(q); if (!alive || !heroOn || document.hidden) return; const r = b.getBoundingClientRect(), h = fg.parentNode.getBoundingClientRect(); fg.style.transform = `translate(${r.left + r.width / 2 - h.left}px,${r.top + r.height / 2 - h.top}px)`; fg.classList.add('on'); await nap(950); if (!alive) return; fg.classList.add('tap'); mine = true; b.click(); mine = false; await nap(260); fg.classList.remove('tap'); };
  setTimeout(async () => { for (const q of ['.low [data-a=queue]', '.low [data-a=queue]', '.keys [data-a=next]']) { await tap(q); await nap(2200); if (!alive) break; } fg.classList.remove('on'); }, 4500);
}

// ---------- Zahlen zählen einmal hoch
if (!calm) { const io = new IntersectionObserver(es => { for (const e of es) if (e.isIntersecting) { io.unobserve(e.target); const n = +e.target.dataset.n, t0 = performance.now(), f = t => { const k = Math.min(1, Math.max(0, (t - t0) / 1100)); e.target.textContent = Math.round(n * (1 - (1 - k) ** 4)).toLocaleString('de'); if (k < 1) requestAnimationFrame(f); }; requestAnimationFrame(f); } }, {threshold: .6}); for (const d of document.querySelectorAll('[data-n]')) if (d.tagName === 'DD') io.observe(d); }

// ---------- Der Satz in der Mitte leuchtet
const lit = new IntersectionObserver(es => { for (const e of es) e.target.classList.toggle('on', e.isIntersecting); }, {rootMargin: '-46% 0px -46% 0px'});
for (const x of $('also').children) lit.observe(x);

// ---------- Beim Laden der APK gleich zeigen, wie es weitergeht
for (const a of document.querySelectorAll('a[href$=".apk"]')) a.addEventListener('click', () => { $('how').open = true; });

// ---------- Passender Download zuerst
const ua = navigator.userAgent, get = $('get'), get2 = $('get2');
if (/iPhone|iPad/.test(ua) || (/Mac/.test(ua) && navigator.maxTouchPoints > 1)) { get.textContent = 'Für iPad und iPhone'; get.href = '#ipad'; get2.textContent = 'Android, Linux und Mac'; }
else if (/Mac/.test(ua)) { get.textContent = 'Für den Mac laden'; get.href = '#download'; get2.textContent = 'Android und Linux'; }
else if (/Linux/.test(ua) && !/Android/.test(ua)) { get.textContent = 'Für Linux laden'; get.href = '#download'; get2.textContent = 'Android und Mac'; }
if (/Android/.test(ua)) $('get3').href = get.href;
// Diese Links öffnen eine App auf dem iPad oder iPhone, anderswo würde nichts passieren
const ios = /iPhone|iPad/.test(ua) || (/Mac/.test(ua) && navigator.maxTouchPoints > 1);
$('ipad').addEventListener('click', e => { const a = e.target.closest('a'); if (!a || !/^(feather|sidestore|altstore):/.test(a.href)) return; if (!ios) { e.preventDefault(); $('insn').textContent = 'Das klappt nur auf dem iPad oder iPhone. Öffne die Seite dort und tippe noch einmal.'; } else $('insn').textContent = 'Passiert nichts? Dann fehlt die App noch auf diesem Gerät.'; });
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
  document.querySelector('.iv').textContent = v.version; $('ipa').href = v.downloadURL; for (const l of $('ins').children) l.href = l.dataset.to + v.downloadURL; document.querySelector('.is').textContent = Math.round(v.size / 1e6) + ' MB';
}).catch(() => {});

// Echte Aufnahmen: laden und laufen nur, solange sie zu sehen sind
const clips = [...document.querySelectorAll('#rl video')], rp = $('rp'); let clipsOn = !calm;
const runClip = v => { if (clipsOn && v.seen) { if (!v.src) v.src = v.dataset.src; v.play().catch(() => {}); } else v.pause(); };
const labelClips = () => { rp.textContent = clipsOn ? 'Videos anhalten' : 'Videos abspielen'; };
const clipIo = new IntersectionObserver(es => { for (const e of es) { e.target.seen = e.isIntersecting; runClip(e.target); } }, {threshold: .3});
clips.forEach(v => clipIo.observe(v));
rp.addEventListener('click', () => { clipsOn = !clipsOn; labelClips(); clips.forEach(runClip); });
labelClips();
