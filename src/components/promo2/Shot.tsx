// A few seconds of a real recording in a floating window. It swings in flat,
// the camera dives toward the fields being used, and on the key click the clip
// stops while a large hand presses the lifted button.
import {
  AbsoluteFill,
  Easing,
  Sequence,
  interpolate,
  useCurrentFrame,
} from "remotion";
import { InteractionSounds, SoundEvent } from "../Interaction";
import { Event, Flow, Scene, camera } from "../flow/recording";
import { FPS, clamp, ease, font } from "../flow/shared";
import { Footage, timeAt } from "../promo/Footage";
import { Hand } from "../promo/Hand";
import { Moment, PRESS, RESUME, STOP, jumpOf, plan } from "../promo/focus";
import { Lifted, Outline } from "./Highlight";
import {
  ACCENT,
  Icon,
  IconName,
  INK,
  Sfx,
  Sky,
  Veil,
  tween,
} from "./ui";

// The window's size and place before the camera moves.
const WIDTH = 1488;
const HEIGHT = (WIDTH * 9) / 16;
const LEFT = (1920 - WIDTH) / 2;
const TOP = 196;
// Where on the video the camera puts what it looks at.
const AIM = { x: 960, y: 600 };
const TYPING_ZOOM = 1.85;
const BASE_ZOOM = 1.35;

const mix = (a: number, b: number, t: number) => a + (b - a) * t;
const within = (value: number, low: number, high: number) =>
  Math.max(low, Math.min(high, value));

type View = { zoom: number; x: number; y: number };
const WHOLE: View = { zoom: 1, x: 0, y: 0 };

// The view that brings a point of the recording (as fractions) toward the aim.
// It never shows more than a narrow strip of sky beside the window.
const viewOf = (zoom: number, fx: number, fy: number): View => {
  const x = AIM.x - zoom * (LEFT + fx * WIDTH);
  const y = AIM.y - zoom * (TOP + fy * HEIGHT);
  const edge = (value: number, start: number, size: number, screen: number) => {
    const low = screen - 150 - zoom * (start + size);
    const high = 150 - zoom * start;
    return low > high
      ? (screen - zoom * size) / 2 - zoom * start
      : within(value, low, high);
  };
  return { zoom, x: edge(x, LEFT, WIDTH, 1920), y: edge(y, TOP, HEIGHT, 1080) };
};

const blend = (a: View, b: View, t: number): View => ({
  zoom: mix(a.zoom, b.zoom, t),
  x: mix(a.x, b.x, t),
  y: mix(a.y, b.y, t),
});

// How close the close-up comes to a button.
const closeUp = (event: Event, flow: Flow) => {
  const width = event.box ? (event.box.width / flow.width) * WIDTH : 0;
  const zoom = width
    ? Math.min(
        within(640 / width, 1.7, 2.6),
        Math.max(1.2, (0.78 * 1920) / width),
      )
    : 2.2;
  const x = event.box ? event.box.x + event.box.width / 2 : (event.x ?? 0);
  const y = event.box ? event.box.y + event.box.height / 2 : (event.y ?? 0);
  return viewOf(zoom, x / flow.width, y / flow.height);
};

// A field stays outlined while it is typed in.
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

