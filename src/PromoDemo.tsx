import { Audio, Video } from "@remotion/media";
import {
  AbsoluteFill,
  CalculateMetadataFunction,
  Easing,
  Freeze,
  Sequence,
  Series,
  interpolate,
  staticFile,
  useCurrentFrame,
  useVideoConfig,
} from "remotion";
import {
  InteractionSounds,
  SoundEvent,
  TypingKeyboard,
} from "./components/Interaction";
import { Backdrop, NIGHT } from "./components/promo/Backdrop";
import { ENDING, Ending } from "./components/promo/Ending";
import { OPENING, Opening } from "./components/promo/Opening";
import { RESULT, Result } from "./components/promo/Result";
import { Stage3D } from "./components/promo/Stage3D";
import { DEMOTE, HEADER, StepTitle } from "./components/promo/StepTitle";
import { FPS, clamp, ease, font } from "./components/flow/shared";
import {
  Flow,
  Scene,
  camera,
  clipFrames,
  labelOf,
  loadFlow,
  soundsFor,
} from "./components/flow/recording";
import { theme } from "./config/theme";

const ZOOM = 1.3;
// How long each step's title takes before its recording starts.
const CARD = 76;

export type PromoDemoProps = {
  flow: Flow | null;
  // The question typed at the start, the pill under the name, and the line
  // near the end. They are filled in to match the recording that is used.
  hook: string;
  subtitle: string;
  signoff: string;
};

// Uses the first of these that has been recorded, with words to match.
const SOURCES = [
  {
    folder: "assets/recordings/appointment-flow",
    hook: "Still waiting in line to see the Registrar?",
    subtitle: "Registrar consultations, from booking to completion",
    signoff: "Every consultation, booked and tracked.",
  },
  {
    folder: "assets/recordings/document-flow",
    hook: "Still lining up for school documents?",
    subtitle: "Document requests, from submission to release",
    signoff: "Every request, tracked to release.",
  },
  {
    folder: "assets/recordings/flow",
    hook: "Still lining up to enroll?",
    subtitle: "From application to Certificate of Registration",
    signoff: "From application to enrolled student.",
  },
];

export const promoMetadata: CalculateMetadataFunction<PromoDemoProps> = async ({
  props,
}) => {
  for (const { folder, ...words } of SOURCES) {
    const flow = await loadFlow(folder);
    if (!flow) continue;
    return {
      props: { ...props, ...words, flow },
      durationInFrames: flow.scenes.reduce(
        (sum, scene) => sum + CARD + clipFrames(scene) + RESULT,
        OPENING + ENDING,
      ),
    };
  }
  return { props: { ...props, flow: null }, durationInFrames: 90 };
};

// The line under the check after each step.
const RESULTS: Record<string, string> = {
  request: "Request submitted",
  assessment: "Preparation started",
  payment: "Payment recorded",
  release: "Document released",
  released: "Status tracked to release",
  admission: "Application sent",
  "application-review": "Application approved",
  activation: "Account activated",
  enrollment: "Enrollment submitted",
  sections: "Sections assigned",
  approval: "Enrollment approved",
  certificate: "Certificate of Registration ready",
  booking: "Consultation requested",
  confirmation: "Request confirmed",
  confirmed: "The alumni sees it confirmed",
  visit: "Visit recorded",
  completed: "Consultation completed",
};

