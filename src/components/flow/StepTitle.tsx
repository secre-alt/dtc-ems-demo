// A step title that shrinks into the header, adapted from the
// "title-demote-to-label" shot in video-shotcraft (Apache-2.0,
// https://github.com/Vincentwei1021/video-shotcraft).
import { AbsoluteFill, Easing, interpolate } from "remotion";
import { theme } from "../../config/theme";
import { clamp, ease, font } from "./shared";

// The height of the header above the recording.
export const HEADER = 120;
// The title holds for a second, shrinks from here and lands 26 frames later.
export const DEMOTE = 46;

const HERO = 150;
const LABEL = 56;
const LABEL_X = 172;

const demote = (frame: number) =>
  interpolate(frame, [DEMOTE, DEMOTE + 26], [0, 1], {
    ...clamp,
    // Leaves quickly and lands softly.
    easing: Easing.bezier(0.6, 0, 0.18, 1),
  });

export const StepTitle = ({
  frame,
  step,
  total,
  role,
  label,
  title,
}: {
  frame: number;
  step: number;
  total: number;
  role: string;
  label: string;
  title: string;
}) => {
  const d = demote(frame);
  const speed = demote(frame + 0.5) - demote(frame - 0.5);
  const rise = interpolate(frame, [0, 16], [0, 1], { ...clamp, easing: ease });
  const aside = rise * interpolate(frame, [DEMOTE, DEMOTE + 6], [1, 0], clamp);
  const number = interpolate(frame, [DEMOTE + 20, DEMOTE + 30], [0, 1], clamp);
  const mix = (a: number, b: number) => a + (b - a) * d;
  const centered = {
    position: "absolute",
    left: 0,
    right: 0,
    textAlign: "center",
    opacity: aside,
  } as const;
  return (
    <AbsoluteFill style={{ fontFamily: font, pointerEvents: "none" }}>
      <div
        style={{
          ...centered,
          top: 330,
          fontSize: 40,
          fontWeight: 700,
          color: theme.blue,
        }}
      >
        Step {step} of {total} · {role}
      </div>
      <div
        style={{
          position: "absolute",
          left: mix(960, LABEL_X),
          top: mix(500, HEADER / 2),
          // The hold breathes a little before the title leaves.
          transform: `translate(${-(1 - d) * 50}%, -50%) scale(${mix(1 + 0.015 * interpolate(frame, [16, DEMOTE], [0, 1], clamp), LABEL / HERO)})`,
          transformOrigin: "left center",
          whiteSpace: "nowrap",
          fontSize: HERO,
          fontWeight: 800,
          lineHeight: 1.2,
          color: theme.ink,
          filter: speed > 0.01 ? `blur(${Math.min(5, speed * 30)}px)` : "none",
          // Rises out from under a hidden edge.
          clipPath: `inset(0 0 ${(1 - rise) * 100}% 0)`,
          translate: `0px ${(1 - rise) * 60}px`,
        }}
      >
        {label}
      </div>
      <div
        style={{
          ...centered,
          top: 620,
          fontSize: 44,
          fontWeight: 500,
          color: "#526174",
        }}
      >
        {title}
      </div>
      <div
        style={{
          position: "absolute",
          left: 56,
          top: HEADER / 2,
          translate: "0px -50%",
          fontSize: 40,
          fontWeight: 700,
          color: theme.blue,
          whiteSpace: "nowrap",
          opacity: number,
          clipPath: `inset(0 ${(1 - number) * 100}% 0 0)`,
        }}
      >
        {String(step).padStart(2, "0")} /
      </div>
    </AbsoluteFill>
  );
};
