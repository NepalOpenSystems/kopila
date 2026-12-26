import { createAudioPlayer, setAudioModeAsync, type AudioPlayer } from 'expo-audio';
import * as Speech from 'expo-speech';
import { useEffect, useState } from 'react';
import type { Lang } from './language';

// ---- Tones. The files are made by tools/make-sounds.js. ----
const FILES = {
  1: require('../../assets/sounds/1.wav'), 2: require('../../assets/sounds/2.wav'), 3: require('../../assets/sounds/3.wav'),
  4: require('../../assets/sounds/4.wav'), 5: require('../../assets/sounds/5.wav'), 6: require('../../assets/sounds/6.wav'),
  7: require('../../assets/sounds/7.wav'), 8: require('../../assets/sounds/8.wav'), 9: require('../../assets/sounds/9.wav'),
  retry: require('../../assets/sounds/retry.wav'),
  cheer: require('../../assets/sounds/cheer.wav'),
  finish: require('../../assets/sounds/finish.wav'),
};
export type Tone = keyof typeof FILES;
const players: Partial<Record<Tone, AudioPlayer>> = {};

export function loadSounds() {
  setAudioModeAsync({ playsInSilentMode: true }).catch(() => {});
  for (const k of Object.keys(FILES) as unknown as Tone[]) players[k] ??= createAudioPlayer(FILES[k]);
}

/** Sound is an extra: a lesson carries on when it fails. */
export function tone(name: Tone) {
  const p = players[name];
  if (!p) return;
  p.seekTo(0).catch(() => {});
  try { p.play(); } catch {}
}

// ---- Speech. It uses the voices on the device. Hindi reads Devanagari, so it stands in when there is no Nepali voice. ----
let voices: Speech.Voice[] | undefined;
const listeners = new Set<() => void>();
function found(list: Speech.Voice[]) {
  if (voices?.length && !list.length) return;
  voices = list;
  listeners.forEach(f => f());
}
export function loadVoices() {
  Speech.getAvailableVoicesAsync().then(found, () => found([]));
  // Some browsers never answer when they have no voices.
  setTimeout(() => { if (!voices) found([]); }, 3000);
}
function pickVoice(lang: Lang) {
  const find = (p: string) => voices?.find(v => v.language.toLowerCase().startsWith(p));
  return lang === 'ne' ? find('ne') ?? find('hi') : find('en');
}

let latest = 0;
export function speak(text: string, lang: Lang) {
  const voice = pickVoice(lang), mine = ++latest;
  if (!voice) return;
  Speech.stop().catch(() => {}).then(() => {
    if (mine === latest) Speech.speak(text, { voice: voice.identifier, language: voice.language, rate: 0.85 });
  });
}
export function hush() {
  latest++;
  Speech.stop().catch(() => {});
}

/** True once we know that this device has no voice for the language. */
export function useVoiceMissing(lang: Lang) {
  const [, redraw] = useState(0);
  useEffect(() => {
    const f = () => redraw(n => n + 1);
    listeners.add(f);
    return () => { listeners.delete(f); };
  }, []);
  return voices !== undefined && !pickVoice(lang);
}
