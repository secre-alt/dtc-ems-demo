// The end of a chapter: the steps just shown rise as layered cards, and the
// front card names the result.
// The recorders stop with an error unless the app shows each result.
import { AbsoluteFill, useCurrentFrame } from "remotion";
import { ease, font } from "../flow/shared";
import { RESULT } from "../promo/Result";
import {
  ACCENT,
  GREEN,
  INK,
  SOFT_INK,
  Sfx,
  Sky,
  Words,
  overshoot,
  tween,
} from "./ui";

const STAGGER = 2;
const FRONT_TOP = 640;

export const Stack = ({
  name,
  steps,
  result,
}: {
  name: string;
  // The captions of the chapter's highlights, in order.
  steps: string[];
  result: string;
}) => {
  const frame = useCurrentFrame();
  const leave = tween(frame, RESULT - 8, RESULT, ease);
  const front = steps.length * STAGGER;
  const gap = Math.min(116, (FRONT_TOP - 70) / Math.max(1, steps.length));
  const draw = tween(frame, front + 10, front + 22, ease);
  const card = (top: number, width: number, from: number) => {
    const t = tween(frame, from, from + 16);
    return {
      position: "absolute" as const,
      left: (1920 - width) / 2,
      top: top + (1 - t) * 760,
      width,
      height: 1200,
      boxSizing: "border-box" as const,
      borderRadius: 34,
      border: `3px solid ${ACCENT}`,
      background: "linear-gradient(#FFFFFF, var(--promo-peach, #E7F2FF) 45%, var(--promo-light, #D6EAFF))",
      boxShadow: "0 -14px 50px rgba(var(--promo-shadow-rgb, 34,82,170),.18)",
      opacity: tween(frame, from, from + 6),
    };
  };
  return (
    <AbsoluteFill style={{ fontFamily: font }}>
      <Sky kind="soft" still />
      <AbsoluteFill
        style={{
          transformOrigin: "50% 60%",
          scale: String(
            1 + 0.04 * tween(frame, 0, RESULT, (t) => t) + 0.12 * leave,
          ),
          opacity: 1 - leave,
          filter: leave > 0 ? `blur(${leave * 10}px)` : "none",
        }}
      >
        {steps.map((step, i) => (
          <div
            key={step}
            style={card(
              FRONT_TOP - gap * (steps.length - i),
              1260 - (steps.length - i) * 70,
              i * STAGGER,
            )}
          >
            <div
              style={{
                display: "flex",
                alignItems: "baseline",
                gap: 26,
                padding: "26px 56px",
                color: INK,
                fontSize: 40,
                fontWeight: 500,
                whiteSpace: "nowrap",
              }}
            >
              <span style={{ color: ACCENT, fontWeight: 700, fontSize: 30 }}>
                {String(i + 1).padStart(2, "0")}
              </span>
              {step}
            </div>
          </div>
        ))}
        <div style={card(FRONT_TOP, 1330, front)}>
          <div
            style={{
              display: "flex",
              flexDirection: "column",
              alignItems: "center",
              paddingTop: 52,
            }}
          >
            <div
              style={{
                display: "flex",
                alignItems: "center",
                gap: 24,
                color: SOFT_INK,
                fontSize: 38,
                fontWeight: 500,
              }}
            >
              <svg
                width={92}
                height={92}
                viewBox="0 0 100 100"
                style={{
                  scale: String(
                    0.5 + 0.5 * tween(frame, front + 6, front + 20, overshoot),
                  ),
                }}
              >
                <circle cx={50} cy={50} r={46} fill={GREEN} />
                <path
                  d="M29 52 L44 66 L72 36"
                  fill="none"
                  stroke="#FFFFFF"
                  strokeWidth={9}
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  pathLength={100}
                  strokeDasharray={100}
                  strokeDashoffset={100 * (1 - draw)}
                  opacity={draw > 0 ? 1 : 0}
                />
              </svg>
              {name}
            </div>
            <div
              style={{
                marginTop: 24,
                fontSize: 74,
                fontWeight: 700,
                letterSpacing: -1,
                textAlign: "center",
              }}
            >
              <Words text={result} start={front + 6} gap={2} accent={1} />
            </div>
          </div>
        </div>
      </AbsoluteFill>
      {steps.map((step, i) => (
        <Sfx key={step} at={i * STAGGER + 2} sound="promo2-pop" volume={0.35} />
      ))}
      <Sfx at={0} sound="promo2-air" volume={0.6} />
      <Sfx at={front + 12} sound="promo2-chime" volume={0.85} />
      <Sfx at={front + 10} sound="promo2-success" volume={0.55} />
      <Sfx at={RESULT - 14} sound="promo2-air" />
    </AbsoluteFill>
  );
};