export const Shot2 = ({
  flow,
  scene,
  moment,
  caption,
  icon,
  mirror,
  first,
}: {
  flow: Flow;
  scene: Scene;
  moment: Moment;
  caption: string;
  icon: IconName;
  // Swings the window in from the other side, so shots in a row differ.
  mirror: boolean;
  // The first window of a chapter comes through a white veil.
  first: boolean;
}) => {
  const frame = useCurrentFrame();
  const { parts, focus } = plan(scene, moment);
  // A shot lasts as long as its footage.
  const duration = parts.reduce((sum, part) => sum + part.frames, 0);
  const time = timeAt(parts, frame);
  const jump = jumpOf(parts);
  const maxZoom = focus ? BASE_ZOOM : TYPING_ZOOM;
  const base = camera(time, scene.events, flow, maxZoom);
  const clicked = focus?.type === "click";

  // How far the camera has pushed in for the close-up.
  const push = focus
    ? interpolate(
        frame,
        [STOP - 8, STOP + 15, RESUME, RESUME + 16],
        [0, 1, 1, 0],
        { ...clamp, easing: ease },
      )
    : 0;
  const held = focus !== undefined && frame >= STOP && frame < RESUME;
  const lift = held ? tween(frame, STOP, STOP + 11, (t) => t) : 0;
  const press = clicked
    ? interpolate(frame, [PRESS - 4, PRESS, PRESS + 8], [0, 1, 0], clamp)
    : 0;

  // The camera waits for the window to land before it moves.
  const closeness =
    within((base.zoom - 1) / (maxZoom - 1), 0, 1) * tween(frame, 12, 32, ease);
  const following = blend(WHOLE, viewOf(maxZoom, base.x, base.y), closeness);
  const view = focus ? blend(following, closeUp(focus, flow), push) : following;

  const swing = tween(frame, 0, 22);
  const side = mirror ? -1 : 1;
  const leave = tween(frame, duration - 8, duration, ease);

  // The hand's fingertip, on the video.
  const point = focus
    ? {
        x: view.x + view.zoom * (LEFT + ((focus.x ?? 0) / flow.width) * WIDTH),
        y: view.y + view.zoom * (TOP + ((focus.y ?? 0) / flow.height) * HEIGHT),
      }
    : null;
  const reach = tween(
    frame,
    STOP,
    PRESS - 4,
    Easing.bezier(0.25, 0.8, 0.25, 1),
  );
  const ripple = tween(frame, PRESS, PRESS + 15, (t) => t);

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
  // The window's pixels, for lines that keep one width on the video.
  const lineZoom = (view.zoom * WIDTH) / flow.width;
  return (
    <AbsoluteFill style={{ fontFamily: font }}>
      <Sky kind="soft" still />
      <AbsoluteFill
        style={{
          transformOrigin: "0 0",
          transform: `translate(${view.x}px, ${view.y}px) scale(${view.zoom})`,
        }}
      >
        <AbsoluteFill
          style={{
            // Flat once it lands, so the recording stays sharp.
            perspective: swing < 1 ? 1700 : undefined,
            opacity: tween(frame, 0, 9) * (1 - leave),
          }}
        >
          <div
            style={{
              position: "absolute",
              left: LEFT,
              top: TOP,
              width: WIDTH,
              height: HEIGHT,
              borderRadius: 26,
              overflow: "hidden",
              backgroundColor: "#FFFFFF",
              boxShadow:
                "0 36px 90px rgba(var(--promo-shadow-rgb, 30,74,160),.34), 0 0 0 2px rgba(255,255,255,.8)",
              transform:
                swing < 1
                  ? `translateY(${(1 - swing) * 240}px) rotateX(${(1 - swing) * 30}deg) rotateY(${(1 - swing) * 14 * side}deg) scale(${0.78 + 0.22 * swing})`
                  : `scale(${1 + 0.05 * leave})`,
            }}
          >
            <AbsoluteFill
              style={{
                filter: lift > 0 ? `blur(${(5 * lift) / view.zoom}px)` : "none",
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
                zoom={lineZoom}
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
                      zoom={lineZoom}
                      opacity={opacity}
                    />
                  ) : null;
                })
            )}
          </div>
        </AbsoluteFill>
      </AbsoluteFill>
      {clicked && held && point && (
        <>
          {[0, 5].map((delay) => {
            const ring = tween(
              frame,
              PRESS + delay,
              PRESS + delay + 13,
              (t) => t,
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
                  border: `${8 - 5 * ring}px solid ${ACCENT}`,
                  opacity: 1 - ring,
                }}
              />
            ) : null;
          })}
          <div style={{ opacity: tween(frame, STOP, STOP + 6) }}>
            <Hand
              x={point.x + 260 * (1 - reach)}
              y={point.y + 220 * (1 - reach)}
              size={160}
              press={Math.max(press, ripple > 0 && ripple < 0.2 ? 1 : 0)}
            />
          </div>
        </>
      )}
      {/* A flash also marks a cut inside the footage. */}
      {jump !== undefined && frame >= jump - 6 && frame < jump + 9 && (
        <AbsoluteFill
          style={{
            backgroundColor: "#FFFFFF",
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
            backgroundColor: "#FFFFFF",
            opacity: interpolate(
              frame,
              [RESUME - 6, RESUME, RESUME + 9],
              [0, 0.65, 0],
              clamp,
            ),
          }}
        />
      )}
      <div
        style={{
          position: "absolute",
          left: 0,
          right: 0,
          top: 40,
          display: "flex",
          justifyContent: "center",
          opacity: tween(frame, 4, 14) * (1 - leave),
          translate: `0px ${(1 - tween(frame, 4, 18)) * -60}px`,
        }}
      >
        <div style={{
          display: "flex",
          alignItems: "center",
          gap: 18,
          maxWidth: 1600,
          padding: "20px 30px",
          borderRadius: 18,
          backgroundColor: "var(--promo-paper, #FFFFFF)",
          border: "1px solid rgba(var(--promo-shadow-rgb, 37,84,170),.14)",
          color: INK,
          fontFamily: font,
          fontSize: 40,
          fontWeight: 600,
          lineHeight: 1.2,
          letterSpacing: -0.6,
        }}>
          <span style={{ display: "flex", flexShrink: 0 }}><Icon name={icon} size={36} color={ACCENT} /></span>
          {caption}
        </div>
      </div>
      <div
        style={{
          position: "absolute",
          right: 40,
          bottom: 32,
          padding: "12px 30px",
          borderRadius: 40,
          backgroundColor: "#FFFFFF",
          boxShadow: "0 10px 30px rgba(var(--promo-shadow-rgb, 20,56,130),.32)",
          color: INK,
          fontSize: 30,
          fontWeight: 700,
          opacity: tween(frame, 10, 20) * (1 - leave),
        }}
      >
        <span style={{ color: ACCENT }}>● </span>
        {scene.role}
      </div>
      {first && <Veil length={duration} leave={false} />}
      <Sfx at={0} sound="promo2-air" volume={0.65} />
      {jump !== undefined && <Sfx at={jump} sound="promo2-air" volume={0.55} />}
      {focus && <Sfx at={STOP - 8} sound="promo2-air" volume={0.55} />}
      {focus && !clicked && <Sfx at={STOP + 5} sound="promo2-pop" />}
      {clicked && (
        <>
          <Sfx at={PRESS - 2} sound="click" volume={1.6} />
          <Sfx at={RESUME} sound="promo2-pop" volume={0.6} />
          <Sfx at={RESUME + 5} sound="promo2-ding" volume={0.4} />
        </>
      )}
      <Sequence layout="none">
        <InteractionSounds events={sounds} trim={0} fps={FPS} folder="assets/audio/promo2-earshot" level={0.25} />
      </Sequence>
    </AbsoluteFill>
  );
};
