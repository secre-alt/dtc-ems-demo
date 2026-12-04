import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import ts from "typescript";

const { outputText } = ts.transpileModule(readFileSync("src/config/enrollment-music.ts", "utf8"), {
  compilerOptions: { module: ts.ModuleKind.ESNext },
});
const { enrollmentMusicMix } = await import(`data:text/javascript;base64,${Buffer.from(outputText).toString("base64")}`);
for (let frame = 0; frame < 3500; frame++) {
  const gains = enrollmentMusicMix(frame, 378, 3116);
  assert(gains.every((gain) => gain >= 0 && gain <= 1));
  assert(Math.abs(gains.reduce((a, b) => a + b, 0) - 1) < 1e-10, `Mix gap at ${frame}`);
}
assert.deepEqual(enrollmentMusicMix(0, 378, 3116), [1, 0, 0]);
assert.deepEqual(enrollmentMusicMix(500, 378, 3116), [0, 1, 0]);
assert.deepEqual(enrollmentMusicMix(3200, 378, 3116), [0, 0, 1]);
for (const name of ["enrollment-music-sparse", "enrollment-music-recap"]) {
  const wav = readFileSync(`public/assets/audio/${name}.wav`);
  assert.equal(wav.toString("ascii", 0, 4), "RIFF");
  assert(wav.length > 1000);
}
console.log("Enrollment music OK: continuous crossfades and prepared tracks.");
