// Rebuilds content/curriculum from the curriculum database. Usage: node tools/import-curriculum.js path/to/curriculum.json
// A title that the source gives in one language only keeps that one, and the app falls back to it.
const fs = require('fs'), path = require('path');
const d = JSON.parse(fs.readFileSync(process.argv[2], 'utf8')), out = path.join(__dirname, '../content/curriculum');
const title = t => Object.fromEntries(['en', 'ne'].filter(k => t[k]).map(k => [k, t[k]]));
fs.rmSync(out, { recursive: true, force: true });
for (const s of d.subjects) {
  const src = d.sources[s.source] || {}, dir = path.join(out, `grade-${s.grade}`);
  fs.mkdirSync(dir, { recursive: true });
  fs.writeFileSync(path.join(dir, `${s.subject}.json`), JSON.stringify({
    grade: s.grade, subject: s.subject, title: title(s.title), status: s.status, source: [src.title, src.edition, src.url].filter(Boolean).join(', '),
    chapters: s.chapters.map(c => ({ id: c.id, title: title(c.title), topics: c.topics.map(t => ({ id: t.id, title: title(t.title) })) })),
  }, null, 1) + '\n');
}
