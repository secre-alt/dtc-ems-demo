// A highlights video of the capstone manuscript, Chapters 1 to 3, with a
// voiceover. Every scene lasts as long as its line, and never less than
// MIN_SCENE, so the video is always longer than two minutes. The words are in
// src/config/defense-voiceover.json; the facts come from the manuscript.
import { Audio } from "@remotion/media";
import {
  AbsoluteFill,
  CalculateMetadataFunction,
  Img,
  Series,
  interpolate,
  staticFile,
  useCurrentFrame,
} from "remotion";
import { FPS, clamp, font } from "./components/flow/shared";
import {
  ACCENT,
  GREEN,
  INK,
  Icon,
  IconName,
  LOGO,
  SOFT_INK,
  Sfx,
  Sky,
  Veil,
  Words,
  tween,
} from "./components/promo2/ui";
import {
  Slot,
  VoiceClips,
  Voiceover,
  duck,
  loadVoice,
  speak,
} from "./components/promo2/Voice";
import narration from "./config/defense-voiceover.json";

export const VOICE_FOLDER = "assets/defense-voiceover";
const MUSIC = 0.4;
// A line starts just after its scene does, and the scene holds a moment after.
const LEAD = 10;
const TAIL = 30;
export const MIN_SCENE = 11 * FPS;
// Without a voiceover, a line is about this many letters a second.
const LETTERS_PER_SECOND = 15;

export type Key = keyof typeof narration.lines;
export type Scene = { key: Key; chapter: string; title: string };

const CH1 = "Chapter 1 · The project and its context";
const CH2 = "Chapter 2 · Related literature and systems";
const CH3 = "Chapter 3 · Methodology and system design";

export const SCENES: Scene[] = [
  { key: "title", chapter: "", title: "" },
  { key: "problem", chapter: CH1, title: "Five problems at DTC" },
  { key: "objectives", chapter: CH1, title: "One system, five objectives" },
  { key: "scope", chapter: CH1, title: "What DTC EMS covers" },
  { key: "literature", chapter: CH2, title: "What the literature says" },
  { key: "gap", chapter: CH2, title: "The local gap" },
  { key: "method", chapter: CH3, title: "Iterative and incremental" },
  { key: "requirements", chapter: CH3, title: "How we gathered requirements" },
  { key: "process", chapter: CH3, title: "From AS-IS to TO-BE" },
  { key: "security", chapter: CH3, title: "Roles and data protection" },
  { key: "architecture", chapter: CH3, title: "Architecture and data" },
  { key: "closing", chapter: CH3, title: "Testing and traceability" },
];

export type DefenseProps = { voice: VoiceClips; frames: number[] };

const lengthOf = (key: Key, voice: VoiceClips) => {
  const seconds =
    voice[key]?.seconds ?? narration.lines[key].length / LETTERS_PER_SECOND;
  return Math.max(MIN_SCENE, LEAD + Math.ceil(seconds * FPS) + TAIL);
};

export const slotsOf = (frames: number[]): Slot[] => {
  let at = 0;
  return SCENES.map(({ key }, i) => {
    const slot = { keys: [key], from: at + LEAD, frames: frames[i] - LEAD - 6 };
    at += frames[i];
    return slot;
  });
};

export const defenseMetadata: CalculateMetadataFunction<
  DefenseProps
> = async () => {
  const voice = await loadVoice(VOICE_FOLDER);
  if (!Object.keys(voice).length) {
    console.warn(
      "DefenseHighlights has no voiceover yet. Run: py scripts\\generate-voiceover.py defense",
    );
  }
  const missing = SCENES.filter(({ key }) => !voice[key]);
  if (Object.keys(voice).length && missing.length) {
    console.warn(
      `Voiceover is missing for: ${missing.map(({ key }) => key).join(", ")}`,
    );
  }
  const frames = SCENES.map(({ key }) => lengthOf(key, voice));
  return {
    props: { voice, frames },
    durationInFrames: frames.reduce((sum, count) => sum + count, 0),
  };
};

// ---- Look ----
// Three sizes of text, one card style and one gap, so every scene lines up.
const H = 84;
const ITEM = 48;
const LABEL = 34;
const GAP = 28;
const MARGIN = 120;

