// The last picture: rain over, low sun, wet ground holding the sky. It is dark and calm at the bottom, where the
// words and the button sit.
import { leaves } from './leaves.ts';
import { round, screenSvg, type YardView } from './svg.ts';

const WARM_LEAVES = ['#3E9160', '#26704B', '#5BA768', '#2F7D52'];
const TIN_FOLD = 15;

function gradients(view: YardView): string {
  const { h, u, end } = view;
  const horizon = view.end.horizon;
  const stop = (y: number) => {
    return Math.round(((y - horizon) / (h - horizon)) * 1000) / 1000;
  };
  return `<defs><linearGradient id="sy" x1="0" x2="0" y1="0" y2="1"><stop offset="0" stop-color="#6DBBCB"/><stop offset=".45" stop-color="#A9D8D2"/><stop offset=".78" stop-color="#FCE6B4"/><stop offset="1" stop-color="#FFD48E"/></linearGradient><linearGradient id="sp" x1="0" x2="0" y1="0" y2="1"><stop offset="0" stop-color="#FFE9B8"/><stop offset=".35" stop-color="#CFE6D6"/><stop offset="1" stop-color="#8CC9CE"/></linearGradient>${!view.wide ? `<linearGradient id="sg" x1="0" x2="0" y1="0" y2="1"><stop offset="0" stop-color="#F6CB8C"/><stop offset="${stop(end.hen)}" stop-color="#EFC48E"/><stop offset="1" stop-color="#E4B27E"/></linearGradient>` : ''}${!view.wide ? '' : `<linearGradient id="sg" x1="0" x2="0" y1="0" y2="1"><stop offset="0" stop-color="#F6CB8C"/><stop offset="${stop(end.hen - 74 * u)}" stop-color="#E0B684"/><stop offset="${stop(end.hen - 12 * u)}" stop-color="#84A294"/><stop offset="${stop(end.hen + 46 * u)}" stop-color="#2C6A70"/><stop offset="1" stop-color="#174A53"/></linearGradient>`}<linearGradient id="sw" x1="0" x2="1" y1="0" y2="0"><stop offset="0" stop-color="#C98F5C"/><stop offset="1" stop-color="#E9B981"/></linearGradient></defs>`;
}

/** A thin bright shape, pointed at both ends. */
function lens(x: number, y: number, a: number, b: number, colour: string, opacity: number): string {
  return `<path d="M${round(x - a)} ${round(y)}Q${round(x)} ${round(y - b * 2)} ${round(x + a)} ${round(y)}Q${round(x)} ${round(y + b * 2)} ${round(x - a)} ${round(y)}z" fill="${colour}" opacity="${opacity}"/>`;
}

/** A puddle with the sky in it. */
function puddle(view: YardView, x: number, y: number, a: number, b: number): string {
  const { u } = view;
  return `${lens(x, y, a, b, '#BFE2DF', 0.55) + lens(x + a * 0.1, y - b * 0.1, a * 0.78, b * 0.62, '#FBE3B5', 0.55)}<path d="M${round(x - a * 0.55)} ${round(y + b * 0.5)}q${round(a * 0.5)} ${round(b * 0.4)} ${round(a)} 0" fill="none" stroke="#fff" stroke-width="${round(2 * u)}" stroke-linecap="round" opacity=".55"/>`;
}

/** The sky, and the low sun with its glow. */
function sunInSky(view: YardView): string {
  const { w, u } = view;
  const horizon = view.end.horizon;
  const sunX = view.end.sun;
  let art = '';
  const sunY = horizon - (view.wide ? 92 : 84) * u;
  const disc = (r: number, c: string, a: number) => {
    return `<circle cx="${round(sunX)}" cy="${round(sunY)}" r="${round(r * u)}" fill="${c}" opacity="${a}"/>`;
  };
  art += `<rect width="${w}" height="${round(horizon + 2)}" fill="url(#sy)"/>`;
  art += disc(150, '#FFF0C0', 0.16) + disc(98, '#FFF0C0', 0.26) + disc(60, '#FFF3CC', 0.5) + disc(33, '#FFFBEC', 1);
  return art;
}

