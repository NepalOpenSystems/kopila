// Small helpers for drawings, which are plain functions that return SVG.
// The style is cut paper, without outlines: each object is a base, one shadow and one highlight, lit from the upper left.
// Pink (#D42E6B) is used only on things to touch, because pink only ever means "touch me".
import theme from '@kopila/content/config/theme.json' with { type: 'json' };
import type { DrawingKit } from '@kopila/core';

/** What the yard drawings need to know about the screen. The players' layouts have all of this and more. */
export type YardView = {
  w: number;
  h: number;
  wide: boolean;
  /** The scene's unit: 1px on a phone of 360 by 640. */
  u: number;
  /** The lower edge of the tin eave, under the top bar. */
  eave: number;
  /** Where the wall meets the porch step. */
  horizon: number;
  doorX: number;
  /** Where the tap and the washing line are, or 0 to leave them out. */
  tapX: number;
  wash: number;
  /** The last picture: its horizon, the line where the hen stands, and where the sun is. */
  end: { horizon: number; hen: number; sun: number };
};

export const round = (n: number) => Math.round(n * 10) / 10;

export function svg(width: number, height: number, inner: string, className = ''): string {
  return `<svg class="${className}" viewBox="0 0 ${width} ${height}" aria-hidden="true" focusable="false">${inner}</svg>`;
}

/** A drawing that fills the whole screen. */
export function screenSvg({ w, h }: YardView, inner: string): string {
  return `<svg width="${w}" height="${h}" viewBox="0 0 ${w} ${h}" aria-hidden="true" focusable="false">${inner}</svg>`;
}

export function rect(x: number, y: number, width: number, height: number, fill: string, radius = 0): string {
  return `<rect x="${round(x)}" y="${round(y)}" width="${round(width)}" height="${round(height)}" rx="${radius}" fill="${fill}" />`;
}

/** What the drawings in packages/content get to work with. */
export const drawingKit: DrawingKit = { theme, round, svg };
