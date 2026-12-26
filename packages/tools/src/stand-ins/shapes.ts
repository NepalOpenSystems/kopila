// Shapes that several stand-ins share, as pieces of SVG on a 100 by 100 box.

/** An icon by name, with its left edge, its top edge and its size. */
export type PlacedIcon = [name: string, x: number, y: number, size: number];
/** An icon as a dark shape. */
export type Shadow = { shadow: string; x: number; y: number; k: number };
export type Part = string | PlacedIcon | Shadow;
type Pose = { y?: number; legs: string; arms: string; isHushing?: boolean };

export const box = [
  '<path d="M12 48h76v46H12z" fill="#A9743F"/>',
  '<path d="M12 70h76v24H12z" fill="#D9A566"/><path d="M12 70h76v5H12z" fill="#EFC48C"/><path d="M12 48l-9 9v18l9-5zM88 48l9 9v18l-9-5z" fill="#C48B4C"/>',
];
export const boxShut =
  '<path d="M14 52h72v42H14z" fill="#D9A566"/><path d="M14 52h72v8H14z" fill="#EFC48C"/><path d="M45 52h10v18H45z" fill="#B98146"/>';
export const small = (s: string, x: number, y: number, k: number) =>
  `<g transform="translate(${x} ${y}) scale(${k})">${s}</g>`;
const weave =
  '<path d="M10 74h80M14 84h72M26 66l5 28M42 66l2 28M58 66l-2 28M74 66l-5 28" stroke="#A9732E" stroke-width="2.500" fill="none"/>';
export const basketBack = '<ellipse cx="50" cy="64" rx="42" ry="9" fill="#7E4A22"/>';
export const basketFront = `<path d="M8 64h84c-1 16-6 26-14 31H22C14 90 9 80 8 64z" fill="#D9A24E"/>${weave}<path d="M6 60h88v8H6z" fill="#EFC985"/>`;
export const basketOver =
  '<g transform="rotate(180 50 78)"><path d="M8 62h84c-1 16-6 26-14 31H22C14 88 9 78 8 62z" fill="#D9A24E"/><path d="M10 72h80M14 82h72" stroke="#A9732E" stroke-width="2.500"/><path d="M6 60h88v7H6z" fill="#EFC985"/></g>';
export const pail = (c: string, d: string) =>
  `<path d="M18 42h64l-8 52H26z" fill="${c}"/><path d="M60 42h22l-8 52H60z" fill="${d}"/><path d="M14 38h72v8H14z" fill="${d}"/>`;
export const ball = (x: number, y: number, r: number) =>
  `<g transform="translate(${x} ${y}) scale(${r / 40})"><circle r="40" fill="#E4483C"/><path d="M-40 0a40 40 0 0 0 80 0c-20 12-60 12-80 0z" fill="#FFC933"/><path d="M-24-24c8-8 18-9 24-8" stroke="#fff" stroke-width="6" stroke-linecap="round" fill="none" opacity=".7"/></g>`;
export const table =
  '<path d="M14 46h7v50h-7zM79 46h7v50h-7z" fill="#8A5A2C"/><path d="M4 38h92v10H4z" fill="#C48B4C"/>';
export const redCap = (x: number, y: number) =>
  `<g transform="translate(${x} ${y})"><path d="M2 28C2-2 40-6 42 28z" fill="#E4483C"/><path d="M20 28h30c2 5-2 7-8 7H20z" fill="#B8322A"/><circle cx="22" cy="5" r="3" fill="#B8322A"/></g>`;
export const yellowBook = (x: number, y: number) =>
  `<g transform="translate(${x} ${y})"><path d="M0 0h42v14H0z" fill="#FFC933"/><path d="M5 4h37v6H5z" fill="#fff"/><path d="M0 0h6v14H0z" fill="#E0A416"/></g>`;
export const bagBack =
  '<path d="M36 34C36 6 64 6 64 34" stroke="#1F5FA3" stroke-width="6" fill="none"/><path d="M18 46c0-16 64-16 64 0v12H18z" fill="#1B4E85"/>';
export const bagFront =
  '<path d="M16 50c20 8 48 8 68 0v38c0 6-4 9-9 9H25c-5 0-9-3-9-9z" fill="#2F7FD0"/><path d="M28 70h44v20H28z" fill="#1F5FA3"/><path d="M28 76h44" stroke="#FFC933" stroke-width="3"/>';
export const field =
  '<rect x="2" y="2" width="96" height="96" rx="12" fill="#BFE0EA"/><path d="M2 80h96v6a12 12 0 0 1-12 12H14A12 12 0 0 1 2 86z" fill="#72B96C"/><path d="M15 76h6v18h-6z" fill="#7A5228"/>';
