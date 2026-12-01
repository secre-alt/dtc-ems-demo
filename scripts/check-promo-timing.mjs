import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import ts from "typescript";

// Load the pure clip planner without the React video components.
const source = await readFile("src/components/promo/focus.ts", "utf8");
const compiled = ts.transpileModule(source, {
  compilerOptions: { module: ts.ModuleKind.CommonJS },
}).outputText;
const module = { exports: {} };
new Function("require", "exports", compiled)((name) => {
  if (name.endsWith("/shared")) return { FPS: 30 };
  if (name === "./beat") return { BEAT: 18 };
  throw new Error(`Unexpected planner dependency: ${name}`);
}, module.exports);
const { plan } = module.exports;
// Reproduce long application entry without depending on private recordings.
for (const scene of [
  {
    id: "application",
    trim: 6.5,
    end: 74,
    events: [
      { type: "key", time: 16.5 },
      { type: "click", time: 20 },
      { type: "key", time: 48.1 },
      { type: "click", time: 65 },
      { type: "wide", time: 69 },
    ],
  },
  {
    id: "short-form",
    trim: 1,
    end: 5,
    events: [
      { type: "key", time: 2 },
      { type: "key", time: 3 },
    ],
  },
  { id: "result-only", trim: 1, end: 8, events: [] },
]) {
  for (const moment of ["typing", "result", "complete", 3]) {
    const { parts } = plan(scene, moment);
    let end = 0;
    for (const part of parts) {
      assert.equal(part.at, end, `${scene.id}: gap in footage`);
      assert(part.frames > 0 && Number.isInteger(part.frames));
      assert(part.from >= scene.trim);
      assert(
        part.from + (part.frames / 30) * part.speed <= scene.end - 0.5 + 1e-6,
      );
      end += part.frames;
    }
    assert.equal(end % 18, 0, `${scene.id}: cut misses music beat`);
    if (moment === "complete") {
      assert.equal(parts[0].from, scene.trim, "Complete scene skips setup");
      assert.equal(parts[0].speed, 1, "Complete scene changes action speed");
      assert.equal(parts.length, 2, "Complete scene must play then hold");
      assert.equal(parts[1].speed, 0);
      assert(parts[1].frames >= 90, "Confirmation needs three seconds to read");
      assert.equal(parts[1].from, parts[0].from + parts[0].frames / 30);
      assert(scene.end - 0.5 - parts[1].from < 1 / 30 + 1e-6);
    }
    const lastKey = scene.events.filter((event) => event.type === "key").at(-1);
    if (moment === "typing" && lastKey) {
      const last = parts.at(-1);
      assert(end <= 240, "Typing highlight is too long for a promo");
      assert(
        last.from + ((last.frames - 18) / 30) * last.speed >=
          scene.events.find((e) => e.type === "key").time,
      );
    }
  }
}
// The application cuts from the middle name to the review, then plays on
// through Submit and holds the confirmation.
const typed = (click, keys) => [
  { type: "click", time: click },
  ...keys.map((time) => ({ type: "key", time })),
];
{
  const { parts } = plan(
    {
      id: "two-fields",
      trim: 2,
      end: 20,
      events: [...typed(3, [3.4, 4.5]), ...typed(10, [10.4, 13])],
    },
    "typing",
  );
  const played = parts[0];
  const finish = played.from + (played.frames / 30) * played.speed;
  assert(
    played.from <= 3.4 && finish >= 5,
    "First field must finish and settle",
  );
  assert(finish < 10, "Do not start a second field and cut it off");
}
const application = {
  id: "application-cut",
  trim: 2,
  end: 61,
  events: [
    { type: "click", time: 5 },
    { type: "wide", time: 9 },
    ...typed(11, [11.3, 11.6]),
    ...typed(13, [13.4, 13.8]),
    ...typed(15, [15.7, 16]),
    { type: "click", time: 17.6 },
    { type: "wide", time: 22 },
    ...typed(24, [24.2, 26]),
    { type: "click", time: 48 },
    { type: "wide", time: 49 },
    { type: "click", time: 53 },
    { type: "click", time: 56 },
    { type: "wide", time: 57 },
  ],
};
{
  const { parts } = plan(application, "application");
  const [form, rest, hold] = parts;
  assert.equal(parts.length, 3);
  assert(form.from <= 11.3);
  assert(Math.abs(form.from + (form.frames / 30) * form.speed - 16.8) < 0.06);
  assert(Math.abs(rest.from - 48.8) < 1e-6);
  assert.equal(rest.at, form.frames);
  assert.equal(hold.at, form.frames + rest.frames);
  assert(
    rest.from + (rest.frames / 30) * rest.speed > 59,
    "Confirmation is cut off",
  );
  assert(hold.speed === 0 && hold.frames >= 60);
  assert(hold.at + hold.frames <= 25 * 30, "Application is too long");
  assert.equal((hold.at + hold.frames) % 18, 0);
}
console.log(
  "Promo clips finish typing, stay within recordings, and cut on beats.",
);
