// Records what the characters say. With no options it only reports; nothing is sent anywhere.
//
//   npm run voices                                          what is missing or out of date
//   npm run voices -- --record --lesson g1-maths-07-doko    record what that lesson lacks, or whose words changed
//   npm run voices -- --record --all                        the same for every lesson
//   npm run voices -- --record --lesson ... --line ne/hello --best 4    record one line again, keep the clearest of 4
//
// Trying a better model, without touching the clips in use:
//   npm run voices -- --record --lesson g1-maths-07-doko --trial spring --model <model> [--voice <voice>]
//   npm run lesson -- g1-maths-07-doko /tmp/listen --voices voice-trials/spring       then open /tmp/listen/index.html
//   npm run voices -- --keep spring                         puts the trial's clips in place of the old ones
// To move for good, change "model" in packages/content/config/voice.json, then:
//   npm run voices -- --record --all --outdated
//
// Also: --only ne|en   --character juna   --takes 4 (tries for each line)   --dry (list, record nothing)
// The words and acting notes are in the lessons and shared/lines.json, the personality in cast/, all in packages/content.
// Recording needs ffmpeg, and the provider's key in the environment. If a proxy adds the key, set NODE_USE_ENV_PROXY=1
// and any placeholder key. A take is refused unless it has exactly the script's words, but a fluent speaker should
// still listen before children do.
import { existsSync, mkdirSync } from 'node:fs';
import { join } from 'node:path';
import { inContent, lessonFiles, loadVoiceSettings, loadWorld, readLesson } from '@kopila/content/files';
import { clipsOf, type Speech } from '@kopila/core';
import { readBooks, TRIALS, VOICES, writeBook } from './clip-books.ts';
import { has, option, stop } from './command.ts';
import { hasSameWords, mishearing } from './voices/compare.ts';
import { directionFor, type Direction } from './voices/direction.ts';
import { keepTrial } from './voices/keep-trial.ts';
import { KeyRefused, PROVIDERS, type Take } from './voices/providers/index.ts';
import { hasFfmpeg, saveClip } from './voices/sound.ts';

const RECORD_AT_ONCE = 8;
const DEFAULT_TAKES = 4;
const SETTINGS = 'packages/content/config/voice.json';

type State = 'silent' | 'missing' | 'words changed' | 'outdated' | 'fine';
type Job = { speech: Speech; direction?: Direction; state: State };

const world = loadWorld();
const settings = loadVoiceSettings();
const trial = option('trial');
const folder = trial ? join(TRIALS, trial) : VOICES;
const books = readBooks(folder);

// ---- every line that the chosen lessons can ask for

const onlyLesson = option('lesson');
const isExample = (file: string) => file.startsWith(inContent('lessons/examples'));
const lessons = lessonFiles()
  .filter(file => !isExample(file))
  .map(readLesson)
  .filter(lesson => (!onlyLesson || lesson.id === onlyLesson) && lesson.grade <= settings.speakUpToGrade);
if (onlyLesson && !lessons.length) {
  stop(
    `No lesson called ${onlyLesson} in the grades that are spoken aloud (up to ${settings.speakUpToGrade}, set in ${SETTINGS})`,
  );
}
const lines = new Map<string, Speech>();
for (const speech of lessons.flatMap(lesson => clipsOf(lesson, world))) lines.set(placeOf(speech), speech);

const onlyLines = (option('line') ?? '').split(',').filter(Boolean);
for (const key of onlyLines) if (![...lines.values()].some(speech => speech.key === key)) stop(`No line called ${key}`);

const onlyLang = option('only');
const onlyCharacter = option('character');
const jobs: Job[] = [...lines.values()]
  .filter(speech => !onlyLang || speech.lang === onlyLang)
  .filter(speech => !onlyCharacter || speech.character === onlyCharacter)
  .filter(speech => !onlyLines.length || onlyLines.includes(speech.key))
  .map(speech => {
    const direction = directionFor(speech, world, settings);
    return { speech, direction, state: stateOf(speech, direction) };
  });

function placeOf({ character, home, name }: Speech): string {
  return `${character}/${home}/${name}`;
}

function stateOf(speech: Speech, direction?: Direction): State {
  if (!direction) return 'silent';
  const clip = books[`${speech.character}/${speech.home}`]?.[speech.name];
  if (!clip || !existsSync(join(folder, `${placeOf(speech)}.mp3`))) return 'missing';
  if (clip.text !== speech.text) return 'words changed';
  const isSame = (['provider', 'model', 'voice', 'brief'] as const).every(field => clip[field] === direction[field]);
  return isSame ? 'fine' : 'outdated';
}

// ---- the parts of the command

