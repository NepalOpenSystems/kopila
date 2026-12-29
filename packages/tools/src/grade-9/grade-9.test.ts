import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { inContent, loadWorld, readLesson } from '@kopila/content/files';
import { checkLesson } from '../lesson-checks/index.ts';
import { publish } from './compile.ts';
import { chapterSchema, lessonSchema } from './schema.ts';
import { chapterState, parseYaml, validatePlans } from './validate.ts';

const chapter = 'g9-maths-01';
const source = (name: string) => readFileSync(inContent('authoring/grade-9/maths', chapter, name + '.yaml'), 'utf8');
const output = inContent('lessons/grade-9/maths', chapter + '.json');
const chapters = new Set([chapter]);
const lesson = () => parseYaml(source(chapter), lessonSchema);
const plan = () => chapterSchema.parse({
  chapterId: chapter, scopeReviewed: false,
  lessons: [chapter, chapter + '-next'].map(id => ({
    id, goal: 'List members', video: 'planned', qa: false, assessment: 'pending', prerequisites: [],
  })),
});

test('Sets YAML retains the full app lesson including bilingual numeric choices', () => {
  const data = lesson();
  assert.deepEqual(data, readLesson(output));
  assert.deepEqual(checkLesson(data, output, loadWorld()).errors, []);
  assert.equal(parseYaml(source('chapter'), chapterSchema).chapterId, chapter);
});

test('reject duplicate YAML keys, unknown fields, incorrect types and missing translations', () => {
  const yaml = source(chapter);
  for (const bad of [yaml + '\ngrade: 9', yaml + '\nunknown: true', yaml.replace('grade: 9', 'grade: "9"'),
    yaml.replace(/  ne: .+/, '  ne: ""'), yaml.replace('type: tell', 'type: video')]) {
    assert.throws(() => parseYaml(bad, lessonSchema));
  }
  assert.throws(() => parseYaml(source('chapter').replace(/video: .+/, 'video: done'), chapterSchema));
});

test('shared lesson validation catches missing right answers and feedback', () => {
  const data = lesson();
  const step = data.steps.find(s => s.type === 'choose')!;
  for (const option of step.options) {
    delete option.right;
    delete option.reply;
  }
  const messages = checkLesson(data, output, loadWorld()).errors.join(' ');
  assert.match(messages, /exactly one option/);
  assert.match(messages, /needs a reply/);
});

test('reject unknown chapters, duplicates, orphan lessons and invalid prerequisite graphs', () => {
  const p = plan();
  const check = () => validatePlans([p], [], chapters);
  assert.throws(() => validatePlans([p], [], new Set()), /Unknown chapter/);
  assert.throws(() => validatePlans([], [lesson()], chapters), /Missing chapter plan/);
  assert.throws(() => validatePlans([p], [lesson(), lesson()], chapters), /Duplicate lesson/);
  p.lessons[0].prerequisites = ['g9-maths-unknown'];
  assert.throws(check, /Unknown prerequisite/);
  p.lessons[0].prerequisites = [p.lessons[1].id];
  p.lessons[1].prerequisites = [p.lessons[0].id];
  assert.throws(check, /Circular/);
  p.lessons.push(p.lessons[0]);
  assert.throws(check, /Duplicate planned/);
});

test('QA requires approval, an independent check and a verified video with an asset ID', () => {
  const p = plan();
  const data = lesson();
  data.review = 'draft';
  const check = () => validatePlans([p], [data], chapters);
  p.lessons[0].asset = data.video!.asset;
  p.lessons[0].video = 'recorded';
  const item = p.lessons[0];
  item.qa = true;
  assert.throws(check, /QA requires/);
  item.video = 'verified';
  delete item.asset;
  assert.throws(check, /Missing video asset/);
  item.asset = data.video!.asset;
  item.assessment = 'verified';
  data.review = 'approved';
  check();
  for (const step of data.steps) step.check = false;
  assert.throws(check, /independent task/);
});

test('check mode detects stale outputs without writing', () => {
  const original = readFileSync(output, 'utf8');
  assert.throws(() => publish(new Map([[output, 'stale']]), true), /refresh/);
  assert.equal(readFileSync(output, 'utf8'), original);
});

test('a chapter needs scope review and QA on every planned lesson', () => {
  const p = plan();
  assert.equal(chapterState(), 'Remaining');
  assert.equal(chapterState(p), 'Ongoing');
  p.lessons.forEach(item => item.qa = true);
  assert.equal(chapterState(p), 'Ongoing');
  p.scopeReviewed = true;
  assert.equal(chapterState(p), 'Done');
  p.lessons[1].qa = false;
  assert.equal(chapterState(p), 'Ongoing');
});

test('Union video segments match lesson order and cannot cross a question boundary', () => {
  const data = lesson();
  const planned = parseYaml(source('chapter'), chapterSchema);
  const check = () => validatePlans([planned], [data], chapters);
  check();
  const [intro, example, recap] = data.video!.segments;
  assert.deepEqual([intro.start, example.start, recap.start], [0, 10, 30]);
  const original = example.step;
  example.step = 'absent';
  assert.throws(check, /video step/);
  example.step = intro.step;
  assert.throws(check, /video step/);
  example.step = original;
  intro.captions.at(-1)!.at = example.start;
  assert.throws(check, /timestamps/);
});
