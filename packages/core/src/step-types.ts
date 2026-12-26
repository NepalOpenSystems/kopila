// The step types a lesson may use, and what the app can play today.
import type { Lesson, StepSource, StepType } from './lesson.ts';

type Field = keyof StepSource;
type Stage = 'doko' | 'yard';

type StepRule = {
  /** Required fields. "a|b" means that one of the two is enough. */
  needs: string[];
  /** Optional fields, besides those in COMMON_FIELDS. */
  may: Field[];
  /** Where it plays: "doko" is that one scene, "yard" is every other lesson. Empty: it can be written, not yet played. */
  plays: Stage[];
  /** Fields that can be written, but that no player understands yet. */
  notYet?: Field[];
};

export const COMMON_FIELDS: Field[] = ['id', 'type', 'help', 'check', 'say', 'ask', 'show', 'about', 'hint'];

export const STEP_RULES: Record<StepType, StepRule> = {
  tell: { needs: ['say|show'], may: [], plays: ['yard'] },
  example: { needs: ['lines'], may: [], plays: ['yard'] },
  count: { needs: ['thing', 'groups'], may: ['touch', 'from'], plays: ['doko', 'yard'], notYet: ['from'] },
  join: {
    needs: ['play', 'thing|draws', 'groups|draws'],
    may: ['arrive', 'firstIn', 'touch', 'tieBreak'],
    plays: ['doko', 'yard'],
  },
  takeaway: { needs: ['thing', 'groups', 'take'], may: ['touch', 'draws'], plays: ['yard'] },
  make: { needs: ['thing', 'groups', 'target'], may: ['more', 'fewer'], plays: ['doko', 'yard'] },
  choose: { needs: ['ask', 'options'], may: ['shuffle'], plays: ['yard'] },
  match: { needs: ['ask', 'pairs'], may: ['reply'], plays: ['yard'] },
  sort: { needs: ['ask', 'bins', 'items'], may: ['reply'], plays: ['yard'] },
  order: { needs: ['ask', 'items'], may: ['reply'], plays: ['yard'] },
  trace: { needs: ['glyph'], may: ['size'], plays: ['yard'] },
  read: { needs: ['passage'], may: [], plays: [] },
  answer: { needs: ['ask', 'accept'], may: ['kind', 'tolerance', 'unit', 'replies', 'reply'], plays: [] },
  explore: { needs: ['model', 'ask'], may: ['settings', 'finding'], plays: ['yard'] },
  do: { needs: ['say'], may: ['materials'], plays: ['yard'] },
  end: { needs: ['say'], may: ['thing', 'groups'], plays: ['doko', 'yard'] },
};

/** Models that an `explore` step can use today. */
export const PLAYABLE_MODELS = ['in-and-out'];

/** The first thing in a lesson that the app cannot play yet, in words, or nothing when it can play it all. */
export function cannotPlay(lesson: Pick<Lesson, 'scene' | 'steps'>): string | undefined {
  for (const step of lesson.steps) {
    const problem = problemWith(step, lesson.scene);
    if (problem) return `${step.id}: ${problem}`;
  }
}

export const canPlay = (lesson: Pick<Lesson, 'scene' | 'steps'>) => !cannotPlay(lesson);

function problemWith(step: StepSource, scene: Lesson['scene']): string | undefined {
  const rule = STEP_RULES[step.type];
  if (!rule?.plays.includes(scene ?? 'yard')) return `"${step.type}"`;

  const unknownField = rule.notYet?.find(field => step[field] !== undefined);
  if (unknownField) return `"${unknownField}"`;

  if (scene && step.show) return `"show" in the ${scene} scene`;
  if (!scene && step.draws) return '"draws"';
  if (!scene && step.type === 'join' && step.play !== 'send') return `"play: ${step.play}"`;
  if (step.type === 'explore' && !PLAYABLE_MODELS.includes(step.model!)) return `the model "${step.model}"`;
  if (/"(math|table)":/.test(JSON.stringify(step))) return 'a formula or a table';
}
