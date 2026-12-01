// A recorded step, played in three parts so it can stop on a click: up to the
// click, held still, then on to what happens next.
import { Video } from "@remotion/media";
import { Freeze, Sequence, getRemotionEnvironment, staticFile } from "remotion";
import { FPS } from "../flow/shared";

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
    <Video
      src={staticFile(src)}
      trimBefore={Math.round(time * FPS)}
      muted
      style={{ width: "100%", height: "100%" }}
    />
  </Freeze>
);

export const Footage = ({ src, parts }: { src: string; parts: Part[] }) => (
  <>
    {parts.map((part) => (
      <Sequence
        key={part.at}
        from={part.at}
        durationInFrames={part.frames}
        premountFor={getRemotionEnvironment().isRendering ? 0 : FPS}
      >
        {part.speed === 0 ? (
          <Still src={src} time={part.from} />
        ) : (
          <Video
            src={staticFile(src)}
            trimBefore={Math.round(part.from * FPS)}
            playbackRate={part.speed}
            muted
            style={{ width: "100%", height: "100%" }}
          />
        )}
      </Sequence>
    ))}
  </>
);
