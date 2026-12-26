// Makes simple stand-in pictures for things that lessons ask for and nobody has drawn yet: things/stand-ins.json in
// packages/content. Run: npm run stand-ins. A real drawing in things/art.ts always wins over a stand-in with the same id.
// The recipes are in stand-ins/recipes.ts. The icons are Microsoft's Fluent Emoji (MIT licence).
import { writeFileSync } from 'node:fs';
import iconSet from '@iconify-json/fluent-emoji-flat/icons.json' with { type: 'json' };
import { inContent, lessonFiles, loadVoiceSettings, readLesson } from '@kopila/content/files';
import { PASSENGERS, RECIPES, TIGHT, type Recipe } from './stand-ins/recipes.ts';
import type { Part, PlacedIcon } from './stand-ins/shapes.ts';

const ICON_SIZE = 32;
const SHADOW_COLOUR = '#1B2529';
/** People without a drawing, and things that some step types use by themselves. */
const ALWAYS = ['friend', 'elder', 'puppy', 'box', 'box~back', 'box~front', 'basket~back', 'basket~front'];

const icons: Record<string, { body: string }> = iconSet.icons;
let iconsDrawn = 0;

/** An icon's SVG. Ids inside it get a number, because several icons share one page. */
function icon(name: string): string {
  if (!icons[name]) throw new Error(`no icon "${name}"`);
  const prefix = `s${iconsDrawn++}`;
  return icons[name].body
    .replace(/id="([^"]+)"/g, `id="${prefix}$1"`)
    .replace(/url\(#([^)]+)\)/g, `url(#${prefix}$1)`)
    .replace(/href="#([^"]+)"/g, `href="#${prefix}$1"`);
}

function drawPart(part: Part): string {
  if (typeof part === 'string') return part;
  const place = (x: number, y: number, size: number, inner: string) =>
    `<g transform="translate(${x} ${y}) scale(${size / ICON_SIZE})">${inner}</g>`;
  if (Array.isArray(part)) return place(part[1], part[2], part[3], icon(part[0]));
  return place(part.x, part.y, part.k, icon(part.shadow).replace(/fill="(?!none)[^"]+"/g, `fill="${SHADOW_COLOUR}"`));
}

const isPlacedIcon = (recipe: PlacedIcon | Part[]): recipe is PlacedIcon => typeof recipe[1] === 'number';

function draw(recipe: Recipe): string {
  if (typeof recipe === 'string') return drawPart([recipe, 2, 3, 96]);
  return isPlacedIcon(recipe) ? drawPart(recipe) : recipe.map(drawPart).join('');
}

const wanted = new Set(ALWAYS);
for (const file of lessonFiles()) {
  const { grade, things = {} } = readLesson(file);
  if (grade <= loadVoiceSettings().speakUpToGrade) for (const id of Object.keys(things)) wanted.add(id);
}
const pictures: Record<string, string> = {};
const onlyNamed: string[] = [];
for (const id of [...wanted].sort()) {
  const recipe = RECIPES[id] ?? (icons[id] ? id : undefined);
  if (recipe) pictures[id] = draw(recipe);
  else onlyNamed.push(id);
}
if (wanted.has('passenger')) {
  PASSENGERS.forEach((passenger, i) => {
    pictures[`passenger~${i}`] = draw(passenger);
  });
}

// One picture on each line, so that changes are easy to read.
const lines = JSON.stringify(pictures).replace(/","/g, '",\n"');
writeFileSync(inContent('things/stand-ins.json'), `{"tight":${JSON.stringify(TIGHT)},\n"pictures":${lines}}\n`);
const size = (JSON.stringify(pictures).length / 1024).toFixed(0);
console.log(
  `${Object.keys(pictures).length} stand-ins, ${size} KB. Shown as a name only: ${onlyNamed.join(', ') || 'none'}`,
);
