import type { Speech } from './speech';
export function recorded(speech: Speech, books: Record<string, unknown>): { text: string } | undefined;
