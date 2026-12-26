// The words and icons on the parts that both players have: the top bar, the first screen and the last one.
import { otherLang, type Both, type ButtonTexts, type Lang } from '@kopila/core';
import { ICONS } from '../scene/icons.ts';
import { escapeHtml, type Find } from './page.ts';

/** Each language by its own name. */
export const LANGUAGE_NAMES: Both = { en: 'English', ne: 'नेपाली' };

export function labelScreen(find: Find, lang: Lang, texts: ButtonTexts, note: string): void {
  const other = otherLang(lang);
  document.documentElement.lang = lang;
  find('app').setAttribute('data-lang', lang);

  const label = (id: string, content: string, name: string, contentLang?: Lang) => {
    const node = find(id);
    node.innerHTML = `<span${contentLang ? ` lang="${contentLang}"` : ''}>${content}</span>`;
    node.setAttribute('aria-label', name);
  };
  label('home', ICONS.home, texts.home);
  label('say', ICONS.again, texts.say);
  label('lang', LANGUAGE_NAMES[other], texts.toOther, other);
  find('lang').lang = other;

  find('grownA').textContent = find('grownB').textContent = texts.grown;
  find('restart').textContent = texts.restart;
  find('note').textContent = note;
  find('again').innerHTML = `${ICONS.play}<span>${escapeHtml(texts.again)}</span>`;
  for (const choice of find('open').querySelectorAll<HTMLElement>('[data-l]')) {
    choice.innerHTML = `<span>${LANGUAGE_NAMES[choice.dataset.l as Lang]}</span><em>${ICONS.again}</em>`;
  }
}

/** The lesson's title on the first screen, in both languages. */
export function showTitle(find: Find, title: Both): void {
  for (const line of find('open').querySelectorAll<HTMLElement>('h1 [lang]'))
    line.textContent = title[line.lang as Lang];
}
