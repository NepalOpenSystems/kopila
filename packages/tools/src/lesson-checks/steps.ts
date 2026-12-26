// What each type of step needs, beyond the fields in packages/core/src/step-types.ts.
import { COMMON_FIELDS, STEP_RULES, type CardSource, type StepSource, type StepType } from '@kopila/core';
import type { LessonChecker } from './checker.ts';
import { isSet } from './report.ts';

const SHOW_FIELDS = ['thing', 'who', 'count', 'label', 'text', 'math', 'table'];
const OPTION_FIELDS = ['id', 'text', 'thing', 'who', 'count', 'math', 'right', 'reply'];
const NEEDS_REPLY = 'needs a reply that helps after a wrong answer';
/** The most things under the doko, and in one of its groups. */
const DOKO_ROOM = { all: 6, group: 4 };

type StepCheck = (checker: LessonChecker, step: StepSource, place: string) => void;

export function checkSteps(checker: LessonChecker): void {
  const { lesson, report } = checker;
  const steps = Array.isArray(lesson.steps) ? lesson.steps : [];
  if (!steps.length) report.error('lesson', 'needs steps');
  const ids = checker.ids(steps, 'step');
  for (const step of steps) checkStep(checker, step, ids);
  if (lesson.replayFrom && !ids.has(lesson.replayFrom)) {
    report.error('lesson', `replayFrom points to no step "${lesson.replayFrom}"`);
  }
  if (!steps.some(step => step.check)) report.warn('lesson', 'no step checks what the learner can do alone');
}

function checkStep(checker: LessonChecker, step: StepSource, ids: Set<string | undefined>): void {
  const { report } = checker;
  const place = `step ${step.id}`;
  const rule = STEP_RULES[step.type];
  if (!rule) {
    return report.error(place, `unknown type "${step.type}". Types: ${Object.keys(STEP_RULES).join(', ')}`);
  }
  const needed = rule.needs.map(need => need.split('|') as (keyof StepSource)[]);
  checker.onlyFields(step, [...COMMON_FIELDS, ...rule.may, ...needed.flat()], place);
  for (const fields of needed) {
    if (!fields.some(field => isSet(step[field]))) report.error(place, `${step.type} needs ${fields.join(' or ')}`);
  }
  if (isSet(step.help) && !['show', 'together', 'alone'].includes(step.help!)) {
    report.error(place, 'help must be show, together or alone');
  }
  if (step.check && step.help !== 'alone') report.error(place, 'only a step with help "alone" can be a check');
  if (isSet(step.about) && !ids.has(step.about)) report.error(place, `about points to no step "${step.about}"`);
  if (isSet(step.from) && !(Number.isInteger(step.from) && step.from! > 0)) {
    report.error(place, 'from is the first number said, a whole number');
  }
  checkLines(checker, step, place);
  step.show?.forEach((card, i) => checkShown(checker, card, `${place} show ${i + 1}`));
  checkGroups(checker, step, place);
  CHECKS[step.type]?.(checker, step, place);
}

function checkLines(checker: LessonChecker, step: StepSource, place: string): void {
  if (isSet(step.say) && !Array.isArray(step.say)) checker.report.error(place, 'say is a list');
  else step.say?.forEach((line, i) => checker.line(line, `${place} say ${i + 1}`, step));
  for (const field of ['ask', 'hint', 'reply', 'more', 'fewer'] as const) {
    if (isSet(step[field])) checker.line(step[field], `${place} ${field}`, step);
  }
}

function checkShown(checker: LessonChecker, card: CardSource, place: string): void {
  checker.onlyFields(card, SHOW_FIELDS, place);
  const { table, label } = card;
  if (!table) checker.card(card, place);
  else if (!table.head?.length || !table.rows?.length) checker.report.error(place, 'table needs head and rows');
  else {
    for (const cell of table.head) checker.words(cell, `${place} head`);
    if (table.rows.some(row => row.length !== table.head.length)) {
      checker.report.error(place, 'every row needs one cell for each head');
    }
  }
  if (label) checker.words(label, `${place} label`);
}

