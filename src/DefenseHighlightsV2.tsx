// DefenseHighlightsV2: the same highlights and voiceover as DefenseHighlights,
// in a dark, glowing style. Glass cards light up as they arrive, text sharpens
// out of a blur, a beam of light sweeps in with each headline, and the camera
// pushes in slowly. Scene lengths come from the voiceover, as in v1.
import { Audio } from "@remotion/media";
import {
  AbsoluteFill,
  Easing,
  Img,
  Series,
  interpolate,
  staticFile,
  useCurrentFrame,
} from "remotion";
import {
  DefenseProps,
  Key,
  SCENES,
  Scene,
  VOICE_FOLDER,
  slotsOf,
} from "./DefenseHighlights";
import { clamp, font } from "./components/flow/shared";
import { Icon, IconName, LOGO, Sfx } from "./components/promo2/ui";
import { Voiceover, duck, speak } from "./components/promo2/Voice";
import narration from "./config/defense-voiceover.json";

export { defenseMetadata as defenseV2Metadata } from "./DefenseHighlights";

const MUSIC = 0.4;
const BG = "#03060D";
const CYAN = "#5CE1FF";
const TEXT = "#EAF6FF";
const SOFT = "#8FB4CC";
const GREEN = "#5CF0B0";
const H = 92;
const ITEM = 48;
const LABEL = 34;
const GAP = 28;
const MARGIN = 120;

const ease = Easing.bezier(0.2, 0.8, 0.2, 1);
const prog = (frame: number, from: number, to: number) =>
  interpolate(frame, [from, to], [0, 1], { ...clamp, easing: ease });

// Words in the narration that each group of cards arrives with. A scene with
// a matching number of groups shows each one as its words are spoken.
const CUES: Partial<Record<Key, string[]>> = {
  problem: ["Enrollment and documents", "repeated visits", "hard to track"],
  objectives: ["requests and bookings", "central records", "controlled enrollment"],
  scope: ["enrollment", "document requests", "appointments", "payment verification", "payments happen outside"],
  literature: ["enrollment, appointments", "payments", "They guided"],
  gap: ["The gap is local", "We're not claiming"],
  method: ["iteratively", "June sixteenth", "August twelfth", "October twentieth", "November thirtieth"],
  requirements: ["watching how", "informal talks", "feedback after"],
  process: ["Before", "Now there are"],
  security: ["Access depends", "Every input"],
  architecture: ["Laravel", "MariaDB", "fifty-one"],
  closing: ["We test", "Every problem", "That's D-T-C"],
};
// The scene being drawn: its words and how many frames the voice speaks.
const NOW: { key: Key; speech: number } = { key: "problem", speech: 0 };

const reveal = (duration: number, groups: number, g: number) => {
  const words = CUES[NOW.key];
  const text: string = narration.lines[NOW.key] ?? "";
  if (words && words.length === groups && text) {
    const at = text.toLowerCase().indexOf(words[g].toLowerCase());
    if (at >= 0) {
      const speech = NOW.speech || duration - 40;
      return Math.max(36, Math.round(10 + (at / text.length) * speech) - 8);
    }
  }
  return 44 + (g * (duration * 0.58 - 44)) / groups;
};
const pair = (duration: number, count: number, i: number) => ({
  from: reveal(duration, Math.ceil(count / 2), Math.floor(i / 2)),
  sound: i % 2 === 0,
});

// ---- Light and glass ----

// The slowly moving glow behind everything, driven by the time in the whole
// video so it carries across scenes without a jump.
const Backdrop = ({ time }: { time: number }) => {
  const t = time / 30;
  const rings = [0, 1, 2, 3, 4, 5];
  return (
    <AbsoluteFill style={{ backgroundColor: BG }}>
      <AbsoluteFill
        style={{
          background: `radial-gradient(900px 700px at ${50 + 9 * Math.sin(t / 5)}% ${
            92 + 4 * Math.cos(t / 4)
          }%, rgba(24,104,176,.6), transparent 70%), radial-gradient(800px 600px at ${
            14 + 6 * Math.cos(t / 6)
          }% 8%, rgba(20,150,190,.28), transparent 70%)`,
        }}
      />
      <svg
        width="1920"
        height="1080"
        viewBox="0 0 1920 1080"
        style={{ position: "absolute", inset: 0 }}
      >
        {rings.map((i) => {
          const breathe = 1 + 0.025 * Math.sin(t / 2.4 - i * 0.5);
          const w = (560 + i * 250) * breathe;
          const h = (420 + i * 190) * breathe;
          return (
            <rect
              key={i}
              x={960 - w / 2}
              y={600 - h / 2}
              width={w}
              height={h}
              rx={150 + i * 40}
              fill="none"
              stroke={CYAN}
              strokeOpacity={0.15 - i * 0.02}
              strokeWidth={2}
            />
          );
        })}
      </svg>
      <svg
        width="1920"
        height="1080"
        viewBox="0 0 1920 1080"
        style={{ position: "absolute", inset: 0 }}
      >
        {Array.from({ length: 21 }, (_, i) => {
          const x = 960 + (i - 10) * 260;
          return (
            <line
              key={`v${i}`}
              x1={960 + (i - 10) * 40}
              y1={700}
              x2={x}
              y2={1080}
              stroke={CYAN}
              strokeOpacity={0.09}
              strokeWidth={2}
            />
          );
        })}
        {Array.from({ length: 7 }, (_, i) => {
          const k = (i + ((t * 0.12) % 1)) / 7;
          const y = 700 + 380 * k * k;
          return (
            <line
              key={`h${i}`}
              x1={0}
              y1={y}
              x2={1920}
              y2={y}
              stroke={CYAN}
              strokeOpacity={0.1 * (1 - k * 0.4)}
              strokeWidth={2}
            />
          );
        })}
      </svg>
      <AbsoluteFill
        style={{
          background:
            "radial-gradient(ellipse at center, transparent 55%, rgba(0,0,0,.65) 100%)",
        }}
      />
    </AbsoluteFill>
  );
};

