import {
  Easing,
  cancelRender,
  continueRender,
  delayRender,
  staticFile,
} from "remotion";
import { theme } from "../../config/theme";

export const FPS = 30;
export const clamp = {
  extrapolateLeft: "clamp",
  extrapolateRight: "clamp",
} as const;
export const ease = Easing.bezier(0.45, 0, 0.1, 1);

// The app's own typeface.
export const font = `DemoPoppins, ${theme.font}`;

// The files ship with the project, so every frame uses the same font, even
// offline. A render stops if they cannot load, instead of switching fonts.
if (typeof document !== "undefined") {
  const handle = delayRender("Loading Poppins");
  Promise.all(
    [
      { file: "Poppins-Medium", weight: "500" },
      { file: "Poppins-Bold", weight: "700" },
    ].map(async ({ file, weight }) => {
      const face = new FontFace(
        "DemoPoppins",
        `url(${staticFile(`assets/fonts/${file}.ttf`)})`,
        { weight },
      );
      document.fonts.add(await face.load());
    }),
  ).then(
    () => continueRender(handle),
    (error) => cancelRender(error),
  );
}
