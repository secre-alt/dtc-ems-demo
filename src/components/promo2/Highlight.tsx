// What makes a click stand out in PromoDemoV2: a blue outline while the clip
// plays, and in a close-up the button lifted off a blurred page.
import { Easing, interpolate } from "remotion";
import { Event, Flow } from "../flow/recording";
import { clamp } from "../flow/shared";
import { Still } from "../promo/Footage";
import { placeOf } from "../promo/focus";
import { ACCENT } from "./ui";

const GLOW = "rgba(var(--promo-glow-rgb, 47,107,255),.75)";
const percent = (value: number) => `${value * 100}%`;

// A ring around the click when the recording has no element size.
const SPOT = 140;
const spotOf = (event: Event, flow: Flow) => ({
  x: ((event.x ?? 0) - SPOT / 2) / flow.width,
  y: ((event.y ?? 0) - SPOT / 2) / flow.height,
  w: SPOT / flow.width,
  h: SPOT / flow.height,
});

export const Outline = ({
  event,
  flow,
  zoom,
  opacity,
}: {
  event: Event;
  flow: Flow;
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
        boxSizing: "border-box",
        borderRadius: box ? 12 : "50%",
        border: `${5 / zoom}px solid ${ACCENT}`,
        boxShadow: `0 0 ${24 / zoom}px ${7 / zoom}px ${GLOW}`,
        opacity,
      }}
    />
  );
};

// It goes inside the card, over the blurred recording.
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
  // A large element lifts less, so it stays on the card.
  const rise = place.w * place.h > 0.12 ? 0.02 : 0.1;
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
          backgroundColor: "var(--promo-ink, #0B1A3D)",
          opacity: 0.14 * amount,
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
          scale: String(1 + Math.max(0, rise * pop - 0.05 * press)),
          borderRadius: box ? 12 : "50%",
          boxShadow: `0 0 0 ${(4 * amount) / zoom}px #FFFFFF, 0 0 0 ${(10 * amount) / zoom}px ${ACCENT}, 0 0 ${((36 + 22 * pulse) * amount) / zoom}px ${((18 + 8 * pulse) * amount) / zoom}px ${GLOW}, 0 ${(26 * amount) / zoom}px ${(52 * amount) / zoom}px ${(12 * amount) / zoom}px rgba(var(--promo-shadow-rgb, 8,22,60),.45)`,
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
