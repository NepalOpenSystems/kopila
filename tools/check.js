// Checks all content: lessons in the current format, and the earlier samples. Run: node tools/check.js
const fs = require('fs'), path = require('path');
const root = path.join(__dirname, '../content');
const read = f => JSON.parse(fs.readFileSync(path.join(root, f), 'utf8'));
const { ART } = require('../content/art/art.js');
const walk = d => fs.readdirSync(path.join(root, d), { withFileTypes: true }).flatMap(e => e.isDirectory() ? walk(`${d}/${e.name}`) : e.name.endsWith('.json') ? [`${d}/${e.name}`] : []);
const errors = [], bad = (f, m) => errors.push(`${f}: ${m}`);
const both = (f, o, what) => { for (const l of ['ne', 'en']) if (!o?.[l]?.trim()) bad(f, `${what} needs "${l}" text`); };
const whole = (n, lo, hi) => Number.isInteger(n) && n >= lo && n <= hi;
const lessons = walk('samples');
for (const f of lessons) try {
  const l = read(f);
  both(f, l.title, 'title'); both(f, l.goal, 'goal'); both(f, l.end, 'end');
  if (!l.numbers?.length || !l.numbers.every(n => whole(n, 0, 9))) bad(f, 'numbers must list digits from 0 to 9');
  if (!l.rounds?.length) bad(f, 'needs at least one round');
  l.rounds?.forEach((r, i) => {
    const at = `round ${i + 1}`;
    both(f, r.say, `${at} say`);
    if (!Object.hasOwn(ART, r.item)) bad(f, `${at}: no artwork called "${r.item}"`);
    if (!whole(r.n, 1, 9)) bad(f, `${at}: n must be 1 to 9`);
    if (r.type === 'howmany') { if (!r.choices?.includes(r.n)) bad(f, `${at}: choices must include ${r.n}`); }
    else if (r.type === 'give') { if (!whole(r.tray, r.n, 6)) bad(f, `${at}: tray must be from ${r.n} to 6`); }
    else if (r.type !== 'count') bad(f, `${at}: unknown type "${r.type}"`);
  });
} catch (e) { bad(f, e.message); }

const { run } = require('./check-lessons.js');
const found = run([path.join(root, 'lessons')]);
if (errors.length) console.log(errors.join('\n'));
process.exitCode = errors.length + found ? 1 : 0;
