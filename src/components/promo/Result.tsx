// After each step, a ring closes, a check is drawn and the result is named.
// The recorders stop with an error unless the app shows each result.
import { Audio } from "@remotion/media";
import {
  AbsoluteFill,
  Easing,
  Sequence,
  interpolate,
  staticFile,
} from "remotion";
import { Kinetic } from "./Kinetic";
import { clamp, ease, font } from "../flow/shared";

export const RESULT = 54;
export const GREEN = "#4ADE9A";

export const Result = ({ frame, text }: { frame: number; text: string }) => {
  const ring = interpolate(frame, [2, 20], [0, 1], { ...clamp, easing: ease });
  const check = interpolate(frame, [15, 26], [0, 1], {
    ...clamp,
    easing: ease,
  });
  const pop = interpolate(frame, [20, 34], [0, 1], {
    ...clamp,
    easing: Easing.bezier(0.34, 1.5, 0.44, 1),
  });
  const leave = interpolate(frame, [RESULT - 8, RESULT], [0, 1], {
    ...clamp,
    easing: ease,
  });
  return (
    <AbsoluteFill
      style={{
        alignItems: "center",
        justifyContent: "center",
        fontFamily: font,
        opacity: 1 - leave,
        scale: String(1 + 0.1 * leave),
        filter: leave > 0 ? `blur(${leave * 10}px)` : "none",
      }}
    >
      <Sequence from={18}>
        <Audio src={staticFile("assets/audio/success.wav")} volume={0.55} />
      </Sequence>
      <svg
        width={240}
        height={240}
        viewBox="0 0 100 100"
        style={{
          overflow: "visible",
          scale: String(1 + 0.07 * Math.sin(Math.PI * pop)),
          filter: "drop-shadow(0 0 18px rgba(74,222,154,.75))",
        }}
      >
        <circle
          cx={50}
          cy={50}
          r={45}
          fill="none"
          stroke={GREEN}
          strokeWidth={4.5}
          strokeLinecap="round"
          pathLength={100}
          strokeDasharray={100}
          strokeDashoffset={100 * (1 - ring)}
          transform="rotate(-90 50 50)"
        />
        <path
          d="M30 51 L44 65 L71 37"
          fill="none"
          stroke={GREEN}
          strokeWidth={5.5}
          strokeLinecap="round"
          strokeLinejoin="round"
          pathLength={100}
          strokeDasharray={100}
          strokeDashoffset={100 * (1 - check)}
          opacity={check > 0 ? 1 : 0}
        />
      </svg>
      <div style={{ marginTop: 56, fontSize: 62, fontWeight: 500 }}>
        <Kinetic
          frame={frame}
          text={text}
          start={14}
          speed={1.8}
          caret={false}
          sound={false}
        />
      </div>
    </AbsoluteFill>
  );
};
