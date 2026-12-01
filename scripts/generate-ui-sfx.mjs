// Original synthesized sounds for recorded interactions. No samples.
import { mkdirSync, writeFileSync } from "node:fs";

const rate = 24000;
// Raises every sound together, so their balance stays the same.
const LOUDNESS = 1.65;
let seed = 7;
const noise = () =>
  ((seed = (1664525 * seed + 1013904223) >>> 0) / 4294967296) * 2 - 1;
const sine = (hz, t) => Math.sin(2 * Math.PI * hz * t);
// A sound that starts at `at`, with a very short attack and a decaying tail.
const hit = (t, at, speed) =>
  t < at ? 0 : Math.min(1, (t - at) / 0.0008) * Math.exp(-speed * (t - at));

// `peak` is the loudest point of the finished file, from 0 to 1.
function write(name, seconds, peak, sample) {
  const length = Math.round(rate * seconds);
  const values = Array.from({ length }, (_, i) => {
    const t = i / rate;
    // Fade the last 8 ms so no sound ends with a pop.
    return sample(t) * Math.min(1, (seconds - t) / 0.008);
  });
  const level = (peak * LOUDNESS) / Math.max(...values.map(Math.abs));
  const wav = Buffer.alloc(44 + length * 2);
  wav.write("RIFF", 0);
  wav.writeUInt32LE(wav.length - 8, 4);
  wav.write("WAVEfmt ", 8);
  wav.writeUInt32LE(16, 16);
  wav.writeUInt16LE(1, 20);
  wav.writeUInt16LE(1, 22);
  wav.writeUInt32LE(rate, 24);
  wav.writeUInt32LE(rate * 2, 28);
  wav.writeUInt16LE(2, 32);
  wav.writeUInt16LE(16, 34);
  wav.write("data", 36);
  wav.writeUInt32LE(length * 2, 40);
  values.forEach((value, i) =>
    wav.writeInt16LE(Math.round(value * level * 32767), 44 + i * 2),
  );
  writeFileSync(`public/assets/audio/${name}.wav`, wav);
}

// A key press: an earshot-inspired physical key down with a quieter release.
const keystroke = (name, seconds, { body, tick, release, peak, weight = 1 }) => {
  let last = 0;
  write(name, seconds, peak, (t) => {
    const white = noise();
    const crisp = white - last; // Removes the dull low end of the noise.
    last = white;
    return (
      crisp * 0.34 * hit(t, 0, 500) +
      sine(body, t) * 0.62 * weight * hit(t, 0.001, 112) +
      sine(tick, t) * 0.13 * hit(t, 0, 310) +
      crisp * 0.11 * hit(t, release, 620)
    );
  });
};

mkdirSync("public/assets/audio", { recursive: true });

// Four slightly different keys, so typing does not sound like a machine.
[
  { body: 188, tick: 2050, release: 0.052, peak: 0.34 },
  { body: 214, tick: 2460, release: 0.047, peak: 0.31 },
  { body: 176, tick: 1900, release: 0.056, peak: 0.36 },
  { body: 202, tick: 2290, release: 0.05, peak: 0.32 },
].forEach((key, i) => keystroke(`key-${i + 1}`, 0.09, key));
keystroke("key-space", 0.12, {
  body: 128,
  tick: 1500,
  release: 0.07,
  peak: 0.4,
});

// A mouse button going down and coming back up.
write(
  "click",
  0.13,
  0.4,
  (t) =>
    noise() * 0.28 * hit(t, 0, 520) +
    sine(1650, t) * 0.34 * hit(t, 0, 210) +
    sine(235, t) * 0.3 * hit(t, 0.002, 68) +
    noise() * 0.12 * hit(t, 0.075, 600) +
    sine(2200, t) * 0.16 * hit(t, 0.075, 260),
);

// Soft moving air for a new page or the next form step.
let low = 0;
let band = 0;
write("whoosh", 0.34, 0.17, (t) => {
  const arc = Math.sin((Math.PI * t) / 0.34);
  const f = 2 * Math.sin((Math.PI * (500 + 2100 * arc)) / rate);
  low += f * band;
  const high = noise() - low - 0.9 * band;
  band += f * high;
  return band * arc ** 2.5;
});

// A weighty but quiet landing: a falling low tone with a soft tap on top. It
// keeps some mid range, so laptop speakers still play it.
const thump = (t, at) => {
  if (t < at) return 0;
  const age = t - at;
  // The pitch falls from 190 Hz to 90 Hz.
  const phase = 90 * age + (100 / 28) * (1 - Math.exp(-28 * age));
  return (
    Math.sin(2 * Math.PI * phase) * hit(t, at, 17) +
    noise() * 0.18 * hit(t, at, 240)
  );
};
// A step is finished. No musical notes: they sound like an alert.
write("success", 0.3, 0.32, (t) => thump(t, 0));

// Chapter card: air that builds, then lands as the title appears.
const swish = (seconds, from, to) => {
  let lp = 0;
  let bp = 0;
  return (t) => {
    const p = Math.min(1, t / seconds);
    const f = 2 * Math.sin((Math.PI * (from + (to - from) * p)) / rate);
    lp += f * bp;
    const hp = noise() - lp - 0.9 * bp;
    bp += f * hp;
    return t < seconds ? bp * p ** 2 * Math.min(1, (seconds - t) / 0.04) : 0;
  };
};
const rise = swish(0.4, 350, 1800);
write("chapter", 0.68, 0.34, (t) => rise(t) * 0.42 + thump(t, 0.32));
console.log("Wrote the click, keyboard, whoosh, success and chapter sounds");
