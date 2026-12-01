// The two backgrounds of the video: a dark room lit from below, and a bright
// one for the closing lines. Both drift slowly so no frame is completely still.
import { AbsoluteFill, useCurrentFrame } from "remotion";

export const NIGHT = "#05060F";
export const DAY = "#F8FAFF";

export const Backdrop = ({
  light = false,
  glow = 1,
}: {
  light?: boolean;
  glow?: number;
}) => {
  const frame = useCurrentFrame();
  const drift = Math.sin(frame / 48) * 90;
  return (
    <AbsoluteFill style={{ backgroundColor: light ? DAY : NIGHT }}>
      <AbsoluteFill
        style={{
          opacity: glow,
          background: light
            ? `radial-gradient(1100px 520px at ${760 + drift}px 1130px, rgba(15,76,219,.22), rgba(15,76,219,0) 100%), radial-gradient(700px 380px at ${1620 - drift}px 1100px, rgba(255,199,44,.2), rgba(255,199,44,0) 100%)`
            : `radial-gradient(1150px 620px at ${960 + drift}px 1190px, rgba(120,165,255,.95), rgba(15,76,219,.6) 38%, rgba(15,76,219,0) 100%), radial-gradient(800px 600px at ${1900 - drift}px 80px, rgba(15,76,219,.22), rgba(15,76,219,0) 100%)`,
        }}
      />
    </AbsoluteFill>
  );
};
