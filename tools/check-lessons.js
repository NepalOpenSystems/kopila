// Checks lessons. Usage: node tools/check-lessons.js [folder or file ...]   (default: content/lessons)
// Errors must be fixed. Warnings are worth a look. "Wanted" lists pictures and models that lessons ask for and nobody has made yet.
const fs = require('fs'), path = require('path');
const { content, walk, loadWorld, read } = require('../core/world.js');
const { isSpeech, inlineLines, clipsOf } = require('../core/speech.js');
const { COMMON, STEPS, canPlay, cannotPlay } = require('../core/steps.js');

const HEAD = ['format', 'id', 'chapterId', 'topics', 'grade', 'subject', 'title', 'goal', 'minutes', 'listStatus', 'review', 'teaches', 'cast', 'scene', 'cards', 'intro', 'replayFrom', 'lines', 'things', 'models', 'steps', 'grownups', 'notes'];
const FACES = ['warm', 'glad', 'curious', 'hush', 'shy', 'urgent'];
const LINE = ['by', 'face', 'act', 'en', 'ne', 'all', 'silent', 'hidden'];
const world = loadWorld();
const chapters = new Map();
for (const f of walk(path.join(content, 'curriculum'))) { const c = JSON.parse(fs.readFileSync(f, 'utf8')); for (const ch of c.chapters) chapters.set(ch.id, { ...c, topics: ch.topics.map(t => t.id) }); }

