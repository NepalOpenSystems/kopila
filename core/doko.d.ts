import type { Speech } from './speech';
export function boot(lesson: object, world: object, clipFor: (s: Speech) => string | undefined, extra?: object): { clips: Record<string, string> };
export function page(html: string, data: object): string;
