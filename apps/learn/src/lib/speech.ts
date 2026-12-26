// Speech with the voices on the device. Hindi reads Devanagari, so it stands in when there is no Nepali voice.
import type { Lang } from '@kopila/core';
import * as Speech from 'expo-speech';
import { useEffect, useState } from 'react';

const VOICE_LANGS: Record<Lang, string[]> = { ne: ['ne', 'hi'], en: ['en'] };
const RATE = 0.85;
/** Some browsers never answer when they have no voices. */
const LONGEST_WAIT = 3000;

let voices: Speech.Voice[] | undefined;
const listeners = new Set<() => void>();

function setVoices(found: Speech.Voice[]): void {
  if (voices?.length && !found.length) return;
  voices = found;
  listeners.forEach(tell => tell());
}

export function loadVoices(): void {
  Speech.getAvailableVoicesAsync().then(setVoices, () => setVoices([]));
  setTimeout(() => {
    if (!voices) setVoices([]);
  }, LONGEST_WAIT);
}

function pickVoice(lang: Lang): Speech.Voice | undefined {
  for (const start of VOICE_LANGS[lang]) {
    const voice = voices?.find(({ language }) => language.toLowerCase().startsWith(start));
    if (voice) return voice;
  }
}

let latest = 0;

/** Says a text, in place of whatever is being said now. */
export async function speak(text: string, lang: Lang): Promise<void> {
  const voice = pickVoice(lang);
  const mine = ++latest;
  if (!voice) return;
  await Speech.stop().catch(() => {});
  if (mine === latest) Speech.speak(text, { voice: voice.identifier, language: voice.language, rate: RATE });
}

export function hush(): void {
  latest++;
  Speech.stop().catch(() => {});
}

/** True once we know that this device has no voice for the language. */
export function useVoiceMissing(lang: Lang): boolean {
  const [, redraw] = useState(0);
  useEffect(() => {
    const listener = () => redraw(n => n + 1);
    listeners.add(listener);
    return () => {
      listeners.delete(listener);
    };
  }, []);
  return voices !== undefined && !pickVoice(lang);
}
