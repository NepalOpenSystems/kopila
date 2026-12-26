// The courtyard: wall, door, washing line, wet ground and the tin eave. It is the background of every lesson.
import { rect, round, screenSvg, type YardView } from './svg.ts';

const PORCH = 20;
const TIN_FOLD = 15;

const GRADIENTS =
  '<defs><linearGradient id="wl" x1="0" x2="1" y1="0" y2=".4"><stop offset="0" stop-color="#E6F1EF"/><stop offset="1" stop-color="#C9DEDC"/></linearGradient>' +
  '<linearGradient id="gr" x1="0" x2="0" y1="0" y2="1"><stop offset="0" stop-color="#34696F"/><stop offset=".55" stop-color="#2E6268"/><stop offset="1" stop-color="#23525A"/></linearGradient>' +
  '<linearGradient id="gl" x1="0" x2="0" y1="0" y2="1"><stop offset="0" stop-color="#fff" stop-opacity=".16"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></linearGradient></defs>';

/** The wall, with a band of mud-wash at its foot. */
function wall(view: YardView): string {
  const { w, u, horizon } = view;
  let art = '';
  art += rect(0, 0, w, horizon + 4, 'url(#wl)');
  art += `<path d="M0 ${round(horizon - 46 * u)}q${round(w * 0.25)} ${round(-4 * u)} ${round(w * 0.5)} 0t${round(w * 0.5)} ${round(-1 * u)}V${round(horizon)}H0z" fill="#B4CFCD"/>`;
  return art;
}

/** The doorway on the right, warm inside. */
function doorway(view: YardView): string {
  const { u, horizon, eave } = view;
  let art = '';
  const doorW = 74 * u,
    doorX = view.doorX,
    doorTop = Math.max(eave + 18 * u, horizon - 176 * u);
  art += rect(doorX - 9 * u, doorTop - 9 * u, doorW + 18 * u, horizon - doorTop + 9 * u, '#7E969A', 3 * u);
  art += rect(doorX - 9 * u, doorTop - 9 * u, doorW + 18 * u, 9 * u, '#93AAAD', 3 * u);
  art += rect(doorX, doorTop, doorW, horizon - doorTop, '#274E57');
  art += `<path d="M${round(doorX)} ${round(horizon)}V${round(doorTop + 30 * u)}c${round(24 * u)} ${round(8 * u)} ${round(40 * u)} ${round(40 * u)} ${round(44 * u)} ${round(horizon - doorTop - 30 * u)}z" fill="#35626A"/>`;
  return art;
}

/** The washing line: a school shirt and a towel, stirred by nobody. */
function washingLine(view: YardView): string {
  const { u, horizon, eave } = view;
  let art = '';
  const lineX = view.wash;
  if (!lineX) return '';
  const lineY = Math.max(eave + 34 * u, horizon - 168 * u);

  art += `<path d="M${round(lineX - 90 * u)} ${round(lineY - 12 * u)}Q${round(lineX)} ${round(lineY + 14 * u)} ${round(lineX + 100 * u)} ${round(lineY - 10 * u)}" fill="none" stroke="#5E7F85" stroke-width="${round(1.6 * u)}"/>`;
  art += `<g transform="translate(${round(lineX - 42 * u)} ${round(lineY - 2 * u)}) scale(${round(u * 10) / 10})"><path d="M0 2l12-4h16l12 4 8 16-10 5-4-6v36H6V17l-4 6-10-5z" fill="#A8CFDD"/><path d="M28-2l12 4 8 16-10 5-4-6v36H24c4-18 5-36 4-55z" fill="#8FBBCB"/></g>`;
  art += `<g transform="translate(${round(lineX + 20 * u)} ${round(lineY + 1 * u)}) scale(${round(u * 10) / 10})"><path d="M0 1h40v58c-13 4-27 4-40 0z" fill="#F7FAF9"/><path d="M0 44h40v4H0zM0 51h40v2H0z" fill="#2E6268"/><path d="M30 1h10v58c-4 1-7 2-10 2z" fill="#DCE8E6"/></g>`;
  return art;
}

function porchStep(view: YardView): string {
  const { w, u, horizon } = view;
  const porch = PORCH * u;
  let art = '';
  art += rect(0, horizon, w, porch, '#54868A');
  art += rect(0, horizon, w, 5 * u, '#8DB3B3');
  art += rect(0, horizon + porch - 4 * u, w, 5 * u, '#1F4B53');
  return art;
}

