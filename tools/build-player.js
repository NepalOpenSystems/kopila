// Packs player/, the characters, the things and the theme into one page: src/generated/player.ts.
// npm runs this by itself before starting or building the app. Run it by hand after changing any of them.
const fs = require('fs'), path = require('path');
const { root, content, loadWorld } = require('../core/world.js');
const text = (...f) => fs.readFileSync(path.join(...f), 'utf8');

/** What both players need: the style sheet and the script, as text. `own` lists the files of one player. */
function parts(css, js) {
  const world = loadWorld(), theme = JSON.parse(text(content, 'theme.json')), player = path.join(root, 'player');
  const mod = src => `(function(module){${src}\nreturn module.exports;})({})`;
  const cast = Object.values(world.cast).filter(c => c.art);
  return {
    theme, player,
    css: [text(player, 'fonts.css'), `:root{${Object.entries(theme).map(([k, v]) => `--${k}:${v}`).join(';')}}`, ...css.map(f => text(player, f)),
      ...cast.map(c => path.join(content, 'cast', c.id, 'art.css')).filter(f => fs.existsSync(f)).map(f => text(f))].join('\n'),
    js: [`window.THEME=${JSON.stringify(theme)};`, `window.THINGS=${mod(text(content, 'things/art.js'))};`,
      `window.CAST={${cast.map(c => `${JSON.stringify(c.id)}:${mod(text(content, 'cast', c.id, c.art.file))}`).join(',')}};`,
      ...['scene.js', 'voice.js', ...js].map(f => text(player, f))].join('\n'),
  };
}
function page(html, p) { // functions as replacements, so that "$" in the code is left alone
  return text(p.player, html).replace('%BAR%', () => p.theme.bar).replace('%CSS%', () => p.css).replace('%JS%', () => p.js);
}
/** The page for the doko play, and the page for lessons made of ordinary steps. */
const playerPage = () => page('index.html', parts(['style.css'], ['engine.js']));
const stepsParts = () => parts(['style.css', 'steps.css'], ['steps.js']);
const stepsPage = () => page('steps.html', stepsParts());
/** The guide standing still, for the app's own screens. Only the calm face is kept, because the app has no style sheet. */
function guidePicture() {
  const { roles, cast } = loadWorld(), c = cast[roles.guide], theme = JSON.parse(text(content, 'theme.json'));
  const kit = { C: theme, f: n => Math.round(n * 10) / 10, svg: (w, h, inner) => `<svg viewBox="0 0 ${w} ${h}">${inner}</svg>` };
  const hidden = 'jHappy|m-open|m-oh|m-shy';
  return { size: c.art.size, xml: require(path.join(content, 'cast', c.id, c.art.file))(kit)
    .replace(new RegExp(`<g class="(${hidden})"[^>]*>.*?</g>`, 'g'), '').replace(new RegExp(`<(path|ellipse) class="(${hidden})"[^>]*/>`, 'g'), '').replace(/ class="[^"]*"/g, '') };
}
module.exports = { playerPage, stepsPage, stepsParts };
if (require.main === module) {
  const out = path.join(root, 'src/generated/player.ts');
  fs.mkdirSync(path.dirname(out), { recursive: true });
  fs.writeFileSync(out, `// Made by tools/build-player.js. Do not edit.\nexport const PLAYER_PAGE = ${JSON.stringify(playerPage())};\nexport const STEPS_PAGE = ${JSON.stringify(stepsPage())};\nexport const GUIDE = ${JSON.stringify(guidePicture())};\n`);
  console.log('Packed the lesson player');
}
