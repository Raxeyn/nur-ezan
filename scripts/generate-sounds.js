/**
 * Yer tutucu bildirim sesleri üretir (yumuşak ton dizileri).
 * Gerçek ezan kayıtlarınızı AYNI dosya adlarıyla assets/sounds/ içine koyarak değiştirebilirsiniz.
 * Kullanım: node scripts/generate-sounds.js
 */
const fs = require('fs');
const path = require('path');

const RATE = 22050;

function wav(samples) {
  const data = Buffer.alloc(samples.length * 2);
  samples.forEach((s, i) => data.writeInt16LE(Math.max(-1, Math.min(1, s)) * 32767, i * 2));
  const h = Buffer.alloc(44);
  h.write('RIFF', 0);
  h.writeUInt32LE(36 + data.length, 4);
  h.write('WAVE', 8);
  h.write('fmt ', 12);
  h.writeUInt32LE(16, 16);
  h.writeUInt16LE(1, 20);
  h.writeUInt16LE(1, 22);
  h.writeUInt32LE(RATE, 24);
  h.writeUInt32LE(RATE * 2, 28);
  h.writeUInt16LE(2, 32);
  h.writeUInt16LE(16, 34);
  h.write('data', 36);
  h.writeUInt32LE(data.length, 40);
  return Buffer.concat([h, data]);
}

function melody(notes, noteSec) {
  const out = [];
  for (const f of notes) {
    const n = Math.floor(RATE * noteSec);
    for (let i = 0; i < n; i++) {
      const t = i / RATE;
      const env = Math.min(1, i / (RATE * 0.08)) * Math.exp((-2.2 * i) / n);
      const v = f
        ? 0.35 * env * (Math.sin(2 * Math.PI * f * t) + 0.3 * Math.sin(2 * Math.PI * f * 2 * t) + 0.12 * Math.sin(2 * Math.PI * f * 3 * t))
        : 0;
      out.push(v);
    }
  }
  return out;
}

const dir = path.join(__dirname, '..', 'assets', 'sounds');
fs.mkdirSync(dir, { recursive: true });
const files = {
  'ezan_istanbul.wav': melody([293.7, 349.2, 392, 440, 392, 349.2, 329.6, 293.7, 0, 440, 392, 349.2, 293.7], 0.9),
  'ezan_mekke.wav': melody([261.6, 311.1, 349.2, 392, 349.2, 311.1, 261.6, 0, 392, 415.3, 392, 349.2, 261.6], 0.9),
  'ezan_medine.wav': melody([329.6, 392, 440, 493.9, 440, 392, 329.6, 0, 493.9, 440, 392, 329.6], 0.95),
  'uyari.wav': melody([659.3, 0, 783.99], 0.45),
};
for (const [name, s] of Object.entries(files)) {
  fs.writeFileSync(path.join(dir, name), wav(s));
  console.log('yazıldı', name);
}
