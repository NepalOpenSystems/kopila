// Reads the chapter lists in src/*.txt. Each list begins with a line such as
//   @ 4 maths preeti s:ma4          grade, subject, how the Nepali is typed, and the source in data/sources.json
// and goes on with chapters and topics:
//   U <title> => <page> | <title in the other language> | <hours, or the kind of text>
//   T <title> => <title in the other language>
//   # <title>;<hours>;<topic>~<topic> | <title>;...       chapters that have English titles only
import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import sourceList from './data/sources.json' with { type: 'json' };
import subjectNames from './data/subjects.json' with { type: 'json' };
import { fromPreeti } from './preeti.ts';

export type Title = { ne: string | null; en: string | null };
export type Topic = { id: string; number: number; title: Title };
export type Chapter = Topic & { genre: string | null; page: number | null; hours: number | null; topics: Topic[] };
export type Status = 'official' | 'mirror' | 'check';
export type Source = {
  title: string;
  url: string;
  edition: string;
  level: Status;
  curriculum: string;
  note: string;
  file: string | null;
};
export type Book = {
  id: string;
  grade: number;
  subject: string;
  title: Title;
  /** How the Nepali in the source text is typed, or "english" when the source is in English. */
  font: string;
  source: string;
  hoursSource: string | null;
  chapters: Chapter[];
};

export const SOURCES = sourceList as Record<string, Source>;
const SUBJECTS: Record<string, { ne: string; en: string }> = subjectNames;

/** Social Studies has another name in the higher grades. */
function subjectTitle(subject: string, grade: number): Title {
  if (subject !== 'social' || grade < 9) return SUBJECTS[subject];
  if (grade < 11) return { ne: 'सामाजिक अध्ययन', en: 'Social Studies' };
  return { ne: 'सामाजिक अध्ययन तथा जीवनोपयोगी शिक्षा', en: 'Social Studies and Life Skills' };
}

const twoDigits = (n: number) => String(n).padStart(2, '0');
const numberOr = (text: string | undefined) => (text ? Number(text) : null);

export function readBooks(): Book[] {
  const folder = join(import.meta.dirname, 'src');
  const books: Book[] = [];
  for (const file of readdirSync(folder).sort()) {
    const lines = readFileSync(join(folder, file), 'utf8').split('\n');
    lines.forEach((line, i) => {
      if (!line.trim()) return;
      try {
        if (line.startsWith('@')) books.push(readHeader(line));
        else readLine(line, books[books.length - 1]);
      } catch (error) {
        throw new Error(`${file}, line ${i + 1}: ${(error as Error).message}`);
      }
    });
  }
  return books;
}

function readHeader(line: string): Book {
  const [, gradeText, subject, font, source, hours] = line.trim().split(/\s+/);
  const grade = Number(gradeText);
  return {
    id: grade ? `g${grade}-${subject}` : 'ecd',
    grade,
    subject,
    title: subjectTitle(subject, grade),
    font,
    source: source.slice(2),
    hoursSource: hours ? hours.slice(4) : null,
    chapters: [],
  };
}

function readLine(line: string, book: Book): void {
  const isEnglish = book.font === 'english';
  const nepali = (text: string) => (book.font === 'preeti' ? fromPreeti(text) : text.trim());
  const [first, ...others] = line.slice(2).split(' =>');
  const title = first.trim();
  const rest = others.join(' =>');

  if (line.startsWith('#')) {
    for (const entry of line.slice(2).split('|')) {
      const [en, hours = '', topics = ''] = entry.split(';');
      addChapter(book, { title: { ne: null, en }, genre: null, page: null, hours: numberOr(hours) });
      for (const topic of topics.split('~').filter(Boolean)) addTopic(book, { ne: null, en: topic });
    }
  } else if (line.startsWith('U')) {
    const [page, other, extra] = rest.split(/\s\|/).map(part => part.trim());
    addChapter(book, {
      title: isEnglish ? { ne: other ? fromPreeti(other) : null, en: title } : { ne: nepali(title), en: other || null },
      genre: !isEnglish && extra ? nepali(extra) : null,
      page: numberOr(page),
      hours: isEnglish ? numberOr(extra) : null,
    });
  } else {
    const other = rest.trim();
    addTopic(book, isEnglish ? { ne: other ? fromPreeti(other) : null, en: title } : { ne: nepali(title), en: other });
  }
}

function addChapter(book: Book, chapter: Omit<Chapter, 'id' | 'number' | 'topics'>): void {
  const number = book.chapters.length + 1;
  book.chapters.push({ id: `${book.id}-${twoDigits(number)}`, number, ...chapter, topics: [] });
}

function addTopic(book: Book, title: Title): void {
  const chapter = book.chapters[book.chapters.length - 1];
  const number = chapter.topics.length + 1;
  chapter.topics.push({ id: `${chapter.id}-${twoDigits(number)}`, number, title });
}

/** Signs in an order that Nepali never has, or Latin letters, which mean that a title was read wrongly. */
const MISREAD = new RegExp('[\u0001-\u0008]|^[ािीुूृेैोौ्]| [ािीुूृेैोौ्]|्[ािीुूेैोौ]|[ािीुूेैोौ]{2}|््|[A-Za-z]');

export function findProblems(books: Book[]): string[] {
  const problems: string[] = [];
  const seen = new Set<string>();
  for (const book of books) {
    for (const entry of book.chapters.flatMap(chapter => [chapter, ...chapter.topics])) {
      if (seen.has(entry.id)) problems.push(`${entry.id} is used twice`);
      seen.add(entry.id);
      if (entry.title.ne && MISREAD.test(entry.title.ne)) problems.push(`${entry.id}: check "${entry.title.ne}"`);
      if (!entry.title.en) problems.push(`${entry.id} has no English title`);
    }
  }
  return problems;
}