// A bar of light that sweeps across, like a lens flare wiping in a headline.
const Beam = ({ from, y, height = 150 }: { from: number; y: number; height?: number }) => {
  const f = useCurrentFrame();
  const t = interpolate(f, [from, from + 36], [-0.25, 1.25], {
    ...clamp,
    easing: Easing.bezier(0.5, 0, 0.2, 1),
  });
  const opacity = interpolate(f, [from, from + 6, from + 28, from + 36], [0, 1, 1, 0], clamp);
  const x = t * 100;
  return (
    <div
      style={{
        position: "absolute",
        left: 0,
        right: 0,
        top: y,
        height,
        opacity,
        mixBlendMode: "screen",
        filter: "blur(16px)",
        background: `linear-gradient(90deg, transparent ${x - 24}%, rgba(92,225,255,.05) ${
          x - 12
        }%, rgba(140,240,255,.8) ${x}%, rgba(92,225,255,.05) ${x + 12}%, transparent ${x + 24}%)`,
      }}
    />
  );
};

// Words that sharpen out of a blur, one after another.
const BlurWords = ({
  text,
  from,
  gap = 5,
  accent = 1,
  style,
}: {
  text: string;
  from: number;
  gap?: number;
  accent?: number;
  style?: React.CSSProperties;
}) => {
  const f = useCurrentFrame();
  const words = text.split(" ");
  return (
    <span style={style}>
      {words.map((word, i) => {
        const t = prog(f, from + i * gap, from + i * gap + 22);
        const lit = i >= words.length - accent;
        return (
          <span
            key={i}
            style={{
              display: "inline-block",
              marginRight: "0.28em",
              opacity: t,
              filter: `blur(${(1 - t) * 14}px)`,
              transform: `translateY(${(1 - t) * 30}px)`,
              color: lit ? CYAN : TEXT,
              textShadow: lit ? "0 0 36px rgba(92,225,255,.55)" : undefined,
            }}
          >
            {word}
          </span>
        );
      })}
    </span>
  );
};

// Letters that appear one after another, the newest still sharpening, with a
// glowing caret. Every letter keeps its place, so nothing shifts as it types.
const Type = ({
  text,
  from,
  speed = 1.2,
  caret = true,
  style,
}: {
  text: string;
  from: number;
  speed?: number;
  caret?: boolean;
  style?: React.CSSProperties;
}) => {
  const f = useCurrentFrame();
  const n = Math.max(0, (f - from) * speed);
  const typing = n > 0 && n < text.length + 6;
  return (
    <span style={{ whiteSpace: "pre-wrap", ...style }}>
      {text.split("").map((c, i) => {
        const a = Math.min(1, Math.max(0, n - i) / 2.5);
        return (
          <span key={i} style={{ opacity: a, filter: `blur(${(1 - a) * 5}px)` }}>
            {c}
          </span>
        );
      })}
      {caret && typing && (
        <span
          style={{
            display: "inline-block",
            width: "0.08em",
            height: "0.9em",
            marginLeft: 6,
            verticalAlign: "-0.1em",
            backgroundColor: CYAN,
            boxShadow: "0 0 14px rgba(92,225,255,.95)",
            opacity: 0.5 + 0.5 * Math.sin(f / 2.5),
          }}
        />
      )}
    </span>
  );
};

// A band of light that sweeps across, revealing what is behind it.
const Sweep = ({
  from,
  children,
}: {
  from: number;
  children: React.ReactNode;
}) => {
  const f = useCurrentFrame();
  const t = interpolate(f, [from, from + 40], [0, 1], {
    ...clamp,
    easing: Easing.bezier(0.5, 0, 0.2, 1),
  });
  return (
    <div style={{ position: "relative", display: "inline-block" }}>
      <div style={{ clipPath: `inset(-40px ${(1 - t) * 100}% -40px -40px)` }}>
        {children}
      </div>
      <div
        style={{
          position: "absolute",
          top: -30,
          bottom: -30,
          left: `${t * 100}%`,
          width: 200,
          marginLeft: -100,
          opacity: t <= 0 || t >= 1 ? 0 : 1,
          filter: "blur(18px)",
          mixBlendMode: "screen",
          background:
            "linear-gradient(90deg, transparent, rgba(150,245,255,.9), transparent)",
        }}
      />
    </div>
  );
};

// A glow that grows out of the middle as a scene starts.
const Pulse = () => {
  const f = useCurrentFrame();
  const t = prog(f, 0, 34);
  return (
    <div
      style={{
        position: "absolute",
        left: "50%",
        top: "52%",
        width: 1500,
        height: 1500,
        marginLeft: -750,
        marginTop: -750,
        borderRadius: "50%",
        transform: `scale(${t})`,
        opacity: (1 - t) * 0.55,
        background:
          "radial-gradient(circle, rgba(120,235,255,.7), rgba(40,140,255,.25) 40%, transparent 68%)",
      }}
    />
  );
};

