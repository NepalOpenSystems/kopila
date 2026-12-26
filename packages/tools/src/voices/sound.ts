// Cleans a recording with ffmpeg.
import { spawnSync } from 'node:child_process';
import type { VoiceSettings } from '@kopila/core';

export const hasFfmpeg = () => spawnSync('ffmpeg', ['-version']).status === 0;

function ffmpeg(args: string[], input: Buffer) {
  const result = spawnSync('ffmpeg', ['-hide_banner', '-y', ...args], { input, maxBuffer: 1e8 });
  if (result.status !== 0) throw new Error(`ffmpeg: ${result.stderr.toString().slice(-200)}`);
  return result;
}

const TRIM_START = 'silenceremove=start_periods=1:start_threshold=-55dB:start_silence=0.1';
const SHORTEN_PAUSES = 'silenceremove=stop_periods=-1:stop_duration=0.6:stop_threshold=-45dB:stop_silence=0.55';
/** Cuts the silence at both ends, and shortens long pauses. */
const CUT = [TRIM_START, 'areverse', TRIM_START, 'areverse', SHORTEN_PAUSES].join(',');

/** Saves a recording as an MP3. Every clip gets the same loudness. */
export function saveClip(wav: Buffer, file: string, { loudness, bitrate }: VoiceSettings): void {
  const toWav = ['-ar', '24000', '-ac', '1', '-f', 'wav', 'pipe:1'];
  const cut = ffmpeg(['-v', 'error', '-i', 'pipe:0', '-af', CUT, ...toWav], wav).stdout;
  const measured = ffmpeg(['-i', 'pipe:0', '-af', 'volumedetect', '-f', 'null', '-'], cut).stderr.toString();
  const mean = Number(/mean_volume: (-?[\d.]+)/.exec(measured)?.[1]);
  if (!Number.isFinite(mean)) throw new Error('the clip is silent');
  const level = `volume=${(loudness - mean).toFixed(1)}dB,alimiter=limit=0.8:level=false`;
  ffmpeg(['-v', 'error', '-i', 'pipe:0', '-af', level, '-b:a', bitrate, file], cut);
}
