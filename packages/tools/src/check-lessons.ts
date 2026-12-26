// Checks lessons: npm run check:lessons -- [folder or file ...]     (default: packages/content/lessons)
// Errors must be fixed. Warnings are worth a look. "Wanted" lists what lessons ask for and nobody has made yet.
import { statSync } from 'node:fs';
import { relative, resolve } from 'node:path';
import { inContent, jsonFilesIn, loadWorld, readLesson } from '@kopila/content/files';
import { canPlay, type Lesson } from '@kopila/core';
import { isCommand } from './command.ts';
import { checkLesson } from './lesson-checks/index.ts';
import { Report } from './lesson-checks/report.ts';

/** Prints what it finds, and returns the number of errors. */
export function checkLessons(targets: string[]): number {
  const world = loadWorld();
  const files = targets
    .map(target => resolve(target))
    .flatMap(target => (statSync(target).isDirectory() ? jsonFilesIn(target) : [target]));
  const wanted = new Map<string, Set<string>>();
  const usedIds = new Map<string, string>();
  let errors = 0;
  let warnings = 0;
  let playable = 0;

  for (const file of files) {
    const { report, lesson } = checkFile(file);
    if (lesson?.id) {
      const other = usedIds.get(lesson.id);
      if (other) report.errors.push(`id "${lesson.id}" is also used by ${other}`);
      usedIds.set(lesson.id, file);
      for (const entry of report.wanted) wanted.set(entry, (wanted.get(entry) ?? new Set()).add(lesson.id));
    }
    const name = relative(process.cwd(), file);
    for (const message of report.errors) console.log(`ERROR ${name}: ${message}`);
    for (const message of report.warnings) console.log(`warn  ${name}: ${message}`);
    errors += report.errors.length;
    warnings += report.warnings.length;
    if (lesson && !report.errors.length && canPlay(lesson)) playable++;
  }

  if (wanted.size) console.log('\nWanted:');
  for (const [entry, lessons] of wanted) console.log(`  ${entry}  (${[...lessons].join(', ')})`);
  const found = `${files.length} lesson(s), ${errors} error(s), ${warnings} warning(s)`;
  console.log(`\n${found}. ${playable} can be played in the app today.`);
  return errors;

  function checkFile(file: string): { report: Report; lesson?: Lesson } {
    let lesson: Lesson | undefined;
    try {
      lesson = readLesson(file);
      return { lesson, report: checkLesson(lesson, file, world) };
    } catch (error) {
      const report = new Report();
      report.errors.push((error as Error).message);
      return { lesson, report };
    }
  }
}

if (isCommand(import.meta)) {
  const targets = process.argv.slice(2);
  process.exitCode = checkLessons(targets.length ? targets : [inContent('lessons')]) ? 1 : 0;
}