const CARD: React.CSSProperties = {
  backgroundColor: "#FFFFFF",
  borderRadius: 26,
  boxShadow: "0 10px 32px rgba(37,84,170,.14)",
};

// Fades up into place at `from`. Items of one group share a frame.
const Rise = ({
  from,
  sound = false,
  children,
  style,
}: {
  from: number;
  sound?: boolean;
  children: React.ReactNode;
  style?: React.CSSProperties;
}) => {
  const t = tween(useCurrentFrame(), from, from + 22);
  return (
    <div style={{ opacity: t, translate: `0px ${(1 - t) * 24}px`, ...style }}>
      {sound && <Sfx at={from} sound="promo2-pop" volume={0.25} />}
      {children}
    </div>
  );
};

// When group `g` of `groups` appears, spread across the first part of the
// scene, in step with the voice.
const reveal = (duration: number, groups: number, g: number) =>
  40 + (g * (duration * 0.58 - 40)) / groups;

// Items two at a time: one frame and one soft sound for each pair.
const pair = (duration: number, count: number, i: number) => ({
  from: reveal(duration, Math.ceil(count / 2), Math.floor(i / 2)),
  sound: i % 2 === 0,
});

const Dot = () => (
  <div
    style={{
      flex: "none",
      width: 20,
      height: 20,
      borderRadius: "50%",
      backgroundColor: ACCENT,
    }}
  />
);

// One line on a card.
const Row = ({
  text,
  from,
  sound,
}: {
  text: string;
  from: number;
  sound?: boolean;
}) => (
  <Rise from={from} sound={sound}>
    <div
      style={{
        ...CARD,
        display: "flex",
        alignItems: "center",
        gap: 30,
        padding: "22px 44px",
        fontSize: ITEM,
        fontWeight: 500,
      }}
    >
      <Dot />
      {text}
    </div>
  </Rise>
);

const Badge = ({ icon, size = 96 }: { icon: IconName; size?: number }) => (
  <div
    style={{
      flex: "none",
      width: size,
      height: size,
      borderRadius: "50%",
      backgroundColor: "#E4EEFF",
      display: "flex",
      alignItems: "center",
      justifyContent: "center",
    }}
  >
    <Icon name={icon} size={size * 0.55} color={ACCENT} />
  </div>
);

const Stack = ({
  children,
  width,
}: {
  children: React.ReactNode;
  width?: number;
}) => (
  <div
    style={{
      width,
      display: "flex",
      flexDirection: "column",
      gap: GAP,
    }}
  >
    {children}
  </div>
);

const Frame = ({
  scene,
  duration,
  index,
  children,
}: {
  scene: Scene;
  duration: number;
  index: number;
  children: React.ReactNode;
}) => {
  const frame = useCurrentFrame();
  // The page fades in and out; the sky stays, so scenes follow each other.
  const shown = Math.min(
    tween(frame, 0, 12),
    1 - tween(frame, duration - 12, duration),
  );
  return (
    <AbsoluteFill style={{ fontFamily: font, color: INK }}>
      <Sky kind="soft" still />
      <AbsoluteFill style={{ opacity: shown }}>
        <div
          style={{
            position: "absolute",
            left: MARGIN,
            top: 72,
            fontSize: LABEL,
            fontWeight: 700,
            color: ACCENT,
          }}
        >
          {scene.chapter}
        </div>
        <div
          style={{
            position: "absolute",
            left: MARGIN,
            top: 132,
            fontSize: H,
            fontWeight: 700,
            letterSpacing: -1,
          }}
        >
          <Words text={scene.title} start={6} gap={5} accent={1} />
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
      </AbsoluteFill>
      {index === 1 && <Veil length={duration} leave={false} />}
      <Sfx at={0} sound="promo2-air" volume={0.35} />
    </AbsoluteFill>
  );
};

// ---- Scenes ----

