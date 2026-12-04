// An illustrated walkthrough of the enrollment steps posted at the school:
// six for new students, nine for old students. No recordings or real data.
// The words are in STEPS below; the narration is src/config/demos-voiceover.json
// (lines "steps.*").
import { Audio } from "@remotion/media";
import {
  AbsoluteFill,
  CalculateMetadataFunction,
  Easing,
  Img,
  Sequence,
  interpolate,
  staticFile,
  useCurrentFrame,
} from "remotion";
import { clamp, font } from "./components/flow/shared";
import { Icon, IconName, LOGO, Sfx, Sky } from "./components/promo2/ui";
import {
  VoiceClips,
  Voiceover,
  duck,
  loadVoice,
  speak,
} from "./components/promo2/Voice";

// The DTC EMS colors, on the same bright sky as PromoDemoV2.
const BLUE = "#0F4CDB";
const GOLD = "#FFC72C";
const INK = "#0B1020";
const TEXT = INK;
const SOFT = "#46546F";
const FAINT = "rgba(70,84,111,.62)";
const MUSIC = 0.4;
const FOLDER = "assets/demos-voiceover";

type Step = { title: string; sub?: string; window?: string; icon: IconName };

// Exactly as posted. Windows are where the step happens.
const NEW: Step[] = [
  { title: "Verification of results", sub: "Evaluation of requirements", icon: "Check" },
  { title: "Payment", window: "Window 1", icon: "Pay" },
  { title: "Clinic · Medical screening", icon: "People" },
  { title: "Copying of study loads", icon: "Request" },
  { title: "Submission & encoding of study loads", window: "Window 2", icon: "Enroll" },
  { title: "Releasing of official study loads", window: "Window 3", icon: "Check" },
];
const OLD: Step[] = [
  { title: "Submission of clearance", window: "Window 2", icon: "Request" },
  { title: "Releasing of grades", icon: "Check" },
  { title: "Payment", window: "Window 1", icon: "Pay" },
  { title: "Clinic · Medical screening", icon: "People" },
  { title: "Evaluation of grades", icon: "Check" },
  { title: "Academic advising", icon: "People" },
  { title: "Copying of study loads", icon: "Request" },
  { title: "Submission & encoding of study loads", window: "Window 2", icon: "Enroll" },
  { title: "Releasing of official study loads", window: "Window 3", icon: "Check" },
];

const TITLE = 150;
const NEW_PER = 150;
const OLD_PER = 135;
const CLOSE = 210;
const NEW_AT = TITLE;
const OLD_AT = NEW_AT + NEW.length * NEW_PER;
const CLOSE_AT = OLD_AT + OLD.length * OLD_PER;
export const STEPS_TOTAL = CLOSE_AT + CLOSE;

const ease = Easing.bezier(0.2, 0.8, 0.2, 1);
const prog = (f: number, from: number, to: number) =>
  interpolate(f, [from, to], [0, 1], { ...clamp, easing: ease });

const Backdrop = () => {
  const f = useCurrentFrame();
  return (
    <AbsoluteFill>
      <Sky kind="mist" />
      <div
        style={{
          position: "absolute",
          width: 900,
          height: 900,
          left: 1050 + Math.sin(f / 130) * 80,
          top: -380 + Math.cos(f / 110) * 50,
          borderRadius: "50%",
          background: "radial-gradient(circle, rgba(15,76,219,.16), transparent 65%)",
        }}
      />
      <div
        style={{
          position: "absolute",
          width: 700,
          height: 700,
          left: -240 + Math.cos(f / 150) * 60,
          top: 640,
          borderRadius: "50%",
          background: "radial-gradient(circle, rgba(255,199,44,.22), transparent 65%)",
        }}
      />
    </AbsoluteFill>
  );
};

const glass: React.CSSProperties = {
  background: "rgba(255,255,255,.88)",
  border: "1px solid rgba(15,76,219,.14)",
  borderRadius: 28,
  boxShadow: "0 24px 64px rgba(15,76,219,.16), 0 2px 8px rgba(15,76,219,.08)",
};

