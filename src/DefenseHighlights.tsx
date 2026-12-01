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
  Pill,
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

const VOICE_FOLDER = "assets/defense-voiceover";
const MUSIC = 0.4;
// A line starts just after its scene does, and the scene holds a moment after.
const LEAD = 10;
const TAIL = 30;
export const MIN_SCENE = 11 * FPS;
// Without a voiceover, a line is about this many letters a second.
const LETTERS_PER_SECOND = 15;

type Key = keyof typeof narration.lines;
type Scene = { key: Key; chapter: string; title: string };

const CH1 = "Chapter 1 · The project and its context";
const CH2 = "Chapter 2 · Related literature and systems";
const CH3 = "Chapter 3 · Methodology and system design";

const SCENES: Scene[] = [
  { key: "title", chapter: "", title: "" },
  { key: "problem", chapter: CH1, title: "Five problems at DTC" },
  { key: "objectives", chapter: CH1, title: "One system, five objectives" },
  { key: "scope", chapter: CH1, title: "What DTC EMS covers" },
  { key: "literature", chapter: CH2, title: "What the literature says" },
  { key: "gap", chapter: CH2, title: "The local gap" },
  { key: "method", chapter: CH3, title: "Iterative and incremental" },
  { key: "requirements", chapter: CH3, title: "How requirements were gathered" },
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

const slotsOf = (frames: number[]): Slot[] => {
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

// ---- Building blocks ----

const CARD: React.CSSProperties = {
  backgroundColor: "#FFFFFF",
  borderRadius: 28,
  boxShadow: "0 18px 46px rgba(37,84,170,.2)",
};

// Comes up into place at `from`, with a soft pop.
const Rise = ({
  from,
  children,
  style,
}: {
  from: number;
  children: React.ReactNode;
  style?: React.CSSProperties;
}) => {
  const t = tween(useCurrentFrame(), from, from + 18);
  return (
    <div
      style={{
        opacity: t,
        translate: `0px ${(1 - t) * 36}px`,
        ...style,
      }}
    >
      <Sfx at={from} sound="promo2-pop" volume={0.35} />
      {children}
    </div>
  );
};

const Tag = ({ text, width }: { text: string; width?: number }) => (
  <div
    style={{
      flex: "none",
      width,
      textAlign: "center",
      padding: "10px 22px",
      borderRadius: 18,
      backgroundColor: ACCENT,
      color: "#FFFFFF",
      fontSize: 30,
      fontWeight: 700,
    }}
  >
    {text}
  </div>
);

const Badge = ({ icon, size = 84 }: { icon: IconName; size?: number }) => (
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

// When the nth of `count` things on a scene appears, in step with the voice.
const stagger = (duration: number, count: number, n: number) => {
  const start = 34;
  const gap = Math.min(42, (duration * 0.6 - start) / count);
  return start + n * gap;
};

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
}) => (
  <AbsoluteFill style={{ fontFamily: font, color: INK }}>
    <Sky kind={index % 2 ? "mist" : "soft"} still />
    <div style={{ position: "absolute", left: 90, top: 64 }}>
      <Pill active={1} style={{ padding: "12px 34px" }}>
        <span
          style={{
            position: "relative",
            color: "#FFFFFF",
            fontSize: 30,
            fontWeight: 700,
          }}
        >
          {scene.chapter}
        </span>
      </Pill>
    </div>
    <div
      style={{
        position: "absolute",
        left: 90,
        top: 150,
        fontSize: 82,
        fontWeight: 700,
        letterSpacing: -1,
      }}
    >
      <Words text={scene.title} start={6} gap={5} accent={1} />
    </div>
    <div style={{ position: "absolute", left: 90, right: 90, top: 330 }}>
      {children}
    </div>
    <Veil length={duration} leave={false} />
    <Sfx at={0} sound="promo2-air" volume={0.5} />
  </AbsoluteFill>
);

// ---- Scenes ----

const Title = ({ duration }: { duration: number }) => {
  const frame = useCurrentFrame();
  const logo = tween(frame, 4, 24);
  return (
    <AbsoluteFill
      style={{ fontFamily: font, alignItems: "center", color: INK }}
    >
      <Sky kind="wash" />
      <div
        style={{
          marginTop: 70,
          opacity: logo,
          scale: String(0.9 + 0.1 * logo),
          width: 190,
          height: 190,
          borderRadius: 44,
          backgroundColor: "#FFFFFF",
          boxShadow: "0 22px 55px rgba(20,50,130,.32)",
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
      <div style={{ marginTop: 34, fontSize: 168, fontWeight: 700, lineHeight: 1 }}>
        <Words text="DTC EMS" start={14} gap={7} accent={1} />
      </div>
      <div
        style={{
          marginTop: 26,
          width: 1700,
          textAlign: "center",
          fontSize: 40,
          fontWeight: 500,
          lineHeight: 1.3,
          color: INK,
        }}
      >
        <Words
          text="A Web-Based Integrated Enrollment, Certificate Request, Appointment Scheduling, and Payment Verification System for Danao Technological College"
          start={40}
          gap={2}
        />
      </div>
      <div style={{ marginTop: 40, opacity: tween(frame, 110, 130) }}>
        <Pill active={1} style={{ padding: "16px 46px" }}>
          <span
            style={{
              position: "relative",
              color: "#FFFFFF",
              fontSize: 40,
              fontWeight: 700,
            }}
          >
            Chapters 1–3 · Highlights
          </span>
        </Pill>
      </div>
      <div
        style={{
          position: "absolute",
          bottom: 56,
          width: 1700,
          textAlign: "center",
          fontSize: 28,
          lineHeight: 1.5,
          color: "#FFFFFF",
          opacity: tween(frame, 130, 156),
        }}
      >
        <div style={{ fontWeight: 700 }}>
          Curay · Doydora · Magan · Calatrava · Cosa · Torregosa · Genargue ·
          Dela Cruz
        </div>
        <div style={{ fontWeight: 500 }}>
          College of Computer Studies · BS Information Systems · Danao
          Technological College
        </div>
      </div>
      <Veil length={duration} leave={false} />
      <Sfx at={0} sound="promo2-air" volume={0.5} />
      <Sfx at={14} sound="promo2-rise" volume={0.5} />
    </AbsoluteFill>
  );
};

const Problems = ({ duration }: { duration: number }) => {
  const frame = useCurrentFrame();
  const rows = [
    ["P-01", "Repeated visits and unclear schedules"],
    ["P-02", "Delayed payment confirmation"],
    ["P-03", "Fragmented transaction records"],
    ["P-04", "Requests that are hard to track"],
    ["P-05", "Enrollment coordination and handoffs"],
  ];
  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 16 }}>
      {rows.map(([id, text], i) => (
        <Rise key={id} from={stagger(duration, rows.length, i)}>
          <div
            style={{
              ...CARD,
              display: "flex",
              alignItems: "center",
              gap: 30,
              height: 100,
              padding: "0 34px",
              fontSize: 42,
              fontWeight: 500,
            }}
          >
            <Tag text={id} width={130} />
            {text}
          </div>
        </Rise>
      ))}
      <div
        style={{
          fontSize: 28,
          color: SOFT_INK,
          opacity: tween(frame, duration * 0.6, duration * 0.6 + 20),
        }}
      >
        Based on observation and informal consultation; no measured baseline
        was supplied.
      </div>
    </div>
  );
};

