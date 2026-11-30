// One sound effect at one frame.
import { Audio } from "@remotion/media";
import { Sequence, staticFile } from "remotion";

// How many frames each sound lasts.
const LENGTH = {
  "promo-whoosh": 14,
  "promo-riser": 36,
  "promo-impact": 33,
  "promo-pop": 5,
  "promo-ding": 36,
  "promo-shimmer": 48,
  click: 6,
};

// Turns every effect down together, so overlapping ones do not distort.
const LEVEL = 0.58;

export const Cue = ({
  at,
  sound,
  volume = 0.7,
}: {
  at: number;
  sound: keyof typeof LENGTH;
  volume?: number;
}) => (
  <Sequence from={at} durationInFrames={LENGTH[sound]} layout="none">
    <Audio
      src={staticFile(`assets/audio/${sound}.wav`)}
      volume={volume * LEVEL}
    />
  </Sequence>
);