// A dark glass card with a glowing edge that flares as it arrives.
const Glass = ({
  from,
  sound = false,
  dx = 0,
  dim = false,
  children,
  style,
}: {
  from: number;
  sound?: boolean;
  dx?: number;
  dim?: boolean;
  children: React.ReactNode;
  style?: React.CSSProperties;
}) => {
  const f = useCurrentFrame();
  const t = prog(f, from, from + 28);
  const flare = interpolate(f, [from + 6, from + 22, from + 60], [0, 1, 0.45], clamp);
  const k = dim ? 0.45 : 1;
  return (
    <div
      data-glass=""
      style={{
        opacity: t * (dim ? 0.8 : 1),
        filter: `blur(${(1 - t) * 12}px)`,
        transform: `translate(${(1 - t) * dx}px, ${(1 - t) * 40}px) scale(${0.94 + 0.06 * t})`,
        borderRadius: 30,
        border: `1.5px solid rgba(92,225,255,${(0.22 + 0.4 * flare) * k})`,
        background:
          "linear-gradient(160deg, rgba(22,60,94,.66), rgba(8,24,46,.66))",
        boxShadow: `0 0 ${30 + 50 * flare}px rgba(60,170,255,${
          (0.1 + 0.22 * flare) * k
        }), inset 0 0 36px rgba(92,225,255,${0.07 * k})`,
        ...style,
      }}
    >
      {sound && <Sfx at={from} sound="promo2-pop" volume={0.25} />}
      {children}
    </div>
  );
};

// A small light that pings, to mark a line.
const Ping = ({ from }: { from: number }) => {
  const f = useCurrentFrame();
  const ring = interpolate((f - from) % 70, [0, 70], [0, 1]);
  return (
    <div style={{ flex: "none", position: "relative", width: 22, height: 22 }}>
      <div
        style={{
          position: "absolute",
          inset: -ring * 14,
          borderRadius: "50%",
          border: `2px solid ${CYAN}`,
          opacity: f < from ? 0 : (1 - ring) * 0.7,
        }}
      />
      <div
        style={{
          width: 22,
          height: 22,
          borderRadius: "50%",
          backgroundColor: CYAN,
          boxShadow: "0 0 22px rgba(92,225,255,.9)",
        }}
      />
    </div>
  );
};

const Row = ({
  text,
  from,
  sound,
}: {
  text: string;
  from: number;
  sound?: boolean;
}) => (
  <Glass
    from={from}
    sound={sound}
    dx={-70}
    style={{
      display: "flex",
      alignItems: "center",
      gap: 30,
      padding: "22px 44px",
      fontSize: ITEM,
      fontWeight: 500,
    }}
  >
    <Ping from={from + 10} />
    <Type text={text} from={from + 12} speed={1.3} caret={false} />
  </Glass>
);

const Badge = ({ icon, size = 96, from }: { icon: IconName; size?: number; from: number }) => {
  const f = useCurrentFrame();
  return (
    <div
      style={{
        flex: "none",
        position: "relative",
        width: size,
        height: size,
        borderRadius: "50%",
        backgroundColor: "rgba(92,225,255,.12)",
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        boxShadow: "0 0 34px rgba(92,225,255,.3)",
      }}
    >
      <div
        style={{
          position: "absolute",
          inset: -8,
          borderRadius: "50%",
          border: "2px dashed rgba(92,225,255,.5)",
          transform: `rotate(${(f - from) * 1.2}deg)`,
        }}
      />
      <Icon name={icon} size={size * 0.52} color={CYAN} />
    </div>
  );
};

const Count = ({ to, from }: { to: number; from: number }) => {
  const f = useCurrentFrame();
  return <>{Math.round(to * prog(f, from, from + 50))}</>;
};

// ---- Cursor ----

// A glowing pointer that glides to a card, then clicks as the card arrives.
// Places are in the page's own pixels, measured from the finished layout.
type Stop = { at: number; x: number; y: number };

const Cursor = ({ stops }: { stops: Stop[] }) => {
  const f = useCurrentFrame();
  const first = stops[0];
  const keys: Stop[] = [
    {
      at: first.at - 36,
      x: Math.min(1780, first.x + 420),
      y: Math.min(1030, first.y + 320),
    },
  ];
  stops.forEach((stop, i) => {
    keys.push({ ...stop, at: stop.at - 4 });
    keys.push({ ...stop, at: stop.at + 14 });
    if (i === stops.length - 1) {
      keys.push({
        at: stop.at + 60,
        x: Math.min(1800, stop.x + 360),
        y: Math.min(1040, stop.y + 240),
      });
    }
  });
  let x = keys[0].x;
  let y = keys[0].y;
  for (let j = 0; j < keys.length - 1; j++) {
    const a = keys[j];
    const b = keys[j + 1];
    if (f >= a.at && f <= b.at && b.at > a.at) {
      const t = Easing.bezier(0.45, 0, 0.2, 1)((f - a.at) / (b.at - a.at));
      x = a.x + (b.x - a.x) * t;
      y = a.y + (b.y - a.y) * t;
    } else if (f > b.at) {
      x = b.x;
      y = b.y;
    }
  }
  const last = keys[keys.length - 1].at;
  const shown =
    interpolate(f, [keys[0].at, keys[0].at + 10], [0, 1], clamp) *
    interpolate(f, [last - 14, last], [1, 0], clamp);
  const press = Math.min(
    ...stops.map((stop) =>
      interpolate(f, [stop.at - 3, stop.at + 1, stop.at + 9], [1, 0.84, 1], clamp),
    ),
  );
  return (
    <>
      {stops.map((stop) => {
        const t = interpolate(f, [stop.at, stop.at + 22], [0, 1], clamp);
        return (
          <div key={stop.at}>
            <Sfx at={stop.at} sound="click" volume={0.3} />
            <div
              style={{
                position: "absolute",
                left: stop.x - 60,
                top: stop.y - 60,
                width: 120,
                height: 120,
                borderRadius: "50%",
                border: `3px solid ${CYAN}`,
                boxShadow: "0 0 30px rgba(92,225,255,.8)",
                opacity: f < stop.at ? 0 : (1 - t) * 0.9,
                transform: `scale(${0.2 + 0.8 * t})`,
              }}
            />
          </div>
        );
      })}
      <svg
        width="40"
        height="52"
        viewBox="0 0 40 52"
        style={{
          position: "absolute",
          left: x - 3,
          top: y - 3,
          opacity: shown,
          transform: `scale(${press})`,
          transformOrigin: "3px 3px",
          filter:
            "drop-shadow(0 0 10px rgba(92,225,255,.95)) drop-shadow(0 0 26px rgba(60,190,255,.7))",
        }}
      >
        <path
          d="M3 3 L3 40 L12 31 L19 46 L26 43 L19 29 L32 29 Z"
          fill={CYAN}
          stroke="#DFFBFF"
          strokeWidth={2}
          strokeLinejoin="round"
        />
      </svg>
    </>
  );
};

