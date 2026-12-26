// Starts the doko play on a page made from pages/doko.html. The lesson, the characters, the words and the clips all
// arrive in window.BOOT (see packages/core/src/doko-lesson.ts), so nothing about a lesson is written in the player.
import type { DokoBoot, Lang } from '@kopila/core';
import { stones } from '../scene/stones.ts';
import { GrownUpPanel, voiceNotes } from '../shared/grown-up-panel.ts';
import { tellHost } from '../shared/host.ts';
import { keepInPlace, listenForever, onResize } from '../shared/page.ts';
import { showTitle } from '../shared/screen-labels.ts';
import { DokoPlayer } from './player.ts';

declare global {
  interface Window {
    /** For tests and for looking through a lesson. */
    __lesson?: ReturnType<typeof controls>;
  }
}

const player = new DokoPlayer((window as unknown as { BOOT: DokoBoot }).BOOT);
const { app, boot, camera, find, lesson, progress, screens, speaker, state } = player;

player.panel = new GrownUpPanel(
  find,
  listenForever,
  () => {
    const texts = lesson.grown[state.lang];
    return {
      lang: state.lang,
      texts,
      closeLabel: player.texts.close,
      voiceNotes: voiceNotes(texts, boot.voiceIsAI, speaker.voice.canSpeak('ne')),
      ...progress.results(),
    };
  },
  () => speaker.voice.stop(),
);

progress.restore();
player.basket.drawFirst();
player.guide.drawFirst();
find('tag').innerHTML = '<div class="face-card"></div>';
find('stones').innerHTML = stones();
showTitle(find, lesson.title);
app.toggleAttribute('data-hosted', Boolean(boot.hosted));
player.pointer.start();
screens.start();
keepInPlace(app);

camera.layOut();
screens.open();
tellHost({ type: 'open' });
onResize(listenForever, () => camera.layOut());
document.fonts?.ready.then(() => speaker.refit());

function controls() {
  const { basket, cards, clock, litGround, things, totalCard } = player;
  return {
    state: () => ({
      round: state.round,
      phase: state.phase,
      lang: state.lang,
      tag: cards.chosen,
      attempt: state.attempt,
      set: progress.set,
      first: structuredClone(progress.first),
      answers: structuredClone(progress.answers),
      total: totalCard.total?.n ?? null,
      whole: litGround.joined,
      inside: things.underBasket.length,
      items: things.items.length,
      marked: things.items.filter(item => item.isMarked).length,
      held: state.isHeld,
      open: basket.lift,
      busy: basket.isBusy,
      moving: state.moving,
      caption: speaker.caption,
      line: speaker.line?.id ?? null,
      done: progress.isDone,
    }),
    goto: (id: string) => {
      state.isStarted = true;
      progress.isDone = false;
      if (id === 'open') screens.open();
      else screens.play(id);
    },
    setLang: (lang: Lang) => screens.setLang(lang),
    speed: (speed: number) => {
      clock.speed = speed || 1;
    },
  };
}
window.__lesson = controls();