const Heading = ({ label, title }: { label: string; title: string }) => {
  const f = useCurrentFrame();
  const t = prog(f, 0, 24);
  return (
    <div style={{ position: "absolute", left: 120, top: 70, opacity: t, translate: `0 ${(1 - t) * 20}px` }}>
      <div style={{ fontSize: 30, fontWeight: 700, color: BLUE, letterSpacing: 2, textTransform: "uppercase" }}>
        {label}
      </div>
      <div style={{ fontSize: 88, fontWeight: 700, letterSpacing: -1, marginTop: 6 }}>{title}</div>
    </div>
  );
};

const ROW = 64;
const ROW_GAP = 10;

// One step of a track: the big card on the right, in its own local time.
const StepCard = ({ step, n, of }: { step: Step; n: number; of: number }) => {
  const f = useCurrentFrame();
  const t = prog(f, 0, 22);
  const chip = prog(f, 16, 34);
  return (
    <div
      style={{
        ...glass,
        borderTop: `8px solid ${GOLD}`,
        position: "absolute",
        left: 980,
        top: 300,
        width: 820,
        height: 620,
        padding: 56,
        opacity: t,
        translate: `${(1 - t) * 60}px 0`,
        filter: `blur(${(1 - t) * 10}px)`,
      }}
    >
      <div style={{ display: "flex", alignItems: "center", gap: 28 }}>
        <div
          style={{
            width: 120,
            height: 120,
            borderRadius: "50%",
            border: `3px solid ${GOLD}`,
            background: "rgba(15,76,219,.07)",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            boxShadow: `0 0 ${24 + Math.sin(f / 9) * 8}px rgba(255,199,44,.55)`,
            transform: `scale(${0.7 + t * 0.3})`,
          }}
        >
          <Icon name={step.icon} size={64} color={BLUE} />
        </div>
        <div style={{ fontSize: 34, fontWeight: 700, color: BLUE, letterSpacing: 2 }}>
          STEP {n} OF {of}
        </div>
      </div>
      <div style={{ fontSize: 62, fontWeight: 700, lineHeight: 1.12, marginTop: 56, letterSpacing: -0.5 }}>
        {step.title}
      </div>
      {step.sub && (
        <div style={{ fontSize: 44, color: SOFT, marginTop: 24, opacity: chip }}>+ {step.sub}</div>
      )}
      {step.window && (
        <div
          style={{
            display: "inline-block",
            marginTop: 40,
            padding: "14px 34px",
            borderRadius: 999,
            fontSize: 38,
            fontWeight: 700,
            color: INK,
            background: GOLD,
            opacity: chip,
            transform: `scale(${0.85 + chip * 0.15})`,
            boxShadow: "0 10px 30px rgba(255,199,44,.55)",
          }}
        >
          @ {step.window}
        </div>
      )}
    </div>
  );
};