// Where the pointer goes in each scene, one stop for each time a group of
// cards arrives.
const rows = (d: number, count: number): Stop[] =>
  Array.from({ length: Math.ceil(count / 2) }, (_, g) => ({
    at: reveal(d, Math.ceil(count / 2), g),
    x: 1130,
    y: 289 + g * 2 * 146 + 74,
  }));

const onCard = (
  d: number,
  groups: number,
  boxes: number[][],
  pick: number[] = boxes.map((_, i) => i),
): Stop[] =>
  pick.map((n, g) => {
    const [left, top, w, h] = boxes[n];
    return {
      at: reveal(d, groups, g),
      x: Math.round(left + w * 0.6),
      y: Math.round(top + h * 0.68),
    };
  });

const CURSOR: Partial<Record<Key, (d: number) => Stop[]>> = {
  problem: (d) => rows(d, 5),
  objectives: (d) => rows(d, 5),
  literature: (d) => rows(d, 5),
  scope: (d) => [
    ...onCard(d, 5, [[120, 353, 399, 292], [547, 353, 399, 292], [974, 353, 399, 292], [1401, 353, 399, 292]]),
    { at: reveal(d, 5, 4), x: 1420, y: 830 },
  ],
  method: (d) =>
    onCard(d, 5, [
      [120, 502, 305, 366],
      [453, 502, 350, 366],
      [830, 502, 305, 366],
      [1163, 502, 305, 366],
      [1495, 502, 305, 366],
    ]),
  requirements: (d) =>
    onCard(d, 3, [
      [120, 371, 541, 538],
      [689, 371, 541, 538],
      [1259, 371, 541, 538],
    ]),
  process: (d) =>
    onCard(d, 2, [
      [120, 424, 767, 433],
      [1033, 424, 767, 433],
    ]),
  security: (d) =>
    onCard(d, 2, [
      [120, 374, 826, 533],
      [974, 374, 826, 533],
    ]),
  architecture: (d) =>
    onCard(d, 3, [
      [120, 384, 483, 242],
      [719, 384, 483, 242],
      [1317, 384, 483, 242],
    ]),
};

// ---- Page frame ----

const Page = ({
  scene,
  duration,
  at,
  speech,
  children,
}: {
  scene: Scene;
  duration: number;
  at: number;
  speech: number;
  children: React.ReactNode;
}) => {
  NOW.key = scene.key;
  NOW.speech = speech;
  const f = useCurrentFrame();
  const out = prog(f, duration - 20, duration);
  const push = interpolate(f, [0, duration], [1, 1.04]);
  const enter = prog(f, 0, 14);
  const settle = 1 - prog(f, 0, 46);
  return (
    <AbsoluteFill style={{ fontFamily: font, color: TEXT }}>
      <Backdrop time={at + f} />
      <Pulse />
      <AbsoluteFill style={{ perspective: 1700 }}>
        <AbsoluteFill
          style={{
            opacity: (1 - out) * enter,
            filter: `blur(${out * 12}px)`,
            transform: `rotateX(${settle * 9 + out * -6}deg) rotateY(${
              settle * -5 + Math.sin(f / 70) * 0.8
            }deg) scale(${push * (1 - out * 0.22)})`,
          }}
        >
        <div
          style={{
            position: "absolute",
            left: MARGIN,
            top: 70,
            fontSize: LABEL,
            fontWeight: 700,
            color: CYAN,
            letterSpacing: 2,
            textTransform: "uppercase",
          }}
        >
          <Type text={scene.chapter} from={4} speed={1.8} />
        </div>
        <div
          style={{
            position: "absolute",
            left: MARGIN,
            top: 124,
            fontSize: H,
            fontWeight: 700,
            letterSpacing: -1,
          }}
        >
          <BlurWords text={scene.title} from={6} />
        </div>
        <div
          style={{
            position: "absolute",
            left: MARGIN,
            right: MARGIN,
            top: 290,
            bottom: 90,
            display: "flex",
            flexDirection: "column",
            justifyContent: "center",
          }}
        >
          {children}
        </div>
        {CURSOR[scene.key] && <Cursor stops={CURSOR[scene.key]!(duration)} />}
        </AbsoluteFill>
      </AbsoluteFill>
      <Beam from={2} y={110} />
      <Sfx at={0} sound="promo2-air" volume={0.35} />
    </AbsoluteFill>
  );
};

