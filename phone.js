// Ein bedienbares Resona. Jedes Handy auf der Seite ist eine eigene Instanz, alle teilen sich den Player.
import {hits, byId, where, clock} from './songs.js';
import * as P from './player.js';
const {S, song} = P;

const IC = {
  play:'M8 5v14l11-7z', pause:'M6 5h4v14H6zM14 5h4v14h-4z', next:'M16 5h3v14h-3zM4 5v14l11-7z', prev:'M5 5h3v14H5zM20 5v14L9 12z',
  heart:'M12 21C5 15 2 12 2 8a5 5 0 0 1 10-2 5 5 0 0 1 10 2c0 4-3 7-10 13z', home:'M12 3 3 11h3v9h5v-6h2v6h5v-9h3z', find:'M10 3a7 7 0 1 0 4.2 12.6l5.1 5.1 1.4-1.4-5.1-5.1A7 7 0 0 0 10 3zm0 2a5 5 0 1 1 0 10 5 5 0 0 1 0-10z',
  lib:'M4 4h7v7H4zM13 4h7v7h-7zM4 13h7v7H4zM13 13h7v7h-7z', down:'M5 8.5 12 15.5 19 8.5l1.5 1.5L12 18.5 3.5 10z', list:'M4 6h11v2H4zM4 11h11v2H4zM4 16h7v2H4zM17 11v5.2a2.5 2.5 0 1 0 2 2.3V8h3V6h-5z',
  text:'M4 5h16v11H9l-5 4zM7 8v2h10V8zM7 12v2h7v-2z', more:'M5 10a2 2 0 1 0 0 4 2 2 0 0 0 0-4zM12 10a2 2 0 1 0 0 4 2 2 0 0 0 0-4zM19 10a2 2 0 1 0 0 4 2 2 0 0 0 0-4z', grip:'M5 8h14v2H5zM5 14h14v2H5z', back:'M14.5 5 7.5 12l7 7 1.5-1.5L10.5 12 16 6.5z',
  moon:'M12.5 3A9 9 0 1 0 21 14.6 7.5 7.5 0 0 1 12.5 3z', up:'M3 17l6-6 4 4 6-7h-4V6h7v7h-2V9.500L13 18l-4-4-4.5 4.500z', stop:'M12 2a10 10 0 1 0 0 20 10 10 0 0 0 0-20zM8.5 8.500h7v7h-7z', radio:'M12 10a2 2 0 1 0 0 4 2 2 0 0 0 0-4zM7.8 7.8 6.4 6.400a8 8 0 0 0 0 11.200l1.4-1.400a6 6 0 0 1 0-8.400zM16.2 7.800l1.4-1.400a8 8 0 0 1 0 11.200l-1.4-1.400a6 6 0 0 0 0-8.400z',
  check:'M12 2a10 10 0 1 0 0 20 10 10 0 0 0 0-20zm-1.5 14.500L6 12l1.4-1.4 3.1 3.1 6.1-6.100L18 9z', sync:'M12 5V1L7 6l5 5V7a5 5 0 0 1 4.6 7l1.5 1.500A7 7 0 0 0 12 5zM7.4 10 5.9 8.500A7 7 0 0 0 12 19v4l5-5-5-5v4a5 5 0 0 1-4.6-7z', file:'M4 4h6l2 2h8v13H4zM13 9v4.300a2 2 0 1 0 1.5 2V11H17V9z',
};
export const ic = n => `<svg class="ic" viewBox="0 0 24 24" aria-hidden="true"><path d="${IC[n]}"/></svg>`;
export const cov = id => byId[id].hit ? `<img class="cv" src="covers/${id}.webp" alt="" width="400" height="400" decoding="async" draggable="false">` : `<svg class="cv" viewBox="0 0 200 200" aria-hidden="true"><use href="#c-${id}"/></svg>`;
const btn = (a, label, body, cls = '', extra = '') => `<button type="button" data-a="${a}" aria-label="${label}" class="${cls}" ${extra}>${body}</button>`;
const row = (id, end = '') => `<div class="it" data-id="${id}">${btn('pick', byId[id].title + ' abspielen', `<span>${cov(id)}</span><div><b>${byId[id].title}</b><small>${byId[id].artist}</small></div>`, 'go')}${end}</div>`;
const heart = id => btn('like', `${byId[id].title} gefällt mir`, ic('heart'), 'hb' + (S.likes.has(id) ? ' on' : ''), `aria-pressed="${S.likes.has(id)}"`);
export const setText = (el, t) => { if (el.textContent !== t) el.textContent = t; };

