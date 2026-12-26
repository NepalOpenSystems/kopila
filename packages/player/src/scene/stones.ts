// The five river stones on the last screen, in groups of two and three.
import { svg } from './svg.ts';

export function stones(): string {
  const one = (x: number, y: number, w: number, h: number, c: string, d: string) => {
    return `<ellipse cx="${x}" cy="${y + h * 0.75}" rx="${w * 1.02}" ry="${h * 0.42}" fill="#4A4A45" opacity=".42"/><path d="M${x - w} ${y}c0-${h} ${w * 0.6}-${h * 1.1} ${w}-${h * 1.1}s${w} ${h * 0.2} ${w} ${h * 1.2}-${w * 0.7} ${h}-${w} ${h}-${w}-${h * 0.3}-${w}-${h * 1.1}z" fill="${c}"/><path d="M${x - w * 0.6} ${y - h * 0.35}q${w * 0.3}-${h * 0.5} ${w * 0.8}-${h * 0.4}" stroke="${d}" stroke-width="4" stroke-linecap="round" fill="none"/>`;
  };
  return svg(
    300,
    104,
    one(42, 70, 30, 22, '#D3DEDC', '#FFFFFF') +
      one(101, 73, 27, 19, '#B9CBCB', '#EFF6F5') +
      one(196, 72, 29, 20, '#E3D2BE', '#FFF7EC') +
      one(254, 73, 27, 19, '#C3D3D2', '#F6FBFA') +
      one(226, 41, 27, 19, '#F1F3EE', '#FFFFFF'),
  );
}
