import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const folder = "public/assets/audio/enrollment-v2-earshot";
const spec = JSON.parse(readFileSync("scripts/enrollment-v2-earshot.json", "utf8"));
const manifest = JSON.parse(readFileSync(`${folder}/manifest.json`, "utf8"));
for (const { name } of spec.sounds) {
  const sound = manifest.sounds.find((entry) => entry.name === name);
  assert(sound?.ok, `${name} failed Earshot's audio audit`);
  assert(name === "music" ? sound.loop : sound.dur_s <= 2, `${name} exceeds its playback slot`);
  const wav = readFileSync(`${folder}/${sound.file}`);
  assert.equal(wav.toString("ascii", 0, 4), "RIFF");
  assert(wav.length > 1000, `${name} is empty`);
}
console.log(`V2 audio OK: all ${spec.sounds.length} WAVs pass Earshot audits and fit their playback slots.`);