// Songtext mit Wort-Takt, im Handy und auf der großen Bühne derselbe.
export class Lyrics {
  // stage: die große Bühne zeigt immer einen Song mit Text, auch wenn gerade ein Hit läuft
  constructor(el, anchor = .3, stage = false) { this.el = el; this.anchor = anchor; this.song = stage ? P.tune : song; this.pos = stage ? P.tunePos : P.pos; el.innerHTML = '<div class="roll"></div>'; this.roll = el.firstChild; this.l = this.w = -1; this.build();
    el.addEventListener('click', e => { const b = e.target.closest('.ln[data-l]'); if (b) { P.demo(); P.seek(song().lines[b.dataset.l].t + .01); } }); }
  build() {
    const s = this.song(); this.id = s.id; this.l = this.w = -1;
    this.roll.innerHTML = s.lines.length ? s.lines.map((x, i) => `<button type="button" class="ln" data-l="${i}">${x.words.map(w => `<span>${w.w}</span>`).join(' ')}</button>`).join('')
      : `<div class="ln on inst"><span>${s.hit ? 'Diesen Songtext zeigt dir Resona in der App' : 'Dieser Song hat keinen Gesang'}</span>${s.hit ? btn('demo', 'Songtext eines freien Songs ansehen', 'Beispiel ansehen') : ''}</div>`;
    this.tick();
  }
  tick(force) {
    const s = this.song(); if (s.id !== this.id) return this.build();
    if (!s.lines.length) { if (this.l < 0 || force) { this.l = 0; const e = this.roll.firstChild; this.roll.style.transform = `translate3d(0,${Math.round(this.el.clientHeight * this.anchor - e.offsetHeight / 2)}px,0)`; } return; }
    const {l, w} = where(s, this.pos()); if (!force && l === this.l && w === this.w) return;
    const lines = this.roll.children, ws = s.lines[l].words;
    if (l !== this.l || force) {
      if (this.l >= 0) { lines[this.l].classList.remove('on'); for (const x of lines[this.l].children) x.className = ''; }
      lines[l].classList.add('on');
      this.roll.style.transform = `translate3d(0,${Math.round(this.el.clientHeight * this.anchor - lines[l].offsetTop - lines[l].offsetHeight / 2)}px,0)`;
    }
    [...lines[l].children].forEach((x, i) => { const c = i < w ? 'sung' : i === w ? 'now' : ''; if (i === w) x.style.setProperty('--d', (ws[i].end - ws[i].t) / S.rate + 's'); if (x.className !== c) x.className = c; });
    this.l = l; this.w = w;
  }
}