// ---- Scenes ----

const FULL_TITLE =
  "A Web-Based Integrated Enrollment, Certificate Request, Appointment Scheduling, and Payment Verification System for Danao Technological College";

const Title = ({ at, duration }: { at: number; duration: number }) => {
  const f = useCurrentFrame();
  const out = prog(f, duration - 20, duration);
  const logo = prog(f, 4, 34);
  return (
    <AbsoluteFill style={{ fontFamily: font, color: TEXT }}>
      <Backdrop time={at + f} />
      <Pulse />
      <AbsoluteFill style={{ perspective: 1700 }}>
        <AbsoluteFill
          style={{
            alignItems: "center",
            opacity: 1 - out,
            filter: `blur(${out * 12}px)`,
            transform: `scale(${interpolate(f, [0, duration], [1, 1.04]) * (1 - out * 0.22)})`,
          }}
        >
          <div
            style={{
              marginTop: 54,
              position: "relative",
              width: 270,
              height: 270,
              opacity: logo,
              transform: `scale(${0.7 + 0.3 * logo})`,
              filter: `blur(${(1 - logo) * 12}px)`,
            }}
          >
            <div
              style={{
                position: "absolute",
                inset: 0,
                borderRadius: "50%",
                background: `conic-gradient(from ${(at + f) * 1.6}deg, #1b5cff, #2fe0ff, #0b2a7a, #3be8d0, #1b5cff)`,
                boxShadow: "0 0 110px rgba(60,200,255,.55)",
              }}
            />
            <div
              style={{
                position: "absolute",
                inset: 16,
                borderRadius: "50%",
                backgroundColor: "#FFFFFF",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
              }}
            >
              <Img
                src={staticFile(LOGO)}
                style={{ width: 200, height: 200, objectFit: "contain" }}
              />
            </div>
          </div>
          <div
            style={{
              marginTop: 34,
              fontSize: 150,
              fontWeight: 700,
              lineHeight: 1,
            }}
          >
            <BlurWords text="DTC EMS" from={18} gap={8} />
          </div>
          <div
            style={{
              marginTop: 30,
              width: 1560,
              textAlign: "center",
              fontSize: 36,
              fontWeight: 600,
              lineHeight: 1.4,
              letterSpacing: 1.5,
              textTransform: "uppercase",
              textWrap: "balance",
              color: SOFT,
            }}
          >
            <Type text={FULL_TITLE} from={56} speed={1.5} />
          </div>
          <Glass
            from={170}
            style={{
              position: "absolute",
              bottom: 64,
              padding: "20px 56px",
              textAlign: "center",
              fontSize: LABEL,
              lineHeight: 1.5,
              fontWeight: 500,
              borderRadius: 36,
            }}
          >
            <div style={{ color: CYAN, fontWeight: 700, fontSize: 36 }}>
              Capstone · Chapters 1–3 highlights
            </div>
            Curay · Doydora · Magan · Calatrava · Cosa · Torregosa · Genargue ·
            Dela Cruz
          </Glass>
        </AbsoluteFill>
      </AbsoluteFill>
      <Beam from={12} y={380} height={220} />
      <Sfx at={0} sound="promo2-air" volume={0.4} />
      <Sfx at={16} sound="promo2-rise" volume={0.4} />
    </AbsoluteFill>
  );
};

// A big outlined number that fills the empty side of a list.
const Ghost = ({ value, from }: { value: string; from: number }) => {
  const f = useCurrentFrame();
  const t = prog(f, from, from + 40);
  return (
    <div
      style={{
        position: "absolute",
        right: 40,
        top: -40,
        fontSize: 560,
        fontWeight: 700,
        lineHeight: 1,
        color: "transparent",
        WebkitTextStroke: `3px rgba(92,225,255,${0.18 + 0.12 * Math.sin(f / 24)})`,
        opacity: t,
        filter: `blur(${(1 - t) * 14}px)`,
        transform: `translateX(${(1 - t) * 80}px)`,
      }}
    >
      {value}
    </div>
  );
};

const List = ({
  items,
  duration,
  ghost,
  width = 1250,
}: {
  items: string[];
  duration: number;
  ghost?: string;
  width?: number;
}) => (
  <div style={{ position: "relative" }}>
    {ghost && <Ghost value={ghost} from={30} />}
    <div style={{ width, display: "flex", flexDirection: "column", gap: GAP }}>
      {items.map((text, i) => (
        <Row key={text} text={text} {...pair(duration, items.length, i)} />
      ))}
    </div>
  </div>
);

const Problems = ({ duration }: { duration: number }) => (
  <List
    duration={duration}
    ghost="5"
    items={[
      "Repeated visits",
      "Late payment updates",
      "Scattered records",
      "Hard-to-track requests",
      "Unclear enrollment handoffs",
    ]}
  />
);

const Objectives = ({ duration }: { duration: number }) => (
  <List
    duration={duration}
    ghost="5"
    items={[
      "Requests and bookings",
      "Payment verification",
      "Central records",
      "Role-based tracking",
      "Controlled enrollment",
    ]}
  />
);

const Literature = ({ duration }: { duration: number }) => (
  <List
    duration={duration}
    ghost="5"
    items={[
      "Online enrollment",
      "Appointments",
      "Document requests",
      "Payments",
      "Access control",
    ]}
  />
);