const Title = ({ duration }: { duration: number }) => {
  const frame = useCurrentFrame();
  const logo = tween(frame, 4, 26);
  return (
    <AbsoluteFill
      style={{ fontFamily: font, alignItems: "center", color: INK }}
    >
      <Sky kind="wash" />
      <div
        style={{
          position: "relative",
          marginTop: 110,
          opacity: logo,
          width: 190,
          height: 190,
          borderRadius: 44,
          backgroundColor: "#FFFFFF",
          boxShadow: "0 22px 55px rgba(20,50,130,.3)",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
        }}
      >
        <Img
          src={staticFile(LOGO)}
          style={{ width: 150, height: 150, objectFit: "contain" }}
        />
      </div>
      <div style={{ marginTop: 40, fontSize: 168, fontWeight: 700, lineHeight: 1 }}>
        <Words text="DTC EMS" start={14} gap={7} accent={1} />
      </div>
      <div
        style={{
          position: "relative",
          marginTop: 28,
          width: 1500,
          textAlign: "center",
          fontSize: 44,
          fontWeight: 500,
          lineHeight: 1.3,
          opacity: tween(frame, 44, 64),
        }}
      >
        Integrated enrollment, certificate requests, appointments and payment
        verification for Danao Technological College
      </div>
      <div
        style={{
          position: "absolute",
          bottom: 80,
          width: 1760,
          textAlign: "center",
          fontSize: LABEL,
          lineHeight: 1.5,
          fontWeight: 700,
          color: "#FFFFFF",
          opacity: tween(frame, 90, 112),
        }}
      >
        <div style={{ fontSize: 40 }}>Capstone · Chapters 1–3 highlights</div>
        <div style={{ fontWeight: 500 }}>
          Curay · Doydora · Magan · Calatrava · Cosa · Torregosa · Genargue ·
          Dela Cruz
        </div>
      </div>
      <Veil length={duration} leave={false} />
      <Sfx at={0} sound="promo2-air" volume={0.4} />
      <Sfx at={14} sound="promo2-rise" volume={0.4} />
    </AbsoluteFill>
  );
};

const List = ({
  items,
  duration,
  width = 1300,
}: {
  items: string[];
  duration: number;
  width?: number;
}) => (
  <Stack width={width}>
    {items.map((text, i) => (
      <Row key={text} text={text} {...pair(duration, items.length, i)} />
    ))}
  </Stack>
);

const Problems = ({ duration }: { duration: number }) => (
  <List
    duration={duration}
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
    items={[
      "Requests and bookings",
      "Payment verification",
      "Central records",
      "Role-based tracking",
      "Controlled enrollment",
    ]}
  />
);

const Scope = ({ duration }: { duration: number }) => {
  const cards: [IconName, string][] = [
    ["Enroll", "Enrollment"],
    ["Request", "Documents"],
    ["Book", "Appointments"],
    ["Pay", "Payments"],
  ];
  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 44 }}>
      <div style={{ display: "flex", gap: GAP }}>
        {cards.map(([icon, label], i) => (
          <Rise
            key={label}
            {...pair(duration, 4, i)}
            style={{ flex: 1 }}
          >
            <div
              style={{
                ...CARD,
                height: 280,
                display: "flex",
                flexDirection: "column",
                alignItems: "center",
                justifyContent: "center",
                gap: 22,
                fontSize: 40,
                fontWeight: 700,
              }}
            >
              <Badge icon={icon} />
              {label}
            </div>
          </Rise>
        ))}
      </div>
      <Rise from={reveal(duration, 3, 2)} sound>
        <div style={{ fontSize: 54, fontWeight: 700, lineHeight: 1.25 }}>
          Payments happen{" "}
          <span style={{ color: ACCENT }}>outside the system.</span>
          <div style={{ fontSize: ITEM, fontWeight: 500, color: SOFT_INK }}>
            DTC EMS records and verifies the proof.
          </div>
        </div>
      </Rise>
    </div>
  );
};

const Literature = ({ duration }: { duration: number }) => (
  <List
    duration={duration}
    items={[
      "Online enrollment",
      "Appointments",
      "Document requests",
      "Payments",
      "Access control",
    ]}
  />
);

const Gap = ({ duration }: { duration: number }) => (
  <Stack width={1680}>
    <Rise from={30}>
      <div style={{ fontSize: 72, fontWeight: 700, lineHeight: 1.2 }}>
        Four services, working{" "}
        <span style={{ color: ACCENT }}>together at DTC.</span>
      </div>
    </Rise>
    <Rise from={reveal(duration, 2, 1)} sound>
      <div style={{ fontSize: ITEM, fontWeight: 500, color: SOFT_INK }}>
        A local justification, not a claim of global novelty.
      </div>
    </Rise>
  </Stack>
);

