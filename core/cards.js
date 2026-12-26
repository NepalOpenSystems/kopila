// Turns a lesson without a scene into what player/steps.js plays: every sentence is worked out here, in both
// languages, so the page has no rules about words. It also knows every line such a lesson can say, for recording.
'use strict';
var speech = require('./speech.js');
var LANGS = speech.LANGS;
var numberIn = function (t) { var d = String(t).replace(/[०-९]/g, function (c) { return '०१२३४५६७८९'.indexOf(c); }); return /^\d+$/.test(d) ? +d : null; };

function toSteps(lesson, world) {
  var pics = {}, people = {}, spoken = {}, digits = world.numbers.digits;
  var digit = function (n, l) { return String(n).split('').map(function (c) { return digits[l].charAt(+c); }).join(''); };

  /** A line, ready to show and to say in each language. A string is the id of a named line. */
  function line(o, path, v) {
    if (!o) return null;
    var id = path.join('.'), home = lesson.id, f;
    if (typeof o === 'string') { id = o; f = speech.lineOf(o, lesson, world); if (!f) throw new Error('no line called "' + o + '"'); o = f.line; home = f.home; }
    if (!speech.isSpeech(o)) return null;
    var out = { by: person(o.by || 'guide'), face: o.face || null, hidden: !!o.hidden, silent: !!o.silent };
    LANGS.forEach(function (l) {
      var s = speech.describe(id, o, home, v || {}, l, lesson, world); out[l] = { text: s.text, lang: s.lang, key: s.key };
      if (!o.silent && s.text) spoken[[s.character, s.home, s.name].join('/')] = s;
    });
    return out;
  }
  function shared(id, v) { return line(id, [id], v); }
  function person(role) {
    if (!people[role]) { var c = speech.characterFor(role, lesson, world); people[role] = { id: c.id, name: c.name, drawn: !!c.art }; if (!c.art) pic(c.id, c.name); }
    return role;
  }
  function pic(id, name) {
    if (pics[id]) return id;
    var t = (lesson.things || {})[id] || world.things[id] || name || { en: id, ne: id }, drawn = !!world.things[id], all = world.standIns || { pictures: {}, tight: [] }, p = all.pictures;
    pics[id] = { en: t.en, ne: t.ne, drawn: drawn, svg: drawn ? null : p[id] || null, tight: all.tight.indexOf(id) >= 0, sound: (world.things[id] || {}).sound };
    var alts = []; for (var i = 0; p[id + '~' + i]; i++) alts.push(p[id + '~' + i]); if (alts.length && !drawn) pics[id].alts = alts;
    if (!drawn && p[id + '~front']) { pics[id].back = p[id + '~back']; pics[id].front = p[id + '~front']; }
    return id;
  }
  /** The name of a picture, said when it is touched. In a language lesson it is the name in that language. */
  function nameOf(id) { var t = pics[id], n = lesson.teaches ? { all: t[lesson.teaches] } : { en: t.en, ne: t.ne }; return line(n, ['name', id]); }

  /** A card, or something to look at. `named` decides if touching a picture without words says its name. */
  function card(o, path, named) {
    var c = { id: o.id, count: o.count || 1 };
    if (o.who) { person(o.who); c.who = o.who; }
    if (o.thing) c.thing = pic(o.thing);
    if (o.math) c.text = { en: { text: o.math }, ne: { text: o.math }, silent: true };
    if (o.text) c.text = line(o.text, path.concat('text'));
    if (o.label) c.label = { en: speech.fill(speech.wording(o.label, 'en'), {}, 'en', lesson, world), ne: speech.fill(speech.wording(o.label, 'ne'), {}, 'ne', lesson, world) };
    if (named && c.thing) c.name = nameOf(c.thing);
    if (o.right) c.right = true;
    if (o.reply) c.reply = line(o.reply, path.concat('reply'));
    if (o.bin) c.bin = o.bin;
    return c;
  }
  var onlyText = function (list) { return list.some(function (o) { return o.text && !o.thing && !o.who; }); };

  var steps = lesson.steps.map(function (s) {
    var g = s.groups || [], sum = g.reduce(function (a, b) { return a + b; }, 0), v = { a: g[0], b: g[1] || 0, n: sum, t: s.target }, i, r;
    r = { id: s.id, type: s.type, help: s.help, check: !!s.check, tieBreak: !!s.tieBreak };
    r.say = (s.say || []).map(function (o, k) { return line(o, [s.id, 'say', k + 1], v); }).filter(Boolean);
    r.ask = line(s.ask, [s.id, 'ask'], v); r.hint = line(s.hint, [s.id, 'hint'], v); r.reply = line(s.reply, [s.id, 'reply'], v); r.finding = line(s.finding, [s.id, 'finding'], v);
    r.show = (s.show || []).map(function (o, k) { return card(o, [s.id, 'show', k + 1], true); });
    var list = function (key, named) { return s[key].map(function (o, k) { return card(o, [s.id, key, o.id || k + 1], named); }); };
    var count = function (from, to) { r.n = r.n || {}; for (i = from; i <= to; i++) r.n[i] = shared('n', { n: i }); };
    /* Saying a picture's name could give the answer away, so an answer card says it only when the child is
       listening for its sound: a language lesson, with letters on the other side of the question. */
    var letters = !!lesson.teaches;
    if (s.type === 'choose') { r.options = list('options', letters && onlyText(s.show || [])); r.shuffle = !!s.shuffle; }
    if (s.type === 'example') r.lines = s.lines.map(function (o, k) { var c = card(o, [s.id, 'lines', k + 1], !o.say); if (c.text) { c.number = {}; LANGS.forEach(function (l) { c.number[l] = numberIn(c.text[l].text); }); } c.say = line(o.say, [s.id, 'lines', k + 1, 'say'], v); return c; });
    if (s.type === 'sort') { r.bins = list('bins', false); r.items = list('items', letters && onlyText(s.bins)); }
    if (s.type === 'order') r.items = list('items', false);
    if (s.type === 'match') r.pairs = s.pairs.map(function (p) { return { id: p.id, a: card(p.a, [s.id, 'pairs', p.id, 'a'], letters && onlyText([p.b])), b: card(p.b, [s.id, 'pairs', p.id, 'b'], letters && onlyText([p.a])) }; });
    if (s.type === 'trace') r.glyph = { en: speech.wording(s.glyph, 'en'), ne: speech.wording(s.glyph, 'ne') };
    if (s.type === 'explore') { r.model = s.model; r.settings = Object.assign({}, s.settings); pic(r.settings.thing); pic(r.settings.container); }
    if (s.type === 'do') r.materials = (s.materials || []).map(function (m) { return { en: speech.wording(m, 'en'), ne: speech.wording(m, 'ne') }; });
    if (s.thing) { r.thing = pic(s.thing); r.groups = g; if (s.type !== 'end') r.name = nameOf(s.thing); }
    if (s.type === 'count') { count(1, sum); r.done = shared(g.length === 2 ? 'right' : 'rightone', v); }
    if (s.type === 'join') { count(1, sum); r.done = shared('right', v); }
    if (s.type === 'takeaway') { r.take = s.take; r.left = sum - s.take; count(1, s.ask ? Math.max(s.take, r.left) : s.take); if (s.ask) { r.done = shared('rightone', { n: r.left }); r.missed = ['miss', 'miss2', 'miss3'].map(function (id) { return shared(id); }); } }
    if (s.type === 'make') {
      r.target = s.target; r.wrong = {}; count(1, sum);
      for (i = 1; i <= sum; i++) if (i !== s.target) r.wrong[i] = i < s.target ? line(s.more || 'more', [s.id, 'more'], { n: i, t: s.target }) : line(s.fewer || 'fewer', [s.id, 'fewer'], { n: i, t: s.target });
      /* "Yes, 3!" would confuse beside a card that says 30 or 13 */
      if (!(s.show || []).some(function (o) { var n = o.text && numberIn(speech.wording(o.text, 'en')); return n !== null && n !== undefined && n !== s.target; })) r.done = shared('rightone', { n: s.target });
    }
    return r;
  });

  var ui = {}, grown = {}, name = function (t, l) { return speech.fill(t, {}, l, lesson, world); };
  LANGS.forEach(function (l) {
    var g = world.ui.grownups[l], h = lesson.grownups || {}; ui[l] = world.ui.buttons[l]; grown[l] = {};
    Object.keys(g).forEach(function (k) { grown[l][k] = k === 'ai' ? name(g[k], l) : g[k]; });
    grown[l].idea = h.idea ? name(h.idea[l], l) : ''; grown[l].tryIt = h.tryIt ? name(h.tryIt[l], l) : '';
    grown[l].honest = [g.honest[0]].concat((h.honest || []).map(function (x) { return x[l]; }), g.honest.slice(1), Object.keys(pics).some(function (id) { return !pics[id].drawn; }) ? [g.pictures] : []);
  });
  person('guide');
  return {
    lesson: { id: lesson.id, title: lesson.title, teaches: lesson.teaches || null, steps: steps, digits: digits, ui: ui, grown: grown },
    pics: pics, people: people, spoken: Object.keys(spoken).map(function (k) { return spoken[k]; })
  };
}

/** window.BOOT for player/steps.js. `clipFor(speech)` gives the address of a recorded clip, "wait" if it is coming, or nothing.
    A lesson is heard in one voice from start to end: until every line is recorded in a language, that language uses the device's voice. */
function boot(lesson, world, clipFor, extra) {
  var d = toSteps(lesson, world), clips = {}, missing = {};
  d.spoken.forEach(function (s) { var u = clipFor(s); if (u) clips[s.key] = u; else missing[s.lang] = 1; });
  Object.keys(clips).forEach(function (k) { if (missing[k.slice(0, 2)]) delete clips[k]; });
  return Object.assign({ lesson: d.lesson, pics: d.pics, people: d.people, settings: world.settings, clips: clips, voiceIsAI: Object.keys(clips).length > 0 }, extra);
}
module.exports = { toSteps: toSteps, boot: boot };
