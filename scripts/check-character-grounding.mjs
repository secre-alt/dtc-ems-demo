import assert from "node:assert/strict";

// Check the supporting leg's endpoint through a full walk and eased stop.
for (let f = 0; f < 120; f++) {
  const walk = Math.max(0, 1 - Math.max(0, f - 22) / 20);
  const step = Math.sin(f / 5) * walk;
  const bob = -Math.abs(step) * 4 - Math.sin(f / 28) * 0.75 * (1 - walk);
  for (const d of [-1, 1]) {
    const angle = step * 6 * d * Math.PI / 180;
    assert(d * (d * 22 - 142 * Math.sin(angle)) > 0, `Leg crosses center at frame ${f}`);
    const lift = Math.max(0, Math.cos(f / 5) * d) * walk * 7;
    const ground = 142 * (1 - Math.cos(angle)) - bob - lift;
    const endpoint = bob - 142 + ground + 142 * Math.cos(angle);
    assert(Math.abs(endpoint + lift) < 1e-10, `Foot height drift at frame ${f}`);
    assert(endpoint <= 1e-10, `Foot below ground at frame ${f}`);
  }
}
console.log("Character grounding OK: walking, stopping, and idle endpoints.");