/** The things and groups of a step, or of each set of numbers that it draws from. */
function checkGroups(checker: LessonChecker, step: StepSource, place: string): void {
  const { report, lesson } = checker;
  for (const source of step.draws ?? [step]) {
    const { thing, groups, ask } = source;
    if (isSet(thing)) checker.picture(thing, place);
    if (source !== step && isSet(ask)) checker.line(ask, `${place} ask`, source);
    if (!isSet(groups)) continue;
    if (!Array.isArray(groups) || !groups.every(n => Number.isInteger(n) && n > 0)) {
      report.error(place, 'groups must be whole numbers above 0');
      continue;
    }
    if (lesson.scene !== 'doko' || step.type === 'make') continue;
    const total = groups.reduce((sum, n) => sum + n, 0);
    if (total > DOKO_ROOM.all || (groups.length > 1 && Math.max(...groups) > DOKO_ROOM.group)) {
      report.error(place, `under the doko: at most ${DOKO_ROOM.all} altogether, and ${DOKO_ROOM.group} in one group`);
    }
  }
}

const CHECKS: Partial<Record<StepType, StepCheck>> = {
  join({ report }, { play }, place) {
    if (!['watch', 'send', 'apart'].includes(play!)) report.error(place, 'play must be watch, send or apart');
  },

  takeaway({ report }, { groups, take = 0 }, place) {
    if (groups && !(take > 0 && take <= groups[0])) {
      report.error(place, 'take must be from 1 to the size of the group');
    }
  },

  choose(checker, step, place) {
    const options = checker.list(step, 'options', place, 2);
    checker.ids(options, `${place} option`);
    if (options.filter(option => option.right).length !== 1) {
      checker.report.error(place, 'exactly one option must have "right": true');
    }
    for (const option of options) {
      const at = `${place} ${option.id}`;
      checker.onlyFields(option, OPTION_FIELDS, at);
      checker.card(option, at);
      if (isSet(option.reply)) checker.line(option.reply, `${at} reply`, step);
      else if (!option.right) checker.report.error(at, 'a wrong option needs a reply that helps');
    }
  },

  match(checker, step, place) {
    const pairs = checker.list(step, 'pairs', place, 2);
    checker.ids(pairs, `${place} pair`);
    for (const { id, a, b } of pairs) {
      checker.card(a, `${place} ${id} a`);
      checker.card(b, `${place} ${id} b`);
    }
    needsReply(checker, step, place);
  },

  sort(checker, step, place) {
    const bins = checker.list(step, 'bins', place, 2);
    const binIds = checker.ids(bins, `${place} bin`);
    for (const bin of bins) checker.card(bin, `${place} bin ${bin.id}`);
    const items = checker.list(step, 'items', place, 2);
    checker.ids(items, `${place} item`);
    for (const item of items) {
      const at = `${place} ${item.id}`;
      checker.card(item, at);
      if (!binIds.has(item.bin)) checker.report.error(at, `no bin "${item.bin}"`);
    }
    needsReply(checker, step, place);
  },

  order(checker, step, place) {
    const items = checker.list(step, 'items', place, 3);
    checker.ids(items, `${place} item`);
    for (const item of items) checker.card(item, `${place} ${item.id}`);
    needsReply(checker, step, place);
  },

  example(checker, step, place) {
    checker.list(step, 'lines', place, 2).forEach((line, i) => {
      const at = `${place} line ${i + 1}`;
      checker.card(line, at);
      if (isSet(line?.say)) checker.line(line.say, `${at} say`, step);
    });
  },

  trace(checker, { glyph }, place) {
    checker.words(glyph, `${place} glyph`);
  },

  read(checker, { passage }, place) {
    if (!passage) return;
    if (isSet(passage.title)) checker.words(passage.title, `${place} title`);
    checker.entries(passage.lines, 'lines', `${place} passage`, 1).forEach((line, i) => {
      checker.words(line, `${place} passage line ${i + 1}`);
    });
    if (!passage.source) {
      checker.report.error(place, 'passage needs source: "original", or where it is free to use from');
    }
  },

  answer(checker, step, place) {
    const { report } = checker;
    const { kind, accept, reply, replies } = step;
    checker.list(step, 'accept', place, 1);
    if (!['number', 'text', undefined].includes(kind)) report.error(place, 'kind must be number or text');
    if (kind !== 'text' && !accept?.every(answer => typeof answer === 'number')) {
      report.error(place, 'a number answer accepts numbers');
    }
    replies?.forEach((entry, i) => {
      if (!isSet(entry.when)) report.error(place, `reply ${i + 1} needs "when"`);
      checker.line(entry.reply, `${place} reply ${i + 1}`, step);
    });
    if (!reply && !replies) report.error(place, NEEDS_REPLY);
  },

  explore({ lesson, report }, { model }, place) {
    if (!lesson.models?.[model!]) report.error(place, `describe the model "${model}" under "models"`);
  },
};

function needsReply({ report }: LessonChecker, { reply }: StepSource, place: string): void {
  if (!isSet(reply)) report.error(place, NEEDS_REPLY);
}
