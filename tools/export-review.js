// Makes one page with every lesson of a grade that plays, to look through and try: a list, the player, and arrows between steps.
// Usage: node tools/export-review.js <grade> <folder> [doko-url]      The folder gets index.html and lessons.js.
// The doko lesson has its own player, so it is left out unless you give the web address of a page made with export-lesson.js.
const fs = require('fs'), path = require('path');
const { content, walk, loadWorld } = require('../core/world.js'), cards = require('../core/cards.js'), { cannotPlay } = require('../core/steps.js'), { stepsParts } = require('./build-player.js');
const [grade, out, doko = ''] = process.argv.slice(2);
if (doko && !/^https?:\/\/[^\s'"<>\\]+$/.test(doko)) { console.error('The doko address must start with http:// or https://'); process.exit(1); }
if (!grade || !out) { console.error('Usage: node tools/export-review.js <grade> <folder> [doko-url]'); process.exit(1); }
const world = loadWorld(), pics = {}, lessons = [], left = [];
const chapters = {}; for (const f of walk(path.join(content, 'curriculum'))) { const c = JSON.parse(fs.readFileSync(f, 'utf8')); for (const x of c.chapters || []) chapters[x.id] = { title: x.title, subject: c.title, order: c.chapters.indexOf(x) }; }
for (const f of walk(path.join(content, 'lessons', `grade-${grade}`))) {
  const l = JSON.parse(fs.readFileSync(f, 'utf8')), no = l.scene ? 'its own scene' : cannotPlay(l); if (no) { left.push(`${l.id} (${no})`); continue; }
  const { lesson, people, pics: p } = cards.boot(l, world, () => undefined), { ui, digits, ...rest } = lesson;
  Object.assign(pics, p); lessons.push({ subject: l.subject, chapter: chapters[l.chapterId], people, lesson: rest, pics: Object.keys(p), face: Object.keys(l.things || {}).find(id => pics[id]) || Object.keys(p).find(id => !['friend', 'elder'].includes(id)) });
}
const shared = { ui: world.ui.buttons, digits: world.numbers.digits, settings: world.settings, pics, lessons };
const parts = stepsParts(), page = fs.readFileSync(path.join(__dirname, 'review.html'), 'utf8');
fs.mkdirSync(out, { recursive: true });
fs.writeFileSync(path.join(out, 'lessons.js'), `/*\n${fs.readFileSync(path.join(content, 'things/STAND-INS-LICENSE.txt'), 'utf8')}*/\nwindow.LESSONS = ${JSON.stringify(shared)};\n`);
fs.writeFileSync(path.join(out, 'index.html'), page.replace(/%GRADE%/g, grade).replace('%DOKO%', () => doko).replace('%CSS%', () => parts.css).replace('%JS%', () => parts.js));
console.log(`${lessons.length} lessons in ${out}. Left out: ${left.join(', ') || 'none'}`);
