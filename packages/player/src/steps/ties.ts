// The ropes between the two sides of each pair that the child has matched.
import { Part } from './part.ts';

export class Ties extends Part {
  private pairs: [HTMLElement, HTMLElement][] = [];

  add(left: HTMLElement, right: HTMLElement): void {
    this.pairs.push([left, right]);
    this.draw();
  }

  clear(): void {
    this.pairs = [];
  }

  draw(): void {
    const box = this.find('board').querySelector('.pairs');
    if (!box) return;
    let ropes = box.querySelector('svg.tie');
    if (!ropes) {
      ropes = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
      ropes.setAttribute('class', 'tie');
      box.append(ropes);
    }
    const base = box.getBoundingClientRect();
    ropes.innerHTML = this.pairs
      .map(([left, right]) => {
        const from = left.getBoundingClientRect();
        const to = right.getBoundingClientRect();
        const x1 = from.right - base.left - 3;
        const y1 = from.top + from.height / 2 - base.top;
        const x2 = to.left - base.left + 3;
        const y2 = to.top + to.height / 2 - base.top;
        return `<path d="M${x1} ${y1}C${x1 + 26} ${y1 + 14} ${x2 - 26} ${y2 + 14} ${x2} ${y2}"/>`;
      })
      .join('');
  }
}
