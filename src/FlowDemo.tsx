import { Audio } from "@remotion/media";
import {
  AbsoluteFill,
  CalculateMetadataFunction,
  Easing,
  Freeze,
  OffthreadVideo,
  Sequence,
  Series,
  interpolate,
  staticFile,
  useCurrentFrame,
  useVideoConfig,
} from "remotion";
import {
  InteractionSounds,
  TypingKeyboard,
} from "./components/Interaction";
import { ENDING, Ending } from "./components/flow/Ending";
import { OPENING, Opening } from "./components/flow/Opening";
import { DEMOTE, HEADER, StepTitle } from "./components/flow/StepTitle";
import { clamp, ease, font } from "./components/flow/shared";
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
import {
  loadVoice,
  speak,
  VoiceClips,
  Voiceover,
} from "./components/promo2/Voice";

const ZOOM = 1.4;
// How long each step's title takes before its recording starts.
const CARD = 76;

export type FlowDemoProps = {
  flow: Flow | null;
  voice: VoiceClips;
  // The npm script that records this video.
  command: string;
  // The lines under the name at the start and at the end.
  subtitle: string;
  signoff: string;
};

export const flowMetadata =
  (folder: string): CalculateMetadataFunction<FlowDemoProps> =>
  async ({ props }) => {
    const [flow, voice] = await Promise.all([
      loadFlow(folder),
      loadVoice("assets/demos-voiceover"),
    ]);
    return {
      props: { ...props, flow, voice },
      durationInFrames: flow
        ? flow.scenes.reduce(
            (sum, scene) => sum + CARD + clipFrames(scene),
            OPENING + ENDING,
          )
        : 90,
    };
  };

// The recording sits under the header, so labels never cover the app.
const STAGE_HEIGHT = 1080 - HEADER;
const STAGE_WIDTH = (STAGE_HEIGHT * 16) / 9;

// One step: its title, which becomes the header, then the real recording.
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
  const time = scene.trim + Math.max(0, playing) / fps;
  const { x, y, zoom } = camera(time, scene.events, flow, ZOOM);
  const { sounds, done } = soundsFor(scene.events);
  const complete = playing >= 0 && done !== null && time >= done;
  const landed = complete
    ? interpolate(time - done, [0, 0.35], [0, 1], {
        ...clamp,
        easing: Easing.bezier(0.25, 0.8, 0.25, 1),
      })
    : 1;
  // The screen grows in while the title is still on its way to the header.
  const grow = interpolate(frame, [DEMOTE + 12, CARD - 1], [0, 1], {
    ...clamp,
    easing: ease,
  });
  const chips = interpolate(frame, [DEMOTE + 18, DEMOTE + 28], [0, 1], clamp);
  const progress = interpolate(
    playing,
    [0, clipFrames(scene) - 1],
    [0, 1],
    clamp,
  );
  const video = (
    <OffthreadVideo
      src={staticFile(`${flow.folder}/${scene.file}`)}
      trimBefore={Math.round(scene.trim * fps)}
      muted
      style={{ width: "100%", height: "100%" }}
    />
  );
  return (
    <AbsoluteFill style={{ backgroundColor: theme.paper, fontFamily: font }}>
      <Audio src={staticFile("assets/audio/chapter.wav")} volume={0.8} />
      <div
        style={{
          position: "absolute",
          left: (1920 - STAGE_WIDTH) / 2,
          top: HEADER,
          width: STAGE_WIDTH,
          height: STAGE_HEIGHT,
          overflow: "hidden",
          borderRadius: "16px 16px 0 0",
          backgroundColor: "#fff",
          boxShadow: "0 8px 40px rgba(15,23,42,.14)",
          opacity: grow,
          translate: `0px ${(1 - grow) * 30}px`,
        }}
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
            <Sequence from={CARD} layout="none">
              {video}
            </Sequence>
          </Freeze>
        </AbsoluteFill>
      </div>
      <StepTitle
        frame={frame}
        step={step}
        total={flow.scenes.length}
        role={scene.role}
        label={labelOf(scene)}
        title={scene.title}
      />
      <div
        style={{
          position: "absolute",
          right: 56,
          top: HEADER / 2,
          translate: "0px -50%",
          display: "flex",
          alignItems: "center",
          gap: 28,
          fontSize: 34,
          fontWeight: 600,
          opacity: chips,
        }}
      >
        <span style={{ color: "#526174" }}>
          Step {step} of {flow.scenes.length}
        </span>
        <span
          style={{
            padding: "8px 28px",
            borderRadius: 40,
            backgroundColor: theme.ink,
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
          backgroundColor: theme.blue,
        }}
      />
      {playing >= 0 && <TypingKeyboard time={time} events={scene.events} />}
      <Sequence from={CARD} layout="none">
        <InteractionSounds events={sounds} trim={scene.trim} fps={fps} />
      </Sequence>
    </AbsoluteFill>
  );
};

export const FlowDemo = ({
  flow,
  command,
  subtitle,
  signoff,
  voice,
}: FlowDemoProps) => {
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
        No recording yet. Run: {command}
      </AbsoluteFill>
    );
  }
  const shots = flow.scenes.map((scene) => ({
    id: scene.id,
    label: labelOf(scene),
    src: staticFile(`${flow.folder}/${scene.file}`),
    // A moment before the end, where each step shows its result.
    at: Math.max(scene.trim, scene.end - 1),
  }));
  let at = OPENING;
  const slots = flow.scenes.map((scene) => {
    const from = at + CARD;
    const frames = clipFrames(scene);
    at += CARD + frames;
    return {
      keys: [`${flow.folder.split("/").at(-1)}.${scene.id}`],
      from,
      frames,
    };
  });
  const lines = speak(slots, voice);
  for (const line of lines)
    if (line.tooLong)
      console.warn(`Voiceover ${line.key} is too long for its scene.`);
  return (
    <>
      <Voiceover lines={lines} folder="assets/demos-voiceover" />
      <Series>
        <Series.Sequence durationInFrames={OPENING}>
          <Opening subtitle={subtitle} />
        </Series.Sequence>
        {flow.scenes.map((scene, i) => (
          <Series.Sequence
            key={scene.id}
            durationInFrames={CARD + clipFrames(scene)}
          >
            <Step scene={scene} flow={flow} step={i + 1} />
          </Series.Sequence>
        ))}
        <Series.Sequence durationInFrames={ENDING}>
          <Ending shots={shots} signoff={signoff} />
        </Series.Sequence>
      </Series>
    </>
  );
};