let uid = 0;
export class Phone {
  constructor(el, {screen = 'home', home = false} = {}) {
    this.el = el; this.n = ++uid; this.mood = null; this.genres = [...new Set(hits.map(s => s.genre))].slice(0, 3); this.source = 'Alle'; this.stopAt = false; this.query = ''; this.list = null;
    el.classList.add('phone');
    el.innerHTML = `<i class="key a"></i><i class="key b"></i><div class="sc"><div class="desk"><div class="dclock"><b></b><span></span></div>
      <button type="button" class="widget" data-a="open-player" aria-label="Player öffnen"></button>
      <button type="button" class="appicon" data-a="launch" aria-label="Resona öffnen"><img alt=""><span>Resona</span></button><p class="tip">Tippe auf das Icon</p></div>
      <div class="app"><div class="bar0"><span class="tm"></span><i></i></div>
      <div class="view" data-v="home"></div><div class="view" data-v="search"><div class="find">${ic('find')}<input id="q${this.n}" type="search" placeholder="Songs und Künstler suchen" aria-label="Suchen" autocomplete="off" enterkeyhint="search"></div><div class="chips" data-c="src"></div><div class="res"></div></div><div class="view" data-v="lib"></div>
      <div class="mini">${btn('open-player', 'Player öffnen', '<span class="mc"></span><div><b></b><small></small></div>', 'mo')}${btn('prev', 'Zurück', ic('prev'))}${btn('toggle', 'Pause', ic('pause'), 'pp')}${btn('next', 'Weiter', ic('next'))}</div>
      <div class="tabs">${[['home', 'Start', 'home'], ['search', 'Suche', 'find'], ['lib', 'Bibliothek', 'lib']].map(([v, t, i]) => btn('tab', t, `<i>${ic(i)}</i><span>${t}</span>`, '', `data-v="${v}"`)).join('')}</div>
      <div class="pl"><div class="plh">${btn('close', 'Player schließen', ic('down'))}<span>Läuft gerade</span>${btn('sheet', 'Mehr', ic('more'))}</div>
        <div class="mid"><div class="art"></div><div class="ly"></div><div class="qu"></div></div>
        <div class="tt"><div><b></b><small></small></div>${btn('like', 'Gefällt mir', ic('heart'), 'hb big')}</div>
        <div class="sk"><svg class="wv" viewBox="0 0 258 18" preserveAspectRatio="none" aria-hidden="true"><path class="rest" d="M0 9h258"/></svg><div class="wf"><svg viewBox="0 0 290 18" aria-hidden="true"><path d="M0 9${'q5-9 10 0t10 0'.repeat(15)}"/></svg></div><i class="kn"></i><input type="range" min="0" max="1000" value="0" aria-label="Stelle im Song" id="s${this.n}"></div>
        <div class="time"><span></span><em>MP3 · 44,1 kHz</em><span></span></div>
        <div class="keys">${btn('prev', 'Zurück', ic('prev'))}${btn('toggle', 'Pause', ic('pause'), 'pp')}${btn('next', 'Weiter', ic('next'))}</div>
        <div class="low">${btn('queue', 'Warteschlange', ic('list') + '<span>Warteschlange</span>')}${btn('sheet', 'Sleep-Timer', ic('moon'), 'rd')}${btn('lyrics', 'Songtext', ic('text') + '<span>Songtext</span>')}</div></div>
      <div class="shade" data-a="unsheet"></div><div class="sheet"><i class="grab"></i><div class="it now"><span class="mc2"></span><div><b></b><small></small></div>${btn('like', 'Gefällt mir', ic('heart'), 'hb')}</div>
        <div class="acts">${[['drop', 'Zum Drop springen', 'up'], ['shuffle', 'Radio starten', 'radio'], ['stopafter', 'Nach diesem Song stoppen', 'stop']].map(([a, t, i]) => btn(a, t, ic(i) + `<span>${t}</span>`)).join('')}</div>
        <p>Tempo</p><div class="seg" data-g="rate">${[[.8, 'Slowed'], [1, 'Normal'], [1.2, 'Sped up']].map(([v, t]) => btn('rate', t, t, '', `data-x="${v}"`)).join('')}</div>
        <p>Gesang</p><input type="range" min="0" max="100" class="vo" aria-label="Lautstärke Gesang" id="v${this.n}">
        <p>Sleep-Timer</p><div class="seg" data-g="sleep">${[[0, 'Aus'], [15, '15 Min.'], [30, '30 Min.']].map(([v, t]) => btn('sleep', t, t, '', `data-x="${v}"`)).join('')}</div></div>
      </div><button type="button" class="hbar" data-a="desk" aria-label="Zum Startbildschirm"><i></i></button></div>`;
    this.$ = q => el.querySelector(q); this.sc = this.$('.sc');
    this.r = {time: el.querySelectorAll('.time span'), wf: this.$('.wf'), kn: this.$('.kn'), sk: this.$('.sk input'), art: this.$('.art')};
    this.ly = new Lyrics(this.$('.ly'), .38);
    this.wire(); this.renderAll(); this.go(screen, true); if (home) this.sc.classList.add('out');
    this.off = P.on(w => this.hear(w)); this.inert();
  }
  destroy() { this.off(); this.el.innerHTML = ''; }

