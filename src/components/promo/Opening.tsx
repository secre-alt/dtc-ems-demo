// The opening: a question typed over floating paperwork, then "Meet", then the
// DTC logo, name and a glowing pill that says what the video shows.
import {
  AbsoluteFill,
  Easing,
  Img,
  interpolate,
  staticFile,
  useCurrentFrame,
} from "remotion";
import { theme } from "../../config/theme";
import { Backdrop } from "./Backdrop";
import { Kinetic } from "./Kinetic";
import { Cue } from "./Cue";
import { GlowPill } from "./Sections";
import { BEAT } from "./beat";
import { clamp, ease, font } from "../flow/shared";

// Where the question ends, and where "Meet" gives way to the name. The music's
// beat arrives with the name.
const HOOK = BEAT * 6;
const MEET = BEAT * 8;
export const OPENING = BEAT * 14;

const land = Easing.bezier(0.22, 0.8, 0.24, 1);

// Illustrations of paperwork, not app screens. They carry no data.
export const PAPERS = [
  { title: "Request form", x: 150, y: 110, w: 430, tilt: -7, dark: false },
  { title: "Queue number", x: 800, y: 40, w: 320, tilt: 4, dark: true },
  { title: "Logbook", x: 1370, y: 130, w: 420, tilt: 8, dark: false },
  { title: "Claim stub", x: 90, y: 760, w: 390, tilt: 6, dark: true },
  { title: "Official receipt", x: 730, y: 810, w: 440, tilt: -3, dark: false },
  { title: "Follow-up", x: 1450, y: 730, w: 360, tilt: -8, dark: true },
];

export const Paper = ({
  paper,
  index,
}: {
  paper: (typeof PAPERS)[0];
  index: number;
}) => {
  const frame = useCurrentFrame();
  const t = interpolate(frame, [18 + index * 4, 40 + index * 4], [0, 1], {
    ...clamp,
    easing: land,
  });
  // Drawn into the middle just before "Meet".
  const out = interpolate(frame, [HOOK - 12, HOOK], [0, 1], {
    ...clamp,
    easing: Easing.bezier(0.6, 0, 0.9, 0.4),
  });
  const dx = paper.x + paper.w / 2 - 960;
  const dy = paper.y + 110 - 540;
  const bar = paper.dark ? "rgba(255,255,255,.18)" : "var(--promo-peach, #DCE2EE)";
  return (
    <div
      style={{
        position: "absolute",
        left: paper.x,
        top: paper.y,
        width: paper.w,
        padding: 28,
        borderRadius: 18,
        backgroundColor: paper.dark ? "var(--promo-deep, rgba(255,255,255,.09))" : "var(--promo-paper, #F7F9FD)",
        border: "1px solid rgba(255,255,255,.18)",
        boxShadow: "0 30px 60px rgba(var(--promo-shadow-rgb, 0,0,0),var(--promo-paper-shadow-alpha, .5))",
        color: paper.dark ? "var(--promo-paper, #E6ECFA)" : "var(--promo-ink, #0B1020)",
        opacity: t * (1 - out),
        translate: `${dx * (0.5 * (1 - t) - 0.75 * out)}px ${dy * (0.5 * (1 - t) - 0.75 * out) + Math.sin(frame / 24 + index) * 9}px`,
        rotate: `${paper.tilt * t}deg`,
        scale: String(1 - 0.5 * out),
      }}
    >
      <div style={{ fontSize: 30, fontWeight: 700 }}>{paper.title}</div>
      {[0.92, 0.68, 0.8].map((width, i) => (
        <div
          key={i}
          style={{
            width: `${width * 100}%`,
            height: 16,
            marginTop: 20,
            borderRadius: 8,
            backgroundColor: bar,
          }}
        />
      ))}
    </div>
  );
};

