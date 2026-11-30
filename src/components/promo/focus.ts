// Picks the moment each highlight stops on, and plans how its clip plays.
import { Event, Flow, Scene } from "../flow/recording";
import { FPS } from "../flow/shared";
import { Part } from "./Footage";
import { BEAT } from "./beat";

export const SHOT = BEAT * 6;
// The clip runs, stops for a close-up, then runs on.
export const STOP = BEAT * 2;
export const HOLD = BEAT * 2;
// The hand presses on a beat.
export const PRESS = STOP + BEAT;
export const RESUME = STOP + HOLD;
// The recordings play a little faster than they happened.
const SPEED = 1.25;

// Which moment of a recorded step a highlight shows.
export type Moment =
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
  const focus = focusOf(scene, moment);
  if (!focus) {
    const speed = speedFor(last - scene.trim, SHOT);
    const typed = scene.events.find((event) => event.type === "key");
    const from = clamp(
      Math.min(
        typed ? typed.time - 0.5 : last - 3,
        last - (SHOT / FPS) * speed,
      ),
    );
    return { parts: [{ at: 0, frames: SHOT, from, speed }] };
  }
  // Just before a click the button is still on screen. A result has settled
  // just after the camera reaches it.
  const still = clamp(focus.time + (focus.type === "click" ? -0.15 : 0.2));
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