const Objectives = ({ duration }: { duration: number }) => {
  const rows = [
    ["OBJ-01", "Certificate requests and consultation booking"],
    ["OBJ-02", "Payment confirmation and verification"],
    ["OBJ-03", "A centralized transaction record"],
    ["OBJ-04", "Role-based tracking and monitoring"],
    ["OBJ-05", "Controlled enrollment handling"],
  ];
  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 16 }}>
      {rows.map(([id, text], i) => (
        <Rise key={id} from={stagger(duration, rows.length, i)}>
          <div
            style={{
              ...CARD,
              display: "flex",
              alignItems: "center",
              gap: 30,
              height: 100,
              padding: "0 34px",
              fontSize: 42,
              fontWeight: 500,
            }}
          >
            <Tag text={id} width={170} />
            {text}
          </div>
        </Rise>
      ))}
    </div>
  );
};

const Scope = ({ duration }: { duration: number }) => {
  const cards: [IconName, string][] = [
    ["Enroll", "Enrollment"],
    ["Request", "Certificate requests"],
    ["Book", "Appointment scheduling"],
    ["Pay", "Payment verification"],
  ];
  return (
    <div>
      <div style={{ display: "flex", gap: 24 }}>
        {cards.map(([icon, label], i) => (
          <Rise key={label} from={stagger(duration, 5, i)} style={{ flex: 1 }}>
            <div
              style={{
                ...CARD,
                height: 270,
                display: "flex",
                flexDirection: "column",
                alignItems: "center",
                justifyContent: "center",
                gap: 26,
                fontSize: 38,
                fontWeight: 700,
                textAlign: "center",
                padding: "0 20px",
              }}
            >
              <Badge icon={icon} size={104} />
              {label}
            </div>
          </Rise>
        ))}
      </div>
      <Rise from={stagger(duration, 5, 4)} style={{ marginTop: 34 }}>
        <div
          style={{
            borderRadius: 28,
            background: "linear-gradient(110deg, #0F4CDB, #2F62D8)",
            color: "#FFFFFF",
            padding: "34px 50px",
            fontSize: 42,
            fontWeight: 500,
            lineHeight: 1.32,
            boxShadow: "0 22px 55px rgba(37,84,170,.35)",
          }}
        >
          Payment happens outside the system, through GCash or at the Cashier.
          DTC EMS records and verifies the proof. It does not transfer funds.
        </div>
      </Rise>
    </div>
  );
};