// One step: its title, then the real recording, then the result.
const Step = ({
  scene,
  flow,
  step,
}: {
  scene: Scene;
  flow: Flow;
  step: number;
}) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const playing = frame - CARD;
  const end = CARD + clipFrames(scene);
  // Holds on the last frame of the recording while the result shows.
  const time =
    scene.trim + Math.max(0, Math.min(playing, clipFrames(scene) - 1)) / fps;
  const { x, y, zoom } = camera(time, scene.events, flow, ZOOM);
  const { sounds, done } = soundsFor(scene.events);
  const complete = playing >= 0 && done !== null && time >= done;
  const landed = complete
    ? interpolate(time - done, [0, 0.35], [0, 1], {
        ...clamp,
        easing: Easing.bezier(0.25, 0.8, 0.25, 1),
      })
    : 1;
  // The header leaves with the screen.
  const headerFade = interpolate(frame, [end - 10, end], [1, 0], clamp);
  const chips = interpolate(frame, [DEMOTE + 18, DEMOTE + 28], [0, 1], clamp);
  const progress = interpolate(
    playing,
    [0, clipFrames(scene) - 1],
    [0, 1],
    clamp,
  );
  const video = (
    <Video
      src={staticFile(`${flow.folder}/${scene.file}`)}
      trimBefore={Math.round(scene.trim * fps)}
      muted
      style={{ width: "100%", height: "100%" }}
    />
  );
  return (
    <AbsoluteFill style={{ backgroundColor: NIGHT, fontFamily: font }}>
      <Audio src={staticFile("assets/audio/chapter.wav")} volume={0.8} />
      <Backdrop
        glow={
          // Dimmer behind the recording, so the app stands out.
          interpolate(
            frame,
            [DEMOTE, CARD, end - 10, end + 8],
            [1, 0.45, 0.45, 1],
            clamp,
          )
        }
      />
      <Stage3D
        pose={{ x, y, near: (zoom - 1) / (ZOOM - 1) }}
        // Arrives while the title is still on its way to the header.
        enter={[DEMOTE + 10, CARD + 14]}
        leave={[end - 14, end]}
      >
        {/* An origin inside the frame never exposes an empty edge. */}
        <AbsoluteFill
          style={{
            transformOrigin: `${x * 100}% ${y * 100}%`,
            scale: `${zoom}`,
          }}
        >
          {/* Held on its first frame until the title has landed. One tree for
              both, so the video is not reloaded when it starts. */}
          <Freeze frame={CARD} active={playing < 0}>
            <Sequence
              from={CARD}
              durationInFrames={clipFrames(scene)}
              layout="none"
            >
              {video}
            </Sequence>
          </Freeze>
        </AbsoluteFill>
      </Stage3D>
      <StepTitle
        frame={frame}
        step={step}
        label={labelOf(scene)}
        title={scene.title}
        fade={headerFade}
      />
      <div
        style={{
          position: "absolute",
          right: 56,
          top: HEADER / 2,
          translate: "0px -50%",
          display: "flex",
          alignItems: "center",
          fontSize: 32,
          fontWeight: 600,
          opacity: chips * headerFade,
        }}
      >
        <span
          style={{
            padding: "8px 28px",
            borderRadius: 40,
            backgroundColor: "rgba(255,255,255,.1)",
            boxShadow: "inset 0 0 0 2px rgba(255,255,255,.24)",
            color: "#fff",
          }}
        >
          <span
            style={{
              display: "inline-block",
              color: complete ? "#4ade80" : theme.gold,
              scale: String(1 + (1 - landed) * 0.7),
            }}
          >
            {complete ? "✓" : "●"}
          </span>{" "}
          {scene.role}
        </span>
      </div>
      {/* How far through this step the video is. */}
      <div
        style={{
          position: "absolute",
          left: 0,
          bottom: 0,
          height: 6,
          width: `${progress * 100}%`,
          backgroundColor: theme.gold,
          opacity: headerFade,
        }}
      />
      {frame >= end && (
        <Result
          frame={frame - end}
          text={RESULTS[scene.id] ?? labelOf(scene)}
        />
      )}
      {playing >= 0 && frame < end && (
        <TypingKeyboard time={time} events={scene.events} />
      )}
      <Sequence from={CARD} layout="none">
        <InteractionSounds events={sounds} trim={scene.trim} fps={fps} />
      </Sequence>
    </AbsoluteFill>
  );
};

export const PromoDemo = ({
  flow,
  hook,
  subtitle,
  signoff,
}: PromoDemoProps) => {
  if (!flow) {
    return (
      <AbsoluteFill
        style={{
          backgroundColor: theme.paper,
          alignItems: "center",
          justifyContent: "center",
          fontFamily: theme.font,
          fontSize: 44,
        }}
      >
        No recording yet. Run: npm run record
      </AbsoluteFill>
    );
  }
  const steps = flow.scenes.map((scene) => ({
    id: scene.id,
    label: labelOf(scene),
    role: scene.role,
  }));
  return (
    <Series>
      <Series.Sequence durationInFrames={OPENING}>
        <Opening hook={hook} subtitle={subtitle} />
      </Series.Sequence>
      {flow.scenes.map((scene, i) => (
        <Series.Sequence
          key={scene.id}
          durationInFrames={CARD + clipFrames(scene) + RESULT}
        >
          <Step scene={scene} flow={flow} step={i + 1} />
        </Series.Sequence>
      ))}
      <Series.Sequence durationInFrames={ENDING}>
        <Ending steps={steps} signoff={signoff} />
      </Series.Sequence>
    </Series>
  );
};
