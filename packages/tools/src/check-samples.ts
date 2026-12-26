// Checks packages/content/samples: short lessons in the earlier format, which the app still plays.
import { relative } from 'node:path';
import { ART } from '@kopila/content/art/art.ts';
import { inContent, jsonFilesIn, readJson } from '@kopila/content/files';
import { LANGS, type Both } from '@kopila/core';

type Sample = {
  title: Both;
  goal: Both;
  end: Both;
  numbers: number[];
  rounds: { type: string; say: Both; item: string; n: number; choices?: number[]; tray?: number }[];
};

const LARGEST_TRAY = 6;
const isWhole = (n: unknown, least: number, most: number) =>
  Number.isInteger(n) && Number(n) >= least && Number(n) <= most;

function problemsIn(sample: Sample): string[] {
  const problems: string[] = [];
  const needsBoth = (text: Both | undefined, what: string) => {
    for (const lang of LANGS) if (!text?.[lang]?.trim()) problems.push(`${what} needs "${lang}" text`);
  };
  needsBoth(sample.title, 'title');
  needsBoth(sample.goal, 'goal');
  needsBoth(sample.end, 'end');
  const { numbers = [], rounds = [] } = sample;
  if (!numbers.length || !numbers.every(n => isWhole(n, 0, 9))) problems.push('numbers must list digits from 0 to 9');
  if (!rounds.length) problems.push('needs at least one round');
  rounds.forEach(({ type, say, item, n, choices, tray }, i) => {
    const place = `round ${i + 1}`;
    needsBoth(say, `${place} say`);
    if (!Object.hasOwn(ART, item)) problems.push(`${place}: no artwork called "${item}"`);
    if (!isWhole(n, 1, 9)) problems.push(`${place}: n must be 1 to 9`);
    if (type === 'howmany') {
      if (!choices?.includes(n)) problems.push(`${place}: choices must include ${n}`);
    } else if (type === 'give') {
      if (!isWhole(tray, n, LARGEST_TRAY)) problems.push(`${place}: tray must be from ${n} to ${LARGEST_TRAY}`);
    } else if (type !== 'count') problems.push(`${place}: unknown type "${type}"`);
  });
  return problems;
}

/** Prints what it finds, and returns the number of errors. */
export function checkSamples(): number {
  let errors = 0;
  for (const file of jsonFilesIn(inContent('samples'))) {
    let problems: string[];
    try {
      problems = problemsIn(readJson<Sample>(file));
    } catch (error) {
      problems = [(error as Error).message];
    }
    for (const problem of problems) console.log(`ERROR ${relative(process.cwd(), file)}: ${problem}`);
    errors += problems.length;
  }
  return errors;
}