function check(l, file) {
  const errors = [], warnings = [], wanted = [];
  const bad = (at, m) => errors.push(`${at}: ${m}`), warn = (at, m) => warnings.push(`${at}: ${m}`);
  const has = (o, k) => o && o[k] !== undefined && o[k] !== null;
  const only = (o, allowed, at) => { for (const k of Object.keys(o)) if (!allowed.includes(k)) bad(at, `unknown field "${k}"`); };

  // --- words
  const own = l.lines || {}, names = Object.values(world.cast).flatMap(c => [c.name.en, c.name.ne]);
  function words(o, at, { numbers = false } = {}) {
    if (!isSpeech(o)) return bad(at, 'needs { "en": ..., "ne": ... }, or { "all": ... } for words taught in one language');
    if (has(o, 'all')) {
      if (!l.teaches) bad(at, '"all" needs "teaches": "ne" or "en" at the top of the lesson');
      if (has(o, 'en') || has(o, 'ne')) bad(at, 'use "all" or "en" and "ne", not both');
    } else for (const k of ['en', 'ne']) if (!o[k]?.trim()) bad(at, `"${k}" is missing`);
    if (o.en && /[\u0900-\u097F]/.test(o.en) && l.teaches !== 'ne') warn(at, 'Nepali letters in the English text');
    if (o.ne && !/[\u0900-\u097F]/.test(o.ne) && /[a-z]{3}/i.test(o.ne) && l.teaches !== 'en') warn(at, 'no Nepali letters in the Nepali text');
    if (has(o, 'by') && !world.roles[o.by]) bad(at, `no role "${o.by}". Roles: ${Object.keys(world.roles).join(', ')}`);
    if (has(o, 'face') && !FACES.includes(o.face)) bad(at, `face must be one of ${FACES.join(', ')}`);
    for (const t of [o.en, o.ne, o.all]) if (t) {
      for (const [, k] of t.matchAll(/\{(\w+)\}/g)) if (!world.roles[k] && !(numbers && /^([abnt]c?|[ABNT])$/.test(k))) bad(at, `{${k}} means nothing here`);
      for (const n of names) if (n !== 'माउ' && new RegExp(`(^|[^\\p{L}\\p{M}])${n}`, 'u').test(t) && !/^(Grandmother|हजुरआमा)$/.test(n)) bad(at, `write the role, such as {guide}, instead of the name "${n}"`);
    }
  }
  function say(v, at, step) { // a line id, or a line written in place
    if (typeof v !== 'string') return words(v, at, {});
    const line = own[v] || world.lines[v];
    if (!line) return bad(at, `no line called "${v}"`);
    if (/\{[abntABNT]c?\}/.test([line.en, line.ne].join('')) && !has(step, 'groups') && !has(step, 'draws')) bad(at, `line "${v}" has number slots, so it needs a step with groups`);
  }
  const picture = (id, at) => { if (typeof id !== 'string') return bad(at, 'thing must be an id'); if (world.things[id]) return; if (l.things?.[id]) return void wanted.push(`picture "${id}": ${l.things[id].describe || ''}`); bad(at, `no picture "${id}". Add it under "things" with en, ne and describe, and it will be drawn later`); };
  /** a face of a card: words, a picture, or maths */
  const card = (o, at) => {
    if (!o || typeof o !== 'object') return bad(at, 'needs text, thing or math');
    if (!['text', 'thing', 'math', 'who'].some(k => has(o, k))) bad(at, 'needs text, thing, who or math');
    if (has(o, 'who') && !world.roles[o.who]) bad(at, `no role "${o.who}"`);
    if (has(o, 'count') && !(Number.isInteger(o.count) && o.count > 0 && (has(o, 'thing') || has(o, 'who')))) bad(at, 'count is a whole number above 0, beside a thing');
    if (has(o, 'text')) words(o.text, `${at} text`); if (has(o, 'thing')) picture(o.thing, at);
    if (has(o, 'math') && typeof o.math !== 'string') bad(at, 'math must be a LaTeX string');
  };
  const list = (o, k, at, min) => { if (!Array.isArray(o[k]) || o[k].length < min) { bad(at, `${k} needs at least ${min}`); return []; } return o[k]; };
  const ids = (arr, at) => { const s = new Set(); arr.forEach((x, i) => { if (!/^[a-z0-9][a-z0-9-]*$/.test(x?.id || '')) bad(`${at} ${i + 1}`, 'needs an id in small letters, digits and hyphens'); else if (s.has(x.id)) bad(at, `id "${x.id}" is used twice`); s.add(x?.id); }); return s; };

  // --- header
  only(l, HEAD, 'lesson');
  if (l.format !== 1) bad('lesson', 'format must be 1');
  if (l.id !== path.basename(file, '.json')) bad('lesson', `id must match the file name, "${path.basename(file, '.json')}"`);
  if (!l.id?.startsWith(l.chapterId)) bad('lesson', 'id must start with the chapterId');
  const ch = chapters.get(l.chapterId);
  if (!ch) bad('lesson', `no chapter "${l.chapterId}" in content/curriculum`);
  else {
    if (ch.grade !== l.grade || ch.subject !== l.subject) bad('lesson', `that chapter is grade ${ch.grade} ${ch.subject}`);
    for (const t of l.topics || []) if (!ch.topics.includes(t)) bad('lesson', `chapter ${l.chapterId} has no topic "${t}"`);
  }
  const where = `grade-${l.grade}/${l.subject}/${l.id}.json`;
  if (!file.split(path.sep).join('/').endsWith(where) && !file.includes(`${path.sep}examples${path.sep}`)) bad('lesson', `must be saved as ${where}`);
  words(l.title, 'title'); words(l.goal, 'goal');
  if (!(l.minutes > 0)) bad('lesson', 'minutes is missing');
  if (ch && l.listStatus !== ch.status) bad('lesson', `listStatus must be "${ch.status}", as in the curriculum`);
  if (!['draft', 'checked', 'approved'].includes(l.review)) bad('lesson', 'review must be draft, checked or approved');
  if (has(l, 'teaches') && !['ne', 'en'].includes(l.teaches)) bad('lesson', 'teaches must be "ne" or "en"');
  if (has(l, 'scene') && l.scene !== 'doko') bad('lesson', 'the only scene so far is "doko". Leave scene out for everything else');
  for (const [r, c] of Object.entries(l.cast || {})) { if (!world.roles[r]) bad('cast', `no role "${r}"`); if (!world.cast[c]) bad('cast', `no character "${c}"`); }
  for (const [id, t] of Object.entries(l.things || {})) { if (world.things[id]) warn('things', `"${id}" is already in the shared list, so leave it out here`); if (!t.en || !t.ne || !t.describe) bad(`things ${id}`, 'needs en, ne and describe'); }
  for (const [id, m] of Object.entries(l.models || {})) { if (!m.describe) bad(`models ${id}`, 'needs describe'); wanted.push(`model "${id}": ${m.describe || ''}`); }
  for (const [id, o] of Object.entries(own)) { if (!/^[a-z0-9-]+$/.test(id)) bad(`line ${id}`, 'ids use small letters, digits and hyphens'); only(o, LINE, `line ${id}`); words(o, `line ${id}`, { numbers: true }); if (!o.act) warn(`line ${id}`, 'no "act" note, so the voice has no direction'); }
  (l.intro || []).forEach(x => say(x, 'intro', {}));

  // --- steps
  const steps = Array.isArray(l.steps) ? l.steps : []; if (!steps.length) bad('lesson', 'needs steps');
  const stepIds = ids(steps, 'step');
  steps.forEach(s => {
    const at = `step ${s.id}`, t = STEPS[s.type];
    if (!t) return bad(at, `unknown type "${s.type}". Types: ${Object.keys(STEPS).join(', ')}`);
    only(s, [...COMMON, ...t.may, ...t.needs.flatMap(n => n.split('|'))], at);
    for (const n of t.needs) if (!n.split('|').some(k => has(s, k))) bad(at, `${s.type} needs ${n.replace('|', ' or ')}`);
    if (has(s, 'help') && !['show', 'together', 'alone'].includes(s.help)) bad(at, 'help must be show, together or alone');
    if (s.check && s.help !== 'alone') bad(at, 'only a step with help "alone" can be a check');
    if (has(s, 'about') && !stepIds.has(s.about)) bad(at, `about points to no step "${s.about}"`);
    if (has(s, 'say') && !Array.isArray(s.say)) bad(at, 'say is a list'); else (s.say || []).forEach((x, i) => say(x, `${at} say ${i + 1}`, s));
    if (has(s, 'ask')) say(s.ask, `${at} ask`, s);
    if (has(s, 'hint')) say(s.hint, `${at} hint`, s);
    for (const k of ['reply', 'more', 'fewer']) if (has(s, k)) say(s[k], `${at} ${k}`, s);
    if (has(s, 'from') && !(Number.isInteger(s.from) && s.from > 0)) bad(at, 'from is the first number said, a whole number');
    (s.show || []).forEach((b, i) => {
      const a = `${at} show ${i + 1}`; only(b, ['thing', 'who', 'count', 'label', 'text', 'math', 'table'], a);
      if (b.table) { if (!b.table.head?.length || !b.table.rows?.length) bad(a, 'table needs head and rows'); else { b.table.head.forEach(h => words(h, `${a} head`)); b.table.rows.forEach(r => { if (r.length !== b.table.head.length) bad(a, 'every row needs one cell for each head'); }); } }
      else card(b, a);
      if (b.label) words(b.label, `${a} label`);
    });
    for (const d of s.draws || [s]) {
      if (has(d, 'thing')) picture(d.thing, at);
      if (has(d, 'groups') && !(Array.isArray(d.groups) && d.groups.every(n => Number.isInteger(n) && n > 0))) bad(at, 'groups must be whole numbers above 0');
      if (d !== s && has(d, 'ask')) say(d.ask, `${at} ask`, d);
      if (l.scene === 'doko' && s.type !== 'make' && has(d, 'groups')) { const sum = d.groups.reduce((a, b) => a + b, 0); if (sum > 6 || (d.groups.length > 1 && Math.max(...d.groups) > 4)) bad(at, 'under the doko: at most 6 altogether, and 4 in one group'); }
    }
    if (s.type === 'join' && !['watch', 'send', 'apart'].includes(s.play)) bad(at, 'play must be watch, send or apart');
    if (s.type === 'takeaway' && s.groups && !(s.take > 0 && s.take <= s.groups[0])) bad(at, 'take must be from 1 to the size of the group');
    if (s.type === 'choose') {
      const o = list(s, 'options', at, 2); ids(o, `${at} option`);
      if (o.filter(x => x.right).length !== 1) bad(at, 'exactly one option must have "right": true');
      o.forEach(x => { only(x, ['id', 'text', 'thing', 'who', 'count', 'math', 'right', 'reply'], `${at} ${x.id}`); card(x, `${at} ${x.id}`); if (has(x, 'reply')) say(x.reply, `${at} ${x.id} reply`, s); else if (!x.right) bad(`${at} ${x.id}`, 'a wrong option needs a reply that helps'); });
    }
    if (s.type === 'match') { const p = list(s, 'pairs', at, 2); ids(p, `${at} pair`); p.forEach(x => { card(x.a, `${at} ${x.id} a`); card(x.b, `${at} ${x.id} b`); }); }
    if (s.type === 'sort') { const b = ids(list(s, 'bins', at, 2), `${at} bin`); (s.bins || []).forEach(x => card(x, `${at} bin ${x.id}`)); const i = list(s, 'items', at, 2); ids(i, `${at} item`); i.forEach(x => { card(x, `${at} ${x.id}`); if (!b.has(x.bin)) bad(`${at} ${x.id}`, `no bin "${x.bin}"`); }); }
    if (s.type === 'order') { const i = list(s, 'items', at, 3); ids(i, `${at} item`); i.forEach(x => card(x, `${at} ${x.id}`)); }
    if (s.type === 'example') list(s, 'lines', at, 2).forEach((x, i) => { card(x, `${at} line ${i + 1}`); if (has(x, 'say')) say(x.say, `${at} line ${i + 1} say`, s); });
    if (s.type === 'trace') words(s.glyph, `${at} glyph`);
    if (s.type === 'read' && s.passage) { const p = s.passage; if (has(p, 'title')) words(p.title, `${at} title`); list(p, 'lines', `${at} passage`, 1).forEach((x, i) => words(x, `${at} passage line ${i + 1}`)); if (!p.source) bad(at, 'passage needs source: "original", or where it is free to use from'); }
    if (s.type === 'answer') { list(s, 'accept', at, 1); if (!['number', 'text', undefined].includes(s.kind)) bad(at, 'kind must be number or text'); if (s.kind !== 'text' && !s.accept?.every(n => typeof n === 'number')) bad(at, 'a number answer accepts numbers'); (s.replies || []).forEach((r, i) => { if (!has(r, 'when')) bad(at, `reply ${i + 1} needs "when"`); say(r.reply, `${at} reply ${i + 1}`, s); }); if (!s.reply && !s.replies) bad(at, 'needs a reply that helps after a wrong answer'); }
    if (['match', 'sort', 'order'].includes(s.type) && !has(s, 'reply')) bad(at, 'needs a reply that helps after a wrong answer');
    if (s.type === 'explore' && !l.models?.[s.model]) bad(at, `describe the model "${s.model}" under "models"`);
  });
  if (l.replayFrom && !stepIds.has(l.replayFrom)) bad('lesson', `replayFrom points to no step "${l.replayFrom}"`);
  if (!steps.some(s => s.check)) warn('lesson', 'no step checks what the learner can do alone');
  if (l.scene && !canPlay(l)) bad('lesson', `the ${l.scene} scene cannot play every step type used here. Leave scene out`);
  if (!l.scene && !errors.length && cannotPlay(l)) warn('lesson', `the app cannot play it yet: ${cannotPlay(l)}`);
  words(l.grownups?.idea, 'grownups idea'); words(l.grownups?.tryIt, 'grownups tryIt'); (l.grownups?.honest || []).forEach(x => words(x, 'grownups honest'));
  if (!errors.length) { const seen = new Set(); for (const x of inlineLines(l)) { if (seen.has(x.id)) bad(x.id, 'two lines have the same name'); seen.add(x.id); } clipsOf(l, world); }
  return { errors, warnings, wanted };
}

