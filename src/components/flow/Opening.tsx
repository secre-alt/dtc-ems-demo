// Brand opening, adapted from the "brand-ink-open" shot in video-shotcraft
// (Apache-2.0, https://github.com/Vincentwei1021/video-shotcraft), restyled
// with the DTC logo, colors and typeface.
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
import { clamp, font } from "./shared";

export const OPENING = 112;
const WORDMARK = "DTC EMS";

// A letter or logo pressed onto the page: large and soft, then sharp.
export const press = (frame: number, delay: number) => {
  const t = interpolate(frame, [delay, delay + 12], [0, 1], {
    ...clamp,
    easing: Easing.bezier(0.2, 0.7, 0.25, 1),
  });
  return {
    display: "inline-block",
    whiteSpace: "pre",
    opacity: t,
    scale: String(1.6 - 0.6 * t),
    transformOrigin: "center bottom",
    filter: t < 1 ? `blur(${(1 - t) * 6}px)` : "none",
  } as const;
};

export const Opening = ({ subtitle }: { subtitle: string }) => {
  const frame = useCurrentFrame();
  // Crosshair: the vertical line is drawn first, then the horizontal one.
  const down = interpolate(frame, [0, 9], [100, 0], {
    ...clamp,
    easing: Easing.bezier(0.3, 0, 0.2, 1),
  });
  const across = interpolate(frame, [8, 18], [100, 0], clamp);
  const crossFade = interpolate(frame, [24, 34], [1, 0], clamp);
  // The subtitle types itself from frame 40.
  const typed = Math.floor(Math.max(0, frame - 40) / 0.7);
  // The whole lockup rests, then lifts away.
  const leave = interpolate(frame, [OPENING - 7, OPENING], [0, 1], {
    ...clamp,
    easing: Easing.bezier(0.4, 0, 0.5, 1),
  });
  return (
    <AbsoluteFill style={{ backgroundColor: theme.paper, fontFamily: font }}>
      {/* The thump in this sound lands as the name settles. */}
      <Sequence from={30}>
        <Audio src={staticFile("assets/audio/chapter.wav")} volume={0.8} />
      </Sequence>
      <svg
        width={72}
        height={72}
        viewBox="0 0 64 64"
        style={{
          position: "absolute",
          left: 924,
          top: 130,
          opacity: crossFade,
        }}
      >
        {[
          { x1: 32, y1: 2, x2: 32, y2: 62, offset: down },
          { x1: 2, y1: 32, x2: 62, y2: 32, offset: across },
        ].map(({ offset, ...line }) => (
          <line
            key={line.x1}
            {...line}
            stroke={theme.blue}
            strokeWidth={5}
            strokeLinecap="round"
            pathLength={100}
            strokeDasharray={100}
            strokeDashoffset={offset}
          />
        ))}
      </svg>
      <AbsoluteFill
        style={{
          alignItems: "center",
          justifyContent: "center",
          opacity: 1 - leave,
          translate: `0px ${-40 * leave}px`,
          scale: String(1 - 0.12 * leave),
        }}
      >
        <div style={press(frame, 10)}>
          <Img
            src={staticFile("assets/branding/DTC-LOGO.png")}
            style={{ height: 210, display: "block" }}
          />
        </div>
        <div
          style={{
            marginTop: 28,
            fontSize: 132,
            fontWeight: 800,
            lineHeight: 1.1,
            color: theme.ink,
          }}
        >
          {WORDMARK.split("").map((letter, i) => (
            <span key={i} style={press(frame, 16 + i * 3)}>
              {letter}
            </span>
          ))}
        </div>
        <div
          style={{
            display: "flex",
            alignItems: "center",
            height: 60,
            marginTop: 26,
            fontSize: 40,
            fontWeight: 500,
            color: "#526174",
            whiteSpace: "pre",
          }}
        >
          {/* The hidden rest of the line keeps it from sliding while typing. */}
          <span>{subtitle.slice(0, typed)}</span>
          <span style={{ visibility: "hidden" }}>{subtitle.slice(typed)}</span>
        </div>
        <div
          style={{
            width: interpolate(frame, [58, 72], [0, 280], clamp),
            height: 6,
            borderRadius: 3,
            marginTop: 20,
            backgroundColor: theme.gold,
          }}
        />
      </AbsoluteFill>
    </AbsoluteFill>
  );
};
