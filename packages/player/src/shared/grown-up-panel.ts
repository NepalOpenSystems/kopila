// The page for the grown-up nearby: how it went, what to try without the screen, and what this lesson honestly is.
import type { Lang, LessonGrownUpTexts } from '@kopila/core';
import { ICONS } from '../scene/icons.ts';
import { escapeHtml, type Find, type Listen } from './page.ts';

export type PanelContent = {
  lang: Lang;
  texts: LessonGrownUpTexts;
  closeLabel: string;
  /** How the first play went, if the lesson has a check. */
  result: string;
  /** How a later play went. It may be memory, so it is labelled as a repeat. */
  repeat: string;
  /** What to say about the voice: made by AI, or the device's own. */
  voiceNotes: string[];
};

export class GrownUpPanel {
  private readonly find: Find;
  private readonly content: () => PanelContent;
  private readonly onOpen: () => void;
  private focusBefore: HTMLElement | null = null;

  constructor(find: Find, listen: Listen, content: () => PanelContent, onOpen: () => void) {
    this.find = find;
    this.content = content;
    this.onOpen = onOpen;
    find('grownA').onclick = find('grownB').onclick = () => this.open();
    this.panel.addEventListener('click', event => {
      if (event.target === this.panel) this.close();
    });
    listen<KeyboardEvent>(document, 'keydown', event => {
      if (!this.isOpen) return;
      if (event.key === 'Escape') this.close();
      if (event.key === 'Tab') {
        event.preventDefault();
        find('shut').focus();
      }
    });
  }

  private get panel(): HTMLElement {
    return this.find('panel');
  }

  get isOpen(): boolean {
    return !this.panel.hidden;
  }

  open(): void {
    this.focusBefore = document.activeElement as HTMLElement | null;
    this.onOpen();
    this.panel.hidden = false;
    this.redraw();
    this.find('shut').focus({ preventScroll: true });
  }

  close(): void {
    this.panel.hidden = true;
    this.focusBefore?.focus({ preventScroll: true });
  }

  /** Draws the page again, for example in the other language. */
  redraw(): void {
    if (!this.isOpen) return;
    const { lang, texts, closeLabel, result, repeat, voiceNotes } = this.content();
    const repeatLine = repeat && `<small>${escapeHtml(repeat)}</small>`;
    const resultLine = result && `<p class="res">${escapeHtml(result)}${repeatLine}</p>`;
    const tryIt = texts.tryIt && `<h3>${escapeHtml(texts.tryHead)}</h3><p>${escapeHtml(texts.tryIt)}</p>`;
    const notes = [...texts.honest, ...voiceNotes].map(note => `<li>${escapeHtml(note)}</li>`).join('');
    this.panel.innerHTML =
      `<div class="sheet" lang="${lang}" tabindex="-1">` +
      `<button type="button" id="shut" aria-label="${escapeHtml(closeLabel)}">${ICONS.close}</button>` +
      `<h2 id="ph">${escapeHtml(texts.head)}</h2><p>${escapeHtml(texts.idea)}</p>` +
      `${resultLine}${tryIt}<h3>${escapeHtml(texts.honestHead)}</h3><ul>${notes}</ul></div>`;
    this.find('shut').onclick = () => this.close();
  }
}

/** Which voice notes a lesson needs. */
export function voiceNotes(texts: LessonGrownUpTexts, voiceIsAI: boolean, hasNepaliVoice: boolean): string[] {
  if (voiceIsAI) return [texts.ai];
  return hasNepaliVoice ? [texts.device] : [texts.device, texts.noNe];
}
