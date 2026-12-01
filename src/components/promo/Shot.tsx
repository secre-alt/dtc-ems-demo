// A few seconds of a real recording on the 3D screen, with a short caption. On
// the key click it stops: the camera pushes in, the page blurs, the button
// lifts and glows, and a large hand presses it.
import {
  AbsoluteFill,
  Easing,
  Sequence,
  interpolate,
  useCurrentFrame,
} from "remotion";
import { theme } from "../../config/theme";
import { InteractionSounds, SoundEvent } from "../Interaction";
import { Event, Flow, Scene, camera } from "../flow/recording";
import { FPS, clamp, ease, font } from "../flow/shared";
import { Backdrop, NIGHT } from "./Backdrop";
import { Cue } from "./Cue";
import { Footage, timeAt } from "./Footage";
import { Hand } from "./Hand";
import { Lifted, Outline } from "./Highlight";
import { Kinetic } from "./Kinetic";
import { HEADER, SCREEN_HEIGHT, SCREEN_WIDTH, Stage3D } from "./Stage3D";
import { Moment, PRESS, RESUME, STOP, jumpOf, plan } from "./focus";

const ZOOM = 1.3;
// A shot of typing has no close-up, so it stays nearer the fields.
const TYPING_ZOOM = 1.7;

const between = (a: number, b: number, t: number) => a + (b - a) * t;
const within = (value: number, low: number, high: number) =>
  Math.max(low, Math.min(high, value));

// How close the close-up comes, and where it looks.
const closeUp = (event: Event, flow: Flow) => {
  const width = event.box?.width;
  const zoom = width
    ? Math.min(
        within((0.36 * flow.width) / width, 1.75, 2.6),
        Math.max(1.25, (0.82 * flow.width) / width),
      )
    : 2.2;
  const x = event.box ? event.box.x + event.box.width / 2 : (event.x ?? 0);
  const y = event.box ? event.box.y + event.box.height / 2 : (event.y ?? 0);
  return { zoom, x: x / flow.width, y: y / flow.height };
};

