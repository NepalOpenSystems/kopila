// Makes one lesson into a small website that works by itself, to share or to try a change quickly.
// Usage: node tools/export-lesson.js g1-maths-07-doko <empty folder> [--voices voice-trials/<name>]
const fs = require('fs'), path = require('path');
const { content, walk, loadWorld } = require('../core/world.js');
const doko = require('../core/doko.js'), cards = require('../core/cards.js'), { recorded } = require('../core/clips.js'), { canPlay } = require('../core/steps.js');
const { playerPage, stepsPage } = require('./build-player.js'), { readBooks } = require('./clip-books.js');
const [id, out, flag, trial] = process.argv.slice(2);
const file = walk(path.join(content, 'lessons')).find(f => path.basename(f, '.json') === id);
if (!file || !out) { console.error('Usage: node tools/export-lesson.js <lesson id> <folder>'); process.exit(1); }
const lesson = JSON.parse(fs.readFileSync(file, 'utf8')); if (!canPlay(lesson)) { console.error('The app cannot play this lesson yet'); process.exit(1); }
const sets = [...(flag === '--voices' ? [trial] : []), path.join(content, 'voices')].map(dir => ({ dir, books: readBooks(dir) })); fs.mkdirSync(path.join(out, 'voice'), { recursive: true });
const data = (lesson.scene ? doko : cards).boot(lesson, loadWorld(), s => {
  const set = sets.find(x => recorded(s, x.books)); if (!set) return;
  fs.copyFileSync(path.join(set.dir, s.character, s.home, `${s.name}.mp3`), path.join(out, 'voice', `${s.name}.mp3`)); return `voice/${s.name}.mp3`;
});
fs.writeFileSync(path.join(out, 'index.html'), doko.page(lesson.scene ? playerPage() : stepsPage(), data).replace('<title>Lesson</title>', () => `<title>${lesson.title.en} · ${lesson.title.ne}</title>`));
console.log(`${out}/index.html, with ${Object.keys(data.clips).length} recorded clips`);
