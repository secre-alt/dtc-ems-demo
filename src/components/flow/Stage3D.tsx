// The recording as a screen floating in 3D. It swings in, turns toward each
// click, shows its depth between actions and swings away when the step ends.
// Up close it is nearly flat, so the app stays readable.
import React from "react";
import { AbsoluteFill, Easing, interpolate, useCurrentFrame } from "remotion";
import { HEADER } from "./StepTitle";
import { clamp, ease } from "./shared";

const AREA = 1080 - HEADER;
const SCREEN_HEIGHT = AREA;
const SCREEN_WIDTH = (SCREEN_HEIGHT * 16) / 9;
// How many layers make the visible edge, and the gap between them.
const LAYERS = 11;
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
  children,
}: {
  pose: Pose;
  // The frames over which the screen arrives and goes.
  enter: [number, number];
  leave: [number, number];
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
  const turnY =
    mix(-13 + float * 2, -(pose.x - 0.5) * 11) - 32 * away + 24 * gone;
  const turnX = mix(7, (pose.y - 0.5) * 7) + 30 * away - 4 * gone;
  const roll = -1.2 * far - 4 * away;
  const scale = mix(0.87, 0.965) * (1 - 0.22 * away) * (1 - 0.12 * gone);
  const moveX = -380 * gone;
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
        // A tilted screen never covers the header.
        overflow: "hidden",
        background:
          "linear-gradient(180deg, #F5F7FA 0%, #DDE6F8 55%, #BDCDF0 100%)",
      }}
    >
      {/* A floor grid running into the distance gives the room its depth. */}
      <div
        style={{
          position: "absolute",
          left: -960,
          right: -960,
          bottom: -260,
          height: 780,
          transformOrigin: "50% 100%",
          transform: "perspective(900px) rotateX(70deg)",
          backgroundImage:
            "linear-gradient(rgba(15,76,219,.2) 2px, transparent 2px), linear-gradient(90deg, rgba(15,76,219,.2) 2px, transparent 2px)",
          backgroundSize: "120px 120px",
          backgroundPosition: `${(pose.x - 0.5) * -90}px 0px`,
          maskImage: "linear-gradient(transparent 5%, #000 70%)",
          WebkitMaskImage: "linear-gradient(transparent 5%, #000 70%)",
        }}
      />
      {/* The shadow the screen casts on the floor. */}
      <div
        style={{
          position: "absolute",
          left: 960 - 700 + moveX,
          bottom: -50,
          width: 1400,
          height: 130,
          borderRadius: "50%",
          backgroundColor: "rgba(15,35,90,.32)",
          filter: "blur(45px)",
          opacity: visible * (0.5 + 0.5 * far),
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
                  backgroundColor: depth === LAYERS ? "#123a9c" : "#6d89cc",
                  transform: `translateZ(${-depth * GAP}px)`,
                }}
              />
            );
          })}
          <div
            style={{
              ...screen,
              overflow: "hidden",
              backgroundColor: "#fff",
              boxShadow: "inset 0 0 0 1px rgba(15,23,42,.1)",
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
