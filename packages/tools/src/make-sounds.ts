// Writes the short tones that the app itself plays. Only needed when you want to change them:
//   node packages/tools/src/make-sounds.ts
import { writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { repoFolder } from '@kopila/content/files';

const OUTPUT = join(repoFolder, 'apps/learn/assets/sounds');
const SAMPLE_RATE = 22050;
const VOLUME = 0.3;
/** Seconds from one note to the next, and for how long each one sounds. */
const GAP = 0.13;
const LENGTH = 0.36;

/** The notes of each sound, in hertz. The pitch climbs with the count. */
const COUNTING = [294, 330, 349, 392, 440, 494, 523, 587, 659];
const SOUNDS: Record<string, number[]> = {
  retry: [262, 220],
  cheer: [523, 659, 784],
  finish: [523, 659, 784, 1047],
  ...Object.fromEntries(COUNTING.map((note, i) => [i + 1, [note]])),
};

const triangle = (turn: number) => 1 - 4 * Math.abs(((turn + 0.25) % 1) - 0.5);

function mix(notes: number[]): Float32Array {
  const samples = new Float32Array(Math.ceil(SAMPLE_RATE * (GAP * (notes.length - 1) + LENGTH)));
  notes.forEach((note, i) => {
    const start = Math.floor(i * GAP * SAMPLE_RATE);
    for (let s = 0; s < LENGTH * SAMPLE_RATE && start + s < samples.length; s++) {
      const time = s / SAMPLE_RATE;
      const fadeIn = Math.min(1, time / 0.005);
      const fadeOut = Math.min(1, (LENGTH - time) / 0.02);
      samples[start + s] += VOLUME * Math.exp(-time * 14) * fadeIn * fadeOut * triangle(note * time);
    }
  });
  return samples;
}

/** A WAV file: one channel, 16 bits. */
function wav(samples: Float32Array): Buffer {
  const HEADER = 44;
  const bytes = samples.length * 2;
  const file = Buffer.alloc(HEADER + bytes);
  file.write('RIFF', 0);
  file.writeUInt32LE(HEADER - 8 + bytes, 4);
  file.write('WAVEfmt ', 8);
  file.writeUInt32LE(16, 16);
  file.writeUInt16LE(1, 20);
  file.writeUInt16LE(1, 22);
  file.writeUInt32LE(SAMPLE_RATE, 24);
  file.writeUInt32LE(SAMPLE_RATE * 2, 28);
  file.writeUInt16LE(2, 32);
  file.writeUInt16LE(16, 34);
  file.write('data', 36);
  file.writeUInt32LE(bytes, 40);
  samples.forEach((sample, i) => {
    file.writeInt16LE(Math.round(Math.max(-1, Math.min(1, sample)) * 32767), HEADER + i * 2);
  });
  return file;
}

for (const [name, notes] of Object.entries(SOUNDS)) writeFileSync(join(OUTPUT, `${name}.wav`), wav(mix(notes)));