export const Opening = ({
  hook,
  subtitle,
}: {
  hook: string;
  subtitle: string;
}) => {
  const frame = useCurrentFrame();
  // The question starts large and eases back as the paperwork arrives.
  const settle = interpolate(frame, [20, 46], [0, 1], {
    ...clamp,
    easing: ease,
  });
  const hookGone = interpolate(frame, [HOOK - 10, HOOK], [0, 1], clamp);
  // "Meet" focuses in, then whips away to the right.
  const meetIn = interpolate(frame, [HOOK, HOOK + 10], [0, 1], {
    ...clamp,
    easing: land,
  });
  const whip = interpolate(frame, [MEET - 7, MEET], [0, 1], {
    ...clamp,
    easing: Easing.bezier(0.7, 0, 1, 0.6),
  });
  const brand = interpolate(frame, [MEET, MEET + 14], [0, 1], {
    ...clamp,
    easing: land,
  });
  // The name makes room for the pill.
  const lift = interpolate(frame, [MEET + 22, MEET + 40], [0, 1], {
    ...clamp,
    easing: ease,
  });
  const pill = interpolate(frame, [MEET + 24, MEET + 40], [0, 1], {
    ...clamp,
    easing: land,
  });
  const leave = interpolate(frame, [OPENING - 9, OPENING], [0, 1], {
    ...clamp,
    easing: ease,
  });
  return (
    <AbsoluteFill style={{ fontFamily: font }}>
      <Backdrop glow={1 - 0.75 * interpolate(frame, [20, 40], [0, 1], clamp)} />
      {PAPERS.map((paper, i) => (
        <Cue key={paper.title} at={20 + i * 4} sound="promo-pop" volume={0.3} />
      ))}
      <Cue at={HOOK - 10} sound="promo-whoosh" />
      <Cue at={MEET - 36} sound="promo-riser" volume={0.7} />
      <Cue at={MEET - 7} sound="promo-whoosh" />
      <Cue at={MEET} sound="promo-impact" volume={0.9} />
      <Cue at={MEET + 6} sound="promo-shimmer" volume={0.55} />
      <Cue at={MEET + 24} sound="promo-pop" />
      <Cue at={OPENING - 14} sound="promo-whoosh" />
      {frame < HOOK && (
        <>
          {PAPERS.map((paper, i) => (
            <Paper key={paper.title} paper={paper} index={i} />
          ))}
          <AbsoluteFill
            style={{
              alignItems: "center",
              justifyContent: "center",
              opacity: 1 - hookGone,
              filter: `blur(${hookGone * 14}px)`,
              scale: String(1.35 - 0.35 * settle),
            }}
          >
            <div
              style={{
                maxWidth: 1040,
                textAlign: "center",
                fontSize: 82,
                fontWeight: 500,
                lineHeight: 1.25,
              }}
            >
              <Kinetic frame={frame} text={hook} start={6} />
            </div>
          </AbsoluteFill>
        </>
      )}
      {frame >= HOOK && frame < MEET && (
        <AbsoluteFill
          style={{
            alignItems: "center",
            justifyContent: "center",
            fontSize: 150,
            fontWeight: 700,
            color: "#fff",
            textShadow: "0 0 50px rgba(127,170,255,.9)",
            opacity: meetIn * (1 - whip),
            filter: `blur(${(1 - meetIn) * 22 + whip * 26}px)`,
            scale: String(0.8 + 0.2 * meetIn),
            translate: `${whip * 900}px 0px`,
          }}
        >
          Meet
        </AbsoluteFill>
      )}
      {frame >= MEET && (
        <AbsoluteFill
          style={{
            opacity: 1 - leave,
            scale: String(1 + 0.12 * leave),
            filter: leave > 0 ? `blur(${leave * 12}px)` : "none",
          }}
        >
          <div
            style={{
              position: "absolute",
              left: 0,
              right: 0,
              top: 540,
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              gap: 44,
              opacity: brand,
              translate: `${-700 * (1 - brand)}px ${-90 * lift}px`,
              filter: `blur(${(1 - brand) * 24}px)`,
              transform: `translateY(-50%) scale(${1 - 0.1 * lift})`,
            }}
          >
            <Img
              src={staticFile("assets/branding/DTC-LOGO.png")}
              style={{
                height: 210,
                filter: "drop-shadow(0 0 40px rgba(127,170,255,.75))",
              }}
            />
            <span style={{ fontSize: 160, fontWeight: 700, color: "#fff" }}>
              DTC <span style={{ color: theme.gold }}>EMS</span>
            </span>
          </div>
          <div
            style={{
              position: "absolute",
              left: 0,
              right: 0,
              top: 660,
              display: "flex",
              justifyContent: "center",
              opacity: pill,
              translate: `0px ${(1 - pill) * 50}px`,
            }}
          >
            <GlowPill size={40}>
              <Kinetic
                frame={frame}
                text={subtitle}
                start={MEET + 32}
                speed={1.8}
                caret={false}
              />
            </GlowPill>
          </div>
        </AbsoluteFill>
      )}
    </AbsoluteFill>
  );
};
