import assert from "node:assert/strict";
import { readdir, readFile } from "node:fs/promises";
import { findFlashEnd } from "./lib/sync.mjs";

const root = "public/assets/recordings";
let checked = 0;
for (const folder of await readdir(root, { withFileTypes: true })) {
  if (!folder.isDirectory()) continue;
  const path = `${root}/${folder.name}`;
  let flow;
  try {
    flow = JSON.parse(await readFile(`${path}/flow.json`, "utf8"));
  } catch (error) {
    if (error.code === "ENOENT") continue;
    throw error;
  }
  for (const scene of flow.scenes) {
    const end = await findFlashEnd(`${path}/${scene.file}`, scene.trim + 5);
    assert.notEqual(
      end,
      null,
      `${folder.name}/${scene.id}: timing marker not found`,
    );
    assert(
      scene.trim >= end,
      `${folder.name}/${scene.id}: trim ${scene.trim.toFixed(3)}s exposes timing marker ending at ${end.toFixed(3)}s`,
    );
    checked++;
  }
}
assert(checked > 0, "No recorded clips found");
console.log(`${checked} clips start after their timing markers.`);
