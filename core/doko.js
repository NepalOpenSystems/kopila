// Turns a lesson that uses the doko scene, plus the shared content, into what player/engine.js plays.
'use strict';
var speech = require('./speech.js');
var MODE = { watch: 'watch', send: 'join', apart: 'apart' };

function toDoko(lesson, world) {
  var lines = {}, things = {}, last = lesson.steps[lesson.steps.length - 1], ui = {}, grown = {};
  var name = function (t, l) { return t.replace(/\{(\w+)\}/g, function (w, k) { return world.roles[k] ? speech.characterFor(k, lesson, world).name[l] : w; }); };
  var add = function (id, o) { lines[id] = { face: o.face || null, en: name(speech.wording(o, 'en'), o.all !== undefined ? lesson.teaches : 'en'), ne: name(speech.wording(o, 'ne'), o.all !== undefined ? lesson.teaches : 'ne'), hidden: !!o.hidden }; };
  Object.keys(world.lines).forEach(function (id) { add(id, world.lines[id]); });
  Object.keys(lesson.lines).forEach(function (id) { add(id, lesson.lines[id]); });
  var rounds = lesson.steps.map(function (s) {
    var r = {}; Object.keys(s).forEach(function (k) { r[k] = s[k]; });
    /* a line written inside a step gets the same id here as in core/speech.js */
    var named = function (o, path) { if (typeof o === 'string' || !o) return o; add(path, o); return path; };
    ['ask', 'more', 'fewer'].forEach(function (k) { if (s[k]) r[k] = named(s[k], s.id + '.' + k); });
    if (s.draws) r.draws = s.draws.map(function (d, i) { return Object.assign({}, d, d.ask && { ask: named(d.ask, s.id + '.draws.' + (i + 1) + '.ask') }); });
    r.mode = s.type === 'count' ? 'ready' : s.type === 'join' ? MODE[s.play] : s.type; r.scored = !!s.check; r.say = (s.say || []).map(function (o, i) { return named(o, s.id + '.say.' + (i + 1)); });
    (s.draws || [s]).forEach(function (d) { if (d.thing) things[d.thing] = world.things[d.thing]; });
    return r;
  });
  speech.LANGS.forEach(function (l) {
    var g = world.ui.grownups[l], h = lesson.grownups; ui[l] = world.ui.buttons[l]; grown[l] = {};
    Object.keys(g).forEach(function (k) { grown[l][k] = typeof g[k] === 'string' ? name(g[k], l) : g[k]; });
    grown[l].idea = h.idea[l]; grown[l].tryIt = h.tryIt[l];
    grown[l].honest = [g.honest[0]].concat((h.honest || []).map(function (x) { return x[l]; }), g.honest.slice(1));
  });
  return {
    id: lesson.id, title: lesson.title, cards: lesson.cards, intro: lesson.intro, replayFrom: lesson.replayFrom || rounds[0].id,
    digits: world.numbers.digits, words: world.numbers.words, counted: world.numbers.counted,
    lines: lines, rounds: rounds, things: things, end: { thing: last.thing }, ui: ui, grown: grown
  };
}

/** window.BOOT. `clipFor(speech)` gives the address of a recorded clip, "wait" if it is coming, or nothing. */
function boot(lesson, world, clipFor, extra) {
  var clips = {}, who = function (role) { var c = speech.characterFor(role, lesson, world); return { id: c.id, art: c.art }; };
  speech.clipsOf(lesson, world).forEach(function (s) { var u = clipFor(s); if (u) clips[s.key] = u; });
  return Object.assign({ lesson: toDoko(lesson, world), settings: world.settings, guide: who('guide'), parent: who('parent'), clips: clips, voiceIsAI: Object.keys(clips).length > 0 }, extra);
}
/** Puts the data into the page. "<" is escaped so that no text can end the script early. */
function page(html, data) { var json = JSON.stringify(data).replace(/</g, '\\u003c'); return html.replace('"%BOOT%"', function () { return json; }); }
module.exports = { boot: boot, page: page };
