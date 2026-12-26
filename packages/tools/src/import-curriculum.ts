// Hands the lists of the curriculum database to the app, as packages/content/curriculum. `npm run curriculum` runs this.
// A title that the source gives in one language only keeps that one, and the app falls back to it.
import { mkdirSync, rmSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { inContent, readJson, repoFolder } from '@kopila/content/files';

type Title = { en: string | null; ne: string | null };
type Entry = { id: string; title: Title };
type Database = {
  sources: Record<string, { title: string; edition: string; url: string }>;
  subjects: {
    grade: number;
    subject: string;
    title: Title;
    status: string;
    source: string;
    chapters: (Entry & { topics: Entry[] })[];
  }[];
};

const titleOf = ({ en, ne }: Title) => ({ ...(en ? { en } : {}), ...(ne ? { ne } : {}) });
const entryOf = ({ id, title }: Entry) => ({ id, title: titleOf(title) });

const database = readJson<Database>(join(repoFolder, 'packages/curriculum-database/curriculum.json'));
const output = inContent('curriculum');
rmSync(output, { recursive: true, force: true });
for (const { grade, subject, title, status, source, chapters } of database.subjects) {
  const { title: book, edition, url } = database.sources[source];
  const list = {
    grade,
    subject,
    title: titleOf(title),
    status,
    source: [book, edition, url].filter(Boolean).join(', '),
    chapters: chapters.map(chapter => ({ ...entryOf(chapter), topics: chapter.topics.map(entryOf) })),
  };
  mkdirSync(join(output, `grade-${grade}`), { recursive: true });
  writeFileSync(join(output, `grade-${grade}`, `${subject}.json`), JSON.stringify(list, null, 1) + '\n');
}
console.log(`${database.subjects.length} lists in packages/content/curriculum`);
