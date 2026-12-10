import assert from "node:assert/strict";
import { readFileSync, statSync } from "node:fs";

const folder = "public/assets/audio/promo2-earshot";
const spec = JSON.parse(readFileSync("scripts/promo-v2-earshot.json", "utf8"));
const manifest = JSON.parse(readFileSync(`${folder}/manifest.json`, "utf8"));
const ui = readFileSync("src/components/promo2/ui.tsx", "utf8");
for (const { name } of spec.sounds) {
  const sound = manifest.sounds.find((entry) => entry.name === name);
  assert(sound?.ok, `${name} failed Earshot's audit`);
  const frames = Number(ui.match(new RegExp(`"?${name}"?: (\\d+)`))?.[1] ?? 5);
  assert(sound.dur_s * 30 <= frames, `${name} loses its tail at ${frames} frames`);
  const wav = readFileSync(`${folder}/${sound.file}`);
  assert.equal(wav.toString("ascii", 0, 4), "RIFF");
  assert(wav.length > 1000, `${name} is empty`);
}
assert(statSync(`${folder}/music.mp3`).size > 1_000_000, "Music is missing or incomplete");
console.log(`Promo V2: ${spec.sounds.length} clean effects fit their playback slots; music exists.`);
