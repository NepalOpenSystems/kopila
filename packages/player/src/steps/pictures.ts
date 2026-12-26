// Pictures and words as HTML: things, people, and the inside of a card.
import type { PreparedCard, PreparedLine } from '@kopila/core';
import { drawCharacter, drawThing } from '../scene/drawings.ts';
import { escapeHtml } from '../shared/page.ts';
import { Part } from './part.ts';

/** Signs above and below Nepali letters, which take no width of their own. */
const NEPALI_SIGNS = /[\u0900-\u0903\u093a\u093c\u0941-\u094d\u0951-\u0957\u0962\u0963]/g;
const NARROW = /[\s.,!?]/;

/** How wide a text is, roughly, in letters, so that the style sheet can make it fit its card. */
function widthOf(text: string): number {
  let width = 0;
  for (const letter of text.replace(NEPALI_SIGNS, '')) width += NARROW.test(letter) ? 0.34 : 0.92;
  return Math.max(1.6, width);
}

/** A drawing on the 100 by 100 grid that every picture uses. */
export const frame = (inner: string) =>
  `<svg viewBox="0 0 100 100" aria-hidden="true" focusable="false">${inner}</svg>`;

export class Pictures extends Part {
  /** A thing's picture. Until somebody draws it and there is no stand-in either, its name. */
  ofThing(id: string, variation = 0): string {
    const picture = this.player.boot.pics[id];
    if (!picture) return '';
    if (picture.drawn) return drawThing(id, variation);
    const inner = picture.alts ? picture.alts[variation % picture.alts.length] : picture.svg;
    return inner ? frame(inner) : `<span class="blank">${escapeHtml(picture[this.state.lang])}</span>`;
  }

  ofPerson(role: string): string {
    const { id, drawn, face } = this.player.boot.people[role];
    if (!drawn) return this.ofThing(id);
    if (!face) return `<span class="bust">${drawCharacter(id)}</span>`;
    const [left, top, side] = face;
    const closeUp = drawCharacter(id).replace(/viewBox="[^"]*"/, `viewBox="${left} ${top} ${side} ${side}"`);
    return `<span class="bust face">${closeUp}</span>`;
  }

  guide(): string {
    return drawCharacter(this.player.boot.people.guide.id);
  }

  thingName(id: string): string {
    return this.player.boot.pics[id][this.state.lang];
  }

  personName(role: string): string {
    return this.player.boot.people[role].name[this.state.lang];
  }

  /** The words of a card. Long texts wrap, and a sum breaks before its equals sign. */
  words(line: PreparedLine): string {
    const { text, lang = this.state.lang } = line[this.state.lang];
    const isSum = /^[^=]{3,} = [^=]+$/.test(text) && text.length > 7;
    const isLong = text.length > 9 && /\s/.test(text) && !/[=+−×÷]/.test(text);
    let kind = '';
    let length = widthOf(text);
    let html = escapeHtml(text);
    if (isLong) {
      kind = text.length > 22 ? 'long xl' : 'long';
      length = Math.max(6, ...text.split(/\s+/).map(widthOf));
    } else if (isSum) {
      kind = 'sum';
      length = widthOf(text.split(' = ')[0]);
      html = html.replace(' = ', '<br>= ');
    }
    return `<b class="${kind}" lang="${lang}" style="--len:${length}">${html}</b>`;
  }

  /** The inside of a card: a picture, words, or both. */
  card({ thing, who, count, text, label }: PreparedCard): string {
    let html = '';
    if (thing || who) {
      const one = (i: number) => `<i class="pic">${who ? this.ofPerson(who) : this.ofThing(thing!, i)}</i>`;
      const all = Array.from({ length: count }, (_, i) => one(i)).join('');
      html += `<span class="pics" style="--k:${Math.ceil(Math.sqrt(count))}">${all}</span>`;
    }
    if (text) html += this.words(text);
    if (label) html += `<em class="label">${escapeHtml(label[this.state.lang])}</em>`;
    return html;
  }

  /** What a card is called for screen readers. */
  cardName({ thing, who, count, text, label }: PreparedCard): string {
    const { lang } = this.state;
    const names = [
      text?.[lang].text,
      thing && (count > 1 ? `${count} ` : '') + this.thingName(thing),
      who && this.personName(who),
      label?.[lang],
    ];
    return names.filter(Boolean).join(', ');
  }
}