const Literature = ({ duration }: { duration: number }) => {
  const frame = useCurrentFrame();
  const cards = [
    ["Online enrollment", "Matos (2022) · Soriano (2023)"],
    ["Appointment systems", "Ampuan & Delena (2022) · Sacristia et al. (2025)"],
    ["Document requisition", "Casicas et al. (2025)"],
    ["Payment administration", "Mustapa et al. (2023)"],
    ["Role-based access", "Ferraiolo & Kuhn (1992) · Sabo et al. (2025)"],
    ["Privacy, security, usability", "Data Privacy Act · OWASP · ISO 9241-11"],
  ];
  return (
    <div>
      <div
        style={{
          display: "grid",
          gridTemplateColumns: "repeat(3, 1fr)",
          gap: 22,
        }}
      >
        {cards.map(([title, sources], i) => (
          <Rise key={title} from={stagger(duration, cards.length, i)}>
            <div
              style={{
                ...CARD,
                height: 214,
                padding: "30px 34px",
                display: "flex",
                flexDirection: "column",
                gap: 14,
              }}
            >
              <div style={{ fontSize: 38, fontWeight: 700, color: ACCENT }}>
                {title}
              </div>
              <div style={{ fontSize: 29, fontWeight: 500, lineHeight: 1.3 }}>
                {sources}
              </div>
            </div>
          </Rise>
        ))}
      </div>
      <div
        style={{
          marginTop: 30,
          fontSize: 34,
          fontWeight: 500,
          color: SOFT_INK,
          opacity: tween(frame, duration * 0.62, duration * 0.62 + 20),
        }}
      >
        Design precedents, not evidence of outcomes at DTC.
      </div>
    </div>
  );
};

const Gap = ({ duration }: { duration: number }) => (
  <div>
    <Rise from={30}>
      <div
        style={{
          ...CARD,
          padding: "56px 64px",
          fontSize: 66,
          fontWeight: 700,
          lineHeight: 1.22,
        }}
      >
        Enrollment, document requests, consultations and payment verification
        need to work <span style={{ color: ACCENT }}>together at DTC.</span>
      </div>
    </Rise>
    <Rise from={Math.round(duration * 0.5)} style={{ marginTop: 36 }}>
      <Pill active={1} style={{ padding: "22px 52px", display: "inline-flex" }}>
        <span
          style={{
            position: "relative",
            color: "#FFFFFF",
            fontSize: 38,
            fontWeight: 700,
          }}
        >
          Institution-specific justification, not global novelty
        </span>
      </Pill>
    </Rise>
  </div>
);