const Track = ({ label, title, steps, per }: { label: string; title: string; steps: Step[]; per: number }) => {
  const f = useCurrentFrame();
  const active = Math.min(steps.length - 1, Math.floor(f / per));
  const local = f - active * per;
  // The marker slides from the last row to this one as the step changes.
  const pos = active > 0 ? active - 1 + prog(local, 0, 18) : 0;
  const top = 300;
  return (
    <AbsoluteFill style={{ fontFamily: font, color: TEXT }}>
      <Backdrop />
      <Heading label={label} title={title} />
      <div
        style={{
          position: "absolute",
          left: 120,
          top: top + pos * (ROW + ROW_GAP),
          width: 800,
          height: ROW,
          borderRadius: 18,
          border: `2px solid ${BLUE}`,
          background: "rgba(15,76,219,.09)",
          boxShadow: "0 8px 28px rgba(15,76,219,.22)",
        }}
      />
      {steps.map((step, i) => {
        const enter = prog(f, 8 + i * 4, 30 + i * 4);
        const done = i < active;
        const now = i === active;
        return (
          <div
            key={step.title + i}
            style={{
              position: "absolute",
              left: 120,
              top: top + i * (ROW + ROW_GAP),
              width: 800,
              height: ROW,
              display: "flex",
              alignItems: "center",
              gap: 20,
              padding: "0 36px 0 22px",
              fontSize: 31,
              fontWeight: now ? 700 : 500,
              color: now ? TEXT : done ? SOFT : FAINT,
              opacity: enter,
              translate: `${(1 - enter) * -40}px 0`,
              whiteSpace: "nowrap",
              overflow: "hidden",
            }}
          >
            <div
              style={{
                flex: "none",
                width: 40,
                height: 40,
                borderRadius: "50%",
                background: done ? BLUE : "transparent",
                border: `2px solid ${done ? BLUE : now ? BLUE : "rgba(70,84,111,.4)"}`,
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                fontSize: 22,
                fontWeight: 700,
                color: done ? "#FFFFFF" : now ? BLUE : SOFT,
              }}
            >
              {done ? <Icon name="Check" size={26} color="#FFFFFF" /> : i + 1}
            </div>
            <span style={{ flex: 1, overflow: "hidden", textOverflow: "ellipsis" }}>
              {step.title}
            </span>
            {step.window && (
              <span style={{ flex: "none", fontSize: 24, color: now ? BLUE : SOFT, fontWeight: 700 }}>
                {step.window.replace("Window ", "W")}
              </span>
            )}
          </div>
        );
      })}
      {steps.map((step, i) => (
        <Sequence key={i} from={i * per} durationInFrames={per} layout="none">
          <StepCard step={step} n={i + 1} of={steps.length} />
          <Sfx at={0} sound="promo2-pop" volume={0.3} />
        </Sequence>
      ))}
    </AbsoluteFill>
  );
};

const Title = () => {
  const f = useCurrentFrame();
  const t = prog(f, 0, 30);
  const a = prog(f, 40, 70);
  const b = prog(f, 58, 88);
  const out = prog(f, TITLE - 20, TITLE);
  const chip = (text: string, p: number) => (
    <div
      style={{
        ...glass,
        padding: "22px 44px",
        fontSize: 40,
        fontWeight: 700,
        borderRadius: 999,
        opacity: p,
        translate: `0 ${(1 - p) * 24}px`,
      }}
    >
      {text}
    </div>
  );
  return (
    <AbsoluteFill style={{ fontFamily: font, color: TEXT, opacity: 1 - out }}>
      <Backdrop />
      <AbsoluteFill style={{ alignItems: "center", justifyContent: "center", textAlign: "center" }}>
        <div style={{ opacity: t, transform: `scale(${0.8 + t * 0.2})` }}>
          <Img src={staticFile(LOGO)} style={{ height: 150, filter: "drop-shadow(0 8px 24px rgba(15,76,219,.3))" }} />
        </div>
        <div style={{ fontSize: 30, fontWeight: 700, color: BLUE, letterSpacing: 3, marginTop: 36, opacity: t }}>
          DANAO TECHNOLOGICAL COLLEGE
        </div>
        <div style={{ fontSize: 118, fontWeight: 700, letterSpacing: -2, marginTop: 14, opacity: t }}>
          How enrollment works
        </div>
        <div style={{ display: "flex", gap: 36, marginTop: 64 }}>
          {chip("New students · 6 steps", a)}
          {chip("Old students · 9 steps", b)}
        </div>
      </AbsoluteFill>
    </AbsoluteFill>
  );
};

