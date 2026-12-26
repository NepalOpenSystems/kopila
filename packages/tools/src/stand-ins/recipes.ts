// How to make a stand-in for each thing that lessons ask for and nobody has drawn yet.
// A recipe is an icon's name, one placed icon ['icon', x, y, size], or a list of parts from back to front: placed icons and
// pieces of SVG, on a 100 by 100 box. A thing without a recipe tries its own id as an icon, and then shows its name.
import {
  box,
  boxShut,
  small,
  basketBack,
  basketFront,
  basketOver,
  pail,
  ball,
  table,
  redCap,
  yellowBook,
  bagBack,
  bagFront,
  field,
  kite,
  line,
  openBasket,
  slipper,
  crayon,
  child,
  fingers,
  face,
  wall,
  shadow,
  sweets,
  note,
  coin,
  span,
  stick,
  spans,
  day,
  weather,
  upright,
  cloudy,
  photo,
  bin,
  type Part,
  type PlacedIcon,
} from './shapes.ts';

export type Recipe = string | PlacedIcon | Part[];

/** Things that stand edge to edge, with no gap. */
export const TIGHT = ['hand-span'];

/** The passengers of a bus look different from each other. */
export const PASSENGERS = [
  'person-medium',
  'woman-medium-dark',
  'man-medium',
  'person-in-manual-wheelchair-medium',
  'old-man-medium',
  'girl-medium-dark',
];

const cob = (x: number, y: number, size: number): PlacedIcon => ['ear-of-corn', x, y, size];