function run(targets) {
  const files = targets.map(t => path.resolve(t)).flatMap(t => fs.statSync(t).isDirectory() ? walk(t) : [t]), wanted = {}, used = new Map(); let e = 0, w = 0, play = 0;
  for (const f of files) {
    let r, l; try { l = JSON.parse(fs.readFileSync(f, 'utf8')); r = check(l, f); } catch (x) { r = { errors: [x.message], warnings: [], wanted: [] }; }
    if (l?.id) { if (used.has(l.id)) r.errors.push(`id "${l.id}" is also used by ${used.get(l.id)}`); used.set(l.id, f); }
    const at = path.relative(process.cwd(), f); r.errors.forEach(m => console.log(`ERROR ${at}: ${m}`)); r.warnings.forEach(m => console.log(`warn  ${at}: ${m}`));
    r.wanted.forEach(x => (wanted[x] ??= new Set()).add(l.id)); e += r.errors.length; w += r.warnings.length; if (!r.errors.length && canPlay(l)) play++;
  }
  if (Object.keys(wanted).length) { console.log('\nWanted:'); for (const [k, v] of Object.entries(wanted)) console.log(`  ${k}  (${[...v].join(', ')})`); }
  console.log(`\n${files.length} lesson(s), ${e} error(s), ${w} warning(s). ${play} can be played in the app today.`);
  return e;
}
module.exports = { run };
if (require.main === module) process.exitCode = run(process.argv.slice(2).length ? process.argv.slice(2) : [path.join(content, 'lessons')]) ? 1 : 0;
