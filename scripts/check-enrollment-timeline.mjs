import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import ts from "typescript";

const { outputText } = ts.transpileModule(readFileSync("src/config/enrollment-timing.ts", "utf8"), {
  compilerOptions: { module: ts.ModuleKind.ESNext, target: ts.ScriptTarget.ES2022 },
});
const { enrollmentTiming, enrollmentMapStops, enrollmentV2Timing } = await import(`data:text/javascript;base64,${Buffer.from(outputText).toString("base64")}`);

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
  for (const [slot, count] of [[timing.mapNew, 6], [timing.mapOld, 9]]) {
    const stops = enrollmentMapStops(slot.frames, count);
    assert.equal(stops[0], 24);
    assert.equal(stops.at(-1), slot.frames - 36);
    for (let i = 1; i < count; i++) {
      assert(stops[i] - stops[i - 1] - 12 >= 30, "Each leg needs time to walk after its pause");
      assert(stops[i] - 32 + 14 <= stops[i], "Card must settle before arrival");
    }
  }
}
assert.throws(() => enrollmentTiming({ "steps.title": { seconds: NaN } }));
assert.throws(() => enrollmentTiming({ "steps.title": { seconds: -1 } }));
const duet = enrollmentV2Timing({
  "steps.title": { seconds: 4 }, "steps.title.girl": { seconds: 9 },
  "steps.close": { seconds: 15 }, "steps.close.girl": { seconds: 5 },
});
assert(duet.title.frames - 36 >= 9 * 30, "Intro must fit the longer girl clip");
assert(duet.close.frames - 36 >= 15 * 30, "Outro must fit the longer boy clip");
const v2Script = JSON.parse(readFileSync("src/config/enrollment-v2-voiceover.json", "utf8"));
for (const key of ["steps.title", "steps.close"]) {
  assert.equal(v2Script.lines[key], v2Script.lines[`${key}.girl`], "Duet voices must say the same words");
  assert.notEqual(v2Script.voiceId, v2Script.voices[`${key}.girl`], "Duet needs two different voices");
}
console.log(`Enrollment timeline OK: ${enrollmentTiming(voice).total / 30}s, no narration trimmed.`);
