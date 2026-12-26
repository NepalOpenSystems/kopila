import type { DrawingKit } from '@kopila/core';

// Drawings of things to count. One function for each id in things.json; `variation` changes tufts and leaves a little.
// Every drawing fits a 100 by 100 box and stands on its lower edge. Wrap the part that breathes or hops in class "bod".

/** Chicks are all the same size and colour, so each counts the same. They differ only by tuft and tilt. */
const TUFTS = [
  '<path d="M49 15c-3-6-2-10 1-13 2 4 3 8 3 12zM53 15c1-5 5-8 9-8-1 4-4 8-7 9z"/>',
  '<path d="M48 15c-6-2-9-6-9-10 5 1 9 4 11 9zM51 14c-1-6 1-10 5-12 1 5 0 9-2 13z"/>',
  '<path d="M50 15c-1-7 2-12 7-14 1 6-1 11-4 15z"/>',
  '<path d="M47 16c-5-1-9 0-11 2 0-5 5-8 13-5zM51 14c0-5 2-9 6-10 0 5-1 8-4 11zM54 16c3-3 7-4 11-2-3 3-6 5-10 4z"/>',
  '<path d="M49 15c-5-4-6-9-4-13 4 3 6 7 7 12z"/>',
  '<path d="M50 15c2-6 7-9 12-8 0 5-4 9-10 10zM49 15c-3-3-7-4-10-3 2 4 5 6 9 6z"/>',
  '<path d="M48 14c-1-5 0-8 2-11 2 3 2 7 2 11zM53 15c2-3 4-5 7-5 0 3-2 6-5 7zM46 16c-3-2-5-2-8-1 2 3 4 4 7 4z"/>',
  '<path d="M50 14c0-6 4-10 9-10 0 6-3 10-7 12z"/>'
];

function chick({ svg, theme }: DrawingKit, variation: number): string {
  return svg(100, 100,
    '<g class="legs" fill="none" stroke="#D9702B" stroke-width="4.6" stroke-linecap="round" stroke-linejoin="round">' +
      '<g class="legA"><path d="M42 80v11M35 93.5l7-3 7 3"/></g><g class="legB"><path d="M60 80v11M53 93.5l7-3 7 3"/></g></g>' +
    `<g class="bod"><g fill="#F0A61C">${TUFTS[variation % TUFTS.length]}</g>` +
      '<path d="M8 50c7-2 13 2 17 8l-4 12C11 67 5 59 8 50z" fill="#E1951A"/>' +
      `<path d="M53 12c18 0 29 11 30 26 1 8 6 14 6 24 0 14-14 22-35 22-25 0-39-9-39-25 0-10 7-14 11-24 4-12 11-23 27-23z" fill="${theme.chick}"/>` +
      '<path d="M83 38c1 8 6 14 6 24 0 14-14 22-35 22-19 0-32-5-37-14 10 6 20 8 32 7 21-1 33-14 34-39z" fill="#F0A92A"/>' +
      '<path d="M53 12c-16 0-23 11-27 23-2 6-5 10-8 14 9-3 13-8 16-16 3-9 8-16 19-21z" fill="#FFDF80"/>' +
      '<path class="wing" d="M27 53c9-6 21-3 27 6-3 12-13 17-22 12-6-4-8-11-5-18z" fill="#DE9218"/>' +
      '<path class="wing" d="M27 50c9-6 21-3 27 6-3 11-13 16-22 11-6-4-8-11-5-17z" fill="#FFD968"/>' +
      '<g class="face"><path d="M79 39c7-1 13 1 16 5-4 4-10 6-16 4-3-3-3-7 0-9z" fill="#D9652A"/><path d="M79 39c7-1 13 1 16 5-6 1-12 1-18 0 0-2 0-4 2-5z" fill="#F2894A"/>' +
      '<ellipse cx="59" cy="48" rx="6" ry="4" fill="#F2894A" opacity=".55"/>' +
      `<g class="eye" fill="${theme.ink}"><circle cx="67" cy="36" r="4.3"/></g></g></g>`);
}

/** A leaning kidney shape, beaked tip, blushed shoulder, stem and one long leaf */
function mango({ svg }: DrawingKit, variation: number): string {
  const leafTilt = [0, -16, 12, -8, 18][variation % 5];
  const body =
    'M60 21C80 17 95 33 93 55 91 77 73 92 50 93 33 94 17 91 9 82 6 78 9 75 14 74 25 71 28 62 31 50 35 34 44 24 60 21z';
  return svg(100, 100,
    `<g class="bod"><path d="${body}" fill="#F9B62E"/>` +
    '<path d="M60 21C80 17 95 33 93 55c-1 12-7 22-16 29 6-14 6-30-2-43-6-9-14-15-24-17 3-1 6-2 9-3z" fill="#E8693A"/>' +
    '<path d="M93 55C91 77 73 92 50 93 33 94 17 91 9 82c18 4 38 3 53-6 16-9 25-22 29-39 2 5 3 11 2 18z" fill="#D9742A" opacity=".75"/>' +
    '<path d="M41 41c3-6 7-9 12-10 3 0 4 3 2 5-6 5-9 12-11 20-2 5-7 5-8 0 0-5 2-10 5-15z" fill="#FFE08A"/>' +
    `<path d="M57 23c-1-6 0-11 4-16l5 3c-3 4-4 8-3 13z" fill="#7A5228"/><g transform="rotate(${leafTilt} 62 10)"><path d="M62 11C50-2 32-3 17 7c12 12 32 15 45 4z" fill="#3F8A50"/><path d="M62 11C50-2 32-3 17 7c15-1 30 0 45 4z" fill="#72B96C"/></g></g>`);
}

/** A cob leaning a little, with four columns of kernels between two leaves. */
function corn({ svg, round }: DrawingKit, variation: number): string {
  const lean = [4, 2, 5, 3][variation % 4];
  const rowWidths = [19, 24, 27, 28, 27, 25, 21, 14];
  let kernels = '';
  rowWidths.forEach((width, row) => {
    for (let column = 0; column < 4; column++) {
      const x = 50 - width / 1.35 + (column * ((width * 2) / 1.35)) / 3;
      const y = 18 + row * 8.6;
      const colour = column === 3 ? '#F0AE25' : column === 0 ? '#FFE48F' : '#FFD452';
      kernels += `<ellipse cx="${round(x)}" cy="${round(y)}" rx="${round(width / 4.6)}" ry="4" fill="${colour}"/>`;
    }
  });
  return svg(100, 100, `<g class="bod" transform="rotate(${lean} 50 60)">` +
    '<path d="M50 7c14 0 24 16 24 40 0 22-10 38-24 38S26 69 26 47C26 23 36 7 50 7z" fill="#E39B1D"/>' + kernels +
    '<path d="M50 96C30 96 17 78 15 47c10 6 17 13 21 22 3 7 8 11 14 14z" fill="#79BD74"/><path d="M50 96c20 0 33-18 35-49-10 6-17 13-21 22-3 7-8 11-14 14z" fill="#4E9A5B"/>' +
    '<path d="M50 96c-12-4-18-14-17-32 8 5 14 11 17 19 3-8 9-14 17-19 1 18-5 28-17 32z" fill="#64AC66"/></g>');
}

export default function thingDrawings(kit: DrawingKit) {
  return {
    chick: (variation: number) => chick(kit, variation),
    mango: (variation: number) => mango(kit, variation),
    corn: (variation: number) => corn(kit, variation),
  };
}