/** Clouds going home. */
function clouds(view: YardView): string {
  const { w, u } = view;
  let art = '';
  const cloud = (x: number, y: number, k: number, a: number) => {
    return `<g transform="translate(${round(x)} ${round(y)}) scale(${round(k * u * 100) / 100})" opacity="${a}"><path d="M0 30c-14 0-18-16-5-19C-4-4 18-8 26 3c8-14 34-12 36 4 14-5 26 6 20 16 14 0 14 9 6 9z" fill="#fff"/><path d="M0 30c-9 0-14-6-13-12 20 7 66 9 97 5 12 1 12 9 4 9z" fill="#FBD9A6"/></g>`;
  };
  art +=
    cloud(w * (view.wide ? 0.3 : 0.36), view.eave + 30 * u, 0.72, 0.92) +
    cloud(w * (view.wide ? 0.52 : 0.62), view.eave + 62 * u, 0.42, 0.75) +
    (view.wide ? cloud(w * 0.9, view.eave + 36 * u, 0.6, 0.8) : '');
  return art;
}

function path(d: string, fill: string): string {
  return `<path d="${d}" fill="${fill}" />`;
}

/** Green hills after rain, stepped with fields. */
function hills(view: YardView): string {
  const { w, u } = view;
  const horizon = view.end.horizon;
  let art = '';
  const hill = (y: number, a: number, seed: number, c: string) => {
    let d = `M0 ${round(y)}`;
    const n = view.wide ? 5 : 3;
    for (let k = 0; k < n; k++)
      d += `q${round(w / n / 2)} ${round(-a * u * (1 + 0.5 * Math.sin(seed + k * 2.3)))} ${round(w / n)} ${round((k % 2 ? 1 : -1) * 5 * u)}`;
    return path(`${d}V${round(horizon + 2)}H0z`, c);
  };
  art += hill(horizon - 62 * u, 46, 1, '#A8CDB4') + hill(horizon - 40 * u, 44, 4, '#7DB48C');
  const hx = w * 0.5;
  art += path(
    `M0 ${round(horizon - 30 * u)}C${round(hx * 0.5)} ${round(horizon - 74 * u)} ${round(hx * 1.1)} ${round(horizon - 60 * u)} ${round(w)} ${round(horizon - 18 * u)}V${round(horizon)}H0z`,
    '#4E9A62',
  );
  art += `<g fill="none" stroke="#83C077" stroke-width="${round(2.6 * u)}" stroke-linecap="round" opacity=".9">`;
  for (let i = 0; i < 4; i++)
    art += `<path d="M${round(hx * (0.12 + i * 0.05))} ${round(horizon - (38 - i * 8.5) * u)}C${round(hx * 0.55)} ${round(horizon - (66 - i * 13) * u)} ${round(hx * 1.05)} ${round(horizon - (58 - i * 12) * u)} ${round(w * (0.78 + i * 0.04))} ${round(horizon - (30 - i * 7) * u)}"/>`;
  art += '</g>';
  return art;
}

/** A small house on the hill, white above, red clay below. */
function house(view: YardView): string {
  const { w, u } = view;
  const horizon = view.end.horizon;
  let art = '';
  art += `<g transform="translate(${round(view.wide ? w * 0.575 : w * 0.58)} ${round(horizon - 66 * u)}) scale(${round(u * 82) / 100})"><path d="M0 12h34v26H0z" fill="#FFF6E4"/><path d="M0 25h34v13H0z" fill="#CC6B42"/><path d="M24 12h10v26H24z" fill="#8A4A33" opacity=".22"/><path d="M-6 14L6 0h23l12 14z" fill="#8C5A41"/><path d="M-6 14L6 0h5L2 14z" fill="#B47C58"/><path d="M13 25h8v13h-8z" fill="#5A3A22"/></g>`;
  return art;
}

