// A recorded step, played in three parts so it can stop on a click: up to the
// click, held still, then on to what happens next.
import {
  AbsoluteFill,
  Freeze,
  OffthreadVideo,
  Sequence,
  interpolate,
  staticFile,
  useCurrentFrame,
} from "remotion";
import { FPS, clamp } from "../flow/shared";

// How long one moment takes to fade into a later one.
export const DISSOLVE = 12;

export type Part = {
  // The video frame this part starts on, and how many it lasts.
  at: number;
  frames: number;
  // Where it starts in the recording, in seconds, and how fast it plays. A
  // speed of 0 holds that moment still.
  from: number;
  speed: number;
};

// The moment of the recording shown on a video frame.
export const timeAt = (parts: Part[], frame: number) => {
  const part = parts.findLast((candidate) => frame >= candidate.at) ?? parts[0];
  return part.from + ((frame - part.at) / FPS) * part.speed;
};

export const Still = ({ src, time }: { src: string; time: number }) => (
  <Freeze frame={0}>
    <OffthreadVideo
      src={staticFile(src)}
      trimBefore={Math.round(time * FPS)}
      muted
      style={{ width: "100%", height: "100%" }}
    />
  </Freeze>
);

const FadeOut = ({ children }: { children: React.ReactNode }) => (
  <AbsoluteFill
    style={{
      opacity: interpolate(useCurrentFrame(), [0, DISSOLVE], [1, 0], clamp),
    }}
  >
    {children}
  </AbsoluteFill>
);

// Where the recording skips ahead, the last moment before the skip fades out
// over what follows.
const skips = (parts: Part[]) =>
  parts.slice(1).flatMap((part, i) => {
    const before = parts[i];
    const left = before.from + (before.frames / FPS) * before.speed;
    return part.from - left > 0.1 ? [{ at: part.at, left }] : [];
  });

export const Footage = ({ src, parts }: { src: string; parts: Part[] }) => (
  <>
    {parts.map((part) => (
      <Sequence
        key={part.at}
        from={part.at}
        durationInFrames={part.frames}
        premountFor={FPS}
      >
        {part.speed === 0 ? (
          <Still src={src} time={part.from} />
        ) : (
          <OffthreadVideo
            src={staticFile(src)}
            trimBefore={Math.round(part.from * FPS)}
            playbackRate={part.speed}
            muted
            style={{ width: "100%", height: "100%" }}
          />
        )}
      </Sequence>
    ))}
    {skips(parts).map(({ at, left }) => (
      <Sequence
        key={`skip-${at}`}
        from={at}
        durationInFrames={DISSOLVE}
        premountFor={FPS}
      >
        <FadeOut>
          <Still src={src} time={left} />
        </FadeOut>
      </Sequence>
    ))}
  </>
);
