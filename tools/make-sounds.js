// Writes the short tones in assets/sounds. Only needed when you want to change them. Run: node tools/make-sounds.js
const fs = require('fs'), path = require('path');
const RATE = 22050, GAP = 0.13, LENGTH = 0.36;
const triangle = x => 1 - 4 * Math.abs(((x + 0.25) % 1) - 0.5);

function wav(notes) {
  const total = Math.ceil(RATE * (GAP * (notes.length - 1) + LENGTH)), pcm = new Float32Array(total);
  notes.forEach((hz, i) => {
    const start = Math.floor(i * GAP * RATE);
    for (let s = 0; s < LENGTH * RATE && start + s < total; s++) {
      const at = s / RATE;
      const volume = 0.3 * Math.exp(-at * 14) * Math.min(1, at / 0.005) * Math.min(1, (LENGTH - at) / 0.02);
      pcm[start + s] += volume * triangle(hz * at);
    }
  });
  const out = Buffer.alloc(44 + total * 2);
  out.write('RIFF', 0); out.writeUInt32LE(36 + total * 2, 4); out.write('WAVEfmt ', 8); out.writeUInt32LE(16, 16);
  out.writeUInt16LE(1, 20); out.writeUInt16LE(1, 22); out.writeUInt32LE(RATE, 24); out.writeUInt32LE(RATE * 2, 28);
  out.writeUInt16LE(2, 32); out.writeUInt16LE(16, 34); out.write('data', 36); out.writeUInt32LE(total * 2, 40);
  pcm.forEach((v, i) => out.writeInt16LE(Math.round(Math.max(-1, Math.min(1, v)) * 32767), 44 + i * 2));
  return out;
}

const sounds = { retry: [262, 220], cheer: [523, 659, 784], finish: [523, 659, 784, 1047] };
[294, 330, 349, 392, 440, 494, 523, 587, 659].forEach((hz, i) => { sounds[i + 1] = [hz]; }); // the pitch climbs with the count
for (const [name, notes] of Object.entries(sounds)) fs.writeFileSync(path.join(__dirname, '../assets/sounds', `${name}.wav`), wav(notes));