/** The yard wall, lit along its top, with marigolds behind it. */
function yardWall(view: YardView): string {
  const { w, u } = view;
  const horizon = view.end.horizon;
  let art = '';
  const bush = (x: number, k: number, n: number) => {
    let q = `<g transform="translate(${round(x)} ${round(horizon - 12 * u)}) scale(${round(k * u * 100) / 100})"><path d="M-34 6c-8-14 2-24 12-22 2-14 20-18 28-8 12-6 24 2 22 14 10 2 12 12 6 18z" fill="#2F7D52"/><path d="M-34 6c-8-14 2-24 12-22 2-14 20-18 28-8-14 2-20 10-22 18-9 0-15 5-18 12z" fill="#55A35F"/>`;
    [
      [-20, -8],
      [-4, -22],
      [8, -6],
      [22, -14],
      [-10, -2],
      [28, -1],
    ]
      .slice(0, n)
      .forEach((c, z) => {
        q += `<circle cx="${c[0]}" cy="${c[1]}" r="5.4" fill="${z % 2 ? '#F6A623' : '#EE7D2B'}"/><circle cx="${c[0] - 1.2}" cy="${c[1] - 1.4}" r="2.4" fill="#FFD25C"/>`;
      });
    return `${q}</g>`;
  };
  (view.wide
    ? [
        [0.02, 1.1, 5],
        [0.17, 0.8, 4],
        [0.66, 0.75, 4],
        [0.8, 0.95, 5],
        [0.93, 1.2, 6],
      ]
    : [
        [0.03, 0.95, 5],
        [0.93, 0.95, 5],
        [0.76, 0.6, 3],
      ]
  ).forEach(b => {
    art += bush(w * b[0], b[1], b[2]);
  });
  art += `<rect y="${round(horizon - 15 * u)}" width="${w}" height="${round(18 * u)}" fill="url(#sw)"/><rect y="${round(horizon - 15 * u)}" width="${w}" height="${round(4.5 * u)}" fill="#FBDCA6"/>`;
  return art;
}

function wetYard(view: YardView): string {
  const { w, h, u } = view;
  const horizon = view.end.horizon;
  let art = '';

  art += `<rect y="${round(horizon + 2 * u)}" width="${w}" height="${round(h - horizon)}" fill="url(#sg)"/><rect y="${round(horizon + 2 * u)}" width="${w}" height="${round(5 * u)}" fill="#A9713F" opacity=".4"/>`;
  return art;
}

/** The sun's path on the water. */
function sunOnWater(view: YardView): string {
  const { u, end } = view;
  const horizon = view.end.horizon;
  const sunX = view.end.sun;
  let art = '';
  for (let i = 0; i < 9; i++)
    if (horizon + (15 + i * i * 2.2 + i * 9) * u < end.hen + (view.wide ? -6 : 34) * u)
      art += lens(
        sunX + Math.sin(i * 2.1) * 7 * u,
        horizon + (15 + i * i * 2.2 + i * 9) * u,
        (44 - i * 1.5 + (i % 2) * 14) * u,
        (1.7 + i * 0.32) * u,
        '#FFF3CB',
        round((0.85 - i * 0.085) * 100) / 100,
      );
  return art;
}

