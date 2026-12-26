/* steps.js: plays lessons made of ordinary steps (tell, choose, sort, trace and so on) in the same courtyard.
   No libraries, no network. Everything about the lesson arrives in BOOT (see core/cards.js).
   playSteps(BOOT, host, options) can be called again and again; it returns { go, state, destroy ... }.
   Parts: page, time, sounds and words, layout, pictures, people, hands, the steps, the run, screens. */
window.playSteps = function (BOOT, host, opt) {
  'use strict';
  opt = opt || {};
  var T = BOOT.lesson, A = window.ART, SET = BOOT.settings, STEPS = T.steps, KEY = 'lesson:' + T.id;
  var root = document.documentElement, calm = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)');
  var still = function () { return !!(calm && calm.matches); };
  var esc = function (s) { return String(s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); };
  function tell(m) { if (opt.tell) return opt.tell(m); var s = JSON.stringify(m); if (window.ReactNativeWebView) window.ReactNativeWebView.postMessage(s); else if (window.parent !== window) window.parent.postMessage(s, '*'); }

  /* ------------------------------------------------ page */
  host.innerHTML = '<main id="app" class="steps greet" data-screen="open"><div id="bg" class="layer"></div><div id="sun" class="layer"></div><div id="sunny" class="layer"></div>' +
    '<div id="wall"></div><header id="bar"><button id="home" class="ib" type="button"></button><span class="grow" id="dots" aria-hidden="true"></span><button id="lang" class="ib wide" type="button"></button><button id="say" class="ib" type="button"></button></header>' +
    '<section id="scene"><div id="board"></div><div id="talk"><p id="caption" aria-hidden="true"></p><div id="mate" hidden></div></div><div id="tray"></div></section><div id="guide"></div>' +
    '<section id="open"><h1><span lang="ne"></span><span lang="en"></span></h1><div class="langs"><button type="button" data-l="ne" lang="ne"></button><button type="button" data-l="en" lang="en"></button></div><div class="small"><button type="button" class="link" id="grownA"></button><button type="button" class="link" id="restart" hidden></button></div><p id="note"></p></section>' +
    '<section id="finish" hidden><div class="small"><button type="button" id="again"></button><button type="button" class="link" id="grownB"></button></div></section>' +
    '<div id="fx" class="layer" aria-hidden="true"></div><p id="live" class="sr" aria-live="polite"></p><div id="panel" role="dialog" aria-modal="true" aria-labelledby="ph" hidden></div></main>';
  var $ = function (id) { return host.querySelector('#' + id); };
  var app = $('app'), board = $('board'), tray = $('tray'), L = {}, off = [];
  function listen(t, e, f, o) { t.addEventListener(e, f, o); off.push(function () { t.removeEventListener(e, f, o); }); }
  function el(cls, html, tag) { var e = document.createElement(tag || 'div'); if (cls) e.className = cls; if (html) e.innerHTML = html; if (tag === 'button') e.type = 'button'; return e; }

  var S = { lang: 'en', i: 0, phase: 'open', started: false, line: null, answers: {}, first: {}, plays: 0, done: false, words: false };
  var ui = function () { return T.ui[S.lang]; }, step = function () { return STEPS[S.i]; };
  function digit(n) { return String(n).split('').map(function (c) { return T.digits[S.lang].charAt(+c); }).join(''); }

  /* ------------------------------------------------ time: every wait can be cancelled */
  var run = 0, speed = 1;
  function Gone() {}
  function guard(id) { if (id !== run) throw new Gone(); }
  function wait(ms) { var id = run; return new Promise(function (ok, no) { setTimeout(function () { id === run ? ok() : no(new Gone()); }, ms / speed); }); }
  function quiet(p) { return p && p.catch(function (e) { if (!(e instanceof Gone)) throw e; }); }
  function anim(e, frames, ms, easing) { if (still() || !e.animate) return Promise.resolve(); var a = e.animate(frames, { duration: ms / speed, easing: easing || 'cubic-bezier(.3,.7,.3,1)' }); return new Promise(function (ok) { a.onfinish = a.oncancel = ok; }); }
  function hop(e) { anim(e, [{ transform: 'none' }, { transform: 'translateY(-12%) scale(1.04)' }, { transform: 'none' }], 340); }
  function shake(e) { anim(e, [{ transform: 'none' }, { transform: 'translateX(-5px)' }, { transform: 'translateX(5px)' }, { transform: 'translateX(-3px)' }, { transform: 'none' }], 360); }
  /** Moves an element in the page and lets it glide from where it was. */
  function glide(e, change, ms) { var a = e.getBoundingClientRect(); change(); var b = e.getBoundingClientRect(); if (!b.width) return Promise.resolve(); return anim(e, [{ transformOrigin: '0 0', transform: 'translate(' + (a.left - b.left) + 'px,' + (a.top - b.top) + 'px) scale(' + a.width / b.width + ')' }, { transformOrigin: '0 0', transform: 'none' }], ms || 420); }

  /* ------------------------------------------------ sounds and words */
  var snd = window.SOUNDS();
  var voice = window.VOICE({
    snd: snd, clips: BOOT.clips, started: function () { return S.started; }, speed: function () { return speed; },
    app: { classList: { add: function () { (speaker() === 'guide' ? app : $('mate')).classList.add('talk'); }, remove: function () { app.classList.remove('talk'); $('mate').classList.remove('talk'); } } },
    words: function (c) { var w = c.id[S.lang]; return { lang: w.lang, text: w.text, key: w.key, ms: c.v.brief ? 460 : 0 }; },
    caption: caption,
    unheard: function (c, text) { if (c.id.hidden) showCap(text, c.id[S.lang].lang); } /* nobody can hear it, so it is shown */
  });
  function chime() { [2, 4, 5].forEach(function (k, i) { setTimeout(function () { snd.bell(k); }, i * 95 / speed); }); }
  var speaking = null; function speaker() { return speaking ? speaking.by : 'guide'; }
  var capT = [];
  function sentences(t) { return (t.match(/[^.!?।]+[.!?।]+["”’)]*/g) || [t]).map(function (s) { return s.trim(); }); }
  function caption(c, text, ms, lang) {
    $('live').lang = lang; $('live').textContent = text; if (c.v.brief) return;
    capT.forEach(clearTimeout); capT = [];
    if (c.id.hidden && !S.words) { $('caption').innerHTML = '<span class="ear">' + A.icon.again + '</span>'; $('caption').style.fontSize = ''; return; }
    var parts = text.length > 30 ? sentences(text) : [text], at = 0;
    parts.forEach(function (p) { var d = ms * at / text.length; at += p.length; if (!d) showCap(p, lang); else capT.push(setTimeout(function () { showCap(p, lang); }, d / speed)); });
  }
  function showCap(p, lang) {
    var c = $('caption'); c.lang = lang; c.innerHTML = '<span>' + esc(p) + '</span>'; var t = c.firstChild, size = Math.min(27 * L.s, 36), i;
    for (i = 0; i < 14; i++) { c.style.fontSize = size + 'px'; if (t.offsetHeight <= c.clientHeight && t.offsetWidth <= c.clientWidth) break; size = Math.max(15, size * .93); }
  }
  function clearCap() { capT.forEach(clearTimeout); capT = []; $('caption').innerHTML = ''; }
  /** Says one line. Whoever says it is the one who is seen speaking. */
  function say(l, o) {
    o = o || {}; if (!l || l.silent || !l[S.lang].text) return Promise.resolve();
    var me = run; if (!o.brief && !o.aside) { if (S.line !== l) S.words = false; S.line = l; }
    voice.stop(); speaking = l; if (!o.brief) { mate(l.by === 'guide' ? null : l.by); if (l.by === 'guide') { if (l.face) app.setAttribute('data-face', l.face); } else app.setAttribute('data-face', 'warm'); }
    return voice.play(l, { brief: o.brief }, l.face).then(function () { guard(me); if (!o.brief && speaking === l && (!l.hidden || S.words)) { capT.forEach(clearTimeout); capT = []; showCap(l[S.lang].text, l[S.lang].lang); } }); /* the whole of it stays to be read */
  }
  async function sayAll(list) { S.phase = 'say'; for (var k = 0; k < list.length; k++) { await say(list[k]); await wait(k < list.length - 1 ? 260 : 120); } }

  /* ------------------------------------------------ layout: one yard, recomposed for the screen */
  function layout() {
    var w = app.clientWidth, h = app.clientHeight, wide = w / h > 1.12 && w >= 560, s, o = {}, css = root.style; if (!w || !h) return;
    s = wide ? Math.min(w / 640, h / 500, 1.8) : Math.min(w / 360, h / 640, 1.6);
    o.w = w; o.h = h; o.wide = wide; o.s = o.u = s; o.bar = wide ? Math.max(48, Math.min(76, 46 * s)) : 56 * Math.min(s, 1.3); o.eave = o.bar;
    o.panel = wide ? Math.max(210, Math.min(420, w * .32)) : 0; o.talk = (wide ? 124 : 128) * s; o.wallH = wide ? Math.max(156 * s, 134) : 246 * s;
    o.horizon = o.bar + (h - o.bar) * (wide ? .3 : .2); o.doorX = wide ? w * .78 : w - 72 * s; o.wash = wide ? w * .36 : 0; o.tapX = wide ? w * .7 : 0; o.wallY = h - o.wallH;
    o.end = { hz: o.bar + (h - o.bar) * .36, hen: o.bar + (h - o.bar) * .6, sun: w * .8 };
    L = o; css.setProperty('--s', s + 'px'); css.setProperty('--bar', o.bar + 'px'); css.setProperty('--wall', o.wallH + 'px'); css.setProperty('--talk', o.talk + 'px'); css.setProperty('--panel', o.panel + 'px');
    css.setProperty('--ibh', Math.max(46, Math.min(64, 48 * s)) + 'px'); app.toggleAttribute('data-wide', wide);
    $('bg').innerHTML = A.courtyard(o) + A.frame(o); $('sun').innerHTML = A.sunlight(o); $('sunny').innerHTML = A.sunny(o);
    fit(); placeGuide(true);
  }
  function placeGuide(snap) {
    var g = $('guide'), art = BOOT.guideSize || [220, 420], h, x, y, open = app.classList.contains('greet'), play = $('scene').getBoundingClientRect(), base = app.getBoundingClientRect();
    if (open) { h = Math.min((L.wallY - L.bar - 4 * L.s) / .6, L.wide ? L.h : 392 * L.s); x = L.w * (L.wide ? .5 : .5) - h * .262; y = L.wallY - h * .615; }
    else {
      var talk = $('talk').getBoundingClientRect(), foot = talk.bottom - base.top - 4 * L.s, room = foot - L.bar - 10 * L.s;
      h = board.querySelector(':scope > :not(.mats)') ? (L.wide ? 200 : 150) * L.s : Math.min(room, (L.wide ? 330 : 300) * L.s); x = 8 * L.s; y = foot - h;
      $('talk').style.paddingLeft = h * art[0] / art[1] + 16 * L.s + 'px';
    }
    g.style.width = h * art[0] / art[1] + 'px'; g.style.height = h + 'px'; g.style.transition = snap || still() ? 'none' : ''; g.style.transform = 'translate(' + x + 'px,' + y + 'px)';
  }

  /* ------------------------------------------------ pictures */
  function art(id, i) {
    var p = BOOT.pics[id]; if (!p) return '';
    if (p.drawn) return A.thing(id, i || 0);
    var s = p.alts ? p.alts[(i || 0) % p.alts.length] : p.svg;
    return s ? '<svg viewBox="0 0 100 100" aria-hidden="true" focusable="false">' + s + '</svg>' : '<span class="blank">' + esc(p[S.lang]) + '</span>'; /* nobody has drawn it yet */
  }
  function whoArt(role) { var p = BOOT.people[role]; return p.drawn ? '<span class="bust">' + A.person(p.id) + '</span>' : art(p.id); }
  function picName(id) { var p = BOOT.pics[id]; return p ? p[T.teaches || S.lang] : ''; }
  /** How wide a text is, roughly, so that it fits its card. Marks above and below Nepali letters take no width. */
  function widthOf(t) { return Math.max(1.6, t.replace(/[\u0900-\u0903\u093a\u093c\u0941-\u094d\u0951-\u0957\u0962\u0963]/g, '').replace(/[\s.,!?]/g, '~').split('').reduce(function (n, c) { return n + (c === '~' ? .34 : .92); }, 0)); }
  function words(t) { var w = t[S.lang], x = w.text, sum = /^[^=]{3,} = [^=]+$/.test(x) && x.length > 7, long = x.length > 9 && /\s/.test(x) && !/[=+−×÷]/.test(x); return '<b class="' + (long ? x.length > 22 ? 'long xl' : 'long' : sum ? 'sum' : '') + '" lang="' + (w.lang || S.lang) + '" style="--len:' + (long ? Math.max.apply(0, [6].concat(x.split(/\s+/).map(widthOf))) : sum ? widthOf(x.split(' = ')[0]) : widthOf(x)) + '">' + (sum ? esc(x).replace(' = ', '<br>= ') : esc(x)) + '</b>'; }
  function labelOf(c) { return [c.text && c.text[S.lang].text, c.thing && (c.count > 1 ? c.count + ' ' : '') + BOOT.pics[c.thing][S.lang], c.who && BOOT.people[c.who].name[S.lang], c.label && c.label[S.lang]].filter(Boolean).join(', '); }
  /** The inside of a card: a picture, words, or both. */
  function face(c) {
    var o = ''; if (c.thing || c.who) { o += '<span class="pics" style="--k:' + Math.ceil(Math.sqrt(c.count)) + '">'; for (var i = 0; i < c.count; i++) o += '<i class="pic">' + (c.who ? whoArt(c.who) : art(c.thing, i)) + '</i>'; o += '</span>'; }
    return o + (c.text ? words(c.text) : '') + (c.label ? '<em class="label">' + esc(c.label[S.lang]) + '</em>' : '');
  }
  function card(c, cls) { var b = el('cd ' + (cls || ''), '', 'button'); b.data = c; b.paint = function () { b.classList.toggle('both', !!((c.thing || c.who) && c.text)); b.innerHTML = '<span class="in">' + face(c) + '</span><span class="pip">' + A.icon.up + '</span>'; b.setAttribute('aria-label', labelOf(c)); }; b.paint(); return b; }
  /** One thing standing in the yard. */
  function item(id, i) { var b = el('it2', '', 'button'); b.innerHTML = '<span class="pic">' + art(id, i) + '</span><span class="num"></span>'; b.thing = id; b.setAttribute('aria-label', BOOT.pics[id][S.lang]); return b; }
  function group(id, n, label, from) {
    var g = el('grp'); g.n = n; g.items = []; if (BOOT.pics[id].tight) g.classList.add('tight');
    var box = el('cells'); for (var i = 0; i < n; i++) { var it = item(id, i + (from || 0)); g.items.push(it); box.append(it); }
    if (label) { g.label = el('label'); g.label.textContent = label[S.lang]; g.data = label; g.append(g.label); } g.append(box); return g;
  }
  /** Lays out what a step shows: rows of a picture chart, a line of single pictures, or groups. */
  function showRow(list) {
    var r = el('row show'), chart = list.length > 1 && list.every(function (c) { return c.label && c.count > 1; }); if (chart) r.classList.add('chart');
    else if (list.every(function (c) { return c.count === 1; })) r.classList.add('line');
    list.forEach(function (c) {
      var g; if (c.thing) { g = group(c.thing, c.count, c.label); g.items.forEach(function (it) { it.addEventListener('click', function () { touch(it, c); }); }); }
      else { g = el('grp solo'); g.n = 1; g.paint = function () { g.innerHTML = c.who ? '<span class="pic one">' + whoArt(c.who) + '</span>' : '<span class="slate">' + words(c.text) + '</span>'; }; g.paint(); }
      g.card = c; r.append(g);
    });
    if (list.length > 2 && !chart && list.every(function (c) { return c.count > 1 && c.thing === list[0].thing; })) r.classList.add('apart');
    return r;
  }
  function touch(it, c) { /* touching a picture says what it is; it never answers a question */
    if (S.phase === 'say') return voice.stop();
    hop(it); if (S.phase === 'busy') return; var k = BOOT.pics[c.thing].sound; if (k && snd[k]) snd[k](0); if (c.name) quiet(say(c.name, { aside: true, brief: true }));
  }
  /** The largest size at which everything fits, trying one row and two for small groups. */
  function fit() {
    if (!board.children.length) return;
    [].forEach.call(board.querySelectorAll('.row'), function (r) {
      var W = r.clientWidth, H = r.clientHeight, best = 0, bestMode = 0; if (!W || !H) return;
      var gs = [].slice.call(r.querySelectorAll('.grp')), chart = r.classList.contains('chart');
      var cols = function (n, mode) { return chart || r.classList.contains('oneline') ? n : n <= 3 ? n : n === 4 ? (mode ? 2 : 4) : n === 5 ? (mode ? 3 : 5) : n === 6 ? (mode ? 3 : 6) : 5; };
      var set = function (mode, c) { gs.forEach(function (g) { g.style.setProperty('--cols', g.classList.contains('tight') ? g.n : cols(g.n, mode)); }); r.style.setProperty('--c', c + 'px'); };
      var over = function () { var b = r.getBoundingClientRect(), t = 1e9, d = -1e9, l = 1e9, q = -1e9; gs.forEach(function (g) { var x = g.getBoundingClientRect(); t = Math.min(t, x.top); d = Math.max(d, x.bottom); l = Math.min(l, x.left); q = Math.max(q, x.right); }); return d - t > b.height + 1 || q - l > b.width + 1; };
      for (var m = 0; m < 2; m++) { var lo = 14, hi = Math.min(H, W, 210 * L.s); for (var k = 0; k < 8; k++) { var c = (lo + hi) / 2; set(m, c); if (over()) hi = c; else lo = c; } if (lo > best + 2) { best = lo; bestMode = m; } }
      set(bestMode, Math.floor(best));
    });
    ropes();
  }

  /* ------------------------------------------------ people: whoever is not drawn yet speaks from a round picture */
  function mate(role) {
    var m = $('mate'); if (!role) { m.hidden = true; app.removeAttribute('data-mate'); return; }
    if (m.dataset.role !== role || m.hidden) { m.dataset.role = role; m.innerHTML = '<span class="disc">' + whoArt(role) + '</span><small>' + esc(BOOT.people[role].name[S.lang]) + '</small>'; m.hidden = false; app.setAttribute('data-mate', role); anim(m, [{ opacity: 0, transform: 'translateX(20px)' }, { opacity: 1, transform: 'none' }], 260); }
  }

  /* ------------------------------------------------ hands: taps, drags and nudges */
  function draggable(e, targets, drop) { /* a tap still arrives as a click, so keyboards work too */
    var p = null; e.classList.add('drag');
    e.addEventListener('pointerdown', function (ev) { if (e.disabled || ev.button) return; p = { x: ev.clientX, y: ev.clientY, on: false }; try { e.setPointerCapture(ev.pointerId); } catch (x) {} });
    e.addEventListener('pointermove', function (ev) {
      if (!p) return; var dx = ev.clientX - p.x, dy = ev.clientY - p.y; if (!p.on && Math.hypot(dx, dy) < 9) return;
      p.on = true; e.classList.add('held'); e.style.transform = 'translate(' + dx + 'px,' + dy + 'px) scale(1.05)';
      var t = under(ev); targets().forEach(function (x) { x.classList.toggle('over', x === t); });
    });
    function under(ev) { return targets().filter(function (t) { var r = t.getBoundingClientRect(); return ev.clientX > r.left - 12 && ev.clientX < r.right + 12 && ev.clientY > r.top - 12 && ev.clientY < r.bottom + 12; })[0]; }
    function up(ev) {
      if (!p) return; var was = p; p = null; e.classList.remove('held'); targets().forEach(function (x) { x.classList.remove('over'); }); if (!was.on) return;
      e.skip = performance.now(); var t = ev.type === 'pointerup' && under(ev), from = e.getBoundingClientRect(); e.style.transform = '';
      var to = e.getBoundingClientRect(); if (!t) anim(e, [{ transform: 'translate(' + (from.left - to.left) + 'px,' + (from.top - to.top) + 'px)' }, { transform: 'none' }], 260); else drop(t);
    }
    e.addEventListener('pointerup', up); e.addEventListener('pointercancel', up);
  }
  var dragged = function (e) { return e.skip && performance.now() - e.skip < 350; };
  var cueT = 0, cueN = 0, cueF = null;
  /** After a quiet while: say it once more, with the hint, and show where to touch. */
  function cue(line, hint, point) { noCue(); cueN = 0; cueF = function () { if (document.hidden || !$('panel').hidden) return poke(); cueN++; if (point) point(); if (cueN <= 2 && !voice.busy()) quiet(say(cueN === 1 ? line || hint : hint || line)); if (cueN >= 2) skipper(); poke(); }; poke(); }
  function poke() { clearTimeout(cueT); if (cueF && cueN < 4) cueT = setTimeout(function () { if (cueF) cueF(); }, SET.nudgeAfterSeconds * (cueN + 1) * 1000 / speed); }
  function noCue() { clearTimeout(cueT); cueF = null; var k = host.querySelector('#skip'); if (k) k.remove(); }
  var skipTo = null;
  /** Nobody should be stuck: after a long quiet while a small arrow leads on. */
  function skipper() { if (host.querySelector('#skip') || !skipTo) return; var b = el('', '<span>' + A.icon.up + '</span>', 'button'); b.id = 'skip'; b.setAttribute('aria-label', ui().next); b.onclick = function () { if (skipTo) skipTo(); }; app.append(b); }
  function turn(f) { var me = run; return new Promise(function (ok, no) { var end = function (v) { skipTo = null; me === run ? ok(v) : no(new Gone()); }; skipTo = function () { noCue(); end('skip'); }; f(end); }); }

  /* the round pink button: onwards */
  function nextButton(cls) { var b = el('go ' + (cls || ''), '<span>' + A.icon.up + '</span>', 'button'); b.setAttribute('aria-label', cls === 'done' ? ui().done : ui().next); return b; }
  function setTray(kind, nodes) { tray.innerHTML = ''; app.setAttribute('data-tray', kind || 'none'); (nodes || []).forEach(function (n) { tray.append(n); }); fit(); placeGuide(); }
  /** Lines one after another with the button there from the start: a tap skips the line, the last tap goes on. */
  async function talkThrough(list, each) {
    var b = nextButton(), done = null, me = run; setTray('next', [b]); S.phase = 'say'; b.onclick = function () { snd.tok(); if (done) done(); else voice.stop(); };
    for (var k = 0; k < list.length; k++) { if (each) await each(k); await say(list[k]); await wait(list.gap || 260); }
    S.phase = 'next'; b.classList.add('now'); if (kbd) b.focus({ preventScroll: true });
    await new Promise(function (ok, no) { done = function () { me === run ? ok() : no(new Gone()); }; }); S.phase = 'busy';
  }
  function setBoard(nodes) { board.innerHTML = ''; nodes.filter(Boolean).forEach(function (n) { board.append(n); }); app.toggleAttribute('data-empty', !board.querySelector(':scope > :not(.mats)')); fit(); placeGuide(); [].forEach.call(board.querySelectorAll('.grp'), function (g, i) { anim(g, [{ opacity: 0, transform: 'translateY(16px)' }, { opacity: 1, transform: 'none' }], 300 + i * 70); }); }
  function shown(r) { return r.show.length ? showRow(r.show) : null; }
  function groupsRow(r, cls) { var row = el('row ' + (cls || '')), all = []; r.groups.forEach(function (n) { var g = group(r.thing, n, null, all.length); all = all.concat(g.items); row.append(g); }); if (r.groups.length > 2) row.classList.add('apart'); row.items = all; return row; }
  function badge(it, n) { var b = it.querySelector('.num'); b.textContent = digit(n); it.count = n; it.classList.add('has'); }
  function mixed(list, seed) { /* a shuffle that stays the same on a repaint and never leaves the list as it was */
    var x = 7; (T.id + seed + S.plays).split('').forEach(function (c) { x = (x * 31 + c.charCodeAt(0)) % 100003; }); var o = list.slice();
    for (var t = 0; t < 9; t++) { for (var i = o.length - 1; i > 0; i--) { x = (x * 1103 + 377) % 100003; var j = x % (i + 1), k = o[i]; o[i] = o[j]; o[j] = k; } if (o.length < 2 || o.some(function (e, z) { return e !== list[z]; })) break; }
    return o;
  }
  function answer(r, ok, guess) { if (S.answers[r.id]) return; S.answers[r.id] = { ok: ok, guess: guess }; if (!S.plays) S.first[r.id] = S.answers[r.id]; save(); }
  async function well(line, ms) { S.phase = 'busy'; app.setAttribute('data-face', 'glad'); chime(); if (line) await say(line); await wait(ms || 650); }
  async function notYet(line) { S.phase = 'busy'; app.setAttribute('data-face', 'shy'); snd.knock(0); if (line) await say(line); await wait(200); }

  /* ------------------------------------------------ the steps */
  /** Cards to choose from. The first tap says it and picks it up, the second chooses it. */
  function pick(cards) {
    return turn(function (end) {
      var held = null; S.phase = 'choose';
      cards.forEach(function (b) {
        b.onclick = function () {
          if (b.disabled) return; poke();
          if (held === b) { held = null; b.classList.remove('up'); noCue(); voice.stop(); return end(b); }
          if (held) held.classList.remove('up'); held = b; b.classList.add('up'); snd.tok(); hop(b.firstChild); $('live').textContent = labelOf(b.data) + ' ' + ui().picked; var l = b.data.text && !b.data.text.silent ? b.data.text : b.data.name; if (l) quiet(say(l, { aside: true, brief: true }));
        };
      });
    });
  }
  async function choosing(r, options, onMiss) {
    var cards = options.map(function (c) { return card(c); }), misses = 0; setTray('cards', cards); tray.style.setProperty('--n', cards.length); app.setAttribute('data-n', cards.length);
    cards.forEach(function (b, i) { anim(b, [{ opacity: 0, transform: 'translateY(24px)' }, { opacity: 1, transform: 'none' }], 260 + i * 80); }); if (kbd) cards[0].focus({ preventScroll: true });
    for (;;) {
      var got = pick(cards); cue(r.ask, r.check && !misses ? null : r.hint, function () { cards.forEach(function (b) { if (!b.disabled) hop(b); }); }); quiet(say(r.ask));
      var b = await got; if (b === 'skip') return;
      answer(r, !!b.data.right, b.data.id);
      if (b.data.right) { cards.forEach(function (x) { x.classList.add(x === b ? 'yes' : 'off'); x.onclick = null; }); await well(b.data.reply || r.done, 700); return; }
      misses++; b.disabled = true; b.classList.add('off'); shake(b); await notYet(b.data.reply); if (onMiss) await onMiss(misses);
      if (misses >= SET.missesBeforeWeShow) cards.forEach(function (x) { if (x.data.right) x.classList.add('here'); else { x.disabled = true; x.classList.add('off'); } });
    }
  }

  var play = {
    tell: async function (r) { setBoard([shown(r)].filter(Boolean)); await talkThrough(r.say); },
    'do': async function (r) {
      var row = shown(r), m = r.materials && r.materials.length ? el('mats') : null; if (m) { m.paint = function () { m.textContent = r.materials.map(function (x) { return x[S.lang]; }).join(' · '); }; m.paint(); }
      setBoard([row, m].filter(Boolean)); var list = r.say.slice(); list.gap = 1300; await talkThrough(list);
    },
    example: async function (r) {
      var row = shown(r), strip = el('strip'), cards = [], things = {}, all = []; setBoard([row, strip].filter(Boolean)); app.setAttribute('data-face', 'warm');
      if (row) [].forEach.call(row.querySelectorAll('.grp'), function (g) { if (g.items) { (things[g.card.thing] = things[g.card.thing] || []).push.apply(things[g.card.thing], g.items); if (g.n > 1) all = all.concat(g.items); g.base = g.n === 1 && g.card.label ? parseInt(g.card.label.en, 10) || 0 : 0; } });
      var base = row ? [].reduce.call(row.querySelectorAll('.grp'), function (n, g) { return n + (g.base || 0); }, 0) : 0, used = {};
      var light = function (c) { /* a number lights up that many things; a picture lights up the next one like it */
        var on = null; if (c.thing && things[c.thing]) { var of = things[c.thing]; used[c.thing] = c.text && (c.number[S.lang] === null || c.number[S.lang] === of.length) ? of.length : (used[c.thing] || 0) + 1; on = of.slice(0, used[c.thing]); if (used[c.thing] < of.length || row.lit && row.lit[0] && row.lit[0].thing !== c.thing && !c.text) on = on.concat(row.lit || []); }
        else if (!c.thing && c.number && c.number[S.lang] !== null && all.length && c.number[S.lang] >= base && c.number[S.lang] <= base + all.length) on = all.slice(0, c.number[S.lang] - base);
        row.lit = on; row.classList.toggle('lighting', !!on); if (!on) return; [].forEach.call(row.querySelectorAll('.it2'), function (x) { var y = on.indexOf(x) >= 0; if (y && !x.classList.contains('lit')) hop(x); x.classList.toggle('lit', y); });
      };
      strip.style.setProperty('--n', Math.min(r.lines.length, 6));
      var lines = r.say.concat(r.lines.map(function (c) { return c.say || (c.text && !c.text.silent ? c.text : c.name) || null; }));
      await talkThrough(lines, async function (k) {
        var c = r.lines[k - r.say.length]; if (!c) return; if (row) light(c); cards.forEach(function (b) { b.classList.remove('now'); });
        var same = cards.filter(function (b) { return face(b.data) === face(c); })[0];
        if (!same) { same = card(c, 'ex'); same.onclick = function () { if (S.phase === 'say') return voice.stop(); hop(same.firstChild); var l = c.say || c.text || c.name; if (l) quiet(say(l, { aside: true })); }; cards.push(same); strip.append(same); strip.style.setProperty('--n', cards.length); size(strip, cards.length); snd.tok(); anim(same, [{ opacity: 0, transform: 'scale(.8)' }, { opacity: 1, transform: 'none' }], 260); }
        same.classList.add('now'); hop(same.firstChild);
      });
    },
    choose: async function (r) { setTray('none'); setBoard([shown(r)].filter(Boolean)); await sayAll(r.say); await choosing(r, r.options); },
    count: async function (r) {
      var row = groupsRow(r, r.show.length ? '' : ''), n = 0; if (BOOT.pics[r.thing].tight) row.classList.add('oneline'); setTray('none'); setBoard([shown(r), row].filter(Boolean)); await sayAll(r.say); if (r.ask) quiet(say(r.ask));
      var how = await turn(function (end) {
        S.phase = 'touch'; var left = function () { return row.items.filter(function (i) { return !i.count; }); }; cue(r.ask || r.say[r.say.length - 1], r.hint, function () { if (left()[0]) hop(left()[0]); });
        row.items.forEach(function (it) { it.classList.add('can'); it.onclick = function () { poke(); hop(it); if (it.count) return snd.tok(); n++; badge(it, n); it.classList.remove('can'); snd.bell(n - 1, .07); var last = n === row.items.length, p = say(r.n[n], { brief: true }); if (last) { noCue(); p.then(function () { end(); }, function () {}); } else quiet(p); }; });
      });
      if (how !== 'skip') await well(r.done);
    },
    takeaway: async function (r) {
      var row = groupsRow(r), mat = el('mat small'), n = 0, taken = []; setTray('none'); setBoard([shown(r), row, mat].filter(Boolean)); await sayAll(r.say); if (r.ask && !r.check) quiet(say(r.ask));
      var take = function (it) { n++; taken.push(it); it.gone = true; it.classList.remove('can'); snd.rustle(n); var g = el('it2 there', it.innerHTML, 'span'); var a = it.getBoundingClientRect(); mat.append(g); var b = g.getBoundingClientRect(); anim(g, [{ transformOrigin: '0 0', transform: 'translate(' + (a.left - b.left) + 'px,' + (a.top - b.top) + 'px) scale(' + a.width / b.width + ')' }, { transformOrigin: '0 0', transform: 'none' }], 480); it.classList.add('gone'); return say(r.n[n], { brief: true }); };
      if (r.help === 'show') { S.phase = 'busy'; for (var k = 0; k < r.take; k++) { await wait(350); await take(row.items[row.items.length - 1 - k]); } await wait(500); }
      else await turn(function (end) {
        S.phase = 'touch'; cue(r.say[r.say.length - 1], r.hint, function () { var i = row.items.filter(function (x) { return !x.gone; })[0]; if (i) hop(i); });
        row.items.forEach(function (it) { it.classList.add('can'); it.onclick = function () { poke(); if (it.gone || n >= r.take) return hop(it); var p = take(it); if (n === r.take) { noCue(); row.items.forEach(function (x) { x.classList.remove('can'); }); p.then(function () { end(); }, function () {}); } else quiet(p); }; });
      });
      if (!r.ask) return well(null, 700);
      var at = (r.id.length + r.left) % 3, opts = [0, 1, 2].map(function (k) { return r.left - at + k; }).filter(function (x) { return x >= 0; });
      await choosing(r, opts.map(function (x) { var t = { silent: false, by: 'guide', face: null, en: Object.assign({}, (r.n[x] || r.n[r.left]).en, { text: String(x) }), ne: Object.assign({}, (r.n[x] || r.n[r.left]).ne, { text: String(x).split('').map(function (c) { return T.digits.ne.charAt(+c); }).join('') }) }; if (!r.n[x]) t.silent = true; return { id: 'n' + x, count: 1, text: t, right: x === r.left, reply: x === r.left ? null : r.missed[0] }; }), async function (m) {
        r.missed.push(r.missed.shift()); var rest = row.items.filter(function (i) { return !i.gone; }); for (var k = 0; k < rest.length; k++) { badge(rest[k], k + 1); hop(rest[k]); await say(r.n[k + 1], { brief: true }); await wait(90); }
      });
    },
    join: async function (r) {
      var row = groupsRow(r), mat = el('mat'), n = 0, c = r.show[0]; if (c && c.thing) mat.append(el('into', art(c.thing))); setTray('none'); setBoard([mat, row]); await sayAll(r.say); if (r.ask) quiet(say(r.ask));
      var groups = [].slice.call(row.querySelectorAll('.grp'));
      var how = await turn(function (end) {
        S.phase = 'touch'; var busy = false; cue(r.ask || r.say[r.say.length - 1], r.hint, function () { groups.forEach(function (g) { if (!g.sent) hop(g); }); });
        groups.forEach(function (g) { g.items.forEach(function (it) { it.classList.add('can'); it.onclick = async function () {
          if (busy || g.sent) return; busy = g.sent = true; poke(); g.items.forEach(function (x) { x.classList.remove('can'); });
          try { for (var k = 0; k < g.items.length; k++) { var x = g.items[k]; n++; badge(x, n); snd.tok(); quiet(glide(x, function () { mat.append(x); }, 460)); await say(r.n[n], { brief: true }); } } catch (e) { if (!(e instanceof Gone)) throw e; return; }
          busy = false; if (groups.every(function (q) { return q.sent; })) { noCue(); end(); }
        }; }); });
      });
      if (how !== 'skip') await well(r.done);
    },
    make: async function (r) {
      var row = groupsRow(r, 'offer'), mat = el('mat'), misses = 0, go = nextButton('done'); setBoard([shown(r), mat, row].filter(Boolean)); setTray('none'); await sayAll(r.say); setTray('next', [go]); go.disabled = true;
      row.items.forEach(function (it, i) { it.home = el('it2 hole'); it.classList.add('can'); it.slot = i; });
      var inside = function () { return row.items.filter(function (i) { return i.on; }); };
      var move = function (it) { if (S.phase !== 'make') return; poke(); it.on = !it.on; snd.tok(); glide(it, function () { if (it.on) { it.parentNode.replaceChild(it.home, it); mat.append(it); } else it.home.parentNode.replaceChild(it, it.home); }, 380); go.disabled = !inside().length; go.classList.toggle('now', !go.disabled); if (misses > 1 && inside().length) quiet(say(r.n[inside().length], { brief: true })); };
      row.items.forEach(function (it) { it.onclick = function () { if (!dragged(it)) move(it); }; draggable(it, function () { return [it.on ? row : mat]; }, function () { move(it); }); });
      for (;;) {
        S.phase = 'make'; var got = turn(function (end) { go.onclick = function () { noCue(); end(inside().length); }; }); cue(r.say[r.say.length - 1], r.check && !misses ? null : r.hint, function () { hop(row.items.filter(function (i) { return !i.on; })[0] || go); });
        var n = await got; if (n === 'skip') return; answer(r, n === r.target, n);
        if (n === r.target) { go.disabled = true; row.items.forEach(function (i) { i.classList.remove('can'); }); inside().forEach(function (i, k) { setTimeout(function () { hop(i); }, k * 90); }); return well(r.done, 800); }
        misses++; go.classList.remove('now'); await notYet(r.wrong[n]); if (misses >= SET.makeMissesBeforeWeShow && r.hint) await say(r.hint);
        if (misses >= SET.makeMissesBeforeWeShow) { S.phase = 'make'; while (inside().length !== r.target) { var ins = inside(); move(ins.length < r.target ? row.items.filter(function (i) { return !i.on; })[0] : ins[ins.length - 1]); await wait(420); } }
      }
    },
    match: async function (r) {
      var box = el('pairs'), A1 = r.pairs.map(function (p) { return side(p, 'a'); }), order = mixed(r.pairs, r.id), B1 = order.map(function (p) { return side(p, 'b'); }), held = null, left = r.pairs.length, misses = {}, me = run;
      function side(p, k) { var b = card(p[k], 'side ' + k); b.pair = p.id; b.side = k; return b; }
      var ca = el('col'), cb = el('col'); A1.forEach(function (b) { ca.append(b); }); B1.forEach(function (b) { cb.append(b); }); box.append(ca, cb); box.style.setProperty('--n', r.pairs.length); links = [];
      setTray('none'); setBoard([shown(r), box].filter(Boolean)); await sayAll(r.say); quiet(say(r.ask));
      var hear = function (b) { var l = b.data.text && !b.data.text.silent ? b.data.text : b.data.name; if (l) quiet(say(l, { aside: true, brief: b.data.text ? false : true })); };
      var how = await turn(function (end) {
        S.phase = 'match'; var busy = false; cue(r.ask, r.hint, function () { A1.concat(B1).forEach(function (b) { if (!b.done) hop(b.firstChild); }); });
        async function join(a, b) {
          a.classList.remove('up'); b.classList.remove('up'); held = null; var ok = a.pair === b.pair; if (!S.answers[r.id]) answer(r, ok, a.pair + '-' + b.pair);
          if (ok) { a.done = b.done = true; a.classList.add('yes'); b.classList.add('yes'); a.classList.remove('here'); b.classList.remove('here'); links.push([a, b]); ropes(); chime(); app.setAttribute('data-face', 'glad'); if (!--left) { noCue(); hear(b); setTimeout(function () { end(); }, 900 / speed); } else hear(b); return; }
          busy = true; shake(a); shake(b); misses[a.pair] = (misses[a.pair] || 0) + 1; try { await notYet(r.reply); } catch (e) { return; } S.phase = 'match'; busy = false;
          if (misses[a.pair] >= SET.missesBeforeWeShow) A1.concat(B1).forEach(function (x) { if (x.pair === a.pair) x.classList.add('here'); });
        }
        A1.concat(B1).forEach(function (b) {
          b.onclick = function () { if (dragged(b) || busy || b.done) return; poke(); if (!held || held.side === b.side) { if (held) held.classList.remove('up'); held = b; b.classList.add('up'); snd.tok(); hear(b); } else quiet(join(held, b)); };
          draggable(b, function () { return (b.side === 'a' ? B1 : A1).filter(function (x) { return !x.done; }); }, function (t) { if (busy || b.done) return; if (held) held.classList.remove('up'); quiet(join(b, t)); });
        });
      });
      if (how !== 'skip') await wait(500); guard(me);
    },
    sort: async function (r) {
      var pool = el('pool2'), bins = el('bins'), cards = mixed(r.items, r.id).map(function (c) { return card(c, 'chip'); }), held = null, left = cards.length, misses = {}, target; pool.style.setProperty('--n', cards.length); bins.style.setProperty('--n', r.bins.length);
      cards.forEach(function (b) { pool.append(b); }); var bs = r.bins.map(function (c) { var b = card(c, 'bin'); b.hold = el('hold', '', 'span'); b.append(b.hold); var p = b.paint; b.paint = function () { p(); b.append(b.hold); }; bins.append(b); return b; });
      setTray('none'); setBoard([shown(r), pool, bins].filter(Boolean)); size(pool, cards.length); await sayAll(r.say); quiet(say(r.ask));
      var hear = function (b) { var l = b.data.text && !b.data.text.silent ? b.data.text : b.data.name; if (l) quiet(say(l, { aside: true, brief: true })); };
      var how = await turn(function (end) {
        S.phase = 'sort'; var busy = false; cue(r.ask, r.hint, function () { var c = cards.filter(function (b) { return !b.done; })[0]; if (c) hop(c); });
        async function put(c, b) {
          c.classList.remove('up'); held = null; bs.forEach(function (x) { x.classList.remove('ready', 'here'); }); var ok = c.data.bin === b.data.id; answer(r, ok, c.data.id + '-' + b.data.id);
          if (ok) { c.done = true; c.disabled = true; snd.rustle(1); await glide(c, function () { c.classList.add('in-bin'); b.hold.append(c); }, 380); hop(b); chime(); app.setAttribute('data-face', 'glad'); if (!--left) { noCue(); setTimeout(function () { end(); }, 700 / speed); } return; }
          busy = true; shake(c); misses[c.data.id] = (misses[c.data.id] || 0) + 1; try { await notYet(r.reply); hear(c); } catch (e) { return; } S.phase = 'sort'; busy = false; if (misses[c.data.id] >= SET.missesBeforeWeShow) bs.forEach(function (x) { if (x.data.id === c.data.bin) x.classList.add('here'); });
        }
        cards.forEach(function (c) {
          c.onclick = function () { if (dragged(c) || busy || c.done) return; poke(); if (held) held.classList.remove('up'); held = c; c.classList.add('up'); snd.tok(); hear(c); bs.forEach(function (x) { x.classList.add('ready'); }); };
          draggable(c, function () { return bs; }, function (b) { if (busy || c.done) return; if (held) held.classList.remove('up'); quiet(put(c, b)); });
        });
        bs.forEach(function (b) { b.onclick = function () { if (busy) return; poke(); if (held) quiet(put(held, b)); else { hop(b.firstChild); hear(b); } }; });
      });
      if (how !== 'skip') await wait(400);
    },
    order: async function (r) {
      var slots = el('slots'), pool = el('pool2'), cards = mixed(r.items, r.id).map(function (c) { return card(c, 'chip'); }), at = 0, held = null, miss = 0, n = cards.length; slots.style.setProperty('--n', n); pool.style.setProperty('--n', n);
      var ss = r.items.map(function (c, i) { var s = el('slot', '<small></small>', 'button'); s.paint = function () { s.firstChild.textContent = digit(i + 1); s.setAttribute('aria-label', ui().place.replace('{n}', digit(i + 1))); }; s.paint(); slots.append(s); return s; }); cards.forEach(function (b) { pool.append(b); });
      setTray('none'); setBoard([shown(r), slots, pool].filter(Boolean)); size(pool, n); size(slots, n); await sayAll(r.say); quiet(say(r.ask));
      var hear = function (b) { var l = b.data.text && !b.data.text.silent ? b.data.text : b.data.name; if (l) quiet(say(l, { aside: true, brief: true })); };
      var how = await turn(function (end) {
        S.phase = 'order'; var busy = false, mark = function () { ss.forEach(function (s, i) { s.classList.toggle('ready', i === at); }); }; mark(); cue(r.ask, r.check && !miss ? null : r.hint, function () { if (ss[at]) hop(ss[at]); });
        async function put(c) {
          c.classList.remove('up'); held = null; cards.forEach(function (x) { x.classList.remove('here'); }); var ok = c.data.id === r.items[at].id;
          if (ok) { c.done = true; var s = ss[at++]; mark(); snd.tok(); if (at === n) answer(r, !miss, 'order'); await glide(c, function () { c.classList.add('placed'); s.append(c); }, 380); chime(); if (at === n) { noCue(); setTimeout(function () { end(); }, 800 / speed); } return; }
          miss++; answer(r, false, c.data.id); busy = true; shake(c); try { await notYet(r.reply); } catch (e) { return; } S.phase = 'order'; busy = false; if (miss >= SET.missesBeforeWeShow) cards.forEach(function (x) { if (x.data.id === r.items[at].id) x.classList.add('here'); });
        }
        cards.forEach(function (c) { c.onclick = function () { if (dragged(c) || busy || c.done) return; poke(); if (held === c) return quiet(put(c)); if (held) held.classList.remove('up'); held = c; c.classList.add('up'); snd.tok(); hear(c); }; draggable(c, function () { return ss.filter(function (s, i) { return i >= at; }); }, function () { if (!busy && !c.done) quiet(put(c)); }); });
        ss.forEach(function (s, i) { s.addEventListener('click', function (e) { if (e.target.closest('.cd') || busy || i < at) return; if (held) quiet(put(held)); }); });
      });
      if (how !== 'skip') await well(null, 500);
    },
    trace: async function (r) {
      var pad = el('pad'), c = el('', '', 'canvas'), pip = el('dot'); pad.append(c, pip); setTray('none'); setBoard([pad]); await sayAll(r.say); drawTrace = begin;
      var N = 0, hit, cells, fresh, W, x2, ghost, ink, path = null, finish = null;
      function begin() {
        var glyph = r.glyph[S.lang], b = Math.min(pad.clientWidth, pad.clientHeight), d = Math.min(3, window.devicePixelRatio || 1); W = Math.round(b * d); c.width = c.height = W; c.style.width = c.style.height = b + 'px'; x2 = c.getContext('2d');
        ghost = shape(glyph, W); ink = document.createElement('canvas'); ink.width = ink.height = W; var data = ghost.getContext('2d').getImageData(0, 0, W, W).data, G = Math.max(5, Math.round(W / 60)); cells = []; for (var y = G >> 1; y < W; y += G) for (var x = G >> 1; x < W; x += G) if (data[(y * W + x) * 4 + 3] > 128) cells.push([x, y]); hit = {}; N = 0; paint();
        var s = cells.slice().sort(function (p, q) { return p[1] + p[0] * .35 - q[1] - q[0] * .35; })[0]; if (s) { pip.style.left = pad.clientWidth / 2 - b / 2 + s[0] / d + 'px'; pip.style.top = pad.clientHeight / 2 - b / 2 + s[1] / d + 'px'; pip.hidden = false; } fresh = true;
      }
      function paint() { x2.clearRect(0, 0, W, W); x2.globalAlpha = 1; tint(ghost, '#C9DAD9'); x2.drawImage(ink, 0, 0); }
      function tint(g, col) { var t = document.createElement('canvas'); t.width = t.height = W; var k = t.getContext('2d'); k.drawImage(g, 0, 0); k.globalCompositeOperation = 'source-in'; k.fillStyle = col; k.fillRect(0, 0, W, W); x2.drawImage(t, 0, 0); }
      function shape(g, W) { /* lines and simple shapes are drawn as strokes, letters come from the font */
        var k = document.createElement('canvas'); k.width = k.height = W; var q = k.getContext('2d'); q.lineWidth = W * .1; q.lineCap = q.lineJoin = 'round'; q.beginPath(); var P = { '/': [[.28, .86], [.72, .14]], '|': [[.5, .12], [.5, .88]], '△': [[.5, .16], [.88, .82], [.12, .82], [.5, .16]], '-': [[.12, .5], [.88, .5]] }[g];
        if (P) { P.forEach(function (p, i) { q[i ? 'lineTo' : 'moveTo'](p[0] * W, p[1] * W); }); if (g === '△') q.closePath(); q.stroke(); }
        else if (g === '(') { q.arc(W * .82, W * .5, W * .46, Math.PI * .75, Math.PI * 1.25); q.stroke(); } else if (g === '○') { q.arc(W * .5, W * .5, W * .36, 0, 7); q.stroke(); }
        else { var z = W * .8, m; q.textAlign = 'center'; q.textBaseline = 'alphabetic'; for (var i = 0; i < 12; i++) { q.font = '600 ' + z + 'px Anek, sans-serif'; m = q.measureText(g); if (m.actualBoundingBoxLeft + m.actualBoundingBoxRight < W * .86 && m.actualBoundingBoxAscent + m.actualBoundingBoxDescent < W * .86) break; z *= .92; } if (/^[a-z0-9]$/.test(g) || m.actualBoundingBoxAscent + m.actualBoundingBoxDescent < W * .6) { z *= Math.min(W * .78 / (m.actualBoundingBoxAscent + m.actualBoundingBoxDescent), W * .86 / (m.actualBoundingBoxLeft + m.actualBoundingBoxRight)); q.font = '600 ' + z + 'px Anek, sans-serif'; m = q.measureText(g); } q.fillText(g, W / 2 + (m.actualBoundingBoxLeft - m.actualBoundingBoxRight) / 2, W / 2 + (m.actualBoundingBoxAscent - m.actualBoundingBoxDescent) / 2); }
        return k;
      }
      function mark(x, y) {
        var k = ink.getContext('2d'), R = W * .085; k.globalCompositeOperation = 'source-over'; k.strokeStyle = k.fillStyle = '#0F2F38'; k.lineWidth = R * 2; k.lineCap = 'round'; k.beginPath(); k.moveTo(path ? path[0] : x, path ? path[1] : y); k.lineTo(x + .1, y); k.stroke(); k.globalCompositeOperation = 'destination-in'; k.drawImage(ghost, 0, 0); k.globalCompositeOperation = 'source-over';
        var a = path || [x, y], n = Math.max(1, Math.ceil(Math.hypot(x - a[0], y - a[1]) / (R * .6))); for (var i = 1; i <= n; i++) { var px = a[0] + (x - a[0]) * i / n, py = a[1] + (y - a[1]) * i / n; cells.forEach(function (q, z) { if (!hit[z] && Math.hypot(q[0] - px, q[1] - py) < R) { hit[z] = 1; N++; if (N % 9 === 0) snd.tone(420 + 380 * N / cells.length, 440 + 380 * N / cells.length, .07, .035); } }); }
        path = [x, y]; paint(); if (N >= cells.length * .88 && finish) { var f = finish; finish = null; f(); }
      }
      begin(); var at = function (e) { var b = c.getBoundingClientRect(); return [(e.clientX - b.left) * W / b.width, (e.clientY - b.top) * W / b.height]; }, down = false;
      var how = await turn(function (end) {
        S.phase = 'trace'; finish = function () { noCue(); end(); }; cue(r.say[r.say.length - 1], r.hint, function () { hop(pip); }); S.trace = function () { cells.forEach(function (q, i) { if (i % 3 === 0) { path = null; mark(q[0], q[1]); } }); };
        pad.addEventListener('pointerdown', function (e) { down = true; pip.hidden = true; path = null; poke(); try { pad.setPointerCapture(e.pointerId); } catch (x) {} mark.apply(0, at(e)); e.preventDefault(); });
        pad.addEventListener('pointermove', function (e) { if (down) (e.getCoalescedEvents && e.getCoalescedEvents().length ? e.getCoalescedEvents() : [e]).forEach(function (q) { mark.apply(0, at(q)); }); }); ['pointerup', 'pointercancel'].forEach(function (t) { pad.addEventListener(t, function () { down = false; path = null; poke(); }); });
      });
      drawTrace = null; if (how !== 'skip') { ink.getContext('2d').drawImage(ghost, 0, 0); x2.clearRect(0, 0, W, W); tint(ghost, '#0F2F38'); hop(c); await well(null, 900); }
    },
    explore: async function (r) { /* the one model so far: a thing goes in or out of a container */
      var q = r.settings, p = BOOT.pics[q.container], yard = el('inout'), home = el('spot out'), box = el('spot box'), back = el('half', p.back ? '<svg viewBox="0 0 100 100">' + p.back + '</svg>' : art(q.container)), front = el('half front', p.front ? '<svg viewBox="0 0 100 100">' + p.front + '</svg>' : ''), pet = item(q.thing, 0), place = q.start;
      pet.classList.add('can', 'pet'); box.append(back, front); yard.append(home, box); yard.append(pet); var set = function (w) { place = w; pet.setAttribute('data-at', w); }; set(q.start); setTray('none'); setBoard([yard]); await sayAll(r.say); quiet(say(r.ask));
      var how = await turn(function (end) {
        S.phase = 'explore'; cue(r.ask, r.hint, function () { hop(pet); }); var go = function (w) { if (place === w) return; poke(); snd.tok(); glide(pet, function () { set(w); }, 460); if (w === q.goal) { noCue(); setTimeout(function () { end(); }, 520 / speed); } };
        pet.onclick = function () { if (!dragged(pet)) go(place === 'inside' ? 'outside' : 'inside'); }; draggable(pet, function () { return [place === 'inside' ? home : box]; }, function (t) { go(t === box ? 'inside' : 'outside'); });
      });
      if (how !== 'skip') await well(r.finding);
    },
    end: async function (r) {
      S.done = true; S.plays++; save(); app.classList.add('sunout'); app.setAttribute('data-end', ''); var nodes = [], c = r.show.slice(); if (r.thing) c.push({ thing: r.thing, count: (r.groups || [1])[0], name: null }); if (c.length) nodes.push(showRow(c)); setTray('finish'); setBoard(nodes); chime();
      for (var k = 0; k < r.say.length; k++) { S.phase = 'say'; await say(r.say[k]); await wait(420); if (k === 0) { $('finish').hidden = false; anim($('finish'), [{ opacity: 0 }, { opacity: 1 }], 400); } } $('finish').hidden = false; S.phase = 'end';
    }
  };
  var links = [], drawTrace = null;
  function ropes() { /* a rope between the two sides of a pair */
    var box = board.querySelector('.pairs'); if (!box) return; var s = box.querySelector('svg.tie'); if (!s) { s = document.createElementNS('http://www.w3.org/2000/svg', 'svg'); s.setAttribute('class', 'tie'); box.append(s); } var b = box.getBoundingClientRect();
    s.innerHTML = links.map(function (l) { var p = l[0].getBoundingClientRect(), q = l[1].getBoundingClientRect(), x = p.right - b.left - 3, y = p.top + p.height / 2 - b.top, u = q.left - b.left + 3, v = q.top + q.height / 2 - b.top; return '<path d="M' + x + ' ' + y + 'C' + (x + 26) + ' ' + (y + 14) + ' ' + (u - 26) + ' ' + (v + 14) + ' ' + u + ' ' + v + '"/>'; }).join('');
  }
  /** Cards in a strip: as many in a row as keeps them largest. */
  function size(box, n) { var W = box.clientWidth, H = box.clientHeight, g = 8 * L.s, best = 0, cols = 1; if (!W || !H) return; for (var k = 1; k <= n; k++) { var rows = Math.ceil(n / k), a = (W - g * (k - 1)) / k, b = (H - g * (rows - 1)) / rows, c = Math.min(a, b * 1.15); if (c > best + 1) { best = c; cols = k; } } box.style.setProperty('--cols', cols); box.style.setProperty('--rows', Math.ceil(n / cols)); box.style.setProperty('--cw', Math.min(best, 190 * L.s) + 'px'); }

  /* ------------------------------------------------ the run */
  function reset() { run++; voice.stop(); noCue(); skipTo = null; drawTrace = null; links = []; S.trace = null; S.line = null; clearCap(); mate(null); board.innerHTML = ''; setTray('none'); $('fx').innerHTML = ''; $('finish').hidden = true; app.classList.remove('sunout'); app.removeAttribute('data-end'); app.removeAttribute('data-n'); }
  async function start(i) {
    reset(); var me = run; app.classList.remove('greet'); app.setAttribute('data-screen', 'play'); S.started = true; layout();
    try {
      for (; i < STEPS.length; i++) {
        guard(me); S.i = i; links = []; var r = STEPS[i]; app.setAttribute('data-step', r.type); app.setAttribute('data-round', r.id); app.setAttribute('data-face', 'warm'); $('sun').style.opacity = Math.min(.9, i / STEPS.length); drawDots(); if (r.type !== 'end') save(); if (opt.onStep) opt.onStep(i, STEPS.length, r);
        await play[r.type](r); guard(me); noCue(); if (r.type === 'end') break; S.phase = 'busy'; clearCap(); setTray('none'); await wait(120);
      }
    } catch (e) { if (!(e instanceof Gone)) throw e; }
  }
  function score(ans) { var q = STEPS.filter(function (r) { return r.check; }); return { of: q.length, seen: q.filter(function (r) { return ans[r.id]; }).length, ok: q.filter(function (r) { return ans[r.id] && ans[r.id].ok; }).length }; }
  function drawDots() { $('dots').innerHTML = STEPS.map(function (r, i) { return '<i class="' + (i < S.i ? 'was' : i === S.i ? 'is' : '') + '"></i>'; }).join(''); }

  /* ------------------------------------------------ screens, language, memory */
  function openScreen() { reset(); S.phase = 'open'; app.classList.add('greet'); app.setAttribute('data-screen', 'open'); app.setAttribute('data-face', 'warm'); $('sun').style.opacity = 0; $('restart').hidden = !resumable(); labels(); layout(); }
  function labels() {
    var u = ui(); root.lang = S.lang; app.setAttribute('data-lang', S.lang); var other = S.lang === 'en' ? 'ne' : 'en';
    var b = function (id, ic, t, l) { var e = $(id); e.innerHTML = '<span' + (l ? ' lang="' + l + '"' : '') + '>' + ic + '</span>'; e.setAttribute('aria-label', t); };
    b('home', A.icon.home, u.home); b('say', A.icon.again, u.say); b('lang', S.lang === 'en' ? 'नेपाली' : 'English', u.toOther, other); $('lang').lang = other;
    $('grownA').textContent = $('grownB').textContent = u.grown; $('restart').textContent = u.restart; $('note').textContent = BOOT.voiceIsAI ? u.note : u.tryNote; $('again').innerHTML = A.icon.play + '<span>' + esc(u.again) + '</span>';
    $('open').querySelectorAll('[data-l]').forEach(function (x) { x.innerHTML = '<span>' + (x.dataset.l === 'ne' ? 'नेपाली' : 'English') + '</span><em>' + A.icon.again + '</em>'; });
    [].forEach.call(host.querySelectorAll('.cd, .slot, .solo, .mats'), function (e) { if (e.paint) e.paint(); }); [].forEach.call(host.querySelectorAll('.grp'), function (g) { if (g.label) g.label.textContent = g.data[S.lang]; }); [].forEach.call(host.querySelectorAll('.it2'), function (i) { if (i.count) i.querySelector('.num').textContent = digit(i.count); if (i.thing) i.setAttribute('aria-label', BOOT.pics[i.thing][S.lang]); });
    if (!$('mate').hidden) $('mate').querySelector('small').textContent = BOOT.people[$('mate').dataset.role].name[S.lang]; if (!$('panel').hidden) drawPanel(); fit(); if (drawTrace) drawTrace();
  }
  function setLang(l) { if (l === S.lang || (l !== 'en' && l !== 'ne')) return; S.lang = l; tell({ type: 'lang', lang: l }); capT.forEach(clearTimeout); capT = []; labels(); if (saved) { saved.lang = l; store(saved); } if (S.phase === 'open') return; if (!voice.restart() && S.line) quiet(say(S.line)); poke(); }
  var saved = null; function store(o) { try { localStorage.setItem(KEY, JSON.stringify(o)); } catch (e) {} }
  function save() { saved = { i: S.i, answers: S.answers, first: S.first, plays: S.plays, done: S.done, lang: S.lang, at: Date.now() }; store(saved); }
  function resumable() { return saved && !saved.done && saved.i > 0 && saved.i < STEPS.length && Date.now() - saved.at < SET.resumeWithinMinutes * 6e4 ? saved.i : 0; }
  try { saved = JSON.parse(localStorage.getItem(KEY)); } catch (e) {}
  if (saved && typeof saved === 'object') { S.answers = saved.answers || {}; S.first = saved.first || {}; S.plays = +saved.plays || 0; S.lang = saved.lang === 'ne' ? 'ne' : 'en'; S.done = !!saved.done; } else saved = null;
  if (BOOT.lang && (!saved || opt.go)) S.lang = BOOT.lang;
  function fresh() { S.answers = {}; S.done = false; }
  $('open').addEventListener('click', function (e) { var b = e.target.closest('[data-l]'); if (!b) return; snd.on(); S.lang = b.dataset.l; tell({ type: 'lang', lang: S.lang }); labels(); snd.tok(); var at = resumable(); if (!at) fresh(); start(at); });
  $('restart').onclick = function () { fresh(); S.i = 0; save(); $('restart').hidden = true; };
  $('lang').onclick = function () { snd.on(); setLang(S.lang === 'en' ? 'ne' : 'en'); };
  $('say').onclick = function () { snd.on(); S.words = true; poke(); if (voice.restart()) return; if (S.line) quiet(say(S.line)); };
  $('home').onclick = function () { if (opt.go || S.phase === 'open') return tell({ type: 'leave' }); openScreen(); };
  $('again').onclick = function () { snd.on(); fresh(); start(0); };
  $('talk').addEventListener('click', function () { if (S.phase === 'say') voice.stop(); });

  /* ------------------------------------------------ for the grown-up */
  var back = null, kbd = false;
  function drawPanel() {
    var g = T.grown[S.lang], s = score(S.first), again = S.plays > 1 ? score(S.answers) : null, put = function (t, q) { return t.replace('{r}', digit(q.ok)).replace('{q}', digit(q.of)); };
    var res = !s.of ? '' : put(s.seen < s.of ? g.noneYet : s.ok === s.of ? g.ready : s.ok === s.of - 1 ? g.almost : g.goAgain, s), rep = again && again.of && again.seen === again.of ? put(g.repeat, again) : '', li = g.honest.slice(); if (BOOT.voiceIsAI) li.push(g.ai); else { li.push(g.device); if (!voice.has('ne')) li.push(g.noNe); }
    $('panel').innerHTML = '<div class="sheet" lang="' + S.lang + '" tabindex="-1"><button type="button" id="shut" aria-label="' + esc(ui().close) + '">' + A.icon.close + '</button><h2 id="ph">' + esc(g.head) + '</h2><p>' + esc(g.idea) + '</p>' + (res ? '<p class="res">' + esc(res) + (rep ? '<small>' + esc(rep) + '</small>' : '') + '</p>' : '') + (g.tryIt ? '<h3>' + esc(g.tryHead) + '</h3><p>' + esc(g.tryIt) + '</p>' : '') + '<h3>' + esc(g.honestHead) + '</h3><ul>' + li.map(function (x) { return '<li>' + esc(x) + '</li>'; }).join('') + '</ul></div>'; $('shut').onclick = closePanel;
  }
  function openPanel() { back = document.activeElement; voice.stop(); $('panel').hidden = false; drawPanel(); $('shut').focus({ preventScroll: true }); }
  function closePanel() { $('panel').hidden = true; if (back) back.focus({ preventScroll: true }); }
  $('grownA').onclick = $('grownB').onclick = openPanel; $('panel').addEventListener('click', function (e) { if (e.target === $('panel')) closePanel(); });
  listen(document, 'keydown', function (e) { kbd = true; if (e.key === 'Escape' && !$('panel').hidden) closePanel(); if (e.key === 'Tab' && !$('panel').hidden) { e.preventDefault(); $('shut').focus(); } }); listen(document, 'pointerdown', function () { kbd = false; });
  listen(document, 'visibilitychange', function () { if (document.hidden) voice.hush(); else voice.restart(); });
  var rz = 0; listen(window, 'resize', function () { cancelAnimationFrame(rz); rz = requestAnimationFrame(function () { layout(); [].forEach.call(board.querySelectorAll('.strip, .pool2, .slots'), function (b) { size(b, b.children.length); }); if (drawTrace) drawTrace(); ropes(); }); });
  app.addEventListener('scroll', function () { app.scrollTop = app.scrollLeft = 0; });

  /* ------------------------------------------------ begin */
  $('guide').innerHTML = A.person(BOOT.people.guide.id); $('open').querySelector('h1 [lang=ne]').textContent = T.title.ne; $('open').querySelector('h1 [lang=en]').textContent = T.title.en; if (BOOT.hosted || opt.tell) app.setAttribute('data-hosted', '');
  labels(); layout(); if (opt.go) { snd.on(); fresh(); start(opt.at || 0); } else openScreen(); tell({ type: 'open' });
  /* cards can change the tray's height after they are laid out: whoever stands beside the words moves with them, never in front of a card */
  if (window.ResizeObserver) { var watch = new ResizeObserver(function () { if (!app.classList.contains('greet')) placeGuide(); }); watch.observe(tray); watch.observe(board); off.push(function () { watch.disconnect(); }); }
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(function () { fit(); if (drawTrace) drawTrace(); });

  var api = {
    go: function (i) { start(Math.max(0, Math.min(STEPS.length - 1, i))); }, setLang: setLang, speed: function (v) { speed = v; },
    state: function () { return { i: S.i, id: step().id, type: step().type, of: STEPS.length, phase: S.phase, lang: S.lang, done: S.done, caption: $('caption').textContent, answers: JSON.parse(JSON.stringify(S.answers)), first: JSON.parse(JSON.stringify(S.first)), score: score(S.first) }; },
    trace: function () { if (S.trace) S.trace(); }, destroy: function () { reset(); off.forEach(function (f) { f(); }); host.innerHTML = ''; }
  };
  window.__steps = api; return api;
};