  // ---------- Ansichten
  go(v, quiet) {
    const c = this.sc.classList; c.remove('out', 'sheeton');
    if (['player', 'lyrics', 'queue'].includes(v)) { this.sc.dataset.pane = v === 'player' ? '' : v; c.add('open'); if (v === 'queue') this.queue(); if (v === 'lyrics') requestAnimationFrame(() => this.ly.tick(true)); }
    else { c.remove('open'); this.tab = v; for (const x of this.el.querySelectorAll('.view')) x.classList.toggle('on', x.dataset.v === v); for (const x of this.$('.tabs').children) x.classList.toggle('on', x.dataset.v === v); this.cur(); }
    if (!this.tab) this.go2('home'); this.inert();
  }
  go2(v) { this.tab = v; for (const x of this.el.querySelectorAll('.view')) x.classList.toggle('on', x.dataset.v === v); for (const x of this.$('.tabs').children) x.classList.toggle('on', x.dataset.v === v); }
  cur() { for (const x of this.$('.tabs').children) x.classList.contains('on') ? x.setAttribute('aria-current', 'page') : x.removeAttribute('aria-current'); }
  inert() {
    const c = this.sc.classList, open = c.contains('open'), sh = c.contains('sheeton'), out = c.contains('out');
    this.$('.app').inert = out; this.$('.desk').inert = !out; this.$('.pl').inert = !open || sh; this.$('.sheet').inert = !sh; this.$('.mini').inert = this.$('.tabs').inert = open || sh;
    for (const v of this.el.querySelectorAll('.view')) v.inert = open || !v.classList.contains('on');
    this.$('.ly').inert = this.sc.dataset.pane !== 'lyrics'; this.$('.qu').inert = this.sc.dataset.pane !== 'queue';
  }
  renderAll() { this.now(true); this.home(); this.search(); this.lib(); this.queue(); this.state(); this.icon(); this.opts(); }
  home() {
    const cur = song().id, picks = hits.filter(s => !this.mood || s.genre === this.mood);
    this.$('[data-v=home]').innerHTML = `<div class="hd"><svg viewBox="200 180 650 660" aria-hidden="true"><circle cx="372" cy="512" r="130"/><path d="M504.5 300A250 250 0 0 1 504.5 724A32 32 0 0 1 470.6 669.7A186 186 0 0 0 470.6 354.3A32 32 0 0 1 504.5 300ZM597 243.9A350 350 0 0 1 597 780.1A32 32 0 0 1 555.8 731.1A286 286 0 0 0 555.8 292.9A32 32 0 0 1 597 243.9ZM706 211A450 450 0 0 1 706 813A32 32 0 0 1 659 770A386 386 0 0 0 659 254A32 32 0 0 1 706 211Z"/></svg>Resona${btn('homemenu', 'Zufällig abspielen', ic('more'), 'opt')}</div>
      <div class="chips">${this.genres.map(m => btn('mood', m, m, m === this.mood ? 'y' : '', `data-x="${m}" aria-pressed="${m === this.mood}"`)).join('')}</div>
      <h4>Schnelle Auswahl</h4><div class="car">${picks.map(s => btn('pick', s.title + ' abspielen', `${cov(s.id)}<p>${s.title}<small>${s.artist}</small></p>`, 'cd', `data-id="${s.id}"`)).join('')}</div>
      <h4>Weiterhören</h4><div class="car keep">${S.recent.filter(x => x !== cur).slice(0, 4).map(id => btn('pick', byId[id].title + ' abspielen', `<span>${cov(id)}</span><div><b>${byId[id].title}</b><small>${byId[id].artist} • ${clock(byId[id].dur)}</small></div><i>${ic('play')}</i>`, 'kc', `data-id="${id}"`)).join('')}</div>`;
  }
  search() {
    const q = this.query.trim().toLowerCase(), hit = hits.filter(s => (this.source === 'Alle' || s.artist === this.source) && (!q || (s.title + ' ' + s.artist).toLowerCase().includes(q)));
    this.$('[data-c=src]').innerHTML = ['Alle', ...hits.slice(0, 5).map(s => s.artist)].map(m => btn('src', m, m, m === this.source ? 'y' : '', `data-x="${m}" aria-pressed="${m === this.source}"`)).join('');
    this.$('.res').innerHTML = hit.length ? hit.map(s => row(s.id, heart(s.id))).join('') : `<p class="none">Nichts gefunden. Probier „${hits[0].artist}“.</p>`;
  }
  lib() {
    const v = this.$('[data-v=lib]'), sets = {like: ['Lieblingssongs', 'heart', [...S.likes]], off: ['Offline', 'check', [2, 7, 9].map(i => hits[i].id)], cache: ['Im Cache', 'sync', [...new Set([song().id, ...S.recent])]], file: ['Lokale Dateien', 'file', [10, 11].map(i => hits[i].id)], top: ['Meine Top 50', 'up', hits.map(s => s.id)]};
    if (this.list) { const [t, , ids] = sets[this.list]; v.innerHTML = `<div class="hd">${btn('unlist', 'Zurück', ic('back'))}${t}</div>${ids.length ? ids.map(id => row(id, heart(id))).join('') : '<p class="none">Tippe irgendwo auf ein Herz, dann steht der Song hier.</p>'}`; return; }
    const note = {like: S.likes.size + ' Titel', off: 'Heruntergeladen', cache: 'Sofortige Wiedergabe', file: 'Auf dem Gerät', top: 'Alle Zeiten'};
    v.innerHTML = `<div class="hd">Bibliothek</div><div class="tiles">${Object.entries(sets).map(([k, [t, i]]) => btn('list', t, `<i>${ic(i)}</i><b>${t}</b><small>${note[k]}</small>`, k, `data-x="${k}"`)).join('')}</div>
      <h4>Kürzlich gespielt</h4><div class="car rec">${S.recent.map(id => btn('pick', byId[id].title + ' abspielen', `<span>${cov(id)}<i>${ic('play')}</i></span><b>${byId[id].title}</b><small>${byId[id].artist}</small>`, 'rc', `data-id="${id}"`)).join('')}</div>`;
  }
  queue() {
    this.$('.qu').innerHTML = S.queue.map((id, i) => `<div class="it${i === S.i ? ' cur' : ''}" data-id="${id}" data-i="${i}">${btn('pick', byId[id].title + ' abspielen', `<span>${cov(id)}</span><div><b>${byId[id].title}</b><small>${byId[id].artist}</small></div>`, 'go')}${btn('grip', byId[id].title + ' verschieben, mit Pfeiltasten', ic('grip'), 'grip')}</div>`).join('');
  }
  icon() { this.$('.appicon img').src = `icons/${S.icon}.svg`; }
  opts() {
    for (const b of this.$('[data-g=rate]').children) b.classList.toggle('y', +b.dataset.x === S.rate);
    const m = S.sleep ? Math.ceil((S.sleep - Date.now()) / 6e4) : 0;
    for (const b of this.$('[data-g=sleep]').children) b.classList.toggle('y', +b.dataset.x === m);
    this.$('.vo').value = S.voice * 100; const st = this.$('[data-a=stopafter]'); st.classList.toggle('y', S.stopAfter); st.setAttribute('aria-pressed', S.stopAfter); this.$('.low .rd').classList.toggle('y', !!S.sleep || S.stopAfter);
    for (const b of this.el.querySelectorAll('[data-g] button')) b.setAttribute('aria-pressed', b.classList.contains('y'));
  }
  now(first) {
    const s = song(), old = this.r.art.lastElementChild;
    // Neues Cover breitet sich wie Tinte über dem alten aus
    const n = document.createElement('div'); n.className = 'cw' + (first ? '' : ' ink'); n.innerHTML = cov(s.id); this.r.art.append(n);
    if (old) setTimeout(() => { while (this.r.art.children.length > 1) this.r.art.firstElementChild.remove(); }, 750);
    this.$('.mc').innerHTML = cov(s.id);
    this.$('.mc2').innerHTML = cov(s.id); this.$('.now .hb').dataset.id = s.id; this.$('.vo').disabled = !s.lines.length;
    for (const q of ['.mo', '.tt', '.now']) { this.$(q + ' b').textContent = s.title; this.$(q + ' small').textContent = s.artist; }
    this.$('.widget').innerHTML = `<span>${cov(s.id)}</span><div><b>${s.title}</b><small>${s.artist}</small></div>`;
    this.$('.tt .hb').dataset.id = s.id; this.r.time[1].textContent = clock(s.dur); this.ly.build(); this.hearts();
  }
  state() {
    this.sc.classList.toggle('run', S.playing);
    for (const b of this.el.querySelectorAll('.pp')) { b.innerHTML = ic(S.playing ? 'pause' : 'play'); b.setAttribute('aria-label', S.playing ? 'Pause' : 'Abspielen'); }
  }
  hearts() { for (const b of this.el.querySelectorAll('.hb')) { const y = S.likes.has(b.dataset.id || b.closest('[data-id]').dataset.id); b.classList.toggle('on', y); b.setAttribute('aria-pressed', y); } }
  // Neu gezeichnete Listen verlieren sonst den Tastatur-Fokus
  keep(draw) {
    const f = this.sc.contains(document.activeElement) && document.activeElement, d = f && f.dataset, id = f && (d.id || f.closest('[data-id]')?.dataset.id), v = f && f.closest('[data-v],.qu,.sheet');
    draw(); if (!f || f.isConnected || !v) return;
    const same = [...v.querySelectorAll(`[data-a="${d.a}"]`)]; (same.find(b => (b.dataset.id || b.closest('[data-id]')?.dataset.id) === id && b.dataset.x === d.x) || same[0] || v.querySelector('button'))?.focus({preventScroll: true});
  }
  hear(w) {
    if (!this.vis && ['song', 'queue', 'seek'].includes(w)) { this.stale = true; return; }   // unsichtbare Handys holen das später nach
    if (w === 'song') { this.now(); const h = this.$('[data-v=home]'), y = h.scrollTop, x = this.$('.car').scrollLeft; this.keep(() => { this.home(); this.queue(); if (!this.list) this.lib(); }); h.scrollTop = y; this.$('.car').scrollLeft = x; this.hearts(); }
    if (w === 'play') this.state();
    if (w === 'like') { if (!this.list) setText(this.$('.tiles small'), S.likes.size + ' Titel'); this.hearts(); }
    if (w === 'queue') this.keep(() => this.queue());
    if (w === 'icon') this.icon();
    if (w === 'load') this.sc.classList.toggle('load', S.loading);
    if (['rate', 'voice', 'sleep', 'stopafter'].includes(w)) this.opts();
    if (w === 'seek') this.ly.tick(true);
  }
  tick() {   // je Bild, nur wenn das Handy zu sehen ist
    if (this.stale) { this.stale = false; this.hear('song'); }
    const p = P.pos(), f = p / song().dur, c = this.sc.classList;
    if (!this.min || Date.now() - this.min > 5000) { this.min = Date.now(); const d = new Date(), t = d.toLocaleTimeString('de', {hour: '2-digit', minute: '2-digit'}); setText(this.$('.tm'), t); setText(this.$('.dclock b'), t); setText(this.$('.dclock span'), d.toLocaleDateString('de', {weekday: 'long', day: 'numeric', month: 'long'})); }
    if (!c.contains('open')) return;
    if (!this.drag) { const x = (f * 100).toFixed(2) + '%'; this.r.wf.style.clipPath = `inset(0 calc(100% - ${x}) 0 0)`; this.r.kn.style.left = x; this.r.sk.value = f * 1000; setText(this.r.time[0], clock(p)); }
    if (this.sc.dataset.pane === 'lyrics') this.ly.tick();
  }

