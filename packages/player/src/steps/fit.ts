// Finds the largest size at which things fit.
import { px } from '../shared/page.ts';

/** How many things stand beside each other in a group, in one row or folded into two. */
function columnsFor(n: number, isFolded: boolean): number {
  if (n <= 3) return n;
  if (n <= 6) return isFolded ? Math.ceil(n / 2) : n;
  return 5;
}

/** Tries small groups in one row and in two, and keeps whichever makes the things larger. */
export function fitRow(row: HTMLElement, u: number): void {
  const { clientWidth, clientHeight } = row;
  if (!clientWidth || !clientHeight) return;
  const groups = [...row.querySelectorAll<HTMLElement>('.grp')];
  const staysInLine = row.matches('.chart, .oneline');

  const apply = (isFolded: boolean, size: number) => {
    for (const group of groups) {
      const n = Number(group.dataset.size ?? 1);
      const isOneLine = staysInLine || group.classList.contains('tight');
      group.style.setProperty('--cols', String(isOneLine ? n : columnsFor(n, isFolded)));
    }
    row.style.setProperty('--c', px(size));
  };
  const isTooLarge = () => {
    const room = row.getBoundingClientRect();
    const boxes = groups.map(group => group.getBoundingClientRect());
    const height = Math.max(...boxes.map(box => box.bottom)) - Math.min(...boxes.map(box => box.top));
    const width = Math.max(...boxes.map(box => box.right)) - Math.min(...boxes.map(box => box.left));
    return height > room.height + 1 || width > room.width + 1;
  };

  let best = { isFolded: false, size: 0 };
  for (const isFolded of [false, true]) {
    let fits = 14;
    let tooLarge = Math.min(clientHeight, clientWidth, 210 * u);
    for (let tries = 0; tries < 8; tries++) {
      const size = (fits + tooLarge) / 2;
      apply(isFolded, size);
      if (isTooLarge()) tooLarge = size;
      else fits = size;
    }
    if (fits > best.size + 2) best = { isFolded, size: fits };
  }
  apply(best.isFolded, Math.floor(best.size));
}

/** Puts as many cards in a line as keeps them largest. */
export function fitCards(box: HTMLElement, count: number, u: number): void {
  const { clientWidth, clientHeight } = box;
  if (!clientWidth || !clientHeight) return;
  const gap = 8 * u;
  let best = 0;
  let columns = 1;
  for (let tried = 1; tried <= count; tried++) {
    const rows = Math.ceil(count / tried);
    const width = (clientWidth - gap * (tried - 1)) / tried;
    const height = (clientHeight - gap * (rows - 1)) / rows;
    const size = Math.min(width, height * 1.15);
    if (size > best + 1) {
      best = size;
      columns = tried;
    }
  }
  box.style.setProperty('--cols', String(columns));
  box.style.setProperty('--rows', String(Math.ceil(count / columns)));
  box.style.setProperty('--cw', px(Math.min(best, 190 * u)));
}
