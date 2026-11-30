// Before each step, one line types in the middle of the screen. It lifts away
// and a short name takes its place in the header above the recording.
import { AbsoluteFill, Easing, interpolate } from "remotion";
import { Kinetic } from "./Kinetic";
import { clamp, ease, font } from "../flow/shared";

// The height of the header above the recording.
export const HEADER = 120;
// The line leaves from here. The recording starts to arrive soon after.
export const DEMOTE = 52;

export const StepTitle = ({
  frame,
  step,
  label,
  title,
  fade,
}: {
  frame: number;
  step: number;
  label: string;
  title: string;
  // 1 while the header should show.
  fade: number;
}) => {
  const lift = interpolate(frame, [DEMOTE, DEMOTE + 14], [0, 1], {
    ...clamp,
    easing: Easing.bezier(0.55, 0, 0.85, 0.35),
  });
  const header = interpolate(frame, [DEMOTE + 10, DEMOTE + 24], [0, 1], {
    ...clamp,
    easing: ease,
  });
  return (
    <AbsoluteFill style={{ fontFamily: font, pointerEvents: "none" }}>
      {lift < 1 && (
        <AbsoluteFill
          style={{
            alignItems: "center",
            justifyContent: "center",
            opacity: 1 - lift,
            filter: lift > 0 ? `blur(${lift * 16}px)` : "none",
            translate: `0px ${-380 * lift}px`,
            // The line drifts closer while it is read.
            scale: String(
              1 + 0.04 * interpolate(frame, [0, DEMOTE], [0, 1], clamp),
            ),
          }}
        >
          <div
            style={{
              maxWidth: 1360,
              textAlign: "center",
              fontSize: 84,
              fontWeight: 500,
              lineHeight: 1.28,
            }}
          >
            <Kinetic frame={frame} text={title} start={3} speed={1.7} />
          </div>
        </AbsoluteFill>
      )}
      <div
        style={{
          position: "absolute",
          left: 0,
          right: 0,
          top: HEADER / 2,
          translate: `0px calc(-50% + ${(1 - header) * 36}px)`,
          textAlign: "center",
          fontSize: 54,
          fontWeight: 500,
          color: "#fff",
          opacity: header * fade,
          filter: header < 1 ? `blur(${(1 - header) * 10}px)` : "none",
        }}
      >
        {label}
      </div>
      <div
        style={{
          position: "absolute",
          left: 56,
          top: HEADER / 2,
          translate: "0px -50%",
          fontSize: 36,
          fontWeight: 700,
          color: "#7FAAFF",
          opacity: header * fade,
        }}
      >
        {String(step).padStart(2, "0")} /
      </div>
    </AbsoluteFill>
  );
};
