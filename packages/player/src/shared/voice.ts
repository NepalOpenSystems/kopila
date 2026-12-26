// Says one line at a time: a recorded clip if there is one, or else the device's own voice in the SAME language, or else
// soft tones while the words are on screen.
import type { Lang } from '@kopila/core';
import { VOICE } from '../config.ts';
import type { Sounds } from './sounds.ts';

declare global {
  interface Window {
    /** The phone app hands clips over one by one after the page opens. */
    __clip?: (key: string, base64: string) => void;
  }
}

/** What `clips` holds for a clip that the app is still handing over. */
const ON_ITS_WAY = 'wait';
/** One silent sample. Playing it inside a tap is what lets a phone play later clips on its own. */
const SILENCE = 'data:audio/wav;base64,UklGRiYAAABXQVZFZm10IBAAAAABAAEAgD4AAAB9AAACABAAZGF0YQIAAAAAAA==';
const TUNE = [0, 40, 20, 70, 30, 60, 10, 50, 24];

export type Words = {
  lang: Lang;
  text: string;
  /** The clip's key in `clips`. */
  key: string;
  /** How long it takes to say, if that is known. */
  ms?: number;
};

export type VoiceOptions<Said> = {
  sounds: Sounds;
  clips: Record<string, string>;
  /** A device's voice may only speak after the first touch. */
  isStarted: () => boolean;
  speed: () => number;
  /** The words for whatever was passed to `play`, in the language of this moment. */
  wordsFor: (said: Said) => Words;
  onTalking: (isTalking: boolean) => void;
  caption: (said: Said, words: Words, ms: number) => void;
  /** Nobody can hear the line, because the device has no voice for it. */
  unheard?: (said: Said, text: string) => void;
};

/** One line being said. */
type Turn<Said> = {
  said: Said;
  face: string | null;
  end: () => void;
  limit?: number;
  retry?: number;
  /** Changes with every clip or utterance, so that a late answer from an earlier one is ignored. */
  attempt?: object;
};

export class Voice<Said> {
  private readonly options: VoiceOptions<Said>;
  private readonly synth: SpeechSynthesis | null;
  /** One player for every clip: phones only let a player speak on its own once a tap has started it. */
  private readonly player = new Audio();
  private isPlayingClip = false;
  private turn: Turn<Said> | null = null;
  private readonly fetched: Record<string, string> = {};
  private readonly fetchedLangs = new Set<Lang>();

  constructor(options: VoiceOptions<Said>) {
    this.options = options;
    this.synth = findSynth();
    this.unlockOnFirstClick();
    window.__clip = (key, base64) => {
      const bytes = Uint8Array.from(atob(base64), c => c.charCodeAt(0));
      options.clips[key] = URL.createObjectURL(new Blob([bytes], { type: 'audio/mpeg' }));
    };
  }

  /** Says a line. The promise ends when it has been said, or when something else is said instead. */
  play(said: Said, face: string | null): Promise<void> {
    this.stop();
    return new Promise(end => {
      this.turn = { said, face, end };
      this.start(this.turn);
    });
  }

  /** Says the current line again from the start, for example in the other language. */
  restart(): boolean {
    if (!this.turn) return false;
    this.silence();
    this.start(this.turn);
    return true;
  }

  stop(): void {
    const { turn } = this;
    if (!turn) return;
    this.silence();
    this.turn = null;
    turn.end();
  }

  /** Falls silent without ending the line, so that `restart` can say it later. */
  hush(): void {
    if (this.turn) this.silence();
  }

  get saying(): Said | undefined {
    return this.turn?.said;
  }

  get isBusy(): boolean {
    return this.turn !== null;
  }

  canSpeak(lang: Lang): boolean {
    return this.findDeviceVoice(lang) !== null;
  }

  private silence(): void {
    if (this.isPlayingClip) {
      this.player.onended = this.player.onerror = null;
      this.player.pause();
      this.isPlayingClip = false;
    }
    this.synth?.cancel();
    clearTimeout(this.turn?.limit);
    clearTimeout(this.turn?.retry);
    this.options.onTalking(false);
  }

  private finish(turn: Turn<Said>): void {
    if (this.turn === turn) this.stop();
  }

  /** Ends the line after a while, even if the sound never says that it is over. */
  private limit(turn: Turn<Said>, ms: number): void {
    clearTimeout(turn.limit);
    turn.limit = window.setTimeout(() => this.finish(turn), ms / this.options.speed());
  }

  private start(turn: Turn<Said>): void {
    // A hidden page stays quiet. The players restart the line when the page comes back.
    if (document.hidden) return;
    const words = this.options.wordsFor(turn.said);
    const ms = words.ms || VOICE.estimate.start + words.text.length * VOICE.estimate.perLetter[words.lang];
    this.fetchClips(words.lang);
    this.options.onTalking(true);
    this.options.caption(turn.said, words, ms);

    const clip = this.options.clips[words.key];
    if (clip === ON_ITS_WAY) this.waitForClip(turn, words, ms);
    else if (clip) this.playClip(turn, clip, words, ms);
    else this.useDevice(turn, words, ms);
  }

