// Lets a piece be dragged on to a target. A tap still arrives as a click, so keyboards work too.
import { STEPS, TOUCH } from '../config.ts';
import { capturePointer, moveTo } from '../shared/page.ts';
import type { StepsPlayer } from './player.ts';

const REACH = 12;

export type Drag = {
  /** The click that browsers send after a drag. */
  readonly hasJustEnded: boolean;
};

export function draggable<Target extends { node: HTMLElement }>(
  { motion }: StepsPlayer,
  node: HTMLButtonElement,
  targets: () => Target[],
  drop: (target: Target) => void,
): Drag {
  let start: { x: number; y: number; isDragging: boolean } | null = null;
  let endedAt = -Infinity;
  node.classList.add('drag');

  const targetUnder = ({ clientX: x, clientY: y }: PointerEvent) =>
    targets().find(target => {
      const { left, right, top, bottom } = target.node.getBoundingClientRect();
      return x > left - REACH && x < right + REACH && y > top - REACH && y < bottom + REACH;
    });

  node.addEventListener('pointerdown', event => {
    if (node.disabled || event.button) return;
    start = { x: event.clientX, y: event.clientY, isDragging: false };
    capturePointer(node, event);
  });

  node.addEventListener('pointermove', event => {
    if (!start) return;
    const dx = event.clientX - start.x;
    const dy = event.clientY - start.y;
    if (!start.isDragging && Math.hypot(dx, dy) < STEPS.dragStart) return;
    start.isDragging = true;
    node.classList.add('held');
    node.style.transform = `${moveTo(dx, dy)} scale(1.05)`;
    const under = targetUnder(event);
    for (const target of targets()) target.node.classList.toggle('over', target === under);
  });

  const release = (event: PointerEvent) => {
    if (!start) return;
    const { isDragging } = start;
    start = null;
    node.classList.remove('held');
    for (const target of targets()) target.node.classList.remove('over');
    if (!isDragging) return;
    endedAt = performance.now();
    const target = event.type === 'pointerup' ? targetUnder(event) : undefined;
    const from = node.getBoundingClientRect();
    node.style.transform = '';
    if (target) return drop(target);
    const to = node.getBoundingClientRect();
    motion.animate(node, [{ transform: moveTo(from.left - to.left, from.top - to.top) }, { transform: 'none' }], 260);
  };
  node.addEventListener('pointerup', release);
  node.addEventListener('pointercancel', release);

  return {
    get hasJustEnded() {
      return performance.now() - endedAt < TOUCH.ignoreClickAfter;
    },
  };
}
