// A few seconds of a real recording on the 3D screen, with a short caption.
import { Video } from "@remotion/media";
import {
  AbsoluteFill,
  Sequence,
  interpolate,
  staticFile,
  useCurrentFrame,
} from "remotion";
import { InteractionSounds, SoundEvent } from "../Interaction";
import { Flow, Scene, camera } from "../flow/recording";
import { FPS, clamp, font } from "../flow/shared";
import { theme } from "../../config/theme";
import { Backdrop, NIGHT } from "./Backdrop";
import { Cue } from "./Cue";
import { Kinetic } from "./Kinetic";
import { HEADER, Stage3D } from "./Stage3D";
import { BEAT } from "./beat";

export const SHOT = BEAT * 5;
const ZOOM = 1.3;
// The recordings play a little faster than they happened.
const SPEED = 1.25;

// Which moment of a recorded step a shot shows.
export type Moment =
  // Typing in a form.
  | "typing"
  // The step's result.
  | "result"
  // A numbered click, counting from 0.
  | number;

// Where in the clip the shot starts, in seconds, and how fast it plays. The
// shot never runs past either end of the recording.
export const windowFor = (scene: Scene, moment: Moment) => {
  const last = scene.end - 0.5;
  const speed = Math.min(
    SPEED,
    Math.max(0.1, ((last - scene.trim) * FPS) / SHOT),
  );
  const span = (SHOT / FPS) * speed;
  const clicks = scene.events.filter((event) => event.type === "click");
  const typed = scene.events.find((event) => event.type === "key");
  const done = scene.events.filter((event) => event.type === "wide").at(-1);
  let from: number;
  if (typeof moment === "number") {
    const click = clicks[Math.min(moment, clicks.length - 1)];
    from = (click?.time ?? scene.trim) - 1.1;
  } else if (moment === "typing" && typed) {
    from = typed.time - 0.5;
  } else {
    from = (done?.time ?? last - 2) - 1.3;
  }
  return {
    from: Math.max(scene.trim, Math.min(from, last - span)),
    speed,
  };
};

export const Shot = ({
  flow,
  scene,
  moment,
  caption,
  mirror,
}: {
  flow: Flow;
  scene: Scene;
  moment: Moment;
  caption: string;
  // Turns the screen the other way, so shots in a row differ.
  mirror: boolean;
}) => {
  const frame = useCurrentFrame();
  const { from, speed } = windowFor(scene, moment);
  const time = from + (frame / FPS) * speed;
  const { x, y, zoom } = camera(time, scene.events, flow, ZOOM);
  // Only the clicks and typing. The cuts have their own sounds.
  const sounds: SoundEvent[] = scene.events.flatMap((event) => {
    const at = (event.time - from) / speed;
    return (event.type === "click" || event.type === "key") &&
      at >= 0 &&
      at < SHOT / FPS - 0.2
      ? [{ type: event.type, time: at, space: event.space }]
      : [];
  });
  const leave = interpolate(frame, [SHOT - 8, SHOT], [1, 0], clamp);
  return (
    <AbsoluteFill style={{ backgroundColor: NIGHT, fontFamily: font }}>
      <Backdrop glow={0.5} />
      <Stage3D
        pose={{ x, y, near: (zoom - 1) / (ZOOM - 1) }}
        enter={[0, 16]}
        leave={[SHOT - 9, SHOT]}
        mirror={mirror}
      >
        <AbsoluteFill
          style={{
            transformOrigin: `${x * 100}% ${y * 100}%`,
            scale: `${zoom}`,
          }}
        >
          <Video
            src={staticFile(`${flow.folder}/${scene.file}`)}
            trimBefore={Math.round(from * FPS)}
            playbackRate={speed}
            muted
            style={{ width: "100%", height: "100%" }}
          />
        </AbsoluteFill>
      </Stage3D>
      <div
        style={{
          position: "absolute",
          left: 0,
          right: 0,
          top: HEADER / 2,
          translate: "0px -50%",
          textAlign: "center",
          fontSize: 66,
          fontWeight: 500,
          opacity: leave,
        }}
      >
        <Kinetic
          frame={frame}
          text={caption}
          start={2}
          speed={2.4}
          caret={false}
          sound={false}
        />
      </div>
      <div
        style={{
          position: "absolute",
          right: 44,
          bottom: 36,
          padding: "10px 30px",
          borderRadius: 40,
          backgroundColor: "rgba(7,10,24,.88)",
          boxShadow: "inset 0 0 0 2px rgba(255,255,255,.28)",
          color: "#fff",
          fontSize: 30,
          fontWeight: 700,
          opacity: interpolate(frame, [10, 20], [0, 1], clamp) * leave,
        }}
      >
        <span style={{ color: theme.gold }}>● </span>
        {scene.role}
      </div>
      <Cue at={0} sound="promo-whoosh" volume={0.5} />
      <Sequence layout="none">
        <InteractionSounds events={sounds} trim={0} fps={FPS} />
      </Sequence>
    </AbsoluteFill>
  );
};
