import assert from "node:assert/strict";
import { frameRanges } from "./render.mjs";
for (const duration of [1, 449, 450, 451, 4122]) {
  const ranges = frameRanges(duration, 450);
  assert.equal(ranges[0][0], 0);
  assert.equal(ranges.at(-1)[1], duration - 1);
  assert.equal(
    ranges.reduce((sum, [start, end]) => sum + end - start + 1, 0),
    duration,
  );
  ranges.forEach(([start, end], index) => {
    assert.ok(end >= start && end - start < 450);
    if (index) assert.equal(start, ranges[index - 1][1] + 1);
  });
}
assert.throws(() => frameRanges(0, 450));
assert.throws(() => frameRanges(10, 0));
console.log("Render sections cover every frame exactly once.");