function report(): void {
  const counts: Record<string, Partial<Record<State, number>>> = {};
  for (const { speech, state } of jobs) {
    const count = (counts[speech.character] ??= {});
    count[state] = (count[state] ?? 0) + 1;
  }
  console.log(`${lessons.length} lesson(s), ${jobs.length} spoken line(s)${trial ? `, trial "${trial}"` : ''}`);
  for (const [character, states] of Object.entries(counts)) {
    const parts = Object.entries(states).map(([state, count]) => `${count} ${state}`);
    console.log(`  ${character}: ${parts.join(', ')}`);
  }
}

function needsRecording({ state }: Job): boolean {
  if (state === 'silent') return false;
  if (onlyLines.length || state === 'missing' || state === 'words changed') return true;
  return state === 'outdated' && has('outdated');
}

/** A draft character's lines wait until somebody asks for that character by name. */
const isDraft = ({ speech: { character } }: Job) =>
  world.cast[character].status === 'draft' && character !== onlyCharacter;

function checkProviders(todo: Job[]): void {
  for (const name of new Set(todo.map(job => job.direction!.provider))) {
    const provider = PROVIDERS[name];
    if (!provider) stop(`No provider called ${name}. There is ${Object.keys(PROVIDERS).join(', ')}`);
    if (!process.env[provider.needs]) stop(`Set ${provider.needs} in the environment first.`);
  }
  if (!hasFfmpeg()) stop('Install ffmpeg first.');
}

const best = Number(option('best') ?? 1);
const mostTakes = Number(option('takes') ?? DEFAULT_TAKES) * best;

/** Asks for takes until enough of them have the right words, and returns the clearest. */
async function findTake({ text, lang }: Speech, direction: Direction): Promise<Take> {
  const provider = PROVIDERS[direction.provider];
  const good: (Take & { mistakes: number })[] = [];
  let lastSaid = '';
  for (let takes = 0; takes < mostTakes && good.length < best; takes++) {
    const take = await provider.speak({ ...direction, text });
    lastSaid = take.said;
    if (!hasSameWords(take.said, text)) continue;
    let mistakes = 0;
    if (best > 1) {
      const heard = await provider.hear({ model: settings.checker, lang, wav: take.wav });
      mistakes = heard === undefined ? 1 : mishearing(text, heard);
    }
    good.push({ ...take, mistakes });
  }
  if (!good.length) throw new Error(`the words were wrong in every take, last one: ${lastSaid}`);
  return good.sort((a, b) => a.mistakes - b.mistakes)[0];
}

async function record({ speech, direction }: Job): Promise<void> {
  const { provider, model, voice, brief } = direction!;
  const { wav } = await findTake(speech, direction!);
  const key = `${speech.character}/${speech.home}`;
  mkdirSync(join(folder, key), { recursive: true });
  saveClip(wav, join(folder, `${placeOf(speech)}.mp3`), settings);
  const recorded = new Date().toISOString().slice(0, 10);
  const book = (books[key] ??= {});
  book[speech.name] = { text: speech.text, act: speech.act, provider, model, voice, brief, recorded };
  writeBook(key, book, folder);
}

/** Records all of them, several at once. Returns how many failed. */
async function recordAll(todo: Job[]): Promise<number> {
  let done = 0;
  let failed = 0;
  const recordNext = async () => {
    for (let job = todo.shift(); job; job = todo.shift()) {
      const name = `${job.speech.character} ${job.speech.key}`;
      try {
        await record(job);
        done++;
        console.log(`ok   ${name}`);
      } catch (error) {
        failed++;
        console.error(`FAIL ${name}: ${(error as Error).message}`);
        if (error instanceof KeyRefused) process.exit(1);
      }
    }
  };
  await Promise.all(Array.from({ length: RECORD_AT_ONCE }, recordNext));
  console.log(`${done} recorded, ${failed} failed`);
  return failed;
}

async function main(): Promise<void> {
  if (has('keep')) {
    const kept = keepTrial(option('keep') ?? '');
    if (kept === undefined) stop('There is no such trial');
    console.log(
      `${kept} clips are now in use. To record new lines the same way, put the trial's model in ${SETTINGS}.`,
    );
    return;
  }
  report();
  if (!has('record')) {
    console.log(
      '\n"words changed" clips are never played. "outdated" clips still play: their model, voice, personality or acting note has changed since.',
    );
    return;
  }
  if (!onlyLesson && !has('all')) stop('\nSay which: --lesson <id>, or --all');

  const needed = jobs.filter(needsRecording);
  const todo = needed.filter(job => !isDraft(job));
  const waiting = needed.length - todo.length;
  if (waiting) {
    console.log(
      `${waiting} lines wait, because their character is still a draft in packages/content/cast (name one with --character to record it anyway)`,
    );
  }
  console.log(`\n${todo.length} to record`);
  if (has('dry')) {
    for (const { speech } of todo) console.log(`${speech.character}\t${speech.key}\t${speech.text}\t(${speech.act})`);
    return;
  }
  if (!todo.length) return;
  checkProviders(todo);
  if (await recordAll(todo)) process.exitCode = 1;
}

await main();