export const kite = (x: number, y: number, turn: number) =>
  `<g transform="translate(${x} ${y}) rotate(${turn})"><path d="M0-16l14 16L0 20-14 0z" fill="#E4483C"/><path d="M0-16l14 16H0zM0 0v20L-14 0z" fill="#FFC933"/></g>`;
export const line = (d: string) =>
  `<path d="${d}" stroke="#D42E6B" stroke-width="11" stroke-linecap="round" fill="none"/>`;
export const openBasket =
  '<ellipse cx="50" cy="42" rx="46" ry="22" fill="#7E4A22"/><ellipse cx="50" cy="46" rx="38" ry="16" fill="#B07A3C"/><path d="M4 42c0 30 92 30 92 0-1 30-12 52-24 54H28C16 94 5 72 4 42z" fill="#D9A24E"/><path d="M8 62q42 22 84 0M15 80q35 14 70 0M30 63l5 32M50 66v30M70 63l-5 32" stroke="#A9732E" stroke-width="2.500" fill="none"/>';
export const slipper = (x: number, y: number, k: number) =>
  `<g transform="translate(${x} ${y}) scale(${k})"><path d="M0-46c18 0 24 18 20 36-3 14-3 20-2 32 2 32-38 32-36 0 1-12 1-18-2-32-4-18 2-36 20-36z" fill="#4AA3DF"/><path d="M0-28C-6-12-16-6-19 6M0-28C6-12 16-6 19 6" stroke="#1F5FA3" stroke-width="6" stroke-linecap="round" fill="none"/></g>`;
export const crayon = (c: string, d: string): Part[] => [
  `<path d="M8 84q8-14 14-2t14-2 14 0 14-4" stroke="${c}" stroke-width="9" stroke-linecap="round" fill="none"/><g transform="rotate(-40 56 40)"><path d="M26 30h50v20H26z" fill="${c}"/><path d="M34 30h6v20h-6zM64 30h6v20h-6z" fill="${d}"/><path d="M26 31v18L10 43v-6z" fill="${d}"/></g>`,
];
/** One plain figure in four poses, so that only the action differs. */
export const child = ({ y = 0, legs, arms, isHushing = false }: Pose) =>
  `<g transform="translate(0 ${y})"><g fill="none" stroke-linecap="round" stroke-linejoin="round"><path d="${legs}" stroke="#2C5F8A" stroke-width="10"/><path d="M36 38h28l-2 26H38z" fill="#fff" stroke="#fff" stroke-width="6"/><path d="${isHushing ? arms.split('M66')[0] : arms}" stroke="#C68863" stroke-width="7"/></g><circle cx="50" cy="19" r="16" fill="#C68863"/><path d="M34 18C32-2 68-2 66 18c-8-8-24-8-32 0z" fill="#2B211E"/><circle cx="44" cy="20" r="2" fill="#2B211E"/><circle cx="56" cy="20" r="2" fill="#2B211E"/><path d="M45 26q5 4 10 0" stroke="#7A2F2A" stroke-width="2" fill="none" stroke-linecap="round"/>${isHushing ? '<path d="M66 42l12 6-22-10-4-4" stroke="#C68863" stroke-width="7" stroke-linecap="round" stroke-linejoin="round" fill="none"/><path d="M50 36V24" stroke="#A96B49" stroke-width="5" stroke-linecap="round"/>' : ''}</g>`;

export const fingers = (x: number, up: number, k = 1) =>
  `<g transform="translate(${x} 50) scale(${k})" stroke="#C68863" stroke-linecap="round" fill="none"><path d="M-17 4c0-8 34-8 34 0v24c0 12-34 12-34 0z" fill="#C68863" stroke-width="4"/>${[
    [-14, -26],
    [-5, -34],
    [5, -33],
    [14, -25],
  ]
    .map(([a, b], i) =>
      i < Math.min(up, 4)
        ? `<path d="M${a} 2L${a * 1.15} ${b}" stroke-width="8.500"/>`
        : `<path d="M${a} 2v6" stroke="#A96B49" stroke-width="8"/>`,
    )
    .join(
      '',
    )}${up > 4 ? '<path d="M-16 20L-31 2" stroke-width="9"/>' : '<path d="M-14 22L6 16" stroke="#A96B49" stroke-width="8"/>'}</g>`;
export const face = (eyes: string, mouth: string) =>
  `<circle cx="50" cy="52" r="42" fill="#C68863"/><path d="M8 48C6 0 94 0 92 48 80 24 20 24 8 48z" fill="#2B211E"/>${eyes}${mouth}`;
