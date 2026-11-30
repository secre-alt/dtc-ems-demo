// The parts of the promo between the recordings: the three features, each
// chapter's title and a close-up of its main button.
import { AbsoluteFill, Easing, interpolate, useCurrentFrame } from "remotion";
import { theme } from "../../config/theme";
import { clamp, ease, font } from "../flow/shared";
import { Backdrop } from "./Backdrop";
import { Cue } from "./Cue";
import { Kinetic } from "./Kinetic";
import { BEAT } from "./beat";

export const PILLARS = BEAT * 4;
export const TITLE = BEAT * 3;
export const HERO = BEAT * 3;

const land = Easing.bezier(0.22, 0.8, 0.24, 1);
const overshoot = Easing.bezier(0.34, 1.5, 0.44, 1);

// Zooms past the viewer at the end of a part.
const exit = (frame: number, length: number) =>
  interpolate(frame, [length - 8, length], [0, 1], {
    ...clamp,
    easing: Easing.bezier(0.6, 0, 0.9, 0.4),
  });
const leaving = (t: number) => ({
  opacity: 1 - t,
  scale: String(1 + 0.5 * t),
  filter: t > 0 ? `blur(${t * 18}px)` : "none",
});

// A dark pill with a bright spot that travels round its edge.
export const GlowPill = ({
  children,
  size = 52,
}: {
  children: React.ReactNode;
  size?: number;
}) => {
  const frame = useCurrentFrame();
  return (
    <div
      style={{
        padding: 3,
        borderRadius: 120,
        background: `conic-gradient(from ${frame * 5}deg, rgba(127,170,255,.2), #fff, ${theme.gold}, rgba(127,170,255,.2) 45%, rgba(127,170,255,.2))`,
        boxShadow: "0 0 45px rgba(15,76,219,.85)",
      }}
    >
      <div
        style={{
          padding: `${size * 0.55}px ${size * 1.3}px`,
          borderRadius: 120,
          backgroundColor: "#070A18",
          color: "#fff",
          fontSize: size,
          fontWeight: 500,
          whiteSpace: "nowrap",
        }}
      >
        {children}
      </div>
    </div>
  );
};

// One pill for each feature, one beat apart.
export const Pillars = ({ names }: { names: string[] }) => {
  const frame = useCurrentFrame();
  return (
    <AbsoluteFill style={{ fontFamily: font }}>
      <Backdrop />
      <AbsoluteFill
        style={{
          alignItems: "center",
          justifyContent: "center",
          gap: 56,
          ...leaving(exit(frame, PILLARS)),
        }}
      >
        {names.map((name, i) => {
          const from = i * BEAT;
          const t = interpolate(frame, [from, from + 12], [0, 1], {
            ...clamp,
            easing: overshoot,
          });
          return (
            <div
              key={name}
              style={{
                opacity: interpolate(frame, [from, from + 4], [0, 1], clamp),
                scale: String(0.6 + 0.4 * t),
                translate: `${(i % 2 ? 1 : -1) * (1 - t) * 500}px 0px`,
              }}
            >
              <GlowPill size={64}>{name}</GlowPill>
            </div>
          );
        })}
      </AbsoluteFill>
      {names.map((name, i) => (
        <Cue key={name} at={i * BEAT} sound="promo-pop" volume={0.85} />
      ))}
      <Cue at={PILLARS - 14} sound="promo-whoosh" />
    </AbsoluteFill>
  );
};

export const ChapterTitle = ({
  number,
  name,
  headline,
}: {
  number: number;
  name: string;
  headline: string;
}) => {
  const frame = useCurrentFrame();
  const arrive = interpolate(frame, [0, 12], [0, 1], {
    ...clamp,
    easing: land,
  });
  return (
    <AbsoluteFill style={{ fontFamily: font }}>
      <Backdrop />
      <AbsoluteFill
        style={{
          alignItems: "center",
          justifyContent: "center",
          ...leaving(exit(frame, TITLE)),
        }}
      >
        <div
          style={{
            fontSize: 40,
            fontWeight: 700,
            color: theme.gold,
            opacity: arrive,
            translate: `0px ${(1 - arrive) * 30}px`,
          }}
        >
          {String(number).padStart(2, "0")} / {name}
        </div>
        <div
          style={{
            marginTop: 20,
            fontSize: 150,
            fontWeight: 700,
            whiteSpace: "nowrap",
            scale: String(1.25 - 0.25 * arrive),
          }}
        >
          <Kinetic frame={frame} text={headline} start={2} speed={1.2} />
        </div>
      </AbsoluteFill>
      <Cue at={0} sound="promo-impact" volume={0.55} />
      <Cue at={TITLE - 14} sound="promo-whoosh" />
    </AbsoluteFill>
  );
};

// A very large version of the chapter's main button, and a click on it.
const PRESS = BEAT * 2 - 4;
export const HeroButton = ({ label }: { label: string }) => {
  const frame = useCurrentFrame();
  const arrive = interpolate(frame, [0, 14], [0, 1], {
    ...clamp,
    easing: overshoot,
  });
  const travel = interpolate(frame, [4, PRESS - 3], [0, 1], {
    ...clamp,
    easing: ease,
  });
  const press = interpolate(frame, [PRESS - 3, PRESS, PRESS + 8], [0, 1, 0], {
    ...clamp,
  });
  const ripple = interpolate(frame, [PRESS, PRESS + 16], [0, 1], clamp);
  return (
    <AbsoluteFill style={{ fontFamily: font }}>
      <Backdrop />
      <AbsoluteFill style={leaving(exit(frame, HERO))}>
        <AbsoluteFill
          style={{ alignItems: "center", justifyContent: "center" }}
        >
          <div
            style={{
              position: "absolute",
              width: 400 + 1400 * ripple,
              height: 400 + 1400 * ripple,
              borderRadius: "50%",
              border: "5px solid #7FAAFF",
              opacity: ripple > 0 ? 1 - ripple : 0,
            }}
          />
          <div
            style={{
              padding: "54px 130px",
              borderRadius: 140,
              background: `linear-gradient(105deg, #0F4CDB, #3F7BFF 55%, #0F4CDB)`,
              boxShadow: `0 0 0 4px rgba(190,212,255,.75), 0 0 ${70 + 90 * press}px ${16 + 22 * press}px rgba(63,123,255,.75)`,
              color: "#fff",
              fontSize: 84,
              fontWeight: 700,
              whiteSpace: "nowrap",
              opacity: arrive,
              scale: String((0.5 + 0.5 * arrive) * (1 - 0.07 * press)),
            }}
          >
            {label}
          </div>
        </AbsoluteFill>
        <svg
          width={96}
          height={116}
          viewBox="0 0 30 36"
          style={{
            position: "absolute",
            left: 1760 - 640 * travel,
            top: 1080 - 480 * travel,
            scale: String(1 - 0.14 * press),
            filter: "drop-shadow(0 10px 18px rgba(0,0,0,.5))",
          }}
        >
          <path
            d="M2 2V29L9 22L15 34L21 31L15 20H27Z"
            fill="#fff"
            stroke="#0B1020"
            strokeWidth={2}
          />
        </svg>
      </AbsoluteFill>
      <Cue at={0} sound="promo-pop" />
      <Cue at={PRESS - 2} sound="click" volume={1} />
      <Cue at={PRESS} sound="promo-impact" volume={0.35} />
      <Cue at={HERO - 14} sound="promo-whoosh" />
    </AbsoluteFill>
  );
};