  private waitForClip(turn: Turn<Said>, words: Words, ms: number): void {
    const asked = performance.now();
    this.limit(turn, ms * 2 + VOICE.patience.recorded);
    const look = () => {
      if (this.turn !== turn) return;
      const clip = this.options.clips[words.key];
      if (clip !== ON_ITS_WAY) this.playClip(turn, clip, words, ms);
      else if (performance.now() - asked > VOICE.clipOnItsWay) this.useDevice(turn, words, ms);
      else turn.retry = window.setTimeout(look, 60);
    };
    look();
  }

  private playClip(turn: Turn<Said>, clip: string, words: Words, ms: number): void {
    const { player } = this;
    const attempt = (turn.attempt = {});
    this.limit(turn, ms * 2 + VOICE.patience.recorded);
    this.isPlayingClip = true;
    // The player is shared, so a refusal only counts if this is still the clip it was asked to play.
    const lost = () => {
      if (this.turn !== turn || turn.attempt !== attempt || !this.isPlayingClip) return;
      this.isPlayingClip = false;
      this.useDevice(turn, words, ms);
    };
    player.src = this.fetched[clip] || clip;
    player.onended = () => this.finish(turn);
    player.onerror = lost;
    player.play()?.catch(lost);
  }

  private useDevice(turn: Turn<Said>, words: Words, ms: number): void {
    if (this.turn !== turn) return;
    const voice = this.findDeviceVoice(words.lang);
    if (!voice || !this.options.isStarted()) return this.useTones(turn, words.text, ms);

    this.limit(turn, ms * 2 + VOICE.patience.device);
    // Chrome drops a line that is spoken right after cancel().
    turn.retry = window.setTimeout(() => {
      if (this.turn !== turn) return;
      const utterance = new SpeechSynthesisUtterance(words.text);
      const mood = VOICE.moods[turn.face ?? 'warm'] ?? VOICE.moods.warm;
      turn.attempt = utterance;
      utterance.voice = voice;
      utterance.lang = voice.lang;
      utterance.pitch = mood.pitch;
      utterance.rate = mood.rate;
      utterance.onend = () => {
        if (turn.attempt === utterance) this.finish(turn);
      };
      utterance.onerror = () => {
        if (turn.attempt === utterance && this.turn === turn) this.useTones(turn, words.text, ms);
      };
      try {
        this.synth!.speak(utterance);
      } catch {
        this.useTones(turn, words.text, ms);
      }
    }, 70);
  }

  /** A little tune about as long as the line. */
  private useTones(turn: Turn<Said>, text: string, ms: number): void {
    const { sounds, unheard } = this.options;
    unheard?.(turn.said, text);
    this.limit(turn, ms);
    if (!sounds.isReady) return;
    const count = Math.min(TUNE.length, Math.max(1, Math.round(text.length / 5)));
    const isAsking = turn.face === 'curious';
    for (let i = 0; i < count; i++) {
      const pitch = 300 + TUNE[i] + (isAsking && i > count - 3 ? 90 : 0);
      const slide = isAsking && i === count - 1 ? 1.25 : 0.94;
      sounds.tone(pitch, pitch * slide, 0.15, 0.07, 'triangle', i * 0.17);
    }
  }

  private findDeviceVoice(lang: Lang): SpeechSynthesisVoice | null {
    if (!this.synth) return null;
    const speaksIt = new RegExp(`^${lang}([-_]|$)`, 'i');
    const voices = this.synth.getVoices().filter(voice => speaksIt.test(voice.lang));
    if (lang === 'en') voices.sort((a, b) => suitability(b) - suitability(a));
    return voices[0] ?? null;
  }

  private unlockOnFirstClick(): void {
    const unlock = () => {
      if (this.isPlayingClip) return;
      this.player.src = SILENCE;
      this.player.play()?.catch(() => {});
    };
    document.addEventListener('click', unlock, { capture: true, once: true });
  }

  /** Brings in a language's clips quietly, so a slow connection does not hold up the counting. */
  private async fetchClips(lang: Lang): Promise<void> {
    if (this.fetchedLangs.has(lang)) return;
    this.fetchedLangs.add(lang);
    const addresses = Object.entries(this.options.clips)
      .filter(([key, address]) => key.startsWith(`${lang}/`) && address !== ON_ITS_WAY && !address.startsWith('blob:'))
      .map(([, address]) => address);
    for (const address of addresses) {
      try {
        const response = await fetch(address);
        if (response.ok) this.fetched[address] = URL.createObjectURL(await response.blob());
      } catch {
        // The clip is asked for again when it is needed.
      }
    }
  }
}

function findSynth(): SpeechSynthesis | null {
  try {
    // Asking once makes the browser load its list of voices.
    window.speechSynthesis?.getVoices();
    return window.speechSynthesis ?? null;
  } catch {
    return null;
  }
}

/** Prefers English as spoken in South Asia, then a natural voice, then one that works offline. */
function suitability(voice: SpeechSynthesisVoice): number {
  const accent = /en[-_](IN|NP)/i.test(voice.lang) ? 4 : /en[-_]GB/i.test(voice.lang) ? 2 : 0;
  const quality = /natural|neural|enhanced|premium/i.test(voice.name) ? 3 : 0;
  return accent + quality + (voice.localService ? 1 : 0);
}
