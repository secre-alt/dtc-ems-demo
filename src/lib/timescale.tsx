// Lets a video that is timed in 30 fps frames render at a higher frame rate.
// Every duration, delay and curve keeps its 30 fps meaning; useFrame() returns
// the time in those units (with fractions between frames), and Seq places
// sequences at the matching real frame. Without a provider the scale is 1, so
// nothing else changes.
import { ComponentProps, createContext, useContext } from "react";
import { Sequence, useCurrentFrame } from "remotion";

export const TimeScaleContext = createContext(1);
export const useScale = () => useContext(TimeScaleContext);
export const useFrame = () => useCurrentFrame() / useScale();

export const Seq = ({ from = 0, durationInFrames, ...rest }: ComponentProps<typeof Sequence>) => {
  const scale = useScale();
  return (
    <Sequence
      from={Math.round(from * scale)}
      durationInFrames={durationInFrames === undefined ? undefined : Math.max(1, Math.round(durationInFrames * scale))}
      {...rest}
    />
  );
};