/** Wet ground, with broad quiet slabs and puddles that hold the sky. */
function wetGround(view: YardView): string {
  const { w, h, u, horizon } = view;
  const porch = PORCH * u;
  const groundY = horizon + porch;
  const groundH = h - groundY;
  let art = '';
  art += rect(0, horizon + porch, w, h - horizon - porch, 'url(#gr)');

  art += `<g fill="none" stroke="#285A61" stroke-width="${round(2.2 * u)}" stroke-linecap="round" opacity=".75">`;
  [0.13, 0.36, 0.68].forEach((down, k) => {
    const y = groundY + groundH * down;
    art += `<path d="M${round(-10)} ${round(y)}q${round(w * 0.3)} ${round(6 * u)} ${round(w * 0.52)} ${round(1 * u)}t${round(w * 0.52)} ${round(-1 * u)}"/>`;
    for (let i = 0; i < 3; i++) {
      const x = w * ((i + (k % 2 ? 0.2 : 0.55)) / 3);
      art += `<path d="M${round(x)} ${round(y + 6 * u)}q${round((x - w / 2) * 0.06)} ${round(groundH * 0.1)} ${round((x - w / 2) * 0.16)} ${round(groundH * [0.21, 0.3, 0.3][k])}"/>`;
    }
  });
  art += '</g>';
  const puddle = (x: number, y: number, a: number, b: number) => {
    return `<path d="M${round(x - a)} ${round(y)}c${round(a * 0.1)} ${round(-b * 1.2)} ${round(a * 0.8)} ${round(-b)} ${round(a)} ${round(-b * 0.9)}s${round(a * 1.1)} ${round(b * 0.2)} ${round(a)} ${round(b)}-${round(a * 0.9)} ${round(b * 0.8)}-${round(a * 1.1)} ${round(b * 0.7)}-${round(a)} ${round(-b * 0.1)}-${round(a * 0.9)} ${round(-b * 0.8)}z" fill="#4C8489" opacity=".55"/><path d="M${round(x - a * 0.6)} ${round(y - b * 0.25)}q${round(a * 0.5)} ${round(-b * 0.5)} ${round(a * 1.1)} ${round(-b * 0.3)}" fill="none" stroke="#8DBBBB" stroke-width="${round(2.4 * u)}" stroke-linecap="round" opacity=".6"/>`;
  };
  art +=
    puddle(w * 0.14, groundY + groundH * 0.8, 46 * u, 11 * u) +
    puddle(w * 0.88, groundY + groundH * 0.6, 40 * u, 9 * u) +
    puddle(w * 0.56, groundY + groundH * 0.9, 104 * u, 20 * u);
  return art;
}

/** The tap and the water pot by the door. */
function tapAndLota(view: YardView): string {
  const { u, horizon } = view;
  let art = '';
  const tapX = view.tapX;
  if (!tapX) return '';

  art += `${rect(tapX, horizon - 58 * u, 7 * u, 62 * u, '#6F8F94', 3 * u)}<path d="M${round(tapX + 1 * u)} ${round(horizon - 60 * u)}h${round(-14 * u)}q${round(-8 * u)} 0 ${round(-8 * u)} ${round(9 * u)}v${round(4 * u)}h${round(7 * u)}v${round(-3 * u)}q0${round(-3 * u)} ${round(3 * u)} ${round(-3 * u)}h${round(12 * u)}z" fill="#A9BFC1"/>${rect(tapX - 6 * u, horizon - 68 * u, 12 * u, 5 * u, '#88A2A6', 2.5 * u)}`;
  art += `<g transform="translate(${round(tapX - 35 * u)} ${round(horizon - 28 * u)}) scale(${round(u * 10) / 10})"><ellipse cx="17" cy="37" rx="19" ry="4" fill="#1F4B53" opacity=".4"/><path d="M6 2h22l-3 7c8 4 11 9 11 15 0 9-9 13-19 13S-2 33-2 24c0-6 3-11 11-15z" fill="#C9D6D8"/><path d="M28 2l-3 7c8 4 11 9 11 15 0 9-9 13-19 13 11-5 13-21 6-28l2-7z" fill="#96AAAE"/><path d="M3 21c1-5 4-7 8-9-2 4-3 7-4 12-1 3-4 1-4-3z" fill="#fff"/><path d="M6 2h22l-1 3H7z" fill="#7C9195"/></g>`;
  return art;
}

/** The tin roof edge and its beam. */
function tinEave(view: YardView): string {
  const { w, u, eave } = view;
  const step = TIN_FOLD * u;
  let art = '';
  art += rect(0, 0, w, eave, '#5C8288');

  for (let i = 0; i * step < w; i++)
    art +=
      rect(i * step, 0, step * 0.42, eave, '#769CA0') + rect(i * step + step * 0.8, 0, step * 0.2, eave, '#4B7077');
  art += `<path d="M0 ${round(eave - 1)}`;
  for (let i = 0; i * step < w + step; i++) art += `q${round(step / 2)} ${round(6.5 * u)} ${round(step)} 0`;
  art += `V${round(eave - 8 * u)}H0z" fill="#4B7077"/>`;
  art += rect(0, 0, w, eave + 5 * u, 'url(#gl)');
  art += `<rect x="0" y="${round(eave + 4 * u)}" width="${w}" height="${round(14 * u)}" fill="#0F2F38" opacity=".07"/>`;
  return art;
}

export function courtyard(view: YardView): string {
  const parts = [wall, doorway, washingLine, porchStep, wetGround, tapAndLota, tinEave];
  return screenSvg(view, GRADIENTS + parts.map(part => part(view)).join(''));
}
