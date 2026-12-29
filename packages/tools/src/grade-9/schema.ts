import { z } from 'zod';

const text = z.string().regex(/\S/);
const id = z.string().regex(/^g9-[a-z0-9]+(?:-[a-z0-9]+)+$/);
const both = z.strictObject({ en: text, ne: text });
const words = z.union([both, z.strictObject({ all: text })]);
const voice = {
  by: text.optional(), face: text.nullable().optional(), act: text.optional(),
  silent: z.boolean().optional(), hidden: z.boolean().optional(),
};
const line = z.union([both.extend(voice), z.strictObject({ all: text, ...voice })]);
const ref = z.union([text, line]);
const positive = z.int().positive();
const card = z.strictObject({
  id: text.optional(), text: line.optional(), thing: text.optional(), count: positive.optional(),
  who: text.optional(), label: words.optional(), right: z.boolean().optional(),
  reply: ref.optional(), say: ref.optional(), bin: text.optional(),
});
const common = {
  id: text, help: z.enum(['show', 'together', 'alone']).optional(), check: z.boolean().optional(),
  about: text.optional(), say: z.array(ref).min(1).optional(), ask: ref.optional(),
  hint: ref.optional(), show: z.array(card).min(1).optional(),
};
const groups = { thing: text, groups: z.array(z.int().nonnegative()).min(1) };
const items = z.array(card).min(2);
const place = z.enum(['inside', 'outside']);

// Only steps supported by the regular player. Shared lesson checks enforce card,
// line reference, answer and feedback rules after structural validation.
const step = z.discriminatedUnion('type', [
  z.strictObject({ ...common, type: z.literal('tell') }),
  z.strictObject({ ...common, type: z.literal('example'), lines: items }),
  z.strictObject({ ...common, type: z.literal('choose'), ask: ref, options: items, shuffle: z.boolean().optional() }),
  z.strictObject({ ...common, type: z.literal('match'), ask: ref, reply: ref,
    pairs: z.array(z.strictObject({ id: text, a: card, b: card })).min(2) }),
  z.strictObject({ ...common, type: z.literal('sort'), ask: ref, reply: ref, bins: items, items }),
  z.strictObject({ ...common, type: z.literal('order'), ask: ref, reply: ref, items }),
  z.strictObject({ ...common, type: z.literal('trace'), glyph: words, size: text.optional() }),
  z.strictObject({ ...common, type: z.literal('count'), ...groups, touch: z.union([text, z.boolean()]).optional() }),
  z.strictObject({ ...common, type: z.literal('join'), ...groups, play: z.literal('send'),
    arrive: z.boolean().optional(), firstIn: z.boolean().optional() }),
  z.strictObject({ ...common, type: z.literal('takeaway'), ...groups, take: positive }),
  z.strictObject({ ...common, type: z.literal('make'), ...groups, target: positive,
    more: ref.optional(), fewer: ref.optional() }),
  z.strictObject({ ...common, type: z.literal('explore'), model: z.literal('in-and-out'), ask: ref,
    settings: z.strictObject({ thing: text, container: text, start: place, goal: place }).optional(),
    finding: ref.optional() }),
  z.strictObject({ ...common, type: z.literal('do'), say: z.array(ref).min(1), materials: z.array(words).optional() }),
  z.strictObject({ ...common, type: z.literal('end'), say: z.array(ref).min(1) }),
]);

const seconds = z.number().nonnegative();
export const lessonSchema = z.strictObject({
  video: z.strictObject({
    asset: z.string().regex(/^[a-z0-9-]+$/),
    segments: z.array(z.strictObject({
      step: text, start: seconds, captions: z.array(both.extend({ at: seconds })).min(1),
    })).min(1),
  }).optional(),
  format: z.literal(1), grade: z.literal(9), id, chapterId: id, subject: text,
  topics: z.array(text).optional(), title: both, goal: both, minutes: positive,
  listStatus: z.enum(['official', 'mirror', 'check']), review: z.enum(['draft', 'checked', 'approved']),
  teaches: z.enum(['ne', 'en']).optional(), cast: z.record(text, text).optional(),
  lines: z.record(text, line).optional(), things: z.record(text, both.extend({ describe: text })).optional(),
  steps: z.array(step).min(1), notes: z.array(text).optional(),
  grownups: z.strictObject({ idea: both, tryIt: both, honest: z.array(both).optional() }),
});

export const chapterSchema = z.strictObject({
  chapterId: id, scopeReviewed: z.boolean(),
  lessons: z.array(z.strictObject({
    id, goal: text, prerequisites: z.array(id),
    assessment: z.enum(['pending', 'draft', 'verified']),
    video: z.enum(['planned', 'scripted', 'recorded', 'verified']),
    asset: text.optional(), qa: z.boolean(),
  })).min(1),
});
export type Plan = z.infer<typeof chapterSchema>;