/** On a phone the yard runs on towards us, all of it wet and lit: small pools, then one wide one that holds the sky. */
function nearPools(view: YardView): string {
  const { w, h, u, end } = view;
  const sunX = view.end.sun;
  const py = h - 92 * u;
  let art =
    puddle(view, w * 0.12, end.hen + 22 * u, 60 * u, 7 * u) + puddle(view, w * 0.97, end.hen + 40 * u, 62 * u, 7 * u);
  if (py - end.hen > 270 * u)
    art += puddle(view, w * 0.2, py - 150 * u, 80 * u, 9 * u) + puddle(view, w * 0.9, py - 128 * u, 70 * u, 8 * u);
  art += `<path d="M${round(-10)} ${round(py + 16 * u)}C${round(w * 0.14)} ${round(py - 12 * u)} ${round(w * 0.36)} ${round(py + 8 * u)} ${round(w * 0.55)} ${round(py - 4 * u)}S${round(w * 0.9)} ${round(py - 16 * u)} ${round(w + 10)} ${round(py + 6 * u)}V${round(h)}H-10z" fill="#C98F58" opacity=".5" transform="translate(0 ${round(-3 * u)})"/><path d="M${round(-10)} ${round(py + 16 * u)}C${round(w * 0.14)} ${round(py - 12 * u)} ${round(w * 0.36)} ${round(py + 8 * u)} ${round(w * 0.55)} ${round(py - 4 * u)}S${round(w * 0.9)} ${round(py - 16 * u)} ${round(w + 10)} ${round(py + 6 * u)}V${round(h)}H-10z" fill="url(#sp)"/>`;
  for (let i = 0; i < 6; i++)
    art += lens(
      sunX + Math.sin(i * 2.4) * 10 * u,
      py + (12 + i * 15) * u,
      (30 + i * 5) * u,
      (1.8 + i * 0.3) * u,
      '#FFFBEC',
      0.8 - i * 0.09,
    );
  return (
    art +
    lens(w * 0.18, py + 38 * u, 44 * u, 1.8 * u, '#fff', 0.6) +
    lens(w * 0.36, py + 78 * u, 70 * u, 2 * u, '#fff', 0.5)
  );
}

function slabs(view: YardView): string {
  const { w, h, u } = view;
  const horizon = view.end.horizon;
  let art = '';
  art += `<g fill="none" stroke="#0F3F48" stroke-width="${round(1.8 * u)}" stroke-linecap="round" opacity=".16">`;
  [0.2, 0.46, 0.78].forEach((q, k) => {
    const y = horizon + (h - horizon) * q;
    art += `<path d="M0 ${round(y)}q${round(w * 0.3)} ${round((k % 2 ? -5 : 6) * u)} ${round(w * 0.5)} 0t${round(w * 0.5)} 0"/>`;
  });
  art += '</g>';
  return art;
}

/** The eave overhead, warm now, with the last drops on it. */
function warmEave(view: YardView): string {
  const { w, u, eave } = view;
  let art = '';
  const step = TIN_FOLD * u;
  art += `<rect width="${w}" height="${round(eave)}" fill="#8E9C87"/>`;
  for (let i = 0; i * step < w; i++)
    art += `<rect x="${round(i * step)}" width="${round(step * 0.42)}" height="${round(eave)}" fill="#B3B898"/><rect x="${round(i * step + step * 0.8)}" width="${round(step * 0.2)}" height="${round(eave)}" fill="#74867A"/>`;
  art += `<path d="M0 ${round(eave - 1)}`;
  for (let i = 0; i * step < w + step; i++) art += `q${round(step / 2)} ${round(6.5 * u)} ${round(step)} 0`;
  art += `V${round(eave - 8 * u)}H0z" fill="#74867A"/>`;
  for (let i = 1; i * step * 3 < w; i++)
    art += `<path d="M${round(i * step * 3 + step / 2)} ${round(eave + 3 * u)}c${round(3 * u)} ${round(5 * u)} ${round(3 * u)} ${round(9 * u)} 0 ${round(9 * u)}s${round(-3 * u)} ${round(-4 * u)} 0 ${round(-9 * u)}z" fill="#F4FBF8" opacity="${i % 2 ? 0.95 : 0.7}"/>`;
  return art;
}

function pools(view: YardView): string {
  if (!view.wide) return nearPools(view);
  const { w, u, end } = view;
  return (
    puddle(view, w * 0.1, end.hen + 34 * u, 74 * u, 9 * u) + puddle(view, w * 0.6, end.horizon + 46 * u, 58 * u, 5 * u)
  );
}

export function sunnyYard(view: YardView): string {
  const farToNear = [gradients, sunInSky, clouds, hills, house, yardWall, wetYard, sunOnWater, pools, slabs];
  const picture = farToNear.map(part => part(view)).join('');
  return screenSvg(view, picture + leaves(view, WARM_LEAVES, true) + warmEave(view));
}