export const wall = '<rect x="2" y="2" width="96" height="96" rx="10" fill="#FBE6BC"/>';
export const shadow = (name: string, x: number, y: number, k: number): Shadow => ({ shadow: name, x, y, k });
export const sweets = (n: number): Part[] => [
  '<path d="M2 26h96v50H2z" fill="#D42E6B"/><path d="M6 30h88v42H6z" fill="#FBF1DC"/>',
  ...[...Array(10).keys()].map(i => {
    const x = 15 + (i % 5) * 17.5,
      y = i < 5 ? 41 : 61;
    return i < n
      ? `<circle cx="${x}" cy="${y}" r="7.800" fill="#F6A623"/><circle cx="${x - 2}" cy="${y - 2.5}" r="2.500" fill="#FFD98A"/>`
      : `<circle cx="${x}" cy="${y}" r="7" fill="none" stroke="#C9B48C" stroke-width="1.800" stroke-dasharray="3 2.500"/>`;
  }),
];
export const note = (a: string, b: string, animal: string): Part[] => [
  `<rect x="1" y="24" width="98" height="52" rx="4" fill="${a}"/><rect x="5" y="28" width="90" height="44" rx="3" fill="none" stroke="${b}" stroke-width="2.500"/><circle cx="26" cy="50" r="17" fill="#fff" opacity=".55"/><path d="M50 36h38v28H50z" fill="#fff" opacity=".8"/>`,
  [animal, 13, 37, 26],
];
export const coin = (r: number) =>
  `<circle cx="50" cy="50" r="${r}" fill="#C98F1E"/><circle cx="50" cy="50" r="${r - 4}" fill="#F3C64A"/><circle cx="50" cy="50" r="${r - 11}" fill="#FBE08F"/>`;
export const span = (x: number, y: number, k: number, o = 1) =>
  `<g transform="translate(${x} ${y}) scale(${k})" opacity="${o}" stroke="#C68863" stroke-linecap="round" fill="none"><path d="M-14 24c0-14 28-14 28 0v14h-28z" fill="#C68863" stroke-width="4"/><path d="M-12 26L-43 14M-9 18L-22-16M0 16V-24M9 18L21-17M13 26L43 14" stroke-width="9"/></g>`;
export const stick = (c: string) =>
  `<path d="M10 88L104-6" stroke="${c}" stroke-width="13" stroke-linecap="round"/><path d="M12 82L98-4" stroke="#fff" opacity=".3" stroke-width="3"/>`;
export const spans = (xs: number[]): Part[] => [
  '<path d="M2 66h96v9H2z" fill="#8A5A2C"/>',
  ...xs.map(x => span(x, 50, 0.32) + `<path d="M${x - 14} 78v8M${x + 14} 78v8" stroke="#fff" stroke-width="2"/>`),
];
export const day = (sky: string, sun: string, extra = '', ground = '#72B96C') =>
  `<rect x="2" y="2" width="96" height="96" rx="10" fill="${sky}"/>${sun}<path d="M2 62L28 40l20 18 22-24 28 26v8H2z" fill="#4E8A6B"/><path d="M2 64h96v24a10 10 0 0 1-10 10H12A10 10 0 0 1 2 88z" fill="${ground}"/>${extra}`;
export const weather = (sky: string, top: string, tree: string, front = '', ground = '#72B96C') =>
  `<rect x="2" y="2" width="96" height="96" rx="10" fill="${sky}"/>${top}<path d="M2 68h96v20a10 10 0 0 1-10 10H12A10 10 0 0 1 2 88z" fill="${ground}"/><path d="M12 52h28v24H12z" fill="#F3E3C3"/><path d="M6 54l8-16h24l8 16z" fill="#D0563C"/><path d="M21 60h9v16h-9z" fill="#8A5A2C"/>${tree}${front}`;
export const upright = '<path d="M72 48h6v28h-6z" fill="#7A5228"/><circle cx="75" cy="40" r="17" fill="#3F8A50"/>';
export const cloudy = (c = '#8FA3AA') =>
  `<g fill="${c}"><circle cx="22" cy="18" r="11"/><circle cx="38" cy="15" r="13"/><circle cx="54" cy="18" r="11"/><circle cx="70" cy="15" r="13"/><circle cx="84" cy="19" r="10"/><path d="M14 16h76v12H14z"/></g>`;
export const photo = (inner: Part[]): Part[] => [
  `<rect x="2" y="8" width="96" height="84" rx="4" fill="#8A5A2C"/>`,
  ...inner,
];
export const bin =
  '<path d="M20 28h60l-6 68H26z" fill="#3E7FC1"/><path d="M60 28h20l-6 68H58z" fill="#2C639C"/><rect x="14" y="16" width="72" height="13" rx="5" fill="#2C639C"/><path d="M42 8h16v9H42z" fill="#2C639C"/>';
