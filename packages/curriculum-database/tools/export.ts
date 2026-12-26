// Builds curriculum.json and curriculum.csv from the typed-in lists, and the data for the page in site/.
// Run from the top of the repository: npm run curriculum. It also hands the lists to the app.
import { writeFileSync } from 'node:fs';
import { join } from 'node:path';
import gaps from './data/gaps.json' with { type: 'json' };
import { findProblems, readBooks, SOURCES, type Book } from './read-books.ts';

/** Nepali books whose English titles are printed by the CDC as well. */
const HAS_OFFICIAL_ENGLISH = ['ma7', 'ma8', 'sc8', 'ec9'];

const META = {
  name: 'Nepal curriculum database',
  generated: '2026-12-25',
  statuses: {
    official: 'Read from a document on the Curriculum Development Centre (CDC) site',
    mirror: 'Read from a CDC document hosted on another website',
    check: 'From an education website, or incomplete. Check against the CDC document before use',
  },
  grades: '0 is early childhood',
  titleOrigin:
    'source: printed in the source. translation: written by Claude, needs a fluent check. none: the source is English only',
  note: 'A draft replacement national curriculum framework was reported in December 2026. It was not approved and had no start date, so every entry follows the curriculum named beside it.',
};

/** Where the titles come from in each language: the source itself, or a translation. */
function titleOrigin({ font, source, chapters }: Book) {
  if (font !== 'english') return { ne: 'source', en: HAS_OFFICIAL_ENGLISH.includes(source) ? 'source' : 'translation' };
  return { ne: chapters.some(chapter => chapter.title.ne) ? 'translation' : 'none', en: 'source' };
}

const describe = (book: Book) => ({
  id: book.id,
  grade: book.grade,
  subject: book.subject,
  title: book.title,
  status: SOURCES[book.source].level,
  curriculum: SOURCES[book.source].curriculum,
  source: book.source,
  hoursSource: book.hoursSource,
  titleOrigin: titleOrigin(book),
  chapters: book.chapters.map(({ id, number, title, genre, page, hours, topics }) => ({
    id,
    number,
    title,
    ...(genre ? { form: genre } : {}),
    page,
    hours,
    topics,
  })),
});
type Subject = ReturnType<typeof describe>;

const COLUMNS =
  'id grade subject level chapter_number topic_number title_ne title_en page hours status nepali_title_from english_title_from curriculum source_title source_edition source_url source_file';

function toCsv(subjects: Subject[]): string {
  const rows: (string | number | null)[][] = [COLUMNS.split(' ')];
  for (const {
    grade,
    title: { en: subject },
    source,
    status,
    titleOrigin: origin,
    curriculum,
    chapters,
  } of subjects) {
    const { title, edition, url, file } = SOURCES[source];
    const about = [status, origin.ne, origin.en, curriculum, title, edition, url, file];
    for (const chapter of chapters) {
      const { id, number, page, hours } = chapter;
      rows.push([id, grade, subject, 'chapter', number, '', chapter.title.ne, chapter.title.en, page, hours, ...about]);
      for (const topic of chapter.topics) {
        rows.push([
          topic.id,
          grade,
          subject,
          'topic',
          number,
          topic.number,
          topic.title.ne,
          topic.title.en,
          '',
          '',
          ...about,
        ]);
      }
    }
  }
  const cell = (value: string | number | null) => {
    const text = String(value ?? '');
    return /[",\r\n]/.test(text) ? `"${text.replaceAll('"', '""')}"` : text;
  };
  // The mark at the start tells Excel that the file is Unicode.
  return '\ufeff' + rows.map(row => row.map(cell).join(',') + '\r\n').join('');
}

const books = readBooks().sort((a, b) => a.grade - b.grade);
const problems = findProblems(books);
for (const problem of problems) console.error(problem);

const subjects = books.map(describe);
const used = new Set(books.flatMap(book => [book.source, book.hoursSource]));
const sources = Object.fromEntries(
  Object.entries(SOURCES)
    .filter(([id]) => used.has(id))
    .map(([id, source]) => [id, { id, ...source }]),
);
const about = { meta: META, sources, missing: gaps };
const here = (...path: string[]) => join(import.meta.dirname, ...path);
writeFileSync(here('../curriculum.json'), JSON.stringify({ ...about, subjects }, null, 1));
writeFileSync(here('../curriculum.csv'), toCsv(subjects));
writeFileSync(here('site/subjects.json'), `[\n${subjects.map(subject => JSON.stringify(subject)).join(',\n')}\n]\n`);
writeFileSync(here('site/info.json'), JSON.stringify(about, null, 1));

const chapters = subjects.flatMap(subject => subject.chapters);
const topics = chapters.flatMap(chapter => chapter.topics);
console.log(`${subjects.length} subjects, ${chapters.length} chapters, ${topics.length} topics`);
process.exitCode = problems.length ? 1 : 0;
