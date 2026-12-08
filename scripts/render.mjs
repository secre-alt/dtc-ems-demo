// Render in fresh browser processes so long exports cannot accumulate Chrome resources.
import { spawn } from "node:child_process";
import {
  mkdirSync,
  mkdtempSync,
  writeFileSync,
  rmSync,
  renameSync,
} from "node:fs";
import { resolve, join } from "node:path";
import { pathToFileURL } from "node:url";
import { RenderInternals, selectComposition } from "@remotion/renderer";

export const frameRanges = (duration, size) => {
  if (
    !Number.isInteger(duration) ||
    duration < 1 ||
    !Number.isInteger(size) ||
    size < 1
  ) {
    throw new Error("Frame counts must be positive integers.");
  }
  return Array.from({ length: Math.ceil(duration / size) }, (_, i) => [
    i * size,
    Math.min(duration - 1, (i + 1) * size - 1),
  ]);
};

const run = (command, args) =>
  new Promise((resolveRun, reject) => {
    const child = spawn(command, args, {
      stdio: "inherit",
      windowsHide: true,
      env: { ...process.env, DTC_LOW_MEMORY_RENDER: "1" },
    });
    child.once("error", reject);
    child.once("exit", (code, signal) =>
      code === 0
        ? resolveRun()
        : reject(new Error(`Renderer exited with ${signal ?? code}.`)),
    );
  });
const cli = (...args) =>
  run(process.execPath, [
    "node_modules/@remotion/cli/remotion-cli.js",
    ...args,
  ]);

async function main() {
  const videos = [
    "PromoDemo",
    "PromoDemoV2",
    "DefenseHighlights",
    "DefenseHighlightsV2",
    "FullFlowDemo",
    "LiveDemoPilot",
    "AppointmentDemo",
    "SectionAssignmentDemo",
    "EnrollmentStepsDemo",
    "EnrollmentStepsV2",
    "CcsLogoReveal",
  ];
  const args = process.argv.slice(2);
  const draft = args.includes("--draft");
  const id = args.find((arg) => !arg.startsWith("--")) ?? "PromoDemo";
  if (!videos.includes(id))
    throw new Error(
      `Unknown video "${id}". Choose one of: ${videos.join(", ")}`,
    );
  mkdirSync("out", { recursive: true });
  const output = resolve(`out/${id}${draft ? "-draft" : ""}.mp4`);
  const work = mkdtempSync(resolve("out/render-"));
  const bundle = join(work, "bundle");
  try {
    await cli("bundle", "src/index.ts", `--out-dir=${bundle}`);
    const composition = await selectComposition({ serveUrl: bundle, id });
    const ranges = frameRanges(
      composition.durationInFrames,
      Math.round(composition.fps * 15),
    );
    const options = [
      "--concurrency=1",
      "--disallow-parallel-encoding",
      "--media-cache-size-in-bytes=268435456",
      "--offthreadvideo-cache-size-in-bytes=268435456",
      "--offthreadvideo-video-threads=1",
      ...(draft ? ["--scale=0.5"] : []),
    ];
    const files = [];
    for (const [index, [start, end]] of ranges.entries()) {
      const file = join(work, `part-${index}.mp4`);
      console.log(
        `Section ${index + 1}/${ranges.length}: frames ${start}-${end}`,
      );
      await cli(
        "render",
        bundle,
        id,
        file,
        "--codec=h264",
        "--pixel-format=yuv420p",
        "--muted",
        `--frames=${start}-${end}`,
        ...options,
      );
      files.push(`file 'part-${index}.mp4'`);
    }
    // One audio render avoids encoder padding and audible seams between sections.
    const audio = join(work, "audio.wav");
    await cli("render", bundle, id, audio, "--codec=wav", ...options);
    const list = join(work, "parts.txt");
    writeFileSync(list, files.join("\n"));
    const completed = join(work, "completed.mp4");
    await run(
      RenderInternals.getExecutablePath({
        type: "ffmpeg",
        indent: false,
        logLevel: "error",
      }),
      [
        "-v",
        "error",
        "-f",
        "concat",
        "-safe",
        "0",
        "-i",
        list,
        "-i",
        audio,
        "-map",
        "0:v:0",
        "-map",
        "1:a:0",
        "-c:v",
        "copy",
        "-c:a",
        "aac",
        "-movflags",
        "+faststart",
        completed,
      ],
    );
    renameSync(completed, output);
    rmSync(work, { recursive: true });
    console.log(`Saved ${output}`);
  } catch (error) {
    console.error(`Incomplete render files kept in ${work}`);
    throw error;
  }
}

if (
  process.argv[1] &&
  import.meta.url === pathToFileURL(resolve(process.argv[1])).href
) {
  main().catch((error) => {
    console.error(error.message);
    process.exitCode = 1;
  });
}
