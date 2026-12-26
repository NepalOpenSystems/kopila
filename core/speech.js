// What is said in a lesson: who says it, the exact words, and which recorded clip holds it.
// Used by the player, the app, the checker and the voice recorder, so they always agree.
// Plain JavaScript, shared by Node and the app.
'use strict';

var LANGS = ['en', 'ne'];
var isSpeech = function (o) { return !!o && typeof o === 'object' && (typeof o.en === 'string' || typeof o.ne === 'string' || typeof o.all === 'string'); };

/** The character that plays a role in this lesson. A lesson may swap a role with its own `cast`. */
function characterFor(role, lesson, world) {
  var id = (lesson && lesson.cast && lesson.cast[role]) || world.roles[role];
  return world.cast[id];
}

/** The wording in one language. `all` is for words taught in one language, whatever language the child chose. */
function wording(o, lang) { return o.all !== undefined ? o.all : o[lang]; }

/** Fills {guide} and other roles with names, and {a} {A} {ac} and so on with number words. */
function fill(text, values, lang, lesson, world) {
  return text.replace(/\{(\w+)\}/g, function (whole, k) {
    if (world.roles[k]) return characterFor(k, lesson, world).name[lang];
    var counted = /^[abnt]c$/.test(k), low = k.toLowerCase(), n = values[counted ? k[0] : low];
    if (typeof n !== 'number') return n === undefined ? '' : n;
    var w = (counted ? world.numbers.counted : world.numbers.words)[lang][n];
    return !counted && k !== low ? w.charAt(0).toUpperCase() + w.slice(1) : w;
  });
}

/** The line behind an id: the lesson's own first, then the shared ones. */
function lineOf(id, lesson, world) {
  if (lesson && lesson.lines && lesson.lines[id]) return { line: lesson.lines[id], home: lesson.id };
  if (world.lines[id]) return { line: world.lines[id], home: 'shared' };
}

/** Which numbers a line needs, read from its own words: [a, b], [n] ... */
function numbersIn(line, v) {
  var t = (line.en || '') + (line.ne || '') + (line.all || ''), o = [];
  ['a', 'b', 'n', 't'].forEach(function (k) {
    if (new RegExp('\\{(' + k + 'c?|' + k.toUpperCase() + ')\\}').test(t) && !(k === 'n' && o.length === 2)) o.push(v[k]);
  });
  return o;
}

/** How the player asks for a clip: "ne/right/2-3". Its file is the same with hyphens: "ne-right-2-3.mp3". */
function clipKey(id, line, v, lang) { var n = numbersIn(line, v || {}); return lang + '/' + id + (n.length ? '/' + n.join('-') : ''); }

/** Everything about one spoken line. The clip lives in content/voices/<character>/<home>/<name>.mp3 */
function speech(id, v, lang, lesson, world) {
  var f = lineOf(id, lesson, world); if (!f) throw new Error('no line called "' + id + '"');
  return describe(id, f.line, f.home, v, lang, lesson, world);
}
function describe(id, line, home, v, lang, lesson, world) {
  var who = characterFor(line.by || 'guide', lesson, world);
  var speakIn = line.all !== undefined ? (lesson && lesson.teaches) || lang : lang;
  var key = clipKey(id, line, v, speakIn);
  return {
    id: id, lang: speakIn, character: who.id, home: home, key: key, name: key.replace(/\//g, '-'),
    act: line.act || line.feel || '', face: line.face || null, text: fill(wording(line, lang), v || {}, speakIn, lesson, world)
  };
}

/** Lines written inside a step, instead of under `lines`, are named after their place: "step3.option2.reply". */
function inlineLines(lesson) {
  var out = [];
  (function walk(o, path) {
    if (Array.isArray(o)) return o.forEach(function (x, i) { walk(x, path.concat(x && x.id ? x.id : i + 1)); });
    if (!o || typeof o !== 'object') return;
    if (isSpeech(o) && !o.silent) out.push({ id: path.join('.'), line: o });
    Object.keys(o).forEach(function (k) { if (k !== 'show' && k !== 'describe' && k !== 'label' && k !== 'accept') walk(o[k], path.concat(k)); });
  })(lesson.steps, []);
  return out;
}

/** Every number a doko or counting step can put into a line. */
function stepValues(r) {
  return (r.draws || [r]).map(function (d) { var g = d.groups || []; return { a: g[0], b: g[1] || 0, n: (g[0] || 0) + (g[1] || 0), t: r.target }; });
}

/** Every line a lesson can ask for, with every number it can carry. */
function clipsOf(lesson, world) {
  if (!lesson.scene) return require('./cards.js').toSteps(lesson, world).spoken;
  var seen = {}, out = [];
  function put(id, v) { LANGS.forEach(function (l) { add(speech(id, v, l, lesson, world)); }); }
  function add(s) { var k = [s.character, s.home, s.name].join('/'); if (!seen[k] && s.text) { seen[k] = 1; out.push(s); } }
  Object.keys(lesson.lines || {}).forEach(function (id) { if (!numbersIn(lesson.lines[id], {}).length) put(id); });
  (lesson.intro || []).forEach(function (id) { put(id); });
  lesson.steps.forEach(function (r) {
    var ids = [].concat(r.say || [], r.ask || []).concat((r.draws || []).map(function (d) { return d.ask; })).filter(function (x) { return typeof x === 'string'; });
    ['reply', 'more', 'fewer'].forEach(function (k) { if (typeof r[k] === 'string') ids.push(r[k]); });
    (r.options || r.replies || []).forEach(function (o) { if (typeof o.reply === 'string') ids.push(o.reply); });
    if (r.type === 'make') ids = ids.filter(function (id) { return id !== r.more && id !== r.fewer; }); /* these carry the child's number, see dokoClips */
    ids.forEach(function (id) { stepValues(r).forEach(function (v) { put(id, v); }); });
  });
  dokoClips(lesson, put, world);
  inlineLines(lesson).forEach(function (x) { LANGS.forEach(function (l) { add(describe(x.id, x.line, lesson.id, {}, l, lesson, world)); }); });
  return out;
}
function dokoClips(lesson, put, world) { /* what the doko play says by itself */
  var top = Math.max.apply(0, lesson.cards || [6]), i;
  for (i = 1; i <= top; i++) put('n', { n: i });
  ['lift', 'miss', 'miss2', 'miss3', 'ask'].forEach(function (id) { put(id); });
  lesson.steps.forEach(function (r) {
    if (r.type === 'make') {
      for (i = 1; i <= top; i++) if (i !== r.target) { var id = i < r.target ? r.more || 'more' : r.fewer || 'fewer'; if (typeof id === 'string') put(id, { n: i, t: r.target }); }
      for (i = 1; i <= r.groups[0]; i++) if (r.target - i > 0 && r.target - i <= r.groups[1]) put('right', { a: i, b: r.target - i, n: r.target });
    } else if (r.type === 'count' || r.type === 'join') stepValues(r).forEach(function (v) {
      put(v.b ? 'right' : 'rightone', v);
      if (r.play !== 'watch' && v.b) { put('these', { a: v.a }); put('these', { a: v.b }); }
    });
  });
}

module.exports = { LANGS: LANGS, isSpeech: isSpeech, characterFor: characterFor, wording: wording, fill: fill, lineOf: lineOf, numbersIn: numbersIn, speech: speech, describe: describe, inlineLines: inlineLines, clipsOf: clipsOf };
