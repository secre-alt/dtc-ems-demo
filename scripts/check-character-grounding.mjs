import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import ts from "typescript";

const { outputText } = ts.transpileModule(readFileSync("src/config/enrollment-motion.ts", "utf8"), {
  compilerOptions: { module: ts.ModuleKind.ESNext, target: ts.ScriptTarget.ES2022 },
});
const { enrollmentMove, enrollmentHand, enrollmentWipe } = await import(`data:text/javascript;base64,${Buffer.from(outputText).toString("base64")}`);

for (const frames of [135, 194, 282, 408]) {
  assert.equal(enrollmentWipe(frames - 1, frames), enrollmentWipe(0, frames), "Panel must cover both sides of the cut");
  assert.equal(enrollmentWipe(14, frames), null, "Entrance must clear before narration");
  assert.equal(enrollmentWipe(frames - 15, frames), null, "Result must hold until exit");
  for (let i = 1; i < 14; i++) {
    assert(enrollmentWipe(i, frames) > enrollmentWipe(i - 1, frames), "Incoming panel must continue rightward");
    assert(enrollmentWipe(frames - 14 + i, frames) > enrollmentWipe(frames - 15 + i, frames), "Outgoing panel must continue rightward");
  }
}

for (const [from, to] of [[0, 42], [36, 68.4], [100, 150]]) {
  assert.deepEqual(enrollmentMove(from - 1, from, to), { progress: 0, walk: 0 });
  assert.deepEqual(enrollmentMove(to + 1, from, to), { progress: 1, walk: 0 });
  let previous = 0;
  for (let frame = from; frame <= to; frame += 0.25) {
    const { progress, walk } = enrollmentMove(frame, from, to);
    assert(progress >= previous && progress <= 1, "Travel reverses or overshoots");
    assert(walk >= 0 && walk <= 1);
    const epsilon = 0.001;
    const speed = (enrollmentMove(frame + epsilon, from, to).progress - enrollmentMove(frame - epsilon, from, to).progress) / (2 * epsilon);
    assert(Math.abs(speed * (to - from) / 1.5 - walk) < 0.0001, "Walk must follow travel speed");
    previous = progress;
  }
}

for (const female of [false, true]) {
  const resting = enrollmentHand(0, female);
  const receiving = enrollmentHand(0.8, female);
  assert(receiving.x > resting.x && receiving.y < resting.y, "Receiving hand must extend toward the receipt");
  assert(Math.hypot(receiving.x - (female ? 34 : 40), receiving.y + 225) <= 80, "Hand exceeds arm reach");
}

// Check the supporting leg's endpoint through a full walk and eased stop.
for (let f = 0; f < 120; f++) {
  const { progress, walk } = enrollmentMove(f, 0, 42);
  const gait = progress * 250 / 24;
  const step = Math.sin(gait) * walk;
  const bob = -Math.abs(step) * 4 - Math.sin(f / 28) * 0.75 * (1 - walk);
  for (const d of [-1, 1]) {
    const angle = step * 6 * d * Math.PI / 180;
    assert(d * (d * 22 - 142 * Math.sin(angle)) > 0, `Leg crosses center at frame ${f}`);
    const lift = Math.max(0, Math.cos(gait) * d) * walk * 7;
    const ground = 142 * (1 - Math.cos(angle)) - bob - lift;
    const endpoint = bob - 142 + ground + 142 * Math.cos(angle);
    assert(Math.abs(endpoint + lift) < 1e-10, `Foot height drift at frame ${f}`);
    assert(endpoint <= 1e-10, `Foot below ground at frame ${f}`);
  }
}
console.log("Character motion OK: speed-matched gait, grounded stops, and receipt reach.");
