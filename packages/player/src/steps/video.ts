import type { PreparedStep } from '@kopila/core';
import { Part } from './part.ts';

/** One inline movie per lesson. Only the step loop can advance past a question. */
export class Video extends Part {
  private movie?: HTMLVideoElement;
  private textOnly = false;
  private finish?: (watched: boolean) => void;
  private update?: () => void;

  label() {
    this.update?.();
  }

  pause() {
    this.movie?.pause();
  }

  cancel() {
    this.finish?.(false);
    this.textOnly = false;
    if (this.movie) {
      this.movie.removeAttribute('src');
      this.movie.load();
      this.movie = undefined;
    }
  }

  play(step: PreparedStep): Promise<boolean> | false {
    const { lesson, app, speaker, board } = this.player;
    const data = lesson.video;
    if (!data || this.textOnly) return false;
    const index = data.segments.findIndex(segment => segment.step === step.id);
    if (index < 0) return false;
    const { start, captions } = data.segments[index];
    const stop = data.segments[index + 1]?.start ?? Infinity;
    const movie = this.movie ??= document.createElement('video');
    movie.playsInline = true;
    movie.preload = 'auto';
    movie.disablePictureInPicture = true;
    this.state.phase = 'video';
    speaker.voice.stop();
    this.state.line = null;
    board.clear();
    const panel = document.createElement('section');
    panel.className = 'lesson-video';
    const title = document.createElement('h2');
    const caption = document.createElement('p');
    caption.setAttribute('aria-live', 'polite');
    const controls = document.createElement('div');
    const buttons = ['toggle', 'replay', 'text'].map(action => {
      const button = document.createElement('button');
      button.type = 'button';
      button.dataset.action = action;
      controls.append(button);
      return button;
    });
    const [toggle, replay, text] = buttons;
    const timeline = document.createElement('progress');
    panel.append(title, movie, timeline, caption, controls);
    app.append(panel);
    this.find('say').hidden = true;
    this.find('scene').hidden = true;
    this.find('guide').hidden = true;

    return new Promise(resolve => {
      let frame = 0;
      let active = true;
      const finish = (watched: boolean) => {
        if (!active) return;
        active = false;
        cancelAnimationFrame(frame);
        movie.onloadedmetadata = movie.onerror = movie.onended = movie.ontimeupdate = null;
        movie.onseeked = movie.onplay = movie.onpause = null;
        movie.pause();
        panel.remove();
        this.find('say').hidden = false;
        this.find('scene').hidden = false;
        this.find('guide').hidden = false;
        this.finish = this.update = undefined;
        this.textOnly = !watched;
        resolve(watched);
      };
      this.finish = finish;
      const syncCaption = () => {
        const cue = captions.reduce((last, next) => next.at <= movie.currentTime ? next : last);
        const value = cue[this.state.lang];
        if (caption.textContent !== value) caption.textContent = value;
      };
      const label = () => {
        const { texts } = this.player;
        const { lang } = this.state;
        syncCaption();
        title.textContent = lesson.title[lang];
        movie.setAttribute('aria-label', lesson.title[lang]);
        toggle.textContent = movie.paused ? texts.videoPlay : texts.videoPause;
        replay.textContent = texts.videoReplay;
        text.textContent = texts.videoText;
        timeline.setAttribute('aria-label', lesson.title[lang]);
      };
      this.update = label;
      const tick = () => {
        if (!active || movie.seeking) return;
        if (movie.currentTime >= stop) return finish(true);
        timeline.max = (Number.isFinite(stop) ? stop : movie.duration) - start || 1;
        timeline.value = Math.max(0, movie.currentTime - start);
        syncCaption();
      };
      const paint = () => {
        tick();
        if (active && !movie.paused) frame = requestAnimationFrame(paint);
      };
      const resume = () => {
        if (document.hidden) return;
        movie.play().catch(error => {
          if (!active) return;
          if (error.name === 'NotSupportedError') finish(false);
          else label(); // Autoplay may require a tap.
        });
      };
      const restart = () => {
        if (movie.readyState === 0) return;
        if (movie.duration <= captions[captions.length - 1].at ||
            (Number.isFinite(stop) && movie.duration <= stop)) return finish(false);
        // Normal resumption can continue without an HTTP range request.
        if (movie.currentTime < start || movie.currentTime > start + 0.25) movie.currentTime = start;
        label();
        resume();
      };
      toggle.onclick = () => movie.paused ? resume() : movie.pause();
      replay.onclick = restart;
      text.onclick = () => finish(false);
      movie.onplay = () => {
        cancelAnimationFrame(frame);
        label();
        paint();
      };
      movie.onpause = label;
      movie.ontimeupdate = tick;
      movie.onseeked = () => {
        // Some servers only rewind to zero. Never replay the wrong segment.
        if (movie.currentTime + 0.1 < start) finish(false);
      };
      movie.onended = () => finish(true);
      movie.onerror = () => finish(false);
      label();
      if (!movie.src) {
        movie.onloadedmetadata = restart;
        movie.src = data.src;
      } else restart();
      if (this.state.usesKeyboard) toggle.focus();
    });
  }
}
