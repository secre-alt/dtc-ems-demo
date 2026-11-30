// The ending: every step ticked off in a list, then a flash to a bright screen
// with the closing line, then the DTC logo and name.
import { Audio } from "@remotion/media";
import {
  AbsoluteFill,
  Easing,
  Img,
  Sequence,
  interpolate,
  staticFile,
  useCurrentFrame,
} from "remotion";
import { theme } from "../../config/theme";
import { Backdrop, NIGHT } from "./Backdrop";
import { Kinetic } from "./Kinetic";
import { GREEN } from "./Result";
import { clamp, ease, font } from "../flow/shared";

// Where the list gives way to the closing line, and that to the name.
const LINE = 112;
const BRAND = 196;
export const ENDING = 290;

const land = Easing.bezier(0.22, 0.8, 0.24, 1);
const WIDTH = 1060;

export type Recap = { id: string; label: string; role: string };

const Row = ({
  top,
  height,
  from,
  children,
}: {
  top: number;
  height: number;
  from: number;
  children: React.ReactNode;
}) => {
  const frame = useCurrentFrame();
  const t = interpolate(frame, [from, from + 14], [0, 1], {
    ...clamp,
    easing: land,
  });
  return (
    <div
      style={{
        position: "absolute",
        left: (1920 - WIDTH) / 2,
        top,
        width: WIDTH,
        height,
        display: "flex",
        alignItems: "center",
        justifyContent: "space-between",
        padding: "0 44px",
        boxSizing: "border-box",
        borderRadius: 22,
        backgroundColor: "#F8FAFF",
        boxShadow: "0 18px 50px rgba(0,0,0,.35)",
        color: "#0B1020",
        opacity: t,
        translate: `0px ${(1 - t) * 70}px`,
        scale: String(0.92 + 0.08 * t),
      }}
    >
      {children}
    </div>
  );
};

export const Ending = ({
  steps,
  signoff,
}: {
  steps: Recap[];
  signoff: string;
}) => {
  const frame = useCurrentFrame();
  const height = Math.min(104, Math.floor(820 / (steps.length + 1)) - 16);
  const gap = 16;
  const total = (steps.length + 1) * (height + gap) - gap;
  const top = (1080 - total) / 2;
  const listGone = interpolate(frame, [LINE - 10, LINE], [0, 1], {
    ...clamp,
    easing: ease,
  });
  const flash = interpolate(frame, [LINE - 5, LINE + 5], [0, 1], clamp);
  const lineGone = interpolate(frame, [BRAND - 9, BRAND], [0, 1], clamp);
  const brand = interpolate(frame, [BRAND, BRAND + 16], [0, 1], {
    ...clamp,
    easing: land,
  });
  const school = interpolate(frame, [BRAND + 22, BRAND + 36], [0, 1], {
    ...clamp,
    easing: land,
  });
  // The list ticks faster when there are more steps.
  const beat = Math.min(10, Math.floor(60 / steps.length));
  return (
    <AbsoluteFill style={{ fontFamily: font, backgroundColor: NIGHT }}>
      <AbsoluteFill
        style={{
          opacity: interpolate(frame, [ENDING - 12, ENDING - 1], [1, 0], clamp),
        }}
      >
        <Backdrop />
        <Sequence from={LINE - 8}>
          <Audio src={staticFile("assets/audio/whoosh.wav")} volume={0.8} />
        </Sequence>
        <Sequence from={BRAND + 4}>
          <Audio src={staticFile("assets/audio/chapter.wav")} volume={0.9} />
        </Sequence>
        {frame < LINE && (
          <AbsoluteFill
            style={{
              opacity: 1 - listGone,
              scale: String(1 + 0.15 * listGone),
              filter: listGone > 0 ? `blur(${listGone * 12}px)` : "none",
            }}
          >
            <Row top={top} height={height} from={0}>
              <span style={{ fontSize: 38, fontWeight: 700 }}>Steps</span>
              <span style={{ fontSize: 38, fontWeight: 700 }}>Status</span>
            </Row>
            {steps.map((item, i) => {
              const from = 7 + i * beat;
              const tick = interpolate(frame, [from + 12, from + 22], [0, 1], {
                ...clamp,
                easing: Easing.bezier(0.34, 1.7, 0.44, 1),
              });
              return (
                <Row
                  key={item.id}
                  top={top + (i + 1) * (height + gap)}
                  height={height}
                  from={from}
                >
                  <span style={{ fontSize: 36, fontWeight: 700 }}>
                    {item.label}
                    <span
                      style={{
                        marginLeft: 22,
                        fontSize: 28,
                        fontWeight: 500,
                        color: "#5A6786",
                      }}
                    >
                      {item.role}
                    </span>
                  </span>
                  <span
                    style={{
                      width: 54,
                      height: 54,
                      borderRadius: 54,
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "center",
                      backgroundColor: GREEN,
                      fontSize: 34,
                      fontWeight: 700,
                      scale: String(tick),
                    }}
                  >
                    ✓
                  </span>
                  <Sequence from={from + 12} durationInFrames={6} layout="none">
                    <Audio
                      src={staticFile("assets/audio/click.wav")}
                      volume={0.7}
                    />
                  </Sequence>
                </Row>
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
            <div
              style={{
                maxWidth: 1300,
                textAlign: "center",
                fontSize: 86,
                fontWeight: 500,
                lineHeight: 1.28,
              }}
            >
              <Kinetic
                frame={frame}
                text={signoff}
                start={LINE + 4}
                speed={1.1}
                light
              />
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
                style={{ height: 180 }}
              />
              <span
                style={{ fontSize: 140, fontWeight: 700, color: "#0B1020" }}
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
                fontSize: 34,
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
    </AbsoluteFill>
  );
};
