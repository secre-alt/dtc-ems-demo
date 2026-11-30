// Picks the moment each highlight stops on, and plans how its clip plays.
import { Event, Flow, Scene } from "../flow/recording";
import { FPS } from "../flow/shared";
import { Part } from "./Footage";
import { BEAT } from "./beat";

export const SHOT = BEAT * 10;
// The clip runs, stops for a close-up, then runs on.
export const STOP = BEAT * 2;
export const HOLD = BEAT * 3;
// The hand presses on a beat.
export const PRESS = STOP + BEAT;
export const RESUME = STOP + HOLD;
// Keep form entry readable at its recorded pace.
const SPEED = 1;

// Which moment of a recorded step a highlight shows.
export type Moment =
  // The whole action and its confirmation, without an internal cut.
  | "complete"
  // Typing in a form.
  | "typing"
  // The click that gave the step its result, or the result itself.
  | "result"
  // A numbered click, counting from 0.
  | number;

// The click or result to stop on.
const focusOf = (scene: Scene, moment: Moment): Event | undefined => {
  if (moment === "typing") return undefined;
  const clicks = scene.events.filter((event) => event.type === "click");
  if (typeof moment === "number") {
    return clicks[Math.min(moment, clicks.length - 1)];
  }
  const done = scene.events.filter((event) => event.type === "wide").at(-1);
  return (
    clicks.filter((click) => click.time <= (done?.time ?? scene.end)).at(-1) ??
    scene.events.filter((event) => event.type === "look").at(-1)
  );
};

// A speed that fills the frames without running past the time available.
const speedFor = (seconds: number, frames: number) =>
  Math.min(SPEED, Math.max(0.1, (seconds * FPS) / frames));

export const plan = (
  scene: Scene,
  moment: Moment,
): { parts: Part[]; focus?: Event } => {
  const last = scene.end - 0.5;
  const clamp = (time: number) => Math.max(scene.trim, Math.min(time, last));
  if (moment === "complete") {
    const frames = Math.floor((last - scene.trim) * FPS);
    // Hold the settled result without speeding up or skipping the real action.
    const duration = Math.ceil((frames + FPS * 3) / BEAT) * BEAT;
    return {
      parts: [
        { at: 0, frames, from: scene.trim, speed: 1 },
        {
          at: frames,
          frames: duration - frames,
          from: scene.trim + frames / FPS,
          speed: 0,
        },
      ],
    };
  }
  const focus = focusOf(scene, moment);
  if (!focus) {
    const typed = scene.events.find((event) => event.type === "key");
    const lastKey = scene.events.filter((event) => event.type === "key").at(-1);
    const typingStart =
      moment === "typing" && lastKey
        ? scene.trim
        : clamp(typed ? typed.time - 0.5 : last - 3);
    const submission =
      moment === "typing" && lastKey ? plan(scene, "result") : undefined;
    // Keep form setup and entry connected to the following submission shot.
    const frames =
      moment === "typing" && lastKey
        ? Math.max(
            SHOT,
            Math.ceil(
              ((clamp(
                Math.max(lastKey.time + 1.5, submission?.parts[0].from ?? 0),
              ) -
                typingStart) *
                FPS) /
                BEAT,
            ) * BEAT,
          )
        : SHOT;
    const speed = speedFor(last - scene.trim, frames);
    const from = clamp(Math.min(typingStart, last - (frames / FPS) * speed));
    return { parts: [{ at: 0, frames, from, speed }] };
  }
  // Leave room for capture timing drift so the hold precedes navigation.
  const still = clamp(focus.time + (focus.type === "click" ? -1 : 0.2));
  const from = clamp(still - (STOP / FPS) * SPEED);
  // After the click that gave the result, skip the wait for the next page.
  const done = scene.events.filter((event) => event.type === "wide").at(-1);
  const next = clamp(
    moment === "result" && focus.type === "click" && done
      ? Math.max(still + 0.3, done.time - 0.2)
      : still + 0.15,
  );
  return {
    focus,
    parts: [
      {
        at: 0,
        frames: STOP,
        from,
        speed: speedFor(still - from, STOP),
      },
      { at: STOP, frames: HOLD, from: still, speed: 0 },
      {
        at: RESUME,
        frames: SHOT - RESUME,
        from: next,
        speed: speedFor(last - next, SHOT - RESUME),
      },
    ],
  };
};

// An element's place, as fractions of the recording.
export const placeOf = (event: Event, flow: Flow, pad: number) => {
  if (!event.box) return null;
  const left = Math.max(0, event.box.x - pad);
  const top = Math.max(0, event.box.y - pad);
  const right = Math.min(flow.width, event.box.x + event.box.width + pad);
  const bottom = Math.min(flow.height, event.box.y + event.box.height + pad);
  if (right <= left || bottom <= top) return null;
  return {
    x: left / flow.width,
    y: top / flow.height,
    w: (right - left) / flow.width,
    h: (bottom - top) / flow.height,
  };
};
