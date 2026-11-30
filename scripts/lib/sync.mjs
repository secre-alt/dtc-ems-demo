// A recorded video starts at a slightly different moment than the recorder's
// clock, by an amount that varies between computers. Each clip therefore shows
// a short colour flash, and we measure where it landed in the saved file.
import { execFile } from "node:child_process";
import { promisify } from "node:util";
import { RenderInternals } from "@remotion/renderer";

const run = promisify(execFile);

const FLASH_ID = "demo-sync-flash";

// Returns the recorder time at which the flash was removed.
export const flash = async (actor) => {
  await actor.page.evaluate((id) => {
    const cover = document.createElement("div");
    cover.id = id;
    cover.style.cssText =
      "position:fixed;inset:0;z-index:2147483647;background:#ff00ff";
    document.documentElement.append(cover);
    // The recorder saves a frame only when the screen changes, so keep the
    // flash changing (by an invisible amount) while it is up.
    let odd = false;
    cover.timer = setInterval(() => {
      odd = !odd;
      cover.style.background = odd ? "#fe00fe" : "#ff00ff";
    }, 40);
    // Start counting only after the flash has really been drawn.
    return new Promise((drawn) =>
      requestAnimationFrame(() => requestAnimationFrame(() => drawn())),
    );
  }, FLASH_ID);
  await actor.wait(1000);
  const removed = actor.now();
  await actor.page.evaluate((id) => {
    const cover = document.getElementById(id);
    clearInterval(cover.timer);
    cover.remove();
  }, FLASH_ID);
  await actor.wait(500);
  return removed;
};

// Decode in order: browser WebM seeks can report seeked with a stale frame.
export const findFlashEnd = async (file, latest) => {
  const ffmpeg = RenderInternals.getExecutablePath({
    type: "ffmpeg",
    indent: false,
    logLevel: "error",
  });
  const { stdout } = await run(
    ffmpeg,
    [
      "-v",
      "error",
      "-i",
      file,
      "-t",
      String(latest),
      "-vf",
      "scale=1:1",
      "-r",
      "25",
      "-fps_mode",
      "cfr",
      "-f",
      "image2pipe",
      "-c:v",
      "rawvideo",
      "-pix_fmt",
      "rgb24",
      "pipe:1",
    ],
    { encoding: "buffer", windowsHide: true, maxBuffer: 10 * 1024 * 1024 },
  );
  let last = -1;
  for (let i = 0; i < stdout.length; i += 3) {
    const [r, g, b] = stdout.subarray(i, i + 3);
    if (r > 180 && g < 90 && b > 180) last = i / 3;
  }
  // Allow two samples for frame rounding at the marker boundary.
  return last < 0 || last >= stdout.length / 3 - 2 ? null : (last + 2) / 25;
};
