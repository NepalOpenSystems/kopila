import { existsSync, mkdirSync, readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { basename, dirname, join, relative } from 'node:path';
import { inContent, lessonFiles, loadWorld } from '@kopila/content/files';
import type { Course, Lesson } from '@kopila/core';
import { z } from 'zod';
import { checkLesson } from '../lesson-checks/index.ts';
import { chapterSchema, lessonSchema, type Plan } from './schema.ts';
import { parseYaml, validatePlans } from './validate.ts';

const root = inContent('authoring/grade-9');
const json = (data: unknown) => JSON.stringify(data, null, 2) + '\n';

export function compile(courses: Course[]) {
  const plans: Plan[] = [];
  const lessons: Lesson[] = [];
  const outputs = new Map<string, string>();
  const world = loadWorld();
  const subjects = new Map(courses.flatMap(c => c.chapters.map(ch => [ch.id, c.subject] as const)));
  for (const [name, schema] of Object.entries({ chapter: chapterSchema, lesson: lessonSchema })) {
    outputs.set(join(root, 'schemas', name + '.schema.json'),
      json(z.toJSONSchema(schema, { target: 'draft-7', reused: 'ref' })));
  }
  for (const entry of readdirSync(root, { recursive: true, withFileTypes: true })) {
    if (!entry.isFile()) continue;
    const file = join(entry.parentPath, entry.name);
    if (outputs.has(file) || entry.name.startsWith('.')) continue;
    if (!/\.ya?ml$/.test(file)) throw Error('Expected YAML in ' + file);
    const name = basename(file).replace(/\.ya?ml$/, '');
    const source = readFileSync(file, 'utf8');
    try {
      if (name === 'chapter') {
        const plan = parseYaml(source, chapterSchema);
        const subject = subjects.get(plan.chapterId);
        if (!subject || dirname(file) !== join(root, subject, plan.chapterId)) {
          throw Error('Check chapter ID and subject folder for ' + plan.chapterId);
        }
        plans.push(plan);
      } else {
        const lesson = parseYaml(source, lessonSchema);
        if (lesson.id !== name || subjects.get(lesson.chapterId) !== lesson.subject ||
            dirname(file) !== join(root, lesson.subject, lesson.chapterId)) {
          throw Error('Check lesson filename, subject and chapter ID for ' + lesson.id);
        }
        const out = inContent('lessons/grade-9', lesson.subject, name + '.json');
        if (lesson.video && !existsSync(inContent('videos', lesson.video.asset + '.mp4'))) {
          throw Error('Missing MP4 for ' + lesson.video.asset);
        }
        const report = checkLesson(lesson, out, world);
        if (report.errors.length) throw Error(report.errors.join('\n'));
        lessons.push(lesson);
        outputs.set(out, json(lesson));
      }
    } catch (error) {
      throw Error(relative(process.cwd(), file) + '\n' + (error as Error).message);
    }
  }
  validatePlans(plans, lessons, new Set(subjects.keys()));
  for (const file of lessonFiles('grade-9')) {
    if (!outputs.has(file)) throw Error('Orphaned JSON. Restore its YAML source or remove ' + file);
  }
  return { lessons, plans, outputs };
}

export function publish(outputs: Map<string, string>, check: boolean) {
  const stale: string[] = [];
  for (const [file, content] of outputs) {
    if (existsSync(file) && readFileSync(file, 'utf8') === content) continue;
    if (check) stale.push(relative(process.cwd(), file));
    else {
      mkdirSync(dirname(file), { recursive: true });
      writeFileSync(file, content);
    }
  }
  if (stale.length) throw Error('Run npm run progress to refresh\n' + stale.join('\n'));
}
