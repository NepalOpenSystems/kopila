/* voice.js: sounds and speech, shared by the doko play (engine.js) and the other steps (steps.js). */
(function () {
  'use strict';
  /* ------------------------------------------------ sounds: small, soft, made here */
  window.SOUNDS = function () {
    var ac, out, noise, rainGain, rainLevel = 0;
    function on() {
      if (!ac) {
        var K = window.AudioContext || window.webkitAudioContext; if (!K) return;
        try { ac = new K(); } catch (e) { return; }
        out = ac.createGain(); out.gain.value = .75; out.connect(ac.destination);
        noise = ac.createBuffer(1, ac.sampleRate * 3, ac.sampleRate);
        var d = noise.getChannelData(0), b = 0;
        for (var i = 0; i < d.length; i++) { b = .86 * b + .14 * (Math.random() * 2 - 1); d[i] = b * 2 + (Math.random() < .0009 ? (Math.random() - .5) * 1.6 : 0); }
        var src = ac.createBufferSource(); src.buffer = noise; src.loop = true;
        var hp = ac.createBiquadFilter(); hp.type = 'highpass'; hp.frequency.value = 900;
        var lp = ac.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 6200;
        rainGain = ac.createGain(); rainGain.gain.value = 0;
        src.connect(hp); hp.connect(lp); lp.connect(rainGain); rainGain.connect(out); src.start(); rain(rainLevel);
      }
      if (ac.state === 'suspended') ac.resume();
    }
    function rain(v) { rainLevel = v; if (rainGain) rainGain.gain.setTargetAtTime(v * .085, ac.currentTime, .25); }
    function tone(f0, f1, dur, vol, type, at) {
      if (!ac) return; var t = ac.currentTime + (at || 0), o = ac.createOscillator(), g = ac.createGain();
      o.type = type || 'sine'; o.frequency.setValueAtTime(f0, t); o.frequency.exponentialRampToValueAtTime(f1, t + dur);
      g.gain.setValueAtTime(.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + Math.min(.02, dur / 4)); g.gain.exponentialRampToValueAtTime(.0001, t + dur);
      o.connect(g); g.connect(out); o.start(t); o.stop(t + dur + .02); return o;
    }
    function puff(freq, q, dur, vol, at) {
      if (!ac) return; var t = ac.currentTime + (at || 0), s = ac.createBufferSource(), f = ac.createBiquadFilter(), g = ac.createGain();
      s.buffer = noise; f.type = 'bandpass'; f.frequency.value = freq; f.Q.value = q;
      g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(.0001, t + dur);
      s.connect(f); f.connect(g); g.connect(out); s.start(t, Math.random() * 2, dur + .05);
    }
    var last = 0;
    return {
      on: on, rain: rain, tone: tone,
      ready: function () { return !!ac && ac.state === 'running'; },
      creak: function (y) { /* one dry tick for every few px the cane travels */
        if (Math.abs(y - last) < 9) return; last = y;
        var p = 190 + (y % 47) * 4; tone(p, p * .82, .045, .05, 'sawtooth'); puff(1500 + (y % 31) * 30, 7, .04, .22);
      },
      thup: function () { tone(150, 46, .2, .5); puff(340, .8, .13, .8); puff(3200, .7, .16, .12, .03); },
      cheep: function (i) { var k = [1, 1.14, .9, 1.26, 1.06, .95, 1.2, 1.32][i % 8]; tone(2300 * k, 3300 * k, .06, .07, 'sine'); tone(3200 * k, 2350 * k, .08, .06, 'sine', .065); },
      knock: function (i) { tone(300 + i * 18, 170, .09, .28); puff(800, 1.5, .05, .3); },
      rustle: function (i) { puff(4200 + i * 200, 1.2, .1, .35); puff(3000, 1, .08, .25, .05); },
      tok: function () { tone(520, 380, .07, .16, 'triangle'); puff(1800, 2, .03, .2); },
      bell: function (i, soft) { var f = [392, 440, 494, 587, 659, 784, 880][i % 7]; tone(f, f, .55, soft || .13, 'triangle'); tone(f * 2, f * 2, .3, .03); }
    };
  };

  /* ------------------------------------------------ voice: clip, then device voice in the SAME language, then tones.
     o.words(c) gives { lang, text, key, ms } for whatever was passed to play. */
  window.VOICE = function (o) {
    var snd = o.snd, app = o.app;
    var cur = null, synth = window.speechSynthesis || null, el = null;
    if (synth) try { synth.getVoices(); synth.addEventListener && synth.addEventListener('voiceschanged', function () {}); } catch (e) { synth = null; }
    /* One player for every clip: phones only let a player speak on its own once a tap has started it. */
    var player = new Audio(), ready = {}, fetched = {};
    document.addEventListener('click', function unlock() {
      document.removeEventListener('click', unlock, true); if (el) return;
      player.src = 'data:audio/wav;base64,UklGRiYAAABXQVZFZm10IBAAAAABAAEAgD4AAAB9AAACABAAZGF0YQIAAAAAAA==';
      var p = player.play(); if (p && p.catch) p.catch(function () {});
    }, true);
    /* bring in this language's clips quietly, so a slow connection does not hold up the counting */
    function load(l) {
      if (fetched[l] || !window.fetch) return; fetched[l] = 1;
      var c = o.clips || {}, list = Object.keys(c).filter(function (k) { return k.indexOf(l + '/') === 0; })
        .map(function (k) { return c[k]; }).filter(function (f) { return f !== 'wait' && f.indexOf('blob:') !== 0; });
      (function next() {
        var f = list.shift(); if (!f) return;
        fetch(f).then(function (x) { if (!x.ok) throw 0; return x.blob(); }).then(function (b) { ready[f] = URL.createObjectURL(b); next(); }, function () { next(); });
      })();
    }
    function find(l) {
      if (!synth) return null; var v = [];
      try { v = synth.getVoices() || []; } catch (e) { return null; }
      var m = v.filter(function (x) { return new RegExp('^' + l + '([-_]|$)', 'i').test(x.lang); });
      if (l === 'en') m.sort(function (x, y) { return score(y) - score(x); });
      return m[0] || null;
    }
    function score(x) { return (/en[-_](IN|NP)/i.test(x.lang) ? 4 : /en[-_]GB/i.test(x.lang) ? 2 : 0) + (/natural|neural|enhanced|premium/i.test(x.name) ? 3 : 0) + (x.localService ? 1 : 0); }
    function est(text, l) { return 520 + text.length * (l === 'ne' ? 88 : 68); }
    var mood = { glad: [1.25, .98], urgent: [1.25, 1.05], curious: [1.18, .92], hush: [1.02, .82], shy: [1.05, .86], warm: [1.14, .9] };
    function stop() {
      if (el) { el.onended = el.onerror = null; try { el.pause(); } catch (e) {} el = null; }
      if (synth) try { synth.cancel(); } catch (e) {}
      if (cur) { clearTimeout(cur.t); clearTimeout(cur.t2); }
      app.classList.remove('talk');
    }
    function finish(c) { if (cur !== c) return; stop(); cur = null; c.ok(); }
    function tones(c, text) {
      if (o.unheard) o.unheard(c, text);
      if (!snd.ready()) return;
      var n = Math.min(9, Math.max(1, Math.round(text.length / 5))), up = c.face === 'curious';
      for (var i = 0; i < n; i++) { var f = 300 + [0, 40, 20, 70, 30, 60, 10, 50, 24][i] + (up && i > n - 3 ? 90 : 0); snd.tone(f, f * (up && i === n - 1 ? 1.25 : .94), .15, .07, 'triangle', i * .17); }
    }
    /* the phone app hands clips over one by one after the page opens; "wait" means it is on its way */
    function clipFor(k) { return (o.clips || {})[k]; }
    window.__clip = function (k, b64) {
      var raw = atob(b64), u = new Uint8Array(raw.length); for (var i = 0; i < raw.length; i++) u[i] = raw.charCodeAt(i);
      o.clips[k] = URL.createObjectURL(new Blob([u], { type: 'audio/mpeg' }));
    };
    function start(c) {
      if (document.hidden) return; /* a hidden page stays quiet; see the visibilitychange handler */
      var w = o.words(c), l = w.lang, text = w.text, clip = clipFor(w.key), ms = w.ms || est(text, l);
      c.lang = l; load(l); app.classList.add('talk'); o.caption(c, text, ms, l);
      var max = function (k) { clearTimeout(c.t); c.t = setTimeout(function () { finish(c); }, k / o.speed()); };
      function device() {
        if (cur !== c) return;
        var v = find(l);
        if (!v || !o.started()) { tones(c, text); max(ms); return; }
        max(ms * 2 + 2500);
        c.t2 = setTimeout(function () { /* Chrome drops a line spoken right after cancel() */
          if (cur !== c) return;
          var u = new SpeechSynthesisUtterance(text), m = mood[c.face] || mood.warm;
          u.voice = v; u.lang = v.lang; u.pitch = m[0]; u.rate = m[1]; c.u = u;
          u.onend = function () { if (c.u === u) finish(c); };
          u.onerror = function () { if (c.u === u && cur === c) { tones(c, text); max(ms); } };
          try { synth.speak(u); } catch (e) { tones(c, text); max(ms); }
        }, 70);
      }
      if (clip === 'wait') {
        var asked = performance.now(); max(ms * 2 + 6000);
        (function again() { if (cur !== c) return; clip = clipFor(w.key); if (clip !== 'wait') recorded(); else if (performance.now() - asked > 1500) device(); else c.t2 = setTimeout(again, 60); })();
      } else if (clip) recorded(); else device();
      function recorded() {
        max(ms * 2 + 6000);
        var a = el = player, turn = c.turn = {}; a.src = ready[clip] || clip; a.onended = function () { finish(c); };
        /* the player is shared, so a refusal only counts if this is still the clip it was asked to play */
        var lost = function () { if (cur !== c || c.turn !== turn || el !== a) return; el = null; device(); };
        a.onerror = lost; var p = a.play(); if (p && p.catch) p.catch(lost);
      }
    }
    return {
      play: function (id, v, face) {
        if (cur) { var p = cur; stop(); cur = null; p.ok(); }
        return new Promise(function (ok) { var c = cur = { id: id, v: v || {}, face: face, ok: ok }; start(c); });
      },
      restart: function () { if (!cur) return false; var c = cur; stop(); cur = c; start(c); return true; },
      stop: function () { if (cur) { var c = cur; stop(); cur = null; c.ok(); } },
      hush: function () { if (cur) { var c = cur; stop(); cur = c; } },
      id: function () { return cur && cur.id; }, busy: function () { return !!cur; }, has: function (l) { return !!find(l); }
    };
  };
})();
