import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import ts from "typescript";

const { outputText } = ts.transpileModule(readFileSync("src/config/enrollment-timing.ts", "utf8"), {
  compilerOptions: { module: ts.ModuleKind.ESNext, target: ts.ScriptTarget.ES2022 },
});
const { enrollmentTiming } = await import(`data:text/javascript;base64,${Buffer.from(outputText).toString("base64")}`);

const voice = JSON.parse(readFileSync("public/assets/demos-voiceover/voiceover.json", "utf8")).lines;
const actual = enrollmentTiming(voice);
for (const slot of [actual.title, actual.mapNew, ...actual.newSteps, actual.mapOld, ...actual.oldSteps, actual.close]) {
  assert(voice[slot.key], `Missing narration: ${slot.key}`);
}
for (const clips of [{}, voice, { "steps.new.0": { seconds: 12.5 } }]) {
  const timing = enrollmentTiming(clips);
  const slots = [timing.title, timing.mapNew, ...timing.newSteps, timing.mapOld, ...timing.oldSteps, timing.close];
  let end = 0;
  for (const { key, from, frames } of slots) {
    assert.equal(from, end, `Gap or overlap at ${key}`);
    assert(Number.isInteger(frames) && frames > 0);
    assert(frames - 36 >= Math.ceil((clips[key]?.seconds ?? 0) * 30), `Narration clipped: ${key}`);
    end += frames;
  }
  assert.equal(end, timing.total);
  assert.equal(timing.newSteps.length, 6);
  assert.equal(timing.oldSteps.length, 9);
  assert(timing.mapNew.frames >= 104 + 30, "New route needs a reading hold");
  assert(timing.mapOld.frames >= 104 + 30, "Old route needs a reading hold");
}
assert.throws(() => enrollmentTiming({ "steps.title": { seconds: NaN } }));
assert.throws(() => enrollmentTiming({ "steps.title": { seconds: -1 } }));
console.log(`Enrollment timeline OK: ${enrollmentTiming(voice).total / 30}s, no narration trimmed.`);