const Method = ({ duration }: { duration: number }) => {
  const frame = useCurrentFrame();
  const steps: [string, string, string?][] = [
    ["Jun 16", "Proposal defense"],
    ["Aug 12", "Development starts"],
    ["Oct 20", "Student evaluation", "261 students"],
    ["Nov 30", "Regression check"],
    ["Dec 3", "Final defense", "Target date"],
  ];
  const progress = interpolate(
    frame,
    [reveal(duration, 5, 0), reveal(duration, 5, 4) + 20],
    [0, 1],
    clamp,
  );
  return (
    <div style={{ position: "relative", paddingTop: 70 }}>
      <div
        style={{
          position: "absolute",
          left: 0,
          right: 0,
          top: 18,
          height: 8,
          borderRadius: 4,
          backgroundColor: "rgba(255,255,255,.9)",
        }}
      >
        <div
          style={{
            width: `${progress * 100}%`,
            height: "100%",
            borderRadius: 4,
            backgroundColor: ACCENT,
          }}
        />
      </div>
      <div style={{ display: "flex", gap: GAP }}>
        {steps.map(([date, label, note], i) => (
          <Rise
            key={date}
            from={reveal(duration, 5, i)}
            sound
            style={{ flex: 1 }}
          >
            <div
              style={{
                ...CARD,
                height: 300,
                padding: "34px 30px",
                display: "flex",
                flexDirection: "column",
                gap: 12,
              }}
            >
              <div style={{ fontSize: LABEL, fontWeight: 700, color: ACCENT }}>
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
                    color: i === 2 ? GREEN : SOFT_INK,
                  }}
                >
                  {note}
                </div>
              )}
            </div>
          </Rise>
        ))}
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
      {cards.map(([icon, title, note], i) => (
        <Rise
          key={title}
          from={reveal(duration, 3, i)}
          sound
          style={{ flex: 1 }}
        >
          <div
            style={{
              ...CARD,
              height: 420,
              padding: "44px 40px",
              display: "flex",
              flexDirection: "column",
              gap: 26,
            }}
          >
            <Badge icon={icon} size={110} />
            <div style={{ fontSize: 56, fontWeight: 700 }}>{title}</div>
            <div style={{ fontSize: 40, fontWeight: 500, color: SOFT_INK }}>
              {note}
            </div>
          </div>
        </Rise>
      ))}
    </div>
  );
};

const Column = ({
  label,
  items,
  from,
  tone,
}: {
  label: string;
  items: string[];
  from: number;
  tone: "grey" | "blue";
}) => {
  const blue = tone === "blue";
  return (
    <Rise from={from} sound style={{ flex: 1 }}>
      <div
        style={{
          ...CARD,
          padding: "40px 44px",
          display: "flex",
          flexDirection: "column",
          gap: GAP,
          ...(blue
            ? {
                background: "linear-gradient(110deg, #0F4CDB, #2F62D8)",
                color: "#FFFFFF",
              }
            : {}),
        }}
      >
        <div
          style={{
            fontSize: LABEL,
            fontWeight: 700,
            color: blue ? "#FFFFFF" : SOFT_INK,
            opacity: blue ? 0.85 : 1,
          }}
        >
          {label}
        </div>
        {items.map((text) => (
          <div
            key={text}
            style={{
              fontSize: ITEM,
              fontWeight: blue ? 700 : 500,
              color: blue ? "#FFFFFF" : SOFT_INK,
            }}
          >
            {text}
          </div>
        ))}
      </div>
    </Rise>
  );
};

const Process = ({ duration }: { duration: number }) => (
  <div style={{ display: "flex", alignItems: "stretch", gap: GAP }}>
    <Column
      label="BEFORE"
      tone="grey"
      from={reveal(duration, 2, 0)}
      items={["Paper requests", "Logbook scheduling", "Manual receipts"]}
    />
    <Rise from={reveal(duration, 2, 1)}>
      <Icon name="Go" size={80} color={ACCENT} />
    </Rise>
    <Column
      label="DTC EMS"
      tone="blue"
      from={reveal(duration, 2, 1)}
      items={["Enrollment", "Certificate requests", "Consultations"]}
    />
  </div>
);

