// The recording as a screen with a glowing edge, floating in 3D. It swings in,
// turns toward each click and swings away when the step ends. Up close it is
// nearly flat, so the app stays readable.
import React from "react";
import { AbsoluteFill, Easing, interpolate, useCurrentFrame } from "remotion";
import { theme } from "../../config/theme";
import { clamp, ease } from "../flow/shared";

// The room above the screen, for the caption.
export const HEADER = 150;
const AREA = 1080 - HEADER;
export const SCREEN_HEIGHT = AREA;
export const SCREEN_WIDTH = (SCREEN_HEIGHT * 16) / 9;
// How many layers make the visible edge, and the gap between them.
const LAYERS = 6;
const GAP = 5;

export type Pose = {
  // Where the camera is looking, from 0 to 1.
  x: number;
  y: number;
  // 0 shows the whole screen, 1 is fully zoomed in.
  near: number;
};

export const Stage3D = ({
  pose,
  enter,
  leave,
  mirror = false,
  focus = 0,
  children,
}: {
  pose: Pose;
  // The frames over which the screen arrives and goes.
  enter: [number, number];
  leave: [number, number];
  // Angles and swings the screen the other way.
  mirror?: boolean;
  // From 0 to 1 during a close-up, which leans the screen a little more.
  focus?: number;
  children: React.ReactNode;
}) => {
  const frame = useCurrentFrame();
  const arrived = interpolate(frame, enter, [0, 1], {
    ...clamp,
    easing: Easing.bezier(0.22, 0.8, 0.24, 1),
  });
  const gone = interpolate(frame, leave, [0, 1], { ...clamp, easing: ease });
  const away = 1 - arrived;
  const far = 1 - pose.near;
  const mix = (wide: number, close: number) =>
    wide + (close - wide) * pose.near;
  // A slow float. It stops while zoomed in.
  const float = Math.sin(frame / 42) * far;

  // From far away the screen sits at an angle. Up close it turns only a little,
  // bringing the side that was clicked toward the viewer.
  const side = mirror ? -1 : 1;
  // Up close it keeps some of its angle, so no frame looks like a flat page.
  const turnY =
    mix(side * (-13 + float * 2), -(pose.x - 0.5) * 8 - side * 5) -
    side * (32 * away - 24 * gone + 4 * focus);
  const turnX =
    mix(7, 2.5 + (pose.y - 0.5) * 6) + 2 * focus + 30 * away - 4 * gone;
  const roll = -1.2 * far - 4 * away;
  const scale = mix(0.87, 0.94) * (1 - 0.22 * away) * (1 - 0.12 * gone);
  const moveX = -side * 380 * gone;
  const moveY = float * 7 + 260 * away;
  const visible =
    interpolate(arrived, [0, 0.45], [0, 1], clamp) * (1 - gone ** 2);

  const screen = {
    position: "absolute",
    inset: 0,
    borderRadius: 20,
  } as const;

  return (
    <div
      style={{
        position: "absolute",
        left: 0,
        top: HEADER,
        width: 1920,
        height: AREA,
      }}
    >
      {/* The light the screen throws on the room. */}
      <div
        style={{
          position: "absolute",
          left: 960 - 760 + moveX,
          bottom: -110,
          width: 1520,
          height: 260,
          borderRadius: "50%",
          backgroundColor: "rgba(70,125,255,.55)",
          filter: "blur(80px)",
          opacity: visible * (0.6 + 0.4 * far),
          scale: String(1 - float * 0.025),
        }}
      />
      <AbsoluteFill
        style={{
          perspective: 2100,
          perspectiveOrigin: "50% 46%",
          opacity: visible,
        }}
      >
        <div
          style={{
            position: "absolute",
            left: (1920 - SCREEN_WIDTH) / 2,
            top: 0,
            width: SCREEN_WIDTH,
            height: SCREEN_HEIGHT,
            transformStyle: "preserve-3d",
            transform: `translate3d(${moveX}px, ${moveY}px, 0px) scale(${scale}) rotateX(${turnX}deg) rotateY(${turnY}deg) rotateZ(${roll}deg)`,
          }}
        >
          {/* Stacked layers behind the screen make its thickness. */}
          {Array.from({ length: LAYERS }, (_, i) => {
            const depth = LAYERS - i;
            return (
              <div
                key={depth}
                style={{
                  ...screen,
                  backgroundColor: depth === LAYERS ? "#0A1E55" : "#1C3A8A",
                  transform: `translateZ(${-depth * GAP}px)`,
                }}
              />
            );
          })}
          {/* The glowing edge: blue, with a gold spot that travels round it. */}
          <div
            style={{
              ...screen,
              inset: -4,
              borderRadius: 24,
              background: `conic-gradient(from ${frame * 2.4}deg, #3F7BFF, #CFE0FF, #3F7BFF 30%, #1B49C4 55%, ${theme.gold} 72%, #3F7BFF)`,
              boxShadow:
                "0 0 34px 6px rgba(63,123,255,.8), 0 0 110px 24px rgba(15,76,219,.45)",
            }}
          />
          <div
            style={{
              ...screen,
              overflow: "hidden",
              backgroundColor: "#fff",
              // In front of the edge, so only its rim shows around the app.
              transform: "translateZ(1px)",
            }}
          >
            {children}
            <div
              style={{
                ...screen,
                boxShadow: "inset 0 0 0 2px rgba(255,255,255,.7)",
                // Light falls across the side that is turned toward it.
                background: `linear-gradient(105deg, rgba(255,255,255,${0.16 * far}) 0%, rgba(255,255,255,0) 38%, rgba(15,35,90,${0.08 * far}) 100%)`,
              }}
            />
          </div>
        </div>
      </AbsoluteFill>
    </div>
  );
};
