/**
 * Note: When using the Node.JS APIs, the config file
 * doesn't apply. Instead, pass options directly to the APIs.
 *
 * All configuration options: https://remotion.dev/docs/config
 */

import { Config } from "@remotion/cli/config";

Config.setRspack(true);
Config.setVideoImageFormat("jpeg");
Config.setOverwriteOutput(true);
// Keep upcoming recordings out of memory until the current export scene ends.
Config.setDefaultPremountInSeconds(process.argv.includes("render") ? 0 : 2);

// The low-memory renderer limits x264 separately from browser concurrency.
if (process.env.DTC_LOW_MEMORY_RENDER === "1") {
  Config.overrideFfmpegCommand(({ type, args }) =>
    type === "stitcher" && args.includes("libx264")
      ? [...args.slice(0, -1), "-threads", "1", ...args.slice(-1)]
      : args,
  );
}
