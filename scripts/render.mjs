// Renders one of the videos to out/<name>.mp4.
//
//   npm run render                     the promo
//   npm run render -- LiveDemoPilot    another video
//   npm run render:draft               half size, for a quick look
import { spawn } from "node:child_process";
import { mkdirSync } from "node:fs";

const videos = [
  "PromoDemo",
  "PromoDemoV2",
  "FullFlowDemo",
  "LiveDemoPilot",
  "AppointmentDemo",
];
const args = process.argv.slice(2);
const draft = args.includes("--draft");
const id = args.find((arg) => !arg.startsWith("--")) ?? "PromoDemo";
if (!videos.includes(id)) {
  console.error(`Unknown video "${id}". Choose one of: ${videos.join(", ")}`);
  process.exit(1);
}
mkdirSync("out", { recursive: true });
const output = `out/${id}${draft ? "-draft" : ""}.mp4`;
const child = spawn(
  process.execPath,
  [
    "node_modules/@remotion/cli/remotion-cli.js",
    "render",
    id,
    output,
    "--codec=h264",
    "--pixel-format=yuv420p",
    "--concurrency=1",
    "--disallow-parallel-encoding",
    "--media-cache-size-in-bytes=268435456",
    "--offthreadvideo-cache-size-in-bytes=268435456",
    "--offthreadvideo-video-threads=1",
    ...(draft ? ["--scale=0.5"] : []),
  ],
  { stdio: "inherit", windowsHide: true },
);
child.on("error", () => {
  console.error("The renderer could not start. Run npm install first.");
  process.exitCode = 1;
});
child.on("exit", (code) => {
  if (code === 0) console.log(`Saved ${output}`);
  process.exitCode = code ?? 1;
});
