// PromoDemoV2's voiceover. Each line starts with its part of the video. The
// clips are made by scripts/generate-voiceover.py; without them the video
// plays with music and effects only.
import { Audio } from "@remotion/media";
import { interpolate, staticFile } from "remotion";
import { Seq } from "../../lib/timescale";
import { FPS, clamp } from "../flow/shared";

const FOLDER = "assets/voiceover";
// The most a long line is sped up to fit its part.
const FASTEST = 1.15;
// The music's share of its level while someone speaks.
const DUCKED = 0.35;
const FADE = 8;

export type VoiceClips = Record<string, { file: string; seconds: number }>;

export const loadVoice = async (folder = FOLDER): Promise<VoiceClips> => {
  const response = await fetch(staticFile(`${folder}/voiceover.json`));
  return response.ok ? (await response.json()).lines : {};
};

// A part of the video that can have a line. The first of `keys` that has a
// clip is used.
export type Slot = { keys: string[]; from: number; frames: number };

export type Spoken = {
  key: string;
  file: string;
  from: number;
  frames: number;
  rate: number;
  tooLong: boolean;
};

export const speak = (slots: Slot[], clips: VoiceClips): Spoken[] =>
  slots.flatMap(({ keys, from, frames }) => {
    const key = keys.find((name) => clips[name]);
    if (!key) return [];
    const length = clips[key].seconds * FPS;
    const rate = Math.min(FASTEST, Math.max(1, length / frames));
    return [
      {
        key,
        file: clips[key].file,
        from,
        frames: Math.min(frames, Math.ceil(length / rate)),
        rate,
        tooLong: length / FASTEST > frames + 3,
      },
    ];
  });

// From 1 down to DUCKED while a line plays.
export const duck = (frame: number, lines: Spoken[]) =>
  Math.min(
    1,
    ...lines.map(({ from, frames }) =>
      interpolate(
        frame,
        [from - FADE, from, from + frames, from + frames + FADE * 2],
        [1, DUCKED, DUCKED, 1],
        clamp,
      ),
    ),
  );

export const Voiceover = ({
  lines,
  folder = FOLDER,
  volume = 1,
}: {
  lines: Spoken[];
  folder?: string;
  volume?: number;
}) => (
  <>
    {lines.map((line) => (
      <Seq
        key={`${line.key}-${line.from}`}
        from={line.from}
        durationInFrames={line.frames}
        layout="none"
      >
        <Audio
          src={staticFile(`${folder}/${line.file}`)}
          playbackRate={line.rate}
          volume={volume}
        />
      </Seq>
    ))}
  </>
);