const Method = ({ duration }: { duration: number }) => {
  const frame = useCurrentFrame();
  const steps = [
    ["Jun 16, 2026", "Proposal defense", "Chapters 1–2"],
    ["Aug 12, 2026", "Development begins", "Build 1"],
    ["Oct 20, 2026", "Student evaluation", "261 students"],
    ["Nov 30, 2026", "Full regression check", "Recorded checkpoint"],
    ["Dec 3, 2026", "Final defense", "Target date"],
  ];
  const progress = interpolate(
    frame,
    [stagger(duration, 5, 0), stagger(duration, 5, 4)],
    [0, 1],
    clamp,
  );
  return (
    <div style={{ position: "relative", paddingTop: 100 }}>
      <div
        style={{
          position: "absolute",
          left: 120,
          right: 120,
          top: 30,
          height: 10,
          borderRadius: 5,
          backgroundColor: "rgba(255,255,255,.85)",
        }}
      >
        <div
          style={{
            width: `${progress * 100}%`,
            height: "100%",
            borderRadius: 5,
            backgroundColor: ACCENT,
          }}
        />
      </div>
      <div style={{ display: "flex", gap: 20 }}>
        {steps.map(([date, label, note], i) => (
          <Rise key={date} from={stagger(duration, 5, i)} style={{ flex: 1 }}>
            <div
              style={{
                position: "absolute",
                top: -86,
                width: 40,
                height: 40,
                borderRadius: "50%",
                backgroundColor: i === 2 ? GREEN : ACCENT,
                border: "7px solid #FFFFFF",
                marginLeft: 34,
              }}
            />
            <div
              style={{
                ...CARD,
                height: 330,
                padding: "34px 30px",
                display: "flex",
                flexDirection: "column",
                gap: 14,
              }}
            >
              <div style={{ fontSize: 32, fontWeight: 700, color: ACCENT }}>
                {date}
              </div>
              <div style={{ fontSize: 40, fontWeight: 700, lineHeight: 1.15 }}>
                {label}
              </div>
              <div
                style={{
                  fontSize: 30,
                  fontWeight: 500,
                  color: i === 2 ? GREEN : SOFT_INK,
                }}
              >
                {note}
              </div>
            </div>
          </Rise>
        ))}
      </div>
    </div>
  );
};

const Requirements = ({ duration }: { duration: number }) => {
  const frame = useCurrentFrame();
  const cards: [IconName, string, string][] = [
    ["Request", "Observation", "Enrollment, payment and document procedures at DTC"],
    ["People", "Consultation", "Informal talks with the Registrar's Office"],
    ["Check", "Demonstration", "Feedback from each build shaped the next"],
  ];
  return (
    <div>
      <div style={{ display: "flex", gap: 26 }}>
        {cards.map(([icon, title, text], i) => (
          <Rise
            key={title}
            from={stagger(duration, 4, i)}
            style={{ flex: 1 }}
          >
            <div
              style={{
                ...CARD,
                height: 460,
                padding: "44px 40px",
                display: "flex",
                flexDirection: "column",
                gap: 26,
              }}
            >
              <Badge icon={icon} size={110} />
              <div style={{ fontSize: 46, fontWeight: 700 }}>{title}</div>
              <div style={{ fontSize: 36, fontWeight: 500, lineHeight: 1.32 }}>
                {text}
              </div>
            </div>
          </Rise>
        ))}
      </div>
      <div
        style={{
          marginTop: 30,
          fontSize: 32,
          fontWeight: 500,
          color: SOFT_INK,
          opacity: tween(frame, duration * 0.6, duration * 0.6 + 20),
        }}
      >
        Informal consultations, not formal structured interviews.
      </div>
    </div>
  );
};

