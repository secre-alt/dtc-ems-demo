import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import ts from "typescript";

const code = ts.transpileModule(await readFile("remotion.config.ts", "utf8"), {
  compilerOptions: { module: ts.ModuleKind.CommonJS },
}).outputText;
for (const command of ["render", "studio"]) {
  let premount;
  const Config = {
    setRspack() {},
    setVideoImageFormat() {},
    setOverwriteOutput() {},
    setDefaultPremountInSeconds(value) {
      premount = value;
    },
  };
  new Function("require", "exports", "process", code)(
    () => ({ Config }),
    {},
    { argv: ["node", "remotion", command] },
  );
  assert.equal(premount, command === "render" ? 0 : 2);
}
console.log("Exports avoid scene preloading; Studio keeps its preview buffer.");