// How strongly a click is outlined while the clip plays. A field stays
// outlined while it is typed in.
const outlineAt = (click: Event, events: Event[], time: number) => {
  const nextClick = events.find(
    (event) => event.type === "click" && event.time > click.time,
  );
  const typed = events
    .filter(
      (event) =>
        event.type === "key" &&
        event.time > click.time &&
        event.time < (nextClick?.time ?? Infinity),
    )
    .at(-1);
  const until = typed ? typed.time + 0.3 : click.time + 0.35;
  return interpolate(
    time,
    [click.time - 0.5, click.time - 0.3, until, until + 0.15],
    [0, 1, 1, 0],
    clamp,
  );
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
  const { parts, focus } = plan(scene, moment);
  const duration = parts.reduce((sum, part) => sum + part.frames, 0);
  const time = timeAt(parts, frame);
  const jump = jumpOf(parts);
  const maxZoom = focus ? ZOOM : TYPING_ZOOM;
  const base = camera(time, scene.events, flow, maxZoom);
  const clicked = focus?.type === "click";

  // How far the camera has pushed in for the close-up.
  const push = focus
    ? interpolate(
        frame,
        [STOP - 6, STOP + 14, RESUME, RESUME + 14],
        [0, 1, 1, 0],
        { ...clamp, easing: ease },
      )
    : 0;
  const held = focus !== undefined && frame >= STOP && frame < RESUME;
  const lift = held ? interpolate(frame, [STOP, STOP + 11], [0, 1], clamp) : 0;
  const press = clicked
    ? interpolate(frame, [PRESS - 4, PRESS, PRESS + 8], [0, 1, 0], clamp)
    : 0;

  // The part of the recording on screen: how far it is zoomed, and how far its
  // top left corner has moved, as a fraction of the screen. Neither position
  // ever leaves a blank edge, and so neither does any mix of the two.
  const near = focus ? closeUp(focus, flow) : { zoom: 1, x: 0.5, y: 0.5 };
  const zoom = between(base.zoom, near.zoom, push);
  const left = between(
    base.x * (1 - base.zoom),
    within(0.5 - near.zoom * near.x, 1 - near.zoom, 0),
    push,
  );
  const top = between(
    base.y * (1 - base.zoom),
    within(0.5 - near.zoom * near.y, 1 - near.zoom, 0),
    push,
  );

  // The hand's fingertip, in the screen's pixels.
  const point = focus
    ? {
        x: (left + zoom * ((focus.x ?? 0) / flow.width)) * SCREEN_WIDTH,
        y: (top + zoom * ((focus.y ?? 0) / flow.height)) * SCREEN_HEIGHT,
      }
    : null;
  const reach = interpolate(frame, [STOP, PRESS - 4], [0, 1], {
    ...clamp,
    easing: Easing.bezier(0.25, 0.8, 0.25, 1),
  });
  const ripple = interpolate(frame, [PRESS, PRESS + 15], [0, 1], clamp);

  // Only the clicks and typing, at the frames the clip shows them. The
  // close-up and the cuts have their own sounds.
  const sounds: SoundEvent[] = scene.events.flatMap((event) => {
    if (event === focus) return [];
    if (event.type !== "click" && event.type !== "key") return [];
    return parts.flatMap((part) => {
      if (part.speed === 0) return [];
      const at = ((event.time - part.from) / part.speed) * FPS;
      return at >= 0 && at < part.frames && part.at + at < duration - 6
        ? [{ type: event.type, time: (part.at + at) / FPS, space: event.space }]
        : [];
    });
  });

  const src = `${flow.folder}/${scene.file}`;
  const leave = interpolate(frame, [duration - 8, duration], [1, 0], clamp);
  return (
    <AbsoluteFill style={{ backgroundColor: NIGHT, fontFamily: font }}>
      <Backdrop glow={0.5} />
      <Stage3D
        pose={{
          x: between(base.x, 0.5, push),
          y: between(base.y, 0.5, push),
          near: within((base.zoom - 1) / (maxZoom - 1), 0, 1),
        }}
        enter={[0, 16]}
        leave={[duration - 9, duration]}
        mirror={mirror}
        focus={push}
      >
        <AbsoluteFill
          style={{
            transformOrigin: "0 0",
            transform: `translate(${left * 100}%, ${top * 100}%) scale(${zoom})`,
          }}
        >
          <AbsoluteFill
            style={{
              filter: lift > 0 ? `blur(${(5.6 * lift) / zoom}px)` : "none",
            }}
          >
            <Footage src={src} parts={parts} />
          </AbsoluteFill>
          {focus && held ? (
            <Lifted
              event={focus}
              flow={flow}
              src={src}
              time={parts[1].from}
              zoom={zoom}
              frame={frame}
              amount={lift}
              press={press}
            />
          ) : (
            scene.events
              .filter((event) => event.type === "click" && event !== focus)
              .map((click) => {
                const opacity = outlineAt(click, scene.events, time);
                return opacity > 0 ? (
                  <Outline
                    key={click.time}
                    event={click}
                    flow={flow}
                    zoom={zoom}
                    opacity={opacity}
                    // While typing, the rest of the page steps back.
                    dim={!focus}
                  />
                ) : null;
              })
          )}
        </AbsoluteFill>
        {clicked && held && point && (
          <>
            {[0, 5].map((delay) => {
              const ring = interpolate(
                frame,
                [PRESS + delay, PRESS + delay + 13],
                [0, 1],
                clamp,
              );
              return ring > 0 && ring < 1 ? (
                <div
                  key={delay}
                  style={{
                    position: "absolute",
                    left: point.x - 30 - 130 * ring,
                    top: point.y - 30 - 130 * ring,
                    width: 60 + 260 * ring,
                    height: 60 + 260 * ring,
                    borderRadius: "50%",
                    border: `${7 - 4 * ring}px solid ${theme.gold}`,
                    opacity: 1 - ring,
                  }}
                />
              ) : null;
            })}
            <div
              style={{
                opacity: interpolate(frame, [STOP, STOP + 6], [0, 1], clamp),
              }}
            >
              <Hand
                x={point.x + 260 * (1 - reach)}
                y={point.y + 220 * (1 - reach)}
                press={Math.max(press, ripple > 0 && ripple < 0.2 ? 1 : 0)}
              />
            </div>
          </>
        )}
        {/* A flash also marks a cut inside the footage. */}
        {jump !== undefined && frame >= jump - 6 && frame < jump + 9 && (
          <AbsoluteFill
            style={{
              backgroundColor: "#DCE8FF",
              opacity: interpolate(
                frame,
                [jump - 6, jump, jump + 9],
                [0, 0.75, 0],
                clamp,
              ),
            }}
          />
        )}
        {/* A short flash covers the jump to what happens next. */}
        {focus && frame >= RESUME - 6 && (
          <AbsoluteFill
            style={{
              backgroundColor: "#DCE8FF",
              opacity: interpolate(
                frame,
                [RESUME - 6, RESUME, RESUME + 8],
                [0, 0.65, 0],
                clamp,
              ),
            }}
          />
        )}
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
      {jump !== undefined && (
        <Cue at={jump} sound="promo-whoosh" volume={0.45} />
      )}
      {focus && <Cue at={STOP - 6} sound="promo-whoosh" volume={0.45} />}
      {focus && !clicked && <Cue at={STOP + 5} sound="promo-pop" />}
      {clicked && (
        <>
          <Cue at={PRESS - 2} sound="click" volume={1.5} />
          <Cue at={PRESS} sound="promo-pop" volume={0.9} />
          <Cue at={RESUME} sound="promo-impact" volume={0.3} />
        </>
      )}
      <Sequence layout="none">
        <InteractionSounds events={sounds} trim={0} fps={FPS} />
      </Sequence>
    </AbsoluteFill>
  );
};
