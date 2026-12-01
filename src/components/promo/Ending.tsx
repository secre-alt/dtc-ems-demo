// The ending: the features ticked off in a list, then a flash to a bright
// screen where the closing words land one beat apart, then the DTC name.
import {
  AbsoluteFill,
  Easing,
  Img,
  interpolate,
  staticFile,
  useCurrentFrame,
} from "remotion";
import { theme } from "../../config/theme";
import { clamp, ease, font } from "../flow/shared";
import { Backdrop, NIGHT } from "./Backdrop";
import { Cue } from "./Cue";
import { GREEN } from "./Result";
import { BEAT } from "./beat";

// Where the list gives way to the closing words, and those to the name.
export const LINE = BEAT * 6;
export const BRAND = BEAT * 14;
export const ENDING = BEAT * 24;

const land = Easing.bezier(0.22, 0.8, 0.24, 1);
const overshoot = Easing.bezier(0.34, 1.6, 0.44, 1);
const WIDTH = 1180;
const ROW = 140;

export type Recap = { name: string; detail: string };

export const Ending = ({
  rows,
  words,
}: {
  rows: Recap[];
  // One short word for each feature.
  words: string[];
}) => {
  const frame = useCurrentFrame();
  const top = (1080 - rows.length * (ROW + 28) + 28) / 2;
  const listGone = interpolate(frame, [LINE - 10, LINE], [0, 1], {
    ...clamp,
    easing: ease,
  });
  const flash = interpolate(frame, [LINE - 4, LINE + 4], [0, 1], clamp);
  const lineGone = interpolate(frame, [BRAND - 9, BRAND], [0, 1], clamp);
  const brand = interpolate(frame, [BRAND, BRAND + 16], [0, 1], {
    ...clamp,
    easing: land,
  });
  const school = interpolate(frame, [BRAND + BEAT, BRAND + BEAT + 14], [0, 1], {
    ...clamp,
    easing: land,
  });
  const together = interpolate(
    frame,
    [LINE + BEAT * words.length, LINE + BEAT * words.length + 14],
    [0, 1],
    { ...clamp, easing: land },
  );
  return (
    <AbsoluteFill style={{ fontFamily: font, backgroundColor: NIGHT }}>
      <AbsoluteFill
        style={{
          opacity: interpolate(frame, [ENDING - 14, ENDING - 1], [1, 0], clamp),
        }}
      >
        <Backdrop />
        {frame < LINE && (
          <AbsoluteFill
            style={{
              opacity: 1 - listGone,
              scale: String(1 + 0.15 * listGone),
              filter: listGone > 0 ? `blur(${listGone * 12}px)` : "none",
            }}
          >
            {rows.map((row, i) => {
              const from = i * BEAT;
              const t = interpolate(frame, [from, from + 14], [0, 1], {
                ...clamp,
                easing: land,
              });
              const tick = interpolate(frame, [from + 18, from + 28], [0, 1], {
                ...clamp,
                easing: overshoot,
              });
              return (
                <div
                  key={row.name}
                  style={{
                    position: "absolute",
                    left: (1920 - WIDTH) / 2,
                    top: top + i * (ROW + 28),
                    width: WIDTH,
                    height: ROW,
                    boxSizing: "border-box",
                    padding: "0 48px",
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "space-between",
                    borderRadius: 28,
                    backgroundColor: "#F8FAFF",
                    boxShadow: "0 18px 50px rgba(0,0,0,.35)",
                    color: "#0B1020",
                    opacity: t,
                    translate: `0px ${(1 - t) * 80}px`,
                    scale: String(0.9 + 0.1 * t),
                  }}
                >
                  <div>
                    <div style={{ fontSize: 46, fontWeight: 700 }}>
                      {row.name}
                    </div>
                    <div
                      style={{
                        fontSize: 30,
                        fontWeight: 500,
                        color: "#5A6786",
                      }}
                    >
                      {row.detail}
                    </div>
                  </div>
                  <div
                    style={{
                      width: 72,
                      height: 72,
                      borderRadius: 72,
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "center",
                      backgroundColor: GREEN,
                      fontSize: 46,
                      fontWeight: 700,
                      scale: String(tick),
                    }}
                  >
                    ✓
                  </div>
                </div>
              );
            })}
          </AbsoluteFill>
        )}
        <AbsoluteFill style={{ opacity: flash }}>
          <Backdrop light />
        </AbsoluteFill>
        {frame >= LINE && frame < BRAND && (
          <AbsoluteFill
            style={{
              alignItems: "center",
              justifyContent: "center",
              opacity: 1 - lineGone,
              filter: lineGone > 0 ? `blur(${lineGone * 12}px)` : "none",
              scale: String(
                1 + 0.05 * interpolate(frame, [LINE, BRAND], [0, 1], clamp),
              ),
            }}
          >
            <div style={{ display: "flex", gap: 48 }}>
              {words.map((word, i) => {
                const from = LINE + i * BEAT;
                const t = interpolate(frame, [from, from + 10], [0, 1], {
                  ...clamp,
                  easing: land,
                });
                return (
                  <span
                    key={word}
                    style={{
                      fontSize: 140,
                      fontWeight: 700,
                      color: i === words.length - 1 ? theme.blue : "#0B1020",
                      opacity: t,
                      scale: String(1.7 - 0.7 * t),
                      filter: t < 1 ? `blur(${(1 - t) * 16}px)` : "none",
                    }}
                  >
                    {word}.
                  </span>
                );
              })}
            </div>
            <div
              style={{
                marginTop: 36,
                fontSize: 58,
                fontWeight: 500,
                color: "#33415F",
                opacity: together,
                translate: `0px ${(1 - together) * 30}px`,
              }}
            >
              All in one system.
            </div>
          </AbsoluteFill>
        )}
        {frame >= BRAND && (
          <AbsoluteFill
            style={{ alignItems: "center", justifyContent: "center" }}
          >
            <div
              style={{
                display: "flex",
                alignItems: "center",
                gap: 40,
                opacity: brand,
                filter: brand < 1 ? `blur(${(1 - brand) * 20}px)` : "none",
                scale: String(1.25 - 0.25 * brand),
              }}
            >
              <Img
                src={staticFile("assets/branding/DTC-LOGO.png")}
                style={{ height: 190 }}
              />
              <span
                style={{ fontSize: 150, fontWeight: 700, color: "#0B1020" }}
              >
                DTC <span style={{ color: theme.blue }}>EMS</span>
              </span>
            </div>
            <div
              style={{
                marginTop: 56,
                padding: "18px 52px",
                borderRadius: 60,
                backgroundColor: "#0B1020",
                color: "#fff",
                fontSize: 36,
                fontWeight: 500,
                opacity: school,
                translate: `0px ${(1 - school) * 36}px`,
              }}
            >
              Danao Technological College
            </div>
          </AbsoluteFill>
        )}
      </AbsoluteFill>
      {rows.map((row, i) => (
        <Cue key={row.name} at={i * BEAT} sound="promo-pop" />
      ))}
      {rows.map((row, i) => (
        <Cue key={row.detail} at={i * BEAT + 18} sound="click" />
      ))}
      <Cue at={LINE - 12} sound="promo-whoosh" volume={0.85} />
      {words.map((word, i) => (
        <Cue
          key={word}
          at={LINE + i * BEAT}
          sound="promo-impact"
          volume={0.45}
        />
      ))}
      <Cue at={BRAND - 36} sound="promo-riser" volume={0.65} />
      <Cue at={BRAND} sound="promo-impact" volume={0.85} />
      <Cue at={BRAND + 5} sound="promo-shimmer" volume={0.6} />
    </AbsoluteFill>
  );
};