  // ---------- Bedienung
  wire() {
    const c = this.sc.classList, el = this.el;
    this.sc.addEventListener('click', e => {
      const b = e.target.closest('[data-a]'); if (!b || this.moved) return;
      const id = b.dataset.id || b.closest('[data-id]')?.dataset.id, x = b.dataset.x, pane = this.sc.dataset.pane;
      ({
        pick: () => P.pick(id), like: () => P.like(id), toggle: P.toggle, next: () => P.next(), prev: P.prev,
        tab: () => { if (b.dataset.v === 'lib' && this.tab === 'lib' && this.list) { this.list = null; this.lib(); } this.go(b.dataset.v); },
        'open-player': () => this.go('player'), close: () => pane ? this.go('player') : this.go(this.tab),
        lyrics: () => this.go(pane === 'lyrics' ? 'player' : 'lyrics'), queue: () => this.go(pane === 'queue' ? 'player' : 'queue'),
        sheet: () => { c.add('sheeton'); this.opts(); this.inert(); }, unsheet: () => { c.remove('sheeton'); this.inert(); },
        mood: () => { this.mood = this.mood === x ? null : x; this.keep(() => this.home()); }, src: () => { this.source = x; this.keep(() => this.search()); },
        list: () => { this.list = x; this.lib(); this.$('[data-v=lib]').scrollTop = 0; }, unlist: () => { this.list = null; this.lib(); },
        homemenu: () => { const o = hits.filter(s => s.id !== song().id); P.pick(o[Math.random() * o.length | 0].id); },
        drop: () => { if (!S.playing) P.toggle(); P.seek(song().drop); c.remove('sheeton'); this.inert(); }, stopafter: () => P.setStopAfter(!S.stopAfter),
        demo: P.demo, shuffle: () => { c.remove('sheeton'); this.inert(); const o = hits.filter(s => s.id !== song().id); P.pick(o[Math.random() * o.length | 0].id); },
        rate: () => P.setRate(+x), sleep: () => P.setSleep(+x),
        desk: () => { if (c.contains('sheeton')) { c.remove('sheeton'); return this.inert(); } c.add('out'); this.inert(); }, launch: () => { c.remove('out'); this.inert(); },
      })[b.dataset.a]?.();
    });
    const q = this.$('.find input'); q.addEventListener('input', () => { this.query = q.value; this.search(); }); q.addEventListener('keydown', e => { if (e.key === 'Enter') q.blur(); });
    this.$('.vo').addEventListener('input', e => P.setVoice(e.target.value / 100));
    const sk = this.r.sk; sk.addEventListener('input', () => { this.drag = true; const f = sk.value / 10; this.r.wf.style.clipPath = `inset(0 ${100 - f}% 0 0)`; this.r.kn.style.left = f + '%'; setText(this.r.time[0], clock(sk.value / 1000 * song().dur)); });
    sk.addEventListener('change', () => { this.drag = false; P.seek(sk.value / 1000 * song().dur); });

    const drag = (t, move, end, axis) => t.addEventListener('pointerdown', e => {
      if (e.button) return; const x0 = e.clientX, y0 = e.clientY, k = this.sc.getBoundingClientRect().width / this.sc.offsetWidth, ts = e.timeStamp; let live = false;
      const mv = v => { const dx = (v.clientX - x0) / k, dy = (v.clientY - y0) / k;
        if (!live) { if (Math.hypot(dx, dy) < 7) return; if ((axis === 'x') !== Math.abs(dx) > Math.abs(dy)) return done(); live = this.moved = true; }
        move(dx, dy, v); };
      const up = v => { const dx = (v.clientX - x0) / k, dy = (v.clientY - y0) / k; done(); if (live) { end(dx, dy, Math.max(1, v.timeStamp - ts), v.type === 'pointercancel'); setTimeout(() => this.moved = false, 0); } };
      const done = () => { removeEventListener('pointermove', mv); removeEventListener('pointerup', up); removeEventListener('pointercancel', up); };
      addEventListener('pointermove', mv); addEventListener('pointerup', up); addEventListener('pointercancel', up);
    });
    const pl = this.$('.pl'), art = this.r.art;
    drag(this.$('.plh'), (_, y) => { pl.style.transition = 'none'; pl.style.transform = `translateY(${Math.max(0, y)}px)`; }, (_, y, t, no) => { pl.style.cssText = ''; if (!no && (y > 130 || y / t > .5)) this.go(this.tab); }, 'y');
    drag(this.$('.mo'), (_, y) => { pl.style.transition = 'none'; pl.style.transform = `translateY(${Math.min(100, Math.max(0, 100 + y / 5))}%)`; }, (_, y, t, no) => { pl.style.cssText = ''; if (!no && y < -30) this.go('player'); }, 'y');
    drag(this.$('.hbar'), () => {}, (_, y) => { if (y < -12) { c.remove('sheeton'); c.add('out'); this.inert(); } }, 'y');
    drag(art, x => { art.style.transition = 'none'; art.style.transform = `translateX(${x}px) rotate(${x / 26}deg)`; }, (x, _, t, no) => {
      art.style.transition = ''; if (no || (Math.abs(x) < 70 && Math.abs(x / t) < .45)) return art.style.transform = '';
      art.style.transform = `translateX(${Math.sign(x) * 330}px) rotate(${Math.sign(x) * 12}deg)`;
      setTimeout(() => { x < 0 ? P.next() : (P.pos() > 4 && P.seek(0), P.prev()); art.style.transition = 'none'; art.style.transform = `translateX(${-Math.sign(x) * 60}px) scale(.94)`; art.offsetWidth; art.style.transition = art.style.transform = ''; }, 190);
    }, 'x');
    // Schnelle Auswahl mit der Maus ziehen
    el.addEventListener('pointerdown', e => {
      const car = e.target.closest('.car'); if (!car || e.pointerType !== 'mouse') return; const x0 = e.clientX, s0 = car.scrollLeft; let on = false;
      const mv = v => { if (Math.abs(v.clientX - x0) > 6) on = this.moved = true; if (on) { car.style.scrollSnapType = 'none'; car.scrollLeft = s0 - (v.clientX - x0); } };
      const up = () => { removeEventListener('pointermove', mv); removeEventListener('pointerup', up); car.style.scrollSnapType = ''; setTimeout(() => this.moved = false, 0); };
      addEventListener('pointermove', mv); addEventListener('pointerup', up);
    });
    // Warteschlange am Griff umsortieren, mit den Pfeiltasten geht es auch
    const qu = this.$('.qu');
    qu.addEventListener('keydown', e => { const g = e.target.closest('.grip'), d = {ArrowUp: -1, ArrowDown: 1}[e.key]; if (!g || !d) return; e.preventDefault(); const i = +g.parentNode.dataset.i, t = i + d; if (t >= 0 && t < S.queue.length) P.move(i, t); });
    qu.addEventListener('pointerdown', e => {
      const g = e.target.closest('.grip'); if (!g) return; e.preventDefault();
      const it = g.parentNode, items = [...qu.children], from = +it.dataset.i, h = it.offsetHeight, y0 = e.clientY, k = this.sc.getBoundingClientRect().width / this.sc.offsetWidth; let to = from;
      it.classList.add('lift');
      const mv = v => { const dy = (v.clientY - y0) / k; to = Math.max(0, Math.min(items.length - 1, from + Math.round(dy / h))); it.style.transform = `translateY(${dy}px)`;
        items.forEach((x, i) => { if (x !== it) x.style.transform = i > from && i <= to ? `translateY(${-h}px)` : i < from && i >= to ? `translateY(${h}px)` : ''; }); };
      const up = () => { removeEventListener('pointermove', mv); removeEventListener('pointerup', up); removeEventListener('pointercancel', up); if (to !== from) P.move(from, to); else this.queue(); };
      addEventListener('pointermove', mv); addEventListener('pointerup', up); addEventListener('pointercancel', up);
    });
  }
}
