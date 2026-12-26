// Small, soft sounds, all made here. Nothing is loaded.
import { SOUND } from '../config.ts';

const SILENT = 0.0001;
const CHEEPS = [1, 1.14, 0.9, 1.26, 1.06, 0.95, 1.2, 1.32];

declare global {
  interface Window {
    webkitAudioContext?: typeof AudioContext;
  }
}

/** The sound of one kind of thing. The number varies it a little. */
type ThingSound = (variation: number) => void;

export class Sounds {
  private audio?: AudioContext;
  private out!: GainNode;
  private noise!: AudioBuffer;
  private rainGain?: GainNode;
  private rainLevel = 0;
  private lastCreak = 0;

  /** The sounds that things.json may name. */
  readonly ofThings: Record<string, ThingSound> = {
    cheep: variation => {
      const k = CHEEPS[variation % CHEEPS.length];
      this.tone(2300 * k, 3300 * k, 0.06, 0.07);
      this.tone(3200 * k, 2350 * k, 0.08, 0.06, 'sine', 0.065);
    },
    knock: variation => this.knock(variation),
    rustle: variation => this.rustle(variation),
  };

  /** Browsers allow sound only after a touch, so every touch calls this. */
  turnOn(): void {
    if (!this.audio && !this.create()) return;
    if (this.audio!.state === 'suspended') this.audio!.resume();
  }

  private create(): boolean {
    const Context = window.AudioContext || window.webkitAudioContext;
    if (!Context) return false;
    let audio: AudioContext;
    try {
      audio = new Context();
    } catch {
      return false;
    }
    this.audio = audio;
    this.out = audio.createGain();
    this.out.gain.value = SOUND.volume;
    this.out.connect(audio.destination);
    this.noise = makeRainNoise(audio);

    const source = audio.createBufferSource();
    source.buffer = this.noise;
    source.loop = true;
    const highpass = audio.createBiquadFilter();
    highpass.type = 'highpass';
    highpass.frequency.value = 900;
    const lowpass = audio.createBiquadFilter();
    lowpass.type = 'lowpass';
    lowpass.frequency.value = 6200;
    this.rainGain = audio.createGain();
    this.rainGain.gain.value = 0;
    source.connect(highpass).connect(lowpass).connect(this.rainGain).connect(this.out);
    source.start();
    this.rain(this.rainLevel);
    return true;
  }

  get isReady(): boolean {
    return this.audio?.state === 'running';
  }

  /** How hard it rains, from 0 to 1. */
  rain(level: number): void {
    this.rainLevel = level;
    this.rainGain?.gain.setTargetAtTime(level * SOUND.rainVolume, this.audio!.currentTime, 0.25);
  }

  /** A note that slides from one pitch to another. Times are in seconds. */
  tone(from: number, to: number, length: number, volume: number, wave: OscillatorType = 'sine', delay = 0): void {
    if (!this.audio) return;
    const start = this.audio.currentTime + delay;
    const oscillator = this.audio.createOscillator();
    const gain = this.audio.createGain();
    oscillator.type = wave;
    oscillator.frequency.setValueAtTime(from, start);
    oscillator.frequency.exponentialRampToValueAtTime(to, start + length);
    gain.gain.setValueAtTime(SILENT, start);
    gain.gain.exponentialRampToValueAtTime(volume, start + Math.min(0.02, length / 4));
    gain.gain.exponentialRampToValueAtTime(SILENT, start + length);
    oscillator.connect(gain).connect(this.out);
    oscillator.start(start);
    oscillator.stop(start + length + 0.02);
  }

  /** A short breath of noise around one pitch. */
  private puff(pitch: number, narrowness: number, length: number, volume: number, delay = 0): void {
    if (!this.audio) return;
    const start = this.audio.currentTime + delay;
    const source = this.audio.createBufferSource();
    const filter = this.audio.createBiquadFilter();
    const gain = this.audio.createGain();
    source.buffer = this.noise;
    filter.type = 'bandpass';
    filter.frequency.value = pitch;
    filter.Q.value = narrowness;
    gain.gain.setValueAtTime(volume, start);
    gain.gain.exponentialRampToValueAtTime(SILENT, start + length);
    source.connect(filter).connect(gain).connect(this.out);
    source.start(start, Math.random() * 2, length + 0.05);
  }

  /** The basket's cane: one dry tick for every few pixels it travels. */
  creak(position: number): void {
    if (Math.abs(position - this.lastCreak) < 9) return;
    this.lastCreak = position;
    const pitch = 190 + (position % 47) * 4;
    this.tone(pitch, pitch * 0.82, 0.045, 0.05, 'sawtooth');
    this.puff(1500 + (position % 31) * 30, 7, 0.04, 0.22);
  }

  /** The basket lands on wet ground. */
  thud(): void {
    this.tone(150, 46, 0.2, 0.5);
    this.puff(340, 0.8, 0.13, 0.8);
    this.puff(3200, 0.7, 0.16, 0.12, 0.03);
  }

  knock(variation: number): void {
    this.tone(300 + variation * 18, 170, 0.09, 0.28);
    this.puff(800, 1.5, 0.05, 0.3);
  }

  rustle(variation: number): void {
    this.puff(4200 + variation * 200, 1.2, 0.1, 0.35);
    this.puff(3000, 1, 0.08, 0.25, 0.05);
  }

  /** A button or a card. */
  tap(): void {
    this.tone(520, 380, 0.07, 0.16, 'triangle');
    this.puff(1800, 2, 0.03, 0.2);
  }

  bell(step: number, volume = 0.13): void {
    const pitch = SOUND.bells[step % SOUND.bells.length];
    this.tone(pitch, pitch, 0.55, volume, 'triangle');
    this.tone(pitch * 2, pitch * 2, 0.3, 0.03);
  }
}

/** Three seconds of rain: soft noise with a few single drops. */
function makeRainNoise(audio: AudioContext): AudioBuffer {
  const buffer = audio.createBuffer(1, audio.sampleRate * 3, audio.sampleRate);
  const samples = buffer.getChannelData(0);
  let smooth = 0;
  for (let i = 0; i < samples.length; i++) {
    smooth = 0.86 * smooth + 0.14 * (Math.random() * 2 - 1);
    const drop = Math.random() < 0.0009 ? (Math.random() - 0.5) * 1.6 : 0;
    samples[i] = smooth * 2 + drop;
  }
  return buffer;
}
