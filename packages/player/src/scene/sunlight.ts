// Sunlight: a slanting patch on wall and ground, faded in as the weather clears.
import { round, screenSvg, type YardView } from './svg.ts';

export function sunlight(view: YardView): string {
  const { w, u, horizon } = view;
  return screenSvg(
    view,
    `<rect width="${w}" height="${round(horizon)}" fill="#FFE7AE" opacity=".5"/><path d="M0 ${round(view.eave)}H${round(w * 0.72)}L${round(w)} ${round(horizon)}V${round(horizon + 20 * u)}H0z" fill="#FFF3D2" opacity=".42"/>`,
  );
}
