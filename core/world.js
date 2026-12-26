// Reads the shared content (cast, things, words) from disk for the tools. The app reads the same files through Metro.
'use strict';
const fs = require('fs'), path = require('path');
const root = path.join(__dirname, '..'), content = path.join(root, 'content');
const read = f => JSON.parse(fs.readFileSync(path.join(content, f), 'utf8'));
const walk = d => !fs.existsSync(d) ? [] : fs.readdirSync(d, { withFileTypes: true }).flatMap(e => e.isDirectory() ? walk(path.join(d, e.name)) : e.name.endsWith('.json') ? [path.join(d, e.name)] : []).sort();
function loadWorld() {
  const cast = {};
  for (const d of fs.readdirSync(path.join(content, 'cast'), { withFileTypes: true })) if (d.isDirectory()) cast[d.name] = read(`cast/${d.name}/character.json`);
  return { roles: read('cast/cast.json').roles, cast, things: read('things/things.json'), standIns: read('things/stand-ins.json'), lines: read('shared/lines.json'), numbers: read('shared/numbers.json'), ui: read('shared/ui.json'), voice: read('voice.json'), settings: read('settings.json') };
}
module.exports = { root, content, read, walk, loadWorld };
