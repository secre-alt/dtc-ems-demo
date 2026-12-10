// The look PromoDemoV2 shares: a bright sky, words that come into focus, white
// pills with icons and its own sound effects.
import { Audio } from "@remotion/media";
import {
  AbsoluteFill,
  Easing,
  interpolate,
  staticFile,
  useCurrentFrame,
} from "remotion";
import { theme } from "../../config/theme";
import { clamp, ease } from "../flow/shared";
import { Seq } from "../../lib/timescale";

export const INK = "var(--promo-ink, #0B1020)";
export const SOFT_INK = "var(--promo-soft-ink, #46546F)";
export const ACCENT = "var(--promo-accent, #2F6BFF)";
export const GREEN = "var(--promo-success, #17A765)";

export const land = Easing.bezier(0.22, 0.8, 0.24, 1);
export const overshoot = Easing.bezier(0.34, 1.5, 0.44, 1);

// From 0 to 1 between two frames.
export const tween = (
  frame: number,
  from: number,
  to: number,
  easing: (t: number) => number = land,
) => interpolate(frame, [from, to], [0, 1], { ...clamp, easing });

// "wash" is white with deep blue round the lower edges. "soft" is a pale blue.
// "mist" is white with two clouds of blue.
type Cloud = [string, number, number, number, number];
const SKIES: Record<
  "wash" | "soft" | "mist",
  { base: string; clouds: Cloud[] }
> = {
  wash: {
    base: "#4C7FF0",
    clouds: [
      ["#FFFFFF", 52, 4, 84, 86],
      ["rgba(26,64,150,.9)", 6, 78, 52, 60],
      ["rgba(99,150,255,.9)", 98, 60, 40, 56],
    ],
  },
  soft: {
    base: "#B4D6F6",
    clouds: [
      ["rgba(255,255,255,.75)", 8, 8, 48, 52],
      ["rgba(116,184,237,.75)", 30, 92, 55, 55],
      ["rgba(170,204,255,.8)", 92, 28, 45, 55],
    ],
  },
  mist: {
    base: "#F4F8FF",
    clouds: [
      ["rgba(110,146,214,.75)", 12, 80, 40, 52],
      ["rgba(130,176,246,.7)", 88, 18, 36, 50],
      ["rgba(180,212,250,.85)", 80, 92, 45, 45],
    ],
  },
};

export const Sky = ({
  kind = "mist",
  still = false,
}: {
  kind?: keyof typeof SKIES;
  // No drift, so parts in a row can share it without a jump.
  still?: boolean;
}) => {
  const now = useCurrentFrame();
  const frame = still ? 0 : now;
  const { base, clouds } = SKIES[kind];
  const layers = clouds.map(([color, x, y, w, h], i) => {
    const driftX = x + 2.5 * Math.sin(frame / 55 + i * 2);
    const driftY = y + 2.5 * Math.cos(frame / 68 + i);
    // A white cloud keeps a solid middle.
    const core = color === "#FFFFFF" ? `, ${color} 28%` : "";
    return `radial-gradient(${w}% ${h}% at ${driftX}% ${driftY}%, ${color} 0%${core}, transparent 100%)`;
  });
  return (
    <AbsoluteFill
      style={{ backgroundColor: `var(--promo-paper, ${base})`, backgroundImage: `var(--promo-clouds, ${layers.join(",")})` }}
    />
  );
};

// A white veil that covers a cut: it clears at the start of a part, and can
// return at the end.
export const Veil = ({
  length,
  enter = true,
  leave = true,
}: {
  length: number;
  enter?: boolean;
  leave?: boolean;
}) => {
  const frame = useCurrentFrame();
  const opacity = Math.max(
    enter ? interpolate(frame, [0, 8], [1, 0], clamp) : 0,
    leave
      ? interpolate(frame, [length - 6, length], [0, 1], {
          ...clamp,
          easing: ease,
        })
      : 0,
  );
  return opacity > 0 ? (
    <AbsoluteFill style={{ backgroundColor: "var(--promo-paper, #FAFCFF)", opacity }} />
  ) : null;
};

