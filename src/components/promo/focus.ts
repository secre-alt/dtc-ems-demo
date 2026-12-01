// Picks the moment each highlight stops on, and plans how its clip plays.
import { Event, Flow, Scene } from "../flow/recording";
import { FPS } from "../flow/shared";
import { Part } from "./Footage";
import { BEAT } from "./beat";

export const SHOT = BEAT * 9;
// The clip runs, stops for a close-up, then runs on.
export const STOP = BEAT * 2;
export const HOLD = BEAT * 3;
// The hand presses on a beat.
export const PRESS = STOP + BEAT;
export const RESUME = STOP + HOLD;
// Footage never plays faster than recorded in a close-up shot.
const SPEED = 1;
// Form entry is sped up a little to save time without cutting it. The review
// and the confirmation after it play closer to the recorded pace.
export const FORM_SPEED = 1.5;
export const REVIEW_SPEED = 1.25;
// How long a finished step stays still, in seconds.
const READ = 2;

// Which moment of a recorded step a highlight shows.
export type Moment =
  // The application: the form up to the middle name, a cut, then the review,
  // Submit and the confirmation.
  | "application"
  // The whole action and its confirmation, without an internal cut.
  | "complete"
  // Typing in a form.
  | "typing"
  // The click that gave the step its result, or the result itself.
  | "result"
  // A numbered click, counting from 0.
  | number;

// The frame where a shot jumps ahead in its recording, if it does.
export const jumpOf = (parts: Part[]) =>
  parts.find((part, i) => {
    const before = parts[i - 1];
    return (
      before &&
      before.speed > 0 &&
      part.speed > 0 &&
      part.from - (before.from + (before.frames / FPS) * before.speed) > 1
    );
  })?.at;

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

// The last letter of the nth field typed into, counting from 1. A field is a
// click followed by typing.
const fieldEnd = (events: Event[], nth: number) => {
  let fields = 0;
  let typing = false;
  let end: number | undefined;
  for (const event of events) {
    if (event.type === "click") typing = false;
    if (event.type !== "key") continue;
    if (!typing) fields++;
    typing = true;
    if (fields === nth) end = event.time;
  }
  return end;
};

// The application form types the first, last, then middle name.
const MIDDLE_NAME = 3;

// Plays footage to the end of a step, then holds the result long enough to
// read. `stretches` are the pieces of the recording to play, in order.
const playAndHold = (
  stretches: { from: number; to: number; speed: number }[],
): Part[] => {
  let at = 0;
  const parts: Part[] = stretches.map(({ from, to, speed }) => {
    const frames = Math.floor(((to - from) / speed) * FPS);
    const part = { at, frames, from, speed };
    at += frames;
    return part;
  });
  const end = parts[parts.length - 1];
  const duration = Math.ceil((at + FPS * READ) / BEAT) * BEAT;
  return [
    ...parts,
    {
      at,
      frames: duration - at,
      from: end.from + (end.frames / FPS) * end.speed,
      speed: 0,
    },
  ];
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
  if (moment === "application") {
    const named = fieldEnd(scene.events, MIDDLE_NAME);
    // The page changes are the form's steps, then the result. The one before
    // the result opens the review.
    const review = scene.events.filter((event) => event.type === "wide").at(-2);
    // A recording without these plays whole.
    const cut =
      named !== undefined && review && review.time > named + 1
        ? { end: clamp(named + 0.8), resume: clamp(review.time - 0.2) }
        : null;
    return {
      parts: playAndHold(
        cut
          ? [
              { from: scene.trim, to: cut.end, speed: FORM_SPEED },
              { from: cut.resume, to: last, speed: REVIEW_SPEED },
            ]
          : [{ from: scene.trim, to: last, speed: FORM_SPEED }],
      ),
    };
  }
  if (moment === "complete") {
    // Hold the settled result without speeding up or skipping the real action.
    return {
      parts: playAndHold([{ from: scene.trim, to: last, speed: SPEED }]),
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
                FORM_SPEED /
                BEAT,
            ) * BEAT,
          )
        : SHOT;
    // A long form plays faster. A short one stays at its recorded pace.
    const speed = Math.min(
      frames > SHOT ? FORM_SPEED : SPEED,
      Math.max(0.1, ((last - scene.trim) * FPS) / frames),
    );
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