export const RECIPES: Record<string, Recipe> = {
  // people who have a part in the cast but no drawing yet
  friend: 'boy-medium',
  elder: 'old-woman-medium',
  mother: 'woman-medium',
  father: 'man-beard-medium',
  'older-sister': 'girl-medium',
  'younger-sister': 'child-medium',
  'older-brother': 'man-in-motorized-wheelchair-medium',
  'younger-brother': 'baby-medium',
  grandmother: 'old-woman-medium',
  grandfather: 'old-man-medium',
  teacher: 'woman-teacher-medium',
  passenger: 'person-standing-medium',
  apple: 'red-apple',
  orange: 'tangerine',
  pear: 'pear',
  cup: 'hot-beverage',
  cap: 'billed-cap',
  book: 'closed-book',
  cat: 'cat',
  bag: 'handbag',
  'school-bag': 'backpack',
  goat: 'goat',
  bell: 'bell',
  minibus: 'bus',
  ginger: 'ginger-root',
  puppy: 'dog',
  box: 'package',
  'rice-plate': 'curry-rice',
  'cooking-pot': 'cooked-rice',
  gift: 'wrapped-gift',
  moon: 'full-moon',
  eye: 'eyes',
  ear: 'ear-medium',
  nose: 'nose-medium',
  hand: 'hand-with-fingers-splayed-medium',
  foot: 'leg-medium',
  'one-finger': 'index-pointing-up-medium',
  bucket: [
    pail('#4AA3DF', '#2C7FBD'),
    '<path d="M20 38c4-34 56-34 60 0" fill="none" stroke="#7E969A" stroke-width="4"/>',
  ],
  comb: [
    '<g transform="rotate(-24 50 50)"><path d="M10 30h80c4 0 6 3 6 7v8H4v-8c0-4 2-7 6-7z" fill="#D42E6B"/><path d="M8 44v28M20 44v28M32 44v28M44 44v28M56 44v28M68 44v28M80 44v28M92 44v28" stroke="#B0225A" stroke-width="6" stroke-linecap="round"/></g>',
  ],
  toothbrush: 'toothbrush',
  'water-bucket': [
    pail('#9FB4B8', '#7E969A'),
    '<ellipse cx="50" cy="41" rx="33" ry="7" fill="#6DBBE8"/><path d="M66 22h16v16H66z" fill="#E4483C"/>',
  ],
  bridge: [
    '<path d="M0 60h100v40H0z" fill="#6DBBE8"/><path d="M0 46h16v54H0zM84 46h16v54H84z" fill="#4E9A5B"/><path d="M10 22q40 34 80 0M10 48q40 22 80 0" stroke="#7A5228" stroke-width="4" fill="none"/><path d="M10 22v28M24 32v23M38 38v20M50 39v20M62 38v20M76 32v23M90 22v28" stroke="#A9743F" stroke-width="3"/>',
  ],
  house: 'house',
  'goat-shed': ['hut', 0, 0, 100],
  cornfield: [
    ['ear-of-corn', 0, 28, 50],
    ['ear-of-corn', 28, 34, 60],
    ['ear-of-corn', 58, 26, 46],
    ['bird', 4, 2, 34],
    ['bird', 58, 0, 34],
  ],
  'school-yard': [
    '<path d="M0 74h100v26H0z" fill="#72B96C"/>',
    ['school', 0, 12, 62],
    ['deciduous-tree', 58, 20, 44],
    ['child-medium', 66, 56, 30],
    ['soccer-ball', 24, 80, 14],
  ],
  'name-tag': [
    '<path d="M30 34C28 8 72 8 70 34" stroke="#D42E6B" stroke-width="4" fill="none"/><rect x="16" y="34" width="68" height="50" rx="8" fill="#FBE6BC"/><rect x="16" y="34" width="68" height="12" rx="6" fill="#4AA3DF"/>',
    ['slightly-smiling-face', 36, 50, 28],
  ],
  scarecrow: [
    '<path d="M47 30h6v68h-6zM10 46h80v6H10z" fill="#7A5228"/><path d="M22 42h56v14H66v28H34V56H22z" fill="#4AA3DF"/><path d="M50 42h28v14H66v28H50z" fill="#2C7FBD"/><circle cx="50" cy="26" r="15" fill="#F3D9A4"/><path d="M26 18h48l-14-5-3-12H43l-3 12z" fill="#D9A24E"/><path d="M8 42l14 2v10L8 58zM92 42l-14 2v10l14 4z" fill="#FFD452"/>',
  ],
  'water-tap': [
    '<path d="M20 86h64v12H20z" fill="#9AA7A8"/><path d="M26 14h12v74H26z" fill="#7E969A"/><path d="M26 22h42v12H56v10H46V34H26z" fill="#5F7E84"/><path d="M52 8h6v14h-6zM44 6h22v6H44z" fill="#D42E6B"/><path d="M47 44h8v42h-8z" fill="#6DBBE8"/>',
  ],
  'water-pot': [
    '<path d="M38 12h24v16c22 4 32 18 32 34 0 20-18 34-44 34S6 82 6 62c0-16 10-30 32-34z" fill="#C8743C"/><path d="M62 28c22 4 32 18 32 34 0 20-18 34-40 34 24-14 26-48 8-68z" fill="#A3552A"/><path d="M32 8h36v8H32z" fill="#E59A62"/><path d="M22 46c4-8 10-11 18-12" stroke="#F0B98C" stroke-width="5" stroke-linecap="round" fill="none"/>',
  ],
  'water-bottle': [
    '<path d="M40 6h20v12H40z" fill="#3A5A63"/><path d="M36 18h28c8 6 10 12 10 20v50c0 6-4 9-9 9H35c-5 0-9-3-9-9V38c0-8 2-14 10-20z" fill="#B9C7CA"/><path d="M58 18h6c8 6 10 12 10 20v50c0 6-4 9-9 9h-7z" fill="#93A6AA"/><path d="M34 40v40" stroke="#fff" stroke-width="5" stroke-linecap="round"/>',
  ],
  kettle: [
    '<path d="M30 34C32 4 70 4 72 34" stroke="#3A5A63" stroke-width="6" fill="none"/><path d="M76 58l18-20 5 4-14 34z" fill="#93A6AA"/><path d="M50 26c24 0 34 18 34 42 0 16-8 26-34 26S16 84 16 68c0-24 10-42 34-42z" fill="#B9C7CA"/><path d="M58 27c18 3 26 20 26 41 0 16-8 26-34 26 18-8 22-44 8-67z" fill="#93A6AA"/><circle cx="50" cy="24" r="5" fill="#3A5A63"/>',
  ],
  swing: [
    '<path d="M8 96L20 6M32 96L20 6M68 96L80 6M92 96L80 6M16 8h68" stroke="#7A9A4E" stroke-width="6" stroke-linecap="round" fill="none"/><path d="M38 8v62M62 8v62" stroke="#E8D3A4" stroke-width="3"/><path d="M32 68h36v7H32z" fill="#A9743F"/>',
  ],
  pumpkin: [
    '<path d="M46 8h10v18H46z" fill="#4E7A3A"/><ellipse cx="50" cy="60" rx="45" ry="36" fill="#E07A1F"/><ellipse cx="50" cy="60" rx="30" ry="37" fill="#F0923A"/><ellipse cx="50" cy="60" rx="12" ry="37" fill="#F9A951"/>',
  ],
  radish: [
    '<path d="M50 30c16 0 20 10 17 26-3 17-9 30-17 42-8-12-14-25-17-42-3-16 1-26 17-26z" fill="#FBFBF4"/><path d="M50 30c16 0 20 10 17 26-3 17-9 30-17 42 6-20 8-48 0-68z" fill="#DDE5D8"/><path d="M50 32C30 26 24 12 28 2c12 4 20 14 22 30zM50 32c-4-14-2-24 4-32 6 10 4 22-4 32zM50 32c4-16 12-24 24-26 0 12-8 22-24 26z" fill="#4E9A5B"/>',
  ],
  pomegranate: [
    '<path d="M38 4l7 9 5-10 5 10 7-9 1 18H37z" fill="#A81F33"/><circle cx="50" cy="58" r="38" fill="#D8344A"/><path d="M66 24a38 38 0 0 1-30 69c30-6 42-42 30-69z" fill="#A81F33"/><path d="M24 48c3-9 8-13 15-16" stroke="#F58A94" stroke-width="6" stroke-linecap="round" fill="none"/>',
  ],
  guava: [
    '<path d="M50 14c20 0 38 20 38 44S70 96 50 96 12 82 12 58s18-44 38-44z" fill="#A9CF5A"/><path d="M62 16c16 6 26 22 26 42 0 24-18 38-38 38 26-12 28-54 12-80z" fill="#86B23E"/><path d="M50 16C54 4 70 0 84 6 78 18 64 22 50 16z" fill="#3F8A50"/><path d="M46 92h8l-4-5z" fill="#5E7F2C"/>',
  ],
  sugarcane: [
    '<g stroke-linecap="round" fill="none"><path d="M24 96L36 16" stroke="#8A9E3A" stroke-width="13"/><path d="M50 96V12" stroke="#A8BC4C" stroke-width="13"/><path d="M76 96L64 16" stroke="#8A9E3A" stroke-width="13"/><path d="M21 72l13 2M25 48l13 2M44 74h12M44 52h12M44 32h12M66 74l13-2M62 50l13-2" stroke="#5E7026" stroke-width="4"/><path d="M50 14C40 4 30 4 22 8M50 14c8-12 18-12 28-8" stroke="#4E9A5B" stroke-width="6"/></g>',
  ],
  'uphill-road': [
    '<path d="M0 100V70Q40 60 62 20q12-14 38-8v88z" fill="#72B96C"/><path d="M20 100Q60 70 66 22l8-4Q84 74 74 100z" fill="#8A8F92"/><path d="M48 94q18-28 22-62" stroke="#fff" stroke-width="3" stroke-dasharray="8 7" fill="none"/>',
  ],
  'shopping-bag': [
    '<path d="M8 50c10-14 52-20 78-14 8 14 8 38 0 52-26 6-68 0-78-14z" fill="#D9A566"/><ellipse cx="84" cy="62" rx="11" ry="26" fill="#7E4A22"/><path d="M80 38C98 10 100 10 92 40M80 86c18 24 20 20 12-4" stroke="#B98146" stroke-width="5" fill="none"/>',
  ],
  'grass-bundle': [
    '<path d="M50 60L14 8M50 60L30 2M50 60L46 0M50 60L62 2M50 60L78 6M50 60L90 16M50 60L24 98M50 60L42 99M50 60L60 99M50 60L78 98" stroke="#5BA768" stroke-width="8" stroke-linecap="round"/><path d="M36 54h28v11H36z" fill="#D9A24E"/>',
  ],
  bowl: [
    '<path d="M6 44h88c0 28-16 46-32 48H38C22 90 6 72 6 44z" fill="#B9C7CA"/><path d="M66 44h28c0 28-16 46-32 48H50c12-10 18-28 16-48z" fill="#93A6AA"/><path d="M4 38h92v9H4z" fill="#DCE5E6"/>',
  ],
  'water-glass': [
    '<path d="M22 8h56l-7 88H29z" fill="#C5D2D4"/><path d="M26 30h48l-5 62H31z" fill="#6DBBE8"/><path d="M34 36l3 48" stroke="#fff" stroke-width="5" stroke-linecap="round" opacity=".7"/>',
  ],
  basket: [
    basketFront,
    '<path d="M4 62C14 34 86 34 96 62c-20 8-72 8-92 0z" fill="#D42E6B"/><path d="M20 52c18-9 42-9 60 0" stroke="#F58AB0" stroke-width="4" fill="none"/>',
  ],
  ball: [ball(50, 54, 42)],
  phone: [
    '<rect x="27" y="4" width="46" height="92" rx="9" fill="#33474D"/><rect x="31" y="8" width="38" height="84" rx="6" fill="#4F6A72"/><rect x="35" y="12" width="17" height="24" rx="6" fill="#26363B"/><circle cx="43.500" cy="19" r="4.500" fill="#6DBBE8"/><circle cx="43.500" cy="29" r="4.500" fill="#6DBBE8"/>',
  ],
  'class-photo': [
    `<rect x="3" y="10" width="94" height="80" rx="4" fill="#A9743F"/><rect x="9" y="16" width="82" height="68" fill="#BFE0EA"/><path d="M9 62h82v22H9z" fill="#72B96C"/>`,
    ['girl-medium', 14, 20, 22],
    ['boy-medium', 32, 18, 22],
    ['child-medium', 50, 20, 22],
    ['girl-medium-dark', 68, 18, 22],
    ['person-in-manual-wheelchair-medium', 12, 46, 32],
    ['dog', 40, 50, 28],
    ['boy-medium-dark', 60, 46, 20],
    ['child-medium', 74, 48, 18],
  ],
  leaf: [
    '<path d="M12 90C4 40 40 6 92 8c2 52-30 88-80 82z" fill="#4E9A5B"/><path d="M12 90C30 60 56 34 92 8c2 52-30 88-80 82z" fill="#3F8A50"/><path d="M6 96L84 16M36 66V38M36 66h28M54 47V24M54 47h26" stroke="#BFE0A8" stroke-width="3" stroke-linecap="round" fill="none"/>',
  ],
  'rainbow-drawing': [
    '<path d="M6 8h88v84H6z" fill="#fff" stroke="#B4C6CC" stroke-width="2.500"/><g fill="none" stroke-width="6"><path d="M16 60a34 34 0 0 1 68 0" stroke="#E4483C"/><path d="M22 60a28 28 0 0 1 56 0" stroke="#FFC933"/><path d="M28 60a22 22 0 0 1 44 0" stroke="#4E9A5B"/><path d="M34 60a16 16 0 0 1 32 0" stroke="#3E8FD0"/></g>',
    ['rose', 14, 64, 24],
    ['banana', 40, 64, 22],
    ['leaf-fluttering-in-wind', 64, 64, 22],
  ],
  'cap-on-table': [table, redCap(26, 8)],
  'cap-under-table': [table, redCap(26, 62)],
  'cap-in-bag': [bagBack, redCap(26, 14), bagFront],
  'book-on-table': [table, yellowBook(30, 24)],
  'book-under-table': [table, yellowBook(30, 80)],
  'book-in-bag': [
    bagBack,
    '<path d="M32 12h34v50H32z" fill="#FFC933"/><path d="M32 12h7v50h-7z" fill="#E0A416"/>',
    bagFront,
  ],
  'frog-under-cap': [['frog', 24, 44, 52], small(redCap(0, 0), 8, 6, 1.75)],
  'kite-loose': [
    field,
    '<path d="M66 44C76 74 30 60 18 88" stroke="#33474D" stroke-width="3" fill="none"/>',
    kite(66, 30, 20),
  ],
  'kite-tight': [field, '<path d="M76 22L18 88" stroke="#33474D" stroke-width="3"/>', kite(78, 18, 0)],
  'straight-line': [line('M8 50H92')],
  'slanted-line': [line('M24 88L76 12')],
  'curved-line': [line('M8 72Q50 6 92 72')],
  'wavy-line': [line('M6 50q7.300-26 14.600 0t14.600 0 14.600 0 14.600 0 14.600 0 14.600 0')],
  river: [
    '<rect x="2" y="2" width="96" height="96" rx="12" fill="#72B96C"/><path d="M30 2C10 34 86 40 66 66 58 78 62 88 66 98" stroke="#4AA3DF" stroke-width="18" fill="none"/><path d="M30 6C14 34 82 42 64 66" stroke="#A7DBF5" stroke-width="3" fill="none"/>',
  ],
  'bamboo-pole': [
    '<ellipse cx="50" cy="94" rx="24" ry="5" fill="#7A5228"/><path d="M44 2h12v92H44z" fill="#A8BC4C"/><path d="M52 2h4v92h-4z" fill="#8A9E3A"/><path d="M42 24h16M42 48h16M42 72h16" stroke="#5E7026" stroke-width="3"/>',
  ],
  circle: ['<circle cx="50" cy="50" r="42" fill="#4AA3DF"/>'],
  square: ['<path d="M12 12h76v76H12z" fill="#FFC933"/>'],
  rectangle: ['<path d="M4 27h92v46H4z" fill="#4E9A5B"/>'],
  triangle: ['<path d="M50 10L96 90H4z" fill="#E4483C"/>'],
  'upside-down-triangle': ['<path d="M50 90L4 10h92z" fill="#E4483C"/>'],
  'thin-triangle': ['<path d="M6 82L90 12 34 92z" fill="#E4483C"/>'],
  'tilted-square': ['<path d="M50 3l47 47-47 47L3 50z" fill="#FFC933"/>'],
  quilt: [
    '<path d="M2 2h96v96H2z" fill="#F0923A"/><path d="M34 2h32v32H34zM2 34h32v32H2zM66 34h32v32H66zM34 66h32v32H34z" fill="#4AA3DF"/><path d="M34 34h32v32H34z" fill="#F58AB0"/><path d="M18 8l12 22H6zM70 28L94 8l-16 24zM50 71l11 11-11 11-11-11z" fill="#26363B"/>',
  ],
  samosa: [
    '<path d="M50 12L94 84Q50 96 6 84z" fill="#D9912E" stroke="#D9912E" stroke-width="6" stroke-linejoin="round"/><path d="M50 20L22 76M50 20l10 58" stroke="#F0B65C" stroke-width="4" stroke-linecap="round"/><path d="M8 84q42 12 84 0" stroke="#B87418" stroke-width="4" fill="none"/>',
  ],
  bangle: [
    '<circle cx="50" cy="50" r="38" fill="none" stroke="#D42E6B" stroke-width="11"/><path d="M20 36a34 34 0 0 1 20-17" stroke="#F58AB0" stroke-width="4" fill="none" stroke-linecap="round"/>',
  ],
  'fruit-shop': [
    '<path d="M12 26h5v70h-5zM83 26h5v70h-5z" fill="#7A5228"/><path d="M4 28L14 6h72l10 22z" fill="#E4483C"/><path d="M27 28l5-22h12l-2 22zM58 28L56 6h12l5 22z" fill="#fff"/><path d="M8 64h84v32H8z" fill="#A9743F"/>',
    ['red-apple', 11, 42, 19],
    ['banana', 31, 42, 19],
    ['tangerine', 51, 42, 19],
    ['mango', 71, 42, 19],
    '<path d="M12 70h15v12H12zM32 70h15v12H32zM53 70h15v12H53zM73 70h15v12H73z" fill="#33474D"/>',
  ],
  'empty-basket': [openBasket],
  'one-mango-in-basket': [openBasket, ['mango', 36, 22, 30]],
  'three-mangoes-in-basket': [openBasket, ['mango', 14, 24, 28], ['mango', 58, 24, 28], ['mango', 36, 26, 28]],
  'empty-plate': [
    '<ellipse cx="50" cy="54" rx="47" ry="30" fill="#93A6AA"/><ellipse cx="50" cy="50" rx="47" ry="30" fill="#DCE5E6"/><ellipse cx="50" cy="51" rx="35" ry="21" fill="#B9C7CA"/><ellipse cx="50" cy="53" rx="33" ry="19" fill="#CAD6D8"/>',
  ],
  sapling: [
    '<path d="M28 74h44c4 12-4 24-22 24S24 86 28 74z" fill="#7A5228"/><path d="M50 76V18" stroke="#8A6236" stroke-width="5"/><path d="M50 58C34 58 24 50 20 38c16 0 28 6 30 20zM50 46c16 0 26-8 30-20-16 0-28 6-30 20zM50 34C40 32 32 26 32 14c12 2 18 8 18 20zM50 24C48 14 54 6 64 2c4 12-2 20-14 22z" fill="#5BA768"/>',
  ],
  'bare-yard': [
    '<path d="M0 0h100v64H0z" fill="#BFE0EA"/><path d="M0 60L22 36l20 20 24-26 34 32v8H0z" fill="#8FB39A"/><path d="M0 62h100v38H0z" fill="#D9BC86"/>',
    ['school', 4, 36, 40],
    ['sun', 6, 2, 24],
    ['cloud', 60, 2, 34],
  ],
  dancer: 'person-raising-hand-medium',
  'dancing-pair': [
    ['person-raising-hand-medium', 0, 12, 60],
    ['person-raising-hand-medium-dark', 40, 12, 60],
  ],
  slipper: [slipper(50, 50, 1)],
  slippers: [slipper(28, 50, 0.9), slipper(72, 50, 0.9)],
  chilli: [
    '<path d="M70 24c12 26-14 62-58 68 28-14 38-34 36-62z" fill="#4E9A5B"/><path d="M58 30c2 26-8 44-30 56" stroke="#9BD18C" stroke-width="4" fill="none" stroke-linecap="round"/><path d="M46 30c4-10 20-14 26-4zM58 22C58 12 64 6 74 4" fill="#3F7A40" stroke="#3F7A40" stroke-width="5" stroke-linecap="round"/>',
  ],
  'finish-flag': [
    '<path d="M22 4h7v92h-7z" fill="#A8BC4C"/><path d="M29 8c18-8 30 12 58 2v40c-28 10-40-10-58-2z" fill="#E4483C"/><ellipse cx="26" cy="95" rx="20" ry="4" fill="#7A5228"/>',
  ],
  'corn-bunch': [
    ...[2, 21, 40, 59, 78].map(x => cob(x - 4, 16, 28)),
    ...[2, 21, 40, 59, 78].map(x => cob(x - 4, 54, 28)),
    '<path d="M50 2v14M8 14h84" stroke="#A9743F" stroke-width="5" stroke-linecap="round"/>',
  ],
  'corn-heap': [
    ...[
      [36, 6],
      [18, 24],
      [38, 24],
      [56, 24],
      [4, 44],
      [24, 44],
      [44, 44],
      [62, 44],
      [-6, 62],
      [12, 64],
      [32, 64],
      [52, 64],
      [72, 62],
    ].map(([x, y]) => cob(x, y, 34)),
  ],
  'book-stack': [...Array(10).keys()]
    .map(
      i =>
        `<rect x="${14 + ((i * 7) % 5)}" y="${5 + i * 9}" width="70" height="8" rx="2" fill="${['#D42E6B', '#4AA3DF', '#FFC933', '#4E9A5B', '#F0923A'][i % 5]}"/>`,
    )
    .concat('<path d="M50 3v93" stroke="#fff" stroke-width="3"/>'),
  'empty-library': [
    '<path d="M2 6h96v88H2z" fill="#F3E3C3"/><path d="M2 76h96v18H2z" fill="#C48B4C"/><path d="M8 14h48v62H8z" fill="#8A5A2C"/><path d="M12 18h40v14H12zM12 36h40v14H12zM12 54h40v16H12z" fill="#D9B98A"/><path d="M66 20h24v28H66z" fill="#A7DBF5" stroke="#8A5A2C" stroke-width="3"/><path d="M78 20v28" stroke="#8A5A2C" stroke-width="3"/><path d="M30 82h52l8 9H24z" fill="#D42E6B"/>',
  ],
  'rainy-school': [
    '<path d="M2 4h96v92H2z" fill="#9DB4BC"/><path d="M2 72h96v24H2z" fill="#72B96C"/>',
    ['school', 20, 24, 58],
    '<path d="M14 10l-5 14M32 8l-5 14M52 10l-5 14M72 8l-5 14M92 12l-5 14M16 42l-5 14M88 46l-5 14M22 72l-5 14M50 76l-5 14M78 74l-5 14" stroke="#4AA3DF" stroke-width="4" stroke-linecap="round"/>',
  ],
  well: [
    '<path d="M14 10h6v50h-6zM80 10h6v50h-6zM10 8h80v7H10z" fill="#8A5A2C"/><ellipse cx="50" cy="58" rx="42" ry="12" fill="#26363B"/><path d="M8 58c0 16 84 16 84 0v28c0 14-84 14-84 0z" fill="#9AA7A8"/><path d="M8 74c0 14 84 14 84 0M26 68v28M50 70v28M74 68v28" stroke="#6F7F82" stroke-width="3" fill="none"/><path d="M50 14v20" stroke="#E8D3A4" stroke-width="3"/><path d="M40 34h20l-3 17H43z" fill="#4AA3DF"/>',
  ],
  walnut: [
    '<ellipse cx="38" cy="44" rx="32" ry="36" fill="#A9743F"/><path d="M38 8c-5 24 5 48 0 72M22 20c6 8-6 16 2 26s-4 14 2 22M54 20c-6 8 6 16-2 26s4 14-2 22" stroke="#7A5228" stroke-width="3.500" fill="none"/><ellipse cx="74" cy="72" rx="24" ry="25" fill="#7A5228"/><ellipse cx="74" cy="72" rx="19" ry="20" fill="#EFD3A0"/><path d="M74 54v36M64 60c6 6-4 8 2 13s-4 8 2 13M84 60c-6 6 4 8-2 13s4 8-2 13" stroke="#B98146" stroke-width="3" fill="none"/>',
  ],
  prize: 'trophy',
  lips: 'mouth',
  bedding: [
    '<path d="M4 66h92v22H4z" fill="#D9A566"/><path d="M4 52h92v24H4z" fill="#fff"/><path d="M36 48h60v28H36z" fill="#4AA3DF"/><path d="M36 48h12v28H36zM60 48h12v28H60zM84 48h12v28H84z" fill="#D42E6B"/><rect x="6" y="38" width="30" height="17" rx="8" fill="#F3E3C3"/>',
  ],
  iron: [
    '<path d="M6 78C10 48 34 36 62 36h24l10 42z" fill="#4AA3DF"/><path d="M4 78h94v10H4z" fill="#93A6AA"/><path d="M40 40c0-22 10-26 40-24l8 22" stroke="#33474D" stroke-width="9" fill="none" stroke-linecap="round"/><circle cx="56" cy="58" r="8" fill="#fff"/>',
  ],
  crow: 'blackbird',
  paper: [
    '<path d="M16 4h68v70L62 96H16z" fill="#fff" stroke="#B4C6CC" stroke-width="2.500"/><path d="M84 74H66c-3 0-4 1-4 4v18z" fill="#C9D6D8"/>',
  ],
  cauliflower: [
    '<path d="M50 96C20 98 4 72 4 40c16 2 26 14 30 26h32c4-12 14-24 30-26 0 32-16 58-46 56z" fill="#5BA768"/><g fill="#FBF6E4"><circle cx="50" cy="26" r="18"/><circle cx="30" cy="38" r="17"/><circle cx="70" cy="38" r="17"/><circle cx="40" cy="54" r="17"/><circle cx="60" cy="54" r="17"/></g><path d="M40 28q8-6 14 0M22 42q8-6 14 0M62 42q8-6 14 0M42 54q8-6 14 0" stroke="#DCCFA4" stroke-width="3" fill="none"/><path d="M4 40c16 8 28 26 46 56-28 0-46-24-46-56zM96 40C80 48 68 66 50 96c28 0 46-24 46-56z" fill="#4E9A5B"/>',
  ],
  tortoise: 'turtle',
  'clay-lump': [
    '<path d="M6 80h88v12H6z" fill="#D9A566"/><path d="M14 80c-4-20 6-26 14-40 8-16 34-16 44-2 6 10 20 20 14 42z" fill="#8F5A3A"/><path d="M30 46c6-10 14-12 22-12" stroke="#C08A66" stroke-width="5" fill="none" stroke-linecap="round"/>',
  ],
  flowerpot: [
    '<path d="M18 34h64l-9 60H27z" fill="#C8743C"/><path d="M60 34h22l-9 60H58z" fill="#A9582A"/><path d="M12 18h76v18H12z" fill="#E08A50"/>',
  ],
  cot: [
    '<path d="M4 22h8v72H4zM88 34h8v60h-8z" fill="#7A5228"/><path d="M8 28h10v30H8z" fill="#A9743F"/><path d="M4 58h92v12H4z" fill="#A9743F"/><path d="M12 54h76v5H12z" fill="#EFC48C"/>',
  ],
  rhino: 'rhinoceros',
  roof: [
    '<path d="M18 62h64v34H18z" fill="#F3E3C3"/><path d="M22 14h56l22 52H0z" fill="#D0563C"/><path d="M34 14L20 66M50 14v52M66 14l14 52" stroke="#A83F29" stroke-width="4"/>',
  ],
  'red-crayon': crayon('#E4483C', '#B8322A'),
  'yellow-crayon': crayon('#FFC933', '#DB9F0C'),
  'green-crayon': crayon('#3FA352', '#2C7C3C'),
  'blue-crayon': crayon('#2F7FD0', '#1F5FA3'),
  'standing-child': [child({ legs: 'M42 62v30M58 62v30', arms: 'M34 42v24M66 42v24' })],
  'sitting-child': [
    child({ y: 20, legs: 'M42 62C10 62 14 74 58 74M58 62c32 0 28 12-16 12', arms: 'M34 42L24 62M66 42l10 20' }),
  ],
  'walking-child': [child({ legs: 'M42 62L26 92M58 62l12 14 2 16', arms: 'M34 42L20 58M66 42l14 14' })],
  'quiet-child': [child({ isHushing: true, legs: 'M42 62v30M58 62v30', arms: 'M34 42v24M66 42l12 8-24-20' })],
  'birthday-boy': ['boy-medium', 2, 3, 96],
  'birthday-party': [
    ['girl-medium', 2, 6, 34],
    ['boy-medium', 34, 2, 34],
    ['child-medium-dark', 66, 6, 34],
    ['boy-medium-dark', 16, 34, 36],
    ['girl-medium-dark', 50, 34, 36],
    '<path d="M4 38q15 14 30 0M36 34q15 14 30 0M68 38q15 14 28 0M18 68q17 14 34 0M52 68q17 14 34 0" stroke="#F6871F" stroke-width="6" stroke-dasharray="1 6" stroke-linecap="round" fill="none"/><ellipse cx="50" cy="90" rx="30" ry="7" fill="#DCE5E6"/><circle cx="40" cy="87" r="6" fill="none" stroke="#C48B4C" stroke-width="3.500"/><circle cx="58" cy="87" r="6" fill="none" stroke="#C48B4C" stroke-width="3.500"/>',
  ],
  marigold: [
    ...[...Array(14).keys()].map(
      i =>
        `<ellipse cx="50" cy="16" rx="11" ry="15" fill="${i % 2 ? '#F6871F' : '#EE7420'}" transform="rotate(${(i * 360) / 14} 50 50)"/>`,
    ),
    ...[...Array(10).keys()].map(
      i =>
        `<ellipse cx="50" cy="28" rx="9" ry="13" fill="${i % 2 ? '#FFAA33' : '#F99C22'}" transform="rotate(${i * 36} 50 50)"/>`,
    ),
    '<circle cx="50" cy="50" r="14" fill="#FFC24A"/>',
  ],
  'five-fingers': [fingers(52, 5, 1.25)],
  'six-fingers': [fingers(30, 5, 0.8), fingers(74, 1, 0.8)],
  'seven-fingers': [fingers(30, 5, 0.8), fingers(74, 2, 0.8)],
  'cup-phone': [
    '<path d="M20 34Q50 40 80 34" stroke="#33474D" stroke-width="2.500" fill="none"/><path d="M2 24l20-6v36L2 48zM98 24l-20-6v36l20-6z" fill="#fff"/><path d="M2 32l20-4v14L2 41zM98 32l-20-4v14l20-1z" fill="#D42E6B"/>',
  ],
  doctor: 'woman-health-worker-medium',
  driver: [
    '<path d="M4 6h92v88H4z" fill="#4AA3DF"/><path d="M14 14h72v72H14z" fill="#BFE0EA"/>',
    ['woman-medium', 26, 16, 50],
    '<circle cx="50" cy="78" r="22" fill="none" stroke="#33474D" stroke-width="7"/><path d="M28 78h44M50 78v20" stroke="#33474D" stroke-width="6"/>',
  ],
  'happy-face': [
    face(
      '<path d="M26 48q7-10 14 0M60 48q7-10 14 0" stroke="#2B211E" stroke-width="4.500" stroke-linecap="round" fill="none"/>',
      '<path d="M28 62q22 28 44 0z" fill="#7A2F2A"/><path d="M58 74c10 2 14-6 10-12" stroke="#E86A6A" stroke-width="7" stroke-linecap="round" fill="none"/>',
    ),
  ],
  'yuck-face': [
    face(
      '<path d="M25 42l14 7-14 7M75 42l-14 7 14 7" stroke="#2B211E" stroke-width="4.500" stroke-linecap="round" stroke-linejoin="round" fill="none"/><path d="M44 58l6-4 6 4" stroke="#A96B49" stroke-width="3" fill="none"/>',
      '<path d="M30 72q10-8 20 0t20 0" stroke="#7A2F2A" stroke-width="5" stroke-linecap="round" fill="none"/><path d="M48 73h14v9c0 9-14 9-14 0z" fill="#E86A6A"/>',
    ),
  ],
  'tiger-shadow': [wall, shadow('tiger', 12, 14, 76)],
  'bird-shadow': [
    wall,
    '<path d="M8 30C26 28 40 36 48 50 54 34 70 20 94 18 86 40 76 54 62 60l22 12-26 2C40 82 22 70 14 58l-8-2 9-5c8-4 18-2 24 2C34 42 22 34 8 30z" fill="#1B2529"/>',
  ],
  'elephant-shadow': [wall, shadow('elephant', 12, 14, 76)],
  'monkey-shadow': [wall, shadow('monkey', 12, 14, 76)],
  'vegetable-bed': [
    '<path d="M2 2h96v44H2z" fill="#BFE0EA"/><path d="M2 40h96v58H2z" fill="#72B96C"/><path d="M4 56l14-10h66l14 10-6 36H8z" fill="#7A5228"/><path d="M12 60h76M10 70h80M9 80h82" stroke="#5A3A22" stroke-width="4"/>',
    ['house', 58, 6, 40],
    ['seedling', 6, 26, 20],
    ['seedling', 22, 26, 20],
  ],
  'pencil-bundle': [
    ...[...Array(10).keys()].map(
      i =>
        `<path d="M${5 + i * 9} 24h8v68h-8z" fill="${i % 2 ? '#F6B91E' : '#FFC933'}"/><path d="M${5 + i * 9} 24l4-15 4 15z" fill="#EFD3A0"/><path d="M${7.7 + i * 9} 14l1.300-5 1.300 5z" fill="#33474D"/>`,
    ),
    '<path d="M2 54h96v11H2z" fill="#D42E6B"/>',
  ],
  laddu: [
    '<circle cx="50" cy="52" r="40" fill="#F6A623"/><path d="M50 12a40 40 0 0 1 0 80c22-18 22-62 0-80z" fill="#E08A17"/><g fill="#FFD98A"><circle cx="34" cy="36" r="6"/><circle cx="52" cy="30" r="4"/><circle cx="28" cy="54" r="4"/><circle cx="46" cy="50" r="5"/><circle cx="38" cy="70" r="5"/><circle cx="58" cy="68" r="4"/></g>',
  ],
  'sweet-box-7': sweets(7),
  'sweet-box-8': sweets(8),
  'sweet-box-9': sweets(9),
  'sweet-box-10': sweets(10),
  'pickle-jar': [
    '<path d="M24 6h52v14H24z" fill="#4E9A5B"/><path d="M20 24c0-4 60-4 60 0 8 6 10 12 10 20v42c0 6-4 10-10 10H20c-6 0-10-4-10-10V44c0-8 2-14 10-20z" fill="#E0622A"/><path d="M20 24c0-4 60-4 60 0 4 3 6 6 8 9H12c2-3 4-6 8-9z" fill="#DCE5E6"/><path d="M22 46h56v34H22z" fill="#fff"/>',
  ],
  morning: [day('#FCD9B6', '<circle cx="24" cy="46" r="17" fill="#FFC933"/>'), ['rooster', 58, 52, 36]],
  afternoon: [
    day(
      '#7CC8EE',
      '<circle cx="50" cy="20" r="13" fill="#FFE45C"/>',
      '<path d="M14 74q36 6 72 0" stroke="#7A5228" stroke-width="2" fill="none"/><path d="M26 76h16v14H26z" fill="#fff"/><path d="M56 76h18v12H56z" fill="#D42E6B"/>',
    ),
  ],
  evening: [
    day('#F08A4B', '<circle cx="80" cy="48" r="17" fill="#FFD25C"/>', '', '#5F8A4E'),
    ['goat', 12, 60, 30],
    ['goat', 40, 64, 30],
  ],
  night: [
    day(
      '#1D3057',
      '<path d="M30 10a16 16 0 1 0 12 26A19 19 0 0 1 30 10z" fill="#FFF3CC"/><g fill="#fff"><circle cx="60" cy="14" r="2"/><circle cx="78" cy="24" r="2.500"/><circle cx="90" cy="12" r="2"/><circle cx="52" cy="28" r="1.700"/></g>',
      '',
      '#2F5A4A',
    ),
    '<path d="M34 86c0-14 34-16 36 0z" fill="#C48B4C"/><circle cx="68" cy="80" r="8" fill="#C48B4C"/><path d="M62 74l-2 9 6-4z" fill="#8A5A2C"/>',
  ],
  'one-rupee-coin': [coin(32)],
  'two-rupee-coin': [coin(42)],
  'five-rupee-note': note('#B79ACB', '#7B5A95', 'ox'),
  'ten-rupee-note': note('#D9A9A0', '#97594F', 'deer'),
  'twenty-rupee-note': note('#F2A95E', '#B5651D', 'deer'),
  'fifty-rupee-note': note('#8FB8E8', '#3C6CA8', 'leopard'),
  'hundred-rupee-note': note('#94CB98', '#3F7F4A', 'rhinoceros'),
  'hand-span': [span(50, 52, 1.05)],
  'walking-stick': [
    '<path d="M12 92L82 22c14-14-8-34-20-18-4 5-2 10 2 13" stroke="#7A5228" stroke-width="10" fill="none" stroke-linecap="round"/><path d="M44 52l5 4-2 5" stroke="#2B211E" stroke-width="2.500" fill="none"/>',
  ],
  'red-stick': [stick('#E4483C')],
  'blue-stick': [stick('#2F7FD0')],
  'yellow-stick': [stick('#FFC933')],
  'spans-touching': spans([17, 45, 73]),
  'spans-with-gaps': spans([17, 50, 83]),
  'spans-overlapping': spans([17, 32, 47]),
  tabla: [
    '<path d="M4 40h40v40c0 18-40 18-40 0z" fill="#A9743F"/><path d="M50 34h48c4 20 0 60-24 60S46 54 50 34z" fill="#93A6AA"/><ellipse cx="24" cy="40" rx="20" ry="9" fill="#FBF1DC"/><ellipse cx="24" cy="40" rx="8" ry="3.600" fill="#26363B"/><ellipse cx="74" cy="34" rx="24" ry="11" fill="#FBF1DC"/><ellipse cx="70" cy="34" rx="10" ry="4.500" fill="#26363B"/><path d="M6 46l6 38 8-34 8 34 8-34 6 32M52 42l10 46 12-42 12 42 10-46" stroke="#FBF1DC" stroke-width="2" fill="none"/>',
  ],
  'dhaka-topi': [
    '<path d="M10 78L18 34 70 16l20 62z" fill="#D42E6B"/><path d="M18 34L70 16l-8 22z" fill="#F0663A"/><path d="M8 72h84v14c-28 6-56 6-84 0z" fill="#26363B"/><path d="M22 60l7-9 7 9-7 9zM40 60l7-9 7 9-7 9zM58 60l7-9 7 9-7 9zM32 44l6-7 6 7-6 7zM52 42l6-7 6 7-6 7z" fill="#FFD452"/>',
  ],
  table: ['<path d="M14 36h8v58h-8zM78 36h8v58h-8z" fill="#8A5A2C"/><path d="M3 26h94v13H3z" fill="#C48B4C"/>'],
  torch: 'flashlight',
  padlock: 'locked',
  honey: 'honey-pot',
  tree: 'deciduous-tree',
  clothes: [
    '<path d="M0 14q50 10 100 0" stroke="#7A5228" stroke-width="3" fill="none"/><path d="M10 18l12 4h10l12-4 8 18-9 5v38H11V41l-9-5z" fill="#4AA3DF" transform="translate(-1 0)"/><path d="M60 20h32l5 68H82l-5-44-6 44H56z" fill="#8A5A2C"/>',
  ],
  roti: [
    '<circle cx="50" cy="52" r="45" fill="#DCE5E6"/><circle cx="50" cy="52" r="36" fill="#EBC98C"/><g fill="#B87F3D"><ellipse cx="38" cy="38" rx="6" ry="4"/><ellipse cx="60" cy="42" rx="7" ry="5"/><ellipse cx="46" cy="60" rx="7" ry="5"/><ellipse cx="64" cy="66" rx="5" ry="4"/><ellipse cx="32" cy="56" rx="4" ry="3"/><ellipse cx="52" cy="27" rx="4" ry="3"/></g>',
  ],
  squirrel: 'chipmunk',
  handkerchief: [
    '<path d="M8 16q42 14 84 0l-4 72q-38 8-76 0z" fill="#E4483C"/><path d="M17 26q33 9 66 0l-3 54q-30 6-60 0z" fill="none" stroke="#fff" stroke-width="3"/>',
  ],
  mongoose: [
    '<path d="M70 58c14 4 20 10 28 26-14-6-24-6-34-10z" fill="#7A5228"/><path d="M8 48c8-12 20-12 28-6 14-8 34-4 40 12 3 8 0 14-4 18H34C28 66 28 60 26 56c-6 2-14 0-18-8z" fill="#9A6A3C"/><path d="M34 66h8v20h-8zM46 66h7v20h-7zM62 66h8v20h-8z" fill="#7A5228"/><circle cx="19" cy="47" r="2.200" fill="#2B211E"/><circle cx="8" cy="48" r="3" fill="#2B211E"/><path d="M28 40c2-6 9-5 9 2z" fill="#7A5228"/>',
  ],
  'school-gate': [
    '<path d="M0 0h100v60H0z" fill="#BFE0EA"/><path d="M0 56h100v44H0z" fill="#72B96C"/><path d="M42 60h16l22 40H20z" fill="#E8D3A4"/>',
    ['school', 32, 26, 36],
    '<path d="M12 28h9v70h-9zM79 28h9v70h-9z" fill="#8A5A2C"/><path d="M8 18h84v11H8z" fill="#D0563C"/><path d="M21 48l12 8v34l-12 6zM79 48l-12 8v34l12 6z" fill="#C48B4C"/>',
  ],
  classroom: [
    '<path d="M2 4h96v92H2z" fill="#F3E3C3"/><path d="M2 66h96v30H2z" fill="#C9A675"/><path d="M12 14h52v32H12z" fill="#2F5A4A" stroke="#8A5A2C" stroke-width="3"/><path d="M74 14h18v24H74z" fill="#A7DBF5" stroke="#8A5A2C" stroke-width="3"/><path d="M8 60h36v6H8zM56 60h36v6H56zM4 78h42v7H4zM54 78h42v7H54z" fill="#8A5A2C"/><path d="M12 66v8M40 66v8M60 66v8M88 66v8M8 85v9M42 85v9M58 85v9M92 85v9" stroke="#8A5A2C" stroke-width="4"/>',
  ],
  playground: [
    '<path d="M2 4h96v46H2z" fill="#BFE0EA"/><path d="M2 46h96v50H2z" fill="#72B96C"/><path d="M36 74V28h28v46" stroke="#A8893A" stroke-width="5" fill="none"/><path d="M8 88q42-12 84 0" stroke="#fff" stroke-width="3" fill="none"/>',
  ],
  'book-corner': [
    '<path d="M2 4h96v92H2z" fill="#F3E3C3"/><path d="M2 70h96v26H2z" fill="#C9A675"/><path d="M8 22h84v50H8z" fill="#8A5A2C"/><path d="M12 26h76v18H12zM12 48h76v20H12z" fill="#5A3A22"/><path d="M14 28h6v16h-6zM34 28h7v16h-7zM56 28h6v16h-6zM18 51h6v17h-6zM46 51h7v17h-7zM72 51h6v17h-6z" fill="#D42E6B"/><path d="M21 30h6v14h-6zM42 30h6v14h-6zM70 28h7v16h-7zM26 51h7v17h-7zM60 51h6v17h-6z" fill="#4AA3DF"/><path d="M28 28h5v16h-5zM63 30h6v14h-6zM34 53h6v15h-6zM66 53h5v15h-5z" fill="#FFC933"/><ellipse cx="50" cy="86" rx="38" ry="8" fill="#E8D3A4"/>',
  ],
  stone: [
    '<path d="M6 66C6 40 28 20 52 20s42 20 42 44c0 20-18 26-44 26S6 86 6 66z" fill="#A8795A"/><path d="M52 20c24 0 42 20 42 44 0 20-18 26-44 26 28-8 32-46 2-70z" fill="#8A5E43"/><path d="M20 56c3-10 10-17 20-20" stroke="#CFA488" stroke-width="5" stroke-linecap="round" fill="none"/>',
  ],
  'snail-shell': [
    '<path d="M6 66C6 40 28 20 52 20s42 20 42 44c0 20-18 26-44 26S6 86 6 66z" fill="#A8795A"/><path d="M50 58c0-8 12-8 12 2 0 14-24 14-24-4 0-20 36-22 38 4 0 24-52 24-54-2" stroke="#6F4630" stroke-width="5" stroke-linecap="round" fill="none"/>',
  ],
  'toy-car': 'automobile',
  'bean-plant': [
    '<path d="M14 80h72c4 10-6 18-36 18S10 90 14 80z" fill="#7A5228"/><path d="M50 2v82" stroke="#D9A24E" stroke-width="4"/><path d="M46 84c-10-14 14-20 4-34s12-18 2-34" stroke="#3F8A50" stroke-width="4" fill="none"/><path d="M44 66c-16 2-26-4-32-16 16-4 28 2 32 16zM56 56c14 2 26-4 32-16-16-4-28 2-32 16zM46 38C32 38 24 32 20 20c16-2 24 6 26 18zM56 26c12 0 20-6 24-18-14-2-22 6-24 18z" fill="#5BA768"/>',
  ],
  doll: [
    '<path d="M34 46h32l10 32H24z" fill="#D42E6B"/><path d="M34 50L14 66M66 50l20 16M40 78v16M60 78v16" stroke="#EFD3A0" stroke-width="9" stroke-linecap="round"/><circle cx="50" cy="26" r="20" fill="#EFD3A0"/><path d="M30 24C28-2 72-2 70 24 60 12 40 12 30 24zM28 20l-8 16M72 20l8 16" fill="#7A3E22" stroke="#7A3E22" stroke-width="5" stroke-linecap="round"/><circle cx="43" cy="27" r="3.600" fill="#26363B"/><circle cx="57" cy="27" r="3.600" fill="#26363B"/><path d="M42 36q8 6 16 0" stroke="#A3312E" stroke-width="2.500" fill="none" stroke-dasharray="3 2"/>',
  ],
  'banana-peel': [
    '<path d="M44 40C38 60 20 78 4 80c0 8 6 10 14 8 18-4 30-18 34-34z" fill="#FFC933"/><path d="M56 40c6 20 24 38 40 40 0 8-6 10-14 8-18-4-30-18-34-34z" fill="#F0B21A"/><path d="M42 36h16c4 22 4 42-4 58h-8c-8-16-8-36-4-58z" fill="#FFDB70"/><path d="M44 14h11l3 24H42z" fill="#FFC933"/><path d="M45 8h9v8h-9z" fill="#7A5228"/>',
  ],
  'compost-pit': [
    '<path d="M2 20h96v78H2z" fill="#72B96C"/><path d="M12 34h76l8 54H4z" fill="#A9743F"/><path d="M20 42h60l6 40H14z" fill="#4A2F1C"/>',
    ['fallen-leaf', 22, 40, 26],
    ['leafy-green', 52, 42, 24],
    ['banana', 38, 56, 22],
  ],
  'snack-packet': [
    '<path d="M20 8l6 5 6-5 6 5 6-5 6 5 6-5 6 5 6-5 6 5 6-5-4 34 6 20-4 34-6-5-6 5-6-5-6 5-6-5-6 5-6-5-6 5-6-5-4-32 6-22z" fill="#E4483C"/><path d="M24 34q26 10 52 0l2 26q-28 12-56 0z" fill="#FFC933"/><path d="M34 16l8 14M66 70l-10 16M30 72l8 10" stroke="#fff" stroke-width="3" opacity=".6"/>',
  ],
  footpath: [
    '<path d="M2 2h96v34H2z" fill="#BFE0EA"/><path d="M2 32h96v66H2z" fill="#72B96C"/><path d="M46 32h8c4 22-14 26 26 66H16c26-30 34-44 30-66z" fill="#E0BE8A"/><path d="M8 46h26M66 46h26M6 64h20M76 64h18" stroke="#4E9A5B" stroke-width="4" stroke-linecap="round"/>',
  ],
  dustbin: [bin],
  'plastic-bag': [
    '<path d="M22 34C20 2 40 2 40 32M60 32C60 2 80 2 78 34" stroke="#C9D8DC" stroke-width="7" fill="none"/><path d="M16 32h68l6 62q-40 8-80 0z" fill="#EAF2F4"/><path d="M28 44l-4 40M46 42l4 46M66 44l6 38" stroke="#B4C6CC" stroke-width="3" stroke-linecap="round"/>',
  ],
  'dry-leaf': [
    '<path d="M14 88C4 50 30 14 86 12c8 14-8 22-4 34S60 88 14 88z" fill="#A5642E"/><path d="M8 94L74 24M34 66l-4-26M34 66l26-4M52 47l-2-20M52 47l22-2" stroke="#6E3D18" stroke-width="3" stroke-linecap="round" fill="none"/>',
  ],
  'vegetable-peel': [
    '<g fill="none" stroke-linecap="round"><path d="M10 82c10-24 30-22 40-4s28 10 40 0" stroke="#C89A5B" stroke-width="11"/><path d="M18 62c14-18 28-4 40 0s20-12 28-4" stroke="#FBFBF4" stroke-width="10"/><path d="M30 44c8-12 24-10 38 0" stroke="#D9A566" stroke-width="10"/><path d="M34 88l12-8M66 70l12-10M20 50l10-4" stroke="#4E9A5B" stroke-width="7"/></g>',
  ],
  'round-line': ['<circle cx="50" cy="50" r="38" fill="none" stroke="#D42E6B" stroke-width="11"/>'],
  'bamboo-stick': [
    '<path d="M44 4h12v92H44z" fill="#C9A54A"/><path d="M52 4h4v92h-4z" fill="#A8843A"/><path d="M42 28h16M42 52h16M42 76h16" stroke="#8A6A2A" stroke-width="3"/>',
  ],
  'picture-note': [
    '<path d="M6 6h88v88H6z" fill="#fff" stroke="#B4C6CC" stroke-width="2.500"/><g fill="none" stroke="#33474D" stroke-width="3" stroke-linejoin="round"><path d="M16 56V38l14-12 14 12v18zM26 56V44h8v12"/><circle cx="72" cy="24" r="9"/><path d="M72 8v4M72 36v4M56 24h4M84 24h4M14 70q12-10 24 0t24 0M14 80q12-10 24 0t24 0"/><circle cx="58" cy="50" r="7"/><path d="M80 50v36"/></g>',
  ],
  'photo-album': [
    '<path d="M4 18h44v62H4zM52 18h44v62H52z" fill="#FBF1DC"/><path d="M46 14h8v70h-8z" fill="#8A5A2C"/><g fill="none" stroke="#C9B48C" stroke-width="2.500" stroke-dasharray="4 3"><path d="M12 28h28v20H12zM12 54h28v18H12zM60 28h28v20H60zM60 54h28v18H60z"/></g><path d="M58 76l26-8 6 18-26 8z" fill="#DCE5E6"/>',
  ],
  'dashain-photo': photo([
    '<path d="M8 14h84v72H8z" fill="#F3E3C3"/>',
    ['old-man-medium', 12, 20, 40],
    ['girl-medium', 50, 34, 40],
    '<circle cx="70" cy="45" r="4.500" fill="#D21F2B"/><path d="M88 48l6-14M86 46l2-14" stroke="#D9CF3A" stroke-width="3" stroke-linecap="round"/><path d="M26 66C30 40 56 34 66 44" stroke="#C68863" stroke-width="6" fill="none" stroke-linecap="round"/>',
  ]),
  'eid-photo': photo([
    '<path d="M8 14h84v72H8z" fill="#D5EADF"/>',
    ['woman-with-headscarf-medium', 10, 20, 34],
    ['man-beard-medium', 36, 16, 34],
    ['woman-with-headscarf-medium', 60, 22, 32],
    '<path d="M41 24c0-10 24-10 24 0z" fill="#fff"/><path d="M12 62h76v20H12z" fill="#fff"/><path d="M22 66h16c0 12-16 12-16 0zM44 66h16c0 12-16 12-16 0zM66 66h16c0 12-16 12-16 0z" fill="#4AA3DF"/>',
  ]),
  'chhath-photo': photo([
    '<path d="M8 14h84v40H8z" fill="#F9B36B"/><circle cx="50" cy="48" r="14" fill="#F0592A"/><path d="M8 50h84v36H8z" fill="#5E9FC4"/><path d="M38 60h24M42 68h16M34 76h32" stroke="#F9B36B" stroke-width="3" stroke-linecap="round"/><path d="M16 46h16l4 26H12zM68 46h16l4 26H64z" fill="#D42E6B"/><circle cx="24" cy="38" r="8" fill="#5A3A22"/><circle cx="76" cy="38" r="8" fill="#5A3A22"/><path d="M32 52h16v5H32zM52 52h16v5H52z" fill="#D9A24E"/><circle cx="38" cy="50" r="3.500" fill="#FFC933"/><circle cx="60" cy="50" r="3.500" fill="#FFC933"/>',
  ]),
  'christmas-photo': photo([
    '<path d="M8 14h84v72H8z" fill="#2B4A6B"/>',
    ['star', 37, 12, 26],
    ['woman-medium', 10, 40, 28],
    ['man-medium', 36, 38, 28],
    ['child-medium', 62, 42, 26],
    ['guitar', 40, 60, 28],
  ]),
  'fruit-tray': [
    '<ellipse cx="50" cy="66" rx="48" ry="26" fill="#A9732E"/><ellipse cx="50" cy="62" rx="46" ry="23" fill="#D9A24E"/>',
    ['banana', 10, 26, 40],
    ['coconut', 44, 26, 34],
    '<path d="M20 74L92 34" stroke="#8A9E3A" stroke-width="7" stroke-linecap="round"/><circle cx="66" cy="70" r="8" fill="#B5702E"/><circle cx="52" cy="74" r="8" fill="#C8843C"/>',
  ],
  'tika-and-jamara': [
    '<ellipse cx="50" cy="66" rx="48" ry="26" fill="#C98F1E"/><ellipse cx="50" cy="62" rx="42" ry="20" fill="#F3C64A"/><ellipse cx="32" cy="62" rx="18" ry="10" fill="#D21F2B"/><path d="M26 58h4M34 56h4M30 64h4M38 62h4" stroke="#F58A94" stroke-width="3" stroke-linecap="round"/><path d="M58 70L60 14M62 70l6-60M66 70l12-56M70 70l18-48M64 70l0-50" stroke="#D9CF3A" stroke-width="4" stroke-linecap="round"/><path d="M54 62h20v7H54z" fill="#D42E6B"/>',
  ],
  'paper-star': [
    '<circle cx="50" cy="54" r="46" fill="#FFF3CC" opacity=".55"/><path d="M50 0v14" stroke="#33474D" stroke-width="2.500"/>',
    ['star', 12, 14, 76],
  ],
  sewai: [
    '<path d="M4 48h92c0 28-18 46-34 46H38C22 94 4 76 4 48z" fill="#4AA3DF"/><ellipse cx="50" cy="48" rx="46" ry="17" fill="#fff"/><g fill="none" stroke="#E8CF9A" stroke-width="3" stroke-linecap="round"><path d="M18 46c12-8 20 8 32 0s18 6 30-2M24 54c10-6 18 6 28 0s14 4 22-2M30 40c10-4 16 4 26 0"/></g><g fill="#7A3E22"><circle cx="36" cy="44" r="3"/><circle cx="60" cy="52" r="3"/><circle cx="68" cy="42" r="3"/></g><path d="M46 50l6-3M28 52l5 2" stroke="#C48B4C" stroke-width="4" stroke-linecap="round"/>',
  ],
  letter: [
    '<path d="M20 6h60v50H20z" fill="#FBF1DC"/><path d="M4 32h92v60H4z" fill="#fff"/><path d="M4 32l46 34 46-34v60H4z" fill="#DCE8EA"/><path d="M4 92l36-34h20l36 34z" fill="#fff"/><path d="M76 74h14v13H76z" fill="#D42E6B"/>',
  ],
  'calling-child': [
    child({ legs: 'M42 62v30M58 62v30', arms: 'M34 42L30 32M66 42l4-10' }),
    '<path d="M30 34l10-8M70 34l-10-8" stroke="#C68863" stroke-width="7" stroke-linecap="round"/><ellipse cx="50" cy="27" rx="5" ry="6" fill="#7A2F2A"/><path d="M82 14q8 8 0 18M90 8q12 14 0 30M18 14q-8 8 0 18M10 8q-12 14 0 30" stroke="#fff" stroke-width="4" stroke-linecap="round" fill="none"/>',
  ],
  'sunny-day': [
    weather(
      '#7CC8EE',
      '<circle cx="50" cy="20" r="13" fill="#FFE45C"/><path d="M50 2v3M50 35v4M32 20h-4M72 20h-4M37 7l-3-3M66 4l-3 3M37 33l-3 3M63 33l3 3" stroke="#FFE45C" stroke-width="3.500" stroke-linecap="round"/>',
      upright,
      '<ellipse cx="82" cy="78" rx="14" ry="3" fill="#3F7F45"/>',
    ),
  ],
  'cloudy-day': [weather('#C6D2D6', cloudy(), upright)],
  'rainy-day': [
    weather(
      '#9DB4BC',
      cloudy('#66797F'),
      upright,
      '<path d="M16 32l-3 11M32 34l-3 11M50 32l-3 11M64 60l-3 11M52 52l-3 11M90 34l-3 11M92 58l-3 11M8 58l-3 11M48 72l-3 11" stroke="#2F7FD0" stroke-width="3.500" stroke-linecap="round"/><ellipse cx="30" cy="88" rx="16" ry="4" fill="#6DBBE8"/><ellipse cx="72" cy="88" rx="14" ry="4" fill="#6DBBE8"/>',
    ),
  ],
  'windy-day': [
    weather(
      '#D5E6EA',
      '<path d="M8 14h44q10 0 8-7M14 24h62q10 0 8 8M52 34h10" stroke="#fff" stroke-width="4" stroke-linecap="round" fill="none"/>',
      '<path d="M66 76q0-18 16-28" stroke="#7A5228" stroke-width="6" fill="none"/><path d="M70 50c4-16 22-16 28-10-2 8 0 14-4 20-10 2-20 0-24-10z" fill="#3F8A50"/>',
      '<g fill="#8FBF4E"><path d="M54 48l9-3-5 7zM46 30l9-3-5 7zM60 62l9-3-5 7z"/></g>',
    ),
  ],
  'flying-kite': [
    field,
    '<path d="M70 26C64 56 34 52 18 88" stroke="#33474D" stroke-width="2.500" fill="none"/>',
    kite(72, 22, 15),
  ],
  // the two halves of a container, so that something can sit inside it
  'box~back': [box[0]],
  'box~front': [box[1]],
  'basket~back': [basketBack],
  'basket~front': [basketFront],
  // the same puppy, box, basket, ball and bucket, put together in each way a lesson shows them
  'puppy-in-box': [box[0], ['dog', 22, 14, 58], box[1]],
  'puppy-on-box': [boxShut, ['dog', 25, 4, 52]],
  'puppy-beside-box': [small(box.join(''), 0, 30, 0.64), ['dog', 56, 48, 46]],
  'puppy-in-basket': [basketBack, ['dog', 22, 12, 58], basketFront],
  'puppy-on-basket': [basketOver, ['dog', 25, 10, 52]],
  'puppy-beside-basket': [small(basketBack + basketFront, 0, 35, 0.62), ['dog', 56, 48, 46]],
  'ball-in-bucket': [ball(50, 34, 26), pail('#9FB4B8', '#7E969A')],
  'ball-beside-bucket': [small(pail('#9FB4B8', '#7E969A'), -8, 32, 0.68), ball(80, 80, 17)],
  'ball-in-basket': [basketBack, ball(50, 48, 28), basketFront],
};
