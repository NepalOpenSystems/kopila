// The reusable model is in collections.yaml. Only this optional example reads the learning app.
import { copyFileSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { parse } from 'yaml';
import { validateSeed, type SeedCollection, type SeedContentEntry, type SeedFile } from 'emdash/seed';
import type { Course } from '../../../packages/core/src/curriculum.ts';
import type { Lesson } from '../../../packages/core/src/lesson.ts';
import type { Lang } from '../../../packages/core/src/text.ts';
import type { Plan } from '../../../packages/tools/src/grade-9/schema.ts';

const here = import.meta.dirname;
const app = join(here, '../../../packages/content');
const read = (path: string) => readFileSync(path, 'utf8');
const yaml = <T>(name: string): T => parse(read(join(here, name)));
const json = <T>(path: string): T => JSON.parse(read(join(app, path)));
const check = process.argv.includes('--check');
const schemaOnly = process.argv.includes('--schema-only');
const seed: SeedFile = {
  $schema: 'https://emdashcms.com/seed.schema.json',
  version: '1',
  meta: { name: 'Kopila Studio', description: 'Learning content and media production' },
  settings: { title: 'Kopila Studio' },
  collections: yaml<SeedCollection[]>('collections.yaml').map((collection, index) => ({
    routable: false,
    sortOrder: index + 1,
    supports: ['drafts', 'revisions', 'search'],
    ...collection,
  })),
};

function entry(id: string, data: Record<string, unknown>): SeedContentEntry {
  return { id, slug: id, status: 'draft', data };
}

const ref = (id: string) => '$ref:' + id;

function pilot() {
  const config = yaml<{
    curriculum: { id: string; title: string; summary: string; audience: string; source: string };
    grade: number; subject: string; module: string; languages: Lang[]; duration_seconds: number;
  }>('pilot.yaml');
  const { id, ...curriculum } = config.curriculum;
  const { grade, subject, languages } = config;
  const language = languages[0];
  const courseId = 'g' + grade + '-' + subject;
  const course = json<Course>(`curriculum/grade-${grade}/${subject}.json`);
  const chapter = course.chapters.find(ch => ch.id === config.module);
  if (!chapter) throw Error('Unknown example module ' + config.module);
  const base = `grade-${grade}/${subject}/${chapter.id}`;
  const plan: Plan = parse(read(join(app, 'authoring', base, 'chapter.yaml')));
  const lesson = json<Lesson>(`lessons/${base}.json`);
  if (!lesson.video || lesson.chapterId !== plan.chapterId) throw Error('Expected a matching lesson with a video');
  // An unresolved forward reference would otherwise be skipped when EmDash applies the seed.
  const seen = new Set<string>();
  for (const item of plan.lessons) {
    if (item.prerequisites.some(key => !seen.has(key))) throw Error('Order prerequisites before ' + item.id);
    seen.add(item.id);
  }
  if (!seen.has(lesson.id)) throw Error('No planned lesson for ' + lesson.id);
  const { asset, segments } = lesson.video;
  const { roles } = json<{ roles: Record<string, string> }>('cast/cast.json');
  const scripts = languages.map(lang => {
    const cues = segments.flatMap(s => s.captions.map(c => ({ at: c.at, text: c[lang] })));
    return entry(asset + '-' + lang, {
      title: lesson.title[lang], language: lang, kind: 'captions', stage: 'drafting',
      summary: lesson.goal[lang], lesson: ref(lesson.id), cues, body: cues.map(c => c.text).join('\n'),
    });
  });

  // EmDash resolves seed references in insertion order. Link only to earlier entries.
  return {
    curricula: [entry(id, { ...curriculum, language })],
    courses: [entry(courseId, {
      curriculum: ref(id), title: course.title[language], language, audience: curriculum.audience, summary: course.source,
    })],
    modules: [entry('module-' + chapter.id, {
      title: chapter.title[language], course: ref(courseId), position: course.chapters.indexOf(chapter) + 1,
      language, scope_reviewed: plan.scopeReviewed,
    })],
    lessons: plan.lessons.map((item, i) => entry(item.id, {
      module: ref('module-' + chapter.id), language, position: i + 1, prerequisites: item.prerequisites.map(ref),
      title: item.goal, summary: item.goal, stage: 'planned',
      ...(item.id === lesson.id && {
        title: lesson.title[language], summary: lesson.goal[language], stage: 'drafting', minutes: lesson.minutes,
        body: [lesson.grownups.idea[language], lesson.grownups.tryIt[language]].join('\n\n'),
        activities: lesson.steps,
      }),
    })),
    characters: Object.entries(roles).map(([role, character]) => {
      const person = json<{ name: Record<Lang, string>; about: string; voice?: { voice: string; personality: string[] } }>(
        'cast/' + character + '/character.json',
      );
      return entry('character-' + character, {
        title: person.name[language], role, summary: person.about,
        voice: person.voice?.voice, direction: person.voice?.personality.join('\n'),
      });
    }),
    scripts,
    videos: [entry(asset, {
      title: lesson.title[language], summary: lesson.goal[language], stage: 'review', asset_key: asset,
      duration_seconds: config.duration_seconds, lesson: ref(lesson.id), script: ref(scripts[0].id),
      translations: scripts.slice(1).map(script => ref(script.id)),
      timeline: segments.map(({ step, start }) => ({ step, start })),
      video: { $media: { file: 'assets/' + asset + '.mp4' } },
    })],
  };
}

if (!schemaOnly) seed.content = pilot();
const serialized = JSON.stringify(seed, null, 2) + '\n';
const result = validateSeed(JSON.parse(serialized));
if (!result.valid || result.warnings.length) throw Error([...result.errors, ...result.warnings].join('\n'));
const path = join(here, schemaOnly ? 'schema-only.json' : 'seed.json');
if (check) {
  if (read(path) !== serialized) throw Error('Stale seed. Run node content/generate.ts from apps/cms.');
} else {
  writeFileSync(path, serialized);
}
for (const project of seed.content?.videos ?? []) {
  const name = project.data.asset_key + '.mp4';
  const source = join(app, 'videos', name);
  if (check) readFileSync(source);
  else {
    mkdirSync(join(here, 'assets'), { recursive: true });
    copyFileSync(source, join(here, 'assets', name));
  }
}