const Closing = () => {
  const f = useCurrentFrame();
  const col = (title: string, steps: Step[], from: number) => {
    const t = prog(f, from, from + 30);
    return (
      <div style={{ ...glass, flex: 1, padding: 44, opacity: t, translate: `0 ${(1 - t) * 30}px` }}>
        <div style={{ fontSize: 44, fontWeight: 700, color: BLUE }}>{title}</div>
        <div style={{ fontSize: 28, color: SOFT, marginTop: 8 }}>{steps.length} steps</div>
        <div style={{ display: "flex", gap: 10, marginTop: 36, flexWrap: "wrap" }}>
          {steps.map((_, i) => {
            const p = prog(f, from + 20 + i * 4, from + 40 + i * 4);
            return (
              <div
                key={i}
                style={{
                  width: 62,
                  height: 62,
                  borderRadius: "50%",
                  background: GOLD,
                  color: INK,
                  fontWeight: 700,
                  fontSize: 28,
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  opacity: p,
                  transform: `scale(${0.6 + p * 0.4})`,
                }}
              >
                {i + 1}
              </div>
            );
          })}
        </div>
        <div style={{ fontSize: 30, color: SOFT, marginTop: 34, lineHeight: 1.4 }}>
          {steps
            .filter((s) => s.window)
            .map((s) => s.window)
            .filter((w, i, all) => all.indexOf(w) === i)
            .join(" · ")}
        </div>
      </div>
    );
  };
  const end = prog(f, 120, 160);
  return (
    <AbsoluteFill style={{ fontFamily: font, color: TEXT }}>
      <Backdrop />
      <Heading label="The posted path" title="Two paths, one goal" />
      <div style={{ position: "absolute", left: 120, right: 120, top: 320, display: "flex", gap: 40 }}>
        {col("New students", NEW, 14)}
        {col("Old students", OLD, 34)}
      </div>
      <div style={{ position: "absolute", left: 120, right: 120, bottom: 110, fontSize: 36, color: SOFT, opacity: end }}>
        Steps as posted at the school · Illustrated, no real student data
      </div>
    </AbsoluteFill>
  );
};

const slots = () => [
  { keys: ["steps.title"], from: 20, frames: TITLE - 30 },
  ...NEW.map((_, i) => ({ keys: [`steps.new.${i}`], from: NEW_AT + i * NEW_PER + 16, frames: NEW_PER - 24 })),
  ...OLD.map((_, i) => ({ keys: [`steps.old.${i}`], from: OLD_AT + i * OLD_PER + 14, frames: OLD_PER - 20 })),
  { keys: ["steps.close"], from: CLOSE_AT + 20, frames: CLOSE - 40 },
];

export const stepsMetadata: CalculateMetadataFunction<{ voice: VoiceClips }> = async () => ({
  props: { voice: await loadVoice(FOLDER) },
  durationInFrames: STEPS_TOTAL,
});

export const EnrollmentStepsDemo = ({ voice }: { voice: VoiceClips }) => {
  const lines = speak(slots(), voice);
  lines.filter((l) => l.tooLong).forEach((l) => console.warn(`Voiceover ${l.key} is too long for its scene.`));
  return (
    <AbsoluteFill style={{ backgroundColor: "#EAF1FF" }}>
      <Audio
        src={staticFile("assets/audio/promo2-music.wav")}
        loop
        volume={(frame) =>
          interpolate(frame, [0, 30, STEPS_TOTAL - 60, STEPS_TOTAL - 1], [0, 1, 1, 0], clamp) *
          MUSIC *
          duck(frame, lines)
        }
      />
      <Voiceover lines={lines} folder={FOLDER} />
      <Sequence durationInFrames={TITLE}>
        <Title />
      </Sequence>
      <Sequence from={NEW_AT} durationInFrames={NEW.length * NEW_PER}>
        <Track label="Enrollment · 6 steps" title="For new students" steps={NEW} per={NEW_PER} />
      </Sequence>
      <Sequence from={OLD_AT} durationInFrames={OLD.length * OLD_PER}>
        <Track label="Enrollment · 9 steps" title="For old students" steps={OLD} per={OLD_PER} />
      </Sequence>
      <Sequence from={CLOSE_AT} durationInFrames={CLOSE}>
        <Closing />
      </Sequence>
    </AbsoluteFill>
  );
};