const Scope = ({ duration }: { duration: number }) => {
  const f = useCurrentFrame();
  const cards: [IconName, string][] = [
    ["Enroll", "Enrollment"],
    ["Request", "Documents"],
    ["Book", "Appointments"],
    ["Pay", "Payments"],
  ];
  const band = reveal(duration, 5, 4);
  const t = prog(f, band, band + 30);
  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 56 }}>
      <div style={{ display: "flex", gap: GAP }}>
        {cards.map(([icon, label], i) => {
          const g = { from: reveal(duration, 5, i), sound: i % 2 === 0 };
          return (
            <Glass
              key={label}
              {...g}
              style={{
                flex: 1,
                height: 290,
                display: "flex",
                flexDirection: "column",
                alignItems: "center",
                justifyContent: "center",
                gap: 26,
                fontSize: 40,
                fontWeight: 700,
              }}
            >
              <Badge icon={icon} from={g.from} />
              {label}
            </Glass>
          );
        })}
      </div>
      <div style={{ position: "relative" }}>
        <Sfx at={band} sound="promo2-rise" volume={0.3} />
        <div
          data-glass=""
          style={{
            position: "relative",
            padding: "34px 52px",
            borderRadius: 30,
            overflow: "hidden",
            background:
              "linear-gradient(100deg, rgba(40,160,255,.0), rgba(60,200,255,.38) 40%, rgba(40,160,255,.0))",
            clipPath: `inset(0 ${(1 - t) * 100}% 0 0)`,
          }}
        >
          <div style={{ fontSize: 58, fontWeight: 700 }}>
            Payments happen <span style={{ color: CYAN }}>outside the system.</span>
          </div>
          <div style={{ fontSize: ITEM, fontWeight: 500, color: SOFT }}>
            DTC EMS records and verifies the proof.
          </div>
        </div>
      </div>
    </div>
  );
};

const Gap = ({ duration }: { duration: number }) => {
  const f = useCurrentFrame();
  const t = reveal(duration, 2, 1);
  return (
    <div style={{ width: 1680 }}>
      <div style={{ fontSize: 80, fontWeight: 700, lineHeight: 1.2 }}>
        <Sfx at={26} sound="promo2-rise" volume={0.3} />
        <Sweep from={26}>
          Four services, working <span style={{ color: CYAN, textShadow: "0 0 36px rgba(92,225,255,.55)" }}>together at DTC.</span>
        </Sweep>
      </div>
      <div
        style={{
          marginTop: 30,
          height: 4,
          borderRadius: 2,
          width: 1100 * prog(f, 80, 120),
          background: `linear-gradient(90deg, ${CYAN}, transparent)`,
          boxShadow: "0 0 24px rgba(92,225,255,.7)",
        }}
      />
      <div
        style={{
          marginTop: 34,
          fontSize: ITEM,
          fontWeight: 500,
          color: SOFT,
          opacity: prog(f, t, t + 24),
          filter: `blur(${(1 - prog(f, t, t + 24)) * 8}px)`,
        }}
      >
        <Sfx at={t} sound="promo2-pop" volume={0.25} />A local justification,
        not a claim of global novelty.
      </div>
    </div>
  );
};

const Method = ({ duration }: { duration: number }) => {
  const f = useCurrentFrame();
  const steps: [string, string, string?][] = [
    ["Jun 16", "Proposal defense"],
    ["Aug 12", "Development starts"],
    ["Oct 20", "Student evaluation", "students"],
    ["Nov 30", "Regression check"],
    ["Dec 3", "Final defense", "Target date"],
  ];
  const line = prog(f, reveal(duration, 5, 0) - 10, reveal(duration, 5, 4) + 24);
  return (
    <div style={{ position: "relative", paddingTop: 90 }}>
      <div
        style={{
          position: "absolute",
          left: 0,
          right: 0,
          top: 26,
          height: 4,
          borderRadius: 2,
          backgroundColor: "rgba(92,225,255,.15)",
        }}
      >
        <div
          style={{
            width: `${line * 100}%`,
            height: "100%",
            borderRadius: 2,
            background: CYAN,
            boxShadow: "0 0 22px rgba(92,225,255,.9)",
          }}
        />
      </div>
      <div style={{ display: "flex", gap: GAP }}>
        {steps.map(([date, label, note], i) => {
          const from = reveal(duration, 5, i);
          const ripple = interpolate(f - from, [0, 36], [0, 1], clamp);
          return (
            <div key={date} style={{ flex: 1, position: "relative" }}>
              <div
                style={{
                  position: "absolute",
                  left: 18,
                  top: -78,
                  width: 28,
                  height: 28,
                  borderRadius: "50%",
                  backgroundColor: i === 2 ? GREEN : CYAN,
                  boxShadow: `0 0 26px ${i === 2 ? GREEN : CYAN}`,
                  opacity: f < from ? 0 : 1,
                  transform: `scale(${prog(f, from, from + 14)})`,
                }}
              >
                <div
                  style={{
                    position: "absolute",
                    inset: -ripple * 30,
                    borderRadius: "50%",
                    border: `2px solid ${CYAN}`,
                    opacity: (1 - ripple) * 0.7,
                  }}
                />
              </div>
              <Glass
                from={from}
                sound
                style={{
                  height: 300,
                  padding: "32px 28px",
                  display: "flex",
                  flexDirection: "column",
                  gap: 12,
                }}
              >
                <div style={{ fontSize: LABEL, fontWeight: 700, color: CYAN }}>
                  {date}
                </div>
                <div style={{ fontSize: 42, fontWeight: 700, lineHeight: 1.15 }}>
                  {label}
                </div>
                {note && (
                  <div
                    style={{
                      fontSize: LABEL,
                      fontWeight: 500,
                      color: i === 2 ? GREEN : SOFT,
                    }}
                  >
                    {i === 2 ? (
                      <>
                        <Count to={261} from={from + 6} /> {note}
                      </>
                    ) : (
                      note
                    )}
                  </div>
                )}
              </Glass>
            </div>
          );
        })}
      </div>
    </div>
  );
};