const Process = ({ duration }: { duration: number }) => {
  const before = [
    "Paper document requests",
    "Logbook scheduling",
    "Manual receipts and verification",
    "Paper-based enrollment",
  ];
  const after: [string, string][] = [
    ["Enrollment", "Academic-period rules and approval"],
    ["Certificate service", "No appointment required"],
    ["Consultation", "Booked independently, free"],
  ];
  return (
    <div style={{ display: "flex", alignItems: "center", gap: 26 }}>
      <Rise from={30} style={{ flex: 1 }}>
        <div
          style={{
            ...CARD,
            height: 600,
            padding: "36px 40px",
            backgroundColor: "rgba(255,255,255,.88)",
          }}
        >
          <div style={{ fontSize: 34, fontWeight: 700, color: SOFT_INK }}>
            AS-IS · manual and semi-digital
          </div>
          <div
            style={{ marginTop: 28, display: "flex", flexDirection: "column", gap: 22 }}
          >
            {before.map((text, i) => (
              <Rise key={text} from={stagger(duration, 7, i + 1)}>
                <div style={{ fontSize: 40, fontWeight: 500, color: SOFT_INK }}>
                  • {text}
                </div>
              </Rise>
            ))}
          </div>
        </div>
      </Rise>
      <Rise from={stagger(duration, 7, 4)}>
        <Icon name="Go" size={90} color={ACCENT} />
      </Rise>
      <Rise from={stagger(duration, 7, 5)} style={{ flex: 1.1 }}>
        <div
          style={{
            height: 600,
            borderRadius: 28,
            padding: "36px 40px",
            background: "linear-gradient(110deg, #0F4CDB, #2F62D8)",
            color: "#FFFFFF",
            boxShadow: "0 22px 55px rgba(37,84,170,.35)",
          }}
        >
          <div style={{ fontSize: 34, fontWeight: 700 }}>
            TO-BE · three separate workflows
          </div>
          <div
            style={{ marginTop: 28, display: "flex", flexDirection: "column", gap: 26 }}
          >
            {after.map(([title, note], i) => (
              <Rise key={title} from={stagger(duration, 7, i + 5)}>
                <div style={{ fontSize: 46, fontWeight: 700 }}>{title}</div>
                <div style={{ fontSize: 33, fontWeight: 500, opacity: 0.9 }}>
                  {note}
                </div>
              </Rise>
            ))}
          </div>
        </div>
      </Rise>
    </div>
  );
};

const Security = ({ duration }: { duration: number }) => {
  const roles = [
    "Student / alumnus requester",
    "Certificate staff",
    "Schedule manager",
    "Payment verifier",
    "Enrollment personnel",
    "Administrative role",
  ];
  const controls = [
    "Authentication and role-based authorization",
    "Ownership and data-scope checks",
    "Server-side input validation",
    "File type and size checks on proof uploads",
    "Traceable status changes",
  ];
  return (
    <div style={{ display: "flex", gap: 26 }}>
      <Rise from={30} style={{ flex: 0.9 }}>
        <div style={{ ...CARD, height: 640, padding: "34px 36px" }}>
          <div style={{ fontSize: 34, fontWeight: 700, color: ACCENT }}>
            Roles, by responsibility
          </div>
          <div
            style={{ marginTop: 24, display: "flex", flexDirection: "column", gap: 16 }}
          >
            {roles.map((text, i) => (
              <Rise key={text} from={stagger(duration, 11, i + 1)}>
                <div
                  style={{
                    padding: "12px 24px",
                    borderRadius: 18,
                    backgroundColor: "#E4EEFF",
                    fontSize: 33,
                    fontWeight: 500,
                  }}
                >
                  {text}
                </div>
              </Rise>
            ))}
          </div>
        </div>
      </Rise>
      <Rise from={stagger(duration, 11, 6)} style={{ flex: 1.1 }}>
        <div style={{ ...CARD, height: 640, padding: "34px 36px" }}>
          <div style={{ fontSize: 34, fontWeight: 700, color: GREEN }}>
            Planned controls
          </div>
          <div
            style={{ marginTop: 24, display: "flex", flexDirection: "column", gap: 22 }}
          >
            {controls.map((text, i) => (
              <Rise
                key={text}
                from={stagger(duration, 11, i + 6)}
                style={{ display: "flex", gap: 20, alignItems: "center" }}
              >
                <div style={{ flex: "none" }}>
                  <Icon name="Check" size={52} color={GREEN} />
                </div>
                <div style={{ fontSize: 36, fontWeight: 500, lineHeight: 1.2 }}>
                  {text}
                </div>
              </Rise>
            ))}
          </div>
        </div>
      </Rise>
    </div>
  );
};

