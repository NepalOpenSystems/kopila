// Puts a lesson into an element of any page. It can be called again and again, once the player before it is closed.
import type { Lang, PlayerMessage, StepsBoot } from '@kopila/core';
import { keepInPlace, onResize } from '../shared/page.ts';
import { showTitle } from '../shared/screen-labels.ts';
import { StepsPlayer, type PlayOptions } from './player.ts';

export function playSteps(
  boot: StepsBoot,
  host: HTMLElement,
  tellHost: (message: PlayerMessage) => void,
  options: PlayOptions & { startAt?: number; isHosted?: boolean } = {},
) {
  const player = new StepsPlayer(boot, host, tellHost, options);
  const { app, board, clock, find, layout, lesson, pictures, progress, screens, sounds, state } = player;

  progress.restore();
  find('guide').innerHTML = pictures.guide();
  showTitle(find, lesson.title);
  app.toggleAttribute('data-hosted', Boolean(options.isHosted));
  keepInPlace(app);
  screens.start();

  screens.label();
  layout.layOut();
  if (options.startsNow) {
    sounds.turnOn();
    progress.forgetAnswers();
    screens.play(options.startAt ?? 0);
  } else screens.open();
  tellHost({ type: 'open' });

  onResize(player.listen, () => {
    layout.layOut();
    for (const box of find('board').querySelectorAll<HTMLElement>('.strip, .pool2, .slots')) board.fitCards(box);
    player.tracePad?.begin();
    player.ties.draw();
  });
  watchHeights(player);
  document.fonts?.ready.then(() => {
    layout.fit();
    player.tracePad?.begin();
  });

  return {
    go: (step: number) => {
      screens.play(Math.max(0, Math.min(lesson.steps.length - 1, step)));
    },
    setLang: (lang: Lang) => screens.setLang(lang),
    speed: (speed: number) => {
      clock.speed = speed;
    },
    state: () => ({
      i: state.step,
      id: lesson.steps[state.step].id,
      type: lesson.steps[state.step].type,
      of: lesson.steps.length,
      phase: state.phase,
      lang: state.lang,
      done: progress.isDone,
      caption: find('caption').textContent,
      answers: structuredClone(progress.answers),
      first: structuredClone(progress.first),
      score: progress.score(progress.first),
    }),
    /** Draws over the whole letter of a `trace` step. */
    trace: () => player.tracePad?.traceAll(),
    close: () => player.close(),
  };
}

/** Cards can change the tray's height after they are laid out. Whoever stands beside the words moves with them. */
function watchHeights(player: StepsPlayer): void {
  if (!window.ResizeObserver) return;
  const watcher = new ResizeObserver(() => {
    if (!player.isGreeting) player.layout.placeGuide();
  });
  watcher.observe(player.find('tray'));
  watcher.observe(player.find('board'));
  player.whenClosed(() => watcher.disconnect());
}
