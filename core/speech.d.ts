export type Speech = { id: string; lang: 'en' | 'ne'; character: string; home: string; key: string; name: string; act: string; face: string | null; text: string };
export function clipsOf(lesson: object, world: object): Speech[];