const Security = ({ duration }: { duration: number }) => (
  <div style={{ display: "flex", gap: GAP }}>
    <Column
      label="ROLES"
      tone="grey"
      from={reveal(duration, 2, 0)}
      items={[
        "Requesters",
        "Certificate staff",
        "Payment verifiers",
        "Administrators",
      ]}
    />
    <Column
      label="CONTROLS"
      tone="blue"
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
  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 56 }}>
      <div style={{ display: "flex", alignItems: "center", gap: GAP }}>
        {boxes.flatMap(([title, note], i) => [
          i > 0 ? (
            <Rise key={`a${i}`} from={reveal(duration, 3, i)}>
              <Icon name="Go" size={64} color={ACCENT} />
            </Rise>
          ) : null,
          <Rise
            key={title}
            from={reveal(duration, 3, i)}
            sound
            style={{ flex: 1 }}
          >
            <div
              style={{
                ...CARD,
                height: 230,
                display: "flex",
                flexDirection: "column",
                alignItems: "center",
                justifyContent: "center",
                gap: 12,
                textAlign: "center",
              }}
            >
              <div style={{ fontSize: 44, fontWeight: 700, color: ACCENT }}>
                {title}
              </div>
              <div style={{ fontSize: LABEL, fontWeight: 500 }}>{note}</div>
            </div>
          </Rise>,
        ])}
      </div>
      <Rise
        from={reveal(duration, 3, 2) + 20}
        sound
        style={{ display: "flex", gap: 120 }}
      >
        {[
          ["51", "tables"],
          ["581", "columns"],
        ].map(([value, label]) => (
          <div
            key={label}
            style={{ display: "flex", alignItems: "baseline", gap: 20 }}
          >
            <span style={{ fontSize: 128, fontWeight: 700, color: ACCENT }}>
              {value}
            </span>
            <span style={{ fontSize: ITEM, fontWeight: 500 }}>{label}</span>
          </div>
        ))}
      </Rise>
    </div>
  );
};

const Closing = ({ duration }: { duration: number }) => {
  const tests = [
    "Functions",
    "Access",
    "Integration",
    "Compatibility",
    "Security",
  ];
  const chain = ["Problem", "Objective", "Requirement", "Test"];
  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 44 }}>
      <Rise from={reveal(duration, 3, 0)} sound>
        <div style={{ display: "flex", gap: 18 }}>
          {tests.map((text) => (
            <div
              key={text}
              style={{
                ...CARD,
                borderRadius: 22,
                padding: "18px 30px",
                fontSize: 38,
                fontWeight: 700,
              }}
            >
              {text}
            </div>
          ))}
        </div>
      </Rise>
      <Rise
        from={reveal(duration, 3, 1)}
        sound
        style={{ display: "flex", alignItems: "center", gap: 20 }}
      >
        {chain.flatMap((text, i) => [
          i > 0 ? <Icon key={`a${i}`} name="Go" size={52} color={ACCENT} /> : null,
          <div
            key={text}
            style={{
              flex: 1,
              borderRadius: 24,
              padding: "26px 0",
              textAlign: "center",
              fontSize: 42,
              fontWeight: 700,
              color: "#FFFFFF",
              background: "linear-gradient(110deg, #0F4CDB, #2F62D8)",
            }}
          >
            {text}
          </div>,
        ])}
      </Rise>
      <Rise from={reveal(duration, 3, 2)} sound>
        <div style={{ fontSize: 96, fontWeight: 700 }}>
          One system. <span style={{ color: ACCENT }}>Four services.</span>
        </div>
      </Rise>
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

export const DefenseHighlights = ({ voice, frames }: DefenseProps) => {
  if (!frames.length) return null;
  const total = frames.reduce((sum, count) => sum + count, 0);
  const spoken = speak(slotsOf(frames), voice);
  return (
    <AbsoluteFill>
      <Audio
        src={staticFile("assets/audio/promo2-music.wav")}
        loop
        volume={(frame) =>
          interpolate(
            frame,
            [0, 30, total - 60, total - 1],
            [0, 1, 1, 0],
            clamp,
          ) *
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
                <Title duration={frames[i]} />
              ) : (
                <Frame scene={scene} duration={frames[i]} index={i}>
                  <Body duration={frames[i]} />
                </Frame>
              )}
            </Series.Sequence>
          );
        })}
      </Series>
    </AbsoluteFill>
  );
};
