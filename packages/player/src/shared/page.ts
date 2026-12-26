// Small helpers for the web page.

export const matchesMedia = (query: string) => Boolean(window.matchMedia?.(query).matches);

const ESCAPES: Record<string, string> = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' };
export const escapeHtml = (text: string) => text.replace(/[&<>"]/g, c => ESCAPES[c]);

/** Finds a part of the player's page by its id. */
export type Find = <T extends HTMLElement = HTMLElement>(id: string) => T;

export function element(className: string, html = '', tag = 'div'): HTMLElement {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (html) node.innerHTML = html;
  return node;
}

export function button(className: string, html = ''): HTMLButtonElement {
  const node = element(className, html, 'button') as HTMLButtonElement;
  node.type = 'button';
  return node;
}

export const px = (n: number) => `${n}px`;
export const moveTo = (x: number, y: number) => `translate(${x}px,${y}px)`;

/** The nearest element around whatever was touched that fits the selector. */
export function touched(event: Event, selector: string): HTMLElement | null {
  return (event.target as Element | null)?.closest?.<HTMLElement>(selector) ?? null;
}

export function capturePointer(node: Element, event: PointerEvent): void {
  try {
    node.setPointerCapture(event.pointerId);
  } catch {
    // The finger is already gone.
  }
}

/** Adds a listener. A player that can be closed gives its own, which also remembers to remove it. */
export type Listen = <E extends Event>(target: EventTarget, type: string, handler: (event: E) => void) => void;
export const listenForever: Listen = (target, type, handler) => target.addEventListener(type, handler as EventListener);

/** Runs `action` once after a burst of window resizing. */
export function onResize(listen: Listen, action: () => void): void {
  let frame = 0;
  listen(window, 'resize', () => {
    cancelAnimationFrame(frame);
    frame = requestAnimationFrame(action);
  });
}

/** Focus must never move the scene. */
export function keepInPlace(app: HTMLElement): void {
  app.addEventListener('scroll', () => {
    app.scrollTop = app.scrollLeft = 0;
  });
}
