// The drawings of characters and things. They live in packages/content, and the build adds every character it finds there.
import thingDrawings from '@kopila/content/things/art.ts';
import characterDrawings from 'virtual:characters';
import { drawingKit } from './svg.ts';

const things: Record<string, (variation: number) => string> = thingDrawings(drawingKit);

export const drawThing = (id: string, variation: number) => things[id](variation);
export const drawCharacter = (id: string) => characterDrawings[id](drawingKit);