const Requirements = ({ duration }: { duration: number }) => {
  const cards: [IconName, string, string][] = [
    ["Request", "Observe", "Office procedures"],
    ["People", "Consult", "Registrar's Office"],
    ["Check", "Demonstrate", "Feedback each build"],
  ];
  return (
    <div style={{ display: "flex", gap: GAP }}>
      {cards.map(([icon, title, note], i) => {
        const from = reveal(duration, 3, i);
        return (
          <Glass
            key={title}
            from={from}
            sound
            style={{
              flex: 1,
              height: 440,
              padding: "48px 42px",
              display: "flex",
              flexDirection: "column",
              gap: 30,
            }}
          >
            <Badge icon={icon} size={112} from={from} />
            <div style={{ fontSize: 58, fontWeight: 700 }}>{title}</div>
            <div style={{ fontSize: 40, fontWeight: 500, color: SOFT }}>{note}</div>
          </Glass>
        );
      })}
    </div>
  );
};

const Column = ({
  label,
  items,
  from,
  dim,
  check,
}: {
  label: string;
  items: string[];
  from: number;
  dim?: boolean;
  check?: boolean;
}) => {
  const f = useCurrentFrame();
  return (
    <Glass
      from={from}
      sound
      dim={dim}
      style={{
        flex: 1,
        padding: "40px 46px",
        display: "flex",
        flexDirection: "column",
        gap: GAP,
      }}
    >
      <div
        style={{
          fontSize: LABEL,
          fontWeight: 700,
          color: dim ? SOFT : CYAN,
          letterSpacing: 3,
        }}
      >
        {label}
      </div>
      {items.map((text, i) => {
        const at = from + 18 + i * 9;
        const t = prog(f, at, at + 20);
        return (
          <div
            key={text}
            style={{
              display: "flex",
              alignItems: "center",
              gap: 22,
              fontSize: ITEM,
              fontWeight: dim ? 500 : 700,
              color: dim ? SOFT : TEXT,
              opacity: t,
              filter: `blur(${(1 - t) * 8}px)`,
              transform: `translateX(${(1 - t) * 30}px)`,
            }}
          >
            {check && (
              <svg width="46" height="46" viewBox="0 0 24 24" style={{ flex: "none" }}>
                <path
                  d="M5 12.5L10 17.5L19 7"
                  fill="none"
                  stroke={GREEN}
                  strokeWidth={2.6}
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  pathLength={1}
                  strokeDasharray={1}
                  strokeDashoffset={1 - prog(f, at + 6, at + 26)}
                  style={{ filter: "drop-shadow(0 0 6px rgba(92,240,176,.8))" }}
                />
              </svg>
            )}
            {text}
          </div>
        );
      })}
    </Glass>
  );
};

// Small lights that travel along a connector, left to right.
const Flow = ({ from, width = 90 }: { from: number; width?: number }) => {
  const f = useCurrentFrame();
  const t = prog(f, from, from + 20);
  return (
    <div
      style={{
        flex: "none",
        position: "relative",
        width,
        height: 6,
        opacity: t,
        background: "linear-gradient(90deg, rgba(92,225,255,.15), rgba(92,225,255,.5))",
        borderRadius: 3,
      }}
    >
      {[0, 1, 2].map((i) => (
        <div
          key={i}
          style={{
            position: "absolute",
            top: -5,
            left: `${(((f * 0.018 + i / 3) % 1) * 100).toFixed(1)}%`,
            width: 16,
            height: 16,
            borderRadius: "50%",
            backgroundColor: CYAN,
            boxShadow: "0 0 18px rgba(92,225,255,.95)",
          }}
        />
      ))}
    </div>
  );
};

const Process = ({ duration }: { duration: number }) => (
  <div style={{ display: "flex", alignItems: "stretch", gap: GAP }}>
    <Column
      label="BEFORE"
      dim
      from={reveal(duration, 2, 0)}
      items={["Paper requests", "Logbook scheduling", "Manual receipts"]}
    />
    <div style={{ display: "flex", alignItems: "center" }}>
      <Flow from={reveal(duration, 2, 1) - 6} />
    </div>
    <Column
      label="DTC EMS"
      from={reveal(duration, 2, 1)}
      items={["Enrollment", "Certificate requests", "Consultations"]}
    />
  </div>
);

const Security = ({ duration }: { duration: number }) => (
  <div style={{ display: "flex", gap: GAP }}>
    <Column
      label="ROLES"
      dim
      from={reveal(duration, 2, 0)}
      items={["Requesters", "Certificate staff", "Payment verifiers", "Administrators"]}
    />
    <Column
      label="CONTROLS"
      check
      from={reveal(duration, 2, 1)}
      items={[
        "Role-based access",
        "Ownership checks",
        "Input validation",
        "Traceable changes",
      ]}
    />
  </div>
);

