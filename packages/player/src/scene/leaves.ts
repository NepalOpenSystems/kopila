// Big rain-fed leaves close to us, framing the yard.
import { round, type YardView } from './svg.ts';

const RAINY_LEAVES = ['#3F8068', '#2C6655', '#4C8F70', '#357560'];

/** `edge` keeps them to the corners, clear of words. */
export function leaves(view: YardView, colours: string[], edge = false): string {
  const { w, h, u } = view;
  let art = '';
  const leaf = (x: number, y: number, k: number, r: number, a: string, b: string) => {
    return `<g transform="translate(${round(x)} ${round(y)}) rotate(${r}) scale(${round(k * 100) / 100})"><path d="M0 0C-4-22-3-44 0-62" stroke="${b}" stroke-width="5" fill="none" stroke-linecap="round"/><path d="M0-50c-16-14-34-10-40 4 2 30 18 56 42 72-8-26-8-50-2-76z" transform="translate(0 -78)" fill="${a}"/><path d="M0-50c16-14 34-10 40 4-2 30-18 56-38 72-8-26-8-50-2-76z" transform="translate(0 -78)" fill="${b}"/></g>`;
  };
  if (edge)
    art +=
      leaf(-w * 0.01, h + 16 * u, 1.05 * u, view.wide ? 14 : -8, colours[0], colours[1]) +
      leaf(w * 1.0, h + (view.wide ? 20 : 4) * u, 1.05 * u, view.wide ? 6 : 8, colours[2], colours[3]);
  else if (!view.wide)
    art +=
      leaf(w * 0.02, h + 10 * u, 0.95 * u, -16, colours[0], colours[1]) +
      leaf(w * 0.16, h + 34 * u, 0.85 * u, 14, colours[2], colours[3]) +
      leaf(w * 0.99, h + 12 * u, 1.05 * u, 12, colours[0], colours[1]) +
      leaf(w * 0.84, h + 40 * u, 0.9 * u, -14, colours[2], colours[3]);
  else
    art +=
      leaf(w * 0.985, h + 12 * u, 0.95 * u, 10, colours[0], colours[1]) +
      leaf(w * 0.93, h + 44 * u, 0.85 * u, -12, colours[2], colours[3]);
  return art;
}

/** The leaves that stay put when the yard slides. */
export function leafFrame(view: YardView): string {
  const size = `width="${view.w}" height="${view.h}" viewBox="0 0 ${view.w} ${view.h}"`;
  return `<svg class="fr" ${size} aria-hidden="true" focusable="false">${leaves(view, RAINY_LEAVES)}</svg>`;
}
