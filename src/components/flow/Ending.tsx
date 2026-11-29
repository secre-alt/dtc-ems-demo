// Closing "group photo", adapted from the "outro-group-photo-launch" shot in
// video-shotcraft (Apache-2.0, https://github.com/Vincentwei1021/video-shotcraft).
// The cards are the final frame of each real recording.
import { Audio, Video } from "@remotion/media";
import {
  AbsoluteFill,
  Easing,
  Freeze,
  Img,
  Sequence,
  interpolate,
  staticFile,
  useCurrentFrame,
} from "remotion";
import { theme } from "../../config/theme";
import { press } from "./Opening";
import { FPS, clamp, font } from "./shared";

export const ENDING = 150;
const WIDTH = 440;
const HEIGHT = (WIDTH * 9) / 16;

export type Shot = { id: string; label: string; src: string; at: number };

// Card centers around the name. The middle of the screen stays clear.
const TOP = 190;
const BOTTOM = 880;
const spread = (count: number, y: number) =>
  Array.from({ length: count }, (_, i) => ({
    x:
      count === 1 ? 960 : 960 + (i - (count - 1) / 2) * (count > 3 ? 462 : 560),
    y,
  }));
const slots = (count: number) => {
  const sides = Math.max(0, count - 6);
  const rows = count - Math.min(sides, 2);
  return [
    ...spread(Math.ceil(rows / 2), TOP),
    ...[
      { x: 250, y: 535 },
      { x: 1670, y: 535 },
    ].slice(0, sides),
    ...spread(Math.floor(rows / 2), BOTTOM),
  ];
};

export const Ending = ({
  shots,
  signoff,
}: {
  shots: Shot[];
  signoff: string;
}) => {
  const frame = useCurrentFrame();
  const places = slots(shots.length);
  // A small crane move: the group tilts level, then drifts closer.
  const crane = interpolate(frame, [0, 40], [0, 1], {
    ...clamp,
    easing: Easing.bezier(0.3, 0, 0.2, 1),
  });
  const push = interpolate(frame, [36, ENDING], [0, 1], {
    ...clamp,
    easing: Easing.bezier(0.45, 0, 0.55, 1),
  });
  // The cards step back when the name arrives.
  const recede = interpolate(frame, [42, 50], [0, 1], clamp);
  const rule = interpolate(frame, [66, 80], [0, 1], clamp);
  const line = interpolate(frame, [76, 90], [0, 1], clamp);
  const lights = interpolate(frame, [42, 50, 60], [0, 0.9, 0.7], clamp);
  return (
    <AbsoluteFill style={{ backgroundColor: theme.ink, fontFamily: font }}>
      <Audio src={staticFile("assets/audio/whoosh.wav")} volume={0.8} />
      <Sequence from={32}>
        <Audio src={staticFile("assets/audio/chapter.wav")} volume={0.9} />
      </Sequence>
      <AbsoluteFill
        style={{
          opacity: interpolate(frame, [ENDING - 12, ENDING - 1], [1, 0], clamp),
        }}
      >
        <AbsoluteFill style={{ backgroundColor: theme.paper }} />
        {/* Soft light behind the name. */}
        <AbsoluteFill
          style={{
            opacity: lights,
            background:
              "radial-gradient(560px 330px at 960px 540px, #fff 35%, rgba(255,255,255,0) 100%)",
          }}
        />
        <AbsoluteFill
          style={{
            transform: `perspective(1400px) rotateX(${4 * (1 - crane)}deg) scale(${1.04 - 0.04 * crane + 0.025 * push})`,
          }}
        >
          {shots.map((shot, i) => {
            const place = places[i];
            const cue = 4 + i * 3;
            const t = interpolate(frame, [cue, cue + 12], [0, 1], {
              ...clamp,
              // Passes 1, so each card overshoots a little and settles.
              easing: Easing.bezier(0.34, 1.4, 0.44, 1),
            });
            const away = 1 - t;
            const tilt = (i % 2 ? 1 : -1) * (2 + (i % 3));
            return (
              <div
                key={shot.id}
                style={{
                  position: "absolute",
                  left: place.x - WIDTH / 2,
                  top: place.y - HEIGHT / 2,
                  width: WIDTH,
                  height: HEIGHT,
                  overflow: "hidden",
                  borderRadius: 14,
                  backgroundColor: "#fff",
                  boxShadow: "0 18px 40px rgba(15,23,42,.18)",
                  opacity:
                    interpolate(frame, [cue, cue + 3], [0, 1], clamp) *
                    (1 - 0.12 * recede),
                  translate: `${Math.sign(place.x - 960) * 460 * away}px ${Math.sign(place.y - 540) * 300 * away}px`,
                  rotate: `${tilt * (2 - t)}deg`,
                  scale: String(1.12 - 0.12 * t),
                }}
              >
                <Freeze frame={0}>
                  <Video
                    src={shot.src}
                    trimBefore={Math.round(shot.at * FPS)}
                    muted
                    style={{ width: "100%", height: "100%" }}
                  />
                </Freeze>
                <div
                  style={{
                    position: "absolute",
                    left: 0,
                    right: 0,
                    bottom: 0,
                    padding: "6px 0",
                    textAlign: "center",
                    fontSize: 32,
                    fontWeight: 600,
                    color: "#fff",
                    backgroundColor: theme.blue,
                  }}
                >
                  {shot.label}
                </div>
              </div>
            );
          })}
        </AbsoluteFill>
        {/* Gold dust. Every value comes from its index, so renders repeat. */}
        {Array.from({ length: 20 }, (_, i) => {
          const size = 3 + (i % 3);
          return (
            <div
              key={i}
              style={{
                position: "absolute",
                left:
                  ((i * 439 + 137) % 1920) +
                  Math.sin(frame * 0.025 + i) * (9 + (i % 4) * 5),
                top:
                  (((((i * 613 + 271) % 1080) -
                    frame * (0.3 + (i % 5) * 0.11)) %
                    1080) +
                    1080) %
                  1080,
                width: size,
                height: size,
                borderRadius: size,
                backgroundColor: theme.gold,
                boxShadow: `0 0 ${size * 3}px ${theme.gold}`,
                opacity: 0.4 + (i % 4) * 0.12,
              }}
            />
          );
        })}
        <AbsoluteFill
          style={{ alignItems: "center", justifyContent: "center" }}
        >
          <div style={press(frame, 36)}>
            <Img
              src={staticFile("assets/branding/DTC-LOGO.png")}
              style={{ height: 130, display: "block" }}
            />
          </div>
          <div
            style={{
              marginTop: 12,
              fontSize: 112,
              fontWeight: 800,
              lineHeight: 1.12,
              color: theme.ink,
            }}
          >
            {"DTC EMS".split("").map((letter, i) => (
              <span key={i} style={press(frame, 42 + i * 2)}>
                {letter}
              </span>
            ))}
          </div>
          <div
            style={{
              width: 260 * rule,
              height: 6,
              borderRadius: 3,
              marginTop: 18,
              backgroundColor: theme.gold,
            }}
          />
          <div
            style={{
              marginTop: 18,
              fontSize: 40,
              fontWeight: 600,
              color: "#1E293B",
              opacity: line,
              translate: `0px ${(1 - line) * 8}px`,
            }}
          >
            {signoff}
          </div>
        </AbsoluteFill>
      </AbsoluteFill>
    </AbsoluteFill>
  );
};