const Architecture = ({ duration }: { duration: number }) => {
  const boxes = [
    ["Users", "Students · staff"],
    ["Laravel 13 · PHP 8.4", "Rules · security"],
    ["MariaDB", "Records · proofs"],
  ];
  const stats = reveal(duration, 3, 2) + 20;
  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 60 }}>
      <div style={{ display: "flex", alignItems: "center", gap: 18 }}>
        {boxes.flatMap(([title, note], i) => [
          i > 0 ? <Flow key={`f${i}`} from={reveal(duration, 3, i) - 4} width={80} /> : null,
          <Glass
            key={title}
            from={reveal(duration, 3, i)}
            sound
            style={{
              flex: 1,
              height: 240,
              display: "flex",
              flexDirection: "column",
              alignItems: "center",
              justifyContent: "center",
              gap: 12,
              textAlign: "center",
            }}
          >
            <div style={{ fontSize: 44, fontWeight: 700, color: CYAN }}>{title}</div>
            <div style={{ fontSize: LABEL, fontWeight: 500, color: SOFT }}>{note}</div>
          </Glass>,
        ])}
      </div>
      <div style={{ display: "flex", gap: 130 }}>
        {[
          [51, "tables"],
          [581, "columns"],
        ].map(([value, label]) => (
          <div
            key={label}
            style={{ display: "flex", alignItems: "baseline", gap: 22 }}
          >
            <span
              style={{
                fontSize: 140,
                fontWeight: 700,
                color: CYAN,
                textShadow: "0 0 44px rgba(92,225,255,.55)",
              }}
            >
              <Count to={Number(value)} from={stats} />
            </span>
            <span style={{ fontSize: ITEM, fontWeight: 500, color: SOFT }}>
              {label}
            </span>
          </div>
        ))}
      </div>
    </div>
  );
};

const Closing = ({ duration }: { duration: number }) => {
  const f = useCurrentFrame();
  const tests = ["Functions", "Access", "Integration", "Compatibility", "Security"];
  const chain = ["Problem", "Objective", "Requirement", "Test"];
  const start = reveal(duration, 3, 1);
  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 46 }}>
      <div style={{ display: "flex", gap: 18 }}>
        {tests.map((text, i) => (
          <Glass
            key={text}
            from={reveal(duration, 3, 0) + i * 4}
            sound={i === 0}
            style={{
              borderRadius: 24,
              padding: "18px 30px",
              fontSize: 38,
              fontWeight: 700,
            }}
          >
            {text}
          </Glass>
        ))}
      </div>
      <div style={{ display: "flex", alignItems: "center", gap: 14 }}>
        {chain.flatMap((text, i) => {
          const at = start + i * 14;
          const lit = interpolate(f, [at, at + 10, at + 46], [0, 1, 0.5], clamp);
          return [
            i > 0 ? <Flow key={`f${i}`} from={at - 8} width={60} /> : null,
            <div
              key={text}
              style={{
                flex: 1,
                borderRadius: 26,
                padding: "28px 0",
                textAlign: "center",
                fontSize: 42,
                fontWeight: 700,
                opacity: prog(f, at - 6, at + 12),
                border: `1.5px solid rgba(92,225,255,${0.3 + 0.5 * lit})`,
                background: `rgba(40,150,255,${0.16 + 0.34 * lit})`,
                boxShadow: `0 0 ${20 + 50 * lit}px rgba(60,190,255,${0.15 + 0.3 * lit})`,
              }}
            >
              {text}
            </div>,
          ];
        })}
      </div>
      <div style={{ fontSize: 100, fontWeight: 700 }}>
        <Sfx at={reveal(duration, 3, 2)} sound="promo2-chime" volume={0.35} />
        <Sweep from={reveal(duration, 3, 2)}>
          One system.{" "}
          <span style={{ color: CYAN, textShadow: "0 0 36px rgba(92,225,255,.55)" }}>
            Four services.
          </span>
        </Sweep>
      </div>
    </div>
  );
};

const BODY: Record<Key, (props: { duration: number }) => React.ReactNode> = {
  title: () => null,
  problem: Problems,
  objectives: Objectives,
  scope: Scope,
  literature: Literature,
  gap: Gap,
  method: Method,
  requirements: Requirements,
  process: Process,
  security: Security,
  architecture: Architecture,
  closing: Closing,
};

export const DefenseHighlightsV2 = ({ voice, frames }: DefenseProps) => {
  if (!frames.length) return null;
  const total = frames.reduce((sum, count) => sum + count, 0);
  const spoken = speak(slotsOf(frames), voice);
  let start = 0;
  const starts = frames.map((count) => {
    const at = start;
    start += count;
    return at;
  });
  return (
    <AbsoluteFill style={{ backgroundColor: BG }}>
      <Audio
        src={staticFile("assets/audio/promo2-music.wav")}
        loop
        volume={(frame) =>
          interpolate(frame, [0, 30, total - 60, total - 1], [0, 1, 1, 0], clamp) *
          MUSIC *
          duck(frame, spoken)
        }
      />
      <Voiceover lines={spoken} folder={VOICE_FOLDER} />
      <Series>
        {SCENES.map((scene, i) => {
          const Body = BODY[scene.key];
          return (
            <Series.Sequence key={scene.key} durationInFrames={frames[i]}>
              {i === 0 ? (
                <Title at={starts[i]} duration={frames[i]} />
              ) : (
                <Page
                  scene={scene}
                  duration={frames[i]}
                  at={starts[i]}
                  speech={Math.round((voice[scene.key]?.seconds ?? 0) * 30)}
                >
                  <Body duration={frames[i]} />
                </Page>
              )}
            </Series.Sequence>
          );
        })}
      </Series>
    </AbsoluteFill>
  );
};
