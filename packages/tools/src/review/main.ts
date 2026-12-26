// The page for looking through all lessons of a grade: a list, and the player with arrows under it.
import { otherLang, type Lang } from '@kopila/core';
import { drawThing } from '@kopila/player/drawings';
import { ICONS } from '@kopila/player/icons';
import { playSteps } from '@kopila/player/steps';
import type { ReviewData, ReviewLesson } from './data.ts';
import { SUBJECT_ORDER, TEXTS } from './texts.ts';

const DOKO_LESSON = 'g1-maths-07-doko';

const data = (window as unknown as { LESSONS: ReviewData }).LESSONS;
const find = <T extends HTMLElement = HTMLElement>(id: string) => document.getElementById(id) as T;
const escapeHtml = (text: string) => text.replace(/[&<>"]/g, letter => `&#${letter.charCodeAt(0)};`);

let lang: Lang = 'en';
/** The lessons that were opened on this device. */
let seen: Record<string, number> = {};
let playing: ReturnType<typeof playSteps> | null = null;

function remember(): void {
  try {
    localStorage.setItem('review-lang', lang);
    localStorage.setItem('review-seen', JSON.stringify(seen));
  } catch {
    // The page works without a memory.
  }
}

function recall(): void {
  try {
    lang = localStorage.getItem('review-lang') === 'ne' ? 'ne' : 'en';
    seen = JSON.parse(localStorage.getItem('review-seen') ?? '{}') ?? {};
  } catch {
    // The page works without a memory.
  }
}

// ---- the list

function pictureOf(id: string): string {
  const { drawn, svg } = data.pics[id];
  return drawn ? drawThing(id, 0) : `<svg viewBox="0 0 100 100" aria-hidden="true">${svg}</svg>`;
}

type Entry = { id: string; html: string };

function entryOf({ lesson, face }: ReviewLesson): Entry {
  const other = otherLang(lang);
  const html =
    `<a class="les${seen[lesson.id] ? ' seen' : ''}" href="#${lesson.id}"><span class="im">${pictureOf(face)}</span>` +
    `<span><b lang="${lang}">${escapeHtml(lesson.title[lang])}</b>` +
    `<span lang="${other}">${escapeHtml(lesson.title[other])}</span></span></a>`;
  return { id: lesson.id, html };
}

/** The doko lesson has its own page. */
function dokoEntry(): Entry {
  const { doko, dokoNote } = TEXTS[lang];
  const html =
    `<a class="les" href="${data.dokoAddress}" target="_blank" rel="noopener"><span class="im">${drawThing('chick', 0)}</span>` +
    `<span><b>${doko}</b><span>${dokoNote}</span></span></a>`;
  return { id: DOKO_LESSON, html };
}

function drawList(): void {
  document.documentElement.lang = lang;
  find('about').textContent = TEXTS[lang].about;
  for (const choice of document.querySelectorAll<HTMLElement>('.pickl button')) {
    choice.setAttribute('aria-pressed', String(choice.dataset.l === lang));
  }
  const subjects = [...new Set(data.lessons.map(lesson => lesson.subject))];
  subjects.sort((a, b) => SUBJECT_ORDER.indexOf(a) - SUBJECT_ORDER.indexOf(b));
  find('nav').innerHTML = subjects
    .map(subject => {
      const lessons = data.lessons.filter(lesson => lesson.subject === subject);
      const { subjectTitle } = lessons[0];
      const title = subjectTitle[lang] || subjectTitle[otherLang(lang)] || subject;
      const entries = lessons.map(entryOf);
      if (subject === 'maths' && data.dokoAddress) entries.push(dokoEntry());
      entries.sort((a, b) => (a.id < b.id ? -1 : 1));
      const list = entries.map(entry => entry.html).join('');
      const count = `<small>${entries.length}</small>`;
      return `<section><h2>${escapeHtml(title)}${count}</h2><div class="list">${list}</div></section>`;
    })
    .join('');
}

// ---- the player

function showPlayer(isOpen: boolean): void {
  find('stagebox').hidden = find('rail').hidden = !isOpen;
  find('menu').hidden = isOpen;
}

function closeLesson(): void {
  playing?.close();
  playing = null;
  showPlayer(false);
  drawList();
}

function openLesson(id: string): void {
  const index = data.lessons.findIndex(({ lesson }) => lesson.id === id);
  const entry = data.lessons[index];
  if (!entry) return closeLesson();
  playing?.close();
  showPlayer(true);
  seen[id] = 1;
  remember();

  const { lesson, people, pics } = entry;
  const { ui, digits, settings, guideSize } = data;
  const after = data.lessons[index + 1]?.lesson;
  let step = 0;
  const drawRail = () => {
    const isLast = step === lesson.steps.length - 1;
    const previous = find<HTMLButtonElement>('prev');
    const next = find<HTMLButtonElement>('next');
    find('where').textContent = `${TEXTS[lang].step(step + 1, lesson.steps.length)} · ${lesson.title[lang]}`;
    previous.disabled = step === 0;
    next.disabled = isLast && !after;
    next.setAttribute('aria-label', isLast ? 'Next lesson' : 'Next step');
    previous.onclick = () => playing?.go(step - 1);
    next.onclick = () => {
      if (isLast) location.hash = after!.id;
      else playing?.go(step + 1);
    };
  };

  const boot = {
    lesson: { ...lesson, ui, digits },
    pics: Object.fromEntries(pics.map(picture => [picture, data.pics[picture]])),
    people,
    settings,
    guideSize,
    clips: {},
    voiceIsAI: false,
    lang,
  };
  playing = playSteps(
    boot,
    find('stagebox'),
    message => {
      if (message.type === 'leave') location.hash = '';
      if (message.type !== 'lang') return;
      lang = message.lang;
      remember();
      drawRail();
    },
    {
      startsNow: true,
      isHosted: true,
      onStep: i => {
        step = i;
        drawRail();
      },
    },
  );
  drawRail();
}

function route(): void {
  const id = location.hash.slice(1);
  if (id) openLesson(id);
  else closeLesson();
}

recall();
find('prev').innerHTML = find('next').innerHTML = ICONS.up;
document.querySelector<HTMLElement>('.pickl')!.onclick = event => {
  const choice = (event.target as Element).closest<HTMLElement>('[data-l]');
  if (!choice) return;
  lang = choice.dataset.l as Lang;
  remember();
  drawList();
};
addEventListener('hashchange', route);
route();
