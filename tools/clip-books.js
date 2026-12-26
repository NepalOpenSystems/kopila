// Reads and writes content/voices/<character>/<lesson id or "shared">/clips.json, the record of how each clip was made.
const fs = require('fs'), path = require('path');
const { content } = require('../core/world.js');
function readBooks(root = path.join(content, 'voices')) {
  const books = {};
  if (fs.existsSync(root)) for (const c of fs.readdirSync(root)) for (const h of fs.statSync(path.join(root, c)).isDirectory() ? fs.readdirSync(path.join(root, c)) : []) {
    const f = path.join(root, c, h, 'clips.json'); if (fs.existsSync(f)) books[`${c}/${h}`] = JSON.parse(fs.readFileSync(f, 'utf8'));
  }
  return books;
}
function writeBook(key, book, root = path.join(content, 'voices')) {
  fs.mkdirSync(path.join(root, key), { recursive: true });
  fs.writeFileSync(path.join(root, key, 'clips.json'), JSON.stringify(Object.fromEntries(Object.entries(book).sort(([a], [b]) => a < b ? -1 : 1)), null, 1) + '\n');
}
module.exports = { readBooks, writeBook };
