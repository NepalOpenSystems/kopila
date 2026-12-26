/* engine.js: plays one lesson in the doko scene. No libraries, no network. The lesson, the characters, the
   words and the clips all arrive in window.BOOT (see core/doko.js), so nothing about a lesson is written here.
   Parts: time, words, sounds, voice, caption, layout, doko, items, lit ground, weather, cards, input,
   rounds, first screen, memory, language, grown-up page. */
(function () {
  'use strict';
  var BOOT = window.BOOT, T = BOOT.lesson, A = window.ART, SET = BOOT.settings, RIG = BOOT.guide.art;
  var KIND = function (id) { return T.things[id]; };
  var $ = function (id) { return document.getElementById(id); };
  var app = $('app'), root = document.documentElement;
  var calm = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)');
  var still = function () { return !!(calm && calm.matches); };
  var KEY = 'lesson:' + T.id;
  /* the app around this page, if there is one */
  function tell(m) { var s = JSON.stringify(m); if (window.ReactNativeWebView) window.ReactNativeWebView.postMessage(s); else if (window.parent !== window) window.parent.postMessage(s, '*'); }

  var S = { lang: 'en', round: 'open', phase: 'open', tag: null, attempt: 1, answers: {}, held: false, started: false, line: null, makeMiss: 0, done: false, first: {}, plays: 0, set: 0, missN: 0 };
  var L = {}, items = [], hits = [], run = 0, speed = 1, moving = 0, kbd = false;

  /* ------------------------------------------------ time: every wait can be cancelled */
  function Gone() {}
  function guard(id) { if (id !== run) throw new Gone(); }
  function wait(ms) {
    var id = run;
    return new Promise(function (ok, no) { setTimeout(function () { id === run ? ok() : no(new Gone()); }, ms / speed); });
  }
  var ease = {
    out: function (t) { return 1 - Math.pow(1 - t, 3); }, io: function (t) { return t < .5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2; },
    fall: function (t) { return t * t; }, lin: function (t) { return t; }
  };
  ease.lift = function (t) { return 1 - Math.pow(1 - t, 3) * (1 + 1.4 * t); }; /* heavy start, soft stop */
  function tween(ms, fn, e) {
    var id = run, t0 = performance.now(); e = e || ease.out; ms /= speed;
    return new Promise(function (ok, no) {
      (function step(now) {
        if (id !== run) return no(new Gone());
        var t = ms <= 0 ? 1 : Math.min(1, Math.max(0, (now - t0) / ms));
        fn(e(t), t);
        t < 1 ? requestAnimationFrame(step) : ok();
      })(t0);
    });
  }
  function quiet(p) { return p.catch(function (e) { if (!(e instanceof Gone)) throw e; }); }

  /* ------------------------------------------------ words */
  var esc = function (s) { return String(s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); };
  function digit(n, l) { return String(n).split('').map(function (c) { return T.digits[l || S.lang].charAt(+c); }).join(''); }
  function fill(str, v, l) {
    return str.replace(/\{(\w+)\}/g, function (_, k) {
      var c = /^[abnt]c$/.test(k), low = k.toLowerCase(), n = v[c ? k[0] : low];
      if (typeof n !== 'number') return n === undefined ? '' : n;
      var w = (c ? T.counted : T.words)[l][n];
      return !c && k !== low ? w.charAt(0).toUpperCase() + w.slice(1) : w;
    });
  }
  function textOf(id, v, l) {
    if (id === 'n') return T.words[l][v.n];
    return fill(T.lines[id][l], v || {}, l);
  }
  function numbersIn(id, v) { /* which numbers a clip key needs, from the template itself */
    if (id === 'n') return [v.n];
    var t = T.lines[id].en + T.lines[id].ne, o = [];
    ['a', 'b', 'n', 't'].forEach(function (k) { if (new RegExp('\\{(' + k + 'c?|' + k.toUpperCase() + ')\\}').test(t) && !(k === 'n' && o.length === 2)) o.push(v[k]); });
    return o;
  }
  function clipKey(id, v, l) { var n = numbersIn(id, v || {}); return l + '/' + id + (n.length ? '/' + n.join('-') : ''); }
  var ui = function () { return T.ui[S.lang]; };

  /* ------------------------------------------------ sounds and voice: see voice.js */
  var snd = window.SOUNDS(), voice = window.VOICE({
    snd: snd, app: app, clips: BOOT.clips, started: function () { return S.started; }, speed: function () { return speed; },
    words: function (c) { return { lang: S.lang, text: textOf(c.id, c.v, S.lang), key: clipKey(c.id, c.v, S.lang), ms: c.id === 'n' ? 420 : 0 }; },
    caption: function (c, text, ms) { caption(c, text, ms); }
  });

  /* ------------------------------------------------ caption: one sentence at a time, resting on the last */
  var capT = [], capText = '';
  function sentences(text) { return (text.match(/[^.!?।]+[.!?।]+/g) || [text]).map(function (s) { return s.trim(); }); }
  function caption(c, text, ms) {
    if (c.id === 'n') { $('live').lang = S.lang; $('live').textContent = text; return; }
    capT.forEach(clearTimeout); capT = [];
    if (T.lines[c.id].hidden && !S.words) { capText = $('caption').textContent = ''; $('live').lang = S.lang; $('live').textContent = text; return; } /* to be listened to; "say it again" shows it */
    var parts = sentences(text), total = text.length, at = 0;
    if (c.id === 'right') parts = [text];
    $('live').lang = S.lang; $('live').textContent = text;
    parts.forEach(function (p) { var d = ms * at / total; at += p.length; if (!d) showCap(p); else capT.push(setTimeout(function () { showCap(p); }, d / speed)); });
  }
  function showCap(p) {
    capText = p; var c = $('caption'); c.lang = S.lang; c.textContent = p;
    var size = Math.min(28 * L.s, 38), lo = 17;
    c.style.whiteSpace = 'nowrap'; c.style.fontSize = size + 'px';
    var g = document.createRange(); g.selectNodeContents(c); var need = g.getBoundingClientRect().width, have = c.clientWidth;
    if (need > have * .96) size = Math.max(lo, size * have / need * .96);
    c.style.fontSize = size + 'px'; if (size === lo) c.style.whiteSpace = 'normal';
  }
  function clearCap() { capT.forEach(clearTimeout); capT = []; capText = ''; $('caption').textContent = ''; }

  function say(id, v) {
    var ln = T.lines[id], me = run, face = ln ? ln.face : null;
    if (id !== 'n') { if (S.line && S.line.id !== id) S.words = false; S.line = { id: id, v: v || {} }; setFace(face); }
    return voice.play(id, v, face).then(function () { guard(me); });
  }
  function setFace(f) { if (f) app.setAttribute('data-face', f); }

  /* ------------------------------------------------ layout: one scene, recomposed for the screen.
     s is the scene's unit (1px on a 360x640 phone). Everything that moves asks spot() or doko's pose
     where it belongs on every frame, so turning the phone mid-movement cannot strand anything. */
  var greeting = function () { return S.round === 'open'; };
  function mix(a, b, t) { return a + (b - a) * t; }
  function layout() {
    var w = app.clientWidth, h = app.clientHeight, wide = w / h > 1.12 && w >= 560, s, o = {};
    o.w = w; o.h = h; o.wide = wide;
    if (wide) {
      o.panel = Math.max(230, Math.min(470, w * .33)); o.sw = w - o.panel;
      s = Math.min(o.sw / 430, h / 500, 2.1); o.bar = Math.max(48, Math.min(76, 44 * s));
      o.capH = 46 * s; o.front = h - o.capH - 18 * s; o.low = o.front; o.wallH = Math.max(156 * s, 134);
    } else {
      s = Math.min(w / 360, h / 640, 1.7); o.sw = w; o.bar = 56 * Math.min(s, 1.35);
      o.capH = 40 * s; o.front = h - 230 * s; o.low = h - 128 * s; o.wallH = 246 * s;
    }
    o.s = o.u = s; o.d = s * 1.06; o.mid = o.sw / 2; o.cx = o.mid + (wide ? 8 : 14) * s; o.pan = 0; o.pad = wide ? Math.ceil(w / 2 - o.mid) + 2 : 0; o.eave = o.bar; o.it = 74 * s;
    /* the basket: where it stands, and how far it may rise without covering the bar */
    var ground = o.bar + 40 * s + 173 * o.d, spare = Math.max(0, o.front - ground - 124 * s);
    o.dokoY = ground + spare * .5; o.gy = o.dokoY - 192 * o.d;
    o.upK = .84; o.gyUp = o.bar + 9 * s - 19 * o.d * o.upK; o.rimUp = o.gyUp + 207 * o.d * o.upK;
    o.travel = o.gy + 205 * o.d - o.rimUp;
    o.horizon = o.dokoY - 104 * s;
    /* the count row, well clear of the lifted basket */
    if (wide) o.countY = o.front - 38 * s; else { var left = h - o.rimUp - 292 * s; o.countY = o.rimUp + 136 * s + Math.max(0, left) * .34; }
    o.gdx = Math.max(74 * s, 65); o.gdy = 63 * s; o.gx = wide ? Math.min(o.sw / 2 - o.gdx / 2 - 46 * s, 184 * s) : w / 2 - 90 * s;
    o.hit = Math.max(o.it, 64);
    o.jh = Math.min(o.horizon + 24 * s - o.bar - 10 * s, 218 * s);
    o.jx = wide ? Math.max(2, o.cx - 128 * o.d - o.jh * .42) : 2 * s;
    o.doorX = wide ? o.cx + 138 * s : w - 72 * s; o.tapX = wide ? o.cx + 262 * s : 0; o.wash = wide ? o.jx - 126 * s : 0;
    if (wide && o.tapX > w - 30) o.tapX = 0;
    /* the first picture: the guide behind the low wall, basket swinging beside her */
    o.wallY = h - o.wallH;
    o.open = { x: wide ? w * .39 : w * .665, y: o.wallY - (wide ? 20 : 30) * s, k: 1, tilt: 0 };
    /* the last picture: a lower, wider yard with the sun in it */
    var e = o.end = { hen: (wide ? 372 : 366) * s + (wide ? 0 : Math.max(0, h - 640 * s) * .42) };
    if (wide) e.hen = h * .735;
    e.hz = e.hen - (wide ? 132 : 116) * s; e.jh = Math.min((wide ? 262 : 226) * s, e.hen - 14 * s - o.bar - 8 * s); e.jx = wide ? o.cx - 214 * s : -6 * s;
    e.hw = (wide ? 222 : 204) * s; e.hx = wide ? o.cx + 34 * s : w * .65; e.sun = wide ? w * .72 : w * .8;
    o.mid0 = o.mid; o.cx0 = o.cx; o.jx0 = o.jx;
    e.doko = { x: wide ? o.cx + 214 * s : w * .415, y: e.hz + (wide ? 26 : 13) * s, k: wide ? .56 : .3, tilt: 0 };
    L = o;
    var css = root.style; css.setProperty('--s', s + 'px'); css.setProperty('--dk', o.d + 'px'); css.setProperty('--it', o.it + 'px'); css.setProperty('--bar', o.bar + 'px'); css.setProperty('--wall', o.wallH + 'px');
    css.setProperty('--ibh', Math.max(48, Math.min(64, 48 * s)) + 'px');
    if (wide) app.setAttribute('data-wide', ''); else app.removeAttribute('data-wide');
    var c = $('cards').style;
    if (wide) {
      var cw = o.panel - 34, ch = Math.min(h - o.bar - 40, cw * .92);
      c.left = o.sw + 6 + 'px'; c.width = cw + 'px'; c.height = ch + 'px'; c.top = o.bar + (h - o.bar - ch) * .55 + 'px';
      css.setProperty('--num', Math.min(74, ch * .29) + 'px');
    } else {
      var full = Math.min(w - 20 * s, 400 * s);
      c.left = (w - full) / 2 + 'px'; c.width = full + 'px'; c.height = 158 * s + 'px'; c.top = h - 168 * s + 'px';
      css.setProperty('--num', 52 * s + 'px');
    }
    $('finish').style.left = wide ? o.sw - 10 + 'px' : 0;
    /* on a wide screen the yard is drawn wider than the window, so the whole picture can slide */
    var yard = Object.create(o); yard.w = w + o.pad; yard.doorX = o.doorX + o.pad; yard.wash = o.wash && o.wash + o.pad; yard.tapX = o.tapX && o.tapX + o.pad;
    $('bg').innerHTML = '<div id="yard" style="left:' + -o.pad + 'px">' + A.courtyard(yard) + '</div>' + A.frame(o); $('sun').innerHTML = A.sunlight(o); $('sunny').innerHTML = A.sunny(o);
    rain.size(); aim(true); if (capText) showCap(capText);
  }
  /* the camera, for wide screens: the scene keeps to the space beside the number cards while they are
     up, and to the middle of the window when they are away. With the total beside it, row and card fit. */
  var cam = { side: false, raf: 0 };
  function totalW() { return (L.wide ? 176 : 212) * L.s; }
  function camTo() {
    if (!L.wide || greeting() || S.round === 'end' || cam.side || !$('cards').classList.contains('away')) return 0;
    var g = S.show ? split(counted()) : null, m = L.w / 2; if (g && g.n) m = Math.min(m, L.w - 16 - totalW() - 26 * L.s - row(g).half);
    return Math.max(0, m - L.mid0);
  }
  function setPan(x) { L.pan = x; L.mid = L.mid0 + x; L.cx = L.cx0 + x; L.jx = L.jx0 + x; var y = $('yard'); if (y) y.style.transform = 'translateX(' + x + 'px)'; placeCap(); placeGuide(); placeAll(); applyDoko(); placeTotal(); }
  function aim(snap) {
    cancelAnimationFrame(cam.raf); var from = L.pan, to = camTo(), on = L, t0 = performance.now(), ms = (S.round === 'end' ? 1000 : 560) / speed;
    if (snap || still() || Math.abs(to - from) < 1) { if (snap || to !== from) setPan(to); return; }
    (function step(now) { if (on !== L) return; var t = Math.min(1, Math.max(0, (now - t0) / ms)); setPan(mix(from, to, ease.io(t))); if (t < 1) cam.raf = requestAnimationFrame(step); })(t0);
  }
  function placeCap() { /* the caption sits just above whatever the hand uses next */
    var k = $('caption').style, s = L.s, h = L.h, cards = !$('cards').classList.contains('away');
    k.height = L.capH + 'px';
    if (greeting()) { k.left = '16px'; k.width = L.w - 32 + 'px'; k.top = h - L.wallH * .5 - L.capH * .5 + 'px'; }
    else if (L.wide) { k.left = L.mid - L.sw / 2 + 16 + 'px'; k.width = L.sw - 32 + 'px'; k.top = h - L.capH - 8 * s + 'px'; }
    else { k.left = '12px'; k.width = L.w - 24 + 'px'; k.top = (cards ? h - 212 * s : S.round === 'end' ? L.end.hen + 52 * s : S.show ? L.countY + 118 * s : h - 104 * s) + 'px'; }
    if (S.round === 'end' && L.wide) k.top = Math.min(h - L.capH - 8 * s, L.end.hen + 56 * s) + 'px';
  }
  function guideSpot() {
    if (greeting()) { /* she comes close to say hello, leaning on the wall */
      var h = Math.min((L.wallY - L.bar - 4 * L.s) / .6, L.wide ? L.h : 372 * L.s); return [(L.wide ? L.w * .73 : L.w * .29 + (L.w - 360 * L.s) * .12) - h * .262, L.wallY - h * .615, h];
    }
    if (S.round === 'end') return [L.end.jx, L.end.hen - 12 * L.s - L.end.jh, L.end.jh];
    return [L.jx, L.horizon + 24 * L.s - L.jh, L.jh];
  }
  function placeGuide() {
    var j = $('guide'), p = guideSpot(), front = greeting();
    j.classList.toggle('front', front); app.classList.toggle('greet', front);
    j.style.height = p[2] + 'px'; j.style.width = p[2] * RIG.size[0] / RIG.size[1] + 'px'; j.style.transform = 'translate(' + p[0] + 'px,' + p[1] + 'px)';
    L.jNow = { x: p[0], y: p[1], k: p[2] / RIG.size[1] };
  }

  /* ------------------------------------------------ the doko. p is how far it is open: 0 down, 1 up.
     `pose` and q let it hang somewhere else: beside the guide at the start, set aside in the sun at the end. */
  var doko = { p: 0, tilt: 0, sq: 0, busy: false, pose: null, q: 0, fwd: 0 }, dkNodes, dkCap, dkS = 9;
  function dokoAt() {
    var p = doko.p, x = L.cx, y = mix(L.gy, L.gyUp, p), k = mix(1, L.upK, p), P = doko.pose && (doko.pose === 'end' ? L.end.doko : L.open);
    if (P) { x = mix(x, P.x, doko.q); y = mix(y, P.y - 192 * L.d * P.k - p * 52 * L.s, doko.q); k = mix(k, P.k, doko.q); }
    return { x: x, y: y, k: k };
  }
  function applyDoko() {
    if (!dkNodes || !L.s) return;
    var s = L.s, d = L.d, a = dokoAt(), p = Math.max(0, Math.min(1, doko.p)), end = S.round === 'end';
    var view = Math.round((.17 - .37 * Math.min(1, p * 1.1)) * 50) / 50;
    if (view !== dkS) { dkS = view; A.poseDoko(dkNodes, view); dkCap.style.display = view > .02 ? '' : 'none'; }
    var tf = 'translate(' + (a.x - 130 * d) + 'px,' + a.y + 'px) rotate(' + doko.tilt + 'deg) scale(' + a.k * (1 + doko.sq) + ',' + a.k * (1 - doko.sq) + ')';
    $('dokoB').style.transform = $('dokoF').style.transform = tf;
    $('dokoHit').style.transform = 'translate(' + (a.x - 118 * d) + 'px,' + (a.y - 4 * d) + 'px)';
    /* the tag hangs above the basket; when the basket is up it slides on to the empty crown */
    $('tag').style.transform = 'translateY(' + mix(-20 * d, 34 * d, Math.min(1, p * 1.2)) + 'px)';
    /* light spills from the rim to wherever the chicks are */
    var beam = end ? 0 : Math.min(1, p * 1.4), rimY = a.y + 186 * d * a.k, wT = 110 * d * a.k, gY = mix(L.dokoY + 12 * s, L.countY - 8 * s, doko.fwd), wB = mix((116 + 26 * p) * s, S.span || 150 * s, doko.fwd), bx = mix(a.x, S.spanX || L.mid, doko.fwd), tx = doko.tilt * -1.2 * s;
    if (doko.pose === 'open' && doko.q > .5) gY = Math.min(gY, L.open.y + 14 * s), bx = a.x;
    $('beamP').setAttribute('d', 'M' + (a.x - wT + tx) + ' ' + rimY + 'H' + (a.x + wT + tx) + 'L' + (bx + wB) + ' ' + gY + 'Q' + bx + ' ' + (gY + 34 * s) + ' ' + (bx - wB) + ' ' + gY + 'Z');
    $('beam').style.opacity = beam;
    var g = $('glow'), op = end ? 0 : (.3 + .7 * beam) * (1 - doko.fwd), gx = doko.pose === 'open' ? a.x : L.cx, gg = doko.pose === 'open' ? mix(L.dokoY, L.open.y, doko.q) : L.dokoY;
    g.style.opacity = op; g.style.transform = 'translate(' + (gx - 165 * s) + 'px,' + (gg - 50 * s) + 'px) scale(' + (.88 + .16 * p) + ')';
    /* the rope runs from the basket, over the eave beam, to the guide's hand */
    var j = L.jNow; if (!j) return; var away = end || greeting();
    var deg = away ? 0 : -104 + 66 * p, r = deg * Math.PI / 180, arm = RIG.armLength;
    var arr = $('guide').querySelector('.jArmR'); if (arr) arr.style.transform = 'rotate(' + deg + 'deg)';
    var hx = j.x + (RIG.shoulder[0] - arm * Math.sin(r)) * j.k, hy = j.y + (RIG.shoulder[1] + arm * Math.cos(r)) * j.k;
    $('ropeA').setAttribute('d', end ? '' : 'M' + a.x + ' ' + (a.y + 26 * d * a.k) + 'V' + (L.eave - 6));
    $('ropeB').setAttribute('d', away ? '' : 'M' + (j.x + RIG.ropeSide * j.k) + ' ' + (L.eave - 6) + 'L' + hx + ' ' + hy + 'q' + 3 * s + ' ' + 10 * s + ' 0 ' + 20 * s);
  }
  async function moved(fn) { var id = run; moving++; try { return await fn(); } finally { if (id === run) moving--; } }
  function setLift(p) { snd.creak(p * L.travel); doko.p = p; applyDoko(); }
  function liftTo(to, ms) {
    var from = doko.p, t0 = doko.tilt;
    return moved(async function () {
      await tween(still() ? 160 : ms || 640, function (e, t) { doko.tilt = t0 * (1 - e) + (still() ? 0 : Math.sin(t * Math.PI * 2) * -1.6 * (1 - t)); setLift(from + (to - from) * e); }, ease.lift);
      doko.tilt = 0; applyDoko();
    });
  }
  function drop() {
    var from = doko.p, t0 = doko.tilt; if (from < .01) { doko.p = doko.tilt = 0; applyDoko(); return Promise.resolve(); }
    return moved(async function () {
      var id = run;
      try {
        await tween(still() ? 140 : 130 + 130 * Math.sqrt(from), function (e) { doko.tilt = t0 * (1 - e); doko.p = from * (1 - e); applyDoko(); }, ease.fall);
        snd.thup(); if (from > .25) splash();
        if (!still()) await tween(210, function (e, t) { doko.sq = Math.sin(t * Math.PI) * .035 * from; applyDoko(); }, ease.lin);
      } finally { if (id === run) { doko.sq = doko.p = doko.tilt = 0; applyDoko(); } }
    });
  }
  async function rock(amp) { /* "I can be lifted": the rim rises 12px and settles */
    if (still()) { $('pull').animate([{ opacity: 1 }, { opacity: .35 }, { opacity: 1 }], { duration: 900 }); return; }
    if (doko.busy || moving || drag) return; amp = (amp || 12) * Math.max(1, L.s * .8) / L.travel;
    await tween(620, function (e, t) { if (drag || doko.busy || moving) return; doko.p = Math.sin(Math.min(1, t * 1.5) * Math.PI) * amp; doko.tilt = Math.sin(t * Math.PI * 2) * 1.3; applyDoko(); }, ease.lin);
    if (!drag && !doko.busy && !moving) { doko.p = doko.tilt = 0; applyDoko(); snd.tone(120, 60, .08, .12); }
  }
  function splash() {
    if (still() || S.round === 'end') return; var a = dokoAt(), gy = a.y + 196 * L.d * a.k;
    for (var i = 0; i < 10; i++) (function (i) {
      var d = document.createElement('div'), side = i % 2 ? 1 : -1, x = a.x + side * (60 + i * 7) * L.s, y = gy; d.className = 'drop'; $('fx').append(d);
      d.animate([{ transform: 'translate(' + x + 'px,' + y + 'px)', opacity: .9 }, { transform: 'translate(' + (x + side * (12 + i * 3) * L.s) + 'px,' + (y - (12 + i % 4 * 6) * L.s) + 'px)', opacity: .9, offset: .45 }, { transform: 'translate(' + (x + side * (22 + i * 4) * L.s) + 'px,' + (y + 9 * L.s) + 'px) scale(.5)', opacity: 0 }], { duration: 380 + i * 14, easing: 'ease-out' }).onfinish = function () { d.remove(); };
    })(i);
  }

  /* ------------------------------------------------ things to count.
     it.at says where each one is: home (outside, in its group), in (under the basket), count (the lit
     row) or end. The two groups are never merged into one heap: every arrangement keeps a gap. */
  var FORM = { 1: [[0, 0]], 2: [[-.5, 0], [.5, 0]], 3: [[-.5, 0], [.5, 0], [0, -1]], 4: [[-.5, 0], [.5, 0], [-.5, -1], [.5, -1]], 5: [[-1, 0], [0, 0], [1, 0], [-.5, -1], [.5, -1]] };
  function insiders() { return items.filter(function (i) { return i.at === 'in'; }).sort(bySide); }
  function bySide(a, b) { return a.side === b.side ? a.i - b.i : a.side < b.side ? -1 : 1; }
  function counted() { return items.filter(function (i) { return i.at === 'count'; }).sort(bySide); }
  function split(list) { var a = list.filter(function (i) { return i.side !== 'b'; }), b = list.filter(function (i) { return i.side === 'b'; }); return { a: a, b: b, n: list.length }; }
  /* where cluster a and cluster b go in the lit row: always left to right, a clear gap between */
  var EDGE = .5, SWELL = .06; /* how far a pool reaches past its last thing; how much more when joined */
  function row(g) {
    /* the joined pool, its bright edge and 8px of air must fit. Cobs are upright and need more room. */
    var corn = items[0] && KIND(items[0].kind).tall, W = (L.wide ? Math.min(L.sw, L.w * .54) : L.sw) - 16 - 10 * L.s, n = g.n, two = g.a.length && g.b.length, gap = two ? (corn ? .42 : .56) : 0, step = corn ? .9 : .72, edge = 2 * (EDGE + SWELL);
    var k = Math.min((L.wide ? 1.42 : 1.3) * L.it, W / ((n - 1) * step + gap + edge)), dx = n < 2 ? 0 : Math.min(corn ? .96 : .86, (W / k - gap - edge) / (n - 1)), full = ((n - 1) * dx + gap) * k;
    return { k: k, x0: L.mid - full / 2, dx: dx * k, gap: gap * k, full: full, flat: corn, half: full / 2 + (EDGE + SWELL) * k + 5 * L.s };
  }
  function spot(it) { /* [x, y, size, row behind?] */
    var s = L.s, d = L.d, g, own, i, f, c;
    if (it.at === 'end') return endSpot(it);
    if (it.at === 'count') {
      g = split(counted()); var r = row(g), k; own = it.side === 'b' ? g.b : g.a; i = own.indexOf(it); k = i + (it.side === 'b' ? g.a.length : 0);
      return [r.x0 + k * r.dx + (it.side === 'b' ? r.gap : 0), L.countY - (i % 2 && !r.flat ? .3 * r.k : 0), r.k / L.it, r.flat ? 0 : i % 2];
    }
    if (it.at === 'in') {
      g = split(S.round === 'make' ? insiders() : items); own = it.side === 'b' ? g.b : g.a; i = own.indexOf(it); f = FORM[Math.min(5, own.length)][i] || [0, 0];
      var u = (it.of === 5 ? 50 : 40) * d, wa = g.a.length > 1 ? u : 0, wb = g.b.length > 1 ? u : 0; c = 0;
      if (g.a.length && g.b.length) { var sep = (wa + wb) / 2 + 72 * d; c = it.side === 'b' ? sep / 2 + (wa - wb) / 4 : -sep / 2 + (wa - wb) / 4; }
      return [L.cx + c + f[0] * u, L.dokoY + 3 * s + f[1] * 37 * d, .74, f[1] ? 1 : 0];
    }
    var n = it.of, low = S.low ? L.low : L.front;
    if (it.side === 'row') { f = FORM[n] ? FORM[n][it.i] : [it.i - (n - 1) / 2, 0]; return [L.mid + f[0] * Math.max(94 * s, 66), low - 4 * s + f[1] * (L.wide ? 62 : 72) * s, 1, f[1] ? 1 : 0]; }
    f = FORM[n][it.i]; c = L.mid + (it.side === 'a' ? -1 : 1) * L.gx;
    return [c + f[0] * (KIND(it.kind).tall ? Math.max(63 * s, 56) : L.gdx), low - 2 * s + f[1] * (S.low && !L.wide ? 74 * s : L.gdy) - (n < 3 ? 12 * s : 0), 1, f[1] ? 1 : 0];
  }
  function endSpot(it) {
    var k = items.indexOf(it), n = items.length, w = (L.wide ? 58 : 50) * L.s, x = L.end.hx + (k - (n - 1) / 2) * w - 10 * L.s;
    return [x, L.end.hen + (k % 2 ? 12 : 27) * L.s, L.wide ? .98 : .92, k % 2];
  }
  function put(it, x, y, k, hop) {
    it.x = x; it.y = y; it.k = k; it.el.style.transform = 'translate(' + (x - L.it / 2) + 'px,' + (y - L.it) + 'px) scale(' + k + ')';
    it.art.style.transform = hop ? 'translateY(' + -hop + 'px)' : ''; if (it.hit) placeHit(it);
  }
  function place(it) { var q = spot(it); put(it, q[0], q[1], q[2]); zed(it); }
  function placeHit(it) { /* 72px targets where there is room; under the weave only as big as the chick */
    var inn = it.at === 'in', z = inn ? L.it * .74 : Math.max(L.hit, L.it * it.k), back = it.at === 'home' && spot(it)[3], y = it.y - z;
    if (back) y = it.y + (S.low && !L.wide ? 74 * L.s : it.side === 'row' ? (L.wide ? 62 : 72) * L.s : L.gdy) - 2 * z;
    if (inn) { z = Math.min(z, 48 * L.s); y = it.y - z; }
    it.hit.style.width = it.hit.style.height = z + 'px'; it.hit.style.transform = 'translate(' + (it.x - z / 2) + 'px,' + y + 'px)'; it.hit.classList.toggle('in', inn);
  }
  function zed(it) { var b = spot(it)[3]; it.el.style.zIndex = it.at === 'in' ? 24 - b * 3 : it.at === 'count' ? 36 - b * 2 : it.at === 'end' ? 26 - b : 34 - b * 3; }
  function face(it, dir) { it.dir = dir; it.flip.style.transform = dir < 0 ? 'scaleX(-1)' : ''; }
  function rest(it) { if (KIND(it.kind).moves !== 'walk') { it.flip.style.transform = ''; return; } face(it, it.side === 'b' || (it.side === 'row' && it.i % 5 > 1 && it.i !== 3) ? -1 : 1); }
  function make(kind, side, i, of) {
    var el = document.createElement('div'), n = items.length;
    el.className = 'it'; el.dataset.k = KIND(kind).moves; el.style.setProperty('--d', -(n * .37) + 's');
    el.innerHTML = '<div class="ring"></div><div class="halo"></div><div class="sh"></div><div class="art"><div class="flip">' + A.thing(kind, n) + '</div></div><div class="num"></div>';
    $('items').append(el);
    var it = { kind: kind, side: side, i: i, of: of, id: n, at: 'home', k: 1, el: el, art: el.querySelector('.art'), flip: el.querySelector('.flip'), numEl: el.querySelector('.num') };
    if (KIND(kind).moves === 'walk') el.querySelector('.bod').style.rotate = [0, -4, 3, -2, 5, -3, 2, 4][n % 8] + 'deg';
    items.push(it); rest(it); return it;
  }
  function voiceOf(it) { snd[KIND(it.kind).sound](it.id); }
  function go(it, ms) { /* walk to wherever spot(it) says, asking again on every frame */
    var me = it.mover = {}, on = L, x0 = it.x, y0 = it.y, k0 = it.k, q = spot(it), dist = Math.hypot(q[0] - x0, q[1] - y0);
    if (dist < 1 && Math.abs(q[2] - k0) < .01) { it.mover = null; place(it); return Promise.resolve(); }
    if (still()) return moved(async function () { await tween(120, function (e) { it.el.style.opacity = 1 - e; }); place(it); await tween(120, function (e) { it.el.style.opacity = e; }); it.mover = null; });
    ms = ms || Math.max(300, Math.min(760, dist / L.s * 3.2)); var hops = Math.max(1, Math.round(dist / (46 * L.s))), roll = KIND(it.kind).moves === 'roll' && dist > 60 * L.s, right = q[0] > x0;
    if (KIND(it.kind).moves === 'walk' && Math.abs(q[0] - x0) > 6) face(it, right ? 1 : -1);
    it.el.classList.add('run'); var id = run;
    return moved(async function () {
      try {
        await tween(ms, function (e, t) {
          if (it.mover !== me) return; if (on !== L) { x0 *= L.w / on.w; y0 *= L.h / on.h; on = L; }
          q = spot(it); put(it, mix(x0, q[0], e), mix(y0, q[1], e), mix(k0, q[2], e), Math.abs(Math.sin(t * Math.PI * hops)) * (roll ? 5 : 13) * L.s);
          if (roll) it.flip.style.transform = 'rotate(' + (1 - e) * (right ? -300 : 300) + 'deg)'; if (t > .4) zed(it);
        }, ease.io);
      } finally { if (id === run && it.mover === me) { it.mover = null; it.el.classList.remove('run'); place(it); } }
    });
  }
  function placeAll() {
    items.forEach(function (it) { if (!it.mover) place(it); });
    hits.forEach(function (h) { if (h.place) h.place(); }); drawPool();
    if (greeting()) placeOpen(); placeHen();
  }
  function light(it, n, silent) {
    var c = it.el.classList, inn = it.hit && it.at === 'in'; c.toggle('lit', n !== null); c.toggle('has', n !== null); c.toggle('dot', !!silent); c.toggle('over', !!inn);
    it.count = n; it.marked = n !== null; it.numEl.textContent = n && !silent ? digit(n) : ''; it.numEl.lang = S.lang;
    if (it.hit) it.hit.innerHTML = n && inn ? '<span class="mark' + (silent ? ' plain' : '') + '">' + it.numEl.textContent + '</span>' : ''; nameHit(it);
  }
  function unlight() { items.forEach(function (it) { light(it, null); }); }
  function hop(it, h) { if (still()) { it.art.animate([{ filter: 'none' }, { filter: 'brightness(1.16) drop-shadow(0 0 5px #fff)' }, { filter: 'none' }], { duration: 500 }); return; } it.art.animate([{ transform: 'none' }, { transform: 'scale(1.05,.92)', offset: .18 }, { transform: 'translateY(' + -(h || 15) * L.s + 'px)', offset: .5 }, { transform: 'scale(1.05,.93)', offset: .84 }, { transform: 'none' }], { duration: 460, easing: 'ease-in-out' }); }
  function clearItems() { items.forEach(function (i) { i.el.remove(); }); items = []; clearHits(); }
  function clearHits() { hits.forEach(function (h) { h.dead = true; h.el.remove(); }); hits = []; $('hits').className = ''; items.forEach(function (i) { i.hit = null; i.el.classList.remove('can', 'over'); }); }
  function addHit(label, fn, place, list) {
    var b = document.createElement('button'); b.type = 'button'; b.setAttribute('aria-label', label); b.lang = S.lang; $('hits').append(b);
    var h = { el: b, place: place, list: list, act: function () { if (h.dead) return; poke(); fn(); } }; b.addEventListener('click', function () { if (eatClick()) return; snd.on(); h.act(); }); hits.push(h); return h;
  }
  function itemHit(it, fn) { var h = addHit('', function () { fn(it); }, null, [it]); h.it = it; it.hit = h.el; nameHit(it); placeHit(it); it.el.classList.add('can'); return h; }
  function nameHit(it) { /* "Chick 2 of 5, counted" */
    if (!it.hit) return; var u = ui(), t = u.which.replace('{thing}', KIND(it.kind)[S.lang]).replace('{i}', num(items.indexOf(it) + 1)).replace('{of}', num(items.length));
    it.hit.setAttribute('aria-label', t + (S.phase === 'make' && it.at === 'in' ? ', ' + u.inside : '') + (it.marked ? ', ' + u.counted : '')); it.hit.lang = S.lang;
  }
  function num(n) { return String(n).split('').map(function (c) { return S.lang === 'ne' ? String.fromCharCode(0x966 + +c) : c; }).join(''); }

  /* ------------------------------------------------ the lit ground: one pool for each group, which flow
     into one when we say "altogether". m: 0 apart, 1 one whole. */
  var pool = { m: 0, o: 0 };
  function drawPool() {
    var g = split(counted()), el = $('pool'); el.style.opacity = pool.o; if (!g.n) { S.span = 0; return; }
    var r = row(g), base = L.countY - .08 * r.k, ry = .36 * r.k, box = function (x0, x1) { return { x: (x0 + x1) / 2, rx: (x1 - x0) / 2 + EDGE * r.k }; };
    var na = g.a.length, nb = g.b.length, all = box(r.x0, r.x0 + r.full), A1 = na ? box(r.x0, r.x0 + (na - 1) * r.dx) : all, B1 = nb ? box(r.x0 + na * r.dx + (na ? r.gap : 0), r.x0 + r.full) : all;
    if (!na) A1 = B1; if (!nb) B1 = A1; all.rx += SWELL * r.k; S.span = all.rx * .92; S.spanX = all.x;
    var set = function (id, b, grow) { var e = $(id), m = pool.m; e.setAttribute('cx', mix(b.x, all.x, m)); e.setAttribute('cy', base); e.setAttribute('rx', mix(b.rx, all.rx, m) + grow); e.setAttribute('ry', mix(ry, ry * 1.34, m) + grow * .5); };
    var e = 5 * L.s; set('pA0', A1, e); set('pB0', B1, e); set('pA', A1, 0); set('pB', B1, 0);
    ['pg', 'pr'].forEach(function (id) { var q = $(id); q.setAttribute('cx', all.x); q.setAttribute('cy', base); q.setAttribute('r', all.rx); q.setAttribute('gradientTransform', 'translate(0 ' + base * .6 + ') scale(1 .4)'); });
  }
  function flow(key, to, ms) { var from = pool[key]; return tween(still() ? 160 : ms, function (e) { pool[key] = mix(from, to, e); drawPool(); applyDoko(); }, ease.io); }

  /* ------------------------------------------------ the total, on one card, with both groups still visible in its dots */
  function placeTotal() {
    var e = $('fx').querySelector('.total:not(.gone)'); if (!e) return; var s = L.s, w = totalW(), h = (L.wide ? 196 : 84) * s, half = L.wide ? row(split(counted())).half : 0;
    e.style.width = w + 'px'; e.style.height = h + 'px'; e.style.left = (L.wide ? Math.min((L.mid + half + L.w) / 2, L.mid + half + 56 * s + w / 2, L.w - 16 - w / 2) : L.mid) - w / 2 + 'px'; e.style.top = (L.wide ? L.countY - 62 * s - h / 2 : L.countY + 30 * s) + 'px';
  }
  function totalFace(v) { var some = function (n) { return new Array(n + 1).join('<i></i>'); }; return '<b lang="' + S.lang + '">' + digit(v.n) + '</b><span class="two"><span style="--dc:' + (v.a > 2 ? 2 : v.a) + '">' + some(v.a) + '</span>' + (v.b ? '<u></u><span style="--dc:' + (v.b > 2 ? 2 : v.b) + '">' + some(v.b) + '</span>' : '') + '</span>'; }
  function showTotal(v, from) { /* from: the child's own tag, which becomes the total */
    var e = document.createElement('div'); e.className = 'total'; e.innerHTML = totalFace(v); $('fx').append(e); S.total = v; placeTotal();
    var q = e.getBoundingClientRect(), a = from && { x: from.left + from.width / 2 - q.left - q.width / 2, y: from.top + from.height / 2 - q.top - q.height / 2 };
    e.animate(still() ? [{ opacity: 0 }, { opacity: 1 }] : a ? [{ transform: 'translate(' + a.x + 'px,' + a.y + 'px) scale(.42)' }, { transform: 'scale(1.06)', offset: .8 }, { transform: 'none' }] : [{ opacity: 0, transform: 'translateY(14px) scale(.8)' }, { opacity: 1, transform: 'none' }], { duration: still() ? 200 : a ? 560 : 320, easing: 'cubic-bezier(.3,.7,.3,1)' });
    return e;
  }
  function clearShow() { S.show = false; S.total = null; app.classList.remove('whole', 'lit'); var e = $('fx').querySelector('.total:not(.gone)'); if (e) { var f = e.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 180, fill: 'forwards' }); e.classList.add('gone'); f.onfinish = function () { e.remove(); }; } }


  /* ------------------------------------------------ weather is the only progress bar */
  var rain = (function () {
    var c = $('rain'), g = c.getContext('2d'), drops = [], level = 0, want = 0, raf = 0, last = 0;
    function size() {
      c.width = L.w; c.height = L.h; var n = Math.round(Math.min(170, L.w * L.h / 5200));
      drops = []; for (var i = 0; i < n; i++) drops.push({ x: Math.random() * L.w * 1.1, y: Math.random() * L.h, v: .75 + Math.random() * .5, end: .35 + Math.random() * .62 });
      draw(0);
    }
    function draw(dt) {
      g.clearRect(0, 0, L.w, L.h); if (level < .01) return;
      g.lineCap = 'round'; var n = drops.length * level, top = L.eave + 8 * L.s;
      for (var i = 0; i < n; i++) {
        var d = drops[i], len = (13 + 9 * d.v) * L.s, floor = L.horizon + (L.h - L.horizon) * d.end;
        d.y += dt * .62 * d.v * L.s; d.x -= dt * .06 * d.v * L.s;
        if (d.y > floor) { /* a ring on the wet ground */
          var r = (d.y - floor) / (60 * L.s); if (r > 1) { d.y = top - Math.random() * 60; d.x = Math.random() * L.w * 1.08; continue; }
          g.strokeStyle = 'rgba(214,236,234,' + .34 * (1 - r) + ')'; g.lineWidth = 1.4 * L.s; g.beginPath(); g.ellipse(d.x, floor, (3 + 9 * r) * L.s, (1 + 3 * r) * L.s, 0, 0, 7); g.stroke();
        } else if (d.y > top) { g.strokeStyle = d.y < L.horizon ? 'rgba(70,116,124,.34)' : 'rgba(214,236,234,.36)'; g.lineWidth = 1.5 * L.s * d.v; g.beginPath(); g.moveTo(d.x, Math.max(top, d.y - len)); g.lineTo(d.x - len * .09, d.y); g.stroke(); }
      }
    }
    function tick(t) { var dt = Math.min(40, t - last); last = t; level += (want - level) * (want ? .02 : .07); if (Math.abs(want - level) < .005) level = want; draw(dt); raf = !S.held && (level > .01 || want > .01) ? requestAnimationFrame(tick) : 0; }
    function wake() { if (still()) { level = want; draw(0); return; } if (!raf && !S.held) { last = performance.now(); raf = requestAnimationFrame(tick); } }
    return { size: size, set: function (v) { want = v; snd.rain(S.held ? 0 : v); wake(); }, wake: wake, level: function () { return want; } };
  })();
  function hold(on) { S.held = on; app.classList.toggle('hold', on); snd.rain(on ? 0 : rain.level()); if (!on) rain.wake(); }
  function weather(id) {
    var list = T.rounds.filter(function (r) { return !r.tieBreak; }), k = list.map(function (r) { return r.id; }).indexOf(id), tb = T.rounds.find(function (r) { return r.id === id; });
    if (tb && tb.tieBreak) k = list.length - 2; var p = k < 0 ? 0 : k / (list.length - 1), end = p >= 1;
    rain.set(id === 'open' ? .22 : end ? 0 : Math.max(.16, 1 - p * .95)); $('sun').style.opacity = end ? 1 : p * .3; app.classList.toggle('sunout', end);
  }
  /* a hidden page is silent; when it comes back, the line that was cut short, or the cue, is said again */
  document.addEventListener('visibilitychange', function () {
    if (document.hidden) { snd.rain(0); voice.hush(); stopIdle(); }
    else { snd.rain(S.held ? 0 : rain.level()); if (!voice.restart()) { poke(); if (S.cue && S.cue.say) { S.cue.show && S.cue.show(); quiet(say(S.cue.say, S.cue.v)); } } }
  });


  /* ------------------------------------------------ cards and tag */
  function dots(n) { return '<span class="dots" style="--dc:' + (n === 4 ? 2 : Math.min(3, n)) + '">' + new Array(n + 1).join('<i></i>') + '</span>'; }
  function cardFace(n) { return '<b lang="' + S.lang + '">' + digit(n) + '</b>' + dots(n); }
  function drawCards() {
    var box = $('cards'), f = document.activeElement && document.activeElement.dataset ? document.activeElement.dataset.n : 0; box.setAttribute('aria-label', ui().cards); box.lang = S.lang;
    box.innerHTML = T.cards.map(function (n) { return '<button type="button" class="card" data-n="' + n + '" tabindex="' + (n === (S.tag || 1) ? 0 : -1) + '" aria-pressed="' + (S.tag === n) + '" aria-label="' + esc(ui().card.replace('{n}', T.words[S.lang][n])) + '">' + cardFace(n) + '</button>'; }).join('');
    if (f) { var b = box.querySelector('[data-n="' + f + '"]'); if (b) b.focus(); }
  }
  function cardsOn(on) { $('cards').classList.toggle('away', !on); if (on) cam.side = false; placeCap(); if (on) aim(); }
  function showTag(n) { var t = $('tag'); t.hidden = !n; t.style.opacity = ''; if (n) t.firstElementChild.innerHTML = cardFace(n); nameDoko(); }
  function nameDoko() { $('dokoHit').setAttribute('aria-label', S.tag && S.phase === 'guess' ? ui().dokoSet.replace('{n}', T.words[S.lang][S.tag]) : ui().doko); }
  function canLift(on) { S.canLift = on; $('dokoF').classList.toggle('canlift', on); $('dokoHit').disabled = !(on || S.phase === 'guess' || S.phase === 'make'); }
  function tagWith(n) {
    if (S.phase !== 'guess' || doko.busy) return; if (S.tag === n) { quiet(say('n', { n: n })); return; }
    var btn = $('cards').querySelector('[data-n="' + n + '"]'), first = !S.tag, me = run, s = L.s; S.tag = n; snd.tok(); drawPressed(); $('hits').classList.add('tagged');
    showTag(n); $('tag').style.opacity = 0; $('fx').querySelectorAll('.fly').forEach(function (f) { f.remove(); });
    var r = btn.getBoundingClientRect(), t = $('tag').getBoundingClientRect(), w = 56 * s, h = 60 * s, fly = document.createElement('div'); fly.className = 'fly'; fly.innerHTML = '<div class="face-card">' + cardFace(n) + '</div>'; $('fx').append(fly);
    fly.animate([{ transform: 'translate(' + (r.left + r.width / 2 - w / 2) + 'px,' + (r.top + r.height / 2 - h / 2) + 'px) scale(1.25)' }, { transform: 'translate(' + (t.left + t.width / 2 - w / 2) + 'px,' + (t.top + t.height / 2 - h / 2) + 'px)' }], { duration: still() ? 1 : 260, easing: 'cubic-bezier(.3,.7,.3,1)' }).onfinish = function () {
      if (!fly.isConnected) return; fly.remove(); if (me !== run || S.tag !== n) return; $('tag').style.opacity = ''; quiet(rock(first ? 12 : 6));
    };
    canLift(true); S.cue = { say: 'lift', show: function () { rock(12); } }; poke();
    quiet((async function () { /* after the last tag, however quickly the cards were changed */
      await say('n', { n: n }); if (S.phase !== 'guess' || S.tag !== n || S.liftSaid) return; await wait(250); if (S.phase !== 'guess' || S.tag !== n || voice.busy()) return;
      await say('lift'); S.liftSaid = true;
    })());
  }
  function drawPressed() { $('cards').querySelectorAll('.card').forEach(function (c) { var on = +c.dataset.n === S.tag; c.setAttribute('aria-pressed', on); c.tabIndex = on || (!S.tag && c.dataset.n === '1') ? 0 : -1; }); }
  function nudgeCards() { $('cards').querySelectorAll('.card').forEach(function (c, i) { c.animate(still() ? [{ opacity: 1 }, { opacity: .5 }, { opacity: 1 }] : [{ transform: 'none' }, { transform: 'translateY(' + -9 * L.s + 'px)' }, { transform: 'none' }], { duration: 380, delay: i * 90, easing: 'ease-in-out' }); }); }

  /* ------------------------------------------------ touch. Every finger is followed by itself, and a
     touch counts when it ends within 32px of where it began. Only the basket can start a lift.
     Dragging a chick (or a group) on to the basket is the same as tapping it. */
  var press = {}, drag = null, ateClick = -1e9, commit = null, SLOP = 32;
  function eatClick() { return performance.now() - ateClick < 400; }
  function liftable() { return !doko.busy && (S.phase === 'guess' || S.phase === 'lift' || (S.phase === 'make' && !S.active)); }
  function ready() { return S.phase === 'guess' ? !!S.tag : S.phase === 'make' ? insiders().length > 0 : true; }
  function nudgeEmpty() { quiet(rock(12)); S.phase === 'guess' ? nudgeCards() : S.cue && S.cue.show && S.cue.show(); }
  function tryCommit() { if (!commit || doko.busy) return; if (!ready()) { nudgeEmpty(); return; } var c = commit; commit = null; doko.busy = true; stopIdle(); c(); }
  function overDoko(x, y) { var r = $('dokoHit').getBoundingClientRect(); return x > r.left - 12 && x < r.right + 12 && y > r.top - 12 && y < r.bottom + 12; }
  function nearest(btn, x, y) { /* where chicks overlap, take the one whose middle is closest */
    var own = hits.find(function (h) { return h.el === btn; }), best = own, bd = 1e9; if (!own || !own.it) return own;
    hits.forEach(function (h) { if (!h.it || getComputedStyle(h.el).pointerEvents === 'none') return; var r = h.el.getBoundingClientRect(); if (x < r.left || x > r.right || y < r.top || y > r.bottom) return; var d = Math.hypot(x - r.left - r.width / 2, y - r.top - r.height / 2); if (d < bd) { bd = d; best = h; } });
    return best;
  }
  app.addEventListener('pointerdown', function (e) {
    kbd = false; snd.on(); var t = e.target.closest && e.target.closest('#dokoHit, #hits button, .card'); if (!t || e.button) return;
    var q = press[e.pointerId] = { x: e.clientX, y: e.clientY, p0: doko.p, run: run };
    if (t.id === 'dokoHit') q.doko = true; else if (t.dataset.n) { q.card = +t.dataset.n; t.classList.add('down'); q.el = t; } else q.hit = nearest(t, e.clientX, e.clientY);
    try { app.setPointerCapture(e.pointerId); } catch (x) {}
  });
  app.addEventListener('pointermove', function (e) {
    var q = press[e.pointerId]; if (!q || q.run !== run) return; var dx = e.clientX - q.x, dy = q.y - e.clientY;
    if (q.hit) return carry(q, dx, -dy);
    if (!q.doko || (drag && drag !== q)) return;
    if (!drag) { if (dy <= 8 || !liftable()) return; drag = q; app.classList.add('dragging'); stopIdle(); }
    var p = Math.max(0, dy / L.travel); p = ready() ? (p > 1 ? 1 + (p - 1) * .06 : p) : 12 / L.travel * (1 - Math.exp(-Math.max(0, dy) / 24));
    doko.tilt = still() ? 0 : Math.max(-5, Math.min(5, dx * .05)); setLift(Math.min(p, 1.05));
  });
  function carry(q, dx, dy) {
    var h = q.hit; if (h.dead || doko.busy) return; if (!q.from) { if (Math.hypot(dx, dy) < 12 || h.list.some(function (i) { return i.mover || i.at !== 'home'; }) || still()) return; q.from = h.list.map(function (i) { i.mover = q; i.el.style.zIndex = 45; return [i, i.x, i.y, i.k]; }); }
    q.from.forEach(function (f) { if (f[0].mover === q) put(f[0], f[1] + dx, f[2] + dy, f[3]); });
  }
  function up(e) {
    var q = press[e.pointerId]; if (!q) return; delete press[e.pointerId]; ateClick = performance.now(); if (q.el) q.el.classList.remove('down');
    var ended = e.type === 'pointerup', near = Math.hypot(e.clientX - q.x, e.clientY - q.y) <= SLOP;
    if (q.from) q.from.forEach(function (f) { if (f[0].mover === q) f[0].mover = null; });
    if (q.run !== run) return;
    if (drag === q) {
      drag = null; app.classList.remove('dragging');
      if (ended && ready() && doko.p > .68) tryCommit(); else { var was = ready(); quiet(drop()); if (!was) nudgeEmpty(); poke(); }
    } else if (q.doko) { if (ended && near) { poke(); if (liftable()) tryCommit(); } }
    else if (q.card) { if (ended && near) tagWith(q.card); }
    else if (q.hit) {
      if (ended && (near || overDoko(e.clientX, e.clientY) || (q.hit.it && q.hit.it.at === 'in'))) q.hit.act();
      if (q.from) q.from.forEach(function (f) { if (!f[0].mover) go(f[0], 260).then(function () { if (!f[0].mover) rest(f[0]); }).catch(function () {}); });
    }
  }
  app.addEventListener('pointerup', up); app.addEventListener('pointercancel', up);
  $('dokoHit').addEventListener('click', function () { if (eatClick()) return; snd.on(); poke(); if (liftable()) tryCommit(); });
  $('cards').addEventListener('click', function (e) { var b = e.target.closest('.card'); if (b && !eatClick()) { snd.on(); tagWith(+b.dataset.n); } });
  document.addEventListener('keydown', function (e) {
    kbd = true; ateClick = -1e9; if (e.key === 'Escape' && !$('panel').hidden) return closePanel();
    var b = document.activeElement; if (!b || !b.classList.contains('card')) return;
    var d = { ArrowRight: 1, ArrowLeft: -1, ArrowDown: 3, ArrowUp: -3 }[e.key]; if (!d) return;
    var i = T.cards.indexOf(+b.dataset.n) + d, c = $('cards').children[i]; if (c) { e.preventDefault(); $('cards').querySelectorAll('.card').forEach(function (x) { x.tabIndex = -1; }); c.tabIndex = 0; c.focus(); }
  });
  function focusFirst(el) { if (kbd && el && $('panel').hidden) setTimeout(function () { el.focus({ preventScroll: true }); }, 60); }

  /* ------------------------------------------------ after 8 quiet seconds, say it and show it again */
  var idleT = 0, idleN = 0;
  function stopIdle() { clearTimeout(idleT); }
  function poke() { stopIdle(); idleN = 0; if (S.cue && !document.hidden) idleT = setTimeout(nag, SET.nudgeAfterSeconds * 1000 / speed); }
  function nag() { if (document.hidden) return; if (!S.cue || voice.busy() || drag) { idleT = setTimeout(nag, 2000 / speed); return; } idleN++; S.cue.show && S.cue.show(); if (idleN <= 3 && S.cue.say) quiet(say(S.cue.say, S.cue.v)); idleT = setTimeout(nag, SET.nudgeAfterSeconds * (idleN < 4 ? 1000 : 2000) / speed); }
  function cue(id, show, v) { S.cue = { say: id, show: show, v: v }; poke(); }
  function noCue() { S.cue = null; stopIdle(); }

  /* ------------------------------------------------ the rounds */
  function drawn(r) { /* a scored round takes its numbers from this play's draw */
    if (!r || !r.draws) return r; var o = {}, d = r.draws[S.set % r.draws.length], k; for (k in r) o[k] = r[k]; for (k in d) o[k] = d[k]; return o;
  }
  function vars(r) { var g = r.groups; return { a: g[0], b: g[1] || 0, n: g[0] + (g[1] || 0), t: r.target }; }
  function of(side) { return items.filter(function (i) { return i.side === side; }); }
  function enter(it, k, left) { /* come in from the side of the yard */
    var q = spot(it); put(it, left ? -L.it : L.w + L.it, q[1], q[2]); zed(it); it.el.style.opacity = still() ? 0 : 1;
    return (async function () { await wait(k * 80); if (k % 2 === 0) voiceOf(it); if (still()) { place(it); await tween(200, function (e) { it.el.style.opacity = e; }); } else await go(it, 600); rest(it); })();
  }
  function build(r) { var g = r.groups; if (g.length === 1) for (var i = 0; i < g[0]; i++) make(r.thing, 'row', i, g[0]); else ['a', 'b'].forEach(function (sd, k) { for (var i = 0; i < g[k]; i++) make(r.thing, sd, i, g[k]); }); }
  function stageIn(r) { build(r); return Promise.all(items.map(function (it, k) { return enter(it, k, it.side === 'a' || (it.side === 'row' && it.i % 3 < 1)); })); }
  async function clearStage() { /* before the last picture: card, numbers, light and dark all gone, the five still standing there */
    clearShow(); unlight(); clearHits(); await flow('o', 0, 320); while ($('fx').querySelector('.gone')) await wait(30); pool.m = 0; await wait(260);
  }
  async function stageOut() { /* chicks go home; fruit is carried off */
    clearShow(); unlight(); clearHits(); quiet(flow('o', 0, 260));
    await Promise.all(items.slice().map(async function (it, k) {
      await wait(k * 50); if (KIND(it.kind).moves === 'walk' && !still() && it.at !== 'end') { it.at = 'home'; it.mover = {}; var x0 = it.x, m = it.mover; moved(function () { return tween(560, function (e, t) { if (it.mover === m) put(it, x0 + e * 190 * L.s, it.y, it.k, Math.abs(Math.sin(t * 9)) * 9 * L.s); }, ease.io); }).catch(function () {}); face(it, 1); await wait(240); }
      await tween(220, function (e) { it.el.style.opacity = 1 - e; });
    })); pool.m = 0; doko.fwd = 0; clearItems();
  }
  async function sendIn(list, aloud, countFrom, stayUp) { /* the basket opens its mouth, they run in, it drops */
    var n = countFrom || 0, me = run, waits = []; if (doko.p < .95) await liftTo(1, 380);
    var stay = insiders(); list.forEach(function (it) { it.at = 'in'; it.el.classList.remove('can'); }); stay.forEach(function (it) { waits.push(go(it, 260)); });
    for (var k = 0; k < list.length; k++) {
      var it = list[k], p = go(it, 520).then(function () { voiceOf(this); rest(this); }.bind(it)); waits.push(p);
      if (aloud) { await p; n++; light(it, n); snd.bell(n, .08); await Promise.all([say('n', { n: n }), wait(420)]); guard(me); } else await wait(110);
    }
    await Promise.all(waits); if (stayUp) return n; await wait(120); await drop(); return n;
  }
  function groupHits(fn) {
    ['a', 'b'].forEach(function (sd) {
      var list = of(sd); if (list[0].at === 'in') return; list.forEach(function (i) { i.el.classList.add('can'); });
      var h = addHit(ui()[sd === 'a' ? 'left' : 'right'], function () { fn(sd); }, function () {
        var q = list.map(spot), xs = q.map(function (c) { return c[0]; }), ys = q.map(function (c) { return c[1]; }), x0 = Math.max(2, Math.min.apply(0, xs) - L.it * .6), x1 = Math.min(L.w - 2, Math.max.apply(0, xs) + L.it * .6), y0 = Math.min.apply(0, ys) - L.it, y1 = Math.max.apply(0, ys) + 14 * L.s;
        h.el.style.width = x1 - x0 + 'px'; h.el.style.height = y1 - y0 + 'px'; h.el.style.transform = 'translate(' + x0 + 'px,' + y0 + 'px)';
      }, list); h.side = sd; h.el.innerHTML = '<span class="pip"></span>'; h.place();
    });
  }
  function hopGroup(sd) { of(sd).forEach(function (it, k) { setTimeout(function () { if (!it.mover) hop(it); if (!k) voiceOf(it); }, k * 90 / speed); }); }

  async function gather(r) {
    var n = 0;
    await new Promise(function (ok, no) {
      var busy = false, me = run, left = ['a', 'b'];
      function open() {
        clearHits(); groupHits(async function (sd) {
          if (busy || left.indexOf(sd) < 0) return; busy = true; noCue(); left.splice(left.indexOf(sd), 1); clearHits(); voice.stop();
          try { guard(me); n = await sendIn(of(sd), r.arrive, n); if (left.length) { busy = false; open(); cue(r.say[0], function () { hopGroup(left[0]); }); hopGroup(left[0]); } else ok(); } catch (e) { no(e); }
        }); focusFirst(hits[0] && hits[0].el);
      }
      S.phase = 'gather'; open(); hopGroup('a'); setTimeout(function () { if (me === run && left.length === 2) hopGroup('b'); }, 480 / speed); cue(r.say[0], function () { hopGroup(left[0]); });
      say(r.say[0]).catch(no);
    });
    clearCap(); await wait(200); unlight();
  }

  function touchMarks(aloud) { /* a child may touch each one while thinking; touching never chooses an answer */
    var n = 0;
    items.slice().sort(bySide).forEach(function (it) {
      itemHit(it, function () { if (doko.busy) return; hop(it, 9); if (it.marked) return; n++; light(it, n, !aloud); aloud ? snd.bell(n, .08) : snd.tok(); if (aloud) quiet(say('n', { n: n })); else voiceOf(it); }); it.el.classList.remove('can');
    });
  }
  async function guess(r, ask, help) {
    S.tag = null; S.liftSaid = false; showTag(0); S.phase = 'guess'; canLift(false); drawCards(); cardsOn(true); clearHits();
    if (r.touch || help) touchMarks(help || r.touch === 'aloud');
    var v = vars(r); hold(true); cue(ask, function () { nudgeCards(); if (help) items.forEach(function (it, k) { setTimeout(function () { hop(it, 8); }, k * 260 / speed); }); }, v);
    say(ask, v).catch(function () {}); focusFirst($('cards').children[0]);
    await lifted(); cardsOn(false); $('fx').querySelectorAll('.fly').forEach(function (f) { f.remove(); }); $('tag').style.opacity = ''; return S.tag;
  }
  async function lifted() { /* waits for the one act that commits, then clears what belonged to the question */
    await new Promise(function (ok, no) { var me = run; commit = function () { me === run ? ok() : no(new Gone()); }; });
    noCue(); S.phase = 'reveal'; S.line = null; voice.stop(); clearHits(); unlight(); canLift(false); clearCap(); hold(false);
  }
  async function intoLight(list) { /* the joining: everyone steps out into the light, still in their two groups */
    S.show = true; placeCap(); pool.m = 0; app.classList.add('lit');
    list.forEach(function (it) { it.at = 'count'; }); aim(); var f0 = doko.fwd;
    await Promise.all([flow('o', 1, 520), tween(still() ? 160 : 520, function (e) { doko.fwd = mix(f0, 1, e); applyDoko(); }, ease.io)].concat(list.map(async function (it, k) { await wait(k * 60); await go(it, 620); voiceOf(it); rest(it); })));
  }
  async function openUp() { S.span = 0; S.spanX = 0; aim(); await liftTo(1, doko.p > .3 ? 220 : 560); }
  async function countAll(step, each) { /* all of the first group, a beat, then on through the second */
    var i, list = counted(); unlight(); /* a change of language mid-count carries on from the same number */
    for (i = 0; i < list.length; i++) { if (i && list[i].side !== list[i - 1].side) await wait(320); light(list[i], i + 1); hop(list[i]); snd.bell(i + 1); voiceOf(list[i]); if (each) each(i); await Promise.all([Promise.race([say('n', { n: i + 1 }), wait(step + 250)]), wait(step)]); }
  }
  async function altogether(v, tag, close) { /* the numbers fade, the two lit pools flow into one, and the total is said */
    await wait(180); items.forEach(function (it) { it.el.classList.remove('has'); }); app.classList.add('whole'); snd.bell(3); snd.tone(784, 784, .7, .07, 'triangle', .12);
    var from = tag ? $('tag').getBoundingClientRect() : null; showTag(0); if (!$('fx').querySelector('.total:not(.gone)')) showTotal(v, from);
    counted().forEach(function (it, k) { setTimeout(function () { hop(it, 16); }, 260 + k * 40); });
    await Promise.all([flow('m', 1, 620), say(v.b && v.a ? 'right' : 'rightone', v.a ? v : { n: v.n })]); await wait(close);
  }
  var MISS = ['miss', 'miss2', 'miss3'];
  async function countTogether() { /* after a miss the child counts them, one touch each */
    unlight(); S.phase = 'touch'; var n = 0;
    await new Promise(function (ok, no) {
      function next() { var it = counted().filter(function (i) { return !i.marked; })[0]; if (it) hop(it); }
      counted().forEach(function (it) { itemHit(it, function () { hop(it); voiceOf(it); if (it.marked) return; n++; light(it, n); it.el.classList.remove('can'); snd.bell(n, .08); var p = say('n', { n: n }); if (n === items.length) { noCue(); p.then(ok, no); } else p.catch(function () {}); }); });
      cue(null, next); next(); focusFirst(hits[0].el); say(MISS[S.missN++ % MISS.length]).catch(no);
    });
    S.phase = 'reveal'; clearCap(); await wait(350); clearHits(); unlight();
  }
  async function backAgain(list, was) { /* everyone returns to where the question found them */
    clearShow(); placeCap(); var f0 = doko.fwd; list.forEach(function (it) { it.at = was(it); }); aim();
    await Promise.all([flow('o', 0, 420), tween(420, function (e) { doko.fwd = mix(f0, 0, e); applyDoko(); }, ease.io)].concat(list.map(function (it) { return go(it, 480).then(function () { rest(it); }); }))); pool.m = 0; await drop();
  }

  async function guessRound(r) {
    var v = vars(r), n = v.n, help = false, ask = r.ask, step = r.scored ? 450 : 520, close = 300, was = items.map(function (it) { return it.at; });
    for (S.attempt = 1; ; S.attempt++) {
      var g = await guess(r, ask, help);
      if (r.scored) record(r.id, g, n);
      await openUp();
      if (g === n) { await intoLight(items); await countAll(step); await altogether(v, true, close); doko.busy = false; return; }
      if (S.attempt >= SET.missesBeforeWeShow) { /* second miss: the total card fills as each one is counted */
        showTag(0); await intoLight(items); var c = showTotal(v), ds = c.querySelectorAll('i'); c.classList.add('fill'); await countAll(520, function (i) { ds.forEach(function (d, k) { d.classList.toggle('on', k <= i); }); });
        c.classList.remove('fill'); await altogether(v, false, close); doko.busy = false; return;
      }
      if (v.b && (g === v.a || g === v.b)) { /* one group taken for all of them: name it while they still stand apart */
        var first = g === v.a ? 'a' : 'b', other = first === 'a' ? 'b' : 'a', out = items.filter(function (i) { return i.at === 'in'; });
        out.forEach(function (i) { i.at = 'home'; }); await Promise.all(out.map(function (i) { return go(i, 460).then(function () { rest(i); }); }));
        S.show = false; placeCap(); var p = say('these', { a: g }), glow = function (sd) { of(sd).forEach(function (it, k) { it.el.classList.add('lit', 'warm'); hop(it); if (!k) voiceOf(it); }); };
        glow(first); await wait(1250); glow(other); await Promise.all([p, wait(850)]); items.forEach(function (it) { it.el.classList.remove('lit', 'warm'); }); clearCap();
      }
      await intoLight(items); showTag(0); await countAll(480); await wait(150);
      await countTogether(); cam.side = true; await backAgain(items, function (it) { return was[it.id]; }); doko.busy = false; help = true; ask = v.b ? 'ask' : 'howmany';
    }
  }
  function record(id, g, n) {
    var a = { guess: g, ok: g === n }; if (S.answers[id]) return; S.answers[id] = a; if (!S.plays && !S.first[id]) S.first[id] = a; save();
  }

  var play = {
    ready: async function (r) {
      S.phase = 'watch'; await stageIn(r); var n = 0;
      await new Promise(function (ok, no) {
        S.phase = 'touch'; items.forEach(function (it) { itemHit(it, function () { hop(it); voiceOf(it); if (it.marked) return; n++; light(it, n); it.el.classList.remove('can'); snd.bell(n, .08); var p = say('n', { n: n }); if (n === items.length) { noCue(); p.then(ok, no); } else p.catch(function () {}); }); });
        function next() { var it = items.filter(function (i) { return !i.marked; })[0]; if (it) hop(it); }
        cue(r.say[0], next); next(); say(r.say[0]).catch(no); focusFirst(hits[0].el);
      });
      S.phase = 'watch'; clearCap(); await wait(250); clearHits(); await sendIn(items.slice(), false); unlight(); await guessRound(r);
    },
    watch: async function (r) { /* the guide sends them in; the child does the lifting */
      var v = vars(r); S.phase = 'watch'; await stageIn(r);
      var p = say(r.say[0], v); of('a').forEach(function (i) { i.el.classList.add('lit', 'warm'); hop(i); }); await wait(1250); of('a').forEach(function (i) { i.el.classList.remove('lit', 'warm'); });
      of('b').forEach(function (i) { i.el.classList.add('lit', 'warm'); hop(i); }); await Promise.all([p, wait(700)]); items.forEach(function (i) { i.el.classList.remove('lit', 'warm'); });
      await sendIn(of('a'), false, 0, true); await wait(200); await sendIn(of('b'), false); clearCap();
      S.phase = 'lift'; canLift(true); hold(true); cue('lift', function () { rock(12); }); quiet(rock(12)); say('lift').catch(function () {}); focusFirst($('dokoHit'));
      await lifted(); await openUp(); await intoLight(items); await countAll(520); await altogether(v, false, 300); doko.busy = false;
    },
    join: async function (r) { S.phase = 'watch'; await stageIn(r); await gather(r); await guessRound(r); },
    apart: async function (r) {
      S.phase = 'watch';
      if (r.firstIn) { /* they all go in, and the second group slips out again */
        build(r); items.forEach(function (it) { it.at = 'in'; }); if (doko.p < .95) await liftTo(1, 300);
        await Promise.all(items.map(function (it, k) { it.el.style.zIndex = 34; return enter(it, k, it.side === 'a'); })); await drop(); quiet(liftTo(.95, 220)); await wait(100); of('b').forEach(function (it) { it.at = 'home'; zed(it); }); var o = say(r.say[0]);
        await Promise.all(of('b').map(async function (it, k) { await wait(k * 120); voiceOf(it); await go(it, 560); rest(it); })); await drop(); await o;
      } else { await stageIn(r); for (var i = 0; i < r.say.length; i++) await say(r.say[i], vars(r)); }
      await guessRound(r);
    },
    make: async function (r) {
      var v = { t: r.target }; S.makeMiss = 0; S.phase = 'watch'; await stageIn(r); showTag(r.target); quiet(say(r.say[0], v));
      for (;;) {
        var got = await makeTurn(r, v), a = got.filter(function (i) { return i.side === 'a'; }).length, n = got.length, rest_ = items.filter(function (i) { return i.at !== 'in'; });
        doko.busy = true; rest_.forEach(function (i) { i.el.classList.add('off'); }); await openUp(); await intoLight(got); await countAll(480);
        if (n === r.target) { await altogether({ a: a, b: n - a, n: n }, true, 500); doko.busy = false; return; }
        S.makeMiss++; await say(n < r.target ? r.more || 'more' : r.fewer || 'fewer', { n: n, t: r.target });
        if (S.makeMiss >= SET.makeMissesBeforeWeShow) { /* third miss: the guide puts it right, one at a time, counting, and the story goes on */
          clearCap(); await wait(250);
          for (; n !== r.target;) {
            var more = n < r.target, last = counted().pop(), it = more ? items.filter(function (i) { return i.side === 'b' && i.at === 'home'; })[0] || items.filter(function (i) { return i.at === 'home'; })[0] : last;
            light(it, null); it.el.classList.remove('off'); it.at = more ? 'count' : 'home'; n += more ? 1 : -1; voiceOf(it);
            aim(); await Promise.all(counted().concat(more ? [] : [it]).map(function (i) { return go(i, 520); }));
            counted().forEach(function (i, k) { light(i, k + 1); }); hop(counted()[n - 1]); snd.bell(n); await Promise.all([say('n', { n: n }), wait(600)]);
            if (!more) it.el.classList.add('off');
          }
          a = counted().filter(function (i) { return i.side === 'a'; }).length; await altogether({ a: a, b: n - a, n: n }, true, 500); doko.busy = false; return;
        }
        unlight(); rest_.forEach(function (i) { i.el.classList.remove('off'); }); await backAgain(got, function () { return 'in'; }); doko.busy = false;
      }
    },
    end: async function (r) {
      S.phase = 'end'; S.done = true; if (!S.plays) S.firstDone = true; S.plays++; save(); clearHits(); unlight(); showTag(0);
      var fresh = !items.length; if (fresh) build(r);
      items.forEach(function (it) { it.at = 'end'; it.el.classList.add('sun'); }); doko.pose = 'end'; var p0 = doko.p; hen('far'); aim();
      var walk = [flow('o', 0, 500), tween(still() ? 10 : 1100, function (e) { doko.q = e; doko.p = p0 * (1 - e); applyDoko(); }, ease.io), henGo('far', 'end', 1500)];
      items.forEach(function (it, k) { walk.push(fresh ? enter(it, k + 4, true) : go(it, 1000).then(function () { voiceOf(it); })); });
      await wait(950); quiet(say(r.say[0])); await Promise.all(walk); /* the words wait until the new picture is really there */ doko.fwd = 0; pool.m = 0; items.forEach(function (it, k) { face(it, k < items.length / 2 ? 1 : -1); setTimeout(function () { hop(it); voiceOf(it); }, k * 110); });
      while (voice.busy()) await wait(120); await wait(400); $('finish').hidden = false; focusFirst($('again')); if (!still()) $('finish').animate([{ opacity: 0 }, { opacity: 1 }], { duration: 400 }); await say(r.say[1]);
    }
  };
  function makeTurn(r, v) {
    return new Promise(function (ok, no) {
      var me = run, active = 0; S.active = 0; S.tag = null; S.phase = 'make'; clearHits();
      function refresh() { canLift(insiders().length > 0 && !active); items.forEach(function (it) { it.el.classList.toggle('can', it.at === 'home'); nameHit(it); if (it.hit) it.hit.classList.toggle('deep', it.at === 'in' && spot(it)[3] === 1); }); }
      function hint() { var n = insiders().length; if (n === r.target) rock(12); else { var it = items.filter(function (i) { return n < r.target ? i.at === 'home' : i.at === 'in'; })[0]; if (it) hop(it); } }
      items.forEach(function (it) {
        itemHit(it, function () {
          if (doko.busy || S.phase !== 'make' || it.mover) return; var going = it.at === 'home';
          if (going && insiders().length >= 6) { hop(it, 6); snd.knock(0); return; }
          S.active = ++active; canLift(false); voiceOf(it); cue(r.say[0], hint, v);
          (async function () {
            it.mover = {}; if (doko.p < .9) await liftTo(1, 220); guard(me);
            it.at = going ? 'in' : 'home'; await Promise.all(items.filter(function (o) { return o === it || (o.at === 'in' && (!o.mover)); }).map(function (o) { return go(o, o === it ? 440 : 260); }));
            S.active = --active; if (S.makeMiss > 1 && insiders().length) quiet(say('n', { n: insiders().length }));
            if (active) return; await drop(); if (!active) refresh();
          })().catch(no);
        });
      });
      refresh(); cue(r.say[0], hint, v); hint(); focusFirst(hits[0].el);
      commit = function () { if (me !== run) return no(new Gone()); noCue(); S.phase = 'reveal'; S.line = null; voice.stop(); var got = insiders(); clearHits(); canLift(false); clearCap(); ok(got); };
    });
  }

  function nextOf(id) {
    var i = T.rounds.findIndex(function (r) { return r.id === id; }) + 1, r = T.rounds[i], s = score(S.plays ? S.answers : S.first); /* until the first play is finished, its first answers decide */
    if (r && r.tieBreak && !(s.seen === s.of && s.ok === s.of - 1)) r = T.rounds[i + 1]; return r;
  }
  function score(ans) { var main = T.rounds.filter(function (r) { return r.scored && !r.tieBreak; }), ok = 0, seen = 0; main.forEach(function (r) { var a = ans[r.id]; if (a) { seen++; if (a.ok) ok++; } }); return { ok: ok, seen: seen, of: main.length, extra: T.rounds.filter(function (r) { return r.tieBreak && ans[r.id]; }).map(function (r) { return ans[r.id].ok; })[0] }; }

  function reset() { /* a clean stage; everything still running notices `run` has changed and stops */
    run++; voice.stop(); noCue(); commit = null; press = {}; drag = null; moving = 0; app.classList.remove('dragging'); doko.busy = false; doko.p = doko.tilt = doko.sq = doko.q = doko.fwd = 0; doko.pose = null; cam.side = false; pool.m = pool.o = 0; hold(false); clearCap(); clearItems(); $('pool').style.opacity = 0; $('fx').innerHTML = ''; clearShow();
    if (S.hen) { S.hen.el.remove(); S.hen = null; } S.tag = null; S.line = null; showTag(0); cardsOn(false); canLift(false); $('finish').hidden = true; if (openChick) { openChick.remove(); openChick = null; }
  }
  async function start(id, intro) {
    reset(); var me = run, r = drawn(T.rounds.find(function (x) { return x.id === id; })), was = greeting(); if (!r) return;
    S.started = true; app.setAttribute('data-screen', 'play');
    try {
      if (intro) {
        S.phase = 'watch'; S.round = 'open'; doko.pose = 'open'; doko.q = 1; weather('open'); layout(); hen('open'); await Promise.all([say(T.intro[0]), henLeaves()]); await wait(150);
        S.round = r.id; S.low = true; clearCap(); weather(r.id); await guideMoves(true); for (var q = 1; q < T.intro.length; q++) await say(T.intro[q]); was = false;
      }
      while (r) {
        guard(me); S.round = r.id; S.attempt = 1; S.line = null; S.low = r.mode !== 'apart'; app.setAttribute('data-round', r.id); weather(r.id); clearCap();
        if (was) { layout(); was = false; } else if (r.mode === 'end') { placeCap(); quiet(guideMoves()); } else { placeGuide(); placeCap(); applyDoko(); aim(); } if (r.id !== 'end') save();
        await play[r.mode](r); if (r.mode === 'end') break;
        canLift(false); clearCap(); r = drawn(nextOf(r.id));
        if (r && r.mode === 'end' && items.length === r.groups[0] && items[0].kind === r.thing) { await clearStage(); continue; } /* the last five stay for the ending */
        await stageOut(); if (!(r && r.firstIn)) await drop();
      }
    } catch (e) { if (!(e instanceof Gone)) throw e; }
  }
  async function guideMoves(home) { /* she walks from one picture to the next, and the basket with her */
    var j = $('guide'), o = L.jNow; if (home) layout(); else placeGuide(); applyDoko(); var n = L.jNow, k = o.k / n.k; if (still()) { doko.q = home ? 0 : doko.q; if (home) doko.pose = null; applyDoko(); return; }
    j.animate([{ transform: 'translate(' + o.x + 'px,' + o.y + 'px) scale(' + k + ')' }, { transform: 'translate(' + n.x + 'px,' + n.y + 'px)' }], { duration: (home ? 640 : 1000) / speed, easing: 'cubic-bezier(.4,.1,.2,1)' });
    if (home) { await tween(640, function (e) { doko.q = 1 - e; applyDoko(); }, ease.io); doko.pose = null; }
  }

  /* ------------------------------------------------ Mother Hen: seen leaving at the start, back at the end */
  function hen(at) { if (S.hen) S.hen.el.remove(); var h = document.createElement('div'); h.className = 'hen'; h.innerHTML = '<div class="sh"></div><div class="art">' + A.person(BOOT.parent.id) + '</div>'; $('items').append(h); S.hen = { el: h, at: at, to: at, t: 0 }; placeHen(); }
  function henSpot(at) { var s = L.s; return at === 'end' ? [L.end.hx, L.end.hen, L.end.hw, 1] : at === 'far' ? [-L.end.hw * .7, L.end.hen, L.end.hw, 1] : [at === 'out' ? -60 * s : at === 'edge' ? 46 * s : L.wide ? L.w * .125 : 88 * s, L.horizon + (L.wide ? 8 : 1) * s, 84 * s, -1]; }
  function placeHen() {
    var h = S.hen; if (!h) return; var a = henSpot(h.at), b = henSpot(h.to), w = mix(a[2], b[2], h.t);
    h.el.style.width = w + 'px'; h.el.style.height = w * .7 + 'px'; h.el.style.zIndex = h.at === 'far' ? 22 : 7; h.el.style.transform = 'translate(' + (mix(a[0], b[0], h.t) - w / 2) + 'px,' + (mix(a[1], b[1], h.t) - w * .7) + 'px) scaleX(' + b[3] * (h.back ? -1 : 1) + ')';
  }
  async function henGo(at, to, ms) {
    var h = S.hen, art = h.el.querySelector('.art'); h.at = at; h.to = to; h.t = 0; if (still()) { h.t = 1; placeHen(); return; }
    await tween(ms, function (e, t) { h.t = e; placeHen(); art.style.transform = 'rotate(' + Math.sin(t * ms / 90) * 2.4 * (1 - t * t) + 'deg) translateY(' + -Math.abs(Math.sin(t * ms / 180)) * 3 * (1 - t * t) + '%)'; }, ease.io); art.style.transform = '';
  }
  async function henLeaves() { /* off along the wall, away from the guide, with one look back; gone before the rain line */
    var h = S.hen; await wait(350); await henGo('open', 'edge', 1300); await wait(120); h.back = true; placeHen(); cluck(); await wait(800); h.back = false; placeHen(); await wait(120);
    await henGo('edge', 'out', 1100); h.el.remove(); if (S.hen === h) S.hen = null;
  }
  function cluck() { [0, .17, .34, .62].forEach(function (a, i) { snd.tone(i === 3 ? 620 : 470, i === 3 ? 430 : 330, i === 3 ? .22 : .08, .05, 'sawtooth', a); }); }

  /* ------------------------------------------------ first screen */
  var openChick = null;
  function placeOpen() { if (openChick) openChick.style.transform = 'translate(' + (L.open.x + 6 * L.s) + 'px,' + (L.open.y - L.it + 4 * L.s) + 'px)'; }
  function openScreen() {
    reset(); S.round = S.phase = 'open'; app.setAttribute('data-screen', 'open'); app.removeAttribute('data-round'); setFace('warm'); weather('open'); doko.pose = 'open'; doko.q = 1;
    openChick = document.createElement('div'); openChick.className = 'it'; openChick.dataset.k = KIND(T.end.thing).moves; openChick.innerHTML = '<div class="sh"></div><div class="art">' + A.thing(T.end.thing, 1) + '</div>'; openChick.style.zIndex = 22; $('items').append(openChick);
    layout(); hen('open'); $('restart').hidden = !resumable(); labels();
    (async function peek() { doko.p = .8; applyDoko(); if (still()) return; for (;;) { await wait(2600); await liftTo(.35, 700); await wait(900); await liftTo(.85, 700); hopEl(openChick); await wait(2400); } })().catch(function () {});
  }
  function hopEl(el) { el.querySelector('.art').animate([{ transform: 'none' }, { transform: 'translateY(' + -10 * L.s + 'px)' }, { transform: 'none' }], { duration: 380 }); }
  function fresh() { if (S.done) S.set++; S.answers = {}; S.done = false; } /* a new play draws new pairs */
  $('open').addEventListener('click', function (e) {
    var b = e.target.closest('[data-l]'); if (!b) return; snd.on(); S.started = true; S.lang = b.dataset.l; tell({ type: 'lang', lang: S.lang }); labels(); var at = resumable(); snd.tok();
    if (at) start(at); else { fresh(); start(T.rounds[0].id, true); }
  });
  $('restart').onclick = function () { S.answers = {}; S.done = false; S.round = T.rounds[0].id; save(); S.round = 'open'; $('restart').hidden = true; focusFirst($('open').querySelector('[data-l]')); };

  /* ------------------------------------------------ remembering, only on this device */
  var saved = null;
  function store(o) { try { o ? localStorage.setItem(KEY, JSON.stringify(o)) : localStorage.removeItem(KEY); } catch (e) {} }
  function save() { saved = { round: S.round, answers: S.answers, first: S.first, firstDone: S.firstDone, plays: S.plays, set: S.set, done: S.done, lang: S.lang, at: Date.now() }; store(saved); }
  function resumable() { return saved && !saved.done && saved.round !== T.rounds[0].id && Date.now() - saved.at < SET.resumeWithinMinutes * 6e4 && T.rounds.some(function (r) { return r.id === saved.round; }) ? saved.round : null; }
  try { saved = JSON.parse(localStorage.getItem(KEY)); } catch (e) {}
  if (saved && typeof saved === 'object') { S.answers = saved.answers || {}; S.first = saved.first || {}; S.firstDone = !!saved.firstDone; S.plays = +saved.plays || 0; S.set = +saved.set || 0; S.lang = saved.lang === 'ne' ? 'ne' : 'en'; S.done = !!saved.done; } else saved = null;
  if (!saved && BOOT.lang) S.lang = BOOT.lang;


  /* ------------------------------------------------ language: same place, same state, other words */
  function labels() {
    var u = ui(); root.lang = S.lang; document.title = T.title[S.lang] + ' · ' + T.title[S.lang === 'en' ? 'ne' : 'en']; app.setAttribute('data-lang', S.lang);
    var b = function (id, ic, t, l) { var e = $(id); e.innerHTML = '<span' + (l ? ' lang="' + l + '"' : '') + '>' + ic + '</span>'; e.setAttribute('aria-label', t); };
    b('home', A.icon.home, u.home); b('say', A.icon.again, u.say); b('lang', S.lang === 'en' ? 'नेपाली' : 'English', u.toOther, S.lang === 'en' ? 'ne' : 'en'); $('lang').lang = S.lang === 'en' ? 'ne' : 'en';
    $('grownA').textContent = $('grownB').textContent = u.grown; $('restart').textContent = u.restart; $('note').textContent = u.note; $('again').innerHTML = A.icon.play + '<span>' + esc(u.again) + '</span>';
    $('open').querySelectorAll('[data-l]').forEach(function (x) { x.innerHTML = '<span>' + (x.dataset.l === 'ne' ? 'नेपाली' : 'English') + '</span><em>' + A.icon.again + '</em>'; });
    drawCards(); nameDoko(); if (!$('tag').hidden) $('tag').firstElementChild.innerHTML = cardFace(S.tag || (T.rounds.find(function (r) { return r.mode === 'make'; }) || {}).target);
    items.forEach(function (it) { if (it.count && !it.el.classList.contains('dot')) { it.numEl.textContent = digit(it.count); it.numEl.lang = S.lang; var m = it.hit && it.hit.querySelector('.mark'); if (m) m.textContent = digit(it.count); } nameHit(it); });
    hits.forEach(function (h) { h.el.lang = S.lang; if (h.side) h.el.setAttribute('aria-label', u[h.side === 'a' ? 'left' : 'right']); });
    var tb = $('fx').querySelector('.total:not(.gone) b'); if (tb && S.total) { tb.textContent = digit(S.total.n); tb.lang = S.lang; }
    if (!$('panel').hidden) drawPanel();
  }
  function setLang(l) { if (l !== 'en' && l !== 'ne') return; if (l === S.lang) return; S.lang = l; tell({ type: 'lang', lang: l }); capT.forEach(clearTimeout); capT = []; labels(); if (saved) { saved.lang = l; store(saved); } if (app.getAttribute('data-screen') === 'open') return; if (!voice.restart()) { if (S.line) quiet(say(S.line.id, S.line.v)); } else if (voice.id() === 'n' && S.line && capText) showCap(sentences(textOf(S.line.id, S.line.v, l)).pop()); poke(); }
  $('lang').onclick = function () { snd.on(); setLang(S.lang === 'en' ? 'ne' : 'en'); };
  $('say').onclick = function () { snd.on(); S.words = true; poke(); if (voice.restart()) return; if (S.line) quiet(say(S.line.id, S.line.v)); if (S.cue && S.cue.show) S.cue.show(); };
  $('home').onclick = function () { if (app.getAttribute('data-screen') === 'open') { tell({ type: 'leave' }); return; } openScreen(); focusFirst($('open').querySelector('[data-l]')); };
  $('again').onclick = function () { snd.on(); var s = score(S.answers), low = s.seen === s.of && s.ok < 2; fresh(); start(low ? T.replayFrom : T.rounds[0].id); };

  /* ------------------------------------------------ for the grown-up */
  var back = null;
  function drawPanel() {
    var g = T.grown[S.lang], s = score(S.first), differs = T.rounds.some(function (r) { var a = S.answers[r.id], b = S.first[r.id]; return a && (!b || a.guess !== b.guess); }), again = S.plays > 1 || differs ? score(S.answers) : null;
    var put = function (t, q) { return t.replace('{r}', digit(q.ok + (q.extra ? 1 : 0))).replace('{q}', digit(q.of + (q.extra === undefined ? 0 : 1))); };
    /* the first play is the result; anything later may be memory, and is labelled so */
    var res = s.seen < s.of ? g.none : put(s.ok === s.of || (s.ok === s.of - 1 && s.extra) ? g.ready : s.ok === s.of - 1 ? g.almost : g.again, s), rep = again && again.seen === again.of ? put(g.repeat, again) : '';
    var li = g.honest.slice(); if (BOOT.voiceIsAI) li.push(g.ai); else { li.push(g.device); if (!voice.has('ne')) li.push(g.noNe); }
    $('panel').innerHTML = '<div class="sheet" lang="' + S.lang + '" tabindex="-1"><button type="button" id="shut" aria-label="' + esc(ui().close) + '">' + A.icon.close + '</button><h2 id="ph">' + esc(g.head) + '</h2><p>' + esc(g.idea) + '</p><p class="res">' + esc(res) + (rep ? '<small>' + esc(rep) + '</small>' : '') + '</p><h3>' + esc(g.tryHead) + '</h3><p>' + esc(g.tryIt) + '</p><h3>' + esc(g.honestHead) + '</h3><ul>' + li.map(function (x) { return '<li>' + esc(x) + '</li>'; }).join('') + '</ul></div>';
    $('shut').onclick = closePanel;
  }
  function openPanel() { back = document.activeElement; voice.stop(); $('panel').hidden = false; drawPanel(); $('shut').focus({ preventScroll: true }); }
  function closePanel() { $('panel').hidden = true; if (back) back.focus({ preventScroll: true }); }
  $('grownA').onclick = $('grownB').onclick = openPanel;
  $('panel').addEventListener('click', function (e) { if (e.target === $('panel')) closePanel(); });
  $('panel').addEventListener('keydown', function (e) { if (e.key === 'Tab') { e.preventDefault(); $('shut').focus(); } });

  /* ------------------------------------------------ begin */
  $('dokoB').innerHTML = A.dokoBack(); $('dokoArt').innerHTML = A.dokoFront(); $('pull').innerHTML = A.icon.up; $('tag').innerHTML = '<div class="face-card"></div>'; $('guide').innerHTML = A.person(BOOT.guide.id); $('stones').innerHTML = A.stones();
  dkNodes = [].slice.call(document.querySelectorAll('.doko [data-p]')); dkCap = document.querySelector('[data-cap]');
  if (BOOT.hosted) app.setAttribute('data-hosted', '');
  $('open').querySelector('h1 [lang=ne]').textContent = T.title.ne; $('open').querySelector('h1 [lang=en]').textContent = T.title.en;
  layout(); openScreen(); tell({ type: 'open' }); var rz = 0; window.addEventListener('resize', function () { cancelAnimationFrame(rz); rz = requestAnimationFrame(layout); });
  app.addEventListener('scroll', function () { app.scrollTop = app.scrollLeft = 0; }); /* focus must never move the scene */
  document.addEventListener('contextmenu', function (e) { if (e.target.closest('#hits, #dokoHit, #cards')) e.preventDefault(); });
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(function () { if (capText) showCap(capText); });

  window.__lesson = {
    state: function () { return { round: S.round, phase: S.phase, lang: S.lang, tag: S.tag, attempt: S.attempt, set: S.set, first: JSON.parse(JSON.stringify(S.first)), total: S.total ? S.total.n : null, whole: pool.m, inside: insiders().length, items: items.length, marked: items.filter(function (i) { return i.marked; }).length, answers: JSON.parse(JSON.stringify(S.answers)), held: S.held, open: doko.p, busy: doko.busy, moving: moving, caption: capText, line: S.line && S.line.id, done: S.done }; },
    goto: function (id) { S.started = true; if (id === 'end' || S.done) S.done = false; if (id === 'open') openScreen(); else start(id); },
    setLang: function (l) { setLang(l); },
    speed: function (n) { speed = n || 1; }
  };
})();