// A line whose words come into focus one after another. The last `accent`
// words are blue.
export const Words = ({
  text,
  start = 0,
  gap = 4,
  accent = 0,
  color = INK,
}: {
  text: string;
  start?: number;
  gap?: number;
  accent?: number;
  color?: string;
}) => {
  const frame = useCurrentFrame();
  const words = text.split(" ");
  return (
    <>
      {words.map((word, i) => {
        const t = tween(frame, start + i * gap, start + i * gap + 12);
        return (
          <span key={i}>
            {i > 0 && " "}
            <span
              style={{
                display: "inline-block",
                color: i >= words.length - accent ? ACCENT : color,
                opacity: t,
                translate: `0px ${(1 - t) * 22}px`,
                filter: t < 1 ? `blur(${(1 - t) * 14}px)` : "none",
              }}
            >
              {word}
            </span>
          </span>
        );
      })}
    </>
  );
};

// Original line icons, one for each flow.
const ICONS = {
  Enroll: "M2 9L12 4L22 9L12 14ZM6 11.5V16C9 19 15 19 18 16V11.5M22 9V15",
  Request: "M6 3H14L19 8V21H6ZM14 3V8H19M9 12.5H16M9 16.5H16",
  Book: "M4 6H20V20H4ZM4 10.5H20M8.5 3.5V8M15.5 3.5V8M8.5 15L11 17.2L15.5 13",
  Go: "M5 12H19M13 6L19 12L13 18",
  Pay: "M3 6H21V18H3ZM3 10.5H21M6.5 15H10.5",
  Check: "M5 12.5L10 17.5L19 7",
  People: "M9 11A3.5 3.5 0 1 0 9 4A3.5 3.5 0 0 0 9 11ZM2.5 20C3 15.5 6 14 9 14C12 14 15 15.5 15.5 20M17 5.5A3 3 0 0 1 17 11M18.5 14.3C20.5 15 21.3 16.8 21.5 20",
};
export type IconName = keyof typeof ICONS;
export const iconFor = (word: string): IconName =>
  word in ICONS ? (word as IconName) : "Go";

export const Icon = ({
  name,
  size,
  color,
}: {
  name: IconName;
  size: number;
  color: string;
}) => (
  <svg width={size} height={size} viewBox="0 0 24 24">
    <path
      d={ICONS[name]}
      fill="none"
      stroke={color}
      strokeWidth={1.8}
      strokeLinecap="round"
      strokeLinejoin="round"
    />
  </svg>
);

// A white pill that can turn blue, from 0 to 1.
export const Pill = ({
  children,
  active = 0,
  style,
}: {
  children: React.ReactNode;
  active?: number;
  style?: React.CSSProperties;
}) => (
  <div
    style={{
      position: "relative",
      display: "flex",
      alignItems: "center",
      justifyContent: "center",
      gap: 28,
      borderRadius: 34,
      backgroundColor: "#FFFFFF",
      boxShadow: `0 22px 55px rgba(var(--promo-shadow-rgb, 37,84,170),${0.22 + 0.16 * active})`,
      whiteSpace: "nowrap",
      overflow: "hidden",
      ...style,
    }}
  >
    <div
      style={{
        position: "absolute",
        inset: 0,
        background: `linear-gradient(110deg, var(--promo-accent, ${theme.blue}), var(--promo-deep, #2F62D8))`,
        opacity: active,
      }}
    />
    {children}
  </div>
);

// What goes inside a pill: an icon and a label that turn white with it.
export const PillLabel = ({
  icon,
  label,
  active = 0,
  size = 52,
}: {
  icon: IconName;
  label: string;
  active?: number;
  size?: number;
}) => {
  const color = active > 0.5 ? "#FFFFFF" : INK;
  return (
    <div
      style={{
        position: "relative",
        display: "flex",
        alignItems: "center",
        gap: size * 0.55,
        color,
        fontSize: size,
        fontWeight: 500,
      }}
    >
      <Icon name={icon} size={size * 1.15} color={color} />
      {label}
    </div>
  );
};

// The DTC logo and name.
export const LOGO = "assets/branding/DTC-LOGO.png";

// How many frames each sound lasts.
const LENGTH = {
  "promo2-air": 16,
  "promo2-pop": 11,
  "promo2-thump": 24,
  "promo2-rise": 36,
  "promo2-chime": 15,
  "promo2-whoosh": 13,
  "promo2-ding": 17,
  "promo2-success": 29,
  click: 6,
};

// Turns every effect down together, so overlapping ones do not distort.
const LEVEL = 0.6;

export const Sfx = ({
  at,
  sound,
  volume = 0.7,
}: {
  at: number;
  sound: keyof typeof LENGTH;
  volume?: number;
}) => (
  <Seq from={at} durationInFrames={LENGTH[sound]} layout="none">
    <Audio
      src={staticFile(`assets/audio/promo2-earshot/${sound}.wav`)}
      volume={volume * LEVEL}
    />
  </Seq>
);