const Architecture = ({ duration }: { duration: number }) => {
  const boxes = [
    ["Users", "Students and alumni · staff roles"],
    ["Laravel 13 · PHP 8.4", "Authorization · validation · workflows"],
    ["MariaDB 10.4", "Records · protected proof storage"],
  ];
  const stats = [
    ["51", "tables"],
    ["581", "columns"],
  ];
  return (
    <div>
      <div style={{ display: "flex", alignItems: "center", gap: 20 }}>
        {boxes.flatMap(([title, note], i) => [
          i > 0 ? (
            <Rise key={`arrow-${i}`} from={stagger(duration, 5, i)}>
              <Icon name="Go" size={70} color={ACCENT} />
            </Rise>
          ) : null,
          <Rise key={title} from={stagger(duration, 5, i)} style={{ flex: 1 }}>
            <div
              style={{
                ...CARD,
                height: 280,
                padding: "30px 30px",
                display: "flex",
                flexDirection: "column",
                justifyContent: "center",
                gap: 16,
                textAlign: "center",
              }}
            >
              <div style={{ fontSize: 42, fontWeight: 700, color: ACCENT }}>
                {title}
              </div>
              <div style={{ fontSize: 31, fontWeight: 500, lineHeight: 1.3 }}>
                {note}
              </div>
            </div>
          </Rise>,
        ])}
      </div>
      <div style={{ marginTop: 40, display: "flex", gap: 26 }}>
        {stats.map(([value, label], i) => (
          <Rise
            key={label}
            from={stagger(duration, 5, i + 3)}
            style={{ flex: 1 }}
          >
            <div
              style={{
                ...CARD,
                height: 230,
                display: "flex",
                alignItems: "baseline",
                justifyContent: "center",
                gap: 22,
                paddingTop: 30,
              }}
            >
              <span style={{ fontSize: 130, fontWeight: 700, color: ACCENT }}>
                {value}
              </span>
              <span style={{ fontSize: 46, fontWeight: 500 }}>{label}</span>
            </div>
          </Rise>
        ))}
      </div>
      <div style={{ marginTop: 20, fontSize: 28, color: SOFT_INK }}>
        In the migrated test schema.
      </div>
    </div>
  );
};

const Closing = ({ duration }: { duration: number }) => {
  const frame = useCurrentFrame();
  const tests = [
    "Functional",
    "Authorization",
    "Integration",
    "Compatibility",
    "Security",
    "Student evaluation",
  ];
  const chain = ["Problem", "Objective", "Requirement", "Test"];
  return (
    <div>
      <div style={{ display: "flex", gap: 12 }}>
        {tests.map((text, i) => (
          <Rise key={text} from={stagger(duration, 8, i)}>
            <div
              style={{
                ...CARD,
                borderRadius: 24,
                padding: "16px 24px",
                fontSize: 32,
                whiteSpace: "nowrap",
                fontWeight: 700,
              }}
            >
              {text}
            </div>
          </Rise>
        ))}
      </div>
      <div
        style={{
          marginTop: 34,
          display: "flex",
          alignItems: "center",
          gap: 18,
        }}
      >
        {chain.flatMap((text, i) => [
          i > 0 ? (
            <Rise key={`a${i}`} from={stagger(duration, 8, i + 3)}>
              <Icon name="Go" size={56} color={ACCENT} />
            </Rise>
          ) : null,
          <Rise key={text} from={stagger(duration, 8, i + 3)} style={{ flex: 1 }}>
            <div
              style={{
                borderRadius: 24,
                padding: "26px 0",
                textAlign: "center",
                fontSize: 40,
                fontWeight: 700,
                color: "#FFFFFF",
                background: "linear-gradient(110deg, #0F4CDB, #2F62D8)",
              }}
            >
              {text}
            </div>
          </Rise>,
        ])}
      </div>
      <div
        style={{
          marginTop: 38,
          fontSize: 92,
          fontWeight: 700,
          opacity: tween(frame, duration * 0.62, duration * 0.62 + 24),
        }}
      >
        One system. <span style={{ color: ACCENT }}>Four services.</span>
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
