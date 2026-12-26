// Short sounds. packages/tools/src/make-sounds.ts makes the files.
import { createAudioPlayer, setAudioModeAsync, type AudioPlayer } from 'expo-audio';

const FILES = {
  1: require('../../assets/sounds/1.wav'),
  2: require('../../assets/sounds/2.wav'),
  3: require('../../assets/sounds/3.wav'),
  4: require('../../assets/sounds/4.wav'),
  5: require('../../assets/sounds/5.wav'),
  6: require('../../assets/sounds/6.wav'),
  7: require('../../assets/sounds/7.wav'),
  8: require('../../assets/sounds/8.wav'),
  9: require('../../assets/sounds/9.wav'),
  retry: require('../../assets/sounds/retry.wav'),
  cheer: require('../../assets/sounds/cheer.wav'),
  finish: require('../../assets/sounds/finish.wav'),
};
export type Tone = keyof typeof FILES;

const players: Partial<Record<Tone, AudioPlayer>> = {};

export function loadTones(): void {
  setAudioModeAsync({ playsInSilentMode: true }).catch(() => {});
  for (const name of Object.keys(FILES) as unknown as Tone[]) players[name] ??= createAudioPlayer(FILES[name]);
}

/** Sound is an extra: a lesson carries on when it fails. */
export function playTone(name: Tone): void {
  const player = players[name];
  if (!player) return;
  player.seekTo(0).catch(() => {});
  try {
    player.play();
  } catch {}
}
