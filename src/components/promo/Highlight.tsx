// What makes a click stand out: a glowing outline while the clip plays, and in
// a close-up the button lifted off a blurred page.
import { Easing, interpolate } from "remotion";
import { theme } from "../../config/theme";
import { Event, Flow } from "../flow/recording";
import { clamp } from "../flow/shared";
import { Still } from "./Footage";
import { placeOf } from "./focus";

const GOLD_GLOW = "rgba(255,199,44,.85)";

const percent = (value: number) => `${value * 100}%`;

// A ring around the click when the recording has no element size.
const SPOT = 140;
const spotOf = (event: Event, flow: Flow) => ({
  x: ((event.x ?? 0) - SPOT / 2) / flow.width,
  y: ((event.y ?? 0) - SPOT / 2) / flow.height,
  w: SPOT / flow.width,
  h: SPOT / flow.height,
});

// An outline around an element, in the recording's own space.
export const Outline = ({
  event,
  flow,
  zoom,
  opacity,
  dim = false,
}: {
  event: Event;
  flow: Flow;
  // Darkens everything outside the outline.
  dim?: boolean;
  // The lines stay the same width however close the camera is.
  zoom: number;
  opacity: number;
}) => {
  const box = placeOf(event, flow, 7);
  const place = box ?? spotOf(event, flow);
  return (
    <div
      style={{
        position: "absolute",
        left: percent(place.x),
        top: percent(place.y),
        width: percent(place.w),
        height: percent(place.h),
        borderRadius: box ? 12 : "50%",
        border: `${5 / zoom}px solid ${theme.gold}`,
        boxShadow: `0 0 ${26 / zoom}px ${7 / zoom}px ${GOLD_GLOW}, inset 0 0 ${16 / zoom}px rgba(255,199,44,.4)${dim ? ", 0 0 0 4000px rgba(5,10,30,.28)" : ""}`,
        boxSizing: "border-box",
        opacity,
      }}
    />
  );
};

// The close-up: the rest of the page dims, and a sharp copy of the button rises
// above it. It goes inside the zoomed layer, over the blurred recording.
export const Lifted = ({
  event,
  flow,
  src,
  time,
  zoom,
  frame,
  amount,
  press,
}: {
  event: Event;
  flow: Flow;
  src: string;
  // The held moment, in seconds.
  time: number;
  zoom: number;
  frame: number;
  // From 0 to 1 as the close-up arrives.
  amount: number;
  press: number;
}) => {
  const box = placeOf(event, flow, 7);
  const place = box ?? spotOf(event, flow);
  // A large element lifts less, so it stays on the screen.
  const rise = place.w * place.h > 0.12 ? 0.02 : 0.12;
  const pop = interpolate(amount, [0, 1], [0, 1], {
    ...clamp,
    easing: Easing.bezier(0.34, 1.6, 0.44, 1),
  });
  const pulse = 0.5 + 0.5 * Math.sin(frame / 4);
  return (
    <>
      <div
        style={{
          position: "absolute",
          inset: 0,
          backgroundColor: "#050A1E",
          opacity: 0.46 * amount,
        }}
      />
      <div
        style={{
          position: "absolute",
          left: percent(place.x),
          top: percent(place.y),
          width: percent(place.w),
          height: percent(place.h),
          // Never smaller than the button under it, and never see-through, or
          // its label shows twice.
          scale: String(1 + Math.max(0, rise * pop - 0.06 * press)),
          borderRadius: box ? 12 : "50%",
          boxShadow: `0 0 0 ${(4 * amount) / zoom}px ${theme.gold}, 0 0 ${((40 + 24 * pulse) * amount) / zoom}px ${((12 + 8 * pulse) * amount) / zoom}px ${GOLD_GLOW}, 0 ${(24 * amount) / zoom}px ${(50 * amount) / zoom}px ${(10 * amount) / zoom}px rgba(0,0,0,.45)`,
        }}
      >
        <div
          style={{
            position: "absolute",
            inset: 0,
            overflow: "hidden",
            borderRadius: "inherit",
          }}
        >
          {/* The whole recording, shifted so only this element shows. */}
          <div
            style={{
              position: "absolute",
              left: percent(-place.x / place.w),
              top: percent(-place.y / place.h),
              width: percent(1 / place.w),
              height: percent(1 / place.h),
            }}
          >
            <Still src={src} time={time} />
          </div>
        </div>
      </div>
    </>
  );
};
