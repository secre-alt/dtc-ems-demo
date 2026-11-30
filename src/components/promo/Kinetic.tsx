// A line that types itself. The newest letters arrive in the accent color and
// settle to the text color, with a caret that follows them.
import { Audio } from "@remotion/media";
import { Sequence, interpolate, interpolateColors, staticFile } from "remotion";
import { clamp } from "../flow/shared";

// How many of the newest letters are still colored.
const TAIL = 9;

// The frames a line takes to finish typing.
export const typingFrames = (text: string, speed: number) =>
  Math.ceil(text.length / speed);

export const Kinetic = ({
  frame,
  text,
  start = 0,
  speed = 1.2,
  light = false,
  caret = true,
  sound = true,
}: {
  frame: number;
  text: string;
  // The frame typing starts.
  start?: number;
  // Letters per frame.
  speed?: number;
  light?: boolean;
  caret?: boolean;
  sound?: boolean;
}) => {
  const typed = Math.max(0, (frame - start) * speed);
  const shown = Math.min(text.length, Math.floor(typed));
  const base = light ? "#0B1020" : "#FFFFFF";
  const accent = light ? "#0F4CDB" : "#7FAAFF";
  // After the last letter the color keeps settling, then rests on the final word.
  const rest = text.length - (text.split(" ").at(-1)?.length ?? 0);
  const blink = shown < text.length || Math.floor(frame / 15) % 2 === 0;
  let index = 0;
  const caretMark = caret && (
    <span
      style={{
        display: "inline-block",
        width: 0,
        overflow: "visible",
        verticalAlign: "baseline",
      }}
    >
      <span
        style={{
          display: "inline-block",
          width: "0.06em",
          height: "0.95em",
          marginLeft: "0.06em",
          verticalAlign: "-0.12em",
          backgroundColor: accent,
          opacity: blink && frame >= start ? 1 : 0,
        }}
      />
    </span>
  );
  return (
    <>
      {/* Words stay whole when a long line wraps. */}
      {text.split(" ").map((word, w) => (
        <span key={w}>
          {w > 0 && " "}
          {/* The space counts as a letter, and the caret can rest after it. */}
          {w > 0 && shown === ++index && caretMark}
          <span style={{ display: "inline-block", whiteSpace: "pre" }}>
            {word.split("").map((letter) => {
              const i = index++;
              const age = typed - i;
              const settled = interpolate(age, [1, TAIL], [0, 1], clamp);
              const color =
                i >= rest
                  ? accent
                  : interpolateColors(settled, [0, 1], [accent, base]);
              return (
                <span key={i}>
                  {shown === i && i === 0 && caretMark}
                  <span
                    style={{
                      color,
                      opacity:
                        i < shown
                          ? interpolate(age, [1, 4], [0.45, 1], clamp)
                          : 0,
                    }}
                  >
                    {letter}
                  </span>
                  {shown === i + 1 && caretMark}
                </span>
              );
            })}
          </span>
        </span>
      ))}
      {sound &&
        Array.from({ length: Math.floor(text.length / 3) }, (_, k) => (
          <Sequence
            key={k}
            from={start + Math.round((k * 3) / speed)}
            durationInFrames={5}
            layout="none"
          >
            <Audio
              src={staticFile(`assets/audio/key-${(k % 4) + 1}.wav`)}
              volume={0.35}
            />
          </Sequence>
        ))}
    </>
  );
};
